import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
    getDatabase, ref, set, get, child, update, remove, push,
    onChildAdded, onChildChanged, onChildRemoved, query, limitToLast
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

/* ==========================================================================
   КОНФІГУРАЦІЯ
   ========================================================================== */
const APP_VERSION = "1.2.0";
const DIG_COOLDOWN_MS = 12 * 60 * 60 * 1000;
const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,20}$/;

// УВАГА: Для продакшену перенесіть права адміністратора в Firebase Security Rules + Firebase Auth
const ADMIN_CONFIG = {
    unlimitedDigUser: "Fulter",
    wipeUser: "Fulter"
};

const firebaseConfig = {
    apiKey: "AIzaSyDGltUohufVAc-FMIbO1sIvpd6xWSiaKdU",
    authDomain: "uniquestone.firebaseapp.com",
    databaseURL: "https://uniquestone-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "uniquestone",
    storageBucket: "uniquestone.firebasestorage.app",
    messagingSenderId: "114557024409",
    appId: "1:114557024409:web:23f1e0ad213e9cf7d2e008",
    measurementId: "G-TZ6SZXTJTF"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

/* ==========================================================================
   СТАН ЗАСТОСУНКУ
   ========================================================================== */
const state = {
    mode: "login",
    currentUsername: "",
    currentLang: loadSavedLang(),
    currentTab: "mine",
    chatStarted: false,
    chatUnsubscribers: [],
    inventory: {},
    activeStoneId: null,
    inventorySort: "rarity",
    inventoryFilter: "all",
    pendingRevealStone: null,
    pendingDetailStone: null,
    viewingOtherStone: null,
    viewingOtherUsername: "",
    mineTimerInterval: null,
    ctxTargetMsgId: null,
    ctxTargetText: "",
    tooltipTimer: null,
    otherStyles: {}
};

function loadSavedLang() {
    try {
        const saved = localStorage.getItem("uniquestone_lang");
        return saved === "en" ? "en" : "uk";
    } catch {
        return "uk";
    }
}

/* ==========================================================================
   ДАНІ ГРИ ТА ЛОКАЛІЗАЦІЯ
   ========================================================================== */
const RARITIES = {
    common:    { order: 1, weight: 60,  label_uk: "Звичайний",   label_en: "Common",    badge: "rarity-common" },
    rare:      { order: 2, weight: 25,  label_uk: "Рідкісний",   label_en: "Rare",      badge: "rarity-rare" },
    epic:      { order: 3, weight: 11,  label_uk: "Епічний",     label_en: "Epic",      badge: "rarity-epic" },
    legendary: { order: 4, weight: 3.5, label_uk: "Легендарний", label_en: "Legendary", badge: "rarity-legendary" },
    mythic:    { order: 5, weight: 0.5, label_uk: "Міфічний",    label_en: "Mythic",    badge: "rarity-mythic" }
};

const PATTERNS_BY_RARITY = {
    common:    ["standard", "dots", "grid"],
    rare:      ["standard", "dots", "grid", "stripes", "waves", "hex"],
    epic:      ["standard", "dots", "grid", "stripes", "waves", "hex", "leopard", "stars", "cracks"],
    legendary: ["standard", "dots", "grid", "stripes", "waves", "hex", "leopard", "stars", "cracks", "diamonds", "shards", "spiral", "nacre"],
    mythic:    ["standard", "dots", "grid", "stripes", "waves", "hex", "leopard", "stars", "cracks", "diamonds", "shards", "spiral", "nacre"]
};

const MODS_BY_RARITY = {
    common:    ["solid"],
    rare:      ["solid", "gradient"],
    epic:      ["solid", "gradient", "shimmer"],
    legendary: ["solid", "gradient", "shimmer", "pulse"],
    mythic:    ["solid", "gradient", "shimmer", "pulse", "wave"]
};

const PATTERN_MODS_BY_RARITY = {
    common:    ["solid", "gradient"],
    rare:      ["solid", "gradient"],
    epic:      ["solid", "gradient", "shimmer"],
    legendary: ["solid", "gradient", "shimmer", "pulse"],
    mythic:    ["solid", "gradient", "shimmer", "pulse", "wave"]
};

const HUE_NAMES = {
    uk: [
        { min: 0, max: 10, name: "Багряний" }, { min: 10, max: 20, name: "Червоний" },
        { min: 20, max: 35, name: "Кораловий" }, { min: 35, max: 45, name: "Помаранчевий" },
        { min: 45, max: 55, name: "Бурштиновий" }, { min: 55, max: 65, name: "Золотий" },
        { min: 65, max: 80, name: "Жовтий" }, { min: 80, max: 100, name: "Лимонний" },
        { min: 100, max: 130, name: "Салатовий" }, { min: 130, max: 150, name: "Смарагдовий" },
        { min: 150, max: 170, name: "М'ятний" }, { min: 170, max: 190, name: "Бірюзовий" },
        { min: 190, max: 210, name: "Блакитний" }, { min: 210, max: 230, name: "Небесний" },
        { min: 230, max: 250, name: "Синій" }, { min: 250, max: 270, name: "Індиго" },
        { min: 270, max: 290, name: "Фіолетовий" }, { min: 290, max: 310, name: "Бузковий" },
        { min: 310, max: 330, name: "Пурпуровий" }, { min: 330, max: 345, name: "Малиновий" },
        { min: 345, max: 360, name: "Рожевий" }
    ],
    en: [
        { min: 0, max: 10, name: "Crimson" }, { min: 10, max: 20, name: "Red" },
        { min: 20, max: 35, name: "Coral" }, { min: 35, max: 45, name: "Orange" },
        { min: 45, max: 55, name: "Amber" }, { min: 55, max: 65, name: "Golden" },
        { min: 65, max: 80, name: "Yellow" }, { min: 80, max: 100, name: "Lemon" },
        { min: 100, max: 130, name: "Lime" }, { min: 130, max: 150, name: "Emerald" },
        { min: 150, max: 170, name: "Mint" }, { min: 170, max: 190, name: "Turquoise" },
        { min: 190, max: 210, name: "Sky" }, { min: 210, max: 230, name: "Azure" },
        { min: 230, max: 250, name: "Blue" }, { min: 250, max: 270, name: "Indigo" },
        { min: 270, max: 290, name: "Violet" }, { min: 290, max: 310, name: "Lilac" },
        { min: 310, max: 330, name: "Purple" }, { min: 330, max: 345, name: "Magenta" },
        { min: 345, max: 360, name: "Pink" }
    ]
};

const LIGHT_MODS = {
    uk: { light: "світлий", dark: "темний", vivid: "насичений", pale: "блідий" },
    en: { light: "light", dark: "dark", vivid: "vivid", pale: "pale" }
};

const MOD_LABELS = {
    solid:    { uk: "суцільний", en: "solid" },
    gradient: { uk: "градієнт",  en: "gradient" },
    shimmer:  { uk: "перелив",   en: "shimmer" },
    pulse:    { uk: "пульсація", en: "pulse" },
    wave:     { uk: "хвиля",     en: "wave" }
};

const PATTERN_LABELS = {
    uk: {
        standard: "Стандарт", dots: "Точки", grid: "Сітка", stripes: "Смуги",
        waves: "Хвилі", hex: "Шестикутники", leopard: "Леопард", stars: "Зорі",
        cracks: "Тріщини", diamonds: "Ромби", shards: "Уламки", spiral: "Спіраль", nacre: "Перламутр"
    },
    en: {
        standard: "Standard", dots: "Dots", grid: "Grid", stripes: "Stripes",
        waves: "Waves", hex: "Hex", leopard: "Leopard", stars: "Stars",
        cracks: "Cracks", diamonds: "Diamonds", shards: "Shards", spiral: "Spiral", nacre: "Nacre"
    }
};

const I18N = {
    uk: {
        ph_username: "Логін (латиниця, цифри, _ -)", ph_password: "Пароль",
        ph_new_password: "Новий пароль", ph_old_password: "Старий пароль",
        btn_login: "Увійти", btn_register: "Створити акаунт", btn_change_pass: "Змінити пароль",
        btn_cancel: "Скасувати", btn_close: "Закрити", btn_activate: "Активувати",
        btn_deactivate_stone: "Зняти активний камінь", btn_delete_stone: "🗑 Видалити камінь",
        btn_wipe: "⚠ Вайп", btn_chances: "🎲 Шанси",
        toggle_to_register: "Ще немає акаунта? Зареєструватись",
        toggle_to_login: "Вже є акаунт? Увійти",
        toggle_back_to_login: "Повернутися до входу",
        toggle_change_pass: "Змінити пароль",
        tab_mine: "Шахта", tab_inventory: "Інвентар", tab_chat: "Чат", tab_market: "Ринок",
        btn_dig: "Викопати камінь", btn_digging: "Копаємо...", mine_cooldown: "Наступне викопування через",
        stats_total: "Усього каменів", stats_best: "Найрідкісніший",
        filter_all: "Усі",
        inv_empty: "Інвентар порожній. Викопайте перший камінь у шахті!",
        inv_filter_empty: "Каменів цієї рідкості ще немає.",
        sort_rarity: "↓ Рідкість", sort_date: "↓ Дата",
        chat_empty: "Повідомлень ще немає. Напишіть першим!",
        chat_placeholder: "Напишіть повідомлення...", chat_send: "Надіслати",
        chat_deleted: "{name} видалив повідомлення",
        ctx_copy: "📋 Копіювати", ctx_delete: "🗑 Видалити",
        settings_title: "Налаштування", settings_user: "Користувач: ",
        stone_found: "Ви знайшли камінь!", stone_rarity: "Рідкість:", stone_pattern: "Патерн:",
        stone_obtained: "Отримано:", stone_base_color: "Колір бази:", stone_pattern_color: "Колір патерну:",
        stone_base_mod: "Модифікатор бази:", stone_pattern_mod: "Модифікатор патерну:",
        stone_glow: "Світіння:", stone_details_title: "Деталі каменю", active_badge: "Активний",
        rarity_common: "Звичайний", rarity_rare: "Рідкісний", rarity_epic: "Епічний",
        rarity_legendary: "Легендарний", rarity_mythic: "Міфічний",
        profile_title: "Мій профіль", profile_other_title: "Профіль гравця",
        profile_joined: "З нами з", profile_active_stone: "Активний камінь",
        profile_no_stone: "Немає активного каменю",
        profile_active_note: "Активний камінь визначає стиль ваших повідомлень у чаті.",
        profile_active_hint: "Натисніть на камінь, щоб побачити деталі.",
        profile_preview: "Попередній перегляд", profile_preview_text: "Привіт! Це моє повідомлення.",
        chances_title: "Шанси рідкості", chances_rarity: "Рідкість", chances_chance: "Шанс",
        chances_note: "Вища рідкість відкриває нові патерни, анімовані модифікатори та світіння.",
        market_title: "Ринок", market_desc: "Тут незабаром з'явиться ринок, де можна буде обмінювати та продавати унікальні камені.",
        wipe_title: "⚠ Вайп", wipe_warning: "Це видалить ВЕСЬ чат для всіх гравців і очистить ваш інвентар. Дію не можна скасувати!",
        confirm_delete_stone: "Видалити цей камінь назавжди?",
        toast_wipe_done: "Вайп виконано! Чат і інвентар очищено.",
        toast_fill_all: "Заповніть усі поля!",
        toast_login_invalid: "Логін: 3–20 символів (латиниця, цифри, _ або -)",
        toast_pass_short: "Пароль має бути мінімум 4 символи!",
        toast_user_exists: "Такий користувач вже існує!",
        toast_wrong_creds: "Невірний логін або пароль!",
        toast_wrong_old_pass: "Невірний старий пароль!",
        toast_enter_new_pass: "Введіть новий пароль!",
        toast_new_pass_short: "Новий пароль має бути мінімум 4 символи!",
        toast_register_ok: "Акаунт створено! Вітаємо!",
        toast_pass_changed: "Пароль успішно змінено!",
        toast_wait: "Зачекайте...", toast_error: "Помилка: ",
        toast_logged_out: "Ви вийшли з акаунта",
        toast_chat_empty: "Повідомлення не може бути порожнім",
        toast_copied: "Скопійовано!",
        toast_cooldown: "Шахта ще відновлюється!",
        toast_activated: "Камінь активовано!",
        toast_deactivated: "Активний камінь знято!",
        toast_stone_deleted: "Камінь видалено з інвентарю"
    },
    en: {
        ph_username: "Username (letters, digits, _ -)", ph_password: "Password",
        ph_new_password: "New password", ph_old_password: "Old password",
        btn_login: "Log in", btn_register: "Create account", btn_change_pass: "Change password",
        btn_cancel: "Cancel", btn_close: "Close", btn_activate: "Activate",
        btn_deactivate_stone: "Remove active stone", btn_delete_stone: "🗑 Delete stone",
        btn_wipe: "⚠ Wipe", btn_chances: "🎲 Odds",
        toggle_to_register: "No account yet? Sign up",
        toggle_to_login: "Already have an account? Log in",
        toggle_back_to_login: "Back to login",
        toggle_change_pass: "Change password",
        tab_mine: "Mine", tab_inventory: "Inventory", tab_chat: "Chat", tab_market: "Market",
        btn_dig: "Dig a stone", btn_digging: "Digging...", mine_cooldown: "Next dig in",
        stats_total: "Total stones", stats_best: "Rarest stone",
        filter_all: "All",
        inv_empty: "Inventory is empty. Dig your first stone in the mine!",
        inv_filter_empty: "No stones of this rarity yet.",
        sort_rarity: "↓ Rarity", sort_date: "↓ Date",
        chat_empty: "No messages yet. Be the first to write!",
        chat_placeholder: "Type a message...", chat_send: "Send",
        chat_deleted: "{name} deleted a message",
        ctx_copy: "📋 Copy", ctx_delete: "🗑 Delete",
        settings_title: "Settings", settings_user: "User: ",
        stone_found: "You found a stone!", stone_rarity: "Rarity:", stone_pattern: "Pattern:",
        stone_obtained: "Obtained:", stone_base_color: "Base color:", stone_pattern_color: "Pattern color:",
        stone_base_mod: "Base modifier:", stone_pattern_mod: "Pattern modifier:",
        stone_glow: "Glow:", stone_details_title: "Stone details", active_badge: "Active",
        rarity_common: "Common", rarity_rare: "Rare", rarity_epic: "Epic",
        rarity_legendary: "Legendary", rarity_mythic: "Mythic",
        profile_title: "My profile", profile_other_title: "Player profile",
        profile_joined: "Joined", profile_active_stone: "Active stone",
        profile_no_stone: "No active stone",
        profile_active_note: "Active stone determines the style of your chat messages.",
        profile_active_hint: "Tap the stone to see details.",
        profile_preview: "Preview", profile_preview_text: "Hi! This is my message.",
        chances_title: "Rarity odds", chances_rarity: "Rarity", chances_chance: "Chance",
        chances_note: "Higher rarity unlocks new patterns, animated modifiers, and glow effects.",
        market_title: "Market", market_desc: "The market will appear here soon so you can trade and sell unique stones.",
        wipe_title: "⚠ Wipe", wipe_warning: "This will delete the ENTIRE chat for all players and clear your inventory. This action cannot be undone!",
        confirm_delete_stone: "Permanently delete this stone?",
        toast_wipe_done: "Wipe done! Chat and inventory cleared.",
        toast_fill_all: "Fill in all fields!",
        toast_login_invalid: "Username: 3–20 chars (letters, digits, _ or -)",
        toast_pass_short: "Password must be at least 4 characters!",
        toast_user_exists: "This user already exists!",
        toast_wrong_creds: "Wrong username or password!",
        toast_wrong_old_pass: "Wrong old password!",
        toast_enter_new_pass: "Enter a new password!",
        toast_new_pass_short: "New password must be at least 4 characters!",
        toast_register_ok: "Account created! Welcome!",
        toast_pass_changed: "Password changed successfully!",
        toast_wait: "Please wait...", toast_error: "Error: ",
        toast_logged_out: "You have logged out",
        toast_chat_empty: "Message cannot be empty",
        toast_copied: "Copied!",
        toast_cooldown: "The mine is still recovering!",
        toast_activated: "Stone activated!",
        toast_deactivated: "Active stone removed!",
        toast_stone_deleted: "Stone deleted from inventory"
    }
};

/* ==========================================================================
   УТИЛІТИ
   ========================================================================== */
const $ = (id) => document.getElementById(id);

function t(key) {
    return I18N[state.currentLang]?.[key] || key;
}

function getRarityLabel(rarity) {
    const r = RARITIES[rarity] || RARITIES.common;
    return state.currentLang === "uk" ? r.label_uk : r.label_en;
}

function getPatternLabel(pattern) {
    return PATTERN_LABELS[state.currentLang]?.[pattern] || pattern;
}

function getModLabel(mod) {
    const m = MOD_LABELS[mod] || MOD_LABELS.solid;
    return state.currentLang === "uk" ? m.uk : m.en;
}

function formatDate(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
}

function formatTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

async function sha256(text) {
    const buf = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function toast(type, msg) {
    const container = $("toast-container");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
        el.classList.add("hide");
        setTimeout(() => el.remove(), 300);
    }, 2800);
}

