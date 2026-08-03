// battle/BattleEngine.js — 戰鬥公式、站位規則、傷害計算（client + server 共用）

import {
    pickRandomVariantKey,
    isPetFamilyKey,
    hasVariantSuffix,
    resolveBaseMonsterKey,
    resolveMonsterDropsKey,
    parseVariantFromKey,
    resolveEncounterMonsterKey,
    pickEncounterMonsterWithVariant as pickEncounterMonsterWithVariantFromConfig,
} from './monster_variant_config.js';

export {
    pickRandomVariantKey,
    isPetFamilyKey,
    hasVariantSuffix,
    resolveBaseMonsterKey,
    resolveMonsterDropsKey,
    parseVariantFromKey,
    resolveEncounterMonsterKey,
};

export const KILL_EXP_PER_MONSTER = 5;
/** @deprecated 舊全局倍率；擊殺 EXP 已改為分段公式，見 calcKillExpForMonsterLevel */
export const KILL_EXP_LEVEL_MULT = 1.2;
export const KILL_EXP_MULT_EARLY = 1.5;
export const KILL_EXP_MULT_MID = 1.2;
export const KILL_EXP_MULT_HIGH = 1.1;
export const KILL_EXP_MULT_LATE = 1.05;
export const KILL_EXP_ANCHOR_EARLY = 10;
export const KILL_EXP_ANCHOR_MID = 20;
export const KILL_EXP_ANCHOR_HIGH = 29;
export const FLEE_SUCCESS_RATE = 0.80;
export const PARTY_HERO_SLOTS = [3, 4, 2, 5, 1];
export const BEAST_KING_UNLOCK_ORDER = [4, 2, 5, 1];
export const BEAST_KING_DEFAULT_FORMATION = { '3': null, '4': null, '2': null, '5': null, '1': null };
export const BEAST_KING_SLOT_TO_BATTLE_SLOT = { 3: 8, 4: 7, 2: 9, 5: 6, 1: 10 };
export const SLOT_RED_START = 21;
export const SLOT_BLUE_END = 20;
export const BATTLE_LAYOUT_COLS = 5;
export const BATTLE_LAYOUT_ROWS = 4;
/** 前 N 排（0=最前）攻擊敵方時可無視同列前排掩護，直擊後排 */
export const FRONT_ROW_BYPASS_DEPTH = 2;

export function partyPetSlot(heroSlot) {
    return heroSlot + 5;
}

export function parsePetFormation(raw) {
    const next = { ...BEAST_KING_DEFAULT_FORMATION };
    if (!raw) return next;
    let parsed = raw;
    if (typeof parsed === 'string') {
        try { parsed = JSON.parse(parsed); } catch { parsed = {}; }
    }
    if (!parsed || typeof parsed !== 'object') return next;
    Object.keys(next).forEach((slot) => {
        const val = parsed[slot];
        if (val == null || val === '') return;
        const n = Number(val);
        if (Number.isFinite(n) && n > 0) next[slot] = Math.floor(n);
    });
    return next;
}

export function beastKingUnlockedSlots(level) {
    const lv = Math.max(0, Number(level) || 0);
    const slots = [3];
    BEAST_KING_UNLOCK_ORDER.forEach((slot, idx) => {
        if (lv >= idx + 1) slots.push(slot);
    });
    return slots;
}

/**
 * 依技能等級清理未解鎖槽；Lv1 時若槽4空而槽2有寵，遷移到槽4（戰場7號）。
 * @returns {{ formation: object, changed: boolean }}
 */
export function normalizeBeastKingFormation(formation, beastKingLevel) {
    const lv = Math.max(0, Number(beastKingLevel) || 0);
    const next = parsePetFormation(formation);
    let changed = false;
    const unlocked = new Set(beastKingUnlockedSlots(lv).map(String));

    if (lv === 1 && next['4'] == null && next['2'] != null) {
        next['4'] = next['2'];
        next['2'] = null;
        changed = true;
    }

    Object.keys(next).forEach((slot) => {
        if (slot === '3') return;
        if (!unlocked.has(slot) && next[slot] != null) {
            next[slot] = null;
            changed = true;
        }
    });

    return { formation: next, changed };
}

export function petHpDeployable(hp) {
    return Number(hp) > 0;
}

/** 解析馴獸師之王多寵部署；組隊時僅主寵（槽3） */
export function resolveBeastKingDeployPets({ beastKingLevel, formation, activePet, ownedPets, inParty }) {
    const active = activePet && petHpDeployable(activePet.hp) && activePet.monster_id != null ? activePet : null;
    if (inParty) {
        return active ? [{ slot: 3, pet: active, battleSlot: BEAST_KING_SLOT_TO_BATTLE_SLOT[3] }] : [];
    }

    const lv = Math.max(0, Number(beastKingLevel) || 0);
    if (lv <= 0) return [];

    const { formation: form } = normalizeBeastKingFormation(formation, lv);
    if (active?.pet_id) form['3'] = Number(active.pet_id);
    else form['3'] = null;

    const validById = new Map();
    (ownedPets || []).forEach((p) => {
        if (petHpDeployable(p.hp) && p.monster_id != null) {
            validById.set(Number(p.pet_id), p);
        }
    });

    const deployed = [];
    const used = new Set();
    const unlockedSlots = beastKingUnlockedSlots(lv);
    unlockedSlots.forEach((slot) => {
        const pickedId = Number(form[String(slot)] || 0);
        if (!pickedId || used.has(pickedId)) return;
        const petEntry = validById.get(pickedId);
        if (!petEntry) return;
        deployed.push({
            slot,
            pet: petEntry,
            battleSlot: BEAST_KING_SLOT_TO_BATTLE_SLOT[slot],
        });
        used.add(pickedId);
    });

    if (active && !used.has(Number(active.pet_id))) {
        deployed.unshift({ slot: 3, pet: active, battleSlot: BEAST_KING_SLOT_TO_BATTLE_SLOT[3] });
    }
    return deployed;
}

export function resolveQuantity(quantity) {
    if (Array.isArray(quantity)) {
        const [min, max] = quantity;
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
    return quantity || 1;
}

/** 依 encounter tier 加權抽取怪物（支援 featuredMonster + featuredRate） */
export function pickEncounterMonster(tierInfo, rng = Math.random) {
    const list = Array.isArray(tierInfo?.monsters)
        ? tierInfo.monsters
        : [tierInfo?.monsters || 'monster_001'];
    if (!list.length) return 'monster_001';

    if (tierInfo?.monsterWeights && typeof tierInfo.monsterWeights === 'object') {
        const entries = list.map((key) => [key, tierInfo.monsterWeights[key] ?? 1]);
        const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
        let roll = rng() * total;
        for (const [key, weight] of entries) {
            roll -= weight;
            if (roll < 0) return key;
        }
        return entries[entries.length - 1][0];
    }

    const featured = tierInfo?.featuredMonster;
    const featuredRate = tierInfo?.featuredRate ?? 0;
    if (featured && featuredRate > 0 && list.includes(featured)) {
        if (rng() < featuredRate) return featured;
        const pool = list.filter((m) => m !== featured);
        if (pool.length) return pool[Math.floor(rng() * pool.length)];
        return featured;
    }

    return list[Math.floor(rng() * list.length)];
}

/** 遇敵 tier 抽 base 後，pet family 再 1/19 roll 異色 */
export function pickEncounterMonsterWithVariant(tierInfo, monsterDb, rng = Math.random) {
    return pickEncounterMonsterWithVariantFromConfig(tierInfo, monsterDb, rng);
}

/** 依 unit.combatTrait 或 MonsterDB combatTrait.actionWeights 加權抽取敵人行動 */
export function pickMonsterCombatAction(monsterKey, monsterDb, rng = Math.random, unit = null) {
    const weights = unit?.combatTrait?.actionWeights
        || monsterDb?.[monsterKey]?.combatTrait?.actionWeights;
    if (!Array.isArray(weights) || !weights.length) return null;
    const total = weights.reduce((sum, entry) => sum + (entry.weight ?? 0), 0);
    if (total <= 0) return null;
    let roll = rng() * total;
    for (const entry of weights) {
        roll -= entry.weight ?? 0;
        if (roll <= 0) return { ...entry };
    }
    return { ...weights[weights.length - 1] };
}

const FLOOR_REFINEMENT_POOL = [
    'life_hit_refinement',
    'life_evade_refinement',
    'life_crit_refinement',
    'life_ctr_refinement',
    'life_vit_refinement',
    'life_str_refinement',
    'life_tgh_refinement',
    'life_agi_refinement',
    'life_mag_refinement',
];

const FLOOR_TECH_POOL = [
    'ml_v2_combo',
    'ml_v2_power_slash',
    'ml_v2_armor_break',
    'ml_v2_counter_stance',
    'ml_v2_flash_strike',
    'ml_v2_position_guard',
    'ml_v2_mercy_strike',
];

const FLOOR_MAGIC_POOL = [
    'ml_v2_magic_earth',
    'ml_v2_magic_fire',
    'ml_v2_magic_water',
    'ml_v2_magic_wind',
];

const FLOOR_BOSS_BOOST = {
    boss_004: { comboLevel: 2, refinementCount: 4, refinementLevel: 2 },
    boss_005: { comboLevel: 3, refinementCount: 4, refinementLevel: 3 },
    boss_006: { comboLevel: 3, refinementCount: 4, refinementLevel: 3 },
    boss_007: { mode: 'split50', skillLevel: 4, refinementLevel: 4 },
    boss_008: { mode: 'split50', skillLevel: 4, refinementLevel: 4 },
    boss_009: { mode: 'split50', skillLevel: 5, refinementLevel: 5 },
    boss_010: { mode: 'split50', skillLevel: 5, refinementLevel: 5 },
    boss_011: { mode: 'split50', skillLevel: 5, refinementLevel: 5 },
};

/** 鬥技槽內 30% 改三連魔法（跟主要元素） */
const SPECIAL_GROUP_MAGIC_OVERRIDES = {
    monster_015: { skillKey: 'ml_v2_group_magic_earth', groupLevel: 3 },
    monster_026: { skillKey: 'ml_v2_group_magic_wind', groupLevel: 4 },
    monster_048: { skillKey: 'ml_v2_group_magic_water', groupLevel: 5 },
    monster_012: { skillKey: 'ml_v2_group_magic_earth', groupLevel: 6 },
};

function shuffleWithRng(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const t = a[i];
        a[i] = a[j];
        a[j] = t;
    }
    return a;
}

function pickPoolItem(pool, rng) {
    return pool[Math.floor(rng() * pool.length)];
}

function resolveFloorEnemyBoostConfig(floor) {
    const f = Number(floor) || 0;
    if (f >= 16 && f <= 20) return { refinementCount: 3, refinementLevel: 1, skillChance: 0.5, skillLevel: 1 };
    // 21–55：同一套 7 精修 + 5 戰鬥 + 25% 攻 + 15% 待機（LV 跟層）
    if (f >= 21 && f <= 30) return { mode: 'split50', skillLevel: 2, refinementLevel: 2 };
    if (f >= 31 && f <= 40) return { mode: 'split50', skillLevel: 3, refinementLevel: 3 };
    if (f >= 41 && f <= 50) return { mode: 'split50', skillLevel: 4, refinementLevel: 4 };
    if (f >= 51 && f <= 55) return { mode: 'split50', skillLevel: 5, refinementLevel: 5 };
    return null;
}

function buildBoostCombatTrait(activeSkillKey, activeSkillLevel) {
    if (!activeSkillKey) return null;
    return {
        actionWeights: [
            { type: 'skill', skillKey: activeSkillKey, level: activeSkillLevel, weight: 0.2 },
            { type: 'attack', weight: 0.3 },
            { type: 'defense', weight: 0.3 },
            { type: 'skip', weight: 0.2 },
        ],
    };
}

function buildBoostCombatTraitFromSkillSlots(skillSlots, extras = null) {
    const actionWeights = [];
    if (Array.isArray(skillSlots) && skillSlots.length > 0) {
        const counts = new Map();
        for (const slot of skillSlots) {
            const key = `${slot.skillKey}::${slot.level}`;
            const prev = counts.get(key) || { skillKey: slot.skillKey, level: slot.level, n: 0 };
            prev.n += 1;
            counts.set(key, prev);
        }
        for (const entry of counts.values()) {
            actionWeights.push({
                type: 'skill',
                skillKey: entry.skillKey,
                level: entry.level,
                weight: entry.n / 20,
            });
        }
    }
    if (extras?.attackWeight) actionWeights.push({ type: 'attack', weight: extras.attackWeight });
    if (extras?.defenseWeight) actionWeights.push({ type: 'defense', weight: extras.defenseWeight });
    if (extras?.skipWeight) actionWeights.push({ type: 'skip', weight: extras.skipWeight });
    return actionWeights.length ? { actionWeights } : null;
}

function buildBoostAiCommands(refinementKeys, refinementLevel, activeSkillKey, activeSkillLevel, rng) {
    const TOTAL = 20;
    const cmds = [];
    for (const key of refinementKeys) {
        cmds.push(`skill_${key}_lv${refinementLevel}`);
    }
    if (activeSkillKey) {
        for (let i = 0; i < 4; i++) cmds.push(`skill_${activeSkillKey}_lv${activeSkillLevel}`);
    }
    while (cmds.length < TOTAL) {
        const r = rng();
        if (r < 0.45) cmds.push('attack');
        else if (r < 0.75) cmds.push('defense');
        else cmds.push('standby');
    }
    if (cmds.length > TOTAL) cmds.length = TOTAL;

    const patchForce = (kind, forceKind, count) => {
        let left = count;
        for (let i = 0; i < cmds.length && left > 0; i++) {
            if (cmds[i] === kind) {
                cmds[i] = forceKind;
                left--;
            }
        }
    };
    patchForce('attack', 'force_attack', 2);
    patchForce('defense', 'force_defense', 2);
    patchForce('standby', 'force_standby', 2);
    return shuffleWithRng(cmds, rng);
}

function assembleFloorBoost(refinementCount, refinementLevel, activeSkillKey, activeSkillLevel, rng) {
    const refinementKeys = [];
    for (let i = 0; i < refinementCount; i++) {
        refinementKeys.push(pickPoolItem(FLOOR_REFINEMENT_POOL, rng));
    }
    const combatTrait = buildBoostCombatTrait(activeSkillKey, activeSkillLevel);
    const aiCommands = buildBoostAiCommands(
        refinementKeys,
        refinementLevel,
        activeSkillKey,
        activeSkillLevel,
        rng,
    );
    return {
        refinementKeys,
        refinementLevel,
        activeSkillKey: activeSkillKey || null,
        activeSkillLevel: activeSkillKey ? activeSkillLevel : null,
        combatTrait,
        aiCommands,
    };
}

