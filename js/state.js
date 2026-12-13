/* ==========================================================================
   СПІЛЬНИЙ СТАН ТА ШИНА ПОДІЙ
   ========================================================================== */
import { ADMINS } from "./config.js";

export const state = {
    username: "",
    createdAt: 0,
    lastDig: 0,
    /** id -> нормалізований камінь */
    inventory: {},
    activeStoneId: null,
    currentTab: "mine"
};

export function resetUserState() {
    state.username = "";
    state.createdAt = 0;
    state.lastDig = 0;
    state.inventory = {};
    state.activeStoneId = null;
    state.currentTab = "mine";
}

export const getStones = () => Object.values(state.inventory);
export const getActiveStone = () => (state.activeStoneId && state.inventory[state.activeStoneId]) || null;

/*
 * Події:
 *  "lang"       — змінилася мова
 *  "inventory"  — змінився інвентар або активний камінь
 *  "login"      — користувач увійшов
 *  "logout"     — користувач вийшов
 *  "tab"        — перемкнули вкладку (detail: назва вкладки)
 */
const listeners = new Map();

export function on(event, handler) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(handler);
}

export function emit(event, detail) {
    listeners.get(event)?.forEach((handler) => {
        try {
            handler(detail);
        } catch (err) {
            console.error(`[${event}]`, err);
        }
    });
}

/* ---------- Права (лише для інтерфейсу; справжній захист — у правилах бази) ---------- */

export const canDigUnlimited = () => ADMINS.unlimitedDig.includes(state.username);
export const canWipe = () => ADMINS.wipe.includes(state.username);
