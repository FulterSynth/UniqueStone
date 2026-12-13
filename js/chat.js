/* ==========================================================================
   ЧАТ (real-time): повідомлення, стилі бульбашок від активних каменів,
   контекстне меню, лічильник непрочитаних
   ========================================================================== */
import { CHAT_MAX_LENGTH, CHAT_HISTORY_LIMIT, USERNAME_REGEX } from "./config.js";
import { t } from "./i18n.js";
import { normalizeStone } from "./stones.js";
import { paintStone } from "./stone-render.js";
import { state, on, getActiveStone } from "./state.js";
import {
    dbRef, push, set, update, query, limitToLast, readValue,
    onValue, onChildAdded, onChildChanged, onChildRemoved, serverTimestamp, serverNow
} from "./firebase.js";
import { getUid } from "./auth.js";
import { $, toast, errorText, formatMessageTime, paintAvatar } from "./ui.js";
import { openProfile } from "./profile.js";

const GROUP_WINDOW_MS = 5 * 60 * 1000;
const LONG_PRESS_MS = 480;

/** id -> { author, text, time, deleted } */
const messages = new Map();
/** author -> камінь | null (стилі чужих бульбашок) */
const authorStyles = new Map();
/** author -> функція відписки від activeStone */
const styleSubscriptions = new Map();
let chatUnsubscribers = [];
let started = false;
let readyAt = 0;
let unread = 0;
let ctx = { msgId: null, openedAt: 0 };

const container = () => $("chat-messages");

/* ---------- Стилі бульбашок ---------- */
function styleForAuthor(author) {
    if (author === state.username) return getActiveStone();
    return authorStyles.get(author) ?? null;
}

function paintMessage(el) {
    if (el.classList.contains("deleted")) return;
    const bubble = el.querySelector(".bubble");
    paintStone(bubble, bubble.querySelector(".bubble-pattern"), styleForAuthor(el.dataset.author));
}

function repaintAuthor(author) {
    container().querySelectorAll(".chat-msg").forEach((el) => {
        if (el.dataset.author === author) paintMessage(el);
    });
}

/** Стежимо за активним каменем автора, щоб зміни було видно одразу. */
function watchAuthorStyle(author) {
    if (!author || author === state.username || styleSubscriptions.has(author)) return;
    if (!USERNAME_REGEX.test(author)) return;
    let requestId = 0;
    const unsub = onValue(dbRef(`users/${author}/activeStone`), async (snap) => {
        const myRequest = ++requestId;
        const stoneId = snap.val();
        let stone = null;
        if (typeof stoneId === "string" && stoneId) {
            try {
                stone = normalizeStone(await readValue(`users/${author}/inventory/${stoneId}`), stoneId);
            } catch { stone = null; }
        }
        if (myRequest !== requestId) return; // прийшла новіша відповідь
        authorStyles.set(author, stone);
        repaintAuthor(author);
    }, () => {});
    styleSubscriptions.set(author, unsub);
}

/* ---------- Рендер повідомлень ---------- */
function deletedText(author) {
    return t("chat_deleted", { name: author || "?" });
}

function createMessageEl(id, msg) {
    const isOwn = msg.author === state.username;
    const el = document.createElement("div");
    el.className = `chat-msg${isOwn ? " own" : ""}${msg.deleted ? " deleted" : ""}`;
    el.dataset.author = msg.author;
    el.dataset.msgId = id;

    const avatar = document.createElement("button");
    avatar.type = "button";
    avatar.className = "msg-avatar";
    avatar.dataset.action = "profile";
    avatar.tabIndex = -1;
    paintAvatar(avatar, msg.author);

    const body = document.createElement("div");
    body.className = "msg-body";

    const author = document.createElement("button");
    author.type = "button";
    author.className = "author";
    author.dataset.action = "profile";
    author.textContent = msg.author || "?";

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    const pattern = document.createElement("div");
    pattern.className = "bubble-pattern";
    const text = document.createElement("div");
    text.className = "bubble-text";
    text.textContent = msg.deleted ? deletedText(msg.author) : msg.text;
    bubble.append(pattern, text);

    const time = document.createElement("div");
    time.className = "time";
    time.textContent = formatMessageTime(msg.time);

    body.append(author, bubble, time);
    el.append(avatar, body);
    return el;
}

/** Перерахувати групування сусідніх повідомлень одного автора. */
function regroup() {
    let prev = null;
    container().querySelectorAll(".chat-msg").forEach((el) => {
        const msg = messages.get(el.dataset.msgId);
        const prevMsg = prev && messages.get(prev.dataset.msgId);
        const grouped = Boolean(prevMsg && msg && prevMsg.author === msg.author &&
            Math.abs((msg.time || 0) - (prevMsg.time || 0)) < GROUP_WINDOW_MS);
        el.classList.toggle("grouped", grouped);
        prev = el;
    });
}