/** 21–55F：預設 7 精修 + 5 鬥技 + 5 攻 + 3 待機（20 槽）；特殊四隻僅 31F+ */
function assembleSplit50FloorBoost(skillLevel, refinementLevel, monsterKey, rng, floor = 0) {
    const baseKey = resolveBaseMonsterKey(monsterKey);
    const special = (Number(floor) || 0) >= 31
        ? (SPECIAL_GROUP_MAGIC_OVERRIDES[baseKey] || null)
        : null;

    // 指定怪（015/026/048/012，31–55 層會抽到）：30% 魔法 + 20% 攻擊 + 35% 被動精修(=防禦) + 15% 待機
    if (special) {
        const refinementKeys = [];
        for (let i = 0; i < 7; i++) {
            refinementKeys.push(pickPoolItem(FLOOR_REFINEMENT_POOL, rng));
        }
        const skillSlots = [];
        for (let i = 0; i < 6; i++) {
            skillSlots.push({ skillKey: special.skillKey, level: special.groupLevel });
        }
        const cmds = [];
        for (const key of refinementKeys) {
            cmds.push(`skill_${key}_lv${refinementLevel}`);
        }
        for (const slot of skillSlots) {
            cmds.push(`skill_${slot.skillKey}_lv${slot.level}`);
        }
        for (let i = 0; i < 4; i++) cmds.push('attack');
        for (let i = 0; i < 3; i++) cmds.push('standby');
        const primary = skillSlots[0] || null;
        return {
            refinementKeys,
            refinementLevel,
            activeSkillKey: primary?.skillKey || null,
            activeSkillLevel: primary?.level ?? null,
            combatTrait: {
                actionWeights: [
                    { type: 'skill', skillKey: special.skillKey, level: special.groupLevel, weight: 0.30 },
                    { type: 'attack', weight: 0.20 },
                    { type: 'defense', weight: 0.35 },
                    { type: 'skip', weight: 0.15 },
                ],
            },
            aiCommands: shuffleWithRng(cmds, rng),
        };
    }

    // 一般：7 精修（被動數值）+ 5 戰鬥技能 + 5 攻擊 + 3 待機
    // combatTrait：skill 25% / attack 25% / defense 35%（精修槽等效）/ skip 15%
    const refinementKeys = [];
    for (let i = 0; i < 7; i++) {
        refinementKeys.push(pickPoolItem(FLOOR_REFINEMENT_POOL, rng));
    }
    const skillSlots = [];
    for (let i = 0; i < 5; i++) {
        skillSlots.push({ skillKey: pickPoolItem(FLOOR_TECH_POOL, rng), level: skillLevel });
    }
    const cmds = [];
    for (const key of refinementKeys) {
        cmds.push(`skill_${key}_lv${refinementLevel}`);
    }
    for (const slot of skillSlots) {
        cmds.push(`skill_${slot.skillKey}_lv${slot.level}`);
    }
    for (let i = 0; i < 5; i++) cmds.push('attack');
    for (let i = 0; i < 3; i++) cmds.push('standby');
    const primary = skillSlots[0] || null;
    return {
        refinementKeys,
        refinementLevel,
        activeSkillKey: primary?.skillKey || null,
        activeSkillLevel: primary?.level ?? null,
        combatTrait: buildBoostCombatTraitFromSkillSlots(skillSlots, {
            attackWeight: 0.25,
            defenseWeight: 0.35,
            skipWeight: 0.15,
        }),
        aiCommands: shuffleWithRng(cmds, rng),
    };
}

/** 16F+ 一般敵人：隨機精修 + 50% 主動出技；monster_018 主動槽改魔法 Lv1；31F+ 為 50/50 鬥技/精修 */
export function buildFloorEnemyBoost(floor, monsterKey, rng = Math.random) {
    const cfg = resolveFloorEnemyBoostConfig(floor);
    if (!cfg) return null;
    if (cfg.mode === 'split50') {
        return assembleSplit50FloorBoost(cfg.skillLevel, cfg.refinementLevel, monsterKey, rng, floor);
    }
    let activeSkillKey = null;
    let activeSkillLevel = cfg.skillLevel;
    if (rng() < cfg.skillChance) {
        const baseKey = resolveBaseMonsterKey(monsterKey);
        if (baseKey === 'monster_018') {
            activeSkillKey = pickPoolItem(FLOOR_MAGIC_POOL, rng);
            activeSkillLevel = 1;
        } else {
            activeSkillKey = pickPoolItem(FLOOR_TECH_POOL, rng);
        }
    }
    return assembleFloorBoost(cfg.refinementCount, cfg.refinementLevel, activeSkillKey, activeSkillLevel, rng);
}

/** 20/25/30 Boss：固定連擊等級 + 4 精修；35+ Boss：50/50 鬥技/精修 */
export function buildFloorBossBoost(bossKey, rng = Math.random) {
    const key = resolveBaseMonsterKey(bossKey);
    const cfg = FLOOR_BOSS_BOOST[key];
    if (!cfg) return null;
    if (cfg.mode === 'split50') {
        return assembleSplit50FloorBoost(cfg.skillLevel, cfg.refinementLevel, key, rng, 55);
    }
    return assembleFloorBoost(
        cfg.refinementCount,
        cfg.refinementLevel,
        'ml_v2_combo',
        cfg.comboLevel,
        rng,
    );
}

/** 把 floor boost 套到敵人單位（精修數值 + combatTrait + ai_commands） */
export function applyFloorBoostToEnemyUnit(unit, absoluteBP, boost, skillMetaResolver, calcStatsFn) {
    if (!unit || !boost) return unit;
    unit.ai_commands = Array.isArray(boost.aiCommands) ? boost.aiCommands.slice() : [];
    unit.combatTrait = boost.combatTrait || null;
    const refinementSkills = parsePetRefinementSkillsFromCommands(unit.ai_commands, skillMetaResolver);
    const refinedBP = applyBpRefinementToBP(absoluteBP, refinementSkills);
    const pureStats = typeof calcStatsFn === 'function' ? calcStatsFn(absoluteBP) : calcStatsFromBP(absoluteBP);
    const refinedStats = typeof calcStatsFn === 'function' ? calcStatsFn(refinedBP) : calcStatsFromBP(refinedBP);
    const scale = unit.renderScale ?? unit.scale ?? 1;
    const stats = applySizeStatBonus(pureStats, refinedStats, scale);
    unit.atk = stats.atk;
    unit.def = stats.def;
    unit.agi = stats.agi;
    unit.maxHp = stats.hp;
    unit.curHp = stats.hp;
    unit.hp = stats.hp;
    unit.maxMp = stats.mp ?? unit.maxMp ?? 0;
    unit.curMp = stats.mp ?? unit.curMp ?? 0;
    unit.mp = stats.mp ?? unit.mp ?? 0;
    unit.hitBonus = 0;
    unit.evadeBonus = 0;
    unit.critBonus = 0;
    unit.ctrBonus = 0;
    applyRefinementBonusesToUnit(unit, refinementSkills);
    return unit;
}

