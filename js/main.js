/* ==========================================================================
   UniqueStone — точка входу
   Збирає модулі разом: мова, вкладки, налаштування, вихід, автооновлення.
   ========================================================================== */
import { APP_VERSION, MIN_PASSWORD_LENGTH, VERSION_CHECK_INTERVAL_MS } from "./config.js";
import { t, getLang, setCurrentLang, applyStaticTranslations } from "./i18n.js";
import { normalizeStone } from "./stones.js";
import { state, on, emit, resetUserState, canWipe } from "./state.js";
import { dbRef, readValue, update } from "./firebase.js";
import {
    getUid, initAuth, tryAutoLogin, refreshAuthUI, changePassword, logoutSession, showAuthError, touchLastOnline
} from "./auth.js";
import {
    $, toast, errorText, openModal, closeModal, closeTopModal, closeAllModals, onModalClose,
    initConfirmDialog, confirmDialog, closeColorTooltip, isColorTooltipOpen, refreshMarquees, paintAvatar
} from "./ui.js";
import { initStoneModal, showStone } from "./stone-modal.js";
import { initMine } from "./mine.js";
import { initInventory } from "./inventory.js";
import { initChat, closeCtxMenu, isCtxMenuOpen, clearChatLocally } from "./chat.js";
import { initProfile } from "./profile.js";
import { initAchievements } from "./achievements.js";
import { initMarket } from "./market.js";

/* ---------- Мова ---------- */
function setLang(lang) {
    setCurrentLang(lang);
    const label = getLang() === "uk" ? "UA" : "EN";
    $("auth-lang-btn").textContent = label;
    $("btn-lang").textContent = label;
    applyStaticTranslations();
    refreshAuthUI();
    emit("lang");
}

const toggleLang = () => setLang(getLang() === "uk" ? "en" : "uk");

/* ---------- Вкладки ---------- */
function switchTab(tab) {
    if (!$(`page-${tab}`)) return;
    state.currentTab = tab;
    document.querySelectorAll(".page").forEach((p) => p.classList.toggle("active", p.id === `page-${tab}`));
    document.querySelectorAll(".nav-btn").forEach((b) => {
        const active = b.dataset.tab === tab;
        b.classList.toggle("active", active);
        b.setAttribute("aria-current", active ? "page" : "false");
    });
    closeCtxMenu();
    emit("tab", tab);
}

/* ---------- Вхід / вихід ---------- */
async function loadUserData() {
    // Читаємо окремі поля: правила бази не дозволяють читати запис гравця цілком.
    const path = (field) => `users/${state.username}/${field}`;
    const safeRead = (field) => readValue(path(field)).catch((err) => {
        console.error(`loadUserData(${field}):`, err);
        return null;
    });
    const uid = getUid();
    const [createdAt, lastDig, inventory, activeStone, isAdmin] = await Promise.all([
        ...["createdAt", "lastDig", "inventory", "activeStone"].map(safeRead),
        uid ? readValue(`admins/${uid}`).catch(() => null) : Promise.resolve(null)
    ]);
    state.isAdmin = isAdmin === true;
    state.createdAt = Number(createdAt) || 0;
    state.lastDig = Number(lastDig) || 0;
    state.inventory = {};
    for (const [id, raw] of Object.entries(inventory || {})) {
        const stone = normalizeStone(raw, id);
        if (stone) state.inventory[stone.id] = stone;
    }
    state.activeStoneId = state.inventory[activeStone] ? activeStone : null;
}

async function enterApp(username) {
    state.username = username;
    await loadUserData();

    paintAvatar($("top-avatar"), username);
    $("top-username").textContent = username;
    $("settings-username").textContent = username;
    $("wipe-btn").classList.toggle("hidden", !canWipe());

    document.body.classList.remove("booting");
    document.body.classList.add("in-app");
    $("auth-screen").classList.add("hidden");
    $("app-screen").classList.add("active");
    switchTab("mine");
    emit("login");
    emit("inventory");
    revealNewGifts();
}

/* ---------- Подарунки ---------- */
/** Показати урочисте відкриття унікального каменю, який гравець ще не бачив. */
function revealNewGifts() {
    const key = `us_seen_gifts_${state.username}`;
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(key) || "[]"); } catch { seen = []; }
    if (!Array.isArray(seen)) seen = [];
    const gift = Object.values(state.inventory).find((s) => s.uniqueKey && !seen.includes(s.id));
    if (!gift) return;
    seen.push(gift.id);
    try { localStorage.setItem(key, JSON.stringify(seen)); } catch { /* приватний режим */ }
    setTimeout(() => showStone(gift, "gift"), 600);
}

async function logout() {
    if (state.username) touchLastOnline(state.username);
    await logoutSession();
    emit("logout");
    resetUserState();
    closeCtxMenu();
    closeColorTooltip();
    closeAllModals();
    $("app-screen").classList.remove("active");
    $("auth-screen").classList.remove("hidden");
    document.body.classList.remove("in-app");
    toast("info", t("toast_logged_out"));
}

