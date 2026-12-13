/* ==========================================================================
   КОНФІГУРАЦІЯ
   Версію треба міняти ОДНОЧАСНО тут і в index.html (meta name="version").
   ========================================================================== */
export const APP_VERSION = "1.3.0";

export const DIG_COOLDOWN_MS = 12 * 60 * 60 * 1000;
export const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,20}$/;
// Firebase Auth вимагає мінімум 6 символів для нових паролів.
// Старі акаунти з коротшими паролями все ще можуть увійти (режим сумісності).
export const MIN_PASSWORD_LENGTH = 6;
export const LEGACY_MIN_PASSWORD_LENGTH = 4;
// Домен для технічних e-mail у Firebase Auth (логін -> логін@домен).
export const AUTH_EMAIL_DOMAIN = "players.uniquestone.app";
export const CHAT_MAX_LENGTH = 500;
export const CHAT_HISTORY_LIMIT = 100;
export const VERSION_CHECK_INTERVAL_MS = 60 * 1000;

// УВАГА: це лише клієнтська перевірка. Справжній захист має бути у
// Firebase Security Rules (див. README.md).
export const ADMINS = {
    unlimitedDig: ["Fulter"],
    wipe: ["Fulter"]
};

export const firebaseConfig = {
    apiKey: "AIzaSyDGltUohufVAc-FMIbO1sIvpd6xWSiaKdU",
    authDomain: "uniquestone.firebaseapp.com",
    databaseURL: "https://uniquestone-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "uniquestone",
    storageBucket: "uniquestone.firebasestorage.app",
    messagingSenderId: "114557024409",
    appId: "1:114557024409:web:23f1e0ad213e9cf7d2e008",
    measurementId: "G-TZ6SZXTJTF"
};