export function mulberry32(seed) {
    let t = seed >>> 0;
    return () => {
        t += 0x6D2B79F5;
        let r = Math.imul(t ^ (t >>> 15), 1 | t);
        r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
}

export function getBlueEquivalentSlot(slotNumber) {
    return slotNumber <= 20 ? slotNumber : slotNumber - 20;
}

export function getSlotCol(slotNumber) {
    return (getBlueEquivalentSlot(slotNumber) - 1) % BATTLE_LAYOUT_COLS;
}

export function getRawTeamRow(slotNumber) {
    return Math.floor((getBlueEquivalentSlot(slotNumber) - 1) / BATTLE_LAYOUT_COLS);
}

export function getTeamRow(slotNumber) {
    const maxRow = BATTLE_LAYOUT_ROWS - 1;
    return maxRow - getRawTeamRow(slotNumber);
}

export function getUnitWeaponClass(unit) {
    const c = unit?.weaponClass;
    if (c === 'sword' || c === 'axe' || c === 'spear' || c === 'bow') return c;
    return null;
}

export function isRangedWeapon(unit) {
    return getUnitWeaponClass(unit) === 'bow';
}

export function isSpearWeapon(unit) {
    return getUnitWeaponClass(unit) === 'spear';
}

/** 同行最前最多 2 個（getTeamRow 細＝離對手近／前排） */
export function getSpearColumnPierceTargets(anchorUnit, units) {
    if (!anchorUnit || !Array.isArray(units)) return [];
    const col = getSlotCol(anchorUnit.slotNumber);
    const side = anchorUnit.side;
    const alive = units.filter(u =>
        u?.alive
        && u.side === side
        && getSlotCol(u.slotNumber) === col
        && getUnitHp(u) > 0
    );
    alive.sort((a, b) => getTeamRow(a.slotNumber) - getTeamRow(b.slotNumber));
    return alive.slice(0, 2);
}

export function canBypassColumnBlock(attacker, target) {
    if (!attacker || attacker.side === target.side) return false;
    if (isRangedWeapon(attacker)) return true;
    return getTeamRow(attacker.slotNumber) < FRONT_ROW_BYPASS_DEPTH;
}

export function isTargetBlocked(target, units, attacker = null) {
    if (canBypassColumnBlock(attacker, target)) return false;
    const targetCol = getSlotCol(target.slotNumber);
    const targetRow = getTeamRow(target.slotNumber);
    return units.some(u =>
        u.side === target.side && u.alive && u.unitId !== target.unitId &&
        getSlotCol(u.slotNumber) === targetCol &&
        getTeamRow(u.slotNumber) < targetRow
    );
}

export function findBlocker(target, units, attacker = null) {
    if (canBypassColumnBlock(attacker, target)) return null;
    const targetCol = getSlotCol(target.slotNumber);
    const targetRow = getTeamRow(target.slotNumber);
    return units.find(u =>
        u.side === target.side && u.alive &&
        getSlotCol(u.slotNumber) === targetCol &&
        getTeamRow(u.slotNumber) < targetRow
    );
}

export function pickAttackTarget(attacker, candidates, units, rng = Math.random) {
    const alive = candidates.filter(u => u.alive);
    if (alive.length === 0) return null;
    const valid = alive.filter(t => !isTargetBlocked(t, units, attacker));
    const pool = valid.length > 0 ? valid : alive;
    return pool[Math.floor(rng() * pool.length)];
}

/** Lv1 補底 + 線性 BP 成長（人/寵/敵共用） */
export function calcStatsFromBP(bp) {
    const v = bp.vit || 0, s = bp.str || 0, t = bp.tgh || 0, a = bp.agi || 0, m = bp.mag || 0;
    const f = Math.floor;
    const hp = f(50 + v * 10 + s * 2 + t * 2 + a * 2 + m);
    const mp = f(20 + v * 2 + s * 2 + t * 2 + a * 2 + m * 20);
    const atk = f(20 + v + s * 3 + t * 0.5 + a * 0.5 + m * 1.5);
    const def = f(v + s * 0.5 + t * 3 + a * 0.5 + m * 0.75);
    const agi = f(v + s * 0.5 + t * 0.5 + a * 3 + m * 0.75);
    return { hp, mp, atk, def, agi };
}

/** 體型絕對上下限（道具／舊寵可達；遇敵抽選見 PET_SCALE_WEIGHT_TABLE） */
export const PET_SCALE_MIN = 0.3;
export const PET_SCALE_MAX = 2.5;

/** 體型加權表（遇敵率；0.5–2.0，總和 100%；1.0=50%，兩端=0.25%，其餘線性遞增後 normalise） */
export const PET_SCALE_WEIGHT_TABLE = [
    { scale: 0.50, weight: 0.25 },
    { scale: 0.55, weight: 0.44 },
    { scale: 0.60, weight: 0.66 },
    { scale: 0.65, weight: 0.88 },
    { scale: 0.70, weight: 1.10 },
    { scale: 0.75, weight: 1.32 },
    { scale: 0.80, weight: 1.54 },
    { scale: 0.85, weight: 1.75 },
    { scale: 0.90, weight: 0.75 },
    { scale: 0.95, weight: 0.50 },
    { scale: 1.00, weight: 50.00 },
    { scale: 1.05, weight: 4.39 },
    { scale: 1.10, weight: 4.17 },
    { scale: 1.15, weight: 3.95 },
    { scale: 1.20, weight: 3.73 },
    { scale: 1.25, weight: 3.51 },
    { scale: 1.30, weight: 3.29 },
    { scale: 1.35, weight: 3.07 },
    { scale: 1.40, weight: 2.85 },
    { scale: 1.45, weight: 2.63 },
    { scale: 1.50, weight: 2.41 },
    { scale: 1.55, weight: 2.19 },
    { scale: 1.60, weight: 1.97 },
    { scale: 1.65, weight: 1.75 },
    { scale: 1.70, weight: 1.54 },
    { scale: 1.75, weight: 1.32 },
    { scale: 1.80, weight: 1.10 },
    { scale: 1.85, weight: 0.88 },
    { scale: 1.90, weight: 0.66 },
    { scale: 1.95, weight: 0.44 },
    { scale: 2.00, weight: 0.25 },
];

export function normalizePetScale(rawScale, fallback = 1) {
    const parsed = Number(rawScale);
    const base = Number.isFinite(parsed) ? parsed : Number(fallback);
    const safeBase = Number.isFinite(base) ? base : 1;
    return Math.max(PET_SCALE_MIN, Math.min(PET_SCALE_MAX, Number(safeBase.toFixed(2))));
}

/** 加權抽選體型（新抽 0.55–2.0；舊寵／道具可到 0.3–2.5） */
export function rollWeightedPetScale(rng = Math.random) {
    const roll = typeof rng === 'function' ? rng() : Math.random();
    const total = PET_SCALE_WEIGHT_TABLE.reduce((s, e) => s + e.weight, 0);
    let cursor = Math.max(0, Math.min(1, Number(roll) || 0)) * total;
    for (const entry of PET_SCALE_WEIGHT_TABLE) {
        cursor -= entry.weight;
        if (cursor <= 0) return normalizePetScale(entry.scale, 1);
    }
    return normalizePetScale(PET_SCALE_WEIGHT_TABLE[PET_SCALE_WEIGHT_TABLE.length - 1].scale, 1);
}

/**
 * 體型戰鬥加成：只乘純 BP 基礎值，被動／精修先算完再加。
 * scale>=1 → 攻血 + pure*(scale-1)；scale<1 → 敏 + pure*(1/scale-1)
 */
export function applySizeStatBonus(pureStats, stats, scale) {
    const s = normalizePetScale(scale, 1);
    const pure = pureStats || {};
    const out = {
        hp: Number(stats?.hp) || 0,
        mp: Number(stats?.mp) || 0,
        atk: Number(stats?.atk) || 0,
        def: Number(stats?.def) || 0,
        agi: Number(stats?.agi) || 0,
    };
    if (s > 1) {
        const multExtra = s - 1;
        out.atk = Math.floor(out.atk + (Number(pure.atk) || 0) * multExtra);
        out.hp = Math.floor(out.hp + (Number(pure.hp) || 0) * multExtra);
    } else if (s < 1 && s > 0) {
        const multExtra = (1 / s) - 1;
        out.agi = Math.floor(out.agi + (Number(pure.agi) || 0) * multExtra);
    }
    return out;
}

/** 基礎閃避（%）；裝備 evade / 閃避精修另加在 evadeBonus */
export const BASE_EVADE_RATE = 5;
export const MIN_EVADE_RATE = 5;
export const MAX_EVADE_RATE = 95;
export const MIN_HIT_RATE = 5;
export const MAX_HIT_RATE = 95;

/**
 * 相對閃避加成（%）：僅當守方 AGI > 攻方 AGI。
 * 倍率每完整多 1 倍，按 50%、25%、12.5%… 累加；不足一檔按比例計入。
 */
export function calcRelativeEvadeBonus(defenderAgi, attackerAgi) {
    const defAgi = Number(defenderAgi) || 0;
    const atkAgi = Number(attackerAgi) || 0;
    if (atkAgi <= 0) return defAgi > 0 ? 100 : 0;
    const ratio = defAgi / atkAgi;
    if (ratio <= 1) return 0;
    const complete = Math.floor(ratio) - 1;
    let bonus = 0;
    for (let i = 0; i < complete; i++) bonus += 50 / (2 ** i);
    bonus += (ratio - Math.floor(ratio)) * (50 / (2 ** complete));
    return bonus;
}

/**
 * 物理閃避率（%）：基礎 5 + evadeBonus + 相對敏捷加成 − hitBonus，夾 5～95（命中亦保底 5%）
 */
export function calcPhysicalEvadeRate(attackerAgi, defenderAgi, evadeBonus = 0, hitBonus = 0) {
    const baseEvade = BASE_EVADE_RATE + (Number(evadeBonus) || 0);
    const relative = calcRelativeEvadeBonus(defenderAgi, attackerAgi);
    const raw = baseEvade + relative - (Number(hitBonus) || 0);
    return Math.max(MIN_EVADE_RATE, Math.min(MAX_EVADE_RATE, raw));
}

/** 物理命中率（%）：100 − 最終閃避（等同夾在 5～95） */
export function calcPhysicalHitRate(attackerAgi, defenderAgi, evadeBonus = 0, hitBonus = 0) {
    return 100 - calcPhysicalEvadeRate(attackerAgi, defenderAgi, evadeBonus, hitBonus);
}

/** 物理普攻命中判定；魔法 isMagic=true、守方 isDefending 防禦中 → 100% 必中 */
export function getUnitEvadeBonus(unit) {
    return (Number(unit?.evadeBonus) || 0) + (Number(unit?.dodgeStance?.evadeBonus) || 0);
}

export function rollPhysicalHit(attacker, defender, rng = Math.random, isMagic = false) {
    if (isMagic || defender.isDefending) return true;
    const rate = calcPhysicalHitRate(
        attacker.agi || 0,
        defender.agi || 0,
        getUnitEvadeBonus(defender),
        attacker.hitBonus || 0
    );
    return rng() * 100 < rate;
}

export const BASE_CRIT_RATE = 5;
export const BASE_COUNTER_RATE = 5;
export const CRIT_ATK_MULT = 1.5;
export const MAX_COUNTER_CHAIN = 12;

export function getActionPriority(action, skillMeta) {
    if (action?.type === 'skill' && skillMeta?.skillKind === 'v2_counter_stance') return 1;
    if (action?.type === 'skill' && skillMeta?.skillKind === 'v2_position_guard') return 1;
    if (action?.type === 'skill' && skillMeta?.skillKind === 'v2_flash_strike'
        && action.flashPhase !== 'attack') return 1;
    return 0;
}

export function compareBattleActionOrder(a, b, getSkillMeta) {
    const pa = getActionPriority(a, getSkillMeta?.(a.skillKey));
    const pb = getActionPriority(b, getSkillMeta?.(b.skillKey));
    if (pb !== pa) return pb - pa;
    const agiDiff = (b.agi ?? 0) - (a.agi ?? 0);
    if (agiDiff !== 0) return agiDiff;
    return String(a.attackerName || a.attackerId || '').localeCompare(String(b.attackerName || b.attackerId || ''));
}

export function getCritRate(unit) {
    return BASE_CRIT_RATE + (unit?.critBonus || 0);
}

export function getCounterRate(unit) {
    let rate = BASE_COUNTER_RATE + (unit?.ctrBonus || 0);
    if (unit?.counterStance?.counterBonus) {
        rate += unit.counterStance.counterBonus;
    }
    return Math.min(100, rate);
}

export function getCounterDamageAttacker(counterer) {
    const cs = counterer?.counterStance;
    if (!cs?.atkMult || cs.atkMult === 1) return counterer;
    return { ...counterer, atk: Math.floor((counterer.atk || 0) * cs.atkMult) };
}

export function rollCrit(attacker, rng = Math.random) {
    return rng() * 100 < getCritRate(attacker);
}

export function rollCounter(defender, rng = Math.random) {
    return rng() * 100 < getCounterRate(defender);
}

export function getUnitHp(unit) {
    if (!unit) return 0;
    // curHp 為戰鬥中即時血量；hp 可能仍係開局時嘅滿血 stat，不可優先於 curHp
    if (unit.curHp !== undefined && unit.curHp !== null) return Number(unit.curHp) || 0;
    return Number(unit.hp) || 0;
}

export function setUnitHp(unit, hp, options = {}) {
    const clamped = Math.max(0, Math.floor(hp));
    if (unit.hp !== undefined) unit.hp = clamped;
    if (unit.curHp !== undefined) unit.curHp = clamped;
    if (!options.deferDeath) {
        unit.alive = clamped > 0;
    }
}

/** 依當前 HP 同步 alive（deferDeath 結算後呼叫） */
export function syncUnitAliveFromHp(unit) {
    if (!unit) return;
    unit.alive = getUnitHp(unit) > 0;
}

export function applyDamageToUnit(unit, dmg, options = {}) {
    const wasAlive = !!unit?.alive && getUnitHp(unit) > 0;
    setUnitHp(unit, getUnitHp(unit) - dmg, options);
    return wasAlive;
}

/** 魔力寶貝擊飛量：20 + 1.2 × 血上限 */
export function getKnockFlyThreshold(unit) {
    const maxHp = Math.max(1, Number(unit?.maxHp) || 1);
    return 20 + 1.2 * maxHp;
}

/**
 * 預覽會否打飛（唔改 accum）。
 * 條件一：單次傷害 ≥ 擊飛量；條件二：累加致死超額後 ≥ 擊飛量。
 */
export function peekKnockFly(unit, { damage = 0, hpBefore = 0 } = {}) {
    const dmg = Math.max(0, Number(damage) || 0);
    const before = Math.max(0, Number(hpBefore) || 0);
    const threshold = getKnockFlyThreshold(unit);
    if (dmg >= threshold) return true;
    if (before <= 0) return false;
    const overkill = Math.max(0, dmg - before);
    const accum = (Number(unit?.knockFlyOverkillAccum) || 0) + overkill;
    return accum >= threshold;
}

/**
 * 致死一擊：累加超額傷害並回傳是否打飛。
 * overkill = damage - hpBefore（打死嗰吓）。
 */
export function applyKnockFlyOnKill(unit, { damage = 0, hpBefore = 0 } = {}) {
    if (!unit) return false;
    const dmg = Math.max(0, Number(damage) || 0);
    const before = Math.max(0, Number(hpBefore) || 0);
    const threshold = getKnockFlyThreshold(unit);
    if (before > 0) {
        const overkill = Math.max(0, dmg - before);
        unit.knockFlyOverkillAccum = (Number(unit.knockFlyOverkillAccum) || 0) + overkill;
    }
    return dmg >= threshold || (Number(unit.knockFlyOverkillAccum) || 0) >= threshold;
}

function boostAttackerAtkForDamage(attacker, target, dmgOptions = {}) {
    if (dmgOptions?.skipPhysicalElement) return attacker;
    return boostAttackerAtkForPhysicalElement(attacker, target, dmgOptions);
}

export function computeDamage(attacker, target, isDefending, rng = Math.random, dmgOptions = {}) {
    const effectiveAttacker = boostAttackerAtkForDamage(attacker, target, dmgOptions);
    const minDmg = Math.max(1, Math.floor((effectiveAttacker.atk || 0) * 0.1));
    let baseDamage;
    if (target.def > effectiveAttacker.atk) baseDamage = effectiveAttacker.atk * 0.1;
    else baseDamage = (effectiveAttacker.atk - target.def * 0.75) + (effectiveAttacker.atk * 0.15);
    let finalDamage = baseDamage * (0.9 + rng() * 0.2);
    let dmg = Math.max(minDmg, Math.floor(finalDamage));
    if (isDefending) dmg = Math.max(minDmg, Math.floor(dmg * (1 - (0.50 + rng() * 0.49))));
    if (dmgOptions?.karateMult > 1) {
        dmg = applyKarateToDamage(dmg, dmgOptions.karateMult);
    }
    return dmg;
}

/** 暴擊：ATK×1.5 後再走現有減防公式 */
export function computeDamageWithCrit(attacker, target, isDefending, rng = Math.random, forceCrit = false, dmgOptions = {}) {
    const effectiveAttacker = boostAttackerAtkForDamage(attacker, target, dmgOptions);
    const isCrit = forceCrit || rollCrit(attacker, rng);
    const boosted = isCrit
        ? { ...effectiveAttacker, atk: Math.floor((effectiveAttacker.atk || 0) * CRIT_ATK_MULT) }
        : effectiveAttacker;
    return { dmg: computeDamage(boosted, target, isDefending, rng, { ...dmgOptions, skipPhysicalElement: true }), isCrit };
}

export function isMeleeWalkUpAction(type, skillMeta, attacker = null) {
    if (attacker && isRangedWeapon(attacker)) return false;
    if (type === 'attack') return true;
    if (!skillMeta) return false;
    if (skillMeta.isMagic || skillMeta.skillKind === 'v2_magic') return false;
    if (skillMeta.skillKind === 'v2_group_magic' || skillMeta.skillKind === 'v2_group_heal') return false;
    return skillMeta.skillKind === 'v2_combo' || skillMeta.skillKind === 'v2_power_slash'
        || skillMeta.skillKind === 'v2_armor_break'
        || skillMeta.skillKind === 'v2_mercy_strike';
}

export function resolveCounterChain(initialAttacker, initialDefender, rng = Math.random, options = {}) {
    const chain = [];
    const getUnitId = options.getUnitId || ((u) => u.unitId || u.id);
    const deferHpUpdate = !!options.deferHpUpdate;
    const projectedHp = new Map();
    const projHp = (u) => {
        const id = getUnitId(u);
        return projectedHp.has(id) ? projectedHp.get(id) : getUnitHp(u);
    };
    const setProjHp = (u, hp) => projectedHp.set(getUnitId(u), Math.max(0, Math.floor(hp)));

    // 遠攻（弓／氣功彈等）：敵人唔反擊；着弓嘅單位自己亦唔反擊
    if (options.skipCounter || isRangedWeapon(initialAttacker)) return chain;

    let counterer = initialDefender;
    let target = initialAttacker;

    if (!counterer?.alive) return chain;

    for (let i = 0; i < MAX_COUNTER_CHAIN; i++) {
        if (deferHpUpdate) {
            if (projHp(counterer) <= 0 || projHp(target) <= 0) break;
        } else if (!counterer.alive || !target?.alive) {
            break;
        }
        // 防禦中不可發動反擊
        if (counterer.isDefending) break;
        if (isRangedWeapon(counterer)) break;
        if (!rollCounter(counterer, rng)) break;

        const missed = !rollPhysicalHit(counterer, target, rng);
        let dmg = 0;
        let isCrit = false;
        let targetHpAfter = projHp(target);

        if (!missed) {
            const result = computeDamageWithCrit(
                getCounterDamageAttacker(counterer),
                target,
                target.isDefending,
                rng,
                false,
                options.physicalElementOptions || {},
            );
            dmg = result.dmg;
            isCrit = result.isCrit;
            if (deferHpUpdate) {
                targetHpAfter = Math.max(0, projHp(target) - dmg);
                setProjHp(target, targetHpAfter);
            } else {
                const wasAlive = applyDamageToUnit(target, dmg);
                targetHpAfter = getUnitHp(target);
                if (wasAlive && !target.alive && options.onKill) {
                    options.onKill(counterer, target);
                }
            }
        }

        chain.push({
            attackerId: getUnitId(counterer),
            targetId: getUnitId(target),
            damage: dmg,
            missed,
            isCrit,
            isCounter: true,
            targetHpAfter,
            targetAlive: targetHpAfter > 0,
        });

        if (missed || targetHpAfter <= 0) break;

        const nextCounterer = target;
        const nextTarget = counterer;
        counterer = nextCounterer;
        target = nextTarget;
    }

    return chain;
}

/**
 * 近戰 walk-up 單次出手：命中/暴擊/反擊鏈（主攻擊 MISS 亦可觸發反擊）
 */
export function applyMeleePhysicalHit(attacker, defender, rng = Math.random, options = {}) {
    const getUnitId = options.getUnitId || ((u) => u.unitId || u.id);
    const rollHit = options.rollHit || (() => rollPhysicalHit(attacker, defender, rng));
    const computeHitDamage = options.computeHitDamage
        || (() => computeDamageWithCrit(
            attacker,
            defender,
            defender.isDefending,
            rng,
            false,
            options.physicalElementOptions || {},
        ));

    const missed = !rollHit();
    let dmg = 0;
    let isCrit = false;
    const hpBefore = getUnitHp(defender);

    const deferDeath = !!options.deferDeath;
    const deferHpUpdate = !!options.deferHpUpdate;

    if (!missed) {
        const result = computeHitDamage();
        dmg = result.dmg;
        isCrit = result.isCrit;
        if (!deferHpUpdate) {
            const wasAlive = applyDamageToUnit(defender, dmg, { deferDeath });
            if (!deferDeath && wasAlive && !defender.alive && options.onKill) {
                options.onKill(attacker, defender);
            }
        }
    }

    const projectedAfter = missed ? hpBefore : Math.max(0, hpBefore - dmg);
    const counterDeferHp = deferHpUpdate || deferDeath;
    const counterChain = (!options.skipCounter && projectedAfter > 0)
        ? resolveCounterChain(attacker, defender, rng, {
            getUnitId,
            onKill: options.onKill,
            deferHpUpdate: counterDeferHp,
            physicalElementOptions: options.physicalElementOptions || {},
            skipCounter: options.skipCounter,
        })
        : [];

    const finalHp = deferHpUpdate ? projectedAfter : getUnitHp(defender);

    return {
        damage: dmg,
        missed,
        isCrit,
        hpBefore,
        targetHpAfter: finalHp,
        targetAlive: finalHp > 0,
        counterChain,
    };
}

export function calcMonsterBP(monsterBase, level) {
    const mult = Math.max(1, Number(monsterBase?.bpMultiplier) || 1);
    const totalBP = (40 + (level - 1) * 5) * mult;
    const bpRatios = monsterBase.bp || { v: 20, s: 20, t: 20, q: 20, m: 20 };
    const sum = Object.values(bpRatios).reduce((a, b) => a + b, 0) || 1;
    const statMap = { v: 'vit', s: 'str', t: 'tgh', q: 'agi', m: 'mag' };
    const calculatedBP = {};
    for (const shortKey in bpRatios) {
        const longKey = statMap[shortKey];
        if (longKey) calculatedBP[longKey] = (totalBP * bpRatios[shortKey]) / sum;
    }
    return calculatedBP;
}

export function calcPetBP(pet) {
    const petLevel = pet.level || 1;
    const rebirthBonus = Math.max(0, Number(pet.rebirth_bp) || 0);
    const totalBP = 40 + (petLevel - 1) * 5 + rebirthBonus;
    const growthRates = pet.bp || { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 };
    const sumOfRates = Object.values(growthRates).reduce((a, b) => a + b, 0) || 1;
    const absoluteBP = {};
    for (const stat in growthRates) {
        absoluteBP[stat] = (totalBP * growthRates[stat]) / sumOfRates;
    }
    return absoluteBP;
}

export function resolvePersistentStats(bp, storedHp, storedMp, masteryBonuses = null) {
    const base = calcStatsFromBP(bp);
    let maxHp = base.hp;
    let maxMp = base.mp;
    if (masteryBonuses && typeof masteryBonuses === 'object') {
        maxHp += masteryBonuses.hp || 0;
        maxMp += masteryBonuses.mp || 0;
    }
    return {
        maxHp,
        maxMp,
        hp: Math.max(0, Math.min(storedHp ?? maxHp, maxHp)),
        mp: Math.max(0, Math.min(storedMp ?? maxMp, maxMp)),
    };
}

/** 依 MonsterDB.drops 擲掉落（rate=1 必掉）；異色版沿用 base 掉落 */
export function rollMonsterDrops(monsterKey, monsterDb, rng = Math.random) {
    const dropsKey = resolveMonsterDropsKey(monsterKey, monsterDb);
    const monster = monsterDb?.[dropsKey];
    if (!monster?.drops?.length) return [];
    const out = [];
    for (const d of monster.drops) {
        if ((d.rate ?? 1) >= 1 || rng() < d.rate) {
            out.push({ itemId: d.itemId, qty: d.qty ?? 1 });
        }
    }
    return out;
}

/** |fighter−monster| >= 此值 → 擊殺 EXP 為 0；人物−怪物 >= 此值 → 戰鬥技能 EXP 為 0 */
export const EXP_LEVEL_DIFF_ZERO = 15;

export function calcKillExpForMonsterLevel(monsterLevel) {
    const lv = Math.max(1, Math.floor(monsterLevel) || 1);
    if (lv <= KILL_EXP_ANCHOR_EARLY) {
        return Math.floor(KILL_EXP_PER_MONSTER * Math.pow(KILL_EXP_MULT_EARLY, lv - 1));
    }
    const at10 = Math.floor(KILL_EXP_PER_MONSTER * Math.pow(KILL_EXP_MULT_EARLY, KILL_EXP_ANCHOR_EARLY - 1));
    if (lv <= KILL_EXP_ANCHOR_MID) {
        return Math.floor(at10 * Math.pow(KILL_EXP_MULT_MID, lv - KILL_EXP_ANCHOR_EARLY));
    }
    const at20 = Math.floor(at10 * Math.pow(KILL_EXP_MULT_MID, KILL_EXP_ANCHOR_MID - KILL_EXP_ANCHOR_EARLY));
    if (lv <= KILL_EXP_ANCHOR_HIGH) {
        return Math.floor(at20 * Math.pow(KILL_EXP_MULT_HIGH, lv - KILL_EXP_ANCHOR_MID));
    }
    const at29 = Math.floor(at20 * Math.pow(KILL_EXP_MULT_HIGH, KILL_EXP_ANCHOR_HIGH - KILL_EXP_ANCHOR_MID));
    return Math.floor(at29 * Math.pow(KILL_EXP_MULT_LATE, lv - KILL_EXP_ANCHOR_HIGH));
}

/** |等級差| >= EXP_LEVEL_DIFF_ZERO → 不可獲得該擊殺 EXP（人物／寵物共通） */
export function isKillExpEligible(fighterLevel, monsterLevel) {
    const f = Math.max(1, Math.floor(Number(fighterLevel) || 1));
    const m = Math.max(1, Math.floor(Number(monsterLevel) || 1));
    return Math.abs(f - m) < EXP_LEVEL_DIFF_ZERO;
}

export function calcKillExpForFighter(fighterLevel, monsterLevel) {
    if (!isKillExpEligible(fighterLevel, monsterLevel)) return 0;
    return calcKillExpForMonsterLevel(monsterLevel);
}

/**
 * 戰鬥技能 EXP：若已知怪物皆比人物低 >= EXP_LEVEL_DIFF_ZERO 級 → 不可獲得。
 * 無怪物等級資訊時放行（避免誤擋）。
 */
export function canGainBattleSkillExp(charLevel, monsterLevels) {
    const c = Math.max(1, Math.floor(Number(charLevel) || 1));
    const levels = (Array.isArray(monsterLevels) ? monsterLevels : [])
        .map((lv) => Math.floor(Number(lv)))
        .filter((lv) => Number.isFinite(lv) && lv >= 1);
    if (!levels.length) return true;
    return levels.some((m) => (c - m) < EXP_LEVEL_DIFF_ZERO);
}

export function sumKillExpForKills(kills, killerId, resolveLevel, fighterLevel) {
    if (!kills?.length || !killerId) return 0;
    const getLevel = resolveLevel || ((k) => k.victimLevel ?? 1);
    let total = 0;
    for (const k of kills) {
        const kid = k.killerId ?? k.killerUnitId;
        if (kid !== killerId) continue;
        const mLv = getLevel(k);
        total += fighterLevel == null
            ? calcKillExpForMonsterLevel(mLv)
            : calcKillExpForFighter(fighterLevel, mLv);
    }
    return total;
}

export function sumKillExpForSessionKills(session, killerUnitId, fighterLevel) {
    const resolveLevel = (k) => {
        const victim = session.unitState?.find(u => u.unitId === k.victimUnitId);
        return victim?.level ?? victim?.battleData?.level ?? k.victimLevel ?? 1;
    };
    return sumKillExpForKills(session.kills, killerUnitId, resolveLevel, fighterLevel);
}

const PARTY_BONUS_RATES = { 1: 0.10, 2: 0.15, 3: 0.20, 4: 0.25, 5: 0.30 };

export function getPartyBonusRate(partySize) {
    const size = Math.min(5, Math.max(1, Math.floor(partySize) || 1));
    return PARTY_BONUS_RATES[size] ?? 0.10;
}

export function calcPartyBonusExp(totalKillExp, partySize) {
    if (!totalKillExp || totalKillExp <= 0) return 0;
    return Math.round(totalKillExp * getPartyBonusRate(partySize));
}

export function sumTotalKillExpForKills(kills, resolveLevel, fighterLevel) {
    if (!kills?.length) return 0;
    const getLevel = resolveLevel || ((k) => k.victimLevel ?? 1);
    let total = 0;
    for (const k of kills) {
        const mLv = getLevel(k);
        total += fighterLevel == null
            ? calcKillExpForMonsterLevel(mLv)
            : calcKillExpForFighter(fighterLevel, mLv);
    }
    return total;
}

export function sumTotalSessionKillExp(session, fighterLevel) {
    const resolveLevel = (k) => {
        const victim = session.unitState?.find(u => u.unitId === k.victimUnitId);
        return victim?.level ?? victim?.battleData?.level ?? k.victimLevel ?? 1;
    };
    return sumTotalKillExpForKills(session.kills, resolveLevel, fighterLevel);
}

/** 從組隊 session 收集敵方怪物等級（技能 EXP 判定用） */
export function collectSessionMonsterLevels(session) {
    const levels = [];
    for (const u of session?.unitState || []) {
        if (u.side !== 'red' && u.type !== 'enemy') continue;
        const lv = Math.floor(Number(u.level ?? u.battleData?.level));
        if (Number.isFinite(lv) && lv >= 1) levels.push(lv);
    }
    if (levels.length) return levels;
    for (const k of session?.kills || []) {
        const victim = session.unitState?.find((u) => u.unitId === k.victimUnitId);
        const lv = Math.floor(Number(victim?.level ?? victim?.battleData?.level ?? k.victimLevel));
        if (Number.isFinite(lv) && lv >= 1) levels.push(lv);
    }
    return levels;
}

function levelUpBracketMultiplier(level) {
    if (level <= 20) return 1.2;
    if (level <= 40) return 1.1;
    if (level <= 60) return 1.05;
    return 1.02;
}

export function expThreshold(level, { isPet = false } = {}) {
    if (level <= 0) return 0;
    const hero = Math.floor(Math.pow(level, 4) * levelUpBracketMultiplier(level));
    return isPet ? Math.max(1, Math.floor(hero / 2)) : hero;
}

export function calcExpProgress(level, exp, { isPet = false } = {}) {
    const floor = expThreshold(Math.max(0, level - 1), { isPet });
    const ceil = expThreshold(level, { isPet });
    const span = ceil - floor;
    const current = Math.max(0, exp - floor);
    return {
        floor,
        ceil,
        span,
        current,
        remaining: Math.max(0, ceil - exp),
        percent: span > 0 ? Math.min(100, (current / span) * 100) : 100,
    };
}

export function applyExpLevelUp(level, exp, expGained, { isPet = false } = {}) {
    let newExp = exp + expGained;
    let newLvl = level;
    let bpGained = 0;
    let leveledUp = false;
    while (newExp >= expThreshold(newLvl, { isPet })) {
        newLvl++;
        bpGained += 5;
        leveledUp = true;
    }
    return { level: newLvl, exp: newExp, bpGained, leveledUp };
}

/** 寵物親和：Lv1=1.5x，每升 +0.2x。affinityLv<=0 時原樣回傳。 */
export function applyPetAffinityMult(exp, affinityLv) {
    const base = Math.max(0, Math.floor(Number(exp) || 0));
    const lv = Math.max(0, Math.floor(Number(affinityLv) || 0));
    if (lv <= 0 || base <= 0) return { exp: base, mult: 1, affinityLv: lv };
    const mult = 1.5 + (lv - 1) * 0.2;
    return {
        exp: Math.max(1, Math.floor(base * mult)),
        mult: Number(mult.toFixed(2)),
        affinityLv: lv,
    };
}

export function resolvePetMonsterId(raw, monsterDb = null) {
    if (raw == null) return 1;
    const s = String(raw);
    if (monsterDb?.[s]?.id != null) {
        return parseInt(monsterDb[s].id, 10) || 1;
    }
    if (s.startsWith('monster_')) {
        const baseKey = resolveBaseMonsterKey(s);
        if (monsterDb?.[baseKey]?.id != null) {
            return parseInt(monsterDb[baseKey].id, 10) || 1;
        }
        const m = s.match(/^monster_(\d{3})/);
        if (m) return parseInt(m[1], 10) || 1;
    }
    if (s.includes('_')) return parseInt(s.split('_').pop(), 10) || 1;
    return parseInt(s, 10) || 1;
}

export function parsePetSkillCommand(cmd) {
    const m = String(cmd || '').match(/^skill_(.+)_lv(\d+)$/);
    return m ? { skillKey: m[1], level: parseInt(m[2], 10) || 1 } : null;
}

export function isPetTechniqueSkillKey(skillKey) {
    return skillKey === 'ml_v2_combo'
        || skillKey === 'ml_v2_power_slash'
        || skillKey === 'ml_v2_armor_break'
        || skillKey === 'ml_v2_counter_stance'
        || skillKey === 'ml_v2_flash_strike'
        || skillKey === 'ml_v2_position_guard'
        || skillKey === 'ml_combo'
        || skillKey === 'ml_power_slash';
}

/** 寵物指令格鬥技／連擊／強力斬／反擊：Lv1 MP 5，每升 Lv +5 */
export function computePetSkillMpCost(skillKey, level, meta = null) {
    if (skillKey === 'ml_v2_counter_stance' || meta?.skillKind === 'v2_counter_stance') {
        return computeV2CounterStanceMpCost(level);
    }
    if (skillKey === 'ml_v2_flash_strike' || meta?.skillKind === 'v2_flash_strike') {
        return computeV2FlashStrikeMpCost(level);
    }
    if (skillKey === 'ml_v2_position_guard' || meta?.skillKind === 'v2_position_guard') {
        return computeV2PositionGuardMpCost(level);
    }
    if (isPetTechniqueSkillKey(skillKey)) {
        return computeV2TechniqueMpCost(level);
    }
    return computeSkillMpCost(meta?.baseMp ?? 5, level, meta);
}

export function isPetRefinementSkillMeta(meta) {
    if (!meta) return false;
    if (meta.subCategory === 'refinement') return true;
    return meta.skillKind === 'hit_refinement'
        || meta.skillKind === 'evade_refinement'
        || meta.skillKind === 'crit_refinement'
        || meta.skillKind === 'ctr_refinement'
        || meta.skillKind === 'bp_refinement'
        || meta.skillKind === 'magic_refinement';
}

/** 魔法精修：傷害型魔法每次結算 +100×Lv（治療不加） */
export function getMagicRefinementFlatBonus(attacker) {
    const skills = attacker?.skills || attacker?.playerSkills || [];
    for (const sk of skills) {
        const key = sk?.skillKey || sk?.key;
        const meta = sk?.meta || {};
        if (key === 'life_magic_refinement' || meta.skillKind === 'magic_refinement') {
            const lv = Math.max(1, Number(sk.level || 1));
            const per = Number(meta.flatBonusPerLevel) || 100;
            return per * lv;
        }
    }
    return 0;
}

export function isPetMagicSkillKey(skillKey) {
    return typeof skillKey === 'string'
        && (skillKey.startsWith('ml_v2_magic_') || skillKey.startsWith('ml_v2_group_magic_'));
}

export function applyPetCommandPatch(patch) {
    if (!patch) return null;
    if (patch.to === 'skill' && patch.skillKey) {
        return `skill_${patch.skillKey}_lv${patch.level || 1}`;
    }
    return patch.to || null;
}

export function buildPetAiCommand(petUnit, enemies, units, rng = Math.random, skillMetaResolver = null) {
    const cmds = petUnit.ai_commands;
    if (!cmds || cmds.length === 0) return { type: 'skip' };
    const command = cmds[Math.floor(rng() * cmds.length)];
    const parsed = parsePetSkillCommand(command);
    if (parsed) {
        const meta = skillMetaResolver ? skillMetaResolver(parsed.skillKey) : null;
        if (isPetRefinementSkillMeta(meta)) {
            return { type: 'defense' };
        }
        const mpCost = computePetSkillMpCost(parsed.skillKey, parsed.level, meta);
        const isSelfBuff = meta?.skillKind === 'v2_counter_stance'
            || meta?.skillKind === 'v2_position_guard';
        const curMp = petUnit.curMp ?? petUnit.mp ?? 0;
        if (curMp < mpCost) {
            if (isPetTechniqueSkillKey(parsed.skillKey)) {
                const target = pickAttackTarget(petUnit, enemies, units, rng);
                const tid = target?.id ?? target?.unitId;
                return tid ? { type: 'attack', targetId: tid } : { type: 'skip' };
            }
            return { type: 'skip' };
        }
        const target = isSelfBuff ? null : pickAttackTarget(petUnit, enemies, units, rng);
        const tid = target?.id ?? target?.unitId ?? null;
        return {
            type: 'skill',
            skillKey: parsed.skillKey,
            level: parsed.level,
            targetId: tid,
            mpCost,
            mpPrepaid: true,
            effectId: meta?.effectId,
        };
    }
    switch (command) {
        case 'attack':
        case 'force_attack': {
            const target = pickAttackTarget(petUnit, enemies, units, rng);
            const tid = target?.id ?? target?.unitId;
            return tid ? { type: 'attack', targetId: tid } : { type: 'skip' };
        }
        case 'defense':
        case 'force_defense':
            return { type: 'defense' };
        default:
            return { type: 'skip' };
    }
}

/** 升到 level 所需累積 exp（Lv2=500, Lv3=1500, Lv4=3500…） */
export function skillExpRequiredForLevel(level) {
    if (level <= 1) return 0;
    let total = 0;
    for (let l = 1; l < level; l++) {
        total += 500 * Math.pow(2, l - 1);
    }
    return total;
}

export function skillLevelFromTotalExp(totalExp, maxLevel = 10) {
    let level = 1;
    while (level < maxLevel && totalExp >= skillExpRequiredForLevel(level + 1)) {
        level++;
    }
    return level;
}

export function calcSkillExpProgress(level, exp, maxLevel = 10) {
    const floor = skillExpRequiredForLevel(level);
    const nextLevel = Math.min(maxLevel, level + 1);
    const ceil = level >= maxLevel ? floor : skillExpRequiredForLevel(nextLevel);
    const span = Math.max(1, ceil - floor);
    const current = Math.max(0, exp - floor);
    return {
        floor,
        ceil,
        span,
        current: Math.min(current, span),
        remaining: level >= maxLevel ? 0 : Math.max(0, ceil - exp),
        percent: level >= maxLevel ? 100 : Math.min(100, (current / span) * 100),
    };
}

export function applySkillExpGain(level, exp, gained, maxLevel = 10) {
    const newExp = exp + gained;
    const newLevel = skillLevelFromTotalExp(newExp, maxLevel);
    return {
        level: newLevel,
        exp: newExp,
        leveledUp: newLevel > level,
        gained,
    };
}

export function computeSkillMpCost(baseMp, level, meta = null) {
    if (meta?.skillKind === 'v2_counter_stance') {
        return computeV2CounterStanceMpCost(level);
    }
    if (meta?.skillKind === 'v2_flash_strike') {
        return computeV2FlashStrikeMpCost(level);
    }
    if (meta?.skillKind === 'v2_position_guard') {
        return computeV2PositionGuardMpCost(level);
    }
    if (meta?.skillKind === 'v2_mercy_strike') {
        return computeV2MercyStrikeMpCost(level);
    }
    if (meta?.skillKind === 'v2_combo' || meta?.skillKind === 'v2_power_slash'
        || meta?.skillKind === 'v2_armor_break') {
        return computeV2TechniqueMpCost(level);
    }
    if (meta?.skillKind === 'v2_qi_bullet') {
        return computeQiBulletMpCost(level);
    }
    if (meta?.skillKind === 'v2_magic') {
        return computeV2MagicMpCost(level);
    }
    if (meta?.skillKind === 'v2_group_magic') {
        return computeV2GroupMagicMpCost(level);
    }
    if (meta?.skillKind === 'v2_group_heal') {
        return computeGroupHealMpCost(level);
    }
    if (meta?.skillKind === 'v2_heal') {
        return computeRecoverMpCost(level);
    }
    if (meta?.skillKind === 'dark_ritual') return 10;
    if (!baseMp) return 0;
    const mult = Math.max(0.5, 1 - (Math.max(1, level) - 1) * 0.05);
    return Math.max(1, Math.floor(baseMp * mult));
}

export const V2_TECHNIQUE_BASE_MP = 5;
export const V2_TECHNIQUE_MP_STEP = 5;
export const V2_MAGIC_BASE_MP = 10;
export const V2_MAGIC_MP_STEP = 10;

export function computeV2TechniqueMpCost(level) {
    const lv = Math.max(1, level);
    return V2_TECHNIQUE_BASE_MP + (lv - 1) * V2_TECHNIQUE_MP_STEP;
}

export function computeQiBulletMpCost(level) {
    return computeV2TechniqueMpCost(level);
}

export const KARATE_BASE_PCT = 15;
export const KARATE_PCT_PER_LEVEL = 5;

export function computeKarateBoostPct(level) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    return KARATE_BASE_PCT + (lv - 1) * KARATE_PCT_PER_LEVEL;
}

