/* ==========================================================================
   ОБМІНИ МІЖ ГРАВЦЯМИ
   Камінь, який пропонують, одразу переходить у "депозит" trades/<id каменю>,
   тому його не можна одночасно віддати двом гравцям. Сценарії:
     • подарунок: отримувач забирає камінь, пропозиція зникає;
     • обмін: отримувач віддає бажаний камінь у trades/<id>/back,
       відправник забирає його (автоматично, коли буде в мережі);
     • відмова або скасування: відправник повертає свій камінь.
   Усі переходи перевіряються в database.rules.json.
   ========================================================================== */
import { t } from "./i18n.js";
import { normalizeStone, serializeStone, getStoneName, isTransferable } from "./stones.js";
import { state, on, emit, getStones } from "./state.js";
import {
    dbRef, update, readValue, query, orderByChild, equalTo, onValue, serverTimestamp
} from "./firebase.js";
import { getUid } from "./auth.js";
import {
    $, toast, errorText, openModal, closeModal, onModalClose, confirmDialog, paintAvatar, formatDate
} from "./ui.js";
import { showStone } from "./stone-modal.js";
import { fillPickGrid, createStoneChip, byRarityThenDate } from "./stone-pick.js";

let incoming = {};
let outgoing = {};
let unsubs = [];
const busy = new Set();

/** Стан модалки нової пропозиції. */
let offer = null; // { to, theirStones, give, want }

const inv = (user, id) => `users/${user}/inventory/${id}`;

function parseTrade(id, raw) {
    if (!raw || typeof raw !== "object") return null;
    const stone = normalizeStone(raw.stone, id);
    if (!stone) return null;
    return {
        id,
        from: String(raw.from || ""),
        to: String(raw.to || ""),
        status: raw.status,
        want: typeof raw.want === "string" ? raw.want : null,
        createdAt: Number(raw.createdAt) || 0,
        stone,
        back: raw.back ? normalizeStone(raw.back) : null
    };
}

/** Кількість дій, що чекають на гравця (для бейджа). */
export const pendingCount = () =>
    Object.values(incoming).filter((tr) => tr.status === "pending").length;

/* ---------- Дії ---------- */
async function run(id, fn) {
    if (busy.has(id)) return false;
    busy.add(id);
    renderTrades();
    try {
        await fn();
        return true;
    } catch (err) {
        console.error("trade:", err);
        toast("error", errorText(err));
        return false;
    } finally {
        busy.delete(id);
        renderTrades();
    }
}

function addLocal(record) {
    const stone = normalizeStone(record);
    if (stone) state.inventory[stone.id] = stone;
}

function removeLocal(id) {
    delete state.inventory[id];
    if (state.activeStoneId === id) state.activeStoneId = null;
}

async function sendOffer() {
    if (!offer?.give) return;
    const give = state.inventory[offer.give];
    if (!give) return;
    const me = state.username;
    const to = offer.to;
    const id = give.id;
    const record = {
        from: me,
        fromUid: getUid(),
        to,
        status: "pending",
        createdAt: serverTimestamp(),
        stone: serializeStone(give)
    };
    if (offer.want) record.want = offer.want;
    const changes = { [`trades/${id}`]: record, [inv(me, id)]: null };
    if (state.activeStoneId === id) changes[`users/${me}/activeStone`] = null;

    const ok = await run(id, () => update(dbRef(), changes));
    if (!ok) return;
    removeLocal(id);
    emit("inventory");
    closeModal("trade-modal");
    toast("success", t("toast_trade_sent", { name: to }));
}

async function accept(tr) {
    const me = state.username;
    const mine = tr.want ? state.inventory[tr.want] : null;
    if (tr.want && !mine) return toast("error", t("toast_trade_missing"));

    const received = serializeStone(tr.stone, { origin: "trade", fromTrade: tr.id, obtainedAt: Date.now() });
    const changes = { [inv(me, tr.id)]: received };
    if (mine) {
        changes[inv(me, mine.id)] = null;
        changes[`trades/${tr.id}/status`] = "accepted";
        changes[`trades/${tr.id}/back`] = serializeStone(mine);
        if (state.activeStoneId === mine.id) changes[`users/${me}/activeStone`] = null;
    } else {
        changes[`trades/${tr.id}`] = null;
    }
    const ok = await run(tr.id, () => update(dbRef(), changes));
    if (!ok) return;
    if (mine) removeLocal(mine.id);
    addLocal(received);
    emit("inventory");
    toast("success", t("toast_trade_accepted"));
    showStone(state.inventory[tr.id], "reveal");
}

async function decline(tr) {
    const ok = await run(tr.id, () => update(dbRef(`trades/${tr.id}`), { status: "declined" }));
    if (ok) toast("info", t("toast_trade_declined"));
}

