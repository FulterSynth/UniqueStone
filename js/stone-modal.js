/* ==========================================================================
   МОДАЛКА КАМЕНЮ: знахідка в шахті, деталі свого або чужого каменю
   ========================================================================== */
import { t } from "./i18n.js";
import {
    getStoneName, getBaseColors, getPatternColors, getPatternLabel, getModLabel, getUniqueDescription
} from "./stones.js";
import { paintStone } from "./stone-render.js";
import { state, on, emit } from "./state.js";
import { dbRef, update } from "./firebase.js";
import {
    $, toast, errorText, openModal, closeModal, onModalClose, isModalOpen,
    confirmDialog, renderColorDots, setRarityBadge, setupMarquee, formatDate
} from "./ui.js";

const MODAL_ID = "stone-modal";

/** mode: "reveal" (щойно викопаний), "gift" (новий подарунок), "own" (з інвентарю), "other" (чужий). */
let current = { stone: null, mode: "own" };

export function showStone(stone, mode = "own") {
    if (!stone) return;
    current = { stone, mode };
    render();
    const modal = $(MODAL_ID);
    modal.classList.remove("reveal-burst");
    if (mode === "reveal" || mode === "gift") {
        void modal.offsetWidth; // перезапуск анімації
        modal.classList.add("reveal-burst");
    }
    openModal(MODAL_ID);
    setupMarquee($("stone-modal-name-wrap"), $("stone-modal-name"));
}

function render() {
    const { stone, mode } = current;
    if (!stone) return;
    const isOwn = mode !== "other";
    const isActive = isOwn && stone.id === state.activeStoneId;

    $(MODAL_ID).dataset.rarity = stone.rarity;
    const titleKey = mode === "gift" ? "gift_title" : mode === "reveal" ? "stone_found" : "stone_details_title";
    $("stone-modal-title").textContent = t(titleKey);
    paintStone($("stone-modal-preview"), $("stone-modal-pattern"), stone);

    $("stone-modal-name").textContent = getStoneName(stone);
    setRarityBadge($("stone-modal-rarity"), stone.rarity);
    const giftDesc = getUniqueDescription(stone);
    $("stone-modal-gift").classList.toggle("hidden", !giftDesc);
    $("stone-modal-gift-for").textContent = stone.giftFor ? t("stone_gift_for", { name: stone.giftFor }) : "";
    $("stone-modal-gift-desc").textContent = giftDesc;
    renderColorDots($("stone-modal-base-dots"), getBaseColors(stone));
    $("stone-modal-pattern-name").textContent = getPatternLabel(stone.pattern);

    const patColors = getPatternColors(stone);
    $("stone-modal-pat-row").classList.toggle("hidden", patColors.length === 0);
    renderColorDots($("stone-modal-pat-dots"), patColors);
    $("stone-modal-base-mod").textContent = getModLabel(stone.baseMod);
    $("stone-modal-pat-mod-row").classList.toggle("hidden", stone.pattern === "standard");
    $("stone-modal-pat-mod").textContent = getModLabel(stone.patternMod);

    $("stone-modal-glow-row").classList.toggle("hidden", !stone.hasGlow);
    renderColorDots($("stone-modal-glow-dots"), stone.hasGlow ? [stone.glowColor] : []);

    $("stone-modal-obtained-row").classList.toggle("hidden", !stone.obtainedAt);
    $("stone-modal-obtained").textContent = formatDate(stone.obtainedAt);

    const activateBtn = $("stone-modal-activate");
    activateBtn.classList.toggle("hidden", !isOwn);
    activateBtn.textContent = isActive ? `✕ ${t("btn_deactivate_stone")}` : `✓ ${t("btn_activate")}`;
    activateBtn.className = `btn ${isActive ? "btn-danger-outline" : "btn-primary"}${isOwn ? "" : " hidden"}`;
    $("stone-modal-delete").classList.toggle("hidden", mode !== "own");
}

/* ---------- Дії з каменями ---------- */
export async function setActiveStone(id) {
    try {
        await update(dbRef(`users/${state.username}`), { activeStone: id || null });
        state.activeStoneId = id || null;
        emit("inventory");
        toast("success", t(id ? "toast_activated" : "toast_deactivated"));
        return true;
    } catch (err) {
        toast("error", errorText(err));
        return false;
    }
}

async function deleteStone(stone) {
    const ok = await confirmDialog({
        title: t("confirm_delete_title"),
        message: t("confirm_delete_stone", { name: getStoneName(stone) }),
        confirmText: t("btn_delete")
    });
    if (!ok) return;
    try {
        const changes = { [`users/${state.username}/inventory/${stone.id}`]: null };
        if (state.activeStoneId === stone.id) changes[`users/${state.username}/activeStone`] = null;
        await update(dbRef(), changes);
        delete state.inventory[stone.id];
        if (state.activeStoneId === stone.id) state.activeStoneId = null;
        closeModal(MODAL_ID);
        emit("inventory");
        toast("info", t("toast_stone_deleted"));
    } catch (err) {
        toast("error", errorText(err));
    }
}

export function initStoneModal() {
    $("stone-modal-activate").addEventListener("click", async () => {
        const { stone, mode } = current;
        if (!stone || mode === "other") return;
        const wasActive = stone.id === state.activeStoneId;
        if (await setActiveStone(wasActive ? null : stone.id)) closeModal(MODAL_ID);
    });
    $("stone-modal-delete").addEventListener("click", () => {
        if (current.stone && current.mode === "own") deleteStone(current.stone);
    });
    onModalClose(MODAL_ID, () => {
        $("stone-modal-name").classList.remove("scrolling");
        current = { stone: null, mode: "own" };
    });

    on("lang", () => {
        if (isModalOpen(MODAL_ID)) {
            render();
            setupMarquee($("stone-modal-name-wrap"), $("stone-modal-name"));
        }
    });
    on("inventory", () => {
        if (!isModalOpen(MODAL_ID) || current.mode === "other") return;
        // Камінь могли видалити (наприклад, вайпом) — тоді закриваємо модалку.
        if (!state.inventory[current.stone?.id]) closeModal(MODAL_ID);
        else render();
    });
}
