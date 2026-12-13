/* ==========================================================================
   СПІЛЬНИЙ СТАН ТА ШИНА ПОДІЙ
   ========================================================================== */

export const state = {
    username: "",
    createdAt: 0,
    lastDig: 0,
    /** id -> нормалізований камінь */
    inventory: {},
    activeStoneId: null,
    /** true, якщо в базі є admins/<uid> = true (перевіряється й правилами бази) */
    isAdmin: false,
    currentTab: "mine"
};

export function resetUserState() {
    state.username = "";
    state.createdAt = 0;
    state.lastDig = 0;
    state.inventory = {};
    state.activeStoneId = null;
    state.isAdmin = false;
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

// Права адміна беруться з бази (admins/<uid>), а не з імені гравця,
// щоб інтерфейс збігався з тим, що дозволяють правила бази.
export const canDigUnlimited = () => state.isAdmin;
export const canWipe = () => state.isAdmin;