export function getKarateLevelFromSkills(skills) {
    const sk = (skills || []).find(s => (s.skillKey || s.skill_key) === 'life_karate');
    return sk?.level || 0;
}

export function getKarateDamageMultiplier(skills, isUnarmed) {
    if (!isUnarmed) return 1;
    const lv = getKarateLevelFromSkills(skills);
    if (lv < 1) return 1;
    return 1 + computeKarateBoostPct(lv) / 100;
}

export function applyKarateToDamage(dmg, karateMult = 1) {
    const m = Number(karateMult) || 1;
    if (m <= 1) return dmg;
    return Math.max(1, Math.floor((dmg || 0) * m));
}

export function computeV2CounterStanceMpCost(level) {
    return computeV2TechniqueMpCost(level);
}

export function computeV2MercyStrikeMpCost(level) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    return Math.max(1, 11 - lv);
}

/** 手下留情：致命一擊時保留 1 HP */
export function capDamageWithMercy(dmg, targetHp) {
    const hp = Math.max(0, Math.floor(targetHp || 0));
    if (hp <= 1) return 0;
    const d = Math.max(0, Math.floor(dmg || 0));
    if (d >= hp) return hp - 1;
    return d;
}

export function computeMercyMeleeDamageWithCrit(attacker, defender, rng = Math.random, dmgOptions = {}) {
    const { dmg, isCrit } = computeDamageWithCrit(attacker, defender, defender.isDefending, rng, false, dmgOptions);
    return { dmg: capDamageWithMercy(dmg, getUnitHp(defender)), isCrit };
}