/** Відправник: забрати отриманий камінь або повернути свій. */
async function settle(tr, { silent = false } = {}) {
    const me = state.username;
    let record;
    if (tr.status === "accepted" && tr.back) {
        record = serializeStone(tr.back, { origin: "trade", fromTrade: tr.id, obtainedAt: Date.now() });
    } else {
        record = serializeStone(tr.stone, { fromTrade: tr.id });
    }
    const ok = await run(tr.id, () => update(dbRef(), {
        [inv(me, record.id)]: record,
        [`trades/${tr.id}`]: null
    }));
    if (!ok) return;
    addLocal(record);
    emit("inventory");
    if (tr.status === "accepted") {
        toast("success", t("toast_trade_done", { name: tr.to }));
    } else if (!silent || tr.status === "declined") {
        toast("info", t(tr.status === "declined" ? "toast_trade_returned_declined" : "toast_trade_cancelled"));
    }
}

async function cancel(tr) {
    const ok = await confirmDialog({
        title: t("trade_cancel_title"),
        message: t("trade_cancel_msg"),
        confirmText: t("btn_trade_cancel")
    });
    if (ok) settle(tr);
}

/* ---------- Відмалювання ---------- */
function stoneButton(stone) {
    const chip = createStoneChip(stone);
    chip.classList.add("clickable");
    chip.addEventListener("click", () => showStone(stone, "other"));
    return chip;
}

function button(text, cls, handler, disabled) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `btn ${cls}`;
    b.textContent = text;
    b.disabled = disabled;
    b.addEventListener("click", handler);
    return b;
}

function tradeRow(tr, dir) {
    const row = document.createElement("div");
    row.className = "trade-row glass";
    const other = dir === "in" ? tr.from : tr.to;
    const isBusy = busy.has(tr.id);

    const head = document.createElement("div");
    head.className = "trade-head";
    const avatar = document.createElement("div");
    avatar.className = "trade-avatar";
    paintAvatar(avatar, other);
    const who = document.createElement("div");
    who.className = "trade-who";
    const name = document.createElement("strong");
    name.textContent = other;
    const sub = document.createElement("span");
    sub.className = "trade-sub";
    sub.textContent = tr.want ? t("trade_kind_swap") : t("trade_kind_gift");
    who.append(name, sub);
    const date = document.createElement("span");
    date.className = "trade-date";
    date.textContent = formatDate(tr.createdAt);
    head.append(avatar, who, date);

    // Що віддає відправник  ⇄  що хоче натомість.
    const body = document.createElement("div");
    body.className = "trade-body";
    const giveCol = document.createElement("div");
    giveCol.className = "trade-col";
    const giveLabel = document.createElement("span");
    giveLabel.textContent = dir === "in" ? t("trade_you_get") : t("trade_you_give");
    giveCol.append(giveLabel, stoneButton(tr.stone));

    const arrow = document.createElement("span");
    arrow.className = "trade-arrow";
    arrow.textContent = tr.want ? "⇄" : "🎁";

    const wantCol = document.createElement("div");
    wantCol.className = "trade-col";
    const wantLabel = document.createElement("span");
    wantLabel.textContent = dir === "in" ? t("trade_you_give") : t("trade_you_get");
    wantCol.appendChild(wantLabel);
    const wantStone = tr.back || (dir === "in" && tr.want ? state.inventory[tr.want] : null);
    if (wantStone) {
        wantCol.appendChild(stoneButton(wantStone));
    } else {
        const ph = document.createElement("div");
        ph.className = "stone-chip placeholder";
        ph.textContent = tr.want ? "?" : "—";
        wantCol.appendChild(ph);
    }
    body.append(giveCol, arrow, wantCol);

    const actions = document.createElement("div");
    actions.className = "trade-actions";
    if (dir === "in") {
        const missing = tr.want && !state.inventory[tr.want];
        if (missing) {
            const note = document.createElement("span");
            note.className = "trade-note";
            note.textContent = t("trade_missing_note");
            actions.appendChild(note);
        }
        actions.append(
            button(t("btn_trade_decline"), "btn-secondary", () => decline(tr), isBusy),
            button(t("btn_trade_accept"), "btn-primary", () => accept(tr), isBusy || missing)
        );
    } else if (tr.status === "pending") {
        const note = document.createElement("span");
        note.className = "trade-note";
        note.textContent = t("trade_waiting");
        actions.append(note, button(t("btn_trade_cancel"), "btn-danger-outline", () => cancel(tr), isBusy));
    } else {
        const label = tr.status === "accepted" ? t("btn_trade_claim") : t("btn_trade_return");
        actions.append(button(label, "btn-primary", () => settle(tr), isBusy));
    }

    row.append(head, body, actions);
    return row;
}

