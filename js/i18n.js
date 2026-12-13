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
        market_leaderboard: "🏆 Рейтинг", market_trades: "🔄 Обміни", market_forge: "⚒️ Кузня",
        lb_note: "Очки за кожен камінь у колекції:", lb_refresh: "Оновити рейтинг",
        lb_my_rank: "Ваше місце: {rank} з {total} · {score} очок",
        trades_hint: "Щоб запропонувати обмін або подарунок, відкрийте профіль гравця: натисніть на його ім'я в чаті чи в рейтингу.",
        trades_incoming: "Вхідні пропозиції", trades_outgoing: "Мої пропозиції",
        trades_in_empty: "Нових пропозицій немає.", trades_out_empty: "Ви ще нічого не пропонували.",
        trade_kind_swap: "обмін", trade_kind_gift: "подарунок",
        trade_you_get: "Ви отримаєте", trade_you_give: "Ви віддасте",
        trade_waiting: "Чекаємо на відповідь…",
        trade_missing_note: "Бажаного каменю вже немає у вашому інвентарі",
        btn_trade_accept: "✓ Прийняти", btn_trade_decline: "Відхилити", btn_trade_cancel: "Скасувати",
        btn_trade_claim: "Забрати камінь", btn_trade_return: "Повернути камінь",
        trade_cancel_title: "Скасувати пропозицію?", trade_cancel_msg: "Камінь повернеться у ваш інвентар.",
        btn_offer_trade: "🔄 Обмін", trade_modal_title: "Обмін з {name}",
        trade_give_title: "Ви віддаєте", trade_give_empty: "У вас ще немає каменів.",
        trade_want_title: "Натомість хочете (необов'язково)",
        trade_want_note: "Не вибирайте нічого, щоб просто подарувати камінь.",
        trade_want_empty: "У гравця ще немає каменів.",
        trade_pick_give: "Виберіть камінь, який віддаєте.",
        trade_summary_swap: "Ви пропонуєте «{give}» в обмін на «{want}». Поки {name} не відповість, ваш камінь чекатиме в депозиті.",
        trade_summary_gift: "Ви даруєте «{give}» гравцю {name}.",
        btn_trade_send: "Запропонувати обмін", btn_trade_gift: "🎁 Подарувати",
        toast_trade_sent: "Пропозицію надіслано гравцю {name}!",
        toast_trade_missing: "Цього каменю вже немає у вашому інвентарі",
        toast_trade_accepted: "Обмін виконано! Камінь у вашому інвентарі.",
        toast_trade_declined: "Пропозицію відхилено",
        toast_trade_done: "{name} прийняв(-ла) обмін! Новий камінь у вашому інвентарі.",
        toast_trade_returned_declined: "Пропозицію відхилили, камінь повернувся до вас",
        toast_trade_cancelled: "Пропозицію скасовано, камінь повернувся до вас",
        forge_note: "Покладіть 3 камені однакової рідкості, і Кузня викує з них 1 камінь наступної рідкості. Старі камені зникнуть.",
        forge_empty: "Немає каменів для кування. Міфічні камені вже найкращі!",
        btn_forge: "⚒️ Кувати", btn_forging: "Куємо…", forge_remove: "Прибрати з Кузні",
        forge_confirm_title: "Кувати камінь?",
        forge_confirm: "{n} камені рідкості «{from}» перетворяться на 1 камінь рідкості «{to}». Скасувати це не можна.",
        profile_achievements: "Досягнення",
        toast_achievement: "Нове досягнення: {name}", toast_achievements_many: "Отримано нових досягнень: {n}",
        ach_first_stone: "Перша знахідка", ach_first_stone_desc: "Викопайте перший камінь",
        ach_collector_10: "Збирач", ach_collector_10_desc: "Майте 10 каменів",
        ach_collector_25: "Колекціонер", ach_collector_25_desc: "Майте 25 каменів",
        ach_collector_50: "Музей", ach_collector_50_desc: "Майте 50 каменів",
        ach_find_rare: "Рідкісна удача", ach_find_rare_desc: "Отримайте рідкісний камінь",
        ach_find_epic: "Епічна знахідка", ach_find_epic_desc: "Отримайте епічний камінь",
        ach_find_legendary: "Легенда", ach_find_legendary_desc: "Отримайте легендарний камінь",
        ach_find_mythic: "Міф", ach_find_mythic_desc: "Отримайте міфічний камінь",
        ach_full_set: "Веселка", ach_full_set_desc: "Майте камені всіх п'яти рідкостей одночасно",
        ach_patterns: "Знавець візерунків", ach_patterns_desc: "Зберіть камені з 8 різними патернами",
        ach_glow: "Сяйво", ach_glow_desc: "Отримайте камінь зі світінням",
        ach_alchemist: "Коваль", ach_alchemist_desc: "Викуйте камінь у Кузні",
        ach_trader: "Торговець", ach_trader_desc: "Отримайте камінь через обмін або подарунок",
        ach_veteran: "Ветеран", ach_veteran_desc: "Грайте 30 днів",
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
        market_leaderboard: "🏆 Ranking", market_trades: "🔄 Trades", market_forge: "⚒️ Forge",
        lb_note: "Points for every stone in a collection:", lb_refresh: "Refresh ranking",
        lb_my_rank: "Your place: {rank} of {total} · {score} pts",
        trades_hint: "To offer a trade or a gift, open a player's profile: tap their name in chat or in the ranking.",
        trades_incoming: "Incoming offers", trades_outgoing: "My offers",
        trades_in_empty: "No new offers.", trades_out_empty: "You haven't offered anything yet.",
        trade_kind_swap: "trade", trade_kind_gift: "gift",
        trade_you_get: "You get", trade_you_give: "You give",
        trade_waiting: "Waiting for an answer…",
        trade_missing_note: "The requested stone is no longer in your inventory",
        btn_trade_accept: "✓ Accept", btn_trade_decline: "Decline", btn_trade_cancel: "Cancel",
        btn_trade_claim: "Collect stone", btn_trade_return: "Take stone back",
        trade_cancel_title: "Cancel the offer?", trade_cancel_msg: "The stone will return to your inventory.",
        btn_offer_trade: "🔄 Trade", trade_modal_title: "Trade with {name}",
        trade_give_title: "You give", trade_give_empty: "You don't have any stones yet.",
        trade_want_title: "You want in return (optional)",
        trade_want_note: "Pick nothing to simply gift the stone.",
        trade_want_empty: "This player has no stones yet.",
        trade_pick_give: "Pick the stone you want to give.",
        trade_summary_swap: "You offer “{give}” for “{want}”. Your stone waits in escrow until {name} answers.",
        trade_summary_gift: "You gift “{give}” to {name}.",
        btn_trade_send: "Offer trade", btn_trade_gift: "🎁 Gift",
        toast_trade_sent: "Offer sent to {name}!",
        toast_trade_missing: "That stone is no longer in your inventory",
        toast_trade_accepted: "Trade done! The stone is in your inventory.",
        toast_trade_declined: "Offer declined",
        toast_trade_done: "{name} accepted your trade! The new stone is in your inventory.",
        toast_trade_returned_declined: "Your offer was declined, the stone is back with you",
        toast_trade_cancelled: "Offer cancelled, the stone is back with you",
        forge_note: "Put in 3 stones of the same rarity and the Forge turns them into 1 stone of the next rarity. The old stones are consumed.",
        forge_empty: "Nothing to forge. Mythic stones are already the best!",
        btn_forge: "⚒️ Forge", btn_forging: "Forging…", forge_remove: "Remove from the Forge",
        forge_confirm_title: "Forge a stone?",
        forge_confirm: "{n} {from} stones will become 1 {to} stone. This can't be undone.",
        profile_achievements: "Achievements",
        toast_achievement: "New achievement: {name}", toast_achievements_many: "New achievements unlocked: {n}",
        ach_first_stone: "First find", ach_first_stone_desc: "Dig your first stone",
        ach_collector_10: "Gatherer", ach_collector_10_desc: "Own 10 stones",
        ach_collector_25: "Collector", ach_collector_25_desc: "Own 25 stones",
        ach_collector_50: "Museum", ach_collector_50_desc: "Own 50 stones",
        ach_find_rare: "Lucky", ach_find_rare_desc: "Get a rare stone",
        ach_find_epic: "Epic find", ach_find_epic_desc: "Get an epic stone",
        ach_find_legendary: "Legend", ach_find_legendary_desc: "Get a legendary stone",
        ach_find_mythic: "Myth", ach_find_mythic_desc: "Get a mythic stone",
        ach_full_set: "Rainbow", ach_full_set_desc: "Own stones of all five rarities at once",
        ach_patterns: "Pattern expert", ach_patterns_desc: "Collect stones with 8 different patterns",
        ach_glow: "Radiance", ach_glow_desc: "Get a glowing stone",
        ach_alchemist: "Smith", ach_alchemist_desc: "Forge a stone",
        ach_trader: "Trader", ach_trader_desc: "Get a stone through a trade or gift",
        ach_veteran: "Veteran", ach_veteran_desc: "Play for 30 days",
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