export function computeV2CounterStanceCounterBonus(level) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    return 40 + (lv - 1) * 5;
}

export function computeV2CounterStanceAtkMult(level) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    return 1.1 + (lv - 1) * 0.05;
}

export function computeV2CounterStanceDuration(level) {
    return Math.max(1, parseInt(level, 10) || 1);
}

export function formatCounterStanceDescription(level = 1) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    const counterPct = computeV2CounterStanceCounterBonus(lv);
    const powerPct = Math.round(computeV2CounterStanceAtkMult(lv) * 100);
    const dur = computeV2CounterStanceDuration(lv);
    const mp = computeV2CounterStanceMpCost(lv);
    return `鬥技。先制。原位儲氣，進入主動反擊姿態。反擊率 +${counterPct}%（每升 Lv +5%），反擊威力 ${powerPct}%（每升 Lv +5%），持續 ${dur} 回合。MP ${mp}（每升 Lv +5）。每次使用 +10 技能 EXP。`;
}

export function applyCounterStanceBuff(unit, level) {
    if (!unit) return;
    const lv = Math.max(1, parseInt(level, 10) || 1);
    unit.counterStance = {
        counterBonus: computeV2CounterStanceCounterBonus(lv),
        atkMult: computeV2CounterStanceAtkMult(lv),
        level: lv,
        turnsRemaining: computeV2CounterStanceDuration(lv),
    };
}

export function tickCounterStanceRound(units) {
    if (!units) return;
    const list = Array.isArray(units) ? units : [units];
    for (const u of list) {
        if (!u?.counterStance) continue;
        u.counterStance.turnsRemaining = (u.counterStance.turnsRemaining ?? 1) - 1;
        if (u.counterStance.turnsRemaining <= 0) u.counterStance = null;
    }
}

export function computeV2FlashStrikeMpCost(level) {
    return computeV2TechniqueMpCost(level);
}

export function computeV2FlashStrikeEvadeBonus(level) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    return 40 + (lv - 1) * 5;
}

export function computeV2FlashStrikeDuration(level) {
    return Math.max(1, parseInt(level, 10) || 1);
}

export function formatFlashStrikeDescription(level = 1) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    const evadePct = computeV2FlashStrikeEvadeBonus(lv);
    const dur = computeV2FlashStrikeDuration(lv);
    const mp = computeV2FlashStrikeMpCost(lv);
    return `鬥技。先制。原位紅色儲氣，進入閃避姿態。閃避 +${evadePct}%（每升 Lv +5%），持續 ${dur} 回合；之後依敏捷對選定目標普通攻擊。MP ${mp}（每升 Lv +5）。每次使用 +10 技能 EXP。`;
}

export function applyDodgeStanceBuff(unit, level) {
    if (!unit) return;
    const lv = Math.max(1, parseInt(level, 10) || 1);
    unit.dodgeStance = {
        evadeBonus: computeV2FlashStrikeEvadeBonus(lv),
        level: lv,
        turnsRemaining: computeV2FlashStrikeDuration(lv),
    };
}

export function tickDodgeStanceRound(units) {
    if (!units) return;
    const list = Array.isArray(units) ? units : [units];
    for (const u of list) {
        if (!u?.dodgeStance) continue;
        u.dodgeStance.turnsRemaining = (u.dodgeStance.turnsRemaining ?? 1) - 1;
        if (u.dodgeStance.turnsRemaining <= 0) u.dodgeStance = null;
    }
}

export function computeV2PositionGuardMpCost(level) {
    return computeV2TechniqueMpCost(level);
}

/** Lv1 = 2 次，每升 +1 */
export function computeV2PositionGuardCharges(level) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    return 2 + (lv - 1);
}

export function formatPositionGuardDescription(level = 1) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    const charges = computeV2PositionGuardCharges(lv);
    const mp = computeV2PositionGuardMpCost(lv);
    return `鬥技。先制。紅儲氣進入保護姿態，保護我方並自身主動承受傷害。可保護 ${charges} 次（Lv1=2，每升 +1）。多個保護時敏捷高者先擋（用盡次數後輪到下一隻）。每次姿態只換位一次，其餘次數只轉傷害不換位。槍攻擊只保護該列前排；連擊攔截後續段鎖打保護者。自身受擊／閃避不觸發。每次成功保護 +人物 EXP（同回復）。MP ${mp}（每升 Lv +5）。每次施放 +10 技能 EXP。`;
}

export function applyPositionGuardBuff(unit, level) {
    if (!unit) return;
    const lv = Math.max(1, parseInt(level, 10) || 1);
    unit.protectStance = {
        chargesRemaining: computeV2PositionGuardCharges(lv),
        level: lv,
        hasSwappedOnce: false,
    };
}

export function clearPositionGuardIfEmpty(unit) {
    if (!unit?.protectStance) return;
    if ((unit.protectStance.chargesRemaining ?? 0) <= 0) unit.protectStance = null;
}

/**
 * 找出可保護目標的保護者（同陣營、存活、有次數、非自身、非攻擊者）
 * 優先：敏捷高者先擋；用盡次數後才輪到下一隻敏低者。
 * 目標自身仍有保護姿態時不攔截（避免保護者互擋連環換位）。
 */
export function findPositionGuardProtector(target, units, attacker = null) {
    if (!target || !units) return null;
    // 目標本身仍有保護姿態：由自己承傷並消耗次數（不再找其他人擋）
    if ((target.protectStance?.chargesRemaining ?? 0) > 0) return target;
    const targetId = target.id || target.unitId;
    const attackerId = attacker ? (attacker.id || attacker.unitId) : null;
    const targetSide = target.side;
    let best = null;
    let bestAgi = -Infinity;
    for (const u of units) {
        if (!u?.alive || !u.protectStance) continue;
        if ((u.protectStance.chargesRemaining ?? 0) <= 0) continue;
        if (u.side !== targetSide) continue;
        const uid = u.id || u.unitId;
        if (uid === targetId) continue; // 自身受擊不计
        if (attackerId && uid === attackerId) continue;
        if (getUnitHp(u) <= 0) continue;
        const agi = Number(u.agi) || 0;
        if (!best || agi > bestAgi
            || (agi === bestAgi && String(uid).localeCompare(String(best.id || best.unitId)) < 0)) {
            best = u;
            bestAgi = agi;
        }
    }
    return best;
}

/** 交換兩個單位的站位編號（不含動畫） */
export function swapUnitSlots(a, b) {
    if (!a || !b) return null;
    const slotA = a.slotNumber;
    const slotB = b.slotNumber;
    a.slotNumber = slotB;
    b.slotNumber = slotA;
    return { slotA, slotB, protectorId: a.id || a.unitId, wardId: b.id || b.unitId };
}

/**
 * 若目标将被命中，寻找保护者并承受伤害、消耗次数。
 * 同一保護姿態只換位一次；之後次數只轉傷害（唔再換位），避免連環換位食技。
 * missed=true 时不触发。返回 { target, intercepted, protector, ward, swapInfo }
 */
export function tryPositionGuardIntercept(attacker, target, units, { missed = false } = {}) {
    if (missed || !target || !units) {
        return { target, intercepted: false, protector: null, ward: null, swapInfo: null };
    }
    const protector = findPositionGuardProtector(target, units, attacker);
    if (!protector) {
        return { target, intercepted: false, protector: null, ward: null, swapInfo: null };
    }
    const ward = target;
    const protectorId = protector.id || protector.unitId;
    const wardId = ward.id || ward.unitId;
    const isSelfGuard = protectorId === wardId;
    let swapInfo = null;
    // 每次姿態只換位一次；剩餘 charges 只轉傷害到保護者
    if (!isSelfGuard && !protector.protectStance.hasSwappedOnce) {
        swapInfo = swapUnitSlots(protector, ward);
        protector.protectStance.hasSwappedOnce = true;
    }
    protector.protectStance.chargesRemaining = (protector.protectStance.chargesRemaining || 1) - 1;
    clearPositionGuardIfEmpty(protector);
    return {
        target: protector,
        intercepted: true,
        protector,
        ward,
        swapInfo,
        guardedSlot: swapInfo?.slotB ?? protector.slotNumber,
    };
}

/** 同回合后续动作：原本打被保护者 ID 的，改为打保护者（继续打该保护者） */
export function retargetActionsAfterProtect(actions, wardId, protectorId) {
    if (!actions || !wardId || !protectorId) return;
    for (const act of actions) {
        if (!act) continue;
        if (act.targetId === wardId) {
            act.targetId = protectorId;
            act.protectLockTarget = true;
        }
    }
}

export function computeV2MagicMpCost(level) {
    const lv = Math.max(1, level);
    return V2_MAGIC_BASE_MP + (lv - 1) * V2_MAGIC_MP_STEP;
}

export const V2_GROUP_MAGIC_BASE_DAMAGE = 80;
export const V2_GROUP_MAGIC_BASE_MP = 15;
export const V2_GROUP_MAGIC_MP_STEP = 15;
export const GROUP_MAGIC_CORNER_SLOTS = [21, 25, 36, 40];
export const GROUP_MAGIC_AIM_RADIUS = 4.0;
export const SLOT_RED_END = 40;

export function computeV2GroupMagicMpCost(level) {
    const lv = Math.max(1, level);
    return V2_GROUP_MAGIC_BASE_MP + (lv - 1) * V2_GROUP_MAGIC_MP_STEP;
}

export function computeV2GroupMagicDamage(level, attackElement = null, targetAttributes = null, karateMult = 1) {
    const base = Math.max(1, level) * V2_GROUP_MAGIC_BASE_DAMAGE;
    let dmg;
    if (!attackElement || !targetAttributes) {
        dmg = base;
    } else {
        const mult = computeElementMatchupMultiplier(attackElement, targetAttributes);
        dmg = Math.max(1, Math.floor(base * mult));
    }
    return applyKarateToDamage(dmg, karateMult);
}

export function computeQiBulletDamageWithCrit(attacker, target, rng = Math.random, dmgOptions = {}) {
    return computeDamageWithCrit(attacker, target, target.isDefending, rng, false, dmgOptions);
}

/** Lv N 氣功彈：首個指定格 + 附近最多 N-1 敵（距離近、方向一致優先） */
export function getQiBulletSplashTargets(primarySlot, level, units, casterSlot, slotToPos3D) {
    const lv = Math.max(1, Math.min(10, parseInt(level, 10) || 1));
    const out = [];
    const seen = new Set();

    const pushTarget = (slot, unit) => {
        if (!unit?.alive || out.length >= lv) return;
        const sid = unit.id ?? unit.unitId;
        if (seen.has(sid)) return;
        seen.add(sid);
        out.push({ slot, unit });
    };

    const primaryUnit = findUnitAtSlot(units, primarySlot);
    pushTarget(primarySlot, primaryUnit);
    if (out.length >= lv) return out;

    const primaryPos = primaryUnit?.pos3D || slotToPos3D?.(primarySlot);
    const casterPos = casterSlot ? slotToPos3D?.(casterSlot) : null;
    if (!primaryPos) return out;

    const candidates = [];
    for (const u of units || []) {
        if (!u?.alive || u.side !== 'red') continue;
        const sid = u.id ?? u.unitId;
        if (seen.has(sid)) continue;
        const slot = u.slotNumber;
        if (!slot || slot < SLOT_RED_START) continue;
        const pos = u.pos3D || slotToPos3D?.(slot);
        if (!pos) continue;

        let align = 0;
        if (casterPos) {
            const tx = primaryPos.x - casterPos.x;
            const tz = primaryPos.z - casterPos.z;
            const cx = pos.x - primaryPos.x;
            const cz = pos.z - primaryPos.z;
            const mag1 = Math.hypot(tx, tz) || 1;
            const mag2 = Math.hypot(cx, cz) || 1;
            align = mag2 > 0 ? (tx * cx + tz * cz) / (mag1 * mag2) : 0;
        }
        candidates.push({ unit: u, slot, dSq: dist3Sq(primaryPos, pos), align });
    }

    candidates.sort((a, b) => {
        if (a.dSq !== b.dSq) return a.dSq - b.dSq;
        return b.align - a.align;
    });

    for (const c of candidates) {
        if (out.length >= lv) break;
        pushTarget(c.slot, c.unit);
    }
    return out;
}

