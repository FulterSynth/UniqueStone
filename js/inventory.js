/* ==========================================================================
   ІНВЕНТАР: сітка каменів, фільтр за рідкістю, сортування
   ========================================================================== */
import { t } from "./i18n.js";
import { RARITY_KEYS_DESC, getStoneName, getRarityLabel, getRarityOrder, countByRarity } from "./stones.js";
import { createStoneSurface } from "./stone-render.js";
import { state, on, getStones } from "./state.js";
import { $, createRarityBadge, setupMarquee } from "./ui.js";
import { showStone } from "./stone-modal.js";

let sortMode = "rarity"; // "rarity" | "date"
let filter = "all";

function sortStones(stones) {
    return stones.sort((a, b) => {
        if (sortMode === "rarity") {
            const diff = getRarityOrder(b.rarity) - getRarityOrder(a.rarity);
            if (diff !== 0) return diff;
        }
        return (b.obtainedAt || 0) - (a.obtainedAt || 0);
    });
}

function renderFilters(allStones) {
    const wrap = $("rarity-filters");
    const counts = countByRarity(allStones);
    // Якщо вибраної рідкості більше немає — повертаємось до "Усі".
    if (filter !== "all" && !counts[filter]) filter = "all";

    const chips = [["all", t("filter_all"), allStones.length]]
        .concat(RARITY_KEYS_DESC
            .filter((r) => r !== "unique" || counts[r]) // чіп "Унікальні" — лише якщо такі є
            .map((r) => [r, getRarityLabel(r), counts[r]]));

    wrap.replaceChildren();
    for (const [key, label, count] of chips) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `filter-chip${key === filter ? " active" : ""}`;
        chip.dataset.rarity = key;
        chip.setAttribute("role", "tab");
        chip.setAttribute("aria-selected", String(key === filter));
        chip.disabled = key !== "all" && !count;
        const text = document.createElement("span");
        text.textContent = label;
        const num = document.createElement("span");
        num.className = "chip-count";
        num.textContent = String(count || 0);
        chip.append(text, num);
        wrap.appendChild(chip);
    }
}

function createCard(stone) {
    const isActive = stone.id === state.activeStoneId;
    const card = document.createElement("button");
    card.type = "button";
    card.className = `inv-card${isActive ? " is-active" : ""}`;
    card.dataset.rarity = stone.rarity;
    card.dataset.stoneId = stone.id;

    if (isActive) {
        const badge = document.createElement("span");
        badge.className = "active-badge";
        badge.textContent = `✓ ${t("active_badge")}`;
        card.appendChild(badge);
    }

    const preview = createStoneSurface(stone, "stone-preview");

    const nameWrap = document.createElement("span");
    nameWrap.className = "stone-name marquee-container";
    const nameText = document.createElement("span");
    nameText.className = "marquee-text";
    nameText.textContent = getStoneName(stone);
    nameWrap.appendChild(nameText);

    const rarity = document.createElement("span");
    rarity.className = "stone-rarity";
    rarity.appendChild(createRarityBadge(stone.rarity));

    card.append(preview, nameWrap, rarity);
    return card;
}

export function renderInventory() {
    const grid = $("inventory-grid");
    const empty = $("inv-empty");
    const allStones = getStones();
    $("inv-count").textContent = String(allStones.length);
    $("sort-btn").textContent = t(sortMode === "rarity" ? "sort_rarity" : "sort_date");
    renderFilters(allStones);

    const stones = sortStones(filter === "all" ? allStones : allStones.filter((s) => s.rarity === filter));
    grid.replaceChildren();

    if (stones.length === 0) {
        $("inv-empty-text").textContent = t(allStones.length === 0 ? "inv_empty" : "inv_filter_empty");
        empty.classList.remove("hidden");
        grid.classList.add("hidden");
        return;
    }
    empty.classList.add("hidden");
    grid.classList.remove("hidden");

    const fragment = document.createDocumentFragment();
    stones.forEach((s) => fragment.appendChild(createCard(s)));
    grid.appendChild(fragment);

    // Біжучий рядок рахуємо лише коли вкладка видима (інакше ширина = 0).
    if (state.currentTab === "inventory") {
        grid.querySelectorAll(".stone-name").forEach((wrap) => setupMarquee(wrap, wrap.firstElementChild));
    }
}

export function initInventory() {
    $("sort-btn").addEventListener("click", () => {
        sortMode = sortMode === "rarity" ? "date" : "rarity";
        renderInventory();
    });
    $("rarity-filters").addEventListener("click", (e) => {
        const chip = e.target.closest(".filter-chip");
        if (!chip || chip.disabled) return;
        filter = chip.dataset.rarity;
        renderInventory();
    });
    $("inventory-grid").addEventListener("click", (e) => {
        const card = e.target.closest(".inv-card");
        const stone = card && state.inventory[card.dataset.stoneId];
        if (stone) showStone(stone, "own");
    });

    on("inventory", renderInventory);
    on("lang", renderInventory);
    on("login", renderInventory);
    on("tab", (tab) => { if (tab === "inventory") renderInventory(); });
    on("logout", () => {
        filter = "all";
        sortMode = "rarity";
        $("inventory-grid").replaceChildren();
    });
}
