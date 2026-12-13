/* ==========================================================================
   ЛОКАЛІЗАЦІЯ (uk / en)
   ========================================================================== */
const LANG_STORAGE_KEY = "uniquestone_lang";
export const LANGS = ["uk", "en"];

let currentLang = loadSavedLang();

function loadSavedLang() {
    try {
        return localStorage.getItem(LANG_STORAGE_KEY) === "en" ? "en" : "uk";
    } catch {
        return "uk";
    }
}

export function getLang() {
    return currentLang;
}

export function setCurrentLang(lang) {
    currentLang = LANGS.includes(lang) ? lang : "uk";
    try { localStorage.setItem(LANG_STORAGE_KEY, currentLang); } catch { /* приватний режим */ }
    document.documentElement.lang = currentLang;
}

const STRINGS = {
    uk: {
        ph_username: "Логін (латиниця, цифри, _ -)", ph_password: "Пароль",
        ph_new_password: "Новий пароль", ph_old_password: "Старий пароль",
        auth_tagline: "Копай унікальні камені — хизуйся ними в чаті",
        btn_login: "Увійти", btn_register: "Створити акаунт", btn_change_pass: "Змінити пароль",
        btn_cancel: "Скасувати", btn_close: "Закрити", btn_activate: "Активувати",
        btn_deactivate_stone: "Зняти активний камінь", btn_delete_stone: "🗑 Видалити камінь",
        btn_delete: "Видалити", btn_confirm: "Підтвердити",
        btn_wipe: "⚠ Вайп", btn_wipe_confirm: "⚠ Вайп", btn_chances: "🎲 Шанси",
        btn_update: "Оновити",
        toggle_to_register: "Ще немає акаунта? Зареєструватись",
        toggle_to_login: "Вже є акаунт? Увійти",
        toggle_back_to_login: "Повернутися до входу",
        toggle_change_pass: "Змінити пароль",
        tab_mine: "Шахта", tab_inventory: "Інвентар", tab_chat: "Чат", tab_market: "Ринок",
        btn_dig: "⛏ Викопати камінь", btn_digging: "Копаємо...", mine_cooldown: "Наступне викопування через",
        mine_ready: "Шахта готова!",
        stats_total: "Усього каменів", stats_best: "Найрідкісніший",
        filter_all: "Усі",
        inv_empty: "Інвентар порожній. Викопайте перший камінь у шахті!",
        inv_filter_empty: "Каменів цієї рідкості ще немає.",
        sort_rarity: "↓ Рідкість", sort_date: "↓ Дата",
        chat_empty: "Повідомлень ще немає. Напишіть першим!",
        chat_placeholder: "Напишіть повідомлення...", chat_send: "Надіслати",
        chat_deleted: "{name} видалив(-ла) повідомлення",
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
        profile_not_found: "Гравця не знайдено",
        chances_title: "Шанси рідкості", chances_rarity: "Рідкість", chances_chance: "Шанс",
        chances_note: "Вища рідкість відкриває нові патерни, анімовані модифікатори та світіння.",
        market_title: "Ринок", market_desc: "Тут незабаром з'явиться ринок, де можна буде обмінювати та продавати унікальні камені.",
        market_soon: "Скоро",
        wipe_title: "⚠ Вайп", wipe_warning: "Це видалить ВЕСЬ чат для всіх гравців і очистить ваш інвентар. Дію не можна скасувати!",
        confirm_delete_title: "Видалити камінь?",
        confirm_delete_stone: "Камінь «{name}» буде видалено назавжди.",
        update_available: "Доступна нова версія гри",
        toast_wipe_done: "Вайп виконано! Чат і інвентар очищено.",
        toast_fill_all: "Заповніть усі поля!",
        toast_login_invalid: "Логін: 3–20 символів (латиниця, цифри, _ або -)",
        toast_pass_short: "Пароль має бути мінімум 6 символів!",
        toast_user_exists: "Такий користувач вже існує!",
        toast_wrong_creds: "Невірний логін або пароль!",
        toast_wrong_old_pass: "Невірний старий пароль!",
        toast_enter_new_pass: "Введіть новий пароль!",
        toast_new_pass_short: "Новий пароль має бути мінімум 6 символів!",
        toast_same_pass: "Новий пароль збігається зі старим",
        toast_register_ok: "Акаунт створено! Вітаємо!",
        toast_pass_changed: "Пароль успішно змінено!",
        toast_wait: "Зачекайте...", toast_error: "Помилка: ",
        toast_logged_out: "Ви вийшли з акаунта",
        toast_chat_empty: "Повідомлення не може бути порожнім",
        toast_copied: "Скопійовано!",
        toast_copy_failed: "Не вдалося скопіювати",
        toast_cooldown: "Шахта ще відновлюється!",
        toast_activated: "Камінь активовано!",
        toast_deactivated: "Активний камінь знято!",
        toast_stone_deleted: "Камінь видалено з інвентарю",
        toast_offline: "Немає з'єднання з сервером",
        toast_too_many: "Забагато спроб. Спробуйте трохи пізніше.",
        aria_lang: "Змінити мову", aria_settings: "Налаштування",
        aria_logout: "Вийти", aria_profile: "Мій профіль"
    },
    en: {
        ph_username: "Username (letters, digits, _ -)", ph_password: "Password",
        ph_new_password: "New password", ph_old_password: "Old password",
        auth_tagline: "Dig unique stones — show them off in chat",
        btn_login: "Log in", btn_register: "Create account", btn_change_pass: "Change password",
        btn_cancel: "Cancel", btn_close: "Close", btn_activate: "Activate",
        btn_deactivate_stone: "Remove active stone", btn_delete_stone: "🗑 Delete stone",
        btn_delete: "Delete", btn_confirm: "Confirm",
        btn_wipe: "⚠ Wipe", btn_wipe_confirm: "⚠ Wipe", btn_chances: "🎲 Odds",
        btn_update: "Update",
        toggle_to_register: "No account yet? Sign up",
        toggle_to_login: "Already have an account? Log in",
        toggle_back_to_login: "Back to login",
        toggle_change_pass: "Change password",
        tab_mine: "Mine", tab_inventory: "Inventory", tab_chat: "Chat", tab_market: "Market",
        btn_dig: "⛏ Dig a stone", btn_digging: "Digging...", mine_cooldown: "Next dig in",
        mine_ready: "The mine is ready!",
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
        profile_active_note: "Your active stone sets the style of your chat messages.",
        profile_active_hint: "Tap the stone to see details.",
        profile_preview: "Preview", profile_preview_text: "Hi! This is my message.",
        profile_not_found: "Player not found",
        chances_title: "Rarity odds", chances_rarity: "Rarity", chances_chance: "Chance",
        chances_note: "Higher rarity unlocks new patterns, animated modifiers, and glow effects.",
        market_title: "Market", market_desc: "The market will appear here soon so you can trade and sell unique stones.",
        market_soon: "Soon",
        wipe_title: "⚠ Wipe", wipe_warning: "This will delete the ENTIRE chat for all players and clear your inventory. This action cannot be undone!",
        confirm_delete_title: "Delete stone?",
        confirm_delete_stone: "The stone “{name}” will be deleted forever.",
        update_available: "A new version of the game is available",
        toast_wipe_done: "Wipe done! Chat and inventory cleared.",
        toast_fill_all: "Fill in all fields!",
        toast_login_invalid: "Username: 3–20 chars (letters, digits, _ or -)",
        toast_pass_short: "Password must be at least 6 characters!",
        toast_user_exists: "This user already exists!",
        toast_wrong_creds: "Wrong username or password!",
        toast_wrong_old_pass: "Wrong old password!",
        toast_enter_new_pass: "Enter a new password!",
        toast_new_pass_short: "New password must be at least 6 characters!",
        toast_same_pass: "The new password matches the old one",
        toast_register_ok: "Account created! Welcome!",
        toast_pass_changed: "Password changed successfully!",
        toast_wait: "Please wait...", toast_error: "Error: ",
        toast_logged_out: "You have logged out",
        toast_chat_empty: "Message cannot be empty",
        toast_copied: "Copied!",
        toast_copy_failed: "Could not copy",
        toast_cooldown: "The mine is still recovering!",
        toast_activated: "Stone activated!",
        toast_deactivated: "Active stone removed!",
        toast_stone_deleted: "Stone deleted from inventory",
        toast_offline: "No connection to the server",
        toast_too_many: "Too many attempts. Please try again later.",
        aria_lang: "Change language", aria_settings: "Settings",
        aria_logout: "Log out", aria_profile: "My profile"
    }
};

/** Переклад за ключем з підстановкою {змінних}. */
export function t(key, vars) {
    let str = STRINGS[currentLang]?.[key] ?? STRINGS.uk[key] ?? key;
    if (vars) {
        for (const [name, value] of Object.entries(vars)) {
            str = str.replaceAll(`{${name}}`, String(value));
        }
    }
    return str;
}

/** Застосувати переклади до статичної розмітки (data-i18n, data-i18n-placeholder, data-i18n-aria). */
export function applyStaticTranslations(root = document) {
    root.querySelectorAll("[data-i18n]").forEach((el) => {
        el.textContent = t(el.dataset.i18n);
    });
    root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
        el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    root.querySelectorAll("[data-i18n-aria]").forEach((el) => {
        const label = t(el.dataset.i18nAria);
        el.setAttribute("aria-label", label);
        el.title = label;
    });
}
