/* ==========================================================================
   КУЗНЯ: три камені однакової рідкості -> один камінь вищої рідкості
   ========================================================================== */
import { t } from "./i18n.js";
import {
    NEXT_RARITY, generateStone, normalizeStone, getRarityLabel, serializeStone
} from "./stones.js";
import { createStoneSurface } from "./stone-render.js";
import { state, on, emit, getStones } from "./state.js";
import { dbRef, update } from "./firebase.js";
import { $, toast, errorText, confirmDialog, createRarityBadge } from "./ui.js";
import { showStone } from "./stone-modal.js";
import { fillPickGrid, byRarityThenDate } from "./stone-pick.js";

export const FORGE_COST = 3;

/** Вибрані id у порядку вибору. */
let picked = [];
let forging = false;

const pickedStones = () => picked.map((id) => state.inventory[id]).filter(Boolean);
const pickedRarity = () => pickedStones()[0]?.rarity || null;

function renderSlots() {
    const slots = $("forge-slots");
    slots.replaceChildren();
    const stones = pickedStones();
    for (let i = 0; i < FORGE_COST; i++) {
        const slot = document.createElement("button");
        slot.type = "button";
        slot.className = "forge-slot";
        const stone = stones[i];
        if (stone) {
            slot.dataset.rarity = stone.rarity;
            slot.dataset.stoneId = stone.id;
            slot.classList.add("filled");
            slot.appendChild(createStoneSurface(stone, "pick-preview"));
            slot.setAttribute("aria-label", t("forge_remove"));
        } else {
            slot.disabled = true;
            slot.textContent = "+";
        }
        slots.appendChild(slot);
    }

    const result = $("forge-result");
    result.replaceChildren();
    const from = pickedRarity();
    const to = from && NEXT_RARITY[from];
    result.dataset.rarity = to || "";
    const q = document.createElement("span");
    q.className = "forge-q";
    q.textContent = "?";
    result.appendChild(q);
    if (to) result.appendChild(createRarityBadge(to));

    const ready = stones.length === FORGE_COST && Boolean(to) && !forging;
    $("forge-btn").disabled = !ready;
    $("forge-btn").textContent = forging ? t("btn_forging") : t("btn_forge");
}

function renderGrid() {
    const all = getStones().filter((s) => NEXT_RARITY[s.rarity]).sort(byRarityThenDate);
    const rarity = pickedRarity();
    const full = picked.length >= FORGE_COST;
    $("forge-empty").classList.toggle("hidden", all.length > 0);
    $("forge-grid").classList.toggle("hidden", all.length === 0);
    fillPickGrid($("forge-grid"), all, (s) => {
        const selected = picked.includes(s.id);
        return {
            selected,
            active: s.id === state.activeStoneId,
            disabled: !selected && (full || (rarity && s.rarity !== rarity))
        };
    });
}

export function renderForge() {
    // Камені могли зникнути (обмін, видалення) — прибираємо їх із вибору.
    picked = picked.filter((id) => state.inventory[id]);
    renderSlots();
    renderGrid();
}

function toggle(id) {
    if (forging) return;
    if (picked.includes(id)) picked = picked.filter((x) => x !== id);
    else if (picked.length < FORGE_COST) picked.push(id);
    renderForge();
}

async function forge() {
    const stones = pickedStones();
    const from = pickedRarity();
    const to = NEXT_RARITY[from];
    if (forging || stones.length !== FORGE_COST || !to || stones.some((s) => s.rarity !== from)) return;

    const ok = await confirmDialog({
        title: t("forge_confirm_title"),
        message: t("forge_confirm", { n: FORGE_COST, from: getRarityLabel(from), to: getRarityLabel(to) }),
        confirmText: t("btn_forge"),
        danger: false
    });
    if (!ok) return;

    forging = true;
    renderSlots();
    $("forge-bench").classList.add("forging");

    const stone = generateStone(to);
    const record = serializeStone(normalizeStone(stone), { origin: "merge", mergedFrom: stones.map((s) => s.id) });
    const base = `users/${state.username}`;
    const changes = {
        [`${base}/inventory/${stone.id}`]: record,
        [`${base}/lastMint`]: stone.id
    };
    for (const s of stones) changes[`${base}/inventory/${s.id}`] = null;
    if (stones.some((s) => s.id === state.activeStoneId)) changes[`${base}/activeStone`] = null;

    try {
        await Promise.all([update(dbRef(), changes), new Promise((r) => setTimeout(r, 900))]);
        for (const s of stones) delete state.inventory[s.id];
        if (!state.inventory[state.activeStoneId]) state.activeStoneId = null;
        state.inventory[stone.id] = normalizeStone(record);
        picked = [];
        emit("inventory");
        showStone(state.inventory[stone.id], "reveal");
    } catch (err) {
        console.error("forge:", err);
        toast("error", errorText(err));
    } finally {
        forging = false;
        $("forge-bench").classList.remove("forging");
        renderForge();
    }
}

export function initForge() {
    $("forge-grid").addEventListener("click", (e) => {
        const card = e.target.closest(".pick-card");
        if (card && !card.disabled) toggle(card.dataset.stoneId);
    });
    $("forge-slots").addEventListener("click", (e) => {
        const slot = e.target.closest(".forge-slot.filled");
        if (slot) toggle(slot.dataset.stoneId);
    });
    $("forge-btn").addEventListener("click", forge);

    const refresh = () => { if (state.username) renderForge(); };
    on("inventory", refresh);
    on("lang", refresh);
    on("logout", () => {
        picked = [];
        $("forge-grid").replaceChildren();
    });
}
