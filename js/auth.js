/* ==========================================================================
   АВТОРИЗАЦІЯ
   --------------------------------------------------------------------------
   Основний режим — Firebase Authentication (Email/Password). Логін гравця
   перетворюється на технічний e-mail: "логін@players.uniquestone.app".

   Старі акаунти (пароль у вигляді SHA-256 у users/<логін>/password)
   автоматично переносяться в Firebase Auth при першому вході, після чого
   хеш пароля з бази видаляється.

   Якщо в консолі Firebase провайдер Email/Password ще не увімкнено,
   гра працює в режимі сумісності (як раніше), щоб нічого не зламалось.
   ========================================================================== */
import {
    USERNAME_REGEX, MIN_PASSWORD_LENGTH, LEGACY_MIN_PASSWORD_LENGTH, AUTH_EMAIL_DOMAIN
} from "./config.js";
import {
    auth, dbRef, readValue, set, update, runTransaction, withTimeout,
    onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
    signOut, updatePassword, reauthenticateWithCredential, EmailAuthProvider, deleteUser
} from "./firebase.js";
import { t } from "./i18n.js";
import { $, toast, errorText } from "./ui.js";

// Сесії старої версії гри (до Firebase Auth) — їх скидаємо, щоб акаунт мігрував.
const OLD_SESSION_KEYS = ["auth_username", "auth_hash"];
// Сесія режиму сумісності (вимкнений Firebase Auth або короткий старий пароль).
const LEGACY_USER_KEY = "us_legacy_user";
const LEGACY_HASH_KEY = "us_legacy_hash";
const LEGACY_MODE_KEY = "auth_legacy_mode";

/** Коди помилок, коли провайдер Email/Password вимкнений у проєкті. */
const PROVIDER_DISABLED = new Set([
    "auth/operation-not-allowed",
    "auth/configuration-not-found",
    "auth/admin-restricted-operation"
]);
/** Коди помилок "невірний логін або пароль". */
const BAD_CREDENTIALS = new Set([
    "auth/invalid-credential",
    "auth/invalid-login-credentials",
    "auth/user-not-found",
    "auth/wrong-password",
    "auth/invalid-email"
]);

class AuthError extends Error {
    constructor(key) {
        super(key);
        this.key = key;
    }
}

let formMode = "login"; // "login" | "register" | "change-pass"
let legacyMode = readLegacyModeFlag();

const emailFor = (user) => `${user.toLowerCase()}@${AUTH_EMAIL_DOMAIN}`;

/**
 * Firebase Auth вимагає мінімум 6 символів. Старі паролі з 4–5 символів
 * детерміновано доповнюємо, щоб такі акаунти теж переносились у Firebase Auth.
 * Паролі від 6 символів передаються без змін.
 */
const SHORT_PASSWORD_SUFFIX = "::uniquestone";
const authPassword = (pass) => (pass.length >= 6 ? pass : pass + SHORT_PASSWORD_SUFFIX);

export async function sha256(text) {
    const buf = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

/* ---------- Локальне сховище ---------- */
function storageGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
}
function storageSet(key, value) {
    try { localStorage.setItem(key, value); } catch { /* приватний режим */ }
}
function storageRemove(...keys) {
    try { keys.forEach((k) => localStorage.removeItem(k)); } catch { /* приватний режим */ }
}

function readLegacyModeFlag() {
    return storageGet(LEGACY_MODE_KEY) === "1";
}

/** Firebase Auth відповів, тобто провайдер увімкнено — скидаємо режим сумісності. */
function disableLegacyMode() {
    legacyMode = false;
    storageRemove(LEGACY_MODE_KEY);
}

function enableLegacyMode() {
    legacyMode = true;
    storageSet(LEGACY_MODE_KEY, "1");
}

function saveLegacySession(user, hash) {
    storageSet(LEGACY_USER_KEY, user);
    storageSet(LEGACY_HASH_KEY, hash);
}

function clearLegacySession() {
    storageRemove(LEGACY_USER_KEY, LEGACY_HASH_KEY);
}

/** UID поточного гравця у Firebase Auth (null у режимі сумісності). */
export function getUid() {
    return auth.currentUser?.uid || null;
}

/* ---------- Режим сумісності (старі SHA-256 хеші) ---------- */
const isPermissionDenied = (err) => /permission[_ ]denied/i.test(`${err?.code || ""} ${err?.message || ""}`);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Одразу після входу база може ще не отримати токен авторизації, і перший
 * запит повертає PERMISSION_DENIED. Чекаємо токен і повторюємо кілька разів.
 */
