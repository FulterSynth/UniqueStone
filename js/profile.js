/* ==========================================================================
   ПРОФІЛІ: мій профіль і профіль іншого гравця
   ========================================================================== */
import { USERNAME_REGEX } from "./config.js";
import { t } from "./i18n.js";
import { RARITY_KEYS_DESC, normalizeStone, getStoneName, getRarityLabel, countByRarity } from "./stones.js";
import { createStoneSurface, paintStone } from "./stone-render.js";
import { state, on, getStones, getActiveStone } from "./state.js";
import { readValue } from "./firebase.js";
import {
    $, toast, openModal, isModalOpen, onModalClose, createRarityBadge, formatDate, paintAvatar
} from "./ui.js";
import { showStone, setActiveStone } from "./stone-modal.js";
import { renderAchievementGrid, getUnlocked, loadAchievements } from "./achievements.js";
import { openTradeModal } from "./trades.js";

let other = null; // { username, createdAt, stones, activeStone }
let otherRequest = 0;

function renderRarityPills(container, stones) {
    container.replaceChildren();
    const counts = countByRarity(stones);
    for (const rarity of RARITY_KEYS_DESC) {
        if (counts[rarity]) container.appendChild(createRarityBadge(rarity, `${getRarityLabel(rarity)} · ${counts[rarity]}`));
    }
}

function renderStoneSlot(slot, stone) {
    slot.replaceChildren();
    slot.classList.toggle("clickable", Boolean(stone));
    slot.dataset.rarity = stone?.rarity || "";
    if (!stone) {
        const msg = document.createElement("div");
        msg.className = "empty-msg";
        msg.textContent = t("profile_no_stone");
        slot.appendChild(msg);
        return;
    }
    const info = document.createElement("div");
    info.className = "info";
    const name = document.createElement("div");
    name.className = "s-name";
    name.textContent = getStoneName(stone);
    const rarity = document.createElement("div");
    rarity.className = "s-rarity";
    rarity.appendChild(createRarityBadge(stone.rarity));
    info.append(name, rarity);
    slot.append(createStoneSurface(stone, "mini-preview"), info);
}

function joinedText(ts) {
    return ts ? `${t("profile_joined")} ${formatDate(ts)}` : "";
}

/* ---------- Мій профіль ---------- */
function renderMyProfile() {
    paintAvatar($("profile-avatar"), state.username);
    $("profile-name").textContent = state.username;
    $("profile-created").textContent = joinedText(state.createdAt);
    renderRarityPills($("profile-rarity-pills"), getStones());

    const stone = getActiveStone();
    renderStoneSlot($("active-stone-slot"), stone);
    $("deactivate-stone-btn").classList.toggle("hidden", !stone);
    paintStone($("profile-preview"), $("profile-preview-pattern"), stone);
    renderAchievementGrid($("my-achievements"), $("my-ach-count"), getUnlocked());
}

export function openMyProfile() {
    if (!state.username) return;
    renderMyProfile();
    openModal("my-profile-modal");
}

/* ---------- Чужий профіль ---------- */
function renderOtherProfile() {
    if (!other) return;
    paintAvatar($("other-avatar"), other.username);
    $("other-name").textContent = other.username;
    $("other-created").textContent = joinedText(other.createdAt);
    renderRarityPills($("other-rarity-pills"), other.stones);
    renderStoneSlot($("other-active-stone"), other.activeStone);
    $("other-active-hint").classList.toggle("hidden", !other.activeStone);
    renderAchievementGrid($("other-achievements"), $("other-ach-count"), other.achievements);
}

/** Відкрити профіль гравця (свій — відкриває "Мій профіль"). */
export async function openProfile(username) {
    if (!username) return;
    if (username === state.username) return openMyProfile();
    if (!USERNAME_REGEX.test(username)) return;

    const request = ++otherRequest;
    try {
        // Читаємо лише потрібні поля, а не весь запис гравця.
        const [createdAt, activeId, inventory, achievements] = await Promise.all([
            readValue(`users/${username}/createdAt`),
            readValue(`users/${username}/activeStone`),
            readValue(`users/${username}/inventory`),
            loadAchievements(username)
        ]);
        if (request !== otherRequest) return;
        if (createdAt === null && inventory === null) {
            toast("error", t("profile_not_found"));
            return;
        }
        const stones = Object.entries(inventory || {})
            .map(([id, raw]) => normalizeStone(raw, id))
            .filter(Boolean);
        other = {
            username,
            createdAt: Number(createdAt) || 0,
            stones,
            activeStone: stones.find((s) => s.id === activeId) || null,
            achievements
        };
        renderOtherProfile();
        openModal("other-profile-modal");
    } catch (err) {
        console.error("openProfile:", err);
        toast("error", t("toast_offline"));
    }
}

export function initProfile() {
    $("top-user-btn").addEventListener("click", openMyProfile);
    $("active-stone-slot").addEventListener("click", () => {
        const stone = getActiveStone();
        if (stone) showStone(stone, "own");
    });
    $("deactivate-stone-btn").addEventListener("click", () => setActiveStone(null));
    $("other-active-stone").addEventListener("click", () => {
        if (other?.activeStone) showStone(other.activeStone, "other");
    });
    $("other-trade-btn").addEventListener("click", () => {
        if (other) openTradeModal(other.username);
    });
    onModalClose("other-profile-modal", () => { other = null; });

    const refreshMine = () => { if (isModalOpen("my-profile-modal")) renderMyProfile(); };
    on("inventory", refreshMine);
    on("achievements", refreshMine);
    on("lang", () => {
        refreshMine();
        if (isModalOpen("other-profile-modal")) renderOtherProfile();
    });
}
