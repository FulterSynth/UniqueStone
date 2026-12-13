/* ==========================================================================
   РЕЙТИНГ ГРАВЦІВ: очки за рідкість каменів у колекції
   ========================================================================== */
import { t } from "./i18n.js";
import {
    RARITY_POINTS, RARITY_KEYS_DESC, normalizeStone, getStoneScore, getBestRarity, getRarityLabel
} from "./stones.js";
import { state, on, getStones } from "./state.js";
import { readValue } from "./firebase.js";
import { $, toast, createRarityBadge, paintAvatar } from "./ui.js";
import { openProfile } from "./profile.js";

const CACHE_MS = 60 * 1000;
const TOP_N = 50;

let rows = null;
let loadedAt = 0;
let loading = null;

async function fetchRows() {
    const uids = (await readValue("uids")) || {};
    const names = [...new Set(Object.values(uids).filter((n) => typeof n === "string"))];
    const entries = await Promise.all(names.map(async (name) => {
        const raw = await readValue(`users/${name}/inventory`).catch(() => null);
        const stones = Object.entries(raw || {}).map(([id, s]) => normalizeStone(s, id)).filter(Boolean);
        return { name, score: getStoneScore(stones), count: stones.length, best: getBestRarity(stones) };
    }));
    return entries
        .filter((e) => e.count > 0 || e.name === state.username)
        .sort((a, b) => (b.score - a.score) || (b.count - a.count) || a.name.localeCompare(b.name));
}

export async function loadLeaderboard(force = false) {
    if (!state.username) return;
    if (!force && rows && Date.now() - loadedAt < CACHE_MS) return renderLeaderboard();
    if (loading) return loading;
    $("lb-refresh").disabled = true;
    $("lb-list").classList.add("loading");
    loading = fetchRows()
        .then((r) => {
            rows = r;
            loadedAt = Date.now();
        })
        .catch((err) => {
            console.error("leaderboard:", err);
            toast("error", t("toast_offline"));
        })
        .finally(() => {
            loading = null;
            $("lb-refresh").disabled = false;
            $("lb-list").classList.remove("loading");
            renderLeaderboard();
        });
    return loading;
}

function row(entry, rank) {
    const li = document.createElement("li");
    li.className = `lb-row${entry.name === state.username ? " me" : ""}`;
    li.dataset.rank = String(rank);
    li.dataset.user = entry.name;
    li.tabIndex = 0;
    li.setAttribute("role", "button");

    const pos = document.createElement("span");
    pos.className = "lb-rank";
    pos.textContent = ["🥇", "🥈", "🥉"][rank - 1] || String(rank);
    const avatar = document.createElement("div");
    avatar.className = "lb-avatar";
    paintAvatar(avatar, entry.name);
    const who = document.createElement("div");
    who.className = "lb-who";
    const name = document.createElement("strong");
    name.textContent = entry.name;
    const sub = document.createElement("span");
    sub.className = "lb-sub";
    sub.append(document.createTextNode(`💎 ${entry.count}`));
    if (entry.best) sub.append(" ", createRarityBadge(entry.best));
    who.append(name, sub);
    const score = document.createElement("span");
    score.className = "lb-score";
    score.textContent = entry.score.toLocaleString();
    li.append(pos, avatar, who, score);
    return li;
}

export function renderLeaderboard() {
    const list = $("lb-list");
    list.replaceChildren();

    // Свій рядок рахуємо з локального стану — він завжди свіжий.
    let data = rows ? rows.slice() : [];
    const mine = getStones();
    const me = { name: state.username, score: getStoneScore(mine), count: mine.length, best: getBestRarity(mine) };
    data = data.filter((e) => e.name !== me.name).concat(me)
        .sort((a, b) => (b.score - a.score) || (b.count - a.count) || a.name.localeCompare(b.name));

    const myRank = data.findIndex((e) => e.name === me.name) + 1;
    data.slice(0, TOP_N).forEach((e, i) => list.appendChild(row(e, i + 1)));
    if (myRank > TOP_N) {
        const gap = document.createElement("li");
        gap.className = "lb-gap";
        gap.textContent = "…";
        list.append(gap, row(me, myRank));
    }
    $("lb-my-rank").textContent = rows ? t("lb_my_rank", { rank: myRank, total: data.length, score: me.score }) : "";
}

function renderPoints() {
    const wrap = $("lb-points");
    wrap.replaceChildren();
    for (const r of [...RARITY_KEYS_DESC].reverse()) {
        wrap.appendChild(createRarityBadge(r, `${getRarityLabel(r)} · ${RARITY_POINTS[r]}`));
    }
}

export function initLeaderboard() {
    $("lb-refresh").addEventListener("click", () => loadLeaderboard(true));
    const open = (e) => {
        const li = e.target.closest(".lb-row");
        if (li && li.dataset.user) openProfile(li.dataset.user);
    };
    $("lb-list").addEventListener("click", open);
    $("lb-list").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") open(e); });

    renderPoints();
    on("lang", () => {
        renderPoints();
        if (state.username) renderLeaderboard();
    });
    on("inventory", () => { if (state.username && rows) renderLeaderboard(); });
    on("logout", () => {
        rows = null;
        loadedAt = 0;
        $("lb-list").replaceChildren();
    });
}
