// weapon_instance_stats.js — 武器實例屬性 roll / DB 映射 / 加成匯總（伺服器 + 客戶端共用）

const STAT_DB_MAP = {
    atk: 'atk',
    hit: 'ext_mag',
    crit: 'ext_str',
    ctr: 'ext_tgh',
    agi: 'ext_agi',
    evade: 'ext_vit',
};

const DB_STAT_KEYS = Object.entries(STAT_DB_MAP).map(([stat, col]) => ({ stat, col }));

/** 伺服器用：精簡武器 meta（購買 roll / durability） */
const WEAPON_ITEM_META = {
    2: { stackable: false, maxStack: 1, name: '新手劍', iconID: 84, price: 10, durability: 120, statsRange: { atk: [10, 22], attackerAgi: [1, 5] } },
    4: { stackable: false, maxStack: 1, name: '新手劍 LV1', iconID: 84, price: 100, durability: 50, statsRange: { atk: [10, 20], hit: [1, 5] } },
    5: { stackable: false, maxStack: 1, name: '新手斧 LV1', iconID: 61, price: 100, durability: 50, statsRange: { atk: [12, 25], crit: [1, 5] } },
    6: { stackable: false, maxStack: 1, name: '新手短槍 LV1', iconID: 63, price: 100, durability: 50, statsRange: { atk: [10, 20], ctr: [1, 5] } },
    7: { stackable: false, maxStack: 1, name: '新手弓 LV1', iconID: 149, price: 100, durability: 50, statsRange: { atk: [5, 10], agi: [1, 5] } },
};

function rollFromRange(range) {
    if (!Array.isArray(range) || range.length < 2) return 0;
    const min = Number(range[0]) || 0;
    const max = Number(range[1]) || min;
    if (max <= min) return min;
    return min + Math.floor(Math.random() * (max - min + 1));
}

function rollWeaponStats(statsRange) {
    if (!statsRange || typeof statsRange !== 'object') return {};
    const stats = {};
    for (const key of Object.keys(statsRange)) {
        const statKey = key === 'attackerAgi' ? 'agi' : key;
        const val = rollFromRange(statsRange[key]);
        if (val > 0) stats[statKey] = val;
    }
    return stats;
}

function rollCraftWeaponStats(statsRange, skillLv, weaponTier) {
    if (!statsRange || typeof statsRange !== 'object') return {};
    const diff = Math.max(0, (skillLv || 1) - (weaponTier || 1));
    const bias = Math.min(1, diff * 0.1);
    const stats = {};
    for (const key of Object.keys(statsRange)) {
        const statKey = key === 'attackerAgi' ? 'agi' : key;
        const range = statsRange[key];
        if (!Array.isArray(range) || range.length < 2) continue;
        const min = Number(range[0]) || 0;
        const max = Number(range[1]) || min;
        let val;
        if (max <= min) {
            val = min;
        } else {
            const roll = bias + (1 - bias) * Math.random();
            val = min + Math.round((max - min) * roll);
        }
        if (val > 0) stats[statKey] = val;
    }
    return stats;
}

function statsFromDbRow(row) {
    if (!row) return {};
    const stats = {};
    for (const { stat, col } of DB_STAT_KEYS) {
        const val = Number(row[col]) || 0;
        if (val > 0) stats[stat] = val;
    }
    if (stats.def === undefined && row.def) {
        const def = Number(row.def) || 0;
        if (def > 0) stats.def = def;
    }
    return stats;
}

function statsToDbColumns(stats) {
    const cols = { atk: 0, def: 0, ext_mag: 0, ext_str: 0, ext_tgh: 0, ext_agi: 0, ext_vit: 0 };
    if (!stats) return cols;
    for (const { stat, col } of DB_STAT_KEYS) {
        if (stats[stat] != null) cols[col] = Number(stats[stat]) || 0;
    }
    if (stats.def != null) cols.def = Number(stats.def) || 0;
    if (stats.hp != null) cols.ext_tgh = Number(stats.hp) || 0;
    if (stats.mp != null) cols.ext_mag = Number(stats.mp) || 0;
    return cols;
}

