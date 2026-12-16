/* ==========================================================================
   МАЛЮВАННЯ КАМЕНІВ (база + патерн + світіння)
   ========================================================================== */
import { getBaseColors, getPatternColors } from "./stones.js";

const BASE_CLASSES = ["base-shimmer", "base-wave", "base-pulse"];
const PATTERN_MOD_CLASSES = ["pat-shimmer", "pat-pulse", "pat-wave"];
const DRIFT_SPEED_PX_PER_SEC = 14;

/**
 * Опис патернів. `multi` = true, коли патерн малюється двома кольорами.
 * `tiles` — розміри плиток у px; з них рахується безшовна анімація "хвиля".
 */
const PATTERNS = {
    dots: {
        tiles: [[14, 14]],
        image: (c1, c2, multi) => multi
            ? `radial-gradient(circle at 30% 30%, ${c1} 1.5px, transparent 2px), radial-gradient(circle at 70% 70%, ${c2} 1.5px, transparent 2px)`
            : `radial-gradient(circle, ${c1} 1.5px, transparent 2px)`
    },
    grid: {
        tiles: [[16, 16]],
        image: (c1, c2) => `linear-gradient(${c1} 1px, transparent 1px), linear-gradient(90deg, ${c2} 1px, transparent 1px)`
    },
    stripes: {
        tiles: [[20, 20]],
        image: (c1, c2) => `linear-gradient(45deg, ${c1} 0 25%, transparent 25% 50%, ${c2} 50% 75%, transparent 75%)`
    },
    waves: {
        tiles: [[40, 40]],
        image: (c1, c2, multi) => multi
            ? `repeating-radial-gradient(circle at 0 0, transparent 0 8px, ${c1} 8px 10px, ${c2} 10px 12px, transparent 12px 22px)`
            : `repeating-radial-gradient(circle at 0 0, transparent 0 10px, ${c1} 10px 12px, transparent 12px 22px)`
    },
    hex: {
        tiles: [[24, 24]],
        image: (c1, c2) => `radial-gradient(circle at 50% 50%, ${c1} 2px, transparent 3px), radial-gradient(circle at 50% 50%, ${c2} 8px, transparent 9px)`
    },
    leopard: {
        tiles: [[30, 30]],
        image: (c1, c2) => `radial-gradient(circle at 20% 30%, ${c1} 4px, transparent 5px), radial-gradient(circle at 70% 60%, ${c2} 5px, transparent 6px), radial-gradient(circle at 45% 85%, ${c1} 3px, transparent 4px)`
    },
    stars: {
        tiles: [[25, 25], [18, 18]],
        image: (c1, c2) => `radial-gradient(circle, ${c1} 1px, transparent 2px), radial-gradient(circle, ${c2} 1.5px, transparent 2px)`
    },
    cracks: {
        tiles: [[40, 40], [50, 50]],
        image: (c1, c2) => `linear-gradient(115deg, transparent 45%, ${c1} 46%, ${c2} 47%, transparent 48%), linear-gradient(65deg, transparent 40%, ${c1} 41%, ${c2} 42%, transparent 43%)`
    },
    diamonds: {
        tiles: [[24, 24]],
        image: (c1, c2) => `conic-gradient(from 45deg, ${c1} 25%, transparent 25% 50%, ${c2} 50% 75%, transparent 75%)`
    },
    shards: {
        tiles: [[28, 28]],
        image: (c1, c2) => `linear-gradient(135deg, ${c1} 0 25%, transparent 25% 50%, ${c2} 50% 75%, transparent 75%), linear-gradient(45deg, ${c2} 0 25%, transparent 25% 50%, ${c1} 50% 75%, transparent 75%)`
    },
    spiral: {
        tiles: [[30, 30]],
        image: (c1, c2) => `repeating-radial-gradient(circle at 50% 50%, ${c1} 0 3px, ${c2} 3px 6px)`
    },
    // Унікальний: сердечка, бантики й іскорки (мордочка киці малюється в CSS).
    kitty: {
        tiles: [[56, 56]],
        image: () => `url("img/kitty-tile.svg")`
    }
};

/** Класи поверхні, що вмикають особливий вигляд унікальних каменів. */
const UNIQUE_CLASSES = ["stone-unique", "stone-kitty"];

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a * b) / gcd(a, b);

/** Шлях анімації, після якого всі шари патерну збігаються (безшовний цикл). */
function driftTravel(tiles) {
    return tiles.flat().reduce(lcm);
}

