/**
 * Accessory loot stats — CommonJS + browser (no window at top level for Node require).
 * Item IDs 901–930: 6 types × 5 qualities. LV is instance-only (acc_level).
 */

const QUALITY_KEYS = ['common', 'rare', 'fine', 'epic', 'legendary'];
const QUALITY_NAMES = ['普通', '優秀', '精良', '史詩', '傳說'];
const QUALITY_MULT = [1.0, 1.3, 1.7, 2.2, 3.0];
const QUALITY_SELL_MULT = [1.0, 1.5, 2.0, 3.0, 5.0];

const ACC_TYPES = [
    { key: 'necklace', name: '項鏈', primary: 'mag', secondary: 'critDmg', basePrice: 50, idStart: 901 },
    { key: 'pendant', name: '吊墜', primary: 'str', secondary: 'hit', basePrice: 50, idStart: 906 },
    { key: 'anklet', name: '腳鏈', primary: 'agi', secondary: 'evade', basePrice: 45, idStart: 911 },
    { key: 'ring', name: '戒指', primary: 'agi', secondary: 'crit', basePrice: 40, idStart: 916 },
    { key: 'bracelet', name: '手鏈', primary: 'vit', secondary: 'hpRegen', basePrice: 40, idStart: 921 },
    { key: 'bangle', name: '手鐲', primary: 'tgh', secondary: 'ctr', basePrice: 40, idStart: 926 },
];

/** LV1–10 base curves (ordinary quality) */
const CURVE_A = [2, 4, 6, 9, 12, 16, 21, 27, 34, 42]; // necklace/pendant primary & % secondary
const CURVE_B = [1, 2, 3, 5, 7, 9, 12, 16, 20, 25]; // ring/bangle
const CURVE_C = [1, 2, 4, 6, 8, 11, 15, 19, 24, 30]; // anklet
const CURVE_REGEN = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

const TYPE_CURVES = {
    necklace: { primary: CURVE_A, secondary: CURVE_A },
    pendant: { primary: CURVE_A, secondary: CURVE_A },
    anklet: { primary: CURVE_C, secondary: CURVE_C },
    ring: { primary: CURVE_B, secondary: CURVE_B },
    bracelet: { primary: CURVE_A, secondary: CURVE_REGEN },
    bangle: { primary: CURVE_B, secondary: CURVE_B },
};

const FLOOR_LV_RANGES = [
    { minFloor: 1, maxFloor: 10, lvMin: 1, lvMax: 2, maxQuality: 1 },
    { minFloor: 11, maxFloor: 20, lvMin: 1, lvMax: 3, maxQuality: 2 },
    { minFloor: 21, maxFloor: 30, lvMin: 2, lvMax: 4, maxQuality: 3 },
    { minFloor: 31, maxFloor: 40, lvMin: 3, lvMax: 5, maxQuality: 3 },
    { minFloor: 41, maxFloor: 50, lvMin: 4, lvMax: 6, maxQuality: 4 },
];

const ACC_ID_MIN = 901;
const ACC_ID_MAX = 930;

function getTypeMeta(typeKey) {
    return ACC_TYPES.find((t) => t.key === typeKey) || null;
}

function getTypeMetaById(itemId) {
    const id = Number(itemId);
    if (!Number.isFinite(id) || id < ACC_ID_MIN || id > ACC_ID_MAX) return null;
    const idx = Math.floor((id - ACC_ID_MIN) / 5);
    return ACC_TYPES[idx] || null;
}

function getQualityIndexById(itemId) {
    const id = Number(itemId);
    if (!Number.isFinite(id) || id < ACC_ID_MIN || id > ACC_ID_MAX) return 0;
    return (id - ACC_ID_MIN) % 5;
}

function itemIdFor(typeKey, qualityIndex) {
    const meta = getTypeMeta(typeKey);
    if (!meta) return null;
    const q = Math.max(0, Math.min(4, qualityIndex | 0));
    return meta.idStart + q;
}

function isAccessoryLootId(itemId) {
    const id = Number(itemId);
    return id >= ACC_ID_MIN && id <= ACC_ID_MAX;
}

function resolveFloorBand(floor) {
    const f = Math.max(1, Number(floor) || 1);
    for (const band of FLOOR_LV_RANGES) {
        if (f >= band.minFloor && f <= band.maxFloor) return band;
    }
    return FLOOR_LV_RANGES[FLOOR_LV_RANGES.length - 1];
}

function rollAccessoryLevel(floor, rng = Math.random) {
    const band = resolveFloorBand(floor);
    const span = band.lvMax - band.lvMin;
    return band.lvMin + Math.floor((typeof rng === 'function' ? rng() : Math.random()) * (span + 1));
}