/** 鏡頭 |dz| > |dx| → 直排(column)，否則橫排(row) */
export function resolveGroupMagicAxis(cameraPos, lookTarget) {
    if (!cameraPos || !lookTarget) return 'row';
    const dx = (cameraPos.x ?? 0) - (lookTarget.x ?? 0);
    const dz = (cameraPos.z ?? 0) - (lookTarget.z ?? 0);
    return Math.abs(dz) > Math.abs(dx) ? 'column' : 'row';
}

/** 回傳 [主格, 旁格…]，角位最多 2 格 */
export function getGroupMagicSplashSlots(anchorSlot, axis) {
    const slot = Math.max(1, Math.min(40, parseInt(anchorSlot, 10) || 1));
    const blueEq = getBlueEquivalentSlot(slot);
    const col = (blueEq - 1) % BATTLE_LAYOUT_COLS;
    const rawRow = Math.floor((blueEq - 1) / BATTLE_LAYOUT_COLS);
    const sideOffset = slot <= 20 ? 0 : 20;
    const slots = [slot];

    if (axis === 'column') {
        if (rawRow > 0) slots.push(sideOffset + blueEq - BATTLE_LAYOUT_COLS);
        if (rawRow < BATTLE_LAYOUT_ROWS - 1) slots.push(sideOffset + blueEq + BATTLE_LAYOUT_COLS);
    } else {
        if (col > 0) slots.push(sideOffset + blueEq - 1);
        if (col < BATTLE_LAYOUT_COLS - 1) slots.push(sideOffset + blueEq + 1);
    }

    if (GROUP_MAGIC_CORNER_SLOTS.includes(slot)) return slots.slice(0, 2);
    return slots;
}

/** 群體魔法 splash 範圍內存活敵人數 */
export function countGroupMagicHits(anchorSlot, axis, units) {
    const splash = getGroupMagicSplashSlots(anchorSlot, axis);
    let count = 0;
    for (const s of splash) {
        const u = findUnitAtSlot(units, s);
        if (u?.alive) count++;
    }
    return count;
}

function dist3Sq(a, b) {
    const dx = (a?.x ?? 0) - (b?.x ?? 0);
    const dy = (a?.y ?? 0) - (b?.y ?? 0);
    const dz = (a?.z ?? 0) - (b?.z ?? 0);
    return dx * dx + dy * dy + dz * dz;
}

/**
 * 以點擊落點為中心，在附近紅格候選中選命中敵人最多者；同分取距離最近。
 * 半徑內無候選時 fallback 全場最近紅格。
 */
export function resolveBestGroupMagicAnchorNearPoint(point3D, axis, units, opts = {}) {
    const radius = opts.radius ?? GROUP_MAGIC_AIM_RADIUS;
    const slotToPos3D = opts.slotToPos3D;
    if (!point3D || typeof slotToPos3D !== 'function') return null;

    const radiusSq = radius * radius;
    const candidates = [];
    for (let slot = SLOT_RED_START; slot <= SLOT_RED_END; slot++) {
        const pos = slotToPos3D(slot);
        if (!pos) continue;
        const dSq = dist3Sq(point3D, pos);
        if (dSq <= radiusSq) {
            candidates.push({
                slot,
                dSq,
                hits: countGroupMagicHits(slot, axis, units),
            });
        }
    }

    if (!candidates.length) {
        const enemy = findNearestEnemySlot(point3D, units, slotToPos3D);
        if (enemy) return enemy;
        let nearest = null;
        let nearestDSq = Infinity;
        for (let slot = SLOT_RED_START; slot <= SLOT_RED_END; slot++) {
            const pos = slotToPos3D(slot);
            if (!pos) continue;
            const dSq = dist3Sq(point3D, pos);
            if (dSq < nearestDSq) {
                nearestDSq = dSq;
                nearest = slot;
            }
        }
        return nearest;
    }

    candidates.sort((a, b) => {
        if (b.hits !== a.hits) return b.hits - a.hits;
        return a.dSq - b.dSq;
    });
    const best = candidates[0];
    if (best.hits === 0) {
        return findNearestEnemySlot(point3D, units, slotToPos3D) ?? best.slot;
    }
    return best.slot;
}

/** 最近存活敵人所在格（相對 point3D 3D 距離） */
export function findNearestEnemySlot(point3D, units, slotToPos3D) {
    let bestSlot = null;
    let bestDSq = Infinity;
    const ref = point3D || { x: 0, y: 0, z: 0 };
    for (const u of units || []) {
        if (!u?.alive || u.side !== 'red' || (u.slotNumber ?? 0) < SLOT_RED_START) continue;
        const pos = u.pos3D || slotToPos3D?.(u.slotNumber);
        if (!pos) continue;
        const dSq = dist3Sq(ref, pos);
        if (dSq < bestDSq) {
            bestDSq = dSq;
            bestSlot = u.slotNumber;
        }
    }
    return bestSlot;
}

/** splash 打不到敵時，改以最近敵人格為主格 */
export function ensureGroupMagicAnchorHitsEnemies(anchorSlot, axis, units, point3D, slotToPos3D) {
    if (!anchorSlot) {
        return findNearestEnemySlot(point3D, units, slotToPos3D);
    }
    if (countGroupMagicHits(anchorSlot, axis, units) > 0) {
        return anchorSlot;
    }
    return findNearestEnemySlot(point3D, units, slotToPos3D) ?? anchorSlot;
}

/** 統一解析群體魔法主格（點擊 / hover / touch 共用） */
export function resolveGroupMagicTargetAnchor({ explicitSlot, point3D, axis, units, slotToPos3D, radius }) {
    let anchor = explicitSlot ?? null;
    if (!anchor && point3D) {
        anchor = resolveBestGroupMagicAnchorNearPoint(point3D, axis, units, { radius, slotToPos3D });
    }
    const before = anchor;
    anchor = ensureGroupMagicAnchorHitsEnemies(anchor, axis, units, point3D, slotToPos3D);
    return {
        anchorSlot: anchor,
        snappedToEnemy: !!anchor && anchor !== before,
    };
}

/** 群體治療 splash 範圍內存活友方數 */
export function countGroupHealHits(anchorSlot, axis, units) {
    const splash = getGroupMagicSplashSlots(anchorSlot, axis);
    let count = 0;
    for (const s of splash) {
        const u = findUnitAtSlot(units, s);
        if (u?.alive && u.side === 'blue' && (u.slotNumber ?? 0) <= SLOT_BLUE_END) count++;
    }
    return count;
}

export function resolveBestGroupHealAnchorNearPoint(point3D, axis, units, opts = {}) {
    const radius = opts.radius ?? GROUP_MAGIC_AIM_RADIUS;
    const slotToPos3D = opts.slotToPos3D;
    if (!point3D || typeof slotToPos3D !== 'function') return null;

    const radiusSq = radius * radius;
    const candidates = [];
    for (let slot = 1; slot <= SLOT_BLUE_END; slot++) {
        const pos = slotToPos3D(slot);
        if (!pos) continue;
        const dSq = dist3Sq(point3D, pos);
        if (dSq <= radiusSq) {
            candidates.push({
                slot,
                dSq,
                hits: countGroupHealHits(slot, axis, units),
            });
        }
    }

    if (!candidates.length) {
        const ally = findNearestAllySlot(point3D, units, slotToPos3D);
        if (ally) return ally;
        let nearest = null;
        let nearestDSq = Infinity;
        for (let slot = 1; slot <= SLOT_BLUE_END; slot++) {
            const pos = slotToPos3D(slot);
            if (!pos) continue;
            const dSq = dist3Sq(point3D, pos);
            if (dSq < nearestDSq) {
                nearestDSq = dSq;
                nearest = slot;
            }
        }
        return nearest;
    }

    candidates.sort((a, b) => {
        if (b.hits !== a.hits) return b.hits - a.hits;
        return a.dSq - b.dSq;
    });
    const best = candidates[0];
    if (best.hits === 0) {
        return findNearestAllySlot(point3D, units, slotToPos3D) ?? best.slot;
    }
    return best.slot;
}

/** 最近存活友方所在格（相對 point3D 3D 距離） */
export function findNearestAllySlot(point3D, units, slotToPos3D) {
    let bestSlot = null;
    let bestDSq = Infinity;
    const ref = point3D || { x: 0, y: 0, z: 0 };
    for (const u of units || []) {
        if (!u?.alive || u.side !== 'blue' || (u.slotNumber ?? 0) > SLOT_BLUE_END) continue;
        const pos = u.pos3D || slotToPos3D?.(u.slotNumber);
        if (!pos) continue;
        const dSq = dist3Sq(ref, pos);
        if (dSq < bestDSq) {
            bestDSq = dSq;
            bestSlot = u.slotNumber;
        }
    }
    return bestSlot;
}

export function ensureGroupHealAnchorHitsAllies(anchorSlot, axis, units, point3D, slotToPos3D) {
    if (!anchorSlot) {
        return findNearestAllySlot(point3D, units, slotToPos3D);
    }
    if (countGroupHealHits(anchorSlot, axis, units) > 0) {
        return anchorSlot;
    }
    return findNearestAllySlot(point3D, units, slotToPos3D) ?? anchorSlot;
}

/** 統一解析群體治療主格（點擊 / hover / touch 共用） */
export function resolveGroupHealTargetAnchor({ explicitSlot, point3D, axis, units, slotToPos3D, radius }) {
    let anchor = explicitSlot ?? null;
    if (!anchor && point3D) {
        anchor = resolveBestGroupHealAnchorNearPoint(point3D, axis, units, { radius, slotToPos3D });
    }
    const before = anchor;
    anchor = ensureGroupHealAnchorHitsAllies(anchor, axis, units, point3D, slotToPos3D);
    return {
        anchorSlot: anchor,
        snappedToAlly: !!anchor && anchor !== before,
    };
}

export function findUnitAtSlot(units, slotNumber) {
    const slot = parseInt(slotNumber, 10);
    if (!slot) return null;
    return (units || []).find(u => u.alive && u.slotNumber === slot) || null;
}

export function computeSkillPowerMult(powerMult, level) {
    // powerMult 可以係 0（固定傷害魔法）；唔可用 || 1，否則 0 會被當成 1
    const base = powerMult == null || !Number.isFinite(Number(powerMult))
        ? 1
        : Number(powerMult);
    return base * (1 + (Math.max(1, level) - 1) * 0.12);
}

export function computeSkillHitBonus(level, isMagic) {
    if (isMagic) return 0;
    return Math.min(18, (Math.max(1, level) - 1) * 2);
}

export function computeSkillHeal(level) {
    return 30 + Math.max(1, level) * 10;
}

export const RECOVER_BASE_MP = 15;
export const RECOVER_MP_PER_LEVEL = 15;
export const RECOVER_BASE_HEAL = 150;
export const RECOVER_HEAL_PER_LEVEL = 150;
export const RECOVER_TARGET_LEVEL_MULT = 3;
export const RECOVER_CHAR_EXP_PER_LEVEL_MULT = 2;

export function computeRecoverMpCost(skillLevel) {
    const lv = Math.max(1, skillLevel);
    return RECOVER_BASE_MP + (lv - 1) * RECOVER_MP_PER_LEVEL;
}

export function computeRecoverHeal(skillLevel, targetCharLevel) {
    const skLv = Math.max(1, skillLevel);
    const tgtLv = Math.max(1, targetCharLevel);
    return RECOVER_BASE_HEAL + (skLv - 1) * RECOVER_HEAL_PER_LEVEL + tgtLv * RECOVER_TARGET_LEVEL_MULT;
}

export function computeRecoverCharExp(casterCharLevel, useCount) {
    const uses = Math.max(0, useCount || 0);
    const lv = Math.max(1, casterCharLevel || 1);
    return uses * lv * RECOVER_CHAR_EXP_PER_LEVEL_MULT;
}

export function computeHealCharExpFromUses(casterCharLevel, skillUseCounts = {}) {
    const recoverUses = Math.max(0, skillUseCounts.ml_recover || 0);
    const groupHealUses = Math.max(0, skillUseCounts.ml_v2_group_heal || 0);
    const protectUses = Math.max(0, skillUseCounts.ml_v2_position_guard || 0);
    return computeRecoverCharExp(casterCharLevel, recoverUses + groupHealUses + protectUses);
}

export const GROUP_HEAL_BASE_MP = 20;
export const GROUP_HEAL_MP_STEP = 20;
export const GROUP_HEAL_SKILL_MULT = 110;
export const GROUP_HEAL_TARGET_LEVEL_MULT = 3;

export function computeGroupHealMpCost(skillLevel) {
    const lv = Math.max(1, skillLevel);
    return GROUP_HEAL_BASE_MP + (lv - 1) * GROUP_HEAL_MP_STEP;
}

export function computeGroupHealAmount(skillLevel, targetCharLevel) {
    const skLv = Math.max(1, skillLevel);
    const tgtLv = Math.max(1, targetCharLevel);
    return GROUP_HEAL_SKILL_MULT * skLv + tgtLv * GROUP_HEAL_TARGET_LEVEL_MULT;
}

export function computeRecoverFxScale(skillLevel) {
    const lv = Math.max(1, Math.min(10, skillLevel || 1));
    return 0.5 + (lv - 1) * 0.1;
}

export function computeMeditateMp(level) {
    return 20 + Math.max(1, level) * 5;
}

export function computeMpMasteryBonus(level, mpPerLevel) {
    return Math.max(0, mpPerLevel || 0) * Math.max(1, level || 1);
}

export function resolveMpMasteryPerLevel(skillKey, meta = null) {
    if (meta?.mpPerLevel) return meta.mpPerLevel;
    if (skillKey === 'life_magic_mastery') return MAGIC_MASTERY_MP_PER_LEVEL;
    return 0;
}

export function isMpMasterySkill(skillKey, meta = null) {
    if (meta?.skillKind === 'mp_mastery') return true;
    return skillKey === 'life_magic_mastery';
}

export function computeHpMasteryBonus(level, hpPerLevel) {
    return Math.max(0, hpPerLevel || 0) * Math.max(1, level || 1);
}

export function resolveHpMasteryPerLevel(skillKey, meta = null) {
    if (meta?.hpPerLevel) return meta.hpPerLevel;
    if (skillKey === 'life_stamina_mastery') return STAMINA_MASTERY_HP_PER_LEVEL;
    return 0;
}

export function isHpMasterySkill(skillKey, meta = null) {
    if (meta?.skillKind === 'hp_mastery') return true;
    return skillKey === 'life_stamina_mastery';
}

export function sumHpMasteryFromSkills(skills) {
    let sum = 0;
    for (const sk of skills || []) {
        const key = sk.skillKey || sk.skill_key;
        if (!isHpMasterySkill(key, sk.meta)) continue;
        sum += computeHpMasteryBonus(sk.level || 1, resolveHpMasteryPerLevel(key, sk.meta));
    }
    return sum;
}

export function isArmorMasterySkill(skillKey, meta = null) {
    if (meta?.skillKind === 'armor_mastery') return true;
    return skillKey === 'life_armor_mastery';
}

export function resolveArmorMasteryDefPerLevel(skillKey, meta = null) {
    if (meta?.defPerLevel) return meta.defPerLevel;
    if (skillKey === 'life_armor_mastery') return ARMOR_MASTERY_DEF_PER_LEVEL;
    return 0;
}

export function resolveArmorMasteryHpPerLevel(skillKey, meta = null) {
    if (meta?.hpPerLevel) return meta.hpPerLevel;
    if (skillKey === 'life_armor_mastery') return ARMOR_MASTERY_HP_PER_LEVEL;
    return 0;
}