function clearSurface(el) {
    el.style.background = "";
    el.style.backgroundSize = "";
    el.style.boxShadow = "";
    el.style.removeProperty("--glow");
    el.classList.remove(...BASE_CLASSES, ...UNIQUE_CLASSES, "has-glow");
}

function clearPattern(el) {
    el.className = "bubble-pattern";
    el.style.backgroundImage = "";
    el.style.backgroundSize = "";
    el.style.removeProperty("--pat-travel");
    el.style.removeProperty("--pat-duration");
}

function paintBase(el, stone) {
    const [c1, c2 = c1] = getBaseColors(stone);
    switch (stone.baseMod) {
        case "gradient":
            el.style.background = `linear-gradient(135deg, ${c1}, ${c2})`;
            break;
        case "shimmer":
            el.style.background = `linear-gradient(110deg, ${c1} 0%, ${c2} 25%, ${c1} 50%, ${c2} 75%, ${c1} 100%)`;
            el.style.backgroundSize = "300% 300%";
            el.classList.add("base-shimmer");
            break;
        case "pulse":
            el.style.background = `linear-gradient(135deg, ${c1}, ${c2})`;
            el.classList.add("base-pulse");
            break;
        case "wave":
            el.style.background = `linear-gradient(120deg, ${c1} 0%, ${c2} 50%, ${c1} 100%)`;
            el.style.backgroundSize = "200% 200%";
            el.classList.add("base-wave");
            break;
        default:
            el.style.background = c1;
    }
}

function paintGlow(el, stone) {
    if (stone.hasGlow && stone.glowColor) {
        el.style.setProperty("--glow", stone.glowColor);
        el.classList.add("has-glow");
    }
}

function paintPattern(el, stone) {
    el.classList.add(`pattern-${stone.pattern}`);
    if (stone.pattern === "standard") return;

    const colors = getPatternColors(stone);
    const [c1, c2 = c1, c3 = c2] = colors;

    if (stone.pattern === "nacre") {
        // Перламутр має власну анімацію переливу; додаємо тільки пульс або блиск.
        el.style.backgroundImage = `linear-gradient(110deg, ${c1} 0%, ${c2} 25%, ${c3} 50%, ${c2} 75%, ${c1} 100%)`;
        el.style.backgroundSize = "400% 400%";
        if (stone.patternMod === "pulse") el.classList.add("pat-pulse");
        if (stone.patternMod === "shimmer") el.classList.add("pat-shimmer");
        return;
    }

    const def = PATTERNS[stone.pattern];
    if (!def) return;
    el.style.backgroundImage = def.image(c1, c2, colors.length > 1);
    el.style.backgroundSize = def.tiles.map(([w, h]) => `${w}px ${h}px`).join(", ");

    switch (stone.patternMod) {
        case "shimmer":
            el.classList.add("pat-shimmer");
            break;
        case "pulse":
            el.classList.add("pat-pulse");
            break;
        case "wave": {
            const travel = driftTravel(def.tiles);
            el.style.setProperty("--pat-travel", `${travel}px`);
            el.style.setProperty("--pat-duration", `${(travel / DRIFT_SPEED_PX_PER_SEC).toFixed(2)}s`);
            el.classList.add("pat-wave");
            break;
        }
    }
}

/**
 * Розфарбувати поверхню (бульбашку, прев'ю) і її шар патерну.
 * Якщо stone = null — повертає нейтральний вигляд (клас no-stone).
 */
export function paintStone(surfaceEl, patternEl, stone) {
    if (!surfaceEl) return;
    clearSurface(surfaceEl);
    if (patternEl) clearPattern(patternEl);
    surfaceEl.classList.toggle("no-stone", !stone);
    if (!stone) return;
    paintBase(surfaceEl, stone);
    paintGlow(surfaceEl, stone);
    if (stone.uniqueKey) surfaceEl.classList.add("stone-unique", `stone-${stone.uniqueKey}`);
    if (patternEl) paintPattern(patternEl, stone);
}

/** Створити новий елемент-прев'ю каменю із шаром патерну всередині. */
export function createStoneSurface(stone, className = "stone-surface") {
    const surface = document.createElement("div");
    surface.className = className;
    const pattern = document.createElement("div");
    pattern.className = "bubble-pattern";
    surface.appendChild(pattern);
    paintStone(surface, pattern, stone);
    return surface;
}
