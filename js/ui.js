/* ==========================================================================
   СПІЛЬНІ UI-УТИЛІТИ: тости, модалки, підтвердження, тултіпи, форматування
   ========================================================================== */
import { t, getLang } from "./i18n.js";
import { colorName, getRarityLabel, RARITIES } from "./stones.js";

export const $ = (id) => document.getElementById(id);

/* ---------- Форматування ---------- */
const pad = (n) => String(n).padStart(2, "0");

export function formatDate(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/** Час повідомлення: "14:05" сьогодні, "12.03 14:05" для старіших. */
export function formatMessageTime(ts) {
    if (!ts || typeof ts !== "number") return "";
    const d = new Date(ts);
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return time;
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)} ${time}`;
}

export function formatDuration(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function formatPercent(value) {
    const locale = getLang() === "uk" ? "uk-UA" : "en-US";
    return `${value.toLocaleString(locale, { maximumFractionDigits: 2 })}%`;
}

export function errorText(err) {
    const raw = `${err?.code || ""} ${err?.message || err}`;
    if (/permission[_ ]denied/i.test(raw)) return t("toast_permission");
    return t("toast_error") + (err?.message || String(err));
}

/* ---------- Тости ---------- */
const MAX_TOASTS = 3;

export function toast(type, message) {
    const container = $("toast-container");
    while (container.children.length >= MAX_TOASTS) container.firstElementChild.remove();
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.setAttribute("role", type === "error" ? "alert" : "status");
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
        el.classList.add("hide");
        setTimeout(() => el.remove(), 300);
    }, 2800);
}

/* ---------- Модалки (стек: Escape закриває верхню) ---------- */
const modalStack = [];
const closeHandlers = new Map();
let lastFocused = null;

/** Обробник, який викликається при закритті модалки (будь-яким способом). */
export function onModalClose(id, handler) {
    closeHandlers.set(id, handler);
}

export function isModalOpen(id) {
    return modalStack.includes(id);
}

export function openModal(id) {
    const el = $(id);
    if (!el) return;
    if (modalStack.length === 0) lastFocused = document.activeElement;
    const idx = modalStack.indexOf(id);
    if (idx !== -1) modalStack.splice(idx, 1);
    modalStack.push(id);
    el.classList.add("active");
    el.setAttribute("aria-hidden", "false");
    // Новіша модалка завжди поверх попередніх.
    el.style.zIndex = String(1500 + modalStack.length);
    document.body.classList.add("modal-open");
    requestAnimationFrame(() => el.querySelector(".modal")?.focus({ preventScroll: true }));
}

export function closeModal(id) {
    const el = $(id);
    const idx = modalStack.indexOf(id);
    if (!el || idx === -1) return;
    modalStack.splice(idx, 1);
    el.classList.remove("active");
    el.setAttribute("aria-hidden", "true");
    el.style.zIndex = "";
    if (modalStack.length === 0) {
        document.body.classList.remove("modal-open");
        lastFocused?.focus?.({ preventScroll: true });
    }
    closeHandlers.get(id)?.();
}

export function closeTopModal() {
    const top = modalStack[modalStack.length - 1];
    if (top) closeModal(top);
    return Boolean(top);
}

export function closeAllModals() {
    [...modalStack].reverse().forEach(closeModal);
}

/* ---------- Діалог підтвердження ---------- */
let confirmResolver = null;

/**
 * Показати діалог підтвердження. Повертає Promise<boolean>.
 * danger = true фарбує кнопку підтвердження в червоний.
 */
export function confirmDialog({ title, message, confirmText, danger = true }) {
    if (confirmResolver) confirmResolver(false);
    $("confirm-title").textContent = title;
    $("confirm-message").textContent = message;
    const okBtn = $("confirm-ok-btn");
    okBtn.textContent = confirmText || t("btn_confirm");
    okBtn.className = danger ? "btn btn-danger" : "btn btn-primary";
    openModal("confirm-modal");
    return new Promise((resolve) => { confirmResolver = resolve; });
}

function settleConfirm(result) {
    const resolve = confirmResolver;
    confirmResolver = null;
    resolve?.(result);
}

export function initConfirmDialog() {
    $("confirm-ok-btn").addEventListener("click", () => {
        settleConfirm(true);
        closeModal("confirm-modal");
    });
    onModalClose("confirm-modal", () => settleConfirm(false));
}

/* ---------- Кружечки кольорів і тултіп назви кольору ---------- */
let tooltipTimer = null;

export function renderColorDots(container, colors) {
    if (!container) return;
    container.replaceChildren();
    (colors || []).forEach((color) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "color-dot-btn";
        btn.style.background = color;
        const label = `${colorName(color)} (${color.toUpperCase()})`;
        btn.title = label;
        btn.setAttribute("aria-label", label);
        btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            showColorTooltip(color);
        });
        container.appendChild(btn);
    });
}

export function showColorTooltip(color) {
    $("color-tooltip-swatch").style.background = color;
    $("color-tooltip-name").textContent = colorName(color);
    $("color-tooltip-hex").textContent = color.toUpperCase();
    const overlay = $("color-tooltip-overlay");
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
    clearTimeout(tooltipTimer);
    tooltipTimer = setTimeout(closeColorTooltip, 2400);
}

export function closeColorTooltip() {
    clearTimeout(tooltipTimer);
    const overlay = $("color-tooltip-overlay");
    overlay.classList.remove("active");
    overlay.setAttribute("aria-hidden", "true");
}

export function isColorTooltipOpen() {
    return $("color-tooltip-overlay").classList.contains("active");
}

/* ---------- Бейдж рідкості ---------- */
export function createRarityBadge(rarity, text) {
    const badge = document.createElement("span");
    const key = RARITIES[rarity] ? rarity : "common";
    badge.className = `rarity-badge rarity-${key}`;
    badge.textContent = text ?? getRarityLabel(key);
    return badge;
}

export function setRarityBadge(el, rarity) {
    const key = RARITIES[rarity] ? rarity : "common";
    el.className = `rarity-badge rarity-${key}`;
    el.textContent = getRarityLabel(key);
}

/* ---------- Біжучий рядок для довгих назв ---------- */
export function setupMarquee(container, textEl) {
    if (!container || !textEl) return;
    textEl.classList.remove("scrolling");
    textEl.style.removeProperty("--scroll-dist");
    requestAnimationFrame(() => {
        const overflow = textEl.scrollWidth - container.clientWidth;
        if (container.clientWidth > 0 && overflow > 2) {
            textEl.style.setProperty("--scroll-dist", `${-overflow}px`);
            textEl.classList.add("scrolling");
        }
    });
}

export function refreshMarquees(root = document) {
    root.querySelectorAll(".marquee-text").forEach((el) => {
        setupMarquee(el.closest(".marquee-container"), el);
    });
}

/* ---------- Аватар (перша літера + стабільний колір з імені) ---------- */
export function avatarHue(name) {
    let hash = 0;
    for (const ch of String(name)) hash = (hash * 31 + ch.codePointAt(0)) % 360;
    return hash;
}

export function paintAvatar(el, name) {
    el.textContent = (name || "?").charAt(0).toUpperCase();
    const hue = avatarHue(name || "?");
    el.style.background = `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 60) % 360} 75% 45%))`;
}