export function computeArmorMasteryDefBonus(level, defPerLevel) {
    return Math.max(0, defPerLevel || 0) * Math.max(1, level || 1);
}

export function computeArmorMasteryHpBonus(level, hpPerLevel) {
    return Math.max(0, hpPerLevel || 0) * Math.max(1, level || 1);
}

export function sumArmorMasteryFromSkills(skills) {
    let def = 0;
    let hp = 0;
    for (const sk of skills || []) {
        const key = sk.skillKey || sk.skill_key;
        if (!isArmorMasterySkill(key, sk.meta)) continue;
        const lv = sk.level || 1;
        def += computeArmorMasteryDefBonus(lv, resolveArmorMasteryDefPerLevel(key, sk.meta));
        hp += computeArmorMasteryHpBonus(lv, resolveArmorMasteryHpPerLevel(key, sk.meta));
    }
    return { def, hp };
}

export function sumMpMasteryFromSkills(skills) {
    let sum = 0;
    for (const sk of skills || []) {
        const key = sk.skillKey || sk.skill_key;
        if (!isMpMasterySkill(key, sk.meta)) continue;
        sum += computeMpMasteryBonus(sk.level || 1, resolveMpMasteryPerLevel(key, sk.meta));
    }
    return sum;
}

export function computeMpRecoveryPercent(level) {
    const lv = Math.max(1, level || 1);
    return MP_RECOVERY_BASE_PCT + (lv - 1) * MP_RECOVERY_PCT_PER_LEVEL;
}

export function computeMpRecoveryAmount(maxMp, level) {
    const pct = computeMpRecoveryPercent(level);
    return Math.max(1, Math.floor(Math.max(1, maxMp) * pct / 100));
}

export function computeAppraiseMaxLevel(level) {
    return Math.max(1, level);
}

export function computeV2ComboHitCount(level) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    return lv + 1;
}

export function computeV2ComboHitDamage(attacker, target, level, rng = Math.random, dmgOptions = {}) {
    return computeV2ComboHitDamageWithCrit(attacker, target, level, rng, dmgOptions).dmg;
}

export function computeV2ComboHitDamageWithCrit(attacker, target, level, rng = Math.random, dmgOptions = {}) {
    const { dmg: base, isCrit } = computeDamageWithCrit(attacker, target, target.isDefending, rng, false, dmgOptions);
    return { dmg: Math.max(1, Math.floor(base * 0.7)), isCrit };
}

export function computeV2PowerSlashDamage(attacker, target, level, rng = Math.random, dmgOptions = {}) {
    return computeV2PowerSlashDamageWithCrit(attacker, target, level, rng, dmgOptions).dmg;
}

export function computeV2PowerSlashDamageWithCrit(attacker, target, level, rng = Math.random, dmgOptions = {}) {
    const { dmg: base, isCrit } = computeDamageWithCrit(attacker, target, target.isDefending, rng, false, dmgOptions);
    const lv = Math.max(1, level);
    const mult = 1.4 * (1 + (lv - 1) * 0.2);
    return { dmg: Math.max(1, Math.floor(base * mult)), isCrit };
}

/** 破防擊：僅對 isDefending 目標有效（由 rollV2ArmorBreakHit 判定）；命中時無視防禦減傷 */
export function computeV2ArmorBreakMult(level) {
    const lv = Math.max(1, parseInt(level, 10) || 1);
    return 1.4 + (lv - 1) * 0.2;
}

export function computeV2ArmorBreakDamage(attacker, target, level, rng = Math.random, dmgOptions = {}) {
    return computeV2ArmorBreakDamageWithCrit(attacker, target, level, rng, dmgOptions).dmg;
}

export function computeV2ArmorBreakDamageWithCrit(attacker, target, level, rng = Math.random, dmgOptions = {}) {
    const { dmg: base, isCrit } = computeDamageWithCrit(attacker, target, false, rng, false, dmgOptions);
    const mult = computeV2ArmorBreakMult(level);
    return { dmg: Math.max(1, Math.floor(base * mult)), isCrit };
}

export function rollV2ArmorBreakHit(defender) {
    return !!defender?.isDefending;
}

export function rollV2PowerSlashHit(attacker, defender, level, rng = Math.random) {
    const lv = Math.max(1, level);
    const penalty = 10 + (lv - 1) * 5;
    const rate = Math.min(MAX_HIT_RATE, Math.max(MIN_HIT_RATE,
        calcPhysicalHitRate(
            attacker.agi || 0,
            defender.agi || 0,
            getUnitEvadeBonus(defender),
            attacker.hitBonus || 0
        ) - penalty
    ));
    return rng() * 100 < rate;
}

/** 地 > 水 > 火 > 風 > 地 */
export const ELEMENT_BEATS = { earth: 'water', water: 'fire', fire: 'wind', wind: 'earth' };
export const PHYSICAL_ELEMENT_MAX = 10;
export const PHYSICAL_ELEMENT_FULL_BONUS = 0.30;

export function normalizeElementAttributes(attrs) {
    if (!attrs || typeof attrs !== 'object') {
        return { earth: 0, water: 0, fire: 0, wind: 0 };
    }
    return {
        earth: Number(attrs.earth) || 0,
        water: Number(attrs.water) || 0,
        fire: Number(attrs.fire) || 0,
        wind: Number(attrs.wind) || 0,
    };
}

export function elementBeatenBy(element) {
    for (const key of Object.keys(ELEMENT_BEATS)) {
        if (ELEMENT_BEATS[key] === element) return key;
    }
    return null;
}

/** 克制屬性每 1 級 +5% 傷害，被克制屬性每 1 級 -5% 傷害 */
export function computeElementMatchupMultiplier(attackElement, targetAttributes) {
    if (!attackElement || !ELEMENT_BEATS[attackElement]) return 1;
    const attrs = normalizeElementAttributes(targetAttributes);
    const advantagedElement = ELEMENT_BEATS[attackElement];
    const disadvantagedElement = elementBeatenBy(attackElement);
    const advLevel = attrs[advantagedElement] || 0;
    const disLevel = disadvantagedElement ? (attrs[disadvantagedElement] || 0) : 0;
    return Math.max(0.05, 1 + advLevel * 0.05 - disLevel * 0.05);
}

export function hasElementAdvantage(attackElement, targetAttributes) {
    return computeElementMatchupMultiplier(attackElement, targetAttributes) > 1;
}

export function computePhysicalElementAtkMultiplier(attackerAttributes, targetAttributes) {
    const atkAttrs = normalizeElementAttributes(attackerAttributes);
    const defAttrs = normalizeElementAttributes(targetAttributes);
    let bonus = 0;
    let penalty = 0;
    for (const attackElement of Object.keys(ELEMENT_BEATS)) {
        const beatenElement = ELEMENT_BEATS[attackElement];
        const atkLevel = Math.max(0, atkAttrs[attackElement] || 0);
        const targetBeatenLevel = Math.max(0, defAttrs[beatenElement] || 0);
        const defenderLevel = Math.max(0, defAttrs[attackElement] || 0);
        const atkBeatenLevel = Math.max(0, atkAttrs[beatenElement] || 0);
        bonus += (atkLevel / PHYSICAL_ELEMENT_MAX) * (targetBeatenLevel / PHYSICAL_ELEMENT_MAX) * PHYSICAL_ELEMENT_FULL_BONUS;
        penalty += (atkBeatenLevel / PHYSICAL_ELEMENT_MAX) * (defenderLevel / PHYSICAL_ELEMENT_MAX) * PHYSICAL_ELEMENT_FULL_BONUS;
    }
    return Math.max(0.05, 1 + bonus - penalty);
}

export function hasPhysicalElementAdvantage(attackerAttributes, targetAttributes) {
    return computePhysicalElementAtkMultiplier(attackerAttributes, targetAttributes) > 1;
}

export function boostAttackerAtkForPhysicalElement(attacker, target, options = {}) {
    const attackerHeroEle = options.attackerHeroEle ?? options.heroEle ?? null;
    const targetHeroEle = options.targetHeroEle ?? null;
    const attackerAttrs = getUnitElementAttributes(attacker, options.monsterDb || null, attackerHeroEle);
    const targetAttrs = getUnitElementAttributes(target, options.monsterDb || null, targetHeroEle);
    const mult = computePhysicalElementAtkMultiplier(attackerAttrs, targetAttrs);
    return { ...attacker, atk: Math.floor((attacker.atk || 0) * mult) };
}

function resolvePetMonsterKey(petId, monsterDb) {
    if (petId == null || !monsterDb) return null;
    const n = Number(petId);
    if (!Number.isFinite(n) || n <= 0) return null;
    const padded = String(Math.floor(n)).padStart(3, '0');
    const key = `monster_${padded}`;
    return monsterDb[key] ? key : null;
}

export function getUnitElementAttributes(unit, monsterDb = null, heroEle = null) {
    if (unit?.attributes) return normalizeElementAttributes(unit.attributes);
    const key = unit?.monsterKey;
    if (key && monsterDb?.[key]?.attributes) {
        return normalizeElementAttributes(monsterDb[key].attributes);
    }
    const petKey = resolvePetMonsterKey(unit?.petMonsterId ?? unit?.pet_id, monsterDb);
    if (petKey && monsterDb[petKey]?.attributes) {
        return normalizeElementAttributes(monsterDb[petKey].attributes);
    }
    if (unit?.isHero && heroEle) return normalizeElementAttributes(heroEle);
    if (unit?.ele) return normalizeElementAttributes(unit.ele);
    return { earth: 0, water: 0, fire: 0, wind: 0 };
}

export function computeV2MagicDamage(level, attackElement = null, targetAttributes = null, karateMult = 1) {
    const base = Math.max(100, Math.max(1, level) * 100);
    let dmg;
    if (!attackElement || !targetAttributes) {
        dmg = base;
    } else {
        const mult = computeElementMatchupMultiplier(attackElement, targetAttributes);
        dmg = Math.max(1, Math.floor(base * mult));
    }
    return applyKarateToDamage(dmg, karateMult);
}

export const MASTERY_ATK_PER_LEVEL = 20;
export const MAGIC_MASTERY_MP_PER_LEVEL = 150;
export const STAMINA_MASTERY_HP_PER_LEVEL = 70;
export const ARMOR_MASTERY_DEF_PER_LEVEL = 5;
export const ARMOR_MASTERY_HP_PER_LEVEL = 30;
export const MP_RECOVERY_BASE_PCT = 10;
export const MP_RECOVERY_PCT_PER_LEVEL = 4;
export const MP_RECOVERY_COOLDOWN_MS = 5 * 60 * 1000;

export function computeMasteryAtkBonus(level) {
    return MASTERY_ATK_PER_LEVEL * Math.max(1, level || 1);
}

export function isWeaponMasterySkill(skillKey, meta = null) {
    if (meta?.skillKind === 'weapon_mastery') return true;
    return typeof skillKey === 'string' && /^life_(sword|axe|spear|bow)_mastery$/.test(skillKey);
}

/** skills: get-skills 回傳陣列，或 socket.data.skills */
export function sumMasteryAtkFromSkills(skills) {
    let sum = 0;
    for (const sk of skills || []) {
        const key = sk.skillKey || sk.skill_key;
        if (!isWeaponMasterySkill(key, sk.meta)) continue;
        sum += computeMasteryAtkBonus(sk.level || 1);
    }
    return sum;
}

export const REFINEMENT_BASE_PCT = 10;
export const REFINEMENT_PCT_PER_LEVEL = 5;
export const BP_REFINEMENT_PER_LEVEL = 5;

export function computeRefinementPctBonus(level, basePct = REFINEMENT_BASE_PCT, pctPerLevel = REFINEMENT_PCT_PER_LEVEL) {
    const lv = Math.max(1, level || 1);
    return basePct + (lv - 1) * pctPerLevel;
}

function resolveRefinementMeta(sk) {
    const meta = sk.meta || sk;
    return {
        basePct: meta.basePct ?? REFINEMENT_BASE_PCT,
        pctPerLevel: meta.pctPerLevel ?? REFINEMENT_PCT_PER_LEVEL,
    };
}

export function sumHitRefinementFromSkills(skills) {
    let sum = 0;
    for (const sk of skills || []) {
        const meta = sk.meta || {};
        if (meta.skillKind !== 'hit_refinement') continue;
        const { basePct, pctPerLevel } = resolveRefinementMeta(sk);
        sum += computeRefinementPctBonus(sk.level || 1, basePct, pctPerLevel);
    }
    return sum;
}

export function sumEvadeRefinementFromSkills(skills) {
    let sum = 0;
    for (const sk of skills || []) {
        const meta = sk.meta || {};
        if (meta.skillKind !== 'evade_refinement') continue;
        const { basePct, pctPerLevel } = resolveRefinementMeta(sk);
        sum += computeRefinementPctBonus(sk.level || 1, basePct, pctPerLevel);
    }
    return sum;
}

export function sumCritRefinementFromSkills(skills) {
    let sum = 0;
    for (const sk of skills || []) {
        const meta = sk.meta || {};
        if (meta.skillKind !== 'crit_refinement') continue;
        const { basePct, pctPerLevel } = resolveRefinementMeta(sk);
        sum += computeRefinementPctBonus(sk.level || 1, basePct, pctPerLevel);
    }
    return sum;
}

export function sumCtrRefinementFromSkills(skills) {
    let sum = 0;
    for (const sk of skills || []) {
        const meta = sk.meta || {};
        if (meta.skillKind !== 'ctr_refinement') continue;
        const { basePct, pctPerLevel } = resolveRefinementMeta(sk);
        sum += computeRefinementPctBonus(sk.level || 1, basePct, pctPerLevel);
    }
    return sum;
}

export function applyBpRefinementToBP(bp, skills) {
    const out = { vit: 0, str: 0, tgh: 0, agi: 0, mag: 0, ...bp };
    for (const sk of skills || []) {
        const meta = sk.meta || {};
        if (meta.skillKind !== 'bp_refinement' || !meta.bpStat) continue;
        const perLevel = meta.bpPerLevel ?? BP_REFINEMENT_PER_LEVEL;
        out[meta.bpStat] = (out[meta.bpStat] || 0) + perLevel * Math.max(1, sk.level || 1);
    }
    return out;
}

export function applyRefinementBonusesToUnit(unit, skills) {
    if (!unit) return unit;
    unit.hitBonus = (Number(unit.hitBonus) || 0) + sumHitRefinementFromSkills(skills);
    unit.evadeBonus = (Number(unit.evadeBonus) || 0) + sumEvadeRefinementFromSkills(skills);
    unit.critBonus = (Number(unit.critBonus) || 0) + sumCritRefinementFromSkills(skills);
    unit.ctrBonus = (Number(unit.ctrBonus) || 0) + sumCtrRefinementFromSkills(skills);
    return unit;
}

export function parsePetRefinementSkillsFromCommands(aiCommands, skillMetaResolver = null) {
    const out = [];
    for (const cmd of aiCommands || []) {
        const parsed = parsePetSkillCommand(cmd);
        if (!parsed) continue;
        const meta = skillMetaResolver ? skillMetaResolver(parsed.skillKey) : null;
        if (!isPetRefinementSkillMeta(meta)) continue;
        out.push({ skillKey: parsed.skillKey, level: parsed.level, meta });
    }
    return out;
}