function clampAccessoryItemId(itemId, floor) {
    const meta = getTypeMetaById(itemId);
    if (!meta) return itemId;
    const q = getQualityIndexById(itemId);
    const band = resolveFloorBand(floor);
    const clamped = Math.min(q, band.maxQuality);
    return itemIdFor(meta.key, clamped);
}

function baseAtLevel(curve, level) {
    const lv = Math.max(1, Math.min(10, level | 0));
    return curve[lv - 1] || 0;
}

function scaleStat(base, qualityIndex) {
    const mult = QUALITY_MULT[Math.max(0, Math.min(4, qualityIndex | 0))] || 1;
    return Math.floor(base * mult);
}

/**
 * @returns {{ vit, str, tgh, agi, mag, hit, crit, ctr, evade, critDmg, hpRegen, primary, secondary, primaryValue, secondaryValue }}
 */
function computeAccessoryStats(typeKey, qualityIndex, level) {
    const meta = getTypeMeta(typeKey);
    const curves = TYPE_CURVES[typeKey];
    const empty = {
        vit: 0, str: 0, tgh: 0, agi: 0, mag: 0,
        hit: 0, crit: 0, ctr: 0, evade: 0, critDmg: 0, hpRegen: 0,
        primary: null, secondary: null, primaryValue: 0, secondaryValue: 0,
    };
    if (!meta || !curves) return empty;
    const q = Math.max(0, Math.min(4, qualityIndex | 0));
    const lv = Math.max(1, Math.min(10, level | 0));
    const pVal = scaleStat(baseAtLevel(curves.primary, lv), q);
    const sVal = scaleStat(baseAtLevel(curves.secondary, lv), q);
    const out = { ...empty, primary: meta.primary, secondary: meta.secondary, primaryValue: pVal, secondaryValue: sVal };
    if (meta.primary === 'vit') out.vit = pVal;
    else if (meta.primary === 'str') out.str = pVal;
    else if (meta.primary === 'tgh') out.tgh = pVal;
    else if (meta.primary === 'agi') out.agi = pVal;
    else if (meta.primary === 'mag') out.mag = pVal;

    if (meta.secondary === 'hit') out.hit = sVal;
    else if (meta.secondary === 'crit') out.crit = sVal;
    else if (meta.secondary === 'ctr') out.ctr = sVal;
    else if (meta.secondary === 'evade') out.evade = sVal;
    else if (meta.secondary === 'critDmg') out.critDmg = sVal;
    else if (meta.secondary === 'hpRegen') out.hpRegen = sVal;
    return out;
}

function computeAccessoryStatsForItem(itemId, level) {
    const meta = getTypeMetaById(itemId);
    if (!meta) return computeAccessoryStats(null, 0, 1);
    return computeAccessoryStats(meta.key, getQualityIndexById(itemId), level);
}

function sellPriceBaseForLevel(typeKey, level) {
    const meta = getTypeMeta(typeKey);
    if (!meta) return 0;
    const lv = Math.max(1, Math.min(10, level | 0));
    const step = meta.basePrice === 50 ? 20 : meta.basePrice === 45 ? 18 : 16;
    return meta.basePrice + (lv - 1) * step;
}

function computeAccessorySellPrice(itemId, level) {
    const meta = getTypeMetaById(itemId);
    if (!meta) return 0;
    const q = getQualityIndexById(itemId);
    // 同步：售價全部 / 2，四捨五入 (Math.round)
    return Math.round(sellPriceBaseForLevel(meta.key, level) * (QUALITY_SELL_MULT[q] || 1) / 2);
}

function accessoryDisplayName(itemId, level) {
    const meta = getTypeMetaById(itemId);
    if (!meta) return '飾物';
    const q = getQualityIndexById(itemId);
    const lv = Math.max(1, Math.min(10, level | 0));
    return `${QUALITY_NAMES[q]}${meta.name} LV${lv}`;
}

function accessoryIconPath(typeKey, qualityIndex) {
    const q = QUALITY_KEYS[Math.max(0, Math.min(4, qualityIndex | 0))] || 'common';
    return `item/webp/accessory/${typeKey}_${q}.webp`;
}

function accessoryIconPathForId(itemId) {
    const meta = getTypeMetaById(itemId);
    if (!meta) return null;
    return accessoryIconPath(meta.key, getQualityIndexById(itemId));
}

/** Stats object → Player_Inventory accessory columns */
function accessoryStatsToDbColumns(stats, qualityIndex, level) {
    return {
        acc_quality: Math.max(0, Math.min(4, qualityIndex | 0)),
        acc_level: Math.max(1, Math.min(10, level | 0)),
        bon_vit: Number(stats.vit) || 0,
        bon_str: Number(stats.str) || 0,
        bon_tgh: Number(stats.tgh) || 0,
        bon_agi: Number(stats.agi) || 0,
        bon_mag: Number(stats.mag) || 0,
        hit_rate: Number(stats.hit) || 0,
        crit_rate: Number(stats.crit) || 0,
        ctr_rate: Number(stats.ctr) || 0,
        evade_rate: Number(stats.evade) || 0,
        crit_dmg: Number(stats.critDmg) || 0,
        hp_regen: Number(stats.hpRegen) || 0,
    };
}