function updateEmptyState() {
    $("chat-empty").classList.toggle("hidden", messages.size > 0);
}

function isNearBottom() {
    const c = container();
    return c.scrollHeight - c.scrollTop - c.clientHeight < 120;
}

export function scrollChatToBottom() {
    const c = container();
    c.scrollTop = c.scrollHeight;
}

function sanitizeMessage(raw) {
    if (!raw || typeof raw !== "object") return null;
    return {
        author: typeof raw.author === "string" ? raw.author.slice(0, 20) : "?",
        text: typeof raw.text === "string" ? raw.text.slice(0, CHAT_MAX_LENGTH) : "",
        time: typeof raw.time === "number" ? raw.time : 0,
        deleted: Boolean(raw.deleted)
    };
}

function onMessageAdded(snap) {
    const msg = sanitizeMessage(snap.val());
    if (!msg || messages.has(snap.key)) return;
    const stick = isNearBottom() || msg.author === state.username;
    messages.set(snap.key, msg);

    const el = createMessageEl(snap.key, msg);
    container().appendChild(el);
    watchAuthorStyle(msg.author);
    paintMessage(el);
    regroup();
    updateEmptyState();
    if (stick) scrollChatToBottom();

    if (state.currentTab !== "chat" && msg.author !== state.username && msg.time > readyAt && !msg.deleted) {
        setUnread(unread + 1);
    }
}

function onMessageChanged(snap) {
    const msg = sanitizeMessage(snap.val());
    const el = container().querySelector(`.chat-msg[data-msg-id="${CSS.escape(snap.key)}"]`);
    if (!msg || !el) return;
    messages.set(snap.key, msg);
    el.querySelector(".time").textContent = formatMessageTime(msg.time);
    if (msg.deleted) markDeleted(el, msg.author);
}

function onMessageRemoved(snap) {
    messages.delete(snap.key);
    container().querySelector(`.chat-msg[data-msg-id="${CSS.escape(snap.key)}"]`)?.remove();
    if (ctx.msgId === snap.key) closeCtxMenu();
    regroup();
    updateEmptyState();
}

function markDeleted(el, author) {
    el.classList.add("deleted");
    const bubble = el.querySelector(".bubble");
    paintStone(bubble, bubble.querySelector(".bubble-pattern"), null);
    bubble.classList.remove("no-stone");
    el.querySelector(".bubble-text").textContent = deletedText(author);
    if (ctx.msgId === el.dataset.msgId) closeCtxMenu();
}

/* ---------- Непрочитані ---------- */
function setUnread(count) {
    unread = count;
    const badge = $("chat-unread");
    badge.textContent = count > 99 ? "99+" : String(count);
    badge.classList.toggle("hidden", count === 0);
}

/* ---------- Запуск / зупинка ---------- */
function clearChatDom() {
    container().querySelectorAll(".chat-msg").forEach((el) => el.remove());
    messages.clear();
    updateEmptyState();
}

function startChat() {
    if (started) return;
    started = true;
    readyAt = serverNow();
    clearChatDom();
    const q = query(dbRef("chat/messages"), limitToLast(CHAT_HISTORY_LIMIT));
    chatUnsubscribers = [
        onChildAdded(q, onMessageAdded),
        onChildChanged(q, onMessageChanged),
        onChildRemoved(q, onMessageRemoved)
    ];
}

function stopChat() {
    chatUnsubscribers.forEach((unsub) => unsub());
    chatUnsubscribers = [];
    styleSubscriptions.forEach((unsub) => unsub());
    styleSubscriptions.clear();
    authorStyles.clear();
    started = false;
    closeCtxMenu();
    clearChatDom();
    setUnread(0);
    $("chat-input").value = "";
    updateCharCounter();
}

/** Очистити чат локально після вайпу. */
export function clearChatLocally() {
    clearChatDom();
}

/* ---------- Надсилання ---------- */
async function sendMessage() {
    const input = $("chat-input");
    const text = input.value.trim();
    if (!text) {
        toast("error", t("toast_chat_empty"));
        return;
    }
    if (!state.username) return;

    const btn = $("chat-send");
    if (btn.disabled) return;
    btn.disabled = true;
    try {
        const message = { author: state.username, text: text.slice(0, CHAT_MAX_LENGTH), time: serverTimestamp() };
        const uid = getUid();
        if (uid) message.uid = uid;
        await set(push(dbRef("chat/messages")), message);
        input.value = "";
        updateCharCounter();
        scrollChatToBottom();
    } catch (err) {
        toast("error", errorText(err));
    } finally {
        btn.disabled = false;
        input.focus();
    }
}