function sumWeaponBonuses(weaponRowOrStats) {
    const stats = weaponRowOrStats?.stats
        ? weaponRowOrStats.stats
        : statsFromDbRow(weaponRowOrStats);
    return {
        atk: Number(stats.atk) || 0,
        agi: Number(stats.agi) || 0,
        hit: Number(stats.hit) || 0,
        crit: Number(stats.crit) || 0,
        ctr: Number(stats.ctr) || 0,
    };
}

function sumArmorBonuses(armorRowOrStats) {
    const stats = armorRowOrStats?.stats
        ? armorRowOrStats.stats
        : statsFromDbRow(armorRowOrStats);
    return {
        def: Number(stats.def) || 0,
        evade: Number(stats.evade) || 0,
    };
}

function sumFeetBonuses(feetRowOrStats) {
    const stats = feetRowOrStats?.stats
        ? feetRowOrStats.stats
        : statsFromDbRow(feetRowOrStats);
    return {
        def: Number(stats.def) || 0,
        agi: Number(stats.agi) || 0,
    };
}

function sumHeadBonuses(headRowOrStats) {
    if (!headRowOrStats) return { def: 0, hp: 0, mp: 0 };
    if (headRowOrStats.stats) {
        return {
            def: Number(headRowOrStats.stats.def) || 0,
            hp: Number(headRowOrStats.stats.hp) || 0,
            mp: Number(headRowOrStats.stats.mp) || 0,
        };
    }
    return {
        def: Number(headRowOrStats.def) || 0,
        hp: Number(headRowOrStats.ext_tgh) || 0,
        mp: Number(headRowOrStats.ext_mag) || 0,
    };
}

function formatStatsRangePreview(dbData) {
    if (!dbData) return '';
    const range = dbData.statsRange || {};
    const parts = [];
    if (range.atk) parts.push('ATK ' + range.atk[0] + '–' + range.atk[1]);
    if (range.def) parts.push('DEF ' + range.def[0] + '–' + range.def[1]);
    if (range.hit) parts.push('命中 +' + range.hit[0] + '–' + range.hit[1] + '%');
    if (range.evade) parts.push('閃避 +' + range.evade[0] + '–' + range.evade[1] + '%');
    if (range.crit) parts.push('暴擊 +' + range.crit[0] + '–' + range.crit[1] + '%');
    if (range.ctr) parts.push('反擊 +' + range.ctr[0] + '–' + range.ctr[1] + '%');
    if (range.agi) parts.push('敏捷 +' + range.agi[0] + '–' + range.agi[1]);
    if (range.hp) parts.push('HP +' + range.hp[0] + '–' + range.hp[1]);
    if (range.mp) parts.push('MP +' + range.mp[0] + '–' + range.mp[1]);
    return parts.join(' · ');
}

