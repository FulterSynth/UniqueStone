/* ==========================================================================
   КАМЕНІ: дані, генерація, кольори, нормалізація
   ========================================================================== */
import { getLang, t } from "./i18n.js";

export const RARITIES = {
    common:    { order: 1, weight: 60,  color: "#94a3b8" },
    rare:      { order: 2, weight: 25,  color: "#38bdf8" },
    epic:      { order: 3, weight: 11,  color: "#a78bfa" },
    legendary: { order: 4, weight: 3.5, color: "#fbbf24" },
    mythic:    { order: 5, weight: 0.5, color: "#f43f5e" },
    // Унікальні камені не випадають у шахті: їх видає адмін як іменний подарунок.
    unique:    { order: 6, weight: 0,   color: "#ff5fa2" }
};

/** Рідкості від найрідкіснішої до найзвичайнішої. */
export const RARITY_KEYS_DESC = Object.keys(RARITIES).sort((a, b) => RARITIES[b].order - RARITIES[a].order);

const BASE_PATTERNS = ["standard", "dots", "grid"];
const RARE_PATTERNS = [...BASE_PATTERNS, "stripes", "waves", "hex"];
const EPIC_PATTERNS = [...RARE_PATTERNS, "leopard", "stars", "cracks"];
const LEGENDARY_PATTERNS = [...EPIC_PATTERNS, "diamonds", "shards", "spiral", "nacre"];

export const PATTERNS_BY_RARITY = {
    common: BASE_PATTERNS,
    rare: RARE_PATTERNS,
    epic: EPIC_PATTERNS,
    legendary: LEGENDARY_PATTERNS,
    mythic: LEGENDARY_PATTERNS,
    unique: LEGENDARY_PATTERNS
};

/** Патерни, які бувають лише в унікальних каменів. */
const UNIQUE_PATTERNS = ["kitty"];

export const PATTERN_IDS = [...LEGENDARY_PATTERNS, ...UNIQUE_PATTERNS];

export const BASE_MODS_BY_RARITY = {
    common:    ["solid"],
    rare:      ["solid", "gradient"],
    epic:      ["solid", "gradient", "shimmer"],
    legendary: ["solid", "gradient", "shimmer", "pulse"],
    mythic:    ["solid", "gradient", "shimmer", "pulse", "wave"],
    unique:    ["solid", "gradient", "shimmer", "pulse", "wave"]
};

export const PATTERN_MODS_BY_RARITY = {
    common:    ["solid", "gradient"],
    rare:      ["solid", "gradient"],
    epic:      ["solid", "gradient", "shimmer"],
    legendary: ["solid", "gradient", "shimmer", "pulse"],
    mythic:    ["solid", "gradient", "shimmer", "pulse", "wave"],
    unique:    ["solid", "gradient", "shimmer", "pulse", "wave"]
};

export const MOD_IDS = ["solid", "gradient", "shimmer", "pulse", "wave"];

/** Модифікатори бази, які малюються двома кольорами. */
const TWO_COLOR_BASE_MODS = new Set(["gradient", "shimmer", "pulse", "wave"]);
/** Модифікатори патерну, які малюються двома кольорами. */
const TWO_COLOR_PATTERN_MODS = new Set(["gradient", "shimmer", "wave"]);

const HUE_NAMES = {
    uk: [
        [10, "Багряний"], [20, "Червоний"], [35, "Кораловий"], [45, "Помаранчевий"],
        [55, "Бурштиновий"], [65, "Золотий"], [80, "Жовтий"], [100, "Лимонний"],
        [130, "Салатовий"], [150, "Смарагдовий"], [170, "М'ятний"], [190, "Бірюзовий"],
        [210, "Блакитний"], [230, "Небесний"], [250, "Синій"], [270, "Індиго"],
        [290, "Фіолетовий"], [310, "Бузковий"], [330, "Пурпуровий"], [345, "Малиновий"],
        [360, "Рожевий"]
    ],
    en: [
        [10, "Crimson"], [20, "Red"], [35, "Coral"], [45, "Orange"],
        [55, "Amber"], [65, "Golden"], [80, "Yellow"], [100, "Lemon"],
        [130, "Lime"], [150, "Emerald"], [170, "Mint"], [190, "Turquoise"],
        [210, "Sky"], [230, "Azure"], [250, "Blue"], [270, "Indigo"],
        [290, "Violet"], [310, "Lilac"], [330, "Purple"], [345, "Magenta"],
        [360, "Pink"]
    ]
};

