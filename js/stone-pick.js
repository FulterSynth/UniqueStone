/* ==========================================================================
   КОМПАКТНІ КАРТКИ КАМЕНІВ для вибору (Кузня, обмін) і для списків
   ========================================================================== */
import { getStoneName, getRarityOrder } from "./stones.js";
import { createStoneSurface } from "./stone-render.js";

/** Кнопка-картка каменю. selected / disabled керують виглядом. */
export function createPickCard(stone, { selected = false, disabled = false, active = false } = {}) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `pick-card${selected ? " selected" : ""}${active ? " is-active" : ""}`;
    card.dataset.rarity = stone.rarity;
    card.dataset.stoneId = stone.id;
    card.disabled = disabled;
    card.title = getStoneName(stone);
    card.setAttribute("aria-pressed", String(selected));
    card.appendChild(createStoneSurface(stone, "pick-preview"));
    return card;
}

/** Невелике прев'ю каменю (без кнопки) для рядків обміну. */
export function createStoneChip(stone) {
    const chip = document.createElement("div");
    chip.className = "stone-chip";
    chip.dataset.rarity = stone.rarity;
    chip.title = getStoneName(stone);
    chip.appendChild(createStoneSurface(stone, "pick-preview"));
    return chip;
}

/** Сортування: спершу рідкісніші, потім новіші. */
export const byRarityThenDate = (a, b) =>
    (getRarityOrder(b.rarity) - getRarityOrder(a.rarity)) || ((b.obtainedAt || 0) - (a.obtainedAt || 0));

/** Заповнити сітку картками. */
export function fillPickGrid(grid, stones, opts) {
    grid.replaceChildren();
    const frag = document.createDocumentFragment();
    for (const s of stones) frag.appendChild(createPickCard(s, opts(s)));
    grid.appendChild(frag);
}