/* ==========================================================================
   ГЕНЕРАЦІЯ КАМЕНІВ ТА КОЛЬОРІВ
   ========================================================================== */
function randomRarity() {
    const total = Object.values(RARITIES).reduce((sum, r) => sum + r.weight, 0);
    let roll = Math.random() * total;
    for (const [key, r] of Object.entries(RARITIES)) {
        if (roll < r.weight) return key;
        roll -= r.weight;
    }
    return "common";
}

function hslToHex(h, s, l) {
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToHsl(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h /= 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function colorName(hex) {
    const hsl = hexToHsl(hex);
    const list = HUE_NAMES[state.currentLang] || HUE_NAMES.uk;
    let baseName = list[0].name;
    for (const item of list) {
        if (hsl.h >= item.min && hsl.h < item.max) {
            baseName = item.name;
            break;
        }
    }
    const mods = LIGHT_MODS[state.currentLang] || LIGHT_MODS.uk;
    let prefix = "";
    if (hsl.l >= 65) prefix = mods.light;
    else if (hsl.l <= 35) prefix = mods.dark;
    else if (hsl.s >= 75) prefix = mods.vivid;
    else if (hsl.s <= 30) prefix = mods.pale;
    return prefix ? `${prefix} ${baseName}` : baseName;
}

function randomColor() {
    const h = Math.floor(Math.random() * 360);
    const s = Math.floor(Math.random() * 60 + 40);
    const l = Math.floor(Math.random() * 40 + 35);
    return hslToHex(h, s, l);
}

function randomSecondary(h1, s, l) {
    const h2 = (h1 + Math.floor(Math.random() * 80 + 40)) % 360;
    return hslToHex(h2, s, l);
}

function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
}

function generateStone() {
    const rarity = randomRarity();
    const pattern = pickRandom(PATTERNS_BY_RARITY[rarity]);

    const primaryHsl = hexToHsl(randomColor());
    const primary = hslToHex(primaryHsl.h, primaryHsl.s, primaryHsl.l);
    const secondary = randomSecondary(primaryHsl.h, primaryHsl.s, primaryHsl.l);
    const baseMod = pickRandom(MODS_BY_RARITY[rarity] || ["solid"]);
    const usesSecondaryBase = baseMod === "gradient" || baseMod === "shimmer" || baseMod === "wave";
    const baseColors = usesSecondaryBase ? [primary, secondary] : [primary];

    const patHsl = hexToHsl(randomColor());
    const patternColor = hslToHex(patHsl.h, patHsl.s, patHsl.l);
    const patternColor2 = randomSecondary(patHsl.h, patHsl.s, patHsl.l);
    const patternColor3 = randomSecondary((patHsl.h + 120) % 360, patHsl.s, patHsl.l);

    const patternMod = pattern !== "standard"
        ? pickRandom(PATTERN_MODS_BY_RARITY[rarity] || ["solid"])
        : "solid";

    let patternColors;
    if (pattern === "nacre") {
        patternColors = [patternColor, patternColor2, patternColor3];
    } else if (patternMod === "gradient" || patternMod === "shimmer" || patternMod === "wave") {
        patternColors = [patternColor, patternColor2];
    } else {
        patternColors = [patternColor];
    }

    let hasGlow = false;
    let glowColor = null;
    if ((rarity === "legendary" && Math.random() < 0.5) || rarity === "mythic") {
        hasGlow = true;
        glowColor = randomColor();
    }

    const baseName = usesSecondaryBase
        ? `${colorName(primary)}→${colorName(secondary)}`
        : colorName(primary);
    const name = `${baseName} ${getPatternLabel(pattern)}`;
    const id = `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    return {
        id, rarity, pattern,
        primaryColor: primary,
        secondaryColor: secondary,
        baseMod, baseColors,
        patternMod, patternColors,
        hasGlow, glowColor,
        name,
        obtainedAt: Date.now()
    };
}

/* ==========================================================================
   РЕНДЕР СТИЛІВ КАМЕНІВ
   ========================================================================== */
function resetBaseStyle(el) {
    if (!el) return;
    el.style.background = "";
    el.style.backgroundImage = "";
    el.style.backgroundSize = "";
    el.style.backgroundPosition = "";
    el.style.filter = "";
    el.style.boxShadow = "";
    el.classList.remove("base-shimmer", "base-wave", "mod-pulse", "mod-shimmer", "mod-wave");
}

function applyBaseStyle(el, stone) {
    if (!el) return;
    resetBaseStyle(el);
    const c1 = stone.primaryColor;
    const c2 = stone.secondaryColor || c1;
    switch (stone.baseMod) {
        case "gradient":
            el.style.background = `linear-gradient(135deg, ${c1}, ${c2})`;
            break;
        case "shimmer":
            el.style.background = `linear-gradient(110deg, ${c1} 0%, ${c2} 25%, ${c1} 50%, ${c2} 75%, ${c1} 100%)`;
            el.style.backgroundSize = "300% 300%";
            el.classList.add("base-shimmer");
            break;
        case "pulse":
            el.style.background = `linear-gradient(135deg, ${c1}, ${c2})`;
            el.classList.add("mod-pulse");
            break;
        case "wave":
            el.style.background = `linear-gradient(120deg, ${c1} 0%, ${c2} 50%, ${c1} 100%)`;
            el.style.backgroundSize = "200% 200%";
            el.classList.add("base-wave");
            break;
        case "solid":
        default:
            el.style.background = c1;
            break;
    }
}

function applyPatternStyle(el, pattern, colors, mod) {
    if (!el) return;
    el.className = `bubble-pattern pattern-${pattern}`;
    el.style.background = "";
    el.style.backgroundImage = "";
    el.style.backgroundSize = "";
    el.style.backgroundPosition = "";
    el.style.backgroundRepeat = "";
    el.style.filter = "";

    if (pattern === "standard") return;

    const cols = Array.isArray(colors) ? colors.filter(Boolean) : [colors];
    const c1 = cols[0] || "rgba(255,255,255,0.5)";
    const c2 = cols[1] || c1;
    const c3 = cols[2] || c1;
    const useGradient = mod === "gradient";

    let bgImg = "";
    let bgSize = "";

    switch (pattern) {
        case "dots":
            bgImg = useGradient
                ? `radial-gradient(circle at 30% 30%, ${c1} 1.5px, transparent 2px), radial-gradient(circle at 70% 70%, ${c2} 1.5px, transparent 2px)`
                : `radial-gradient(circle, ${c1} 1.5px, transparent 2px)`;
            bgSize = "14px 14px";
            break;
        case "grid":
            bgImg = useGradient
                ? `linear-gradient(${c1} 1px, transparent 1px), linear-gradient(90deg, ${c2} 1px, transparent 1px)`
                : `linear-gradient(${c1} 1px, transparent 1px), linear-gradient(90deg, ${c1} 1px, transparent 1px)`;
            bgSize = "16px 16px";
            break;
        case "stripes":
            bgImg = useGradient
                ? `repeating-linear-gradient(45deg, ${c1} 0px, ${c2} 12px, transparent 12px, transparent 24px)`
                : `repeating-linear-gradient(45deg, ${c1} 0 6px, transparent 6px 14px)`;
            bgSize = "auto";
            break;
        case "waves":
            bgImg = useGradient
                ? `repeating-radial-gradient(circle at 0 0, transparent 0 8px, ${c1} 8px 10px, ${c2} 10px 12px, transparent 12px 22px)`
                : `repeating-radial-gradient(circle at 0 0, transparent 0 10px, ${c1} 10px 12px, transparent 12px 22px)`;
            bgSize = "40px 40px";
            break;
        case "hex":
            bgImg = useGradient
                ? `radial-gradient(circle at 50% 50%, ${c1} 2px, transparent 3px), radial-gradient(circle at 50% 50%, ${c2} 8px, transparent 9px)`
                : `radial-gradient(circle at 50% 50%, ${c1} 2px, transparent 3px), radial-gradient(circle at 50% 50%, ${c1} 8px, transparent 9px)`;
            bgSize = "24px 24px";
            break;
        case "leopard":
            bgImg = useGradient
                ? `radial-gradient(circle at 20% 30%, ${c1} 4px, transparent 5px), radial-gradient(circle at 70% 60%, ${c2} 5px, transparent 6px), radial-gradient(circle at 45% 85%, ${c1} 3px, transparent 4px)`
                : `radial-gradient(circle at 20% 30%, ${c1} 4px, transparent 5px), radial-gradient(circle at 70% 60%, ${c1} 5px, transparent 6px), radial-gradient(circle at 45% 85%, ${c1} 3px, transparent 4px)`;
            bgSize = "30px 30px";
            break;
        case "stars":
            bgImg = useGradient
                ? `radial-gradient(circle, ${c1} 1px, transparent 2px), radial-gradient(circle, ${c2} 1.5px, transparent 2px)`
                : `radial-gradient(circle, ${c1} 1px, transparent 2px), radial-gradient(circle, ${c1} 1.5px, transparent 2px)`;
            bgSize = "25px 25px, 18px 18px";
            break;
        case "cracks":
            bgImg = useGradient
                ? `linear-gradient(115deg, transparent 45%, ${c1} 46%, ${c2} 47%, transparent 48%), linear-gradient(65deg, transparent 40%, ${c1} 41%, ${c2} 42%, transparent 43%)`
                : `linear-gradient(115deg, transparent 45%, ${c1} 46%, ${c1} 47%, transparent 48%), linear-gradient(65deg, transparent 40%, ${c1} 41%, ${c1} 42%, transparent 43%)`;
            bgSize = "40px 40px, 50px 50px";
            break;
        case "diamonds":
            bgImg = useGradient
                ? `conic-gradient(from 45deg, ${c1} 25%, transparent 25% 50%, ${c2} 50% 75%, transparent 75%)`
                : `conic-gradient(from 45deg, ${c1} 25%, transparent 25% 50%, ${c1} 50% 75%, transparent 75%)`;
            bgSize = "24px 24px";
            break;
        case "shards":
            bgImg = useGradient
                ? `linear-gradient(135deg, ${c1} 0 25%, transparent 25% 50%, ${c2} 50% 75%, transparent 75%), linear-gradient(45deg, ${c2} 0 25%, transparent 25% 50%, ${c1} 50% 75%, transparent 75%)`
                : `linear-gradient(135deg, ${c1} 0 25%, transparent 25% 50%, ${c1} 50% 75%, transparent 75%), linear-gradient(45deg, ${c1} 0 25%, transparent 25% 50%, ${c1} 50% 75%, transparent 75%)`;
            bgSize = "28px 28px";
            break;
        case "spiral":
            bgImg = useGradient
                ? `repeating-radial-gradient(circle at 50% 50%, ${c1} 0 3px, ${c2} 3px 6px)`
                : `repeating-radial-gradient(circle at 50% 50%, ${c1} 0 3px, ${c1} 3px 6px)`;
            bgSize = "30px 30px";
            break;
        case "nacre":
            bgImg = `linear-gradient(110deg, ${c1} 0%, ${c2} 25%, ${c3} 50%, ${c2} 75%, ${c1} 100%)`;
            bgSize = "400% 400%";
            break;
    }

    el.style.backgroundImage = bgImg;
    if (bgSize) el.style.backgroundSize = bgSize;

    if (mod === "shimmer") el.classList.add("mod-shimmer");
    else if (mod === "pulse") el.classList.add("mod-pulse");
    else if (mod === "wave") el.classList.add("mod-wave");
}

function applyGlow(el, stone) {
    if (!el) return;
    if (stone?.hasGlow && stone.glowColor) {
        const c = stone.glowColor;
        el.style.boxShadow = `0 0 20px ${c}, 0 0 35px ${c}aa, inset 0 0 20px ${c}55`;
    } else {
        el.style.boxShadow = "";
    }
}

function applyBubbleStyle(bubbleEl, patEl, stone) {
    if (!stone) {
        bubbleEl.classList.add("no-stone");
        resetBaseStyle(bubbleEl);
        if (patEl) {
            patEl.className = "bubble-pattern";
            patEl.style.background = "";
            patEl.style.backgroundImage = "";
            patEl.style.backgroundSize = "";
            patEl.style.backgroundPosition = "";
        }
        return;
    }
    bubbleEl.classList.remove("no-stone");
    applyBaseStyle(bubbleEl, stone);
    applyGlow(bubbleEl, stone);
    const colors = stone.patternColors || (stone.patternColor ? [stone.patternColor, stone.patternColor2] : null);
    applyPatternStyle(patEl, stone.pattern, colors, stone.patternMod);
}

function setupMarquee(container, textEl) {
    if (!container || !textEl) return;
    textEl.classList.remove("scrolling");
    textEl.style.removeProperty("--scroll-dist");
    requestAnimationFrame(() => {
        const containerW = container.clientWidth;
        const textW = textEl.scrollWidth;
        if (textW > containerW) {
            textEl.style.setProperty("--scroll-dist", `${-(textW - containerW)}px`);
            textEl.classList.add("scrolling");
        }
    });
}

function renderColorDots(container, colors) {
    if (!container) return;
    container.innerHTML = "";
    if (!colors || colors.length === 0) return;
    colors.forEach((c) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "color-dot-btn";
        btn.style.background = c;
        btn.title = `${colorName(c)} (${c})`;
        btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            showColorTooltip(c, colorName(c));
        });
        container.appendChild(btn);
    });
}

function showColorTooltip(color, name) {
    $("color-tooltip-swatch").style.background = color;
    $("color-tooltip-name").textContent = name;
    $("color-tooltip-hex").textContent = color.toUpperCase();
    const overlay = $("color-tooltip-overlay");
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
    clearTimeout(state.tooltipTimer);
    state.tooltipTimer = setTimeout(closeColorTooltip, 2400);
}

function closeColorTooltip() {
    const overlay = $("color-tooltip-overlay");
    overlay.classList.remove("active");
    overlay.setAttribute("aria-hidden", "true");
}

/* ==========================================================================
   МОВА ТА ІНТЕРФЕЙС АВТОРИЗАЦІЇ
   ========================================================================== */
function setLang(lang) {
    state.currentLang = lang;
    try { localStorage.setItem("uniquestone_lang", lang); } catch {}
    document.documentElement.lang = lang;
    const label = lang === "uk" ? "UA" : "EN";
    $("auth-lang-btn").textContent = label;
    $("btn-lang").textContent = label;
    applyI18n();
    if (state.currentUsername) {
        renderInventory();
        updateMineStats();
        updateMineUI();
        if ($("my-profile-modal").classList.contains("active")) renderMyProfile();
    }
}

function applyI18n() {
    document.querySelectorAll("[data-i18n]").forEach(el => {
        el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
        el.placeholder = t(el.getAttribute("data-i18n-placeholder"));
    });
    $("sort-btn").textContent = state.inventorySort === "rarity" ? t("sort_rarity") : t("sort_date");
    refreshAuthUI();
}

function switchAuthMode(targetMode) {
    state.mode = targetMode;
    refreshAuthUI();
}

function refreshAuthUI() {
    const btn = $("auth-btn");
    const toggleMode = $("auth-toggle-mode");
    const togglePass = $("auth-toggle-pass");
    const newPassContainer = $("new-password-container");

    if (state.mode === "login") {
        btn.textContent = t("btn_login");
        toggleMode.textContent = t("toggle_to_register");
        toggleMode.dataset.target = "register";
        togglePass.classList.remove("hidden");
        togglePass.textContent = t("toggle_change_pass");
        newPassContainer.classList.add("hidden");
    } else if (state.mode === "register") {
        btn.textContent = t("btn_register");
        toggleMode.textContent = t("toggle_to_login");
        toggleMode.dataset.target = "login";
        togglePass.classList.add("hidden");
        newPassContainer.classList.add("hidden");
    } else {
        btn.textContent = t("btn_change_pass");
        toggleMode.textContent = t("toggle_back_to_login");
        toggleMode.dataset.target = "login";
        togglePass.classList.add("hidden");
        newPassContainer.classList.remove("hidden");
    }
}

async function handleAuth(ev) {
    ev.preventDefault();
    const user = $("username").value.trim();
    const pass = $("password").value;
    const btn = $("auth-btn");

    if (!user || !pass) { toast("error", t("toast_fill_all")); return; }
    if (!USERNAME_REGEX.test(user)) { toast("error", t("toast_login_invalid")); return; }
    if (pass.length < 4) { toast("error", t("toast_pass_short")); return; }

    btn.disabled = true;
    const originalText = btn.textContent;
    btn.textContent = t("toast_wait");

    try {
        const dbRef = ref(db);
        const passHash = await sha256(pass);

        if (state.mode === "register") {
            const snapshot = await get(child(dbRef, `users/${user}`));
            if (snapshot.exists()) { toast("error", t("toast_user_exists")); return; }
            await set(ref(db, `users/${user}`), {
                password: passHash,
                createdAt: Date.now(),
                lastOnline: Date.now(),
                lastDig: 0
            });
            toast("success", t("toast_register_ok"));
            state.currentUsername = user;
            saveSession(user, passHash);
            showApp();
        } else if (state.mode === "login") {
            const snapshot = await get(child(dbRef, `users/${user}`));
            if (!snapshot.exists() || snapshot.val().password !== passHash) {
                toast("error", t("toast_wrong_creds"));
                return;
            }
            state.currentUsername = user;
            saveSession(user, passHash);
            try { await update(ref(db, `users/${user}`), { lastOnline: Date.now() }); } catch {}
            showApp();
        } else {
            const newPass = $("new-password").value;
            if (!newPass) { toast("error", t("toast_enter_new_pass")); return; }
            if (newPass.length < 4) { toast("error", t("toast_new_pass_short")); return; }
            const snapshot = await get(child(dbRef, `users/${user}`));
            if (!snapshot.exists() || snapshot.val().password !== passHash) {
                toast("error", t("toast_wrong_old_pass"));
                return;
            }
            const newHash = await sha256(newPass);
            await set(ref(db, `users/${user}/password`), newHash);
            toast("success", t("toast_pass_changed"));
            switchAuthMode("login");
        }
    } catch (error) {
        console.error("Auth error:", error);
        toast("error", t("toast_error") + error.message);
    } finally {
        btn.disabled = false;
        btn.textContent = originalText;
    }
}

function saveSession(user, hash) {
    try {
        localStorage.setItem("auth_username", user);
        localStorage.setItem("auth_hash", hash);
    } catch {}
}

function hasUnlimitedDig() {
    return state.currentUsername === ADMIN_CONFIG.unlimitedDigUser;
}

function canWipe() {
    return state.currentUsername === ADMIN_CONFIG.wipeUser;
}

/* ==========================================================================
   ГОЛОВНИЙ ЕКРАН, ШАХТА ТА СТАТИСТИКА
   ========================================================================== */
async function showApp() {
    $("auth-screen").style.display = "none";
    $("auth-lang-btn").style.display = "none";
    $("app-screen").classList.add("active");
    $("top-username").textContent = state.currentUsername || "---";
    $("top-avatar").textContent = (state.currentUsername || "?").charAt(0).toUpperCase();
    $("settings-username").textContent = state.currentUsername || "---";
    $("wipe-btn").classList.toggle("hidden", !canWipe());

    await loadUserData();
    switchTab("mine");
    startChatListener();
}

async function loadUserData() {
    try {
        const snap = await get(child(ref(db), `users/${state.currentUsername}`));
        if (snap.exists()) {
            const data = snap.val();
            state.inventory = data.inventory || {};
            state.activeStoneId = data.activeStone || null;
        }
    } catch (e) {
        console.error("loadUserData:", e);
    }
    updateMineStats();
    updateMineUI();
    renderInventory();
}

function switchTab(tab) {
    state.currentTab = tab;
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    $(`page-${tab}`)?.classList.add("active");
    $(`nav-${tab}`)?.classList.add("active");
    if (tab === "chat") {
        const m = $("chat-messages");
        m.scrollTop = m.scrollHeight;
    }
    if (tab === "inventory") renderInventory();
}

function updateMineStats() {
    const items = Object.values(state.inventory);
    $("stat-total-stones").textContent = String(items.length);
    const bestEl = $("stat-best-rarity");
    if (items.length === 0) {
        bestEl.textContent = "—";
        bestEl.className = "mine-stat-value";
        return;
    }
    let best = "common";
    for (const s of items) {
        if ((RARITIES[s.rarity]?.order || 0) > (RARITIES[best]?.order || 0)) {
            best = s.rarity;
        }
    }
    bestEl.innerHTML = "";
    const badge = document.createElement("span");
    badge.className = `rarity-badge ${RARITIES[best].badge}`;
    badge.textContent = getRarityLabel(best);
    bestEl.appendChild(badge);
}

async function updateMineUI() {
    const btn = $("mine-btn");
    const timerEl = $("mine-timer");
    if (!btn || !state.currentUsername) return;

    if (state.mineTimerInterval) {
        clearInterval(state.mineTimerInterval);
        state.mineTimerInterval = null;
    }

    if (hasUnlimitedDig()) {
        btn.disabled = false;
        btn.textContent = t("btn_dig");
        timerEl.classList.add("hidden");
        timerEl.textContent = "";
        return;
    }

    try {
        const snap = await get(child(ref(db), `users/${state.currentUsername}/lastDig`));
        const lastDig = snap.exists() ? snap.val() : 0;
        const nextDig = lastDig + DIG_COOLDOWN_MS;

        if (Date.now() < nextDig) {
            btn.disabled = true;
            btn.textContent = t("btn_dig");
            timerEl.classList.remove("hidden");
            const tick = () => {
                const remaining = nextDig - Date.now();
                if (remaining <= 0) {
                    clearInterval(state.mineTimerInterval);
                    state.mineTimerInterval = null;
                    btn.disabled = false;
                    timerEl.classList.add("hidden");
                } else {
                    const h = String(Math.floor(remaining / 3600000)).padStart(2, "0");
                    const m = String(Math.floor((remaining % 3600000) / 60000)).padStart(2, "0");
                    const s = String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0");
                    timerEl.textContent = `${t("mine_cooldown")} ${h}:${m}:${s}`;
                }
            };
            tick();
            state.mineTimerInterval = setInterval(tick, 1000);
        } else {
            btn.disabled = false;
            btn.textContent = t("btn_dig");
            timerEl.classList.add("hidden");
        }
    } catch (e) {
        console.error("updateMineUI:", e);
        btn.disabled = false;
    }
}

function playDigEffect() {
    const visual = $("mine-visual");
    const particles = $("mine-particles");
    visual.classList.remove("digging");
    void visual.offsetWidth;
    visual.classList.add("digging");

    particles.innerHTML = "";
    for (let i = 0; i < 12; i++) {
        const spark = document.createElement("span");
        spark.className = "mine-spark";
        const angle = (Math.PI * 2 * i) / 12 + (Math.random() * 0.4 - 0.2);
        const dist = 50 + Math.random() * 70;
        spark.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
        spark.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
        particles.appendChild(spark);
    }

    return new Promise((resolve) => setTimeout(() => {
        visual.classList.remove("digging");
        particles.innerHTML = "";
        resolve();
    }, 520));
}

async function digMine() {
    if (!state.currentUsername) return;
    const btn = $("mine-btn");
    btn.disabled = true;
    btn.textContent = t("btn_digging");

    try {
        if (!hasUnlimitedDig()) {
            const snap = await get(child(ref(db), `users/${state.currentUsername}/lastDig`));
            const lastDig = snap.exists() ? snap.val() : 0;
            if (Date.now() < lastDig + DIG_COOLDOWN_MS) {
                toast("info", t("toast_cooldown"));
                await updateMineUI();
                return;
            }
        }

        const stone = generateStone();
        await Promise.all([
            playDigEffect(),
            set(ref(db, `users/${state.currentUsername}/inventory/${stone.id}`), stone),
            !hasUnlimitedDig() ? update(ref(db, `users/${state.currentUsername}`), { lastDig: Date.now() }) : Promise.resolve()
        ]);

        state.inventory[stone.id] = stone;
        state.pendingRevealStone = stone;
        showStoneReveal(stone);
        updateMineStats();
        renderInventory();
    } catch (e) {
        console.error("digMine:", e);
        toast("error", t("toast_error") + e.message);
    } finally {
        await updateMineUI();
    }
}

/* ==========================================================================
   ІНВЕНТАР ТА ДЕТАЛІ КАМЕНЮ
   ========================================================================== */
function renderInventory() {
    const grid = $("inventory-grid");
    const empty = $("inv-empty");
    const emptyText = $("inv-empty-text");
    const allItems = Object.values(state.inventory);
    $("inv-count").textContent = String(allItems.length);

    const items = state.inventoryFilter === "all"
        ? allItems
        : allItems.filter(s => s.rarity === state.inventoryFilter);

    grid.innerHTML = "";
    if (items.length === 0) {
        emptyText.textContent = allItems.length === 0 ? t("inv_empty") : t("inv_filter_empty");
        empty.classList.remove("hidden");
        grid.style.display = "none";
        return;
    }

    empty.classList.add("hidden");
    grid.style.display = "grid";

    items.sort((a, b) => {
        if (state.inventorySort === "rarity") {
            const diff = (RARITIES[b.rarity]?.order || 0) - (RARITIES[a.rarity]?.order || 0);
            if (diff !== 0) return diff;
        }
        return (b.obtainedAt || 0) - (a.obtainedAt || 0);
    });

    items.forEach((s) => {
        const isActive = s.id === state.activeStoneId;
        const card = document.createElement("div");
        card.className = `inv-card${isActive ? " is-active" : ""}`;
        card.dataset.stoneId = s.id;

        if (isActive) {
            const badge = document.createElement("div");
            badge.className = "active-badge";
            badge.textContent = `✓ ${t("active_badge")}`;
            card.appendChild(badge);
        }

        const preview = document.createElement("div");
        preview.className = "stone-preview";
        const pat = document.createElement("div");
        pat.className = "bubble-pattern";
        pat.style.cssText = "position:absolute;inset:0;";
        preview.appendChild(pat);
        applyBaseStyle(preview, s);
        applyGlow(preview, s);
        applyPatternStyle(pat, s.pattern, s.patternColors, s.patternMod);

        const nameContainer = document.createElement("div");
        nameContainer.className = "stone-name marquee-container";
        const nameText = document.createElement("span");
        nameText.className = "marquee-text";
        nameText.textContent = s.name;
        nameContainer.appendChild(nameText);

        const rarityWrap = document.createElement("div");
        rarityWrap.className = "stone-rarity";
        const rarityBadge = document.createElement("span");
        rarityBadge.className = `rarity-badge ${RARITIES[s.rarity]?.badge || "rarity-common"}`;
        rarityBadge.textContent = getRarityLabel(s.rarity);
        rarityWrap.appendChild(rarityBadge);

        card.append(preview, nameContainer, rarityWrap);
        card.addEventListener("click", () => openStoneDetail(s.id));
        grid.appendChild(card);

        setupMarquee(nameContainer, nameText);
    });
}

function showStoneReveal(stone) {
    $("reveal-name").textContent = stone.name;
    const rarityEl = $("reveal-rarity");
    rarityEl.textContent = getRarityLabel(stone.rarity);
    rarityEl.className = `rarity-badge ${RARITIES[stone.rarity].badge}`;

    const preview = $("reveal-preview");
    applyBaseStyle(preview, stone);
    applyGlow(preview, stone);
    applyPatternStyle($("reveal-pattern"), stone.pattern, stone.patternColors, stone.patternMod);

    renderColorDots($("reveal-base-dots"), stone.baseColors);
    $("reveal-pattern-name").textContent = getPatternLabel(stone.pattern);
    renderColorDots($("reveal-pat-dots"), stone.patternColors);
    $("reveal-base-mod").textContent = getModLabel(stone.baseMod);
    $("reveal-pat-mod").textContent = getModLabel(stone.patternMod);

    const glowRow = $("reveal-glow-row");
    if (stone.hasGlow && stone.glowColor) {
        glowRow.classList.remove("hidden");
        renderColorDots($("reveal-glow-dots"), [stone.glowColor]);
    } else {
        glowRow.classList.add("hidden");
    }

    openModal("stone-modal");
}

function fillStoneDetail(s, { hideActions = false } = {}) {
    $("detail-name").textContent = s.name;
    setupMarquee($("detail-name-container"), $("detail-name"));

    const r = $("detail-rarity");
    r.textContent = getRarityLabel(s.rarity);
    r.className = `rarity-badge ${RARITIES[s.rarity]?.badge || "rarity-common"}`;

    $("detail-pattern-name").textContent = getPatternLabel(s.pattern);
    $("detail-obtained").textContent = formatDate(s.obtainedAt);

    const preview = $("detail-preview");
    applyBaseStyle(preview, s);
    applyGlow(preview, s);
    applyPatternStyle($("detail-pattern"), s.pattern, s.patternColors, s.patternMod);

    renderColorDots($("detail-base-dots"), s.baseColors);
    renderColorDots($("detail-pat-dots"), s.patternColors);
    $("detail-base-mod").textContent = getModLabel(s.baseMod);
    $("detail-pat-mod").textContent = getModLabel(s.patternMod);

    const glowRow = $("detail-glow-row");
    if (s.hasGlow && s.glowColor) {
        glowRow.classList.remove("hidden");
        renderColorDots($("detail-glow-dots"), [s.glowColor]);
    } else {
        glowRow.classList.add("hidden");
    }

    const activateBtn = $("detail-activate-btn");
    const deleteBtn = $("detail-delete-btn");

    if (hideActions) {
        activateBtn.classList.add("hidden");
        deleteBtn.classList.add("hidden");
    } else {
        activateBtn.classList.remove("hidden");
        deleteBtn.classList.remove("hidden");
        const isActive = s.id === state.activeStoneId;
        activateBtn.textContent = isActive ? `✕ ${t("btn_deactivate_stone")}` : `✓ ${t("btn_activate")}`;
        activateBtn.className = isActive ? "btn-danger-outline no-top-margin" : "btn-primary no-top-margin";
    }

    openModal("stone-detail-modal");
}

function openStoneDetail(id) {
    const s = state.inventory[id];
    if (!s) return;
    state.pendingDetailStone = s;
    state.viewingOtherStone = null;
    fillStoneDetail(s, { hideActions: false });
}

async function activateStone(id) {
    try {
        await update(ref(db, `users/${state.currentUsername}`), { activeStone: id });
        state.activeStoneId = id;
        renderInventory();
        toast("success", t("toast_activated"));
        refreshChatStyles();
    } catch (e) {
        toast("error", t("toast_error") + e.message);
    }
}

async function deactivateStone() {
    try {
        await update(ref(db, `users/${state.currentUsername}`), { activeStone: null });
        state.activeStoneId = null;
        renderInventory();
        if ($("my-profile-modal").classList.contains("active")) renderMyProfile();
        toast("success", t("toast_deactivated"));
        refreshChatStyles();
        closeModal("stone-detail-modal");
    } catch (e) {
        toast("error", t("toast_error") + e.message);
    }
}

async function deleteStoneFromDetail() {
    const s = state.pendingDetailStone;
    if (!s) return;
    if (!confirm(t("confirm_delete_stone"))) return;
    try {
        await remove(ref(db, `users/${state.currentUsername}/inventory/${s.id}`));
        delete state.inventory[s.id];
        if (state.activeStoneId === s.id) {
            await update(ref(db, `users/${state.currentUsername}`), { activeStone: null });
            state.activeStoneId = null;
            refreshChatStyles();
        }
        updateMineStats();
        renderInventory();
        closeModal("stone-detail-modal");
        toast("info", t("toast_stone_deleted"));
    } catch (e) {
        toast("error", t("toast_error") + e.message);
    }
}

/* ==========================================================================
   ЧАТ (REAL-TIME)
   ========================================================================== */
function stopChatListeners() {
    state.chatUnsubscribers.forEach(unsub => { try { unsub(); } catch {} });
    state.chatUnsubscribers = [];
    state.chatStarted = false;
}

function startChatListener() {
    if (state.chatStarted) return;
    state.chatStarted = true;
    const container = $("chat-messages");
    container.innerHTML = `<div class="chat-empty" id="chat-empty">${t("chat_empty")}</div>`;

    const messagesRef = query(ref(db, "chat/messages"), limitToLast(100));

    const unsubAdd = onChildAdded(messagesRef, (snapshot) => {
        const msg = snapshot.val();
        if (!msg) return;
        appendMessage(msg, snapshot.key);
        if (msg.author && msg.author !== state.currentUsername) {
            loadOtherBubbleStyle(msg.author);
        }
    });

    const unsubChange = onChildChanged(messagesRef, (snapshot) => {
        const msg = snapshot.val();
        if (!msg) return;
        if (msg.deleted) markMessageDeletedInDOM(snapshot.key, msg.author || "?");
    });

    const unsubRemove = onChildRemoved(messagesRef, (snapshot) => {
        const el = document.querySelector(`.chat-msg[data-msg-id="${CSS.escape(snapshot.key)}"]`);
        if (el) el.remove();
        if (!container.querySelector(".chat-msg")) {
            container.innerHTML = `<div class="chat-empty" id="chat-empty">${t("chat_empty")}</div>`;
        }
    });

    state.chatUnsubscribers = [unsubAdd, unsubChange, unsubRemove];
}

async function loadOtherBubbleStyle(username) {
    if (state.otherStyles[username] !== undefined) return;
    state.otherStyles[username] = null;
    try {
        const snap = await get(child(ref(db), `users/${username}`));
        if (snap.exists()) {
            const data = snap.val();
            const style = (data.activeStone && data.inventory?.[data.activeStone]) || null;
            state.otherStyles[username] = style;
            document.querySelectorAll(`.chat-msg[data-author="${CSS.escape(username)}"] .bubble`).forEach(b => {
                if (b.closest(".chat-msg")?.classList.contains("deleted")) return;
                applyBubbleStyle(b, b.querySelector(".bubble-pattern"), style);
            });
        }
    } catch {}
}

function appendMessage(msg, msgId) {
    const empty = $("chat-empty");
    if (empty) empty.remove();

    const container = $("chat-messages");
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 120;

    const el = document.createElement("div");
    el.className = `chat-msg${msg.author === state.currentUsername ? " own" : ""}${msg.deleted ? " deleted" : ""}`;
    el.dataset.author = msg.author || "";
    el.dataset.msgId = msgId || "";

    const author = document.createElement("div");
    author.className = "author";
    author.textContent = msg.author || "?";
    author.addEventListener("click", () => {
        if (!msg.author) return;
        if (msg.author === state.currentUsername) openMyProfile();
        else openOtherProfile(msg.author);
    });

    const bubble = document.createElement("div");
    bubble.className = "bubble";

    const patEl = document.createElement("div");
    patEl.className = "bubble-pattern";

    const text = document.createElement("div");
    text.className = "bubble-text";
    text.textContent = msg.deleted
        ? t("chat_deleted").replace("{name}", msg.author || "?")
        : (msg.text || "");

    bubble.append(patEl, text);

    if (!msg.deleted) {
        const isOwn = msg.author === state.currentUsername;
        bubble.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            openCtxMenu(e.clientX, e.clientY, msgId, msg.text || "", isOwn);
        });
        let touchTimer = null;
        bubble.addEventListener("touchstart", (e) => {
            const t0 = e.touches[0];
            touchTimer = setTimeout(() => {
                openCtxMenu(t0.clientX, t0.clientY, msgId, msg.text || "", isOwn);
                touchTimer = null;
            }, 480);
        }, { passive: true });
        bubble.addEventListener("touchend", () => { if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; } });
        bubble.addEventListener("touchmove", () => { if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; } });
    }

    const time = document.createElement("div");
    time.className = "time";
    time.textContent = formatTime(msg.time);

    el.append(author, bubble, time);
    container.appendChild(el);

    if (!msg.deleted) {
        if (msg.author === state.currentUsername) {
            applyBubbleStyle(bubble, patEl, getMyStone());
        } else if (state.otherStyles[msg.author] !== undefined) {
            applyBubbleStyle(bubble, patEl, state.otherStyles[msg.author]);
        } else {
            loadOtherBubbleStyle(msg.author);
        }
    }

    if (isNearBottom || msg.author === state.currentUsername) {
        container.scrollTop = container.scrollHeight;
    }
}

function markMessageDeletedInDOM(msgId, authorName) {
    const el = document.querySelector(`.chat-msg[data-msg-id="${CSS.escape(msgId)}"]`);
    if (!el) return;
    el.classList.add("deleted");
    const bubble = el.querySelector(".bubble");
    if (bubble) {
        resetBaseStyle(bubble);
        bubble.classList.remove("no-stone");
    }
    const pat = el.querySelector(".bubble-pattern");
    if (pat) pat.className = "bubble-pattern";
    const txt = el.querySelector(".bubble-text");
    if (txt) txt.textContent = t("chat_deleted").replace("{name}", authorName);
}

function openCtxMenu(x, y, msgId, text, isOwn) {
    state.ctxTargetMsgId = msgId;
    state.ctxTargetText = text;
    $("ctx-delete-btn").classList.toggle("hidden", !isOwn);

    const menu = $("msg-context-menu");
    menu.classList.add("active");
    const mw = 180;
    const mh = isOwn ? 96 : 54;
    const left = Math.max(10, Math.min(x, window.innerWidth - mw - 10));
    const top = Math.max(10, Math.min(y, window.innerHeight - mh - 10));
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
}

function closeCtxMenu() {
    $("msg-context-menu").classList.remove("active");
    state.ctxTargetMsgId = null;
    state.ctxTargetText = "";
}

async function deleteMessage(msgId) {
    if (!msgId || !state.currentUsername) return;
    try {
        await update(ref(db, `chat/messages/${msgId}`), { deleted: true, text: "" });
        markMessageDeletedInDOM(msgId, state.currentUsername);
    } catch (e) {
        toast("error", t("toast_error") + e.message);
    }
}

async function sendMessage() {
    const input = $("chat-input");
    const text = input.value.trim();
    if (!text) { toast("error", t("toast_chat_empty")); return; }
    if (!state.currentUsername) return;

    const btn = $("chat-send");
    btn.disabled = true;
    try {
        const newRef = push(ref(db, "chat/messages"));
        await set(newRef, { author: state.currentUsername, text, time: Date.now() });
        input.value = "";
        updateCharCounter();
    } catch (e) {
        toast("error", t("toast_error") + e.message);
    } finally {
        btn.disabled = false;
        input.focus();
    }
}

function updateCharCounter() {
    const len = $("chat-input").value.length;
    const counter = $("chat-char-count");
    counter.textContent = `${len} / 500`;
    counter.classList.toggle("hidden", len < 350);
    counter.classList.toggle("warn", len >= 450);
}

function getMyStone() {
    return (state.activeStoneId && state.inventory[state.activeStoneId]) || null;
}

function refreshChatStyles() {
    const myStone = getMyStone();
    document.querySelectorAll(".chat-msg.own .bubble").forEach(b => {
        if (b.closest(".chat-msg")?.classList.contains("deleted")) return;
        applyBubbleStyle(b, b.querySelector(".bubble-pattern"), myStone);
    });
}

/* ==========================================================================
   ПРОФІЛІ, НАЛАШТУВАННЯ ТА МОДАЛКИ
   ========================================================================== */
function openModal(id) {
    $(id)?.classList.add("active");
}

function closeModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.remove("active");
    if (id === "stone-modal") state.pendingRevealStone = null;
    if (id === "stone-detail-modal") {
        state.pendingDetailStone = null;
        state.viewingOtherStone = null;
        $("detail-name").classList.remove("scrolling");
    }
    if (id === "other-profile-modal") {
        state.viewingOtherStone = null;
        state.viewingOtherUsername = "";
    }
    if (id === "settings-modal") {
        $("settings-old-pass").value = "";
        $("settings-new-pass").value = "";
    }
}

function renderRarityPills(container, invObj) {
    container.innerHTML = "";
    const counts = { mythic: 0, legendary: 0, epic: 0, rare: 0, common: 0 };
    Object.values(invObj || {}).forEach(s => {
        if (counts[s.rarity] !== undefined) counts[s.rarity]++;
    });
    Object.entries(counts).forEach(([rarity, count]) => {
        if (count === 0) return;
        const badge = document.createElement("span");
        badge.className = `rarity-badge ${RARITIES[rarity].badge}`;
        badge.textContent = `${getRarityLabel(rarity)}: ${count}`;
        container.appendChild(badge);
    });
}

function renderStoneSlot(slot, stone) {
    slot.innerHTML = "";
    if (!stone) {
        const msg = document.createElement("div");
        msg.className = "empty-msg";
        msg.textContent = t("profile_no_stone");
        slot.appendChild(msg);
        return;
    }

    const preview = document.createElement("div");
    preview.className = "mini-preview";
    const pat = document.createElement("div");
    pat.className = "bubble-pattern";
    pat.style.cssText = "position:absolute;inset:0;";
    preview.appendChild(pat);
    applyBaseStyle(preview, stone);
    applyGlow(preview, stone);
    const colors = stone.patternColors || (stone.patternColor ? [stone.patternColor, stone.patternColor2] : null);
    applyPatternStyle(pat, stone.pattern, colors, stone.patternMod);

    const info = document.createElement("div");
    info.className = "info";
    const sName = document.createElement("div");
    sName.className = "s-name";
    sName.textContent = stone.name;
    const sRarity = document.createElement("div");
    sRarity.className = "s-rarity";
    const badge = document.createElement("span");
    badge.className = `rarity-badge ${RARITIES[stone.rarity]?.badge || "rarity-common"}`;
    badge.textContent = getRarityLabel(stone.rarity);
    sRarity.appendChild(badge);
    info.append(sName, sRarity);

    slot.append(preview, info);
}

function openMyProfile() {
    if (!state.currentUsername) return;
    renderMyProfile();
    openModal("my-profile-modal");
}

function renderMyProfile() {
    $("profile-avatar").textContent = (state.currentUsername || "?").charAt(0).toUpperCase();
    $("profile-name").textContent = state.currentUsername || "---";
    renderRarityPills($("profile-rarity-pills"), state.inventory);

    get(child(ref(db), `users/${state.currentUsername}/createdAt`)).then(snap => {
        if (snap.exists()) {
            $("profile-created").textContent = `${t("profile_joined")} ${formatDate(snap.val())}`;
        }
    });

    const myStone = getMyStone();
    renderStoneSlot($("active-stone-slot"), myStone);
    $("deactivate-stone-btn").classList.toggle("hidden", !myStone);

    const prev = $("profile-preview");
    const pat = $("profile-preview-pattern");
    applyBubbleStyle(prev, pat, myStone);
}

async function openOtherProfile(username) {
    try {
        const snap = await get(child(ref(db), `users/${username}`));
        if (!snap.exists()) return;
        const data = snap.val();
        state.viewingOtherUsername = username;
        $("other-avatar").textContent = username.charAt(0).toUpperCase();
        $("other-name").textContent = username;
        $("other-created").textContent = data.createdAt ? `${t("profile_joined")} ${formatDate(data.createdAt)}` : "";
        renderRarityPills($("other-rarity-pills"), data.inventory);

        const stone = (data.activeStone && data.inventory?.[data.activeStone]) || null;
        state.viewingOtherStone = stone;
        renderStoneSlot($("other-active-stone"), stone);
        openModal("other-profile-modal");
    } catch {}
}

async function changePasswordFromSettings(ev) {
    ev.preventDefault();
    const oldPass = $("settings-old-pass").value;
    const newPass = $("settings-new-pass").value;
    if (!oldPass || !newPass) { toast("error", t("toast_fill_all")); return; }
    if (newPass.length < 4) { toast("error", t("toast_new_pass_short")); return; }

    try {
        const oldHash = await sha256(oldPass);
        const snapshot = await get(child(ref(db), `users/${state.currentUsername}`));
        if (!snapshot.exists() || snapshot.val().password !== oldHash) {
            toast("error", t("toast_wrong_old_pass"));
            return;
        }
        const newHash = await sha256(newPass);
        await set(ref(db, `users/${state.currentUsername}/password`), newHash);
        saveSession(state.currentUsername, newHash);
        toast("success", t("toast_pass_changed"));
        closeModal("settings-modal");
    } catch (error) {
        toast("error", t("toast_error") + error.message);
    }
}

async function confirmWipe() {
    if (!canWipe()) return;
    try {
        await remove(ref(db, "chat/messages"));
        await remove(ref(db, `users/${state.currentUsername}/inventory`));
        await update(ref(db, `users/${state.currentUsername}`), { activeStone: null });
        state.inventory = {};
        state.activeStoneId = null;
        updateMineStats();
        renderInventory();
        $("chat-messages").innerHTML = `<div class="chat-empty" id="chat-empty">${t("chat_empty")}</div>`;
        closeModal("wipe-confirm-modal");
        closeModal("settings-modal");
        toast("success", t("toast_wipe_done"));
        refreshChatStyles();
    } catch (e) {
        toast("error", t("toast_error") + e.message);
    }
}

async function logout() {
    if (state.currentUsername) {
        try { await update(ref(db, `users/${state.currentUsername}`), { lastOnline: Date.now() }); } catch {}
    }
    try {
        localStorage.removeItem("auth_username");
        localStorage.removeItem("auth_hash");
    } catch {}

    stopChatListeners();
    if (state.mineTimerInterval) {
        clearInterval(state.mineTimerInterval);
        state.mineTimerInterval = null;
    }

    state.currentUsername = "";
    state.inventory = {};
    state.activeStoneId = null;
    state.otherStyles = {};

    closeCtxMenu();
    closeColorTooltip();
    ["settings-modal", "my-profile-modal", "other-profile-modal", "stone-modal", "stone-detail-modal", "chances-modal", "wipe-confirm-modal"]
        .forEach(closeModal);

    $("app-screen").classList.remove("active");
    $("auth-screen").style.display = "flex";
    $("auth-lang-btn").style.display = "flex";
    $("username").value = "";
    $("password").value = "";
    $("new-password").value = "";
    $("chat-messages").innerHTML = `<div class="chat-empty" id="chat-empty">${t("chat_empty")}</div>`;
    switchAuthMode("login");
    toast("info", t("toast_logged_out"));
}

/* ==========================================================================
   АВТООНОВЛЕННЯ ТА АВТОВХІД
   ========================================================================== */
async function checkVersion() {
    if (location.protocol !== "http:" && location.protocol !== "https:") return;
    try {
        const res = await fetch(`index.html?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return;
        const html = await res.text();
        const match = html.match(/<meta\s+name=["']version["']\s+content=["']([^"']+)["']/i);
        if (match && match[1] !== APP_VERSION) {
            location.reload();
        }
    } catch {}
}

async function autoLogin() {
    try {
        const savedUser = localStorage.getItem("auth_username");
        const savedHash = localStorage.getItem("auth_hash");
        if (!savedUser || !savedHash || !USERNAME_REGEX.test(savedUser)) return;
        const snapshot = await get(child(ref(db), `users/${savedUser}`));
        if (snapshot.exists() && snapshot.val().password === savedHash) {
            state.currentUsername = savedUser;
            try { await update(ref(db, `users/${savedUser}`), { lastOnline: Date.now() }); } catch {}
            showApp();
        } else {
            localStorage.removeItem("auth_username");
            localStorage.removeItem("auth_hash");
        }
    } catch (e) {
        console.error("Auto-login error:", e);
    }
}

/* ==========================================================================
   ІНІЦІАЛІЗАЦІЯ ПОДІЙ
   ========================================================================== */
function bindEvents() {
    $("auth-form").addEventListener("submit", handleAuth);
    $("auth-toggle-mode").addEventListener("click", (e) => {
        switchAuthMode(e.currentTarget.dataset.target || "register");
    });
    $("auth-toggle-pass").addEventListener("click", () => switchAuthMode("change-pass"));

    $("auth-lang-btn").addEventListener("click", () => setLang(state.currentLang === "uk" ? "en" : "uk"));
    $("btn-lang").addEventListener("click", () => setLang(state.currentLang === "uk" ? "en" : "uk"));
    $("top-user-btn").addEventListener("click", openMyProfile);
    $("btn-settings").addEventListener("click", () => {
        $("settings-username").textContent = state.currentUsername || "---";
        $("wipe-btn").classList.toggle("hidden", !canWipe());
        openModal("settings-modal");
    });
    $("btn-logout").addEventListener("click", logout);

    // Навігація
    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Шахта
    $("btn-chances").addEventListener("click", () => openModal("chances-modal"));
    $("mine-btn").addEventListener("click", digMine);

    // Інвентар
    $("sort-btn").addEventListener("click", () => {
        state.inventorySort = state.inventorySort === "rarity" ? "date" : "rarity";
        $("sort-btn").textContent = state.inventorySort === "rarity" ? t("sort_rarity") : t("sort_date");
        renderInventory();
    });
    $("rarity-filters").addEventListener("click", (e) => {
        const chip = e.target.closest(".filter-chip");
        if (!chip) return;
        state.inventoryFilter = chip.dataset.rarity;
        document.querySelectorAll(".filter-chip").forEach(c => c.classList.toggle("active", c === chip));
        renderInventory();
    });

    // Чат
    $("chat-send").addEventListener("click", sendMessage);
    $("chat-input").addEventListener("keydown", (e) => { if (e.key === "Enter") sendMessage(); });
    $("chat-input").addEventListener("input", updateCharCounter);

    // Контекстне меню
    $("ctx-copy-btn").addEventListener("click", async () => {
        const text = state.ctxTargetText;
        closeCtxMenu();
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            toast("info", t("toast_copied"));
        } catch {}
    });
    $("ctx-delete-btn").addEventListener("click", () => {
        const id = state.ctxTargetMsgId;
        closeCtxMenu();
        if (id) deleteMessage(id);
    });

    // Модалки каменів та профілів
    $("reveal-activate-btn").addEventListener("click", async () => {
        if (!state.pendingRevealStone) return;
        await activateStone(state.pendingRevealStone.id);
        closeModal("stone-modal");
    });
    $("detail-activate-btn").addEventListener("click", async () => {
        if (!state.pendingDetailStone) return;
        if (state.pendingDetailStone.id === state.activeStoneId) {
            await deactivateStone();
        } else {
            await activateStone(state.pendingDetailStone.id);
            closeModal("stone-detail-modal");
        }
    });
    $("detail-delete-btn").addEventListener("click", deleteStoneFromDetail);
    $("active-stone-slot").addEventListener("click", () => {
        if (state.activeStoneId && state.inventory[state.activeStoneId]) openStoneDetail(state.activeStoneId);
    });
    $("deactivate-stone-btn").addEventListener("click", deactivateStone);
    $("other-active-stone").addEventListener("click", () => {
        if (state.viewingOtherStone) fillStoneDetail(state.viewingOtherStone, { hideActions: true });
    });

    // Налаштування та вайп
    $("settings-form").addEventListener("submit", changePasswordFromSettings);
    $("wipe-btn").addEventListener("click", () => { if (canWipe()) openModal("wipe-confirm-modal"); });
    $("confirm-wipe-btn").addEventListener("click", confirmWipe);

    // Tooltip кольору
    $("color-tooltip-overlay").addEventListener("click", closeColorTooltip);

    // Закриття модалок по кнопці та кліку на фон
    document.querySelectorAll("[data-close-modal]").forEach(btn => {
        btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll(".modal-overlay").forEach(overlay => {
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) closeModal(overlay.id);
        });
    });

    // Глобальні події
    document.addEventListener("click", (e) => {
        const menu = $("msg-context-menu");
        if (menu.classList.contains("active") && !menu.contains(e.target)) closeCtxMenu();
    });
    document.addEventListener("scroll", () => {
        if ($("msg-context-menu").classList.contains("active")) closeCtxMenu();
    }, true);
    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        if ($("color-tooltip-overlay").classList.contains("active")) { closeColorTooltip(); return; }
        if ($("msg-context-menu").classList.contains("active")) { closeCtxMenu(); return; }
        const openModals = Array.from(document.querySelectorAll(".modal-overlay.active"));
        if (openModals.length > 0) closeModal(openModals[openModals.length - 1].id);
    });
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && state.currentUsername) updateMineUI();
    });
    window.addEventListener("resize", () => {
        document.querySelectorAll(".marquee-text").forEach(el => {
            setupMarquee(el.closest(".marquee-container"), el);
        });
    });
}

document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    setLang(state.currentLang);
    autoLogin();
    checkVersion();
    setInterval(checkVersion, 60000);
    console.log(`%cUniqueStone v${APP_VERSION}`, "color:#38bdf8;font-weight:bold;font-size:14px;");
});