const LIGHT_MODS = {
    uk: { light: "світлий", dark: "темний", vivid: "насичений", pale: "блідий" },
    en: { light: "light", dark: "dark", vivid: "vivid", pale: "pale" }
};

const MOD_LABELS = {
    uk: { solid: "суцільний", gradient: "градієнт", shimmer: "перелив", pulse: "пульсація", wave: "хвиля" },
    en: { solid: "solid", gradient: "gradient", shimmer: "shimmer", pulse: "pulse", wave: "wave" }
};

const PATTERN_LABELS = {
    uk: {
        standard: "Стандарт", dots: "Точки", grid: "Сітка", stripes: "Смуги",
        waves: "Хвилі", hex: "Шестикутники", leopard: "Леопард", stars: "Зорі",
        cracks: "Тріщини", diamonds: "Ромби", shards: "Уламки", spiral: "Спіраль", nacre: "Перламутр",
        kitty: "Кітті"
    },
    en: {
        standard: "Standard", dots: "Dots", grid: "Grid", stripes: "Stripes",
        waves: "Waves", hex: "Hex", leopard: "Leopard", stars: "Stars",
        cracks: "Cracks", diamonds: "Diamonds", shards: "Shards", spiral: "Spiral", nacre: "Nacre",
        kitty: "Kitty"
    }
};

/* ---------- Унікальні камені ----------
   Кожен унікальний камінь існує в одному екземплярі й має власну назву,
   опис і вигляд. Адмін видає його гравцю з профілю гравця. */
export const UNIQUE_STONES = {
    kitty: {
        emoji: "🎀",
        name: { uk: "Серце Кітті", en: "Kitty's Heart" },
        description: {
            uk: "Рожевий камінь із милою білою кицею з бантиком. Кажуть, він муркоче, коли власниця пише в чат. Існує лише один такий у світі.",
            en: "A pink stone with a sweet white kitty wearing a bow. They say it purrs when its owner writes in chat. Only one exists in the whole world."
        },
        stone: {
            pattern: "kitty",
            baseMod: "shimmer",
            patternMod: "wave",
            primaryColor: "#ff8fc0",
            secondaryColor: "#ffd1e6",
            patternColors: ["#ff4f8f", "#ffffff", "#e01e63"],
            hasGlow: true,
            glowColor: "#ff5fa2"
        }
    }
};

const UNIQUE_KEY_RE = /^[a-z0-9_]{1,32}$/;
const GIFT_NAME_RE = /^[a-zA-Z0-9_-]{3,20}$/;

export const getUniqueDef = (stone) => (stone?.uniqueKey && UNIQUE_STONES[stone.uniqueKey]) || null;

/** Опис унікального каменю на поточній мові або "". */
export function getUniqueDescription(stone) {
    const def = getUniqueDef(stone);
    return def ? def.description[getLang()] || def.description.uk : "";
}

/** Створити унікальний камінь у форматі бази (для видачі адміном). */
export function createUniqueStone(key, giftFor) {
    const def = UNIQUE_STONES[key];
    if (!def || !UNIQUE_KEY_RE.test(key)) return null;
    const now = Date.now();
    const stone = normalizeStone({
        id: `u_${key}_${now.toString(36)}`,
        rarity: "unique",
        ...def.stone,
        uniqueKey: key,
        giftFor,
        obtainedAt: now,
        origin: "gift"
    });
    return serializeStone(stone);
}

/* ---------- Підписи ---------- */
export const getRarityLabel = (rarity) => t(`rarity_${RARITIES[rarity] ? rarity : "common"}`);
export const getPatternLabel = (pattern) => PATTERN_LABELS[getLang()]?.[pattern] || pattern;
export const getModLabel = (mod) => MOD_LABELS[getLang()]?.[mod] || MOD_LABELS[getLang()].solid;
export const getRarityOrder = (rarity) => RARITIES[rarity]?.order || 0;

/* ---------- Кольори ---------- */
const HEX_RE = /^#[0-9a-f]{6}$/i;
export const isHexColor = (value) => typeof value === "string" && HEX_RE.test(value);

export function hslToHex(h, s, l) {
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

export function hexToHsl(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h /= 6;
    }
    return { h: Math.round(h * 360) % 360, s: Math.round(s * 100), l: Math.round(l * 100) };
}