function updateCharCounter() {
    const len = $("chat-input").value.length;
    const counter = $("chat-char-count");
    counter.textContent = `${len} / ${CHAT_MAX_LENGTH}`;
    counter.classList.toggle("hidden", len < CHAT_MAX_LENGTH * 0.7);
    counter.classList.toggle("warn", len >= CHAT_MAX_LENGTH * 0.9);
    $("chat-send").classList.toggle("ready", len > 0);
}

/* ---------- Контекстне меню ---------- */
function openCtxMenu(x, y, msgId) {
    const msg = messages.get(msgId);
    if (!msg || msg.deleted) return;
    const isOwn = msg.author === state.username;
    ctx = { msgId, openedAt: Date.now() };
    $("ctx-delete-btn").classList.toggle("hidden", !isOwn);

    const menu = $("msg-context-menu");
    menu.classList.add("active");
    const { width, height } = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(10, Math.min(x, window.innerWidth - width - 10))}px`;
    menu.style.top = `${Math.max(10, Math.min(y, window.innerHeight - height - 10))}px`;
}

export function closeCtxMenu() {
    $("msg-context-menu").classList.remove("active");
    ctx = { msgId: null, openedAt: 0 };
}

export function isCtxMenuOpen() {
    return $("msg-context-menu").classList.contains("active");
}

async function copyMessage(msgId) {
    const text = messages.get(msgId)?.text;
    if (!text) return;
    try {
        await navigator.clipboard.writeText(text);
        toast("info", t("toast_copied"));
    } catch {
        toast("error", t("toast_copy_failed"));
    }
}

async function deleteMessage(msgId) {
    const msg = messages.get(msgId);
    if (!msg || msg.author !== state.username) return;
    try {
        await update(dbRef(`chat/messages/${msgId}`), { deleted: true, text: "" });
    } catch (err) {
        toast("error", errorText(err));
    }
}

function bindBubbleGestures() {
    const list = container();
    let pressTimer = null;
    const cancelPress = () => { clearTimeout(pressTimer); pressTimer = null; };

    list.addEventListener("contextmenu", (e) => {
        const bubble = e.target.closest(".bubble");
        if (!bubble) return;
        e.preventDefault();
        openCtxMenu(e.clientX, e.clientY, bubble.closest(".chat-msg").dataset.msgId);
    });
    list.addEventListener("touchstart", (e) => {
        const bubble = e.target.closest(".bubble");
        if (!bubble) return;
        const touch = e.touches[0];
        const msgId = bubble.closest(".chat-msg").dataset.msgId;
        cancelPress();
        pressTimer = setTimeout(() => {
            pressTimer = null;
            openCtxMenu(touch.clientX, touch.clientY, msgId);
        }, LONG_PRESS_MS);
    }, { passive: true });
    list.addEventListener("touchend", cancelPress);
    list.addEventListener("touchmove", cancelPress, { passive: true });
    list.addEventListener("touchcancel", cancelPress);

    list.addEventListener("click", (e) => {
        const target = e.target.closest("[data-action='profile']");
        if (!target) return;
        const author = target.closest(".chat-msg")?.dataset.author;
        if (author) openProfile(author);
    });
}

export function initChat() {
    $("chat-send").addEventListener("click", sendMessage);
    $("chat-input").addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            sendMessage();
        }
    });
    $("chat-input").addEventListener("input", updateCharCounter);
    $("chat-input").maxLength = CHAT_MAX_LENGTH;
    bindBubbleGestures();

    $("ctx-copy-btn").addEventListener("click", () => {
        const id = ctx.msgId;
        closeCtxMenu();
        copyMessage(id);
    });
    $("ctx-delete-btn").addEventListener("click", () => {
        const id = ctx.msgId;
        closeCtxMenu();
        deleteMessage(id);
    });
    document.addEventListener("click", (e) => {
        // Ігноруємо клік, який міг прийти одразу після довгого натискання.
        if (!isCtxMenuOpen() || Date.now() - ctx.openedAt < 350) return;
        if (!$("msg-context-menu").contains(e.target)) closeCtxMenu();
    });
    document.addEventListener("scroll", () => { if (isCtxMenuOpen()) closeCtxMenu(); }, true);

    on("login", startChat);
    on("logout", stopChat);
    on("inventory", () => repaintAuthor(state.username));
    on("tab", (tab) => {
        if (tab !== "chat") return;
        setUnread(0);
        requestAnimationFrame(scrollChatToBottom);
    });
    on("lang", () => {
        container().querySelectorAll(".chat-msg.deleted").forEach((el) => {
            el.querySelector(".bubble-text").textContent = deletedText(el.dataset.author);
        });
    });
    updateCharCounter();
}