function renderList(container, trades, dir, emptyKey) {
    container.replaceChildren();
    const list = Object.values(trades).sort((a, b) => b.createdAt - a.createdAt);
    if (list.length === 0) {
        const empty = document.createElement("div");
        empty.className = "market-empty";
        empty.textContent = t(emptyKey);
        container.appendChild(empty);
        return;
    }
    for (const tr of list) container.appendChild(tradeRow(tr, dir));
}

export function renderTrades() {
    if (!state.username) return;
    const pendingIn = Object.fromEntries(Object.entries(incoming).filter(([, tr]) => tr.status === "pending"));
    renderList($("trades-incoming"), pendingIn, "in", "trades_in_empty");
    renderList($("trades-outgoing"), outgoing, "out", "trades_out_empty");
    emit("trades");
}

/* ---------- Підписка ---------- */
function listen() {
    stop();
    const me = state.username;
    const sub = (field, target, after) => onValue(
        query(dbRef("trades"), orderByChild(field), equalTo(me)),
        (snap) => {
            const next = {};
            snap.forEach((child) => {
                const tr = parseTrade(child.key, child.val());
                if (tr) next[tr.id] = tr;
            });
            if (target === "in") incoming = next;
            else outgoing = next;
            after?.();
            renderTrades();
        },
        (err) => console.error(`trades(${field}):`, err)
    );
    unsubs = [
        sub("to", "in"),
        sub("from", "out", () => {
            // Обмін прийняли або відхилили — забираємо камінь автоматично.
            for (const tr of Object.values(outgoing)) {
                if (tr.status !== "pending" && !busy.has(tr.id)) settle(tr, { silent: true });
            }
        })
    ];
}

function stop() {
    unsubs.forEach((u) => u());
    unsubs = [];
    incoming = {};
    outgoing = {};
}

/* ---------- Модалка нової пропозиції ---------- */
function renderOffer() {
    if (!offer) return;
    $("trade-modal-title").textContent = t("trade_modal_title", { name: offer.to });
    const mine = getStones().filter(isTransferable).sort(byRarityThenDate);
    $("trade-give-empty").classList.toggle("hidden", mine.length > 0);
    fillPickGrid($("trade-give-grid"), mine, (s) => ({ selected: s.id === offer.give, active: s.id === state.activeStoneId }));
    $("trade-want-empty").classList.toggle("hidden", offer.theirStones.length > 0);
    fillPickGrid($("trade-want-grid"), offer.theirStones, (s) => ({ selected: s.id === offer.want }));

    const give = state.inventory[offer.give];
    const want = offer.theirStones.find((s) => s.id === offer.want);
    let summary = t("trade_pick_give");
    if (give && want) summary = t("trade_summary_swap", { give: getStoneName(give), want: getStoneName(want), name: offer.to });
    else if (give) summary = t("trade_summary_gift", { give: getStoneName(give), name: offer.to });
    $("trade-summary").textContent = summary;
    $("trade-send").disabled = !give || busy.has(give.id);
    $("trade-send").textContent = want ? t("btn_trade_send") : t("btn_trade_gift");
}

/** Відкрити модалку пропозиції обміну гравцю username. */
export async function openTradeModal(username) {
    if (!username || username === state.username) return;
    try {
        const raw = await readValue(`users/${username}/inventory`);
        const theirStones = Object.entries(raw || {})
            .map(([id, s]) => normalizeStone(s, id))
            .filter((s) => s && isTransferable(s))
            .sort(byRarityThenDate);
        offer = { to: username, theirStones, give: null, want: null };
        renderOffer();
        openModal("trade-modal");
    } catch (err) {
        console.error("openTradeModal:", err);
        toast("error", t("toast_offline"));
    }
}

export function initTrades() {
    $("trade-give-grid").addEventListener("click", (e) => {
        const card = e.target.closest(".pick-card");
        if (!card || !offer) return;
        offer.give = offer.give === card.dataset.stoneId ? null : card.dataset.stoneId;
        renderOffer();
    });
    $("trade-want-grid").addEventListener("click", (e) => {
        const card = e.target.closest(".pick-card");
        if (!card || !offer) return;
        offer.want = offer.want === card.dataset.stoneId ? null : card.dataset.stoneId;
        renderOffer();
    });
    $("trade-send").addEventListener("click", sendOffer);
    onModalClose("trade-modal", () => { offer = null; });

    on("login", listen);
    on("logout", stop);
    on("inventory", renderTrades);
    on("lang", () => {
        renderTrades();
        renderOffer();
    });
}