function formatRolledStats(stats, dbData) {
    const parts = [];
    const s = stats || {};
    const range = (dbData && dbData.statsRange) || {};
    const hasRolledAtk = (Number(s.atk) || 0) > 0;
    const hasRolledDef = (Number(s.def) || 0) > 0;

    if (s.atk) parts.push('ATK ' + s.atk);
    else if (range.atk) parts.push('ATK ' + range.atk[0] + '–' + range.atk[1]);

    if (s.def) parts.push('DEF ' + s.def);
    else if (range.def) parts.push('DEF ' + range.def[0] + '–' + range.def[1]);

    if (s.hit) parts.push('命中 +' + s.hit + '%');
    else if (!hasRolledAtk && range.hit) parts.push('命中 +' + range.hit[0] + '–' + range.hit[1] + '%');

    if (s.evade) parts.push('閃避 +' + s.evade + '%');
    else if (!hasRolledDef && range.evade) parts.push('閃避 +' + range.evade[0] + '–' + range.evade[1] + '%');

    if (s.crit) parts.push('暴擊 +' + s.crit + '%');
    else if (!hasRolledAtk && range.crit) parts.push('暴擊 +' + range.crit[0] + '–' + range.crit[1] + '%');

    if (s.ctr) parts.push('反擊 +' + s.ctr + '%');
    else if (!hasRolledAtk && range.ctr) parts.push('反擊 +' + range.ctr[0] + '–' + range.ctr[1] + '%');

    if (s.agi) parts.push('敏捷 +' + s.agi);
    else if (!hasRolledAtk && range.agi) parts.push('敏捷 +' + range.agi[0] + '–' + range.agi[1]);

    if (s.hp) parts.push('HP +' + s.hp);
    else if (!hasRolledDef && range.hp) parts.push('HP +' + range.hp[0] + '–' + range.hp[1]);

    if (s.mp) parts.push('MP +' + s.mp);
    else if (!hasRolledDef && range.mp) parts.push('MP +' + range.mp[0] + '–' + range.mp[1]);

    return parts.join(' · ');
}

function truncateText(text, maxLen) {
    const s = String(text || '');
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen - 1) + '…';
}

function applyWeaponBonusesToUnit(unit, bonus) {
    if (!unit || !bonus) return unit;
    unit.atk = (Number(unit.atk) || 0) + (Number(bonus.atk) || 0);
    unit.agi = (Number(unit.agi) || 0) + (Number(bonus.agi) || 0);
    unit.hitBonus = (Number(unit.hitBonus) || 0) + (Number(bonus.hit) || 0);
    unit.critBonus = (Number(unit.critBonus) || 0) + (Number(bonus.crit) || 0);
    unit.ctrBonus = (Number(unit.ctrBonus) || 0) + (Number(bonus.ctr) || 0);
    return unit;
}

function applyArmorBonusesToUnit(unit, bonus) {
    if (!unit || !bonus) return unit;
    unit.def = (Number(unit.def) || 0) + (Number(bonus.def) || 0);
    unit.evadeBonus = (Number(unit.evadeBonus) || 0) + (Number(bonus.evade) || 0);
    return unit;
}

function applyFeetBonusesToUnit(unit, bonus) {
    if (!unit || !bonus) return unit;
    unit.def = (Number(unit.def) || 0) + (Number(bonus.def) || 0);
    unit.agi = (Number(unit.agi) || 0) + (Number(bonus.agi) || 0);
    return unit;
}

function applyHeadBonusesToUnit(unit, bonus) {
    if (!unit || !bonus) return unit;
    const hpBonus = Number(bonus.hp) || 0;
    const mpBonus = Number(bonus.mp) || 0;
    unit.def = (Number(unit.def) || 0) + (Number(bonus.def) || 0);
    unit.maxHp = (Number(unit.maxHp) || Number(unit.hp) || 0) + hpBonus;
    if (unit.hp != null) unit.hp = (Number(unit.hp) || 0) + hpBonus;
    unit.maxMp = (Number(unit.maxMp) || Number(unit.mp) || 0) + mpBonus;
    if (unit.mp != null) unit.mp = (Number(unit.mp) || 0) + mpBonus;
    if (unit.curMp != null) unit.curMp = (Number(unit.curMp) || 0) + mpBonus;
    return unit;
}

const api = {
    STAT_DB_MAP,
    WEAPON_ITEM_META,
    rollFromRange,
    rollWeaponStats,
    rollCraftWeaponStats,
    statsFromDbRow,
    statsToDbColumns,
    sumWeaponBonuses,
    sumArmorBonuses,
    sumFeetBonuses,
    sumHeadBonuses,
    applyWeaponBonusesToUnit,
    applyArmorBonusesToUnit,
    applyFeetBonusesToUnit,
    applyHeadBonusesToUnit,
    formatStatsRangePreview,
    formatRolledStats,
    truncateText,
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
}

if (typeof window !== 'undefined') {
    window.WeaponInstanceStats = api;
}