/** Людська назва кольору ("світлий Бірюзовий"). */
export function colorName(hex) {
    if (!isHexColor(hex)) return "—";
    const lang = getLang();
    const { h, s, l } = hexToHsl(hex);
    const list = HUE_NAMES[lang] || HUE_NAMES.uk;
    const baseName = (list.find(([max]) => h < max) || list[list.length - 1])[1];
    const mods = LIGHT_MODS[lang] || LIGHT_MODS.uk;
    let prefix = "";
    if (l >= 65) prefix = mods.light;
    else if (l <= 35) prefix = mods.dark;
    else if (s >= 75) prefix = mods.vivid;
    else if (s <= 30) prefix = mods.pale;
    return prefix ? `${prefix} ${baseName}` : baseName;
}

/* ---------- Генерація ---------- */
const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];
const randInt = (min, maxExclusive) => Math.floor(Math.random() * (maxExclusive - min) + min);

export function randomRarity() {
    const entries = Object.entries(RARITIES);
    const total = entries.reduce((sum, [, r]) => sum + r.weight, 0);
    let roll = Math.random() * total;
    for (const [key, r] of entries) {
        if (roll < r.weight) return key;
        roll -= r.weight;
    }
    return "common";
}

function randomHsl() {
    return { h: randInt(0, 360), s: randInt(40, 100), l: randInt(35, 75) };
}

/** Колір, зсунутий по колу відтінків на 40–120°. */
function shiftedColor({ h, s, l }, extraShift = 0) {
    return hslToHex((h + extraShift + randInt(40, 120)) % 360, s, l);
}

/** Наступна рідкість для злиття в Кузні (у міфічних її немає). */
export const NEXT_RARITY = { common: "rare", rare: "epic", epic: "legendary", legendary: "mythic" };

/** Очки рейтингу за камінь кожної рідкості. */
export const RARITY_POINTS = { common: 1, rare: 4, epic: 15, legendary: 60, mythic: 300, unique: 300 };

export const getStoneScore = (stones) => stones.reduce((sum, s) => sum + (RARITY_POINTS[s.rarity] || 0), 0);

/** forcedRarity — для Кузні: камінь гарантовано заданої рідкості. */
export function generateStone(forcedRarity = null) {
    const rarity = RARITIES[forcedRarity]?.weight ? forcedRarity : randomRarity();
    const pattern = pickRandom(PATTERNS_BY_RARITY[rarity]);
    const baseMod = pickRandom(BASE_MODS_BY_RARITY[rarity]);
    const patternMod = pattern === "standard" ? "solid" : pickRandom(PATTERN_MODS_BY_RARITY[rarity]);

    const base = randomHsl();
    const primaryColor = hslToHex(base.h, base.s, base.l);
    const secondaryColor = shiftedColor(base);

    const pat = randomHsl();
    const patternColors = [hslToHex(pat.h, pat.s, pat.l), shiftedColor(pat), shiftedColor(pat, 120)];

    const hasGlow = rarity === "mythic" || (rarity === "legendary" && Math.random() < 0.5);
    const glow = randomHsl();

    const stone = normalizeStone({
        id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        rarity, pattern, baseMod, patternMod,
        primaryColor, secondaryColor, patternColors,
        hasGlow,
        glowColor: hasGlow ? hslToHex(glow.h, glow.s, glow.l) : null,
        obtainedAt: Date.now(),
        origin: forcedRarity ? "merge" : "dig"
    });
    return serializeStone(stone);
}

/**
 * Камінь у тому вигляді, як він записується в базу.
 * extra — службові поля (mergedFrom, fromTrade), яких вимагають правила бази.
 */
export function serializeStone(stone, extra = {}) {
    const out = {
        id: stone.id,
        rarity: stone.rarity,
        pattern: stone.pattern,
        baseMod: stone.baseMod,
        patternMod: stone.patternMod,
        primaryColor: stone.primaryColor,
        secondaryColor: stone.secondaryColor,
        patternColors: [...stone.patternColors],
        hasGlow: stone.hasGlow,
        glowColor: stone.glowColor,
        obtainedAt: stone.obtainedAt || Date.now(),
        origin: stone.origin || "dig",
        ...extra
    };
    if (stone.uniqueKey) out.uniqueKey = stone.uniqueKey;
    if (stone.giftFor) out.giftFor = stone.giftFor;
    // Поля нижче зберігаються лише для сумісності зі старими версіями клієнта.
    out.baseColors = getBaseColors(stone);
    out.name = getStoneName(stone);
    return out;
}

/* ---------- Нормалізація та похідні дані ---------- */

/** Звідки камінь: викопаний, викуваний у Кузні чи отриманий обміном. */
const ORIGINS = ["dig", "merge", "trade", "gift"];

