/* ==========================================================================
   FIREBASE — єдина точка доступу до бази даних
   ========================================================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
    getDatabase, ref, get, set, update, remove, push, query, limitToLast, orderByChild, equalTo,
    onValue, onChildAdded, onChildChanged, onChildRemoved,
    runTransaction, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import {
    getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
    signOut, updatePassword, reauthenticateWithCredential, EmailAuthProvider, deleteUser
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { firebaseConfig } from "./config.js";

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);

/** Посилання на шлях у базі. */
export const dbRef = (path) => ref(db, path);

/** Прочитати значення за шляхом (null, якщо нічого немає). */
/**
 * Обмеження часу для запиту до бази. Якщо Realtime Database не створена або
 * недоступна, SDK може чекати вічно — тоді показуємо зрозумілу помилку.
 */
export function withTimeout(promise, ms = 12000) {
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
            const err = new Error("Database timeout");
            err.code = "db/timeout";
            reject(err);
        }, ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function readValue(path) {
    const snap = await withTimeout(get(ref(db, path)));
    return snap.exists() ? snap.val() : null;
}

// Різниця між годинником клієнта та сервера, щоб кулдаун шахти
// не залежав від неправильно виставленого часу на пристрої.
let serverOffset = 0;
onValue(ref(db, ".info/serverTimeOffset"), (snap) => {
    serverOffset = Number(snap.val()) || 0;
});

export const serverNow = () => Date.now() + serverOffset;

export {
    ref, get, set, update, remove, push, query, limitToLast, orderByChild, equalTo,
    onValue, onChildAdded, onChildChanged, onChildRemoved,
    runTransaction, serverTimestamp,
    onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
    signOut, updatePassword, reauthenticateWithCredential, EmailAuthProvider, deleteUser
};
