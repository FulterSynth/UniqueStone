/* ==========================================================================
   РИНОК: вкладка з розділами Рейтинг / Обміни / Кузня
   ========================================================================== */
import { state, on } from "./state.js";
import { $ } from "./ui.js";
import { initLeaderboard, loadLeaderboard } from "./leaderboard.js";
import { initTrades, renderTrades, pendingCount } from "./trades.js";
import { initForge, renderForge } from "./forge.js";

const SECTIONS = ["leaderboard", "trades", "forge"];
let section = "leaderboard";

export function showMarketSection(name) {
    if (!SECTIONS.includes(name)) return;
    section = name;
    document.querySelectorAll("#market-tabs .seg-btn").forEach((b) => {
        const active = b.dataset.section === name;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
    });
    SECTIONS.forEach((s) => $(`market-${s}`).classList.toggle("active", s === name));
    if (state.currentTab !== "market") return;
    if (name === "leaderboard") loadLeaderboard();
    if (name === "trades") renderTrades();
    if (name === "forge") renderForge();
}

function updateBadges() {
    const n = pendingCount();
    for (const id of ["market-badge", "trades-badge"]) {
        const el = $(id);
        el.textContent = String(n);
        el.classList.toggle("hidden", n === 0);
    }
}

export function initMarket() {
    initLeaderboard();
    initTrades();
    initForge();
    $("market-tabs").addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-btn");
        if (btn) showMarketSection(btn.dataset.section);
    });
    on("tab", (tab) => { if (tab === "market") showMarketSection(section); });
    on("trades", updateBadges);
    on("logout", () => {
        section = "leaderboard";
        showMarketSection(section);
        updateBadges();
    });
}