function accessoryStatsFromDbRow(row) {
    if (!row) {
        return {
            vit: 0, str: 0, tgh: 0, agi: 0, mag: 0,
            hit: 0, crit: 0, ctr: 0, evade: 0, critDmg: 0, hpRegen: 0,
            accLevel: 1, accQuality: 0,
        };
    }
    return {
        vit: Number(row.bon_vit) || 0,
        str: Number(row.bon_str) || 0,
        tgh: Number(row.bon_tgh) || 0,
        agi: Number(row.bon_agi) || 0,
        mag: Number(row.bon_mag) || 0,
        hit: Number(row.hit_rate) || 0,
        crit: Number(row.crit_rate) || 0,
        ctr: Number(row.ctr_rate) || 0,
        evade: Number(row.evade_rate) || 0,
        critDmg: Number(row.crit_dmg) || 0,
        hpRegen: Number(row.hp_regen) || 0,
        accLevel: Number(row.acc_level) || 1,
        accQuality: Number(row.acc_quality) || 0,
    };
}

/** Convert BP bonuses from accessories into combat flat stats (same formula as calculateCombatStats extras). */
function bpBonusesToCombatFlat(bp) {
    const v = Number(bp.vit) || 0;
    const s = Number(bp.str) || 0;
    const t = Number(bp.tgh) || 0;
    const a = Number(bp.agi) || 0;
    const m = Number(bp.mag) || 0;
    const f = Math.floor;
    return {
        hp: f(v * 10 + s * 2 + t * 2 + a * 2 + m),
        mp: f(v * 2 + s * 2 + t * 2 + a * 2 + m * 20),
        atk: f(v + s * 3 + t * 0.5 + a * 0.5 + m * 1.5),
        def: f(v + s * 0.5 + t * 3 + a * 0.5 + m * 0.75),
        agi: f(v + s * 0.5 + t * 0.5 + a * 3 + m * 0.75),
    };
}

function sumAccessoryBonusesFromRows(rows) {
    const bp = { vit: 0, str: 0, tgh: 0, agi: 0, mag: 0 };
    let hit = 0, crit = 0, ctr = 0, evade = 0, critDmg = 0, hpRegen = 0;
    let atk = 0, def = 0, agiFlat = 0, hp = 0, mp = 0;
    for (const row of rows || []) {
        const itemId = Number(row.item_id ?? row.id);
        // Tutorial ring / legacy acc: atk/def/hp/mp/agi on classic columns
        if (!isAccessoryLootId(itemId)) {
            atk += Number(row.atk) || Number(row.stats?.atk) || 0;
            def += Number(row.def) || Number(row.stats?.def) || 0;
            agiFlat += Number(row.ext_agi) || Number(row.stats?.agi) || 0;
            hp += Number(row.ext_tgh) || Number(row.stats?.hp) || 0;
            mp += Number(row.ext_mag) || Number(row.stats?.mp) || 0;
            continue;
        }
        const s = row.stats && (
            row.stats.vit != null || row.stats.str != null || row.stats.tgh != null
            || row.stats.mag != null || row.stats.hit != null || row.stats.crit != null
            || row.stats.ctr != null || row.stats.evade != null || row.stats.critDmg != null
            || row.stats.hpRegen != null || row.stats.bon_vit != null
            || (row.stats.agi != null && (row.stats.hit != null || row.stats.crit != null || row.stats.evade != null || row.stats.critDmg != null || row.stats.hpRegen != null || isAccessoryLootId(itemId)))
        )
            ? {
                vit: Number(row.stats.vit ?? row.stats.bon_vit) || 0,
                str: Number(row.stats.str ?? row.stats.bon_str) || 0,
                tgh: Number(row.stats.tgh ?? row.stats.bon_tgh) || 0,
                agi: Number(row.stats.agi ?? row.stats.bon_agi) || 0,
                mag: Number(row.stats.mag ?? row.stats.bon_mag) || 0,
                hit: Number(row.stats.hit ?? row.stats.hit_rate) || 0,
                crit: Number(row.stats.crit ?? row.stats.crit_rate) || 0,
                ctr: Number(row.stats.ctr ?? row.stats.ctr_rate) || 0,
                evade: Number(row.stats.evade ?? row.stats.evade_rate) || 0,
                critDmg: Number(row.stats.critDmg ?? row.stats.crit_dmg) || 0,
                hpRegen: Number(row.stats.hpRegen ?? row.stats.hp_regen) || 0,
            }
            : accessoryStatsFromDbRow(row);
        bp.vit += s.vit; bp.str += s.str; bp.tgh += s.tgh; bp.agi += s.agi; bp.mag += s.mag;
        hit += s.hit; crit += s.crit; ctr += s.ctr; evade += s.evade;
        critDmg += s.critDmg; hpRegen += s.hpRegen;
    }
    const flat = bpBonusesToCombatFlat(bp);
    return {
        vit: bp.vit, str: bp.str, tgh: bp.tgh, agiBp: bp.agi, mag: bp.mag,
        atk: atk + flat.atk,
        def: def + flat.def,
        agi: agiFlat + flat.agi,
        hp: hp + flat.hp,
        mp: mp + flat.mp,
        hit, crit, ctr, evade, critDmg, hpRegen,
    };
}

