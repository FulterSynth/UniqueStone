/* ==========================================================================
   ДОСЯГНЕННЯ: визначення, перевірка, збереження та показ у профілі
   Досягнення рахуються з колекції гравця. Отримане один раз
   зберігається в users/<логін>/achievements і вже не зникає.
   ========================================================================== */
import { t } from "./i18n.js";
import { RARITIES, PATTERN_IDS } from "./stones.js";
import { state, on, emit, getStones } from "./state.js";
import { dbRef, update, readValue, serverTimestamp } from "./firebase.js";
import { toast } from "./ui.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const hasRarity = (stones, rarity) => stones.some((s) => s.rarity === rarity);

/** Порядок тут = порядок показу в профілі. */
export const ACHIEVEMENTS = [
    { id: "first_stone",  icon: "🪨", check: (s) => s.length >= 1 },
    { id: "collector_10", icon: "🧺", check: (s) => s.length >= 10 },
    { id: "collector_25", icon: "🎒", check: (s) => s.length >= 25 },
    { id: "collector_50", icon: "🏛️", check: (s) => s.length >= 50 },
    { id: "find_rare",      icon: "🔹", check: (s) => hasRarity(s, "rare") },
    { id: "find_epic",      icon: "🔮", check: (s) => hasRarity(s, "epic") },
    { id: "find_legendary", icon: "👑", check: (s) => hasRarity(s, "legendary") },
    { id: "find_mythic",    icon: "🔥", check: (s) => hasRarity(s, "mythic") },
    { id: "full_set", icon: "🌈", check: (s) => Object.keys(RARITIES).every((r) => hasRarity(s, r)) },
    { id: "patterns", icon: "🧩", check: (s) => new Set(s.map((x) => x.pattern)).size >= 8 },
    { id: "glow",     icon: "✨", check: (s) => s.some((x) => x.hasGlow) },
    { id: "alchemist", icon: "⚒️", check: (s) => s.some((x) => x.origin === "merge") },
    { id: "trader",    icon: "🤝", check: (s) => s.some((x) => x.origin === "trade") },
    { id: "veteran",   icon: "📅", check: (_s, ctx) => ctx.createdAt > 0 && ctx.now - ctx.createdAt >= 30 * DAY_MS }
];

const KNOWN_IDS = new Set(ACHIEVEMENTS.map((a) => a.id));

/** id -> час отримання для поточного гравця (null — ще не завантажено). */
let unlocked = null;

export const getUnlocked = () => unlocked || {};
export const achievementName = (id) => t(`ach_${id}`);
export const achievementDesc = (id) => t(`ach_${id}_desc`);

/** Прочитати досягнення будь-якого гравця. */
export async function loadAchievements(username) {
    const raw = await readValue(`users/${username}/achievements`).catch(() => null);
    const out = {};
    for (const [id, ts] of Object.entries(raw || {})) {
        if (KNOWN_IDS.has(id)) out[id] = Number(ts) || 0;
    }
    return out;
}

async function check() {
    if (!state.username || unlocked === null) return;
    const stones = getStones();
    const ctx = { createdAt: state.createdAt, now: Date.now() };
    const fresh = ACHIEVEMENTS.filter((a) => !unlocked[a.id] && a.check(stones, ctx));
    if (fresh.length === 0) return;

    const changes = {};
    for (const a of fresh) {
        unlocked[a.id] = Date.now();
        changes[`users/${state.username}/achievements/${a.id}`] = serverTimestamp();
    }
    emit("achievements");
    try {
        await update(dbRef(), changes);
    } catch (err) {
        console.error("achievements:", err);
    }
    if (fresh.length === 1) {
        toast("success", `${fresh[0].icon} ${t("toast_achievement", { name: achievementName(fresh[0].id) })}`);
    } else {
        toast("success", `🏆 ${t("toast_achievements_many", { n: fresh.length })}`);
    }
}

/** Відмалювати сітку досягнень (для свого або чужого профілю). */
export function renderAchievementGrid(container, counterEl, got) {
    container.replaceChildren();
    let count = 0;
    for (const a of ACHIEVEMENTS) {
        const has = Boolean(got[a.id]);
        if (has) count++;
        const item = document.createElement("div");
        item.className = `ach-item${has ? " unlocked" : ""}`;
        item.title = `${achievementName(a.id)} — ${achievementDesc(a.id)}`;
        const icon = document.createElement("span");
        icon.className = "ach-icon";
        icon.textContent = has ? a.icon : "🔒";
        const name = document.createElement("span");
        name.className = "ach-name";
        name.textContent = achievementName(a.id);
        const desc = document.createElement("span");
        desc.className = "ach-desc";
        desc.textContent = achievementDesc(a.id);
        item.append(icon, name, desc);
        container.appendChild(item);
    }
    if (counterEl) counterEl.textContent = `${count} / ${ACHIEVEMENTS.length}`;
}

export function initAchievements() {
    on("login", () => {
        unlocked = null;
        const user = state.username;
        loadAchievements(user).then((got) => {
            if (state.username !== user) return;
            unlocked = got;
            emit("achievements");
            check();
        });
    });
    on("inventory", () => { if (unlocked) check(); });
    on("logout", () => { unlocked = null; });
}