/**
 * Перетворює сирі дані з бази на безпечний об'єкт каменю.
 * Підтримує старі формати (patternColor / patternColor2, baseColors) і
 * відкидає все, що не є коректним HEX-кольором, щоб чужі дані не могли
 * підсунути довільний CSS.
 */
export function normalizeStone(raw, fallbackId = "") {
    if (!raw || typeof raw !== "object") return null;

    const rarity = RARITIES[raw.rarity] ? raw.rarity : "common";
    const uniqueKey = rarity === "unique" && UNIQUE_STONES[raw.uniqueKey] ? raw.uniqueKey : null;
    // Унікальні патерни дозволені лише унікальним каменям.
    const pattern = PATTERN_IDS.includes(raw.pattern) && (uniqueKey || !UNIQUE_PATTERNS.includes(raw.pattern))
        ? raw.pattern : "standard";
    const baseMod = MOD_IDS.includes(raw.baseMod) ? raw.baseMod : "solid";
    const patternMod = pattern !== "standard" && MOD_IDS.includes(raw.patternMod) ? raw.patternMod : "solid";

    const rawBase = Array.isArray(raw.baseColors) ? raw.baseColors : [];
    const primaryColor = [raw.primaryColor, rawBase[0]].find(isHexColor) || "#64748b";
    const secondaryColor = [raw.secondaryColor, rawBase[1]].find(isHexColor) || primaryColor;

    const rawPattern = Array.isArray(raw.patternColors)
        ? raw.patternColors
        : (raw.patternColors && typeof raw.patternColors === "object")
            ? Object.values(raw.patternColors)
            : [raw.patternColor, raw.patternColor2, raw.patternColor3];
    const patternColors = rawPattern.filter(isHexColor);
    if (patternColors.length === 0) patternColors.push("#ffffff");

    const glowColor = isHexColor(raw.glowColor) ? raw.glowColor : null;

    return {
        id: String(raw.id || fallbackId),
        rarity, pattern, baseMod, patternMod,
        primaryColor, secondaryColor, patternColors,
        hasGlow: Boolean(raw.hasGlow && glowColor),
        glowColor,
        obtainedAt: Number(raw.obtainedAt) || 0,
        origin: ORIGINS.includes(raw.origin) ? raw.origin : "dig",
        uniqueKey,
        giftFor: uniqueKey && GIFT_NAME_RE.test(raw.giftFor) ? raw.giftFor : null
    };
}

/** Кольори бази саме в тому вигляді, як вони малюються. */
export function getBaseColors(stone) {
    return TWO_COLOR_BASE_MODS.has(stone.baseMod)
        ? [stone.primaryColor, stone.secondaryColor]
        : [stone.primaryColor];
}

/** Кольори патерну саме в тому вигляді, як вони малюються. */
export function getPatternColors(stone) {
    if (stone.pattern === "standard") return [];
    const cols = stone.patternColors;
    const c1 = cols[0];
    const c2 = cols[1] || c1;
    const c3 = cols[2] || c2;
    if (stone.pattern === "nacre") return [c1, c2, c3];
    return TWO_COLOR_PATTERN_MODS.has(stone.patternMod) ? [c1, c2] : [c1];
}

/** Назва каменю на поточній мові (рахується з кольорів, а не з бази). */
export function getStoneName(stone) {
    const def = getUniqueDef(stone);
    if (def) return `${def.emoji} ${def.name[getLang()] || def.name.uk}`;
    const base = getBaseColors(stone).map(colorName).join(" → ");
    return `${base} · ${getPatternLabel(stone.pattern)}`;
}

/** Найрідкісніша рідкість серед каменів або null. */
export function getBestRarity(stones) {
    let best = null;
    for (const s of stones) {
        if (!best || getRarityOrder(s.rarity) > getRarityOrder(best)) best = s.rarity;
    }
    return best;
}

/** Кількість каменів кожної рідкості. */
export function countByRarity(stones) {
    const counts = Object.fromEntries(Object.keys(RARITIES).map((k) => [k, 0]));
    for (const s of stones) counts[s.rarity] = (counts[s.rarity] || 0) + 1;
    return counts;
}

/** Чи може камінь брати участь в обмінах і Кузні (іменні подарунки — ні). */
export const isTransferable = (stone) => stone.rarity !== "unique";

/** Шанс рідкості у відсотках (для таблиці шансів). */
export function getRarityChance(rarity) {
    const total = Object.values(RARITIES).reduce((sum, r) => sum + r.weight, 0);
    return (RARITIES[rarity].weight / total) * 100;
}
