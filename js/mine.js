/* ==========================================================================
   ШАХТА: викопування, кулдаун, статистика, таблиця шансів
   ========================================================================== */
import { DIG_COOLDOWN_MS } from "./config.js";
import { t } from "./i18n.js";
import {
    RARITIES, RARITY_KEYS_DESC, generateStone, normalizeStone, getBestRarity, getRarityChance
} from "./stones.js";
import { state, on, emit, getStones, canDigUnlimited } from "./state.js";
import { dbRef, update, readValue, serverTimestamp, serverNow } from "./firebase.js";
import { $, toast, errorText, openModal, createRarityBadge, formatDuration, formatPercent } from "./ui.js";
import { showStone } from "./stone-modal.js";

let timerId = null;
let digging = false;

function cooldownLeft() {
    if (canDigUnlimited()) return 0;
    return Math.max(0, (Number(state.lastDig) || 0) + DIG_COOLDOWN_MS - serverNow());
}

function stopTimer() {
    clearInterval(timerId);
    timerId = null;
}

/** Оновити кнопку і таймер. Синхронна, тож паралельні виклики не плодять інтервали. */
export function updateMineUI() {
    const btn = $("mine-btn");
    const timerEl = $("mine-timer");
    const progress = $("mine-progress");
    stopTimer();

    if (!state.username) return;

    const tick = () => {
        const left = cooldownLeft();
        const ready = left <= 0;
        btn.disabled = digging || !ready;
        btn.textContent = t(digging ? "btn_digging" : "btn_dig");
        $("mine-visual").classList.toggle("is-ready", ready && !digging);
        timerEl.classList.toggle("hidden", ready);
        if (ready) {
            progress.style.setProperty("--progress", "1");
            stopTimer();
        } else {
            timerEl.textContent = `${t("mine_cooldown")} ${formatDuration(left)}`;
            progress.style.setProperty("--progress", String(1 - left / DIG_COOLDOWN_MS));
        }
    };
    tick();
    if (cooldownLeft() > 0) timerId = setInterval(tick, 1000);
}

/** Перечитати lastDig із сервера (наприклад, копали з іншого пристрою). */
async function syncLastDig() {
    if (!state.username) return;
    try {
        state.lastDig = Number(await readValue(`users/${state.username}/lastDig`)) || 0;
    } catch { /* лишаємо як є */ }
    updateMineUI();
}

function playDigEffect(rarity) {
    const visual = $("mine-visual");
    const particles = $("mine-particles");
    const color = RARITIES[rarity]?.color || "#38bdf8";
    visual.style.setProperty("--dig-color", color);
    visual.classList.remove("digging");
    void visual.offsetWidth;
    visual.classList.add("digging");

    particles.replaceChildren();
    const count = 10 + RARITIES[rarity].order * 4;
    for (let i = 0; i < count; i++) {
        const spark = document.createElement("span");
        spark.className = "mine-spark";
        const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
        const dist = 50 + Math.random() * 90;
        spark.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
        spark.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
        spark.style.setProperty("--size", `${4 + Math.random() * 5}px`);
        particles.appendChild(spark);
    }

    return new Promise((resolve) => setTimeout(() => {
        visual.classList.remove("digging");
        particles.replaceChildren();
        resolve();
    }, 700));
}

async function digMine() {
    if (!state.username || digging) return;
    digging = true;
    updateMineUI();

    try {
        if (!canDigUnlimited()) {
            await syncLastDig();
            if (cooldownLeft() > 0) {
                toast("info", t("toast_cooldown"));
                return;
            }
        }

        const stone = generateStone();
        // lastMint — правила бази дозволяють створити лише один камінь за одне копання.
        const changes = {
            [`users/${state.username}/inventory/${stone.id}`]: stone,
            [`users/${state.username}/lastMint`]: stone.id
        };
        if (!canDigUnlimited()) changes[`users/${state.username}/lastDig`] = serverTimestamp();

        // Запис каменю і часу копання — одна атомарна операція.
        await Promise.all([playDigEffect(stone.rarity), update(dbRef(), changes)]);

        if (!canDigUnlimited()) state.lastDig = serverNow();
        state.inventory[stone.id] = normalizeStone(stone);
        emit("inventory");
        showStone(state.inventory[stone.id], "reveal");
    } catch (err) {
        console.error("digMine:", err);
        toast("error", errorText(err));
    } finally {
        digging = false;
        updateMineUI();
    }
}

function renderStats() {
    const stones = getStones();
    $("stat-total-stones").textContent = String(stones.length);
    const bestEl = $("stat-best-rarity");
    const best = getBestRarity(stones);
    bestEl.replaceChildren(best ? createRarityBadge(best) : document.createTextNode("—"));
}

function renderChances() {
    const body = $("chances-body");
    body.replaceChildren();
    for (const rarity of [...RARITY_KEYS_DESC].reverse()) {
        if (!RARITIES[rarity].weight) continue; // унікальні не випадають у шахті
        const row = document.createElement("tr");
        const nameCell = document.createElement("td");
        nameCell.appendChild(createRarityBadge(rarity));
        const barCell = document.createElement("td");
        barCell.className = "chance-bar-cell";
        const bar = document.createElement("span");
        bar.className = "chance-bar";
        const chance = getRarityChance(rarity);
        bar.style.setProperty("--w", `${Math.max(chance, 1.5)}%`);
        bar.style.setProperty("--c", RARITIES[rarity].color);
        barCell.appendChild(bar);
        const valueCell = document.createElement("td");
        valueCell.textContent = formatPercent(chance);
        row.append(nameCell, barCell, valueCell);
        body.appendChild(row);
    }
}

export function initMine() {
    $("mine-btn").addEventListener("click", digMine);
    $("btn-chances").addEventListener("click", () => {
        renderChances();
        openModal("chances-modal");
    });

    on("inventory", renderStats);
    on("lang", () => {
        renderStats();
        updateMineUI();
        renderChances();
    });
    on("login", () => {
        renderStats();
        updateMineUI();
    });
    on("logout", () => {
        stopTimer();
        digging = false;
    });
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) syncLastDig();
    });
}