function buildAccessoryItemDefs() {
    const defs = {};
    for (const type of ACC_TYPES) {
        for (let q = 0; q < 5; q++) {
            const id = type.idStart + q;
            const statsPreview = computeAccessoryStats(type.key, q, 1);
            defs[String(id)] = {
                name: `${QUALITY_NAMES[q]}${type.name}`,
                description: `${QUALITY_NAMES[q]}${type.name}。主屬 ${type.primary}、副屬 ${type.secondary}；實際數值依掉落 LV 決定。LV1 預覽：${type.primary}+${statsPreview.primaryValue}／${type.secondary}+${statsPreview.secondaryValue}${type.secondary === 'hpRegen' ? '' : (['hit', 'crit', 'ctr', 'evade', 'critDmg'].includes(type.secondary) ? '%' : '')}。`,
                type: 'acc',
                subType: type.key,
                accType: type.key,
                quality: q,
                qualityKey: QUALITY_KEYS[q],
                stackable: false,
                maxStack: 1,
                durability: 80,
                tradable: true,
                buyable: false,
                price: type.basePrice,
                iconID: 74,
                iconPath: accessoryIconPath(type.key, q),
                primaryStat: type.primary,
                secondaryStat: type.secondary,
            };
        }
    }
    return defs;
}

/** Drop rates for MonsterDB: qualityRate / 6 per type */
function buildNormalAccessoryDrops() {
    // 原設計 ÷2，並加入少量史詩：普通5% / 優秀2% / 精良0.5% / 史詩0.25%
    // 同步：小怪掉落飾物機率 / 6（再 ÷2，太高所以減半）
    const rates = [
        { q: 0, rate: 0.05 / 6 / 6 },
        { q: 1, rate: 0.02 / 6 / 6 },
        { q: 2, rate: 0.005 / 6 / 6 },
        { q: 3, rate: 0.0025 / 6 / 6 },
    ];
    const out = [];
    for (const type of ACC_TYPES) {
        for (const { q, rate } of rates) {
            out.push({ itemId: type.idStart + q, rate: Math.round(rate * 1e6) / 1e6, qty: 1 });
        }
    }
    return out;
}

function buildBossAccessoryDrops() {
    const rates = [
        { q: 0, rate: 0.20 / 6 },
        { q: 1, rate: 0.15 / 6 },
        { q: 2, rate: 0.08 / 6 },
        { q: 3, rate: 0.05 / 6 },
        { q: 4, rate: 0.02 / 6 },
    ];
    const out = [];
    for (const type of ACC_TYPES) {
        for (const { q, rate } of rates) {
            out.push({ itemId: type.idStart + q, rate: Math.round(rate * 1e6) / 1e6, qty: 1 });
        }
    }
    return out;
}

const api = {
    QUALITY_KEYS,
    QUALITY_NAMES,
    QUALITY_MULT,
    QUALITY_SELL_MULT,
    ACC_TYPES,
    ACC_ID_MIN,
    ACC_ID_MAX,
    FLOOR_LV_RANGES,
    getTypeMeta,
    getTypeMetaById,
    getQualityIndexById,
    itemIdFor,
    isAccessoryLootId,
    resolveFloorBand,
    rollAccessoryLevel,
    clampAccessoryItemId,
    computeAccessoryStats,
    computeAccessoryStatsForItem,
    computeAccessorySellPrice,
    accessoryDisplayName,
    accessoryIconPath,
    accessoryIconPathForId,
    accessoryStatsToDbColumns,
    accessoryStatsFromDbRow,
    bpBonusesToCombatFlat,
    sumAccessoryBonusesFromRows,
    buildAccessoryItemDefs,
    buildNormalAccessoryDrops,
    buildBossAccessoryDrops,
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
}

if (typeof window !== 'undefined') {
    window.AccessoryStats = api;
}