async function withAuthRetry(fn) {
    if (auth.currentUser) await auth.currentUser.getIdToken().catch(() => {});
    for (let attempt = 0; ; attempt++) {
        try {
            return await fn();
        } catch (err) {
            if (!auth.currentUser || !isPermissionDenied(err) || attempt >= 4) throw err;
            await wait(400 * (attempt + 1));
        }
    }
}

async function legacyHashMatches(user, hash) {
    try {
        const stored = await withAuthRetry(() => readValue(`users/${user}/password`));
        return typeof stored === "string" && stored === hash;
    } catch {
        return false; // нові правила бази вже не дозволяють читати хеш
    }
}

async function legacyLogin(user, pass) {
    const hash = await sha256(pass);
    if (!(await legacyHashMatches(user, hash))) throw new AuthError("toast_wrong_creds");
    saveLegacySession(user, hash);
    return user;
}

async function legacyRegister(user, pass) {
    const hash = await sha256(pass);
    const now = Date.now();
    const result = await runTransaction(dbRef(`users/${user}`), (current) => {
        if (current !== null) return undefined;
        return { password: hash, createdAt: now, lastOnline: now, lastDig: 0 };
    });
    if (!result.committed) throw new AuthError("toast_user_exists");
    saveLegacySession(user, hash);
    return user;
}

/* ---------- Firebase Auth ---------- */

/** Прив'язати профіль users/<логін> до UID. Повертає канонічний логін. */
async function linkProfile(user, uid) {
    const linkedName = await withAuthRetry(() => readValue(`uids/${uid}`));
    if (typeof linkedName === "string" && linkedName) return linkedName;

    const profileUid = await withAuthRetry(() => readValue(`users/${user}/uid`));
    if (profileUid && profileUid !== uid) throw new AuthError("toast_wrong_creds");

    await withAuthRetry(() => withTimeout(update(dbRef(), {
        [`users/${user}/uid`]: uid,
        [`users/${user}/password`]: null, // старий хеш більше не потрібен
        [`uids/${uid}`]: user
    })));
    return user;
}

async function firebaseLogin(user, pass) {
    try {
        const cred = await signInWithEmailAndPassword(auth, emailFor(user), authPassword(pass));
        disableLegacyMode();
        try {
            return await linkProfile(user, cred.user.uid);
        } catch (err) {
            await signOut(auth).catch(() => {});
            throw err;
        }
    } catch (err) {
        if (PROVIDER_DISABLED.has(err.code)) {
            enableLegacyMode();
            return legacyLogin(user, pass).catch(() => { throw new AuthError("toast_auth_disabled"); });
        }
        if (!BAD_CREDENTIALS.has(err.code)) throw err;
        disableLegacyMode();
    }

    // Акаунта в Firebase Auth немає — можливо, це старий акаунт. Мігруємо.
    // Спершу створюємо акаунт Auth: правила бази дозволяють читати старий хеш
    // лише власнику відповідного технічного e-mail.
    let cred;
    try {
        cred = await createUserWithEmailAndPassword(auth, emailFor(user), authPassword(pass));
    } catch (err) {
        if (err.code === "auth/email-already-in-use") throw new AuthError("toast_wrong_creds");
        if (PROVIDER_DISABLED.has(err.code)) {
            enableLegacyMode();
            return legacyLogin(user, pass);
        }
        throw err;
    }
    let linked = null;
    try {
        if (await legacyHashMatches(user, await sha256(pass))) linked = await linkProfile(user, cred.user.uid);
    } finally {
        if (!linked) await deleteUser(cred.user).catch(() => signOut(auth).catch(() => {}));
    }
    if (!linked) throw new AuthError("toast_wrong_creds");
    return linked;
}

