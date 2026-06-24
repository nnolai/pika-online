// battle/BattleEngine.js — 戰鬥公式、站位規則、傷害計算（client + server 共用）

export const KILL_EXP_PER_MONSTER = 5;
export const FLEE_SUCCESS_RATE = 0.80;
export const PARTY_HERO_SLOTS = [3, 4, 2, 5, 1];
export const SLOT_RED_START = 21;
export const BATTLE_LAYOUT_COLS = 5;
export const BATTLE_LAYOUT_ROWS = 4;
/** 前 N 排（0=最前）攻擊敵方時可無視同列前排掩護，直擊後排 */
export const FRONT_ROW_BYPASS_DEPTH = 2;

export function partyPetSlot(heroSlot) {
    return heroSlot + 5;
}

export function resolveQuantity(quantity) {
    if (Array.isArray(quantity)) {
        const [min, max] = quantity;
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
    return quantity || 1;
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

export function canBypassColumnBlock(attacker, target) {
    if (!attacker || attacker.side === target.side) return false;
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

/** 物理命中率（%）：75 + (攻方AGI − 守方AGI) × 0.7，封 5～95 */
export function calcPhysicalHitRate(attackerAgi, defenderAgi) {
    const diff = (attackerAgi || 0) - (defenderAgi || 0);
    return Math.max(5, Math.min(95, Math.floor(75 + diff * 0.7)));
}

/** 物理迴避率（%）：100 − 命中率 */
export function calcPhysicalEvadeRate(attackerAgi, defenderAgi) {
    return 100 - calcPhysicalHitRate(attackerAgi, defenderAgi);
}

/** 物理普攻命中判定；魔法 isMagic=true、守方 isDefending 防禦中 → 100% 必中 */
export function rollPhysicalHit(attacker, defender, rng = Math.random, isMagic = false) {
    if (isMagic || defender.isDefending) return true;
    const rate = calcPhysicalHitRate(attacker.agi || 0, defender.agi || 0);
    return rng() * 100 < rate;
}

export function computeDamage(attacker, target, isDefending, rng = Math.random) {
    const minDmg = Math.max(1, Math.floor((attacker.atk || 0) * 0.1));
    let baseDamage;
    if (target.def > attacker.atk) baseDamage = attacker.atk * 0.1;
    else baseDamage = (attacker.atk - target.def * 0.75) + (attacker.atk * 0.15);
    let finalDamage = baseDamage * (0.9 + rng() * 0.2);
    let dmg = Math.max(minDmg, Math.floor(finalDamage));
    if (isDefending) dmg = Math.max(minDmg, Math.floor(dmg * (1 - (0.50 + rng() * 0.49))));
    return dmg;
}

export function calcMonsterBP(monsterBase, level) {
    const totalBP = 40 + (level - 1) * 5;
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
    const totalBP = 40 + (petLevel - 1) * 5;
    const growthRates = pet.bp || { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 };
    const sumOfRates = Object.values(growthRates).reduce((a, b) => a + b, 0) || 1;
    const absoluteBP = {};
    for (const stat in growthRates) {
        absoluteBP[stat] = (totalBP * growthRates[stat]) / sumOfRates;
    }
    return absoluteBP;
}

export function resolvePersistentStats(bp, storedHp, storedMp) {
    const { hp: maxHp, mp: maxMp } = calcStatsFromBP(bp);
    return {
        maxHp,
        maxMp,
        hp: Math.max(0, Math.min(storedHp ?? maxHp, maxHp)),
        mp: Math.max(0, Math.min(storedMp ?? maxMp, maxMp)),
    };
}

/** 依 MonsterDB.drops 擲掉落（rate=1 必掉） */
export function rollMonsterDrops(monsterKey, monsterDb, rng = Math.random) {
    const monster = monsterDb?.[monsterKey];
    if (!monster?.drops?.length) return [];
    const out = [];
    for (const d of monster.drops) {
        if ((d.rate ?? 1) >= 1 || rng() < d.rate) {
            out.push({ itemId: d.itemId, qty: d.qty ?? 1 });
        }
    }
    return out;
}

export function expThreshold(level, { isPet = false } = {}) {
    if (level <= 0) return 0;
    const hero = Math.pow(level, 4);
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

export function resolvePetMonsterId(raw) {
    if (raw == null) return 1;
    const s = String(raw);
    if (s.includes('_')) return parseInt(s.split('_')[1], 10) || 1;
    return parseInt(s, 10) || 1;
}

export function buildPetAiCommand(petUnit, enemies, units, rng = Math.random) {
    const cmds = petUnit.ai_commands;
    if (!cmds || cmds.length === 0) return { type: 'skip' };
    const command = cmds[Math.floor(rng() * cmds.length)];
    switch (command) {
        case 'attack':
        case 'force_attack': {
            const target = pickAttackTarget(petUnit, enemies, units, rng);
            return target ? { type: 'attack', targetId: target.unitId } : { type: 'skip' };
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
    if (meta?.skillKind === 'v2_combo' || meta?.skillKind === 'v2_power_slash') {
        return computeV2TechniqueMpCost(level);
    }
    if (!baseMp) return 0;
    const mult = Math.max(0.5, 1 - (Math.max(1, level) - 1) * 0.05);
    return Math.max(1, Math.floor(baseMp * mult));
}

export function computeV2TechniqueMpCost(level) {
    const lv = Math.max(1, level);
    return 10 * lv;
}

export function computeSkillPowerMult(powerMult, level) {
    return (powerMult || 1) * (1 + (Math.max(1, level) - 1) * 0.12);
}

export function computeSkillHitBonus(level, isMagic) {
    if (isMagic) return 0;
    return Math.min(18, (Math.max(1, level) - 1) * 2);
}

export function computeSkillHeal(level) {
    return 30 + Math.max(1, level) * 10;
}

export function computeMeditateMp(level) {
    return 20 + Math.max(1, level) * 5;
}

export function computeAppraiseMaxLevel(level) {
    return Math.max(1, level);
}

export function computeV2ComboHitCount(level) {
    return 1 + Math.max(1, level);
}

export function computeV2ComboHitDamage(attacker, target, level, rng = Math.random) {
    const base = computeDamage(attacker, target, target.isDefending, rng);
    return Math.max(1, Math.floor(base * 0.7));
}

export function computeV2PowerSlashDamage(attacker, target, level, rng = Math.random) {
    const base = computeDamage(attacker, target, target.isDefending, rng);
    const lv = Math.max(1, level);
    const mult = 1.4 * (1 + (lv - 1) * 0.2);
    return Math.max(1, Math.floor(base * mult));
}

export function rollV2PowerSlashHit(attacker, defender, level, rng = Math.random) {
    const lv = Math.max(1, level);
    const penalty = 10 + (lv - 1) * 5;
    const rate = Math.min(95, Math.max(5, calcPhysicalHitRate(attacker.agi || 0, defender.agi || 0) - penalty));
    return rng() * 100 < rate;
}

/** 地 > 水 > 火 > 風 > 地 */
export const ELEMENT_BEATS = { earth: 'water', water: 'fire', fire: 'wind', wind: 'earth' };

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

export function getUnitElementAttributes(unit, monsterDb = null) {
    if (unit?.attributes) return normalizeElementAttributes(unit.attributes);
    const key = unit?.monsterKey;
    if (key && monsterDb?.[key]?.attributes) {
        return normalizeElementAttributes(monsterDb[key].attributes);
    }
    return { earth: 0, water: 0, fire: 0, wind: 0 };
}

export function computeV2MagicDamage(level, attackElement = null, targetAttributes = null) {
    const base = Math.max(100, Math.max(1, level) * 100);
    if (!attackElement || !targetAttributes) return base;
    const mult = computeElementMatchupMultiplier(attackElement, targetAttributes);
    return Math.max(1, Math.floor(base * mult));
}

export function buildSkillComputedStats(meta, level) {
    if (!meta) return {};
    const mpCost = computeSkillMpCost(meta.baseMp, level, meta);
    const lv = Math.max(1, level);
    if (meta.skillKind === 'v2_combo') {
        return {
            mpCost,
            powerPct: 70,
            hitCount: computeV2ComboHitCount(lv),
            hitBonus: 0,
            mpPerLevel: 10,
        };
    }
    if (meta.skillKind === 'v2_power_slash') {
        const powerPct = Math.round(1.4 * (1 + (lv - 1) * 0.2) * 100);
        const hitPenalty = 10 + (lv - 1) * 5;
        return { mpCost, powerPct, hitPenalty, hitBonus: -hitPenalty, mpPerLevel: 10 };
    }
    if (meta.skillKind === 'v2_magic') {
        return { mpCost, fixedDamage: computeV2MagicDamage(lv), hitBonus: 0 };
    }
    const powerPct = Math.round(computeSkillPowerMult(meta.powerMult, level) * 100);
    return {
        mpCost,
        powerPct,
        healAmount: meta.isHeal ? computeSkillHeal(level) : null,
        appraiseMaxLvl: meta.skillKey === 'life_appraise' ? computeAppraiseMaxLevel(level) : null,
        meditateMp: meta.skillKey === 'life_meditate' ? computeMeditateMp(level) : null,
        hitBonus: computeSkillHitBonus(level, meta.isMagic),
    };
}

export function computeSkillDamage(attacker, target, skillMeta, level, rng = Math.random) {
    if (!skillMeta || skillMeta.isHeal) return 0;
    const base = computeDamage(attacker, target, target.isDefending, rng);
    return Math.max(1, Math.floor(base * computeSkillPowerMult(skillMeta.powerMult, level)));
}

export function rollSkillHit(attacker, defender, skillMeta, level, rng = Math.random) {
    if (skillMeta?.isMagic || skillMeta?.isHeal) return true;
    const bonus = computeSkillHitBonus(level, false);
    const rate = Math.min(95, calcPhysicalHitRate(attacker.agi || 0, defender.agi || 0) + bonus);
    return rng() * 100 < rate;
}

export class BattleEngine {
    calcStats(bp) {
        return calcStatsFromBP(bp);
    }

    calcStatsFull(bp) {
        const s = this.calcStats(bp);
        return { ...s, maxHp: s.hp, maxMp: s.mp, curHp: s.hp };
    }
}