export function buildPetCombatFromPet(pet, skillMetaResolver = null) {
    const baseBP = calcPetBP(pet);
    const refinementSkills = parsePetRefinementSkillsFromCommands(pet?.ai_commands, skillMetaResolver);
    const bpBonus = { vit: 0, str: 0, tgh: 0, agi: 0, mag: 0 };
    for (const sk of refinementSkills) {
        const meta = sk.meta || {};
        if (meta.skillKind === 'bp_refinement' && meta.bpStat) {
            const perLevel = meta.bpPerLevel ?? BP_REFINEMENT_PER_LEVEL;
            bpBonus[meta.bpStat] = (bpBonus[meta.bpStat] || 0) + perLevel * Math.max(1, sk.level || 1);
        }
    }
    const refinedBP = applyBpRefinementToBP(baseBP, refinementSkills);
    const baseStats = calcStatsFromBP(baseBP);
    const refinedStats = calcStatsFromBP(refinedBP);
    const scale = pet?.scale ?? pet?.renderScale ?? 1;
    const stats = applySizeStatBonus(baseStats, refinedStats, scale);
    const pctBonus = {
        hit: sumHitRefinementFromSkills(refinementSkills),
        evade: sumEvadeRefinementFromSkills(refinementSkills),
        crit: sumCritRefinementFromSkills(refinementSkills),
        ctr: sumCtrRefinementFromSkills(refinementSkills),
    };
    const statDelta = {
        atk: stats.atk - baseStats.atk,
        def: stats.def - baseStats.def,
        agi: stats.agi - baseStats.agi,
        hp: stats.hp - baseStats.hp,
        mp: stats.mp - baseStats.mp,
    };
    return { baseBP, refinedBP, baseStats, stats, bpBonus, pctBonus, statDelta, refinementSkills, scale: normalizePetScale(scale, 1) };
}

export function buildPetBattleUnitStats(pet, skillMetaResolver = null) {
    const pack = buildPetCombatFromPet(pet, skillMetaResolver);
    const unitLike = {
        atk: pack.stats.atk,
        def: pack.stats.def,
        agi: pack.stats.agi,
        hp: pack.stats.hp,
        mp: pack.stats.mp,
        maxHp: pack.stats.hp,
        maxMp: pack.stats.mp,
        hitBonus: 0,
        evadeBonus: 0,
        critBonus: 0,
        ctrBonus: 0,
    };
    applyRefinementBonusesToUnit(unitLike, pack.refinementSkills);
    return { ...pack, unitLike };
}

export function calcHeroStatsFromBP(bp, masteryBonuses = 0) {
    const stats = calcStatsFromBP(bp);
    const atkBonus = typeof masteryBonuses === 'object' && masteryBonuses !== null && !Array.isArray(masteryBonuses)
        ? (masteryBonuses.atk || 0)
        : (typeof masteryBonuses === 'number' ? masteryBonuses : 0);
    const mpBonus = typeof masteryBonuses === 'object' && masteryBonuses !== null && !Array.isArray(masteryBonuses)
        ? (masteryBonuses.mp || 0) : 0;
    const hpBonus = typeof masteryBonuses === 'object' && masteryBonuses !== null && !Array.isArray(masteryBonuses)
        ? (masteryBonuses.hp || 0) : 0;
    const defBonus = typeof masteryBonuses === 'object' && masteryBonuses !== null && !Array.isArray(masteryBonuses)
        ? (masteryBonuses.def || 0) : 0;
    if (atkBonus > 0) stats.atk += atkBonus;
    if (mpBonus > 0) stats.mp += mpBonus;
    if (hpBonus > 0) stats.hp += hpBonus;
    if (defBonus > 0) stats.def += defBonus;
    return stats;
}

export function buildSkillComputedStats(meta, level) {
    if (!meta) return {};
    const mpCost = computeSkillMpCost(meta.baseMp, level, meta);
    const lv = Math.max(1, level);
    if (meta.skillKind === 'weapon_mastery') {
        return { atkBonus: computeMasteryAtkBonus(lv) };
    }
    if (meta.skillKind === 'mp_mastery') {
        const mpPerLevel = resolveMpMasteryPerLevel(meta.skillKey, meta);
        return { mpBonus: computeMpMasteryBonus(lv, mpPerLevel), mpPerLevel };
    }
    if (meta.skillKind === 'hp_mastery') {
        const hpPerLevel = resolveHpMasteryPerLevel(meta.skillKey, meta);
        return { hpBonus: computeHpMasteryBonus(lv, hpPerLevel), hpPerLevel };
    }
    if (meta.skillKind === 'armor_mastery') {
        const defPerLevel = resolveArmorMasteryDefPerLevel(meta.skillKey, meta);
        const hpPerLevel = resolveArmorMasteryHpPerLevel(meta.skillKey, meta);
        return {
            defBonus: computeArmorMasteryDefBonus(lv, defPerLevel),
            hpBonus: computeArmorMasteryHpBonus(lv, hpPerLevel),
            defPerLevel,
            hpPerLevel,
        };
    }
    if (meta.skillKind === 'hit_refinement') {
        const pct = computeRefinementPctBonus(lv, meta.basePct, meta.pctPerLevel);
        return { hitPct: pct, refinementPct: pct };
    }
    if (meta.skillKind === 'evade_refinement') {
        const pct = computeRefinementPctBonus(lv, meta.basePct, meta.pctPerLevel);
        return { evadePct: pct, refinementPct: pct };
    }
    if (meta.skillKind === 'crit_refinement') {
        const pct = computeRefinementPctBonus(lv, meta.basePct, meta.pctPerLevel);
        return { critPct: pct, refinementPct: pct };
    }
    if (meta.skillKind === 'ctr_refinement') {
        const pct = computeRefinementPctBonus(lv, meta.basePct, meta.pctPerLevel);
        return { ctrPct: pct, refinementPct: pct };
    }
    if (meta.skillKind === 'bp_refinement') {
        const perLevel = meta.bpPerLevel ?? BP_REFINEMENT_PER_LEVEL;
        return { bpBonus: perLevel * lv, bpStat: meta.bpStat, bpPerLevel: perLevel };
    }
    if (meta.skillKind === 'mp_recovery') {
        return {
            mpCost: 0,
            recoveryPct: computeMpRecoveryPercent(lv),
            cooldownMs: MP_RECOVERY_COOLDOWN_MS,
        };
    }
    if (meta.skillKind === 'meditate') {
        return {
            mpCost: 0,
            meditateMp: computeMeditateMp(lv),
            cooldownMs: MP_RECOVERY_COOLDOWN_MS,
        };
    }
    if (meta.skillKind === 'dark_ritual') {
        return { mpCost: 10, darkRitualHint: '原地遇敵（map004）' };
    }
    if (meta.skillKind === 'gather_wood') {
        return { mpCost: 5, gatherHint: 'map004 伐木採集' };
    }
    if (meta.skillKind === 'gather_ore') {
        return { mpCost: 5, gatherHint: 'map004 挖礦採集' };
    }
    if (meta.skillKind === 'gather_thread') {
        return { mpCost: 5, gatherHint: 'map004 採線採集' };
    }
    if (meta.skillKind === 'gather_fur') {
        return { mpCost: 5, gatherHint: 'map004 獵皮採集' };
    }
    if (meta.skillKind === 'weapon_craft') {
        return { craftHint: '木礦鍛造 · 開啟後選等級' };
    }
    if (meta.skillKind === 'armor_craft') {
        return { craftHint: '線皮製作 · 開啟後選等級' };
    }
    if (meta.skillKind === 'pet_affinity') {
        const expMult = 1.5 + (lv - 1) * 0.2;
        return { petExpMult: Number(expMult.toFixed(2)), passiveHint: '出戰寵物戰鬥EXP提升' };
    }
    if (meta.skillKind === 'beast_king') {
        const unlockedSlots = [3];
        if (lv >= 1) unlockedSlots.push(4);
        if (lv >= 2) unlockedSlots.push(2);
        if (lv >= 3) unlockedSlots.push(5);
        if (lv >= 4) unlockedSlots.push(1);
        return { unlockedPetSlots: unlockedSlots, maxDeployPets: unlockedSlots.length, passiveHint: '配置多寵出戰（組隊失效）' };
    }
    if (meta.skillKind === 'pet_summon') {
        return { mpCost: 20, summonTokenCost: 20, summonExpBase: 20, summonExpStep: 5, summonExpMin: 5 };
    }
    if (meta.skillKind === 'v2_combo') {
        return {
            mpCost,
            powerPct: 70,
            hitCount: computeV2ComboHitCount(lv),
            hitBonus: 0,
            mpPerLevel: V2_TECHNIQUE_MP_STEP,
        };
    }
    if (meta.skillKind === 'v2_power_slash') {
        const powerPct = Math.round(1.4 * (1 + (lv - 1) * 0.2) * 100);
        const hitPenalty = 10 + (lv - 1) * 5;
        return { mpCost, powerPct, hitPenalty, hitBonus: -hitPenalty, mpPerLevel: V2_TECHNIQUE_MP_STEP };
    }
    if (meta.skillKind === 'v2_armor_break') {
        const powerPct = Math.round(computeV2ArmorBreakMult(lv) * 100);
        return { mpCost, powerPct, armorBreakOnly: true, mpPerLevel: V2_TECHNIQUE_MP_STEP };
    }
    if (meta.skillKind === 'v2_counter_stance') {
        const counterPct = computeV2CounterStanceCounterBonus(lv);
        const counterPowerPct = Math.round(computeV2CounterStanceAtkMult(lv) * 100);
        return {
            mpCost,
            counterBonusPct: counterPct,
            counterPowerPct,
            stanceDuration: computeV2CounterStanceDuration(lv),
            mpPerLevel: V2_TECHNIQUE_MP_STEP,
        };
    }
    if (meta.skillKind === 'v2_flash_strike') {
        return {
            mpCost,
            evadeBonusPct: computeV2FlashStrikeEvadeBonus(lv),
            stanceDuration: computeV2FlashStrikeDuration(lv),
            powerPct: 100,
            mpPerLevel: V2_TECHNIQUE_MP_STEP,
        };
    }
    if (meta.skillKind === 'v2_position_guard') {
        return {
            mpCost,
            protectCharges: computeV2PositionGuardCharges(lv),
            mpPerLevel: V2_TECHNIQUE_MP_STEP,
        };
    }
    if (meta.skillKind === 'v2_mercy_strike') {
        return {
            mpCost: computeV2MercyStrikeMpCost(lv),
            mercyHint: '致命一擊保留 1 HP',
            mpPerLevel: -1,
        };
    }
    if (meta.skillKind === 'v2_qi_bullet') {
        return {
            mpCost,
            maxTargets: lv,
            powerPct: 100,
            mpPerLevel: V2_TECHNIQUE_MP_STEP,
        };
    }
    if (meta.skillKind === 'karate_mastery') {
        const pct = computeKarateBoostPct(lv);
        return { karateBoostPct: pct, passiveHint: `空手全傷害 +${pct}%` };
    }
    if (meta.skillKind === 'v2_magic') {
        return { mpCost, fixedDamage: computeV2MagicDamage(lv), hitBonus: 0, mpPerLevel: V2_MAGIC_MP_STEP };
    }
    if (meta.skillKind === 'v2_group_magic') {
        return {
            mpCost,
            fixedDamage: computeV2GroupMagicDamage(lv),
            hitBonus: 0,
            mpPerLevel: V2_GROUP_MAGIC_MP_STEP,
        };
    }
    if (meta.skillKind === 'v2_group_heal') {
        return {
            mpCost,
            healHint: `${GROUP_HEAL_SKILL_MULT}×技能Lv + 目標Lv×${GROUP_HEAL_TARGET_LEVEL_MULT}`,
            mpPerLevel: GROUP_HEAL_MP_STEP,
        };
    }
    if (meta.skillKind === 'v2_heal') {
        return {
            mpCost,
            healHint: `${RECOVER_BASE_HEAL}×技能Lv + 目標Lv×${RECOVER_TARGET_LEVEL_MULT}`,
            mpPerLevel: RECOVER_MP_PER_LEVEL,
            healPerLevel: RECOVER_HEAL_PER_LEVEL,
        };
    }
    const powerPct = Math.round(computeSkillPowerMult(meta.powerMult, level) * 100);
    return {
        mpCost,
        powerPct,
        healAmount: meta.isHeal ? computeSkillHeal(level) : null,
        appraiseMaxLvl: meta.skillKey === 'life_appraise' ? computeAppraiseMaxLevel(level) : null,
        meditateMp: meta.skillKind === 'meditate' ? computeMeditateMp(level) : null,
        hitBonus: computeSkillHitBonus(level, meta.isMagic),
    };
}

export function computeSkillDamage(attacker, target, skillMeta, level, rng = Math.random, dmgOptions = {}) {
    if (!skillMeta || skillMeta.isHeal) return 0;
    let dmg = 0;
    // 固定傷害魔法唔走 ATK 公式（避免 powerMult=0 被誤當 1）
    if (skillMeta.skillKind === 'v2_magic') {
        dmg = computeV2MagicDamage(
            level,
            skillMeta.element || null,
            getUnitElementAttributes(target, dmgOptions?.monsterDb || null, dmgOptions?.targetHeroEle),
            dmgOptions?.karateMult || 1,
        );
    } else if (skillMeta.skillKind === 'v2_group_magic') {
        dmg = computeV2GroupMagicDamage(
            level,
            skillMeta.element || null,
            getUnitElementAttributes(target, dmgOptions?.monsterDb || null, dmgOptions?.targetHeroEle),
            dmgOptions?.karateMult || 1,
        );
    } else {
        const mergedOptions = skillMeta.isMagic ? { ...dmgOptions, skipPhysicalElement: true } : dmgOptions;
        const base = computeDamage(attacker, target, target.isDefending, rng, mergedOptions);
        dmg = Math.max(1, Math.floor(base * computeSkillPowerMult(skillMeta.powerMult, level)));
    }
    // 魔法精修：所有傷害型魔法（含三連每段）加 flat
    if (skillMeta.isMagic && !skillMeta.isHeal) {
        dmg += getMagicRefinementFlatBonus(attacker);
    }
    return Math.max(0, Math.floor(dmg));
}

export function rollSkillHit(attacker, defender, skillMeta, level, rng = Math.random) {
    if (skillMeta?.isMagic || skillMeta?.isHeal) return true;
    const bonus = computeSkillHitBonus(level, false);
    const rate = Math.min(MAX_HIT_RATE, Math.max(MIN_HIT_RATE,
        calcPhysicalHitRate(
            attacker.agi || 0,
            defender.agi || 0,
            getUnitEvadeBonus(defender),
            attacker.hitBonus || 0
        ) + bonus
    ));
    return rng() * 100 < rate;
}

export class BattleEngine {
    calcStats(bp) {
        return calcStatsFromBP(bp);
    }

    calcHeroStats(bp, skillsOrMasteryBonus) {
        if (Array.isArray(skillsOrMasteryBonus)) {
            const effectiveBp = applyBpRefinementToBP(bp, skillsOrMasteryBonus);
            const armorMastery = sumArmorMasteryFromSkills(skillsOrMasteryBonus);
            return calcHeroStatsFromBP(effectiveBp, {
                atk: sumMasteryAtkFromSkills(skillsOrMasteryBonus),
                mp: sumMpMasteryFromSkills(skillsOrMasteryBonus),
                hp: sumHpMasteryFromSkills(skillsOrMasteryBonus) + armorMastery.hp,
                def: armorMastery.def,
            });
        }
        if (typeof skillsOrMasteryBonus === 'number') {
            return calcHeroStatsFromBP(bp, skillsOrMasteryBonus);
        }
        return calcHeroStatsFromBP(bp, skillsOrMasteryBonus || 0);
    }

    calcStatsFull(bp) {
        const s = this.calcStats(bp);
        return { ...s, maxHp: s.hp, maxMp: s.mp, curHp: s.hp };
    }
}