async function firebaseRegister(user, pass) {
    let cred;
    try {
        cred = await createUserWithEmailAndPassword(auth, emailFor(user), pass);
    } catch (err) {
        if (PROVIDER_DISABLED.has(err.code)) {
            enableLegacyMode();
            return legacyRegister(user, pass).catch(() => { throw new AuthError("toast_auth_disabled"); });
        }
        if (err.code === "auth/email-already-in-use") throw new AuthError("toast_user_exists");
        if (err.code === "auth/weak-password") throw new AuthError("toast_pass_short");
        throw err;
    }

    const uid = cred.user.uid;
    const now = Date.now();
    let created = false;
    try {
        // Логін може бути зайнятий старим акаунтом, якого ще немає у Firebase Auth.
        const [takenAt, takenUid] = await withAuthRetry(() => Promise.all([
            readValue(`users/${user}/createdAt`),
            readValue(`users/${user}/uid`)
        ]));
        if (takenAt !== null || takenUid !== null) throw new AuthError("toast_user_exists");
        try {
            // Профіль і зв'язок uid -> логін записуємо однією атомарною операцією.
            await withTimeout(update(dbRef(), {
                [`users/${user}`]: { uid, createdAt: now, lastOnline: now, lastDig: 0 },
                [`uids/${uid}`]: user
            }));
        } catch (err) {
            // Правила бази забороняють перезапис чужого запису.
            if (String(err?.code || err?.message).toLowerCase().includes("permission")) {
                throw new AuthError("toast_user_exists");
            }
            throw err;
        }
        created = true;
    } finally {
        if (!created) await deleteUser(cred.user).catch(() => signOut(auth).catch(() => {}));
    }
    return user;
}

/* ---------- Публічне API ---------- */

/** Вхід. Повертає канонічний логін. */
export function login(user, pass) {
    // Завжди пробуємо Firebase Auth першим: режим сумісності вмикається
    // лише якщо провайдер справді вимкнений (прапорець міг лишитись з минулого).
    return firebaseLogin(user, pass);
}

/** Реєстрація. Повертає логін. */
export function register(user, pass) {
    return firebaseRegister(user, pass);
}

/** Зміна пароля для гравця, який уже увійшов. */
export async function changePassword(user, oldPass, newPass) {
    const current = auth.currentUser;
    if (current) {
        try {
            await reauthenticateWithCredential(current, EmailAuthProvider.credential(current.email, authPassword(oldPass)));
        } catch (err) {
            if (BAD_CREDENTIALS.has(err.code)) throw new AuthError("toast_wrong_old_pass");
            throw err;
        }
        try {
            await updatePassword(current, newPass);
        } catch (err) {
            if (err.code === "auth/weak-password") throw new AuthError("toast_new_pass_short");
            throw err;
        }
        return;
    }

    // Режим сумісності: спробуємо одразу перенести акаунт у Firebase Auth.
    const oldHash = await sha256(oldPass);
    if (!(await legacyHashMatches(user, oldHash))) throw new AuthError("toast_wrong_old_pass");
    if (!legacyMode) {
        try {
            const cred = await createUserWithEmailAndPassword(auth, emailFor(user), newPass);
            await linkProfile(user, cred.user.uid);
            clearLegacySession();
            return;
        } catch (err) {
            if (PROVIDER_DISABLED.has(err.code)) enableLegacyMode();
            else if (err.code !== "auth/email-already-in-use") throw err;
        }
    }
    const newHash = await sha256(newPass);
    await set(dbRef(`users/${user}/password`), newHash);
    saveLegacySession(user, newHash);
}

export function touchLastOnline(user) {
    return update(dbRef(`users/${user}`), { lastOnline: Date.now() }).catch(() => {});
}

export async function logoutSession() {
    clearLegacySession();
    await signOut(auth).catch(() => {});
}

/** Автовхід: Firebase-сесія або (лише в режимі сумісності) збережений хеш. */
export async function tryAutoLogin() {
    const fbUser = await new Promise((resolve) => {
        const unsub = onAuthStateChanged(auth, (u) => { unsub(); resolve(u); }, () => resolve(null));
    });
    try {
        if (fbUser) {
            const name = await withAuthRetry(() => readValue(`uids/${fbUser.uid}`));
            if (typeof name === "string" && USERNAME_REGEX.test(name)) return name;
            await signOut(auth).catch(() => {});
        }

        // Стару сесію не відновлюємо: після повторного входу акаунт перенесеться в Firebase Auth.
        storageRemove(...OLD_SESSION_KEYS);

        const user = storageGet(LEGACY_USER_KEY);
        const hash = storageGet(LEGACY_HASH_KEY);
        // Стару сесію без Firebase Auth тримаємо лише коли Auth вимкнений у проєкті;
        // інакше просимо увійти ще раз — тоді акаунт перенесеться в Firebase Auth.
        if (legacyMode && user && hash && USERNAME_REGEX.test(user) && await legacyHashMatches(user, hash)) return user;
        clearLegacySession();
    } catch (err) {
        console.error("Auto-login error:", err);
    }
    return null;
}