/* ---------- Налаштування ---------- */
async function onChangePassword(ev) {
    ev.preventDefault();
    const oldPass = $("settings-old-pass").value;
    const newPass = $("settings-new-pass").value;
    if (!oldPass || !newPass) return toast("error", t("toast_fill_all"));
    if (newPass.length < MIN_PASSWORD_LENGTH) return toast("error", t("toast_new_pass_short"));
    if (newPass === oldPass) return toast("error", t("toast_same_pass"));

    const btn = $("settings-submit");
    btn.disabled = true;
    try {
        await changePassword(state.username, oldPass, newPass);
        toast("success", t("toast_pass_changed"));
        closeModal("settings-modal");
    } catch (err) {
        showAuthError(err);
    } finally {
        btn.disabled = false;
    }
}

async function onWipe() {
    if (!canWipe()) return;
    const ok = await confirmDialog({
        title: t("wipe_title"),
        message: t("wipe_warning"),
        confirmText: t("btn_wipe_confirm")
    });
    if (!ok) return;
    try {
        await update(dbRef(), {
            "chat/messages": null,
            [`users/${state.username}/inventory`]: null,
            [`users/${state.username}/activeStone`]: null
        });
        state.inventory = {};
        state.activeStoneId = null;
        clearChatLocally();
        closeModal("settings-modal");
        emit("inventory");
        toast("success", t("toast_wipe_done"));
    } catch (err) {
        toast("error", errorText(err));
    }
}

/* ---------- Автооновлення ---------- */
const RELOAD_GUARD_KEY = "uniquestone_reloaded_for";

async function checkVersion() {
    if (!/^https?:$/.test(location.protocol)) return;
    try {
        const res = await fetch(`index.html?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return;
        const match = (await res.text()).match(/<meta\s+name=["']version["']\s+content=["']([^"']+)["']/i);
        const remote = match?.[1];
        if (!remote || remote === APP_VERSION) return;

        // Захист від нескінченного перезавантаження, якщо кеш віддає старий JS.
        let alreadyTried = false;
        try { alreadyTried = sessionStorage.getItem(RELOAD_GUARD_KEY) === remote; } catch { /* */ }

        if (document.hidden && !alreadyTried) {
            try { sessionStorage.setItem(RELOAD_GUARD_KEY, remote); } catch { /* */ }
            location.reload();
        } else {
            $("update-banner").classList.remove("hidden");
        }
    } catch { /* офлайн — перевіримо пізніше */ }
}

/* ---------- Події ---------- */
function bindEvents() {
    $("auth-lang-btn").addEventListener("click", toggleLang);
    $("btn-lang").addEventListener("click", toggleLang);
    $("btn-logout").addEventListener("click", logout);
    $("btn-settings").addEventListener("click", () => openModal("settings-modal"));
    $("settings-form").addEventListener("submit", onChangePassword);
    $("wipe-btn").addEventListener("click", onWipe);
    onModalClose("settings-modal", () => {
        $("settings-old-pass").value = "";
        $("settings-new-pass").value = "";
    });
    $("update-btn").addEventListener("click", () => location.reload());

    document.querySelectorAll(".nav-btn").forEach((btn) => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    $("color-tooltip-overlay").addEventListener("click", closeColorTooltip);

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
        // Закриваємо лише якщо і натиснули, і відпустили на фоні (а не виділяли текст).
        let downOnOverlay = false;
        overlay.addEventListener("pointerdown", (e) => { downOnOverlay = e.target === overlay; });
        overlay.addEventListener("click", (e) => {
            if (downOnOverlay && e.target === overlay) closeModal(overlay.id);
            downOnOverlay = false;
        });
    });

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        if (isColorTooltipOpen()) return closeColorTooltip();
        if (isCtxMenuOpen()) return closeCtxMenu();
        closeTopModal();
    });

    let resizeTimer = null;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => refreshMarquees(), 150);
    });
    on("tab", () => requestAnimationFrame(() => refreshMarquees($("app-screen"))));
}

/* ---------- Старт ---------- */
async function boot() {
    initConfirmDialog();
    initStoneModal();
    initMine();
    initInventory();
    initChat();
    initProfile();
    initAchievements();
    initMarket();
    initAuth(enterApp);
    bindEvents();
    setLang(getLang());
    document.querySelectorAll(".app-version").forEach((el) => { el.textContent = `v${APP_VERSION}`; });

    // Якщо сервер не відповідає — не тримаємо гравця на заставці вічно.
    const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 8000));
    const user = await Promise.race([tryAutoLogin(), timeout]);
    if (user) await enterApp(user);
    document.body.classList.remove("booting");

    checkVersion();
    setInterval(checkVersion, VERSION_CHECK_INTERVAL_MS);
    console.log(`%cUniqueStone v${APP_VERSION}`, "color:#38bdf8;font-weight:bold;font-size:14px;");
}

boot();
