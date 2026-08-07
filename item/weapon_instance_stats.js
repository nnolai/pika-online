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

/** 頭部／飾品：ext_tgh=HP上限、ext_mag=MP上限（同武器 hit/ctr 共用欄，讀取時要分開） */
function lookupItemDef(itemId) {
    if (itemId == null || itemId === '') return null;
    try {
        if (typeof window !== 'undefined' && typeof window.getItemInfo === 'function') {
            return window.getItemInfo(String(itemId));
        }
    } catch (_) { /* ignore */ }
    return null;
}

function usesHpMpExtColumns(def) {
    if (!def) return false;
    if (def.subType === 'head' || def.subType === 'mage_head') return true;
    if (def.type === 'acc') return true;
    const range = def.statsRange || {};
    const fixed = def.stats || {};
    return !!(range.hp || range.mp || fixed.hp || fixed.mp);
}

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

function statsFromDbRow(row, itemDef) {
    if (!row) return {};
    const def = itemDef || lookupItemDef(row.item_id ?? row.itemId ?? row.id);
    const stats = {};

    const atk = Number(row.atk) || 0;
    if (atk > 0) stats.atk = atk;
    const defVal = Number(row.def) || 0;
    if (defVal > 0) stats.def = defVal;

    if (usesHpMpExtColumns(def)) {
        const hp = Number(row.ext_tgh) || 0;
        const mp = Number(row.ext_mag) || 0;
        const agi = Number(row.ext_agi) || 0;
        const evade = Number(row.ext_vit) || 0;
        if (hp > 0) stats.hp = hp;
        if (mp > 0) stats.mp = mp;
        if (agi > 0) stats.agi = agi;
        if (evade > 0) stats.evade = evade;
        return stats;
    }

    for (const { stat, col } of DB_STAT_KEYS) {
        if (stat === 'atk') continue;
        const val = Number(row[col]) || 0;
        if (val > 0) stats[stat] = val;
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

/** 顯示用：若舊客戶端錯把 HP/MP 讀成 ctr/hit，依 statsRange 糾正 */
function coerceStatsForDisplay(stats, dbData) {
    const s = Object.assign({}, stats || {});
    const range = (dbData && dbData.statsRange) || {};
    const fixed = (dbData && dbData.stats) || {};
    const wantsHp = !!(range.hp || fixed.hp);
    const wantsMp = !!(range.mp || fixed.mp);
    if (wantsHp && !s.hp && s.ctr) {
        s.hp = s.ctr;
        delete s.ctr;
    }
    if (wantsMp && !s.mp && s.hit) {
        s.mp = s.hit;
        delete s.hit;
    }
    return s;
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
        const s = coerceStatsForDisplay(headRowOrStats.stats, lookupItemDef(
            headRowOrStats.item_id ?? headRowOrStats.itemId ?? headRowOrStats.id
        ));
        return {
            def: Number(s.def) || 0,
            hp: Number(s.hp) || 0,
            mp: Number(s.mp) || 0,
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
    if (range.hp) parts.push('HP上限 +' + range.hp[0] + '–' + range.hp[1]);
    if (range.mp) parts.push('MP上限 +' + range.mp[0] + '–' + range.mp[1]);
    return parts.join(' · ');
}

function formatRolledStats(stats, dbData) {
    const parts = [];
    const s = coerceStatsForDisplay(stats, dbData);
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

    if (s.hp) parts.push('HP上限 +' + s.hp);
    else if (!hasRolledDef && range.hp) parts.push('HP上限 +' + range.hp[0] + '–' + range.hp[1]);

    if (s.mp) parts.push('MP上限 +' + s.mp);
    else if (!hasRolledDef && range.mp) parts.push('MP上限 +' + range.mp[0] + '–' + range.mp[1]);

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

function sumAccessoryBonuses(accRowsOrStatsList) {
    if (typeof require !== 'undefined') {
        try {
            const Acc = require('./accessory_stats.js');
            const rows = Array.isArray(accRowsOrStatsList) ? accRowsOrStatsList : [];
            return Acc.sumAccessoryBonusesFromRows(rows);
        } catch (_) { /* browser */ }
    }
    if (typeof window !== 'undefined' && window.AccessoryStats) {
        const rows = Array.isArray(accRowsOrStatsList) ? accRowsOrStatsList : [];
        return window.AccessoryStats.sumAccessoryBonusesFromRows(rows);
    }
    return {
        atk: 0, def: 0, agi: 0, hp: 0, mp: 0,
        hit: 0, crit: 0, ctr: 0, evade: 0, critDmg: 0, hpRegen: 0,
    };
}

function applyAccessoryBonusesToUnit(unit, bonus) {
    if (!unit || !bonus) return unit;
    unit.atk = (Number(unit.atk) || 0) + (Number(bonus.atk) || 0);
    unit.def = (Number(unit.def) || 0) + (Number(bonus.def) || 0);
    unit.agi = (Number(unit.agi) || 0) + (Number(bonus.agi) || 0);
    unit.hitBonus = (Number(unit.hitBonus) || 0) + (Number(bonus.hit) || 0);
    unit.critBonus = (Number(unit.critBonus) || 0) + (Number(bonus.crit) || 0);
    unit.ctrBonus = (Number(unit.ctrBonus) || 0) + (Number(bonus.ctr) || 0);
    unit.evadeBonus = (Number(unit.evadeBonus) || 0) + (Number(bonus.evade) || 0);
    unit.critDmgBonus = (Number(unit.critDmgBonus) || 0) + (Number(bonus.critDmg) || 0);
    unit.hpRegen = (Number(unit.hpRegen) || 0) + (Number(bonus.hpRegen) || 0);
    const hpBonus = Number(bonus.hp) || 0;
    const mpBonus = Number(bonus.mp) || 0;
    if (hpBonus) {
        unit.maxHp = (Number(unit.maxHp) || Number(unit.hp) || Number(unit.curHp) || 0) + hpBonus;
        if (unit.hp != null) unit.hp = (Number(unit.hp) || 0) + hpBonus;
        if (unit.curHp != null) unit.curHp = (Number(unit.curHp) || 0) + hpBonus;
    }
    if (mpBonus) {
        unit.maxMp = (Number(unit.maxMp) || Number(unit.mp) || Number(unit.curMp) || 0) + mpBonus;
        if (unit.mp != null) unit.mp = (Number(unit.mp) || 0) + mpBonus;
        if (unit.curMp != null) unit.curMp = (Number(unit.curMp) || 0) + mpBonus;
    }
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
    coerceStatsForDisplay,
    usesHpMpExtColumns,
    sumWeaponBonuses,
    sumArmorBonuses,
    sumFeetBonuses,
    sumHeadBonuses,
    sumAccessoryBonuses,
    applyWeaponBonusesToUnit,
    applyArmorBonusesToUnit,
    applyFeetBonusesToUnit,
    applyHeadBonusesToUnit,
    applyAccessoryBonusesToUnit,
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