/* ---------- Форма входу ---------- */
export function setAuthMode(next) {
    formMode = next;
    refreshAuthUI();
}

export function refreshAuthUI() {
    const btn = $("auth-btn");
    const toggleMode = $("auth-toggle-mode");
    const passInput = $("password");

    if (!btn.disabled) {
        btn.textContent = t({ login: "btn_login", register: "btn_register" }[formMode] || "btn_change_pass");
    }
    toggleMode.textContent = t({ login: "toggle_to_register", register: "toggle_to_login" }[formMode] || "toggle_back_to_login");
    toggleMode.dataset.target = formMode === "login" ? "register" : "login";
    $("auth-toggle-pass").textContent = t("toggle_change_pass");
    $("auth-toggle-pass").classList.toggle("hidden", formMode !== "login");
    $("new-password-container").classList.toggle("hidden", formMode !== "change-pass");
    passInput.placeholder = t(formMode === "change-pass" ? "ph_old_password" : "ph_password");
    passInput.autocomplete = formMode === "register" ? "new-password" : "current-password";
}

function resetAuthForm() {
    $("username").value = "";
    $("password").value = "";
    $("new-password").value = "";
    setAuthMode("login");
}

function validateForm() {
    const user = $("username").value.trim();
    const pass = $("password").value;
    const newPass = $("new-password").value;
    if (!user || !pass) throw new AuthError("toast_fill_all");
    if (!USERNAME_REGEX.test(user)) throw new AuthError("toast_login_invalid");
    // Для входу дозволяємо старі короткі паролі, для нових — мінімум 6.
    const minLen = formMode === "register" ? MIN_PASSWORD_LENGTH : LEGACY_MIN_PASSWORD_LENGTH;
    if (pass.length < minLen) throw new AuthError("toast_pass_short");
    if (formMode === "change-pass") {
        if (!newPass) throw new AuthError("toast_enter_new_pass");
        if (newPass.length < MIN_PASSWORD_LENGTH) throw new AuthError("toast_new_pass_short");
        if (newPass === pass) throw new AuthError("toast_same_pass");
    }
    return { user, pass, newPass };
}

export function showAuthError(err) {
    if (err instanceof AuthError) {
        toast("error", t(err.key));
    } else if (err?.code === "auth/too-many-requests") {
        toast("error", t("toast_too_many"));
    } else if (err?.code === "auth/network-request-failed") {
        toast("error", t("toast_offline"));
    } else if (err?.code === "db/timeout") {
        toast("error", t("toast_db_timeout"));
    } else if (/permission[_ ]denied/i.test(`${err?.code || ""} ${err?.message || ""}`)) {
        console.error(err);
        toast("error", t("toast_rules_denied"));
    } else {
        console.error(err);
        toast("error", errorText(err));
    }
}

/**
 * Ініціалізація форми входу.
 * onLogin(username) викликається після успішного входу або реєстрації.
 */
export function initAuth(onLogin) {
    $("auth-toggle-mode").addEventListener("click", (e) => setAuthMode(e.currentTarget.dataset.target || "register"));
    $("auth-toggle-pass").addEventListener("click", () => setAuthMode("change-pass"));

    $("auth-form").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const btn = $("auth-btn");
        if (btn.disabled) return;

        let fields;
        try {
            fields = validateForm();
        } catch (err) {
            showAuthError(err);
            return;
        }

        btn.disabled = true;
        btn.textContent = t("toast_wait");
        let loggedInAs = null;

        try {
            if (formMode === "register") {
                loggedInAs = await register(fields.user, fields.pass);
                toast("success", t("toast_register_ok"));
            } else if (formMode === "login") {
                loggedInAs = await login(fields.user, fields.pass);
                touchLastOnline(loggedInAs);
            } else {
                const name = await login(fields.user, fields.pass);
                await changePassword(name, fields.pass, fields.newPass);
                await logoutSession();
                toast("success", t("toast_pass_changed"));
                $("password").value = "";
                $("new-password").value = "";
                setAuthMode("login");
            }
        } catch (err) {
            showAuthError(err);
        } finally {
            btn.disabled = false;
            refreshAuthUI();
        }

        if (loggedInAs) {
            resetAuthForm();
            await onLogin(loggedInAs);
        }
    });

    refreshAuthUI();
}
