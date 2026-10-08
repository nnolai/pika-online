// battle/main.js
// v47.2: 40 格連號站位 (1-40)、緊湊戰場、主角 3 號 / 寵物 8 號
// 🌟 拍檔終極修復版：完美召喚所有角色/寵物/敵人！每回合自動重播 9幕環繞動畫 ＋ 一 Touch 立刻煞停操控！
// 🌟 萬能拍檔粒子特效聯調版：點擊攻擊鍵播 7 幕選敵鏡頭，出手時衝到敵人正前方並在 3D 坐標觸發 2D 粒子與跳字！

import { BattleRenderer3D, BATTLE_VISUAL_SCALE } from './BattleRenderer3D.js';
import { toast as battleToast } from '../modules/ui_feedback.js';
import { injectTutorialAllies, pushTutorialGuideHealCommand } from '../modules/tutorial/tutorial_battle.js';
import { getV2MagicImpactMs, getV2MagicStrikeMs } from './skill_v2_effects.js';
import { MonsterDB } from './MonsterDB.js';
import {
    BattleEngine,
    sumKillExpForKills,
    sumTotalKillExpForKills,
    calcPartyBonusExp,
    getPartyBonusRate,
    applyPetAffinityMult,
    applyMeleePhysicalHit,
    applyDamageToUnit,
    setUnitHp,
    getUnitHp,
    computeV2ComboHitDamageWithCrit,
    computeV2PowerSlashDamageWithCrit,
    computeV2ArmorBreakDamageWithCrit,
    rollV2ArmorBreakHit,
    computeSkillDamage,
    computeRecoverHeal,
    computeRecoverCharExp,
    computeHealCharExpFromUses,
    computeGroupHealAmount,
    computeRecoverFxScale,
    computeSkillMpCost,
    computePetSkillMpCost,
    computeV2ComboHitCount,
    computeV2MagicDamage,
    computeV2GroupMagicDamage,
    getGroupMagicSplashSlots,
    resolveGroupMagicAxis,
    resolveGroupMagicTargetAnchor,
    resolveGroupHealTargetAnchor,
    findUnitAtSlot,
    getUnitElementAttributes,
    hasElementAdvantage,
    hasPhysicalElementAdvantage,
    applyCounterStanceBuff,
    applyDodgeStanceBuff,
    applyPositionGuardBuff,
    tryPositionGuardIntercept,
    retargetActionsAfterProtect,
    tickCounterStanceRound,
    tickDodgeStanceRound,
    computeMercyMeleeDamageWithCrit,
    rollPhysicalHit,
    rollSkillHit,
    rollV2PowerSlashHit,
    // rollV2ArmorBreakHit imported above with damage helpers
    rollMonsterDrops,
    pickEncounterMonsterWithVariant,
    resolveEncounterMonsterKey,
    resolveBaseMonsterKey,
    parsePetSkillCommand,
    isPetTechniqueSkillKey,
    isPetMagicSkillKey,
    pickAttackTarget,
    syncUnitAliveFromHp,
    isTargetBlocked as beIsTargetBlocked,
    findBlocker as beFindBlocker,
    applyRefinementBonusesToUnit,
    applyBpRefinementToBP,
    parsePetRefinementSkillsFromCommands,
    buildPetBattleUnitStats,
    isPetRefinementSkillMeta,
    rollWeightedPetScale,
    applySizeStatBonus,
    normalizePetScale,
    BEAST_KING_SLOT_TO_BATTLE_SLOT,
    calcPetBP,
    calcMonsterBP,
    compareBattleActionOrder as compareBattleActionOrderFromBe,
    getKarateDamageMultiplier,
    getQiBulletSplashTargets,
    computeQiBulletDamageWithCrit,
    getUnitWeaponClass,
    isRangedWeapon,
    isSpearWeapon,
    getSpearColumnPierceTargets,
    peekKnockFly,
    applyKnockFlyOnKill,
} from './BattleEngine.js';
import { getSkillMeta } from '../skill/skill_database.js';

if (typeof window !== 'undefined') {
    window.MonsterDB = MonsterDB;
}

/** 客戶端內建：避免 NAS 靜態快取舊版 BattleEngine.js 缺 export */
function pickMonsterCombatAction(monsterKey, monsterDb, rng = Math.random, unit = null) {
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
    'life_hit_refinement', 'life_evade_refinement', 'life_crit_refinement', 'life_ctr_refinement',
    'life_vit_refinement', 'life_str_refinement', 'life_tgh_refinement', 'life_agi_refinement', 'life_mag_refinement',
];
const FLOOR_TECH_POOL = [
    'ml_v2_combo', 'ml_v2_power_slash', 'ml_v2_armor_break', 'ml_v2_counter_stance', 'ml_v2_flash_strike', 'ml_v2_position_guard', 'ml_v2_mercy_strike',
];
const FLOOR_MAGIC_POOL = [
    'ml_v2_magic_earth', 'ml_v2_magic_fire', 'ml_v2_magic_water', 'ml_v2_magic_wind',
];
const FLOOR_BOSS_BOOST = {
    boss_001: { comboLevel: 1, refinementCount: 1, refinementLevel: 1 },
    boss_002: { comboLevel: 1, refinementCount: 3, refinementLevel: 1 },
    boss_003: { comboLevel: 2, refinementCount: 3, refinementLevel: 2 },
    boss_004: { comboLevel: 3, refinementCount: 4, refinementLevel: 2 },
    boss_005: { comboLevel: 3, refinementCount: 5, refinementLevel: 3 },
    boss_006: { comboLevel: 4, refinementCount: 5, refinementLevel: 3 },
    boss_007: { mode: 'split50', skillLevel: 5, refinementLevel: 4 },
    boss_008: { mode: 'split50', skillLevel: 5, refinementLevel: 5 },
    boss_009: { mode: 'split50', skillLevel: 6, refinementLevel: 5 },
    boss_010: { mode: 'split50', skillLevel: 6, refinementLevel: 5 },
    boss_011: { mode: 'split50', skillLevel: 6, refinementLevel: 6 },
};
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

function assembleFloorBoost(refinementCount, refinementLevel, activeSkillKey, activeSkillLevel, rng) {
    const refinementKeys = [];
    for (let i = 0; i < refinementCount; i++) refinementKeys.push(pickPoolItem(FLOOR_REFINEMENT_POOL, rng));
    const combatTrait = activeSkillKey ? {
        actionWeights: [
            { type: 'skill', skillKey: activeSkillKey, level: activeSkillLevel, weight: 0.2 },
            { type: 'attack', weight: 0.3 },
            { type: 'defense', weight: 0.3 },
            { type: 'skip', weight: 0.2 },
        ],
    } : null;
    const cmds = [];
    for (const key of refinementKeys) cmds.push(`skill_${key}_lv${refinementLevel}`);
    if (activeSkillKey) {
        for (let i = 0; i < 4; i++) cmds.push(`skill_${activeSkillKey}_lv${activeSkillLevel}`);
    }
    while (cmds.length < 20) {
        const r = rng();
        if (r < 0.45) cmds.push('attack');
        else if (r < 0.75) cmds.push('defense');
        else cmds.push('standby');
    }
    if (cmds.length > 20) cmds.length = 20;
    const patchForce = (kind, forceKind, count) => {
        let left = count;
        for (let i = 0; i < cmds.length && left > 0; i++) {
            if (cmds[i] === kind) { cmds[i] = forceKind; left--; }
        }
    };
    patchForce('attack', 'force_attack', 2);
    patchForce('defense', 'force_defense', 2);
    patchForce('standby', 'force_standby', 2);
    return {
        refinementKeys,
        refinementLevel,
        activeSkillKey: activeSkillKey || null,
        activeSkillLevel: activeSkillKey ? activeSkillLevel : null,
        combatTrait,
        aiCommands: shuffleWithRng(cmds, rng),
    };
}

/** 21–55F：預設 7 精修 + 5 鬥技 + 5 攻 + 3 待機；特殊四隻僅 31F+（跟 BattleEngine 同步） */
function assembleSplit50FloorBoost(skillLevel, refinementLevel, monsterKey, rng, floor = 0) {
    const baseKey = resolveBaseMonsterKey(monsterKey);
    const special = (Number(floor) || 0) >= 31
        ? (SPECIAL_GROUP_MAGIC_OVERRIDES[baseKey] || null)
        : null;

    if (special) {
        const refinementKeys = [];
        for (let i = 0; i < 7; i++) refinementKeys.push(pickPoolItem(FLOOR_REFINEMENT_POOL, rng));
        const skillSlots = [];
        for (let i = 0; i < 6; i++) {
            skillSlots.push({ skillKey: special.skillKey, level: special.groupLevel });
        }
        const cmds = [];
        for (const key of refinementKeys) cmds.push(`skill_${key}_lv${refinementLevel}`);
        for (const slot of skillSlots) cmds.push(`skill_${slot.skillKey}_lv${slot.level}`);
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

    const refinementKeys = [];
    for (let i = 0; i < 7; i++) refinementKeys.push(pickPoolItem(FLOOR_REFINEMENT_POOL, rng));
    const skillSlots = [];
    for (let i = 0; i < 5; i++) {
        skillSlots.push({ skillKey: pickPoolItem(FLOOR_TECH_POOL, rng), level: skillLevel });
    }
    const cmds = [];
    for (const key of refinementKeys) cmds.push(`skill_${key}_lv${refinementLevel}`);
    for (const slot of skillSlots) cmds.push(`skill_${slot.skillKey}_lv${slot.level}`);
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

/** 客戶端內建 floor boost（NAS 舊 BattleEngine 可能缺 export） */
function buildFloorEnemyBoost(floor, monsterKey, rng = Math.random) {
    const f = Number(floor) || 0;
    let cfg = null;
    if (f >= 16 && f <= 20) cfg = { refinementCount: 3, refinementLevel: 1, skillChance: 0.5, skillLevel: 1 };
    else if (f >= 21 && f <= 30) cfg = { mode: 'split50', skillLevel: 2, refinementLevel: 2 };
    else if (f >= 31 && f <= 40) cfg = { mode: 'split50', skillLevel: 3, refinementLevel: 3 };
    else if (f >= 41 && f <= 50) cfg = { mode: 'split50', skillLevel: 4, refinementLevel: 4 };
    else if (f >= 51 && f <= 55) cfg = { mode: 'split50', skillLevel: 5, refinementLevel: 5 };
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

function buildFloorBossBoost(bossKey, rng = Math.random) {
    const cfg = FLOOR_BOSS_BOOST[resolveBaseMonsterKey(bossKey)];
    if (!cfg) return null;
    if (cfg.mode === 'split50') {
        return assembleSplit50FloorBoost(cfg.skillLevel, cfg.refinementLevel, resolveBaseMonsterKey(bossKey), rng, 55);
    }
    return assembleFloorBoost(cfg.refinementCount, cfg.refinementLevel, 'ml_v2_combo', cfg.comboLevel, rng);
}

function applyFloorBoostToEnemyUnit(unit, absoluteBP, boost, skillMetaResolver, calcStatsFn) {
    if (!unit || !boost) return unit;
    unit.ai_commands = Array.isArray(boost.aiCommands) ? boost.aiCommands.slice() : [];
    unit.combatTrait = boost.combatTrait || null;
    const refinementSkills = typeof parsePetRefinementSkillsFromCommands === 'function'
        ? parsePetRefinementSkillsFromCommands(unit.ai_commands, skillMetaResolver)
        : [];
    const refinedBP = typeof applyBpRefinementToBP === 'function'
        ? applyBpRefinementToBP(absoluteBP, refinementSkills)
        : absoluteBP;
    const pureStats = typeof calcStatsFn === 'function' ? calcStatsFn(absoluteBP) : absoluteBP;
    const refinedStats = typeof calcStatsFn === 'function' ? calcStatsFn(refinedBP) : refinedBP;
    const scale = unit.renderScale ?? unit.scale ?? 1;
    const stats = applySizeStatBonus(pureStats, refinedStats, scale);
    if (stats?.atk != null) {
        unit.atk = stats.atk;
        unit.def = stats.def;
        unit.agi = stats.agi;
        unit.maxHp = stats.hp;
        unit.curHp = stats.hp;
        unit.hp = stats.hp;
        unit.maxMp = stats.mp ?? unit.maxMp ?? 0;
        unit.curMp = stats.mp ?? unit.curMp ?? 0;
        unit.mp = stats.mp ?? unit.mp ?? 0;
    }
    unit.hitBonus = 0;
    unit.evadeBonus = 0;
    unit.critBonus = 0;
    unit.ctrBonus = 0;
    applyRefinementBonusesToUnit(unit, refinementSkills);
    return unit;
}

function applyEnemySizeStats(unit, absoluteBP, calcStatsFn) {
    if (!unit || !absoluteBP) return unit;
    const pureStats = typeof calcStatsFn === 'function' ? calcStatsFn(absoluteBP) : absoluteBP;
    const scale = unit.renderScale ?? unit.scale ?? 1;
    const sized = applySizeStatBonus(pureStats, {
        hp: unit.hp ?? unit.maxHp,
        mp: unit.mp ?? unit.maxMp ?? 0,
        atk: unit.atk,
        def: unit.def,
        agi: unit.agi,
    }, scale);
    unit.atk = sized.atk;
    unit.def = sized.def;
    unit.agi = sized.agi;
    unit.maxHp = sized.hp;
    unit.curHp = sized.hp;
    unit.hp = sized.hp;
    unit.maxMp = sized.mp ?? unit.maxMp ?? 0;
    unit.curMp = sized.mp ?? unit.curMp ?? 0;
    unit.mp = sized.mp ?? unit.mp ?? 0;
    return unit;
}

function resolveSpawnEnemyBoost(monsterKey, floorLevel, tierInfo = null) {
    const base = buildFloorBossBoost(monsterKey) || buildFloorEnemyBoost(floorLevel, monsterKey);
    if (!base) return null;
    // 守衛戰：對 boss 以外嘅跟寵額外加 +1 技能／精修 LV（上限 6）
    if (tierInfo && isFloorGuardBattle(tierInfo) && !buildFloorBossBoost(monsterKey)) {
        return bumpFloorBoostLevels(base, 1);
    }
    return base;
}

function isFloorGuardBattle(tierInfo) {
    if (!tierInfo) return false;
    return Boolean(
        tierInfo.floor5GuardBattle || tierInfo.floor10GuardBattle || tierInfo.floor15GuardBattle
        || tierInfo.floor20GuardBattle || tierInfo.floor25GuardBattle || tierInfo.floor30GuardBattle
        || tierInfo.floor35GuardBattle || tierInfo.floor40GuardBattle || tierInfo.floor45GuardBattle
        || tierInfo.floor50GuardBattle || tierInfo.floor55GuardBattle
    );
}

function bumpFloorBoostLevels(boost, delta) {
    if (!boost) return boost;
    const next = { ...boost };
    if (Array.isArray(next.aiCommands)) {
        next.aiCommands = next.aiCommands.map((cmd) => {
            if (!cmd) return cmd;
            const c = { ...cmd };
            if (typeof c.level === 'number') {
                c.level = Math.min(6, c.level + delta);
            }
            if (c.skillLevel != null && typeof c.skillLevel === 'number') {
                c.skillLevel = Math.min(6, c.skillLevel + delta);
            }
            if (c.refinementLevel != null && typeof c.refinementLevel === 'number') {
                c.refinementLevel = Math.min(6, c.refinementLevel + delta);
            }
            return c;
        });
    }
    if (next.combatTrait?.actionWeights) {
        next.combatTrait = {
            ...next.combatTrait,
            actionWeights: next.combatTrait.actionWeights.map((w) => {
                if (!w) return w;
                const ww = { ...w };
                if (typeof ww.level === 'number') {
                    ww.level = Math.min(6, ww.level + delta);
                }
                return ww;
            }),
        };
    }
    return next;
}

const compareBattleActionOrder = typeof compareBattleActionOrderFromBe === 'function'
    ? compareBattleActionOrderFromBe
    : function compareBattleActionOrderFallback(a, b, getSkillMeta) {
        const isPreempt = (act) => {
            if (act?.type !== 'skill') return false;
            const kind = getSkillMeta?.(act.skillKey)?.skillKind;
            if (kind === 'v2_counter_stance') return true;
            if (kind === 'v2_position_guard') return true;
            if (kind === 'v2_flash_strike' && act.flashPhase !== 'attack') return true;
            return false;
        };
        const pa = isPreempt(a) ? 1 : 0;
        const pb = isPreempt(b) ? 1 : 0;
        if (pb !== pa) return pb - pa;
        const agiDiff = (b.agi ?? 0) - (a.agi ?? 0);
        if (agiDiff !== 0) return agiDiff;
        return String(a.attackerName || a.attackerId || '').localeCompare(String(b.attackerName || b.attackerId || ''));
    };

function expandFlashStrikeTimeline(commands) {
    const out = [];
    for (const cmd of commands || []) {
        const meta = cmd?.skillKey ? getSkillMeta(cmd.skillKey) : null;
        if (cmd?.type === 'skill' && meta?.skillKind === 'v2_flash_strike' && !cmd.flashPhase && !cmd.fromFlashStrike) {
            out.push({ ...cmd, flashPhase: 'stance', buffOnly: true });
            out.push({
                attackerId: cmd.attackerId,
                type: 'attack',
                targetId: cmd.targetId,
                fromFlashStrike: true,
                flashStrikeSkillKey: cmd.skillKey,
                level: cmd.level,
                agi: cmd.agi,
                attackerName: cmd.attackerName,
            });
            continue;
        }
        out.push(cmd);
    }
    return out;
}

function playBattleSfx(id) {
    if (typeof window.playSfx === 'function' && id) window.playSfx(id);
}

function isTechChargeRedTheme(effectId, opts = {}) {
    if (opts.theme === 'red' || opts.redTheme || opts.counter) return true;
    if (typeof effectId !== 'string') return false;
    return effectId === 'ml_v2_counter_stance'
        || effectId === 'ml_v2_mercy_strike'
        || effectId.includes('counter');
}

function resolveMagicSfxId(attackElement, effectId, skillKey) {
    const src = `${attackElement || ''} ${effectId || ''} ${skillKey || ''}`.toLowerCase();
    if (src.includes('heal') || src.includes('recover') || effectId === 'ml_heal_all') return 'magic_heal';
    if (src.includes('earth')) return 'magic_earth';
    if (src.includes('water')) return 'magic_water';
    if (src.includes('fire')) return 'magic_fire';
    if (src.includes('wind')) return 'magic_wind';
    return null;
}

function playMagicChantAndImpactSfx(attackElement, effectId, skillKey, { impactOnly = false } = {}) {
    const impactId = resolveMagicSfxId(attackElement, effectId, skillKey);
    if (impactOnly) {
        if (impactId) playBattleSfx(impactId);
        return;
    }
    playBattleSfx('chant');
    if (impactId) setTimeout(() => playBattleSfx(impactId), 1000);
}

function isComboHitSfxOpts(opts = {}) {
    return !!(opts.comboHit
        || opts.skillKind === 'v2_combo'
        || opts.skillKey === 'ml_v2_combo'
        || opts.effectId === 'ml_v2_combo');
}

function isPowerSlashSfxOpts(opts = {}) {
    return !!(opts.powerSlash
        || opts.skillKind === 'v2_power_slash'
        || opts.skillKey === 'ml_v2_power_slash'
        || opts.effectId === 'ml_v2_power_slash');
}

const SLOT_HERO_DEFAULT = 3;
const SLOT_PET_DEFAULT = 8;
const SLOT_RED_START = 21;
const BATTLE_POS_TO_SLOT = { 1: 3, 2: 8, 3: 13, 4: 18 };
const COMBAT_TIME_SCALE = 3;
const COMBAT_MOVE_FRAMES = 24 * COMBAT_TIME_SCALE;
const COMBAT_HIT_PAUSE_MS = 200 * COMBAT_TIME_SCALE;
/** 致死後攻擊者恢復硬直（唔等死亡／打飛特效） */
const COMBAT_KILL_RECOVERY_MS = 40;
const DEFENSE_ACTION_MS = Math.floor(COMBAT_HIT_PAUSE_MS * 0.85);
const V2_TECH_CHARGE_MS = 500;
const V2_MAGIC_CHARGE_MS = 1000;
const COUNTER_STANCE_GATHER_MULT = 1.8;
const COUNTER_STANCE_PRE_HIT_MS = 350;
const COUNTER_STANCE_POST_HIT_MS = 100;
const GROUP_MAGIC_SPLASH_DELAY_MS = 350;

function getBattlePlaybackSpeed() {
    const n = Number(window.battlePlaybackSpeed);
    if (!Number.isFinite(n)) return 1;
    return Math.max(1, Math.min(2, Math.floor(n)));
}
window.getBattlePlaybackSpeed = getBattlePlaybackSpeed;
const delay = ms => new Promise(r => setTimeout(r, Math.max(1, ms / getBattlePlaybackSpeed())));
const clampPetScale = (v, fallback = 1) => normalizePetScale(v, fallback);
const randomEnemyScale = () => rollWeightedPetScale();

/** 封印對象等級（與 server SEAL_TARGET_TIER 同步；未列入則不能封印） */
const SEAL_TARGET_TIER = {
    monster_051: 1,
    monster_002: 1,
    monster_017: 1,
    monster_020: 1,
    monster_001: 1,
    monster_003: 1,
    monster_016: 2,
    monster_028: 2,
    monster_027: 2,
    monster_021: 2,
    monster_019: 2,
    // map004 21–30F
    monster_014: 3,
    monster_018: 3,
    monster_023: 3,
    monster_024: 3,
    monster_029: 3,
    monster_030: 3,
    monster_035: 3,
    monster_037: 3,
};

function getSealTargetTier(monsterKey) {
    const base = resolveBaseMonsterKey(monsterKey);
    const tier = SEAL_TARGET_TIER[base];
    return Number.isFinite(tier) && tier > 0 ? tier : null;
}

function skillBypassesFrontBlock(meta) {
    if (!meta) return false;
    return meta.skillKind === 'v2_magic' || meta.skillKind === 'v2_group_magic' || meta.skillKind === 'v2_group_heal' || meta.skillKind === 'v2_heal' || meta.skillKind === 'v2_qi_bullet' || meta.healAnyTarget
        || (meta.isMagic && !meta.isHeal);
}

function isHealAnyTargetSkill(meta) {
    return !!(meta?.healAnyTarget || meta?.skillKind === 'v2_heal');
}

function normalizeHeroEle(raw) {
    return getUnitElementAttributes({ attributes: raw });
}

function resolveHeroEleForUnit(unit) {
    if (unit?.attributes) return normalizeHeroEle(unit.attributes);
    if (unit?.ele) return normalizeHeroEle(unit.ele);
    if (unit?.id === 'player-main' && window.player?.ele) return normalizeHeroEle(window.player.ele);
    if (unit?.socketId && window.myId && unit.socketId === window.myId && window.player?.ele) {
        return normalizeHeroEle(window.player.ele);
    }
    return null;
}

function getTargetElementAttrs(unit) {
    const heroEle = unit?.isHero ? resolveHeroEleForUnit(unit) : null;
    return getUnitElementAttributes(unit, MonsterDB, heroEle);
}

function getPhysicalElementOptions(attacker, target) {
    const options = {
        monsterDb: MonsterDB,
        attackerHeroEle: attacker?.isHero ? resolveHeroEleForUnit(attacker) : null,
        targetHeroEle: target?.isHero ? resolveHeroEleForUnit(target) : null,
    };
    const karateMult = getKarateMultForAttacker(attacker);
    if (karateMult > 1) options.karateMult = karateMult;
    return options;
}

function hasPhysicalAdvantage(attacker, target) {
    if (!attacker || !target) return false;
    const options = getPhysicalElementOptions(attacker, target);
    const attackerAttrs = getUnitElementAttributes(attacker, MonsterDB, options.attackerHeroEle);
    const targetAttrs = getUnitElementAttributes(target, MonsterDB, options.targetHeroEle);
    return hasPhysicalElementAdvantage(attackerAttrs, targetAttrs);
}

function computeMagicDamageWithElement(level, attackElement, target, attacker = null) {
    const karateMult = attacker ? getKarateMultForAttacker(attacker) : 1;
    return computeV2MagicDamage(level, attackElement, getTargetElementAttrs(target), karateMult);
}

function computeGroupMagicDamageWithElement(level, attackElement, target, attacker = null) {
    const karateMult = attacker ? getKarateMultForAttacker(attacker) : 1;
    return computeV2GroupMagicDamage(level, attackElement, getTargetElementAttrs(target), karateMult);
}

function getBattleUsername() {
    if (window.player?.username) return window.player.username;
    try {
        const raw = localStorage.getItem('game_user_data');
        if (!raw) return null;
        const ud = JSON.parse(raw);
        return ud.username || null;
    } catch {
        return null;
    }
}

function resolveEquippedWeaponClass() {
    const eq = window.playerEquipment?.weapon;
    if (!eq) return null;
    const itemId = eq.id ?? eq.item_id;
    if (!itemId) return null;
    const db = window.ITEM_DATABASE?.[String(itemId)];
    if (db?.weaponClass) return db.weaponClass;
    if (db?.subType) return db.subType;
    if (db?.type === 'weapon') return 'weapon';
    return null;
}

function isHeroUnarmed() {
    const eq = window.playerEquipment?.weapon;
    if (!eq) return true;
    const itemId = eq.id ?? eq.item_id;
    return itemId == null || itemId === '';
}

function getKarateMultForAttacker(attacker) {
    if (!attacker?.isHero) return 1;
    const skills = window.playerSkills || [];
    return getKarateDamageMultiplier(skills, isHeroUnarmed());
}

function skillRequiresUnarmed(meta) {
    if (!meta) return false;
    if (meta.requiresUnarmed) return true;
    if (meta.skillKind === 'v2_qi_bullet') return true;
    if (meta.skillKey === 'ml_v2_qi_bullet') return true;
    return false;
}

function isSkillBlockedByWeapon(meta, unit = null) {
    if (!skillRequiresUnarmed(meta)) return false;
    if (unit && !unit.isHero) return false;
    return !isHeroUnarmed();
}

function getEquippedWeaponBattleBonus() {
    const w = window.WeaponInstanceStats;
    const eq = window.playerEquipment?.weapon;
    if (!eq) return { atk: 0, agi: 0, hit: 0, crit: 0, ctr: 0 };
    if (w?.sumWeaponBonuses) return w.sumWeaponBonuses(eq);
    return {
        atk: Number(eq.stats?.atk) || 0,
        agi: Number(eq.stats?.agi) || 0,
        hit: Number(eq.stats?.hit) || 0,
        crit: Number(eq.stats?.crit) || 0,
        ctr: Number(eq.stats?.ctr) || 0,
    };
}

function getEquippedArmorBattleBonus() {
    const w = window.WeaponInstanceStats;
    const eq = window.playerEquipment?.body;
    if (!eq) return { def: 0, evade: 0 };
    if (w?.sumArmorBonuses) return w.sumArmorBonuses(eq);
    return {
        def: Number(eq.stats?.def) || 0,
        evade: Number(eq.stats?.evade) || 0,
    };
}

function getEquippedFeetBattleBonus() {
    const w = window.WeaponInstanceStats;
    const eq = window.playerEquipment?.feet;
    if (!eq) return { def: 0, agi: 0 };
    if (w?.sumFeetBonuses) return w.sumFeetBonuses(eq);
    return {
        def: Number(eq.stats?.def) || 0,
        agi: Number(eq.stats?.agi) || 0,
    };
}

function getEquippedHeadBattleBonus() {
    const w = window.WeaponInstanceStats;
    const eq = window.playerEquipment?.head;
    if (!eq) return { def: 0, hp: 0, mp: 0 };
    if (w?.sumHeadBonuses) return w.sumHeadBonuses(eq);
    return {
        def: Number(eq.stats?.def) || 0,
        hp: Number(eq.stats?.hp) || 0,
        mp: Number(eq.stats?.mp) || 0,
    };
}

function getEquippedAccBattleBonus() {
    const slots = ['acc1', 'acc2', 'acc3', 'acc4'];
    const rows = [];
    for (const key of slots) {
        const eq = window.playerEquipment?.[key];
        if (!eq) continue;
        rows.push({
            item_id: eq.id,
            id: eq.id,
            stats: eq.stats,
            atk: eq.stats?.atk,
            def: eq.stats?.def,
            ext_agi: eq.stats?.agi,
            ext_tgh: eq.stats?.hp,
            ext_mag: eq.stats?.mp,
            bon_vit: eq.stats?.vit,
            bon_str: eq.stats?.str,
            bon_tgh: eq.stats?.tgh,
            bon_agi: eq.stats?.agi,
            bon_mag: eq.stats?.mag,
            hit_rate: eq.stats?.hit,
            crit_rate: eq.stats?.crit,
            ctr_rate: eq.stats?.ctr,
            evade_rate: eq.stats?.evade,
            crit_dmg: eq.stats?.critDmg,
            hp_regen: eq.stats?.hpRegen,
            acc_level: eq.accLevel ?? eq.stats?.accLevel,
            acc_quality: eq.accQuality ?? eq.stats?.accQuality,
        });
    }
    const w = window.WeaponInstanceStats;
    if (w?.sumAccessoryBonuses) return w.sumAccessoryBonuses(rows);
    if (window.AccessoryStats?.sumAccessoryBonusesFromRows) {
        return window.AccessoryStats.sumAccessoryBonusesFromRows(rows);
    }
    return { atk: 0, def: 0, agi: 0, hp: 0, mp: 0, hit: 0, crit: 0, ctr: 0, evade: 0, critDmg: 0, hpRegen: 0 };
}

function applyWeaponBonusesToBattleUnit(unit, bonus) {
    if (!unit || !bonus) return unit;
    unit.atk = (Number(unit.atk) || 0) + (Number(bonus.atk) || 0);
    unit.agi = (Number(unit.agi) || 0) + (Number(bonus.agi) || 0);
    unit.hitBonus = (Number(unit.hitBonus) || 0) + (Number(bonus.hit) || 0);
    unit.critBonus = (Number(unit.critBonus) || 0) + (Number(bonus.crit) || 0);
    unit.ctrBonus = (Number(unit.ctrBonus) || 0) + (Number(bonus.ctr) || 0);
    return unit;
}

function applyArmorBonusesToBattleUnit(unit, bonus) {
    if (!unit || !bonus) return unit;
    unit.def = (Number(unit.def) || 0) + (Number(bonus.def) || 0);
    unit.evadeBonus = (Number(unit.evadeBonus) || 0) + (Number(bonus.evade) || 0);
    return unit;
}

function applyFeetBonusesToBattleUnit(unit, bonus) {
    if (!unit || !bonus) return unit;
    unit.def = (Number(unit.def) || 0) + (Number(bonus.def) || 0);
    unit.agi = (Number(unit.agi) || 0) + (Number(bonus.agi) || 0);
    return unit;
}

function applyHeadBonusesToBattleUnit(unit, bonus) {
    if (!unit || !bonus) return unit;
    const hpBonus = Number(bonus.hp) || 0;
    const mpBonus = Number(bonus.mp) || 0;
    unit.def = (Number(unit.def) || 0) + (Number(bonus.def) || 0);
    unit.maxHp = (Number(unit.maxHp) || 0) + hpBonus;
    unit.hp = (Number(unit.hp) || 0) + hpBonus;
    unit.maxMp = (Number(unit.maxMp) || 0) + mpBonus;
    unit.mp = (Number(unit.mp) || 0) + mpBonus;
    unit.curMp = (Number(unit.curMp) || 0) + mpBonus;
    return unit;
}

function applyAccessoryBonusesToBattleUnit(unit, bonus) {
    const w = window.WeaponInstanceStats;
    if (w?.applyAccessoryBonusesToUnit) return w.applyAccessoryBonusesToUnit(unit, bonus);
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
        unit.maxHp = (Number(unit.maxHp) || 0) + hpBonus;
        if (unit.curHp != null) unit.curHp = Math.min((Number(unit.curHp) || 0) + hpBonus, unit.maxHp);
        else unit.hp = (Number(unit.hp) || 0) + hpBonus;
    }
    if (mpBonus) {
        unit.maxMp = (Number(unit.maxMp) || 0) + mpBonus;
        if (unit.curMp != null) unit.curMp = Math.min((Number(unit.curMp) || 0) + mpBonus, unit.maxMp);
        else unit.mp = (Number(unit.mp) || 0) + mpBonus;
    }
    return unit;
}

function resolvePetMonsterId(raw) {
    if (raw == null) return 1;
    const s = String(raw);
    if (MonsterDB?.[s]?.id != null) {
        return parseInt(MonsterDB[s].id, 10) || 1;
    }
    if (s.startsWith('monster_')) {
        const variantMatch = s.match(/^(monster_\d{3})_\d{2}$/);
        const baseKey = variantMatch ? variantMatch[1] : s;
        if (MonsterDB?.[baseKey]?.id != null) {
            return parseInt(MonsterDB[baseKey].id, 10) || 1;
        }
        const m = s.match(/^monster_(\d{3})/);
        if (m) return parseInt(m[1], 10) || 1;
    }
    if (s.includes('_')) return parseInt(s.split('_').pop(), 10) || 1;
    return parseInt(s, 10) || 1;
}

function resolveBattleHeroHpMp(rawData, heroStats) {
    const effectiveMaxHp = Math.max(heroStats.hp, Number(rawData?.max_hp ?? rawData?.maxHp) || 0);
    const effectiveMaxMp = Math.max(heroStats.mp, Number(rawData?.max_mp ?? rawData?.maxMp) || 0);
    return {
        curHp: Math.min(Number(rawData?.hp ?? effectiveMaxHp), effectiveMaxHp),
        curMp: Math.min(Number(rawData?.mp ?? effectiveMaxMp), effectiveMaxMp),
        maxHp: effectiveMaxHp,
        maxMp: effectiveMaxMp,
    };
}

function getUnitMp(unit) {
    if (!unit) return 0;
    if (unit.curMp != null) return Math.max(0, Number(unit.curMp));
    if (unit.mp != null) return Math.max(0, Number(unit.mp));
    return Math.max(0, Number(unit.maxMp ?? 0));
}

function setUnitMp(unit, value) {
    if (!unit) return;
    const max = Math.max(0, Number(unit.maxMp ?? unit.mp ?? value) || 0);
    const next = Math.max(0, Math.min(Number(value) || 0, max || Number(value) || 0));
    unit.curMp = next;
    unit.mp = next;
}

function resolveLootDisplayName(itemId, fallbackName) {
    const id = Number(itemId) || 0;
    const info = typeof window.getItemInfo === 'function' ? window.getItemInfo(String(id)) : null;
    if (info?.name) return info.name;
    if (fallbackName && !/^物品\d+$/.test(fallbackName)) return fallbackName;
    return `物品${id}`;
}


function battleAlert(msg, tone) {
    if (typeof battleToast === 'function') {
        battleToast(String(msg ?? ''), tone ? { tone } : undefined);
        return;
    }
    if (typeof window.toast === 'function') {
        window.toast(String(msg ?? ''), tone ? { tone } : undefined);
        return;
    }
    alert(msg);
}

export class GameController {
    constructor(canvasId = 'battleCanvas', tierInfo) {
        this.engine = new BattleEngine();
        this.renderer = new BattleRenderer3D(canvasId);
        this.clock = new THREE.Clock();

        this.units = [];
        this.commandQueue = [];
        this.currentDecisionIndex = 0;
        this.battleId = null;
        this.partyBattle = !!tierInfo?.partyBattle;
        this.pvpBattle = !!tierInfo?.pvpBattle;
        this.petLadder = !!tierInfo?.petLadder;
        this.noDrops = !!tierInfo?.noDrops;
        this.partyLeaderId = null;
        this.controlledUnitId = null;
        this.partyMembers = [];
        this.waitingForTimeline = false;
        this.remoteTimeline = [];
        this._skipPetLadderPlayback = false;
        this.executionAttackCameraPlayed = false;
        this.killLog = [];
        this.battleLoot = {};
        this.lootVfxPlayed = new Set();
        this.lootGrantedFromServer = null;
        this._heroLeveledUp = false;
        this._petLeveledUp = false;
        this.capturedPetsThisBattle = [];
        this.partyBattleEnded = false;
        this.pendingBattleEnd = false;
        this.endPayload = null;
        this.isFinalizingBattle = false;
        this._fleeing = false;
        this._exitedBattle = false;
        this._battleSnapshotSaved = false;
        this.pendingFled = false;
        this._dismissResultOverlay = null;
        this.resultOverlayEl = null;
        this.pendingUnitState = null;
        this.playerSkills = tierInfo?.skills || [];
        this.skillUseCounts = {};
        this.skillExpReport = [];
        this.pendingSkill = null;
        this.pendingItem = null;
        this.tutorialPlayerAttackCount = 0;

        this.gameState = { phase: 'intro', turn: 0, countdown: 25, timerId: null, mousePos: { x: 0, y: 0 }, availableSlots: [], skillTargetSide: null, attackTargetSide: null };
        this.serverRound = 1;
        this.decisionDeadlineMs = null;
        this.pendingDecisionDeadlineMs = null;
        this.menuZone = null;
        this.gridWrapper = null;
        this.cancelButton = null;
        this.timerDisplayEl = null; 
        
        this.injectButtonStyles();
        this.tierInfo = tierInfo;
    }

    injectButtonStyles() {
        const styleId = 'battle-button-styles';
        if (document.getElementById(styleId)) return;
        const style = document.createElement('style');
        style.id = styleId;
        
        style.innerHTML = `
            #battleCanvas, #battle-menu-zone, .battle-cmd-btn, #battle-cancel-btn {
                touch-action: manipulation;
            }
            .battle-cmd-btn, #battle-cancel-btn {
                border-radius:6px !important;
                color:#f5deb3 !important;
                font-family:'Courier New',Courier,monospace,"Microsoft JhengHei",sans-serif !important;
                font-size:13px !important;
                font-weight:bold !important;
                text-shadow:1px 1px 2px #000 !important;
                cursor:pointer !important;
                display:flex !important;
                align-items:center !important;
                justify-content:center !important;
                box-shadow:0 4px 6px rgba(0,0,0,.6),inset 0 2px 3px rgba(255,255,255,.15) !important;
                transition:all .1s ease-in-out !important;
                user-select:none !important;
            }
            .battle-cmd-btn {
                background:linear-gradient(to bottom,#4a3018,#2a1b0d) !important;
                border:2px solid #cca93a !important;
                flex-direction:column !important;
                gap:5px !important;
            }
            #battle-cancel-btn {
                background:linear-gradient(to bottom,#721c24,#441015) !important;
                border:2px solid #f5c6cb !important;
                flex-direction:row !important;
                gap:6px !important;
                width:100px !important;
                height:32px !important;
                margin:29px auto 0 auto !important;
            }
            .battle-cmd-btn:hover {
                background:linear-gradient(to bottom,#5c3e23,#3a2613) !important;
                border-color:#ebd068 !important;
                color:#fff !important;
                transform:translateY(-2px) !important;
                box-shadow:0 6px 8px rgba(0,0,0,.8),inset 0 2px 3px rgba(255,255,255,.25) !important;
            }
            #battle-cancel-btn:hover {
                background:linear-gradient(to bottom,#922b35,#5c161c) !important;
                border-color:#fff !important;
                color:#fff !important;
                transform:translateY(-2px) !important;
                box-shadow:0 6px 8px rgba(0,0,0,.8),inset 0 2px 3px rgba(255,255,255,.3) !important;
            }
            .battle-cmd-btn:active,#battle-cancel-btn:active {
                transform:translateY(2px) !important;
                box-shadow:0 1px 2px rgba(0,0,0,.8),inset 0 3px 5px rgba(0,0,0,.6) !important;
            }
            .battle-cmd-btn:active {
                background:linear-gradient(to bottom,#1f1409,#362311) !important;
                border-color:#a3852b !important;
            }
            #battle-cancel-btn:active {
                background:linear-gradient(to bottom,#2b0a0d,#491217) !important;
                border-color:#bd8d92 !important;
            }
            .btn-icon { font-size:1.1rem; filter:drop-shadow(1px 1px 1px rgba(0,0,0,.8)); line-height:1; }
            .btn-text { letter-spacing:1px; }

            #battle-grid-wrapper.battle-skill-grid {
                grid-template-columns: repeat(3, 1fr) !important;
                grid-template-rows: repeat(3, 1fr) !important;
                gap: 6px !important;
                width: 100% !important;
                height: 100% !important;
            }
            .battle-skill-slot-empty {
                visibility: hidden;
                pointer-events: none;
                min-height: 0;
            }
            .battle-skill-nav-cell {
                display: flex !important;
                gap: 4px;
                align-items: stretch;
                min-height: 0;
            }
            .battle-skill-nav-cell .battle-skill-nav-btn {
                flex: 1 1 0;
                min-width: 0;
                min-height: 0;
                height: 100%;
                padding: 4px 0 !important;
            }
            .battle-skill-nav-cell .battle-skill-nav-btn .btn-text {
                font-size: 1.35rem;
                line-height: 1;
                letter-spacing: 0;
            }
            .battle-cmd-btn.battle-skill-blocked {
                position: relative !important;
                opacity: 0.72 !important;
                cursor: not-allowed !important;
                background: linear-gradient(to bottom, rgba(90, 70, 60, 0.85), rgba(50, 40, 35, 0.9)) !important;
                border-color: #8b7355 !important;
            }
            .battle-cmd-btn.battle-skill-blocked:hover {
                transform: none !important;
                border-color: #8b7355 !important;
                color: #f5deb3 !important;
            }
            .battle-skill-block-x {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -58%);
                color: #c0392b;
                font-size: 2rem;
                font-weight: bold;
                line-height: 1;
                text-shadow: 0 0 3px rgba(255, 255, 255, 0.65), 0 1px 4px rgba(0, 0, 0, 0.9);
                pointer-events: none;
                z-index: 2;
            }
            .battle-skill-block-reason {
                font-size: 9px !important;
                color: #ffb0b0 !important;
                letter-spacing: 0 !important;
                line-height: 1.15;
                text-shadow: 1px 1px 2px #000 !important;
            }
            .battle-cmd-btn.battle-skill-blocked .btn-text {
                opacity: 0.55;
            }

            #battle-grid-wrapper.battle-item-grid {
                grid-template-columns: repeat(3, 1fr) !important;
                grid-template-rows: repeat(3, 1fr) !important;
                gap: 6px !important;
                width: 100% !important;
                height: 100% !important;
            }
            .battle-item-icon-canvas {
                width: 30px;
                height: 29px;
                image-rendering: pixelated;
                filter: drop-shadow(1px 1px 1px rgba(0,0,0,.75));
                pointer-events: none;
                flex-shrink: 0;
            }
            .battle-item-name {
                display: block;
                max-width: 100%;
                padding: 0 2px;
                font-size: 9px !important;
                line-height: 1.15;
                letter-spacing: 0 !important;
                color: #f5e6c8;
                text-shadow: 1px 1px 2px #000;
                text-align: center;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                pointer-events: none;
            }
            .battle-item-qty {
                position: absolute;
                right: 3px;
                bottom: 2px;
                font-size: 10px;
                font-weight: bold;
                color: #fff8dc;
                text-shadow: 1px 1px 2px #000, 0 0 2px #000;
                line-height: 1;
                pointer-events: none;
                z-index: 2;
            }
            .battle-item-lv {
                position: absolute;
                left: 3px;
                top: 2px;
                font-size: 9px;
                font-weight: bold;
                color: #e8d5ff;
                text-shadow: 1px 1px 2px #000;
                line-height: 1;
                pointer-events: none;
                z-index: 2;
            }
            .battle-cmd-btn.battle-item-btn {
                position: relative !important;
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                gap: 1px;
                padding: 2px 2px 3px !important;
                overflow: hidden !important;
            }
            .battle-cmd-btn.battle-item-btn.item-kind-hp {
                border-color: #a85a5a !important;
            }
            .battle-cmd-btn.battle-item-btn.item-kind-mp {
                border-color: #4a7aab !important;
            }
            .battle-cmd-btn.battle-item-btn.item-kind-capture {
                border-color: #7a5aa8 !important;
            }

            #battle-grid-wrapper.battle-gather-flee-grid {
                display: grid !important;
                grid-template-columns: repeat(3, 1fr) !important;
                grid-template-rows: repeat(2, 1fr) !important;
                gap: 6px !important;
                width: 100% !important;
                height: 100% !important;
            }
            .battle-gather-flee-btn {
                grid-column: 3 !important;
                grid-row: 2 !important;
                width: 100% !important;
                height: 100% !important;
                min-height: 0 !important;
                padding: 6px 0 !important;
            }

            #battle-pure-timer {
                position: absolute;
                top: 25px;
                left: 50%;
                transform: translateX(-50%);
                font-family: 'Impact', 'Arial Black', sans-serif, "Microsoft JhengHei";
                font-size: 54px;
                font-weight: bold;
                color: #ebd068;
                text-shadow: 0 0 10px rgba(235,208,104,0.5), 2px 2px 4px rgba(0,0,0,0.9);
                z-index: 10000;
                pointer-events: none;
                user-select: none;
                transition: color 0.2s ease;
            }

            .timer-danger-pulse {
                color: #ff3b30 !important;
                text-shadow: 0 0 20px rgba(255,59,48,0.8), 2px 2px 4px rgba(0,0,0,0.9) !important;
                animation: heartbeat-glow 1s infinite cubic-bezier(0.25, 0.8, 0.25, 1);
            }
            @keyframes heartbeat-glow {
                0% { transform: translateX(-50%) scale(1.0); }
                14% { transform: translateX(-50%) scale(1.22); }
                28% { transform: translateX(-50%) scale(1.05); }
                42% { transform: translateX(-50%) scale(1.15); }
                70% { transform: translateX(-50%) scale(1.0); }
            }

            #battle-result-overlay {
                position: absolute;
                inset: 0;
                z-index: 10001;
                display: flex;
                align-items: center;
                justify-content: center;
                background: rgba(0, 0, 0, 0.55);
                pointer-events: auto;
            }
            .battle-result-panel {
                width: min(340px, 92vw);
                max-height: 80vh;
                overflow-y: auto;
                padding: 10px 12px 10px;
                border: 2px solid #cca93a;
                border-radius: 8px;
                background: linear-gradient(to bottom, #3a2613, #1f1409);
                color: #f5deb3;
                font-family: 'Courier New', Courier, monospace, "Microsoft JhengHei", sans-serif;
                box-shadow: 0 8px 24px rgba(0,0,0,0.8);
                text-align: center;
            }
            .battle-result-title {
                font-size: 20px;
                font-weight: bold;
                color: #ebd068;
                margin-bottom: 8px;
                text-shadow: 1px 1px 3px #000;
            }
            .battle-result-title.defeat { color: #c9a0a0; }
            .battle-result-divider {
                height: 1px;
                background: linear-gradient(to right, transparent, #cca93a, transparent);
                margin: 10px 0;
            }
            .br-units-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 8px;
                margin-bottom: 6px;
            }
            .br-section {
                text-align: left;
                margin-bottom: 6px;
                padding-left: 6px;
                border-left: 3px solid #cca93a;
            }
            .br-units-grid .br-section {
                margin-bottom: 0;
            }
            .br-section-title {
                font-size: 13px;
                font-weight: bold;
                color: #ebd068;
                margin-bottom: 4px;
            }
            .br-section-header {
                font-size: 13px;
                font-weight: bold;
                color: #ebd068;
                margin-bottom: 4px;
            }
            .br-section-header .br-section-name {
                font-weight: normal;
                color: #c9b896;
            }
            .br-row {
                display: flex;
                align-items: baseline;
                justify-content: space-between;
                gap: 8px;
                font-size: 12px;
                line-height: 1.45;
                padding: 0 2px;
            }
            .br-row-label { color: #a89878; flex-shrink: 0; min-width: 0; }
            .br-row-value { color: #7fff7f; font-weight: bold; text-align: right; flex-shrink: 0; }
            .br-row-note { color: #8a7a62; font-size: 11px; margin-left: 4px; }
            .br-levelup {
                color: #7fff7f;
                font-size: 12px;
                font-weight: bold;
                text-align: center;
                margin-top: 4px;
                text-shadow: 0 0 6px rgba(127,255,127,0.5);
            }
            .br-units-grid.multi-pet {
                grid-template-columns: 1fr;
                gap: 6px;
            }
            .br-units-grid.multi-pet .br-section-pets-wide {
                margin-bottom: 0;
            }
            .br-pet-list {
                margin-top: 2px;
            }
            .br-pet-line {
                display: flex;
                align-items: baseline;
                justify-content: space-between;
                gap: 6px;
                font-size: 10px;
                line-height: 1.35;
                padding: 1px 2px;
            }
            .br-pet-line-name {
                color: #c9b896;
                flex: 1;
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .br-pet-line-exp {
                color: #7fff7f;
                font-weight: bold;
                flex-shrink: 0;
            }
            .br-pet-line-note {
                color: #8a7a62;
                font-size: 9px;
                flex-shrink: 0;
            }
            .br-pet-line-zero .br-pet-line-exp { color: #8a7a62; font-weight: normal; }
            .br-empty {
                color: #8a7a62;
                font-size: 12px;
                text-align: left;
                padding: 2px 2px 2px 11px;
            }
            .br-loot-text {
                font-size: 12px;
                line-height: 1.6;
                color: #f5deb3;
                padding: 0 2px;
                word-break: break-word;
            }
            .battle-result-line {
                font-size: 13px;
                line-height: 1.6;
                text-align: left;
                padding: 0 4px;
            }
            .battle-result-line.muted { color: #8a7a62; font-size: 12px; }
            #battle-result-confirm-btn {
                margin-top: 12px;
                width: 120px;
                height: 34px;
                border: 2px solid #cca93a;
                border-radius: 6px;
                background: linear-gradient(to bottom, #4a3018, #2a1b0d);
                color: #f5deb3;
                font-family: inherit;
                font-size: 14px;
                font-weight: bold;
                cursor: pointer;
                box-shadow: 0 4px 6px rgba(0,0,0,.6);
            }
            #battle-result-confirm-btn:hover {
                background: linear-gradient(to bottom, #5c3e23, #3a2613);
                color: #fff;
            }
        `;
        document.head.appendChild(style);
    }

    getUnitHome3D(unit) {
        return this.renderer.getSlot3D(unit.slotNumber);
    }

    /** 技能特效每幀跟隨 3D 單位重新投影（鏡頭移動時保持對位） */
    skillFxAnchors(attacker, target) {
        return {
            resolveTarget: () => target?.pos3D || this.renderer.getSlot3D(target?.slotNumber),
            resolveCaster: () => attacker?.pos3D || this.getUnitHome3D(attacker),
        };
    }

    beginV2ChargeCamera() {
        if (this.renderer?.snapBattleChargeCamera) {
            this.renderer.snapBattleChargeCamera(this.units);
        }
    }

    async returnAttackerHome(attacker) {
        if (!attacker?.alive) return;
        const home = this.getUnitHome3D(attacker);
        await new Promise(resolve => this.moveSmooth3D(attacker, home, resolve, COMBAT_MOVE_FRAMES));
        if (attacker.pos3D) attacker.pos3D.y = 0;
        attacker._axeComboLastId = null;
    }

    /** 打完／連擊中斷／保護換位後：若仍離站位，送返原位（已在位則即時對齊，避免雙重走路） */
    async ensureAttackerHome(attacker) {
        if (!attacker?.alive) return;
        const wc = getUnitWeaponClass(attacker);
        if (wc === 'bow') {
            attacker.isAttacking = false;
            attacker.combatSlowMove = false;
            return;
        }
        const home = this.getUnitHome3D(attacker);
        if (!attacker.pos3D) {
            this.initUnitPos3D(attacker, false);
        }
        const dist = Math.hypot(
            (attacker.pos3D?.x ?? home.x) - home.x,
            (attacker.pos3D?.z ?? home.z) - home.z,
        );
        if (dist < 0.2) {
            attacker.pos3D.x = home.x;
            attacker.pos3D.y = 0;
            attacker.pos3D.z = home.z;
            attacker._axeComboLastId = null;
        } else {
            await this.returnAttackerHome(attacker);
        }
        attacker.isAttacking = false;
        attacker.combatSlowMove = false;
    }

    /** 閃擊姿態成功閃避：後撤 + 灰色殘影，再回位 */
    async playDodgeStanceEvadeFx(defender, attacker) {
        if (!defender) return;
        const home = this.getUnitHome3D(defender);
        if (!defender.pos3D) defender.pos3D = { ...home };
        const aPos = attacker?.pos3D || (attacker ? this.getUnitHome3D(attacker) : home);
        const dx = defender.pos3D.x - aPos.x;
        const dz = defender.pos3D.z - aPos.z;
        const len = Math.hypot(dx, dz) || 1;
        const backDist = 1.7 * BATTLE_VISUAL_SCALE;
        const back = {
            x: defender.pos3D.x + (dx / len) * backDist,
            y: 0,
            z: defender.pos3D.z + (dz / len) * backDist,
        };
        const frames = Math.max(8, Math.floor(COMBAT_MOVE_FRAMES * 0.32));
        const spawnGhost = () => {
            if (this.renderer?.trigger3DDodgeGhost && defender.pos3D) {
                this.renderer.trigger3DDodgeGhost({
                    x: defender.pos3D.x,
                    y: (defender.pos3D.y || 0) + 0.9,
                    z: defender.pos3D.z,
                });
            }
        };
        if (this.renderer?.trigger3DMissParticle) {
            this.renderer.trigger3DMissParticle(defender.pos3D);
        }
        spawnGhost();
        let ticks = 0;
        const iv = setInterval(() => {
            ticks += 1;
            if (ticks % 2 === 0) spawnGhost();
        }, 35);
        await new Promise(r => this.moveSmooth3D(defender, back, r, frames));
        clearInterval(iv);
        spawnGhost();
        let ticks2 = 0;
        const iv2 = setInterval(() => {
            ticks2 += 1;
            if (ticks2 % 2 === 0) spawnGhost();
        }, 35);
        await new Promise(r => this.moveSmooth3D(defender, home, r, frames));
        clearInterval(iv2);
        spawnGhost();
        if (defender.pos3D) defender.pos3D.y = 0;
    }

    playExecutionCameraIfNeeded(attacker, target, delayMs = 0) {
        if (this.executionAttackCameraPlayed) return;
        const run = () => {
            if (this.executionAttackCameraPlayed) return;
            if (this.renderer?.playRealAttackCamera) {
                this.renderer.playRealAttackCamera(this.units, null, { attacker, target });
            } else {
                this.triggerCombatAttackCamera(attacker, target);
            }
            this.executionAttackCameraPlayed = true;
        };
        if (delayMs > 0) setTimeout(run, delayMs);
        else run();
    }

    initUnitPos3D(unit, offScreen = true) {
        const home = this.getUnitHome3D(unit);
        unit.side = home.side;
        if (unit.knockFlyOverkillAccum == null) unit.knockFlyOverkillAccum = 0;
        unit.dying = false;
        unit.deathFx = null;
        unit.deathTiltAngle = 0;
        if (offScreen) {
            unit.pos3D = this.renderer.getOffScreen3D(unit.slotNumber);
        } else {
            unit.pos3D = { x: home.x, y: home.y, z: home.z };
        }
    }

    normalizeRedSlotNumber(raw) {
        const n = Number(raw);
        if (n >= SLOT_RED_START && n <= 40) return n;
        if (n >= 1 && n <= 20) return this.renderer.getMirrorSlotNumber(n);
        if (n >= 0 && n < 20) return SLOT_RED_START + n;
        return SLOT_RED_START;
    }

    getPlayerHomeSlotNumber() {
        let pos = this.tierInfo?.battle_pos || 1;
        if (this.tierInfo?.pet && pos === 2) {
            console.log("🐾 寵物佔據 8 號位，玩家自動移至 1 號位（格 3）！");
            pos = 1;
        }
        return BATTLE_POS_TO_SLOT[pos] ?? 3;
    }

    async loadPlayerSkills() {
        const charId = window.player?.char_id || this.tierInfo?.char_id;
        if (!charId) {
            this.playerSkills = this.tierInfo?.skills || window.playerSkills || [];
            return;
        }
        try {
            const res = await fetch(`https://molai.mycloudnas.com:3001/get-skills/${charId}`);
            const data = await res.json();
            if (data.success) {
                this.playerSkills = data.skills || [];
                window.playerSkills = this.playerSkills;
            }
        } catch (e) {
            console.warn('[Battle] load skills failed', e);
            this.playerSkills = this.tierInfo?.skills || window.playerSkills || [];
        }
    }

    getBattleSkills() {
        return (this.playerSkills || [])
            .filter(s => s.category === 'battle')
            .sort((a, b) => {
                const sa = a.hotbarSlot ?? 999;
                const sb = b.hotbarSlot ?? 999;
                return sa - sb || String(a.name).localeCompare(String(b.name));
            });
    }

    getSkillEntry(skillKey) {
        return (this.playerSkills || []).find(s => s.skillKey === skillKey);
    }

    recordSkillUse(skillKey) {
        if (!skillKey) return;
        this.skillUseCounts[skillKey] = (this.skillUseCounts[skillKey] || 0) + 1;
    }

    buildSkillUsesPayload() {
        return Object.entries(this.skillUseCounts).map(([skillKey, count]) => ({ skillKey, count }));
    }

    async init() {
        const username = getBattleUsername();
        if (username) {
            try {
                const response = await fetch(`https://molai.mycloudnas.com:3001/get-ability?username=${username}`);
                const data = await response.json();
                if (data.success && data.ability) {
                    this.tierInfo.battle_pos = data.ability.battle_pos;
                    console.log(`[位置同步] 開戰前位置校準為: ${this.tierInfo.battle_pos}`);
                }
            } catch (e) {
                console.error("[位置同步] 開戰前同步玩家位置失敗:", e);
            }
        }
        await this.loadPlayerSkills();
        if (typeof window.BookSystem?.loadPlayerInventoryFromServer === 'function') {
            try {
                const invLoad = await window.BookSystem.loadPlayerInventoryFromServer();
                if (!invLoad?.success) {
                    console.warn('[Battle] equipment sync failed:', invLoad?.message);
                }
            } catch (e) {
                console.warn('[Battle] load inventory failed', e);
            }
        }

        console.log("⚔️ 🎬 3D 電影級戰鬥開始！正在初始化場景...");
        window.isBattling = true;
        if (typeof window.sendBattleStatus === 'function') window.sendBattleStatus(true);
        if (typeof window.sendPlayerState === 'function' && window.player) {
            window.sendPlayerState({ ...window.player, isBattling: true });
        }
        window.currentBattleController = this;
        window.__battleChatBubble = (playerData, text) => this.showChatBubbleForPlayer(playerData, text);

        this.createBattleMenu();
        this.spawnUnits();
        const groundSnap = window.battleGroundSnapshot || window.battleSceneSnapshot;
        if (groundSnap && typeof this.renderer.applyBattleGroundSnapshot === 'function') {
            this.renderer.applyBattleGroundSnapshot(groundSnap);
        }
        this.bindEvents();

        if (this.menuZone) this.menuZone.style.display = 'none';
        if (this.gridWrapper) this.gridWrapper.style.display = 'none';
        if (this.timerDisplayEl) this.timerDisplayEl.style.display = 'none';
        if (!this.partyBattle) {
            this.startTurnCountdown();
        }
        this.triggerIntroCamera();

        this.clock.getDelta();
        this.loop();
    }

    stopTurnCountdown() {
        if (this.gameState.timerId) {
            clearInterval(this.gameState.timerId);
            this.gameState.timerId = null;
        }
    }

    startTurnCountdown(deadlineMs) {
        if (this.partyBattle) {
            if (!deadlineMs) return;
        } else {
            deadlineMs = deadlineMs || (Date.now() + 25000);
        }
        this.decisionDeadlineMs = deadlineMs;

        if (this.menuZone) this.menuZone.style.display = 'block';
        if (this.gridWrapper) this.gridWrapper.style.display = 'grid';
        if (this.cancelButton) this.cancelButton.style.setProperty('display', 'none', 'important');

        if (this.timerDisplayEl) {
            this.timerDisplayEl.style.display = 'block';
            this.timerDisplayEl.className = '';
        }

        if (this.renderer && typeof this.renderer.playDefaultEntrance === 'function') {
            this.renderer.playDefaultEntrance(this.units);
        }

        this.stopTurnCountdown();

        const tickCountdown = () => {
            const remaining = Math.max(0, Math.ceil((this.decisionDeadlineMs - Date.now()) / 1000));
            this.gameState.countdown = remaining;

            if (this.timerDisplayEl) {
                this.timerDisplayEl.innerText = remaining;
                this.timerDisplayEl.className = remaining <= 10 ? 'timer-danger-pulse' : '';
            }

            if (remaining <= 0) {
                this.stopTurnCountdown();
                if (this.timerDisplayEl) this.timerDisplayEl.style.display = 'none';

                if (this.renderer.cameraTimeline.isPlaying) {
                    this.renderer.cameraTimeline.isPlaying = false;
                    this.renderer.controls.target.copy(this.renderer.controls.target);
                    this.renderer.controls.update();
                }

                this.autoSelectCommands();
                if (this.partyBattle) {
                    this.submitPartyCommands();
                    this.menuZone.style.display = 'none';
                    this.gridWrapper.style.display = 'none';
                } else {
                    this.startExecutionPhase();
                }
            }
        };

        tickCountdown();
        this.gameState.timerId = setInterval(tickCountdown, 250);
    }

    notifyAnimationDone() {
        if (!this.partyBattle || !this.battleId) return;
        if (typeof window.sendBattleAnimationDone === 'function') {
            window.sendBattleAnimationDone(this.battleId, this.serverRound);
        }
    }

    applyDecisionWindow(deadlineMs) {
        if (!deadlineMs || this._exitedBattle) return;
        this.pendingDecisionDeadlineMs = null;
        if (this.petLadder) {
            if (this._skipPetLadderPlayback) {
                this.waitingForTimeline = false;
                if (this.endPayload) this.tryFinalizeBattle();
                return;
            }
            // 伺服器會自動推進回合；客戶端只隱藏選單並等待 timeline
            this.gameState.phase = 'decision';
            if (this.menuZone) this.menuZone.style.display = 'none';
            if (this.gridWrapper) this.gridWrapper.style.display = 'none';
            if (this.timerDisplayEl) this.timerDisplayEl.style.display = 'none';
            this.waitingForTimeline = true;
            return;
        }
        this.startTurnCountdown(deadlineMs);
        this.startDecisionPhase();
    }

    onBattleDecisionOpen(payload) {
        if (this._exitedBattle || !payload?.decisionDeadlineMs) return;
        if (payload.battleId && this.battleId && payload.battleId !== this.battleId) return;
        if (payload.round != null) this.serverRound = payload.round;

        if (this.gameState.phase === 'execution' || this.gameState.phase === 'intro' || this.waitingForTimeline) {
            this.pendingDecisionDeadlineMs = payload.decisionDeadlineMs;
            return;
        }

        this.applyDecisionWindow(payload.decisionDeadlineMs);
    }

    spawnUnits() {
        this.units = [];
        this.killLog = [];
        this.battleLoot = {};
        this.lootVfxPlayed = new Set();
        this.lootGrantedFromServer = null;
        this._heroLeveledUp = false;
        this._petLeveledUp = false;
        this._petSettlementResults = [];
        this.capturedPetsThisBattle = [];
        this.partyBattle = !!this.tierInfo?.partyBattle;
        this.pvpBattle = !!this.tierInfo?.pvpBattle;
        this.petLadder = !!(this.tierInfo?.petLadder);
        this.partyLeaderId = this.tierInfo?.partyLeaderId || null;
        if (this.petLadder) {
            const spd = Number(window.battlePlaybackSpeed);
            window.battlePlaybackSpeed = (spd === 2) ? 2 : 1;
            this._skipPetLadderPlayback = false;
            this.ensurePetLadderSpeedButtons();
        }
        this.battleId = this.tierInfo?.battleId || null;
        this.partyMembers = Array.isArray(this.tierInfo?.partyMembers) ? this.tierInfo.partyMembers : [];
        this.enemyDefinitions = Array.isArray(this.tierInfo?.enemies) ? this.tierInfo.enemies : null;
        const rawData = this.tierInfo || {};

        const pBP = rawData.bp || { vit: 10, str: 10, tgh: 10, agi: 10, mag: 5 };
        const masterySkills = this.playerSkills?.length ? this.playerSkills : (window.playerSkills || []);
        const heroStats = this.engine.calcHeroStats(pBP, masterySkills);
        const localWeaponBonus = getEquippedWeaponBattleBonus();
        const localArmorBonus = getEquippedArmorBattleBonus();
        const localFeetBonus = getEquippedFeetBattleBonus();
        const localHeadBonus = getEquippedHeadBattleBonus();
        const localAccBonus = getEquippedAccBattleBonus();

        if (this.partyBattle && Array.isArray(this.tierInfo?.units) && this.tierInfo.units.length > 0) {
            this.tierInfo.units.forEach(ud => {
                const unit = {
                    id: ud.unitId,
                    side: ud.side,
                    slotNumber: ud.slotNumber,
                    name: ud.name,
                    atk: ud.atk,
                    def: ud.def,
                    agi: ud.agi,
                    hitBonus: ud.hitBonus || 0,
                    critBonus: ud.critBonus || 0,
                    ctrBonus: ud.ctrBonus || 0,
                    curHp: ud.hp,
                    maxHp: ud.maxHp,
                    curMp: ud.mp != null ? ud.mp : (ud.maxMp ?? 0),
                    maxMp: ud.maxMp ?? ud.mp ?? 0,
                    mp: ud.mp,
                    alive: ud.alive !== false,
                    isHero: !!ud.isHero,
                    skin: Number(ud.skin || 0),
                    pet_id: ud.petMonsterId,
                    ai_commands: ud.ai_commands || [],
                    combatTrait: ud.combatTrait || null,
                    level: ud.level,
                    isDefending: false,
                    isFleeing: false,
                    monsterKey: ud.monsterKey,
                    attributes: ud.attributes,
                    weaponClass: ud.weaponClass || null,
                    // 對齊 godot scripts/battle.gd:1186-1194：party boss 冇 renderScale 時預設 1.5x，普通野獸維持 1.0x
                    renderScale: clampPetScale(
                        ud.renderScale != null
                            ? ud.renderScale
                            : (typeof ud.monsterKey === 'string' && ud.monsterKey.startsWith('boss_') ? 1.5 : 1),
                        1
                    ),
                    socketId: ud.ownerSocketId
                        || (String(ud.unitId || '').startsWith('player-') ? ud.unitId.slice(7) : null)
                        || (ud.unitId === 'player-main' ? this.partyLeaderId || window.myId : null),
                };
                this.initUnitPos3D(unit, true);
                this.units.push(unit);
            });
        } else if (this.partyBattle && this.partyMembers && this.partyMembers.length > 0) {
            const leaderEntry = this.partyMembers.find(m => m.unitId === 'player-main' || m.socketId === this.partyLeaderId) || this.partyMembers[0];
            const partyList = [leaderEntry].concat(this.partyMembers.filter(m => m !== leaderEntry));
            const partySlotNumbers = [3, 4, 2, 5, 1];
            partyList.slice(0, 5).forEach((member, index) => {
                const slotNumber = partySlotNumbers[index] ?? 4;
                const memberBP = (member && member.bp) || (index === 0 ? pBP : { vit: 10, str: 10, tgh: 10, agi: 10, mag: 5 });
                const memberSkills = (member && member.skills && member.skills.length)
                    ? member.skills
                    : (index === 0 ? masterySkills : []);
                const memberStats = this.engine.calcHeroStats(memberBP, memberSkills);
                const unitId = member.unitId || (index === 0 ? 'player-main' : `player-${member.socketId || index}`);
                const hpMp = resolveBattleHeroHpMp(
                    index === 0 ? rawData : { hp: member?.hp, mp: member?.mp, max_hp: member?.max_hp, max_mp: member?.max_mp },
                    memberStats,
                );
                const unit = {
                    id: unitId, side: 'blue', isHero: true, slotNumber,
                    name: (member && member.name) || (index === 0 ? rawData.name || '勇者' : '隊員'),
                    ...memberStats, ...hpMp,
                    skin: Number((member && member.skin) || (index === 0 ? rawData.skin || 0 : 0)),
                    alive: true, isDefending: false, isFleeing: false,
                    attributes: normalizeHeroEle(member?.ele || (index === 0 ? rawData.ele || window.player?.ele : null)),
                    socketId: member?.socketId || (index === 0 ? this.partyLeaderId || window.myId : null),
                };
                if (index === 0) {
                    applyWeaponBonusesToBattleUnit(unit, localWeaponBonus);
                    applyArmorBonusesToBattleUnit(unit, localArmorBonus);
                    applyFeetBonusesToBattleUnit(unit, localFeetBonus);
                    applyHeadBonusesToBattleUnit(unit, localHeadBonus);
                    applyAccessoryBonusesToBattleUnit(unit, localAccBonus);
                    unit.weaponClass = member?.equippedWeaponClass || member?.weaponClass || resolveEquippedWeaponClass();
                } else if (member?.equippedWeaponClass || member?.weaponClass) {
                    unit.weaponClass = member.equippedWeaponClass || member.weaponClass;
                }
                applyRefinementBonusesToUnit(unit, memberSkills);
                this.initUnitPos3D(unit, true);
                this.units.push(unit);
            });
        } else {
            const slotNumber = this.partyBattle ? SLOT_HERO_DEFAULT
                : (this.tierInfo?.tutorialBattle ? 2 : this.getPlayerHomeSlotNumber());
            const hpMp = resolveBattleHeroHpMp(rawData, heroStats);
            const unit = {
                id: 'player-main', side: 'blue', isHero: true, slotNumber,
                name: rawData.name || "勇者", ...heroStats, ...hpMp,
                skin: Number(rawData.skin || 0),
                alive: true, isDefending: false, isFleeing: false,
                attributes: normalizeHeroEle(rawData.ele || window.player?.ele),
                socketId: window.myId || null,
            };
            applyWeaponBonusesToBattleUnit(unit, localWeaponBonus);
            applyArmorBonusesToBattleUnit(unit, localArmorBonus);
            applyFeetBonusesToBattleUnit(unit, localFeetBonus);
            applyHeadBonusesToBattleUnit(unit, localHeadBonus);
            applyAccessoryBonusesToBattleUnit(unit, localAccBonus);
            unit.weaponClass = resolveEquippedWeaponClass();
            applyRefinementBonusesToUnit(unit, masterySkills);
            this.initUnitPos3D(unit, true);
            this.units.push(unit);
        }

        const deployPets = !this.partyBattle && Array.isArray(rawData.deployPets) && rawData.deployPets.length
            ? rawData.deployPets
            : null;

        if (deployPets) {
            for (const entry of deployPets) {
                const pet = entry?.pet;
                if (!pet || pet.monster_id == null || Number(pet.hp) <= 0) continue;
                const petLevel = pet.level || 1;
                const petPack = buildPetBattleUnitStats(pet, getSkillMeta);
                const petStats = petPack.unitLike;
                const monsterIdNumber = resolvePetMonsterId(pet.monster_id);
                const formationSlot = Number(entry.slot || 3);
                const petSlot = this.tierInfo?.tutorialBattle ? 7
                    : (entry.battleSlot ?? BEAST_KING_SLOT_TO_BATTLE_SLOT[formationSlot] ?? SLOT_PET_DEFAULT);
                const unit = {
                    id: `player-pet-${pet.pet_id || ''}-slot${formationSlot}`,
                    side: 'blue', isHero: false, slotNumber: petSlot,
                    name: pet.name || pet.pet_name || '寵物', level: petLevel,
                    atk: petStats.atk, def: petStats.def, agi: petStats.agi,
                    curHp: pet.hp ?? petStats.hp, maxHp: petStats.hp,
                    curMp: pet.mp ?? petStats.mp, maxMp: petStats.mp,
                    hitBonus: petStats.hitBonus, evadeBonus: petStats.evadeBonus,
                    critBonus: petStats.critBonus, ctrBonus: petStats.ctrBonus,
                    alive: true, isDefending: false, isFleeing: false,
                    pet_id: monsterIdNumber,
                    pet_db_id: pet.pet_id,
                    beastKingSlot: formationSlot,
                    monsterKey: pet.monster_id,
                    renderScale: clampPetScale(pet.scale, 1),
                    ai_commands: pet.ai_commands || [],
                };
                this.initUnitPos3D(unit, true);
                this.units.push(unit);
            }
        } else if (!this.partyBattle && rawData.pet && rawData.pet.monster_id != null && Number(rawData.pet.hp) > 0) {
            const pet = rawData.pet;
            const petLevel = pet.level || 1;
            const petPack = buildPetBattleUnitStats(pet, getSkillMeta);
            const petStats = petPack.unitLike;
            const monsterIdNumber = resolvePetMonsterId(pet.monster_id);

            const petSlot = this.tierInfo?.tutorialBattle ? 7 : SLOT_PET_DEFAULT;
            const unit = {
                id: `player-pet-${pet.pet_id || ''}`, side: 'blue', isHero: false, slotNumber: petSlot,
                name: pet.name || pet.pet_name || '寵物', level: petLevel,
                atk: petStats.atk, def: petStats.def, agi: petStats.agi,
                curHp: pet.hp ?? petStats.hp, maxHp: petStats.hp,
                curMp: pet.mp ?? petStats.mp, maxMp: petStats.mp,
                hitBonus: petStats.hitBonus, evadeBonus: petStats.evadeBonus,
                critBonus: petStats.critBonus, ctrBonus: petStats.ctrBonus,
                alive: true, isDefending: false, isFleeing: false,
                pet_id: monsterIdNumber,
                monsterKey: pet.monster_id,
                renderScale: clampPetScale(pet.scale, 1),
                ai_commands: pet.ai_commands || []
            };
            this.initUnitPos3D(unit, true);
            this.units.push(unit);
        }

        const hasServerUnits = this.partyBattle && Array.isArray(this.tierInfo?.units) && this.tierInfo.units.length > 0;
        if (!hasServerUnits) {
        const enemyCount = this.tierInfo?.quantity
            ? (Array.isArray(this.tierInfo.quantity)
                ? Math.floor(Math.random() * (this.tierInfo.quantity[1] - this.tierInfo.quantity[0] + 1)) + this.tierInfo.quantity[0]
                : this.tierInfo.quantity)
            : 1;

        if (this.enemyDefinitions && this.enemyDefinitions.length > 0) {
            for (let i = 0; i < this.enemyDefinitions.length; i++) {
                const ed = this.enemyDefinitions[i];
                const explicitKey = ed.battleData?.monsterKey;
                const mIdString = explicitKey
                    ? resolveEncounterMonsterKey(explicitKey)
                    : pickEncounterMonsterWithVariant(this.tierInfo, MonsterDB);
                const eData = MonsterDB[mIdString] || MonsterDB["monster_001"];
                const spriteKey = ed.battleData?.spriteMonsterKey
                    ? resolveEncounterMonsterKey(ed.battleData.spriteMonsterKey)
                    : null;
                const spriteData = spriteKey ? (MonsterDB[spriteKey] || null) : null;
                const rawSlot = ed.slotNumber ?? ed.slotIndex ?? i;
                const slotNumber = this.normalizeRedSlotNumber(rawSlot);
                if (slotNumber < SLOT_RED_START || slotNumber > 40) continue;

                const monsterLevel = this.tierInfo?.level || 1;
                const absoluteBP = calcMonsterBP(eData, monsterLevel);
                const enemyStats = this.engine.calcStats(absoluteBP);
                const renderScale = randomEnemyScale();
                const unit = {
                    id: ed.unitId || `enemy-${i}`, side: 'red', isHero: false, slotNumber,
                    name: ed.name || eData.name, level: monsterLevel, ...enemyStats,
                    curHp: enemyStats.hp, maxHp: enemyStats.hp,
                    alive: true, isDefending: false, isFleeing: false,
                    pet_id: parseInt((spriteData || eData).id), monsterKey: mIdString,
                    renderScale,
                    attributes: eData.attributes || null,
                    bp: absoluteBP,
                };
                if (!this.tierInfo?.gatherBattle) {
                    const boost = resolveSpawnEnemyBoost(mIdString, monsterLevel, this.tierInfo);
                    if (boost) {
                        applyFloorBoostToEnemyUnit(unit, absoluteBP, boost, getSkillMeta, (bp) => this.engine.calcStats(bp));
                    } else {
                        applyEnemySizeStats(unit, absoluteBP, (bp) => this.engine.calcStats(bp));
                    }
                }
                if (this.tierInfo?.gatherBattle) {
                    unit.gatherInvincible = true;
                    unit.curHp = 99999;
                    unit.maxHp = 99999;
                    unit.hp = 99999;
                    unit.displayHp = 99999;
                }
                this.initUnitPos3D(unit, true);
                this.units.push(unit);
            }
        } else {
            const availableSlots = Array.from({ length: 20 }, (_, i) => SLOT_RED_START + i).sort(() => 0.5 - Math.random());
            for (let i = 0; i < enemyCount; i++) {
                const slotNumber = availableSlots[i];
                if (slotNumber === undefined) continue;
                const mIdString = pickEncounterMonsterWithVariant(this.tierInfo, MonsterDB);
                const eData = MonsterDB[mIdString] || MonsterDB["monster_001"];

                const monsterLevel = this.tierInfo?.level || 1;
                const absoluteBP = calcMonsterBP(eData, monsterLevel);
                const enemyStats = this.engine.calcStats(absoluteBP);
                const renderScale = randomEnemyScale();
                const unit = {
                    id: `enemy-${i}`, side: 'red', isHero: false, slotNumber,
                    name: eData.name, level: monsterLevel, ...enemyStats,
                    curHp: enemyStats.hp, maxHp: enemyStats.hp,
                    alive: true, isDefending: false, isFleeing: false,
                    pet_id: parseInt(eData.id), monsterKey: mIdString,
                    renderScale,
                    attributes: eData.attributes || null,
                    bp: absoluteBP,
                };
                if (!this.tierInfo?.gatherBattle) {
                    const boost = resolveSpawnEnemyBoost(mIdString, monsterLevel, this.tierInfo);
                    if (boost) {
                        applyFloorBoostToEnemyUnit(unit, absoluteBP, boost, getSkillMeta, (bp) => this.engine.calcStats(bp));
                    } else {
                        applyEnemySizeStats(unit, absoluteBP, (bp) => this.engine.calcStats(bp));
                    }
                }
                this.initUnitPos3D(unit, true);
                this.units.push(unit);
            }
        }
        }

        const seen = new Set();
        this.units = this.units.filter(u => {
            if (!u || !u.id) return false;
            if (seen.has(u.id)) return false;
            seen.add(u.id);
            return true;
        });

        if (this.partyBattle) {
            const slotSeen = new Set();
            this.units = this.units.filter(u => {
                if (u.side !== 'blue') return true;
                const key = u.slotNumber;
                if (slotSeen.has(key)) return false;
                slotSeen.add(key);
                return true;
            });
        }

        if (this.tierInfo?.tutorialBattle) {
            injectTutorialAllies(this);
        }

        if (window.myId) {
            if (this.pvpBattle) {
                const mine = this.partyMembers.find(m => m.socketId === window.myId);
                if (mine?.unitId) this.controlledUnitId = mine.unitId;
            } else if (this.partyBattle && this.partyLeaderId && window.myId === this.partyLeaderId) {
                this.controlledUnitId = 'player-main';
            } else if (this.partyBattle) {
                const myUnitId = `player-${window.myId}`;
                if (this.units.some(uu => uu.id === myUnitId)) this.controlledUnitId = myUnitId;
            } else {
                this.controlledUnitId = 'player-main';
            }
        }
    }

    getDecisionHeroes() {
        if (this.pvpBattle || this.partyBattle) {
            const owned = this.getOwnerUnitIds();
            return this.units.filter(u => u.isHero && u.alive && owned.includes(u.id));
        }
        return this.units.filter(u => u.side === 'blue' && u.isHero && u.alive && !u.tutorialAlly);
    }

    getCurrentDecisionUnit() {
        const heroes = this.getDecisionHeroes();
        return heroes[this.currentDecisionIndex] || null;
    }

    getEnemySideForUnit(unit) {
        return unit?.side === 'blue' ? 'red' : 'blue';
    }

    playEnemyTargetTransition(curUnit, onComplete, options = {}) {
        playBattleSfx('menu_open');
        const playTransition = curUnit?.side === 'red'
            ? this.renderer?.playAllyMenuTransition
            : this.renderer?.playAttackMenuTransition;
        if (playTransition) {
            playTransition.call(this.renderer, this.units, onComplete, options);
        } else if (onComplete) {
            onComplete();
        }
    }

    playAllyTargetTransition(curUnit, onComplete) {
        const playTransition = curUnit?.side === 'red'
            ? this.renderer?.playAttackMenuTransition
            : this.renderer?.playAllyMenuTransition;
        if (playTransition) {
            playTransition.call(this.renderer, this.units, onComplete);
        } else if (onComplete) {
            onComplete();
        }
    }

    _unitForRules(u) {
        return u ? { ...u, unitId: u.id ?? u.unitId } : null;
    }

    _unitsForRules() {
        return this.units.map(u => ({ ...u, unitId: u.id }));
    }

    isTargetBlocked(target, attacker = null) {
        return beIsTargetBlocked(
            this._unitForRules(target),
            this._unitsForRules(),
            this._unitForRules(attacker)
        );
    }

    findBlocker(target, attacker = null) {
        const blocker = beFindBlocker(
            this._unitForRules(target),
            this._unitsForRules(),
            this._unitForRules(attacker)
        );
        return blocker ? this.findUnit(blocker.unitId) : null;
    }

    updatePointerFromClient(clientX, clientY) {
        const cvs = this.renderer.canvas;
        const r = cvs.getBoundingClientRect();
        this.gameState.mousePos.x = clientX - r.left;
        this.gameState.mousePos.y = clientY - r.top;
    }

    handleCanvasPointerAction() {
        if (this.gameState.phase === 'select_target') this.handleTargetClick();
        else if (this.gameState.phase === 'select_skill_target') this.handleSkillTargetClick();
        else if (this.gameState.phase === 'select_skill_slot') this.handleGroupMagicSlotClick();
        else if (this.gameState.phase === 'select_item_target') this.handleItemTargetClick();
        else if (this.gameState.phase === 'select_position') this.handlePositionClick();
    }

    bindEvents() {
        const cvs = this.renderer.canvas;
        let lastTouchActionAt = 0;

        cvs.onmousemove = e => this.updatePointerFromClient(e.clientX, e.clientY);

        cvs.onclick = e => {
            if (Date.now() - lastTouchActionAt < 400) return;
            this.updatePointerFromClient(e.clientX, e.clientY);
            this.handleCanvasPointerAction();
        };

        cvs.addEventListener('touchstart', e => {
            if (e.touches.length > 0) {
                this.updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
            }
            if (this.gameState.phase === 'select_skill_slot' && this.renderer) {
                this.renderer._touchAimingGroupMagic = true;
            }
        }, { passive: true });

        cvs.addEventListener('touchmove', e => {
            if (e.touches.length > 0) {
                this.updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
            }
            if (this.gameState.phase === 'select_skill_slot') {
                e.preventDefault();
            }
        }, { passive: false });

        cvs.addEventListener('touchend', e => {
            if (e.changedTouches.length === 0) return;
            this.updatePointerFromClient(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
            if (this.renderer) this.renderer._touchAimingGroupMagic = false;
            if (this.gameState.phase === 'select_target' || this.gameState.phase === 'select_skill_target'
                || this.gameState.phase === 'select_skill_slot' || this.gameState.phase === 'select_item_target'
                || this.gameState.phase === 'select_position') {
                e.preventDefault();
                lastTouchActionAt = Date.now();
                this.handleCanvasPointerAction();
            }
        }, { passive: false });
    }

    isGatherFleeOnly() {
        return !!(this.tierInfo?.gatherBattle || this.tierInfo?.fleeOnly);
    }

    buildGatherFleeGrid() {
        if (!this.gridWrapper) return;
        this.gridWrapper.innerHTML = '';
        this.gridWrapper.className = 'battle-gather-flee-grid';
        this.gridWrapper.style.display = 'grid';
        const btn = document.createElement('button');
        btn.className = 'battle-cmd-btn battle-gather-flee-btn';
        btn.innerHTML = `<span class="btn-icon">💨</span><span class="btn-text">逃跑</span>`;
        btn.style.cursor = 'pointer';
        btn.onclick = () => { playBattleSfx('ui_click'); this.handleMenuSelect(5); };
        this.gridWrapper.appendChild(btn);
    }

    ensurePetLadderSpeedButtons() {
        const container = document.getElementById('gameCanvas-container');
        if (!container) return;
        let bar = document.getElementById('pet-ladder-speed-bar');
        if (bar) bar.remove();
        bar = document.createElement('div');
        bar.id = 'pet-ladder-speed-bar';
        bar.style.cssText = [
            'position:absolute', 'top:6px', 'right:6px', 'z-index:10050',
            'display:flex', 'gap:4px', 'pointer-events:auto',
        ].join(';');
        const btnCss = (active) => [
            'min-width:36px', 'height:26px', 'padding:0 6px',
            'border:1px solid #5c3a21', 'border-radius:4px',
            'font:bold 12px "Microsoft JhengHei", monospace',
            'cursor:pointer',
            active ? 'background:#b15b00;color:#fff' : 'background:rgba(245,230,196,0.92);color:#2b1a0a',
        ].join(';');
        const cur = getBattlePlaybackSpeed();
        [1, 2].forEach((spd) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = `${spd}X`;
            btn.dataset.speed = String(spd);
            btn.style.cssText = btnCss(spd === cur);
            btn.onclick = (e) => {
                e.stopPropagation();
                if (this._skipPetLadderPlayback) return;
                window.battlePlaybackSpeed = spd;
                bar.querySelectorAll('button[data-speed]').forEach((b) => {
                    const s = Number(b.dataset.speed);
                    b.style.background = s === spd ? '#b15b00' : 'rgba(245,230,196,0.92)';
                    b.style.color = s === spd ? '#fff' : '#2b1a0a';
                });
                try { playBattleSfx('ui_click'); } catch (_) {}
            };
            bar.appendChild(btn);
        });
        const skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.textContent = '>|';
        skipBtn.title = '跳到結果';
        skipBtn.dataset.skip = '1';
        skipBtn.style.cssText = btnCss(false);
        skipBtn.onclick = (e) => {
            e.stopPropagation();
            this.requestPetLadderSkipToEnd(skipBtn);
        };
        bar.appendChild(skipBtn);
        container.appendChild(bar);
        this.petLadderSpeedBar = bar;
    }

    requestPetLadderSkipToEnd(skipBtn) {
        if (!this.petLadder || this._skipPetLadderPlayback || this.isFinalizingBattle || this._exitedBattle) return;
        this._skipPetLadderPlayback = true;
        if (skipBtn) {
            skipBtn.disabled = true;
            skipBtn.style.opacity = '0.55';
            skipBtn.style.cursor = 'default';
            skipBtn.style.background = '#b15b00';
            skipBtn.style.color = '#fff';
        }
        try { playBattleSfx('ui_click'); } catch (_) {}
        this.abortPetLadderPlayback();
        if (this.endPayload) {
            this.tryFinalizeBattle();
            return;
        }
        if (typeof window.sendPetLadderSkipToEnd === 'function' && this.battleId) {
            window.sendPetLadderSkipToEnd(this.battleId);
        }
    }

    abortPetLadderPlayback() {
        this.remoteTimeline = [];
        this.waitingForTimeline = false;
        this.pendingDecisionDeadlineMs = null;
        if (typeof this.renderer?.stopSkillEffect === 'function') {
            try { this.renderer.stopSkillEffect(); } catch (_) {}
        }
        if (this.renderer?.cameraTimeline?.isPlaying) {
            this.renderer.cameraTimeline.isPlaying = false;
        }
        if (this.gameState?.phase === 'execution' || this.gameState?.phase === 'intro') {
            this.gameState.phase = 'post_execution';
        }
    }

    removePetLadderSpeedButtons() {
        const bar = document.getElementById('pet-ladder-speed-bar');
        if (bar) bar.remove();
        this.petLadderSpeedBar = null;
    }

    createBattleMenu() {
        const container = document.getElementById('gameCanvas-container');
        
        let oldTimer = document.getElementById('battle-pure-timer');
        if (oldTimer) oldTimer.remove();

        const pureTimer = document.createElement('div');
        pureTimer.id = 'battle-pure-timer';
        pureTimer.style.display = 'none'; 
        container.appendChild(pureTimer);
        this.timerDisplayEl = pureTimer;

        let menuZone = document.getElementById('battle-menu-zone');
        if (menuZone) menuZone.remove();
        menuZone = document.createElement('div');
        menuZone.id = 'battle-menu-zone';
        menuZone.style = "display:none; width:324px; height:90px; margin-top:6px; position: absolute; bottom: 5px; left: 50%; transform: translateX(-50%); z-index: 9999;";
        const gridWrapper = document.createElement('div');
        gridWrapper.id = 'battle-grid-wrapper';
        gridWrapper.style = "display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; width: 100%; height: 100%; pointer-events: auto;";
        if (this.petLadder || this.tierInfo?.petLadder) {
            // 寵物天梯：無主角指令選單
            this.gridWrapper = gridWrapper;
        } else if (this.isGatherFleeOnly()) {
            this.gridWrapper = gridWrapper;
            this.buildGatherFleeGrid();
        } else {
        const battleLabels = (window.PIKA_LANG === 'en')
            ? [
                { label: "Attack", icon: "⚔️" }, { label: "Defend", icon: "🛡️" }, { label: "Skills", icon: "✨" },
                { label: "Items", icon: "🎒" }, { label: "Position", icon: "📍" }, { label: "Flee", icon: "💨" }
            ]
            : [
                { label: "攻擊", icon: "⚔️" }, { label: "防禦", icon: "🛡️" }, { label: "技能", icon: "✨" },
                { label: "物品", icon: "🎒" }, { label: "位置", icon: "📍" }, { label: "逃跑", icon: "💨" }
            ];
        const menuOptions = battleLabels;
        menuOptions.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.className = 'battle-cmd-btn';
            btn.innerHTML = `<span class="btn-icon">${opt.icon}</span><span class="btn-text">${opt.label}</span>`;
            btn.style = "padding: 6px 0; cursor: pointer;";
            btn.onclick = () => { playBattleSfx('ui_click'); this.handleMenuSelect(idx); };
            gridWrapper.appendChild(btn);
        });
        }
        menuZone.appendChild(gridWrapper);
        const cancelBtn = document.createElement('button');
        cancelBtn.id = 'battle-cancel-btn';
        cancelBtn.style = "display: none !important; pointer-events: auto;";
        cancelBtn.innerHTML = `<span class="btn-icon">❌</span><span class="btn-text">返回</span>`;
        cancelBtn.onclick = () => { playBattleSfx('ui_click'); this.handleCancelAction(); };
        menuZone.appendChild(cancelBtn);
        container.appendChild(menuZone);
        this.menuZone = menuZone;
        this.gridWrapper = gridWrapper;
        this.cancelButton = cancelBtn;
        if (this.petLadder || this.tierInfo?.petLadder) {
            this.ensurePetLadderSpeedButtons();
        }
    }

    startDecisionPhase() {
        const prevPhase = this.gameState.phase;
        const isNewTurn = prevPhase !== 'decision';
        this.gameState.phase = 'decision';
        if (isNewTurn) {
            this.commandQueue = [];
            this.waitingForTimeline = false;
            this.currentDecisionIndex = 0;
        }

        if (!this.gameState.timerId) {
            this.startTurnCountdown();
        }

        this.menuZone.style.display = 'block';
        this.menuZone.style.pointerEvents = 'auto';
        this.gridWrapper.style.display = 'grid';
        this.cancelButton.style.setProperty('display', 'none', 'important');
        this.renderer.setControlsLocked(false);
        if (typeof this.renderer.resetCameraManipulationFlag === 'function') {
            this.renderer.resetCameraManipulationFlag();
        }
        // execution/post_execution 回到 decision 時，確保播放後續分鏡池
        if (isNewTurn
            && (prevPhase === 'post_execution' || prevPhase === 'execution')
            && typeof this.renderer.playDecisionWaitCamera === 'function'
            && !this.renderer?.cameraTimeline?.isPlaying) {
            this.renderer.playDecisionWaitCamera(this.units, null, 0.2);
        }
        this.units.forEach(u => { u.isDefending = false; u.isFleeing = false; });
        tickCounterStanceRound(this.units);
        tickDodgeStanceRound(this.units);
        // 飾物每回合+血：交俾裝備者真正「行動」嗰陣喺 timeline 內 trigger
        // (見 startExecutionPhase 入面 playAccessoryHpRegenOnAction)

        this.nextUnitDecision();
    }

    applyAccessoryHpRegenForTurn() {
        for (const unit of this.units || []) {
            if (!unit?.isHero || !unit.alive) continue;
            const amount = Math.floor(Number(unit.hpRegen) || 0);
            if (amount <= 0) continue;
            const maxHp = Number(unit.maxHp) || 0;
            const before = Number(unit.curHp ?? unit.hp) || 0;
            if (before <= 0 || before >= maxHp) continue;
            const after = Math.min(maxHp, before + amount);
            const healed = after - before;
            if (healed <= 0) continue;
            unit.curHp = after;
            if (unit.hp != null) unit.hp = after;
            try {
                if (this.fxManager?.damageTexts && typeof this.fxManager._createDamageText === 'function') {
                    const x = unit.screenX ?? unit.x ?? 400;
                    const y = (unit.screenY ?? unit.y ?? 300) - 40;
                    const txt = this.fxManager._createDamageText(x, y, `+${healed}`);
                    if (txt) {
                        txt.color = '#33cc66';
                        this.fxManager.damageTexts.push(txt);
                    }
                } else if (this.renderer?.showFloatingText) {
                    this.renderer.showFloatingText(unit, `+${healed}`, '#33cc66');
                }
            } catch (_) { /* ignore VFX errors */ }
        }
    }

    /**
     * 飾物「每回合 +HP」：到裝備者行動時，先播 ml_recover 補血特效 + magic_heal 音效，
     * 再實際回血。會 await 特效完先繼續之後嘅攻擊／技能動作。
     * @returns {Promise<number>} 實際補血量（0 = 冇需要補）
     */
    async playAccessoryHpRegenOnAction(attacker) {
        if (!attacker || !attacker.isHero || !attacker.alive) return 0;
        const amount = Math.floor(Number(attacker.hpRegen) || 0);
        if (amount <= 0) return 0;
        const maxHp = Number(attacker.maxHp) || 0;
        const before = Number(attacker.curHp ?? attacker.hp) || 0;
        if (before <= 0 || before >= maxHp) return 0;
        const after = Math.min(maxHp, before + amount);
        const healed = after - before;
        if (healed <= 0) return 0;

        // 1) 播恢復魔法特效 + 音效（落裝備者身上）
        try {
            if (this.renderer?.playSkillEffect) {
                const pos3D = attacker.pos3D
                    || (this.getUnitHome3D ? this.getUnitHome3D(attacker) : null)
                    || (this.renderer.getSlot3D ? this.renderer.getSlot3D(attacker.slotNumber) : null);
                if (pos3D) {
                    const fxOpts = {
                        level: 1,
                        fxScale: this.renderer.getBattleFxScale?.() ?? 0.56,
                        fireAndForget: true,
                        gatherOnly: true,
                        resolveTarget: () => pos3D,
                        resolveCaster: () => pos3D,
                    };
                    await this.renderer.playSkillEffect('ml_recover', pos3D, pos3D, fxOpts);
                }
            }
            playBattleSfx('magic_heal');
        } catch (_) { /* ignore VFX errors */ }

        // 2) 套用實際回血
        attacker.curHp = after;
        if (attacker.hp != null) attacker.hp = after;

        // 3) 顯示 +X HP 浮動文字
        try {
            if (this.fxManager?.damageTexts && typeof this.fxManager._createDamageText === 'function') {
                const x = attacker.screenX ?? attacker.x ?? 400;
                const y = (attacker.screenY ?? attacker.y ?? 300) - 40;
                const txt = this.fxManager._createDamageText(x, y, `+${healed}`);
                if (txt) {
                    txt.color = '#33cc66';
                    this.fxManager.damageTexts.push(txt);
                }
            } else if (this.renderer?.showFloatingText) {
                this.renderer.showFloatingText(attacker, `+${healed}`, '#33cc66');
            }
        } catch (_) { /* ignore VFX errors */ }

        return healed;
    }

    beginNewDecisionRound() {
        if (this._exitedBattle) return;
        this.commandQueue = [];
        this.waitingForTimeline = false;
        this.currentDecisionIndex = 0;
        this.gameState.phase = 'post_execution';

        if (this.partyBattle) {
            this.notifyAnimationDone();
            if (this.pendingDecisionDeadlineMs) {
                this.applyDecisionWindow(this.pendingDecisionDeadlineMs);
            }
            return;
        }

        this.startTurnCountdown();
        this.startDecisionPhase();
    }

    applyServerUnitState(unitState) {
        if (!Array.isArray(unitState)) return;
        unitState.forEach(su => {
            const u = this.findUnit(su.unitId);
            if (u) {
                if (su.hp != null) u.curHp = su.hp;
                if (su.mp != null) {
                    u.curMp = su.mp;
                    u.mp = su.mp;
                }
                if (su.maxMp != null) u.maxMp = su.maxMp;
                if (su.alive != null) u.alive = su.alive;
                if (u.curHp <= 0) u.alive = false;
            }
        });
    }

    getOwnerUnitIds() {
        if (!this.partyBattle) return [];
        if (this.pvpBattle) {
            const mine = (this.partyMembers || []).find(m => m.socketId === window.myId);
            return mine?.unitId ? [mine.unitId] : [];
        }
        const ownedIds = [];
        if (window.myId) {
            if (this.partyLeaderId && window.myId === this.partyLeaderId) {
                ownedIds.push('player-main');
                if (this.units.some(u => u.id === 'pet-main')) ownedIds.push('pet-main');
            }
            const memberUnitId = `player-${window.myId}`;
            if (this.units.some(u => u.id === memberUnitId)) ownedIds.push(memberUnitId);
            const petId = `pet-${window.myId}`;
            if (this.units.some(u => u.id === petId)) ownedIds.push(petId);
        }
        return [...new Set(ownedIds)];
    }

    resolveLootRecipientUnit(attacker) {
        if (!attacker) return null;
        if (attacker.isHero) return attacker;
        const heroMain = this.units.find(u => u.id === 'player-main' && u.isHero);
        if (attacker.id === 'pet-main' || attacker.id.startsWith('player-pet')) {
            return heroMain || attacker;
        }
        if (attacker.id.startsWith('pet-')) {
            const socketId = attacker.id.slice(4);
            const heroId = socketId ? `player-${socketId}` : null;
            return this.units.find(u => u.id === heroId && u.isHero) || heroMain || attacker;
        }
        return attacker;
    }

    isOwnedUnit(unit) {
        if (!unit || !this.partyBattle) return true;
        if (this.pvpBattle) return unit.isHero && this.getOwnerUnitIds().includes(unit.id);
        return this.getOwnerUnitIds().includes(unit.id);
    }

    formatBattleLootItems(source) {
        if (Array.isArray(source) && source.length) {
            return source.map(i => {
                const id = parseInt(i.itemId ?? i.id, 10);
                const info = typeof window.getItemInfo === 'function' ? window.getItemInfo(String(id)) : null;
                return {
                    itemId: id,
                    qty: i.qty,
                    name: resolveLootDisplayName(id, i.name),
                    iconID: info?.iconID ?? i.iconID ?? id,
                };
            });
        }
        return Object.entries(source || {}).map(([itemId, qty]) => {
            const id = parseInt(itemId, 10);
            const info = typeof window.getItemInfo === 'function' ? window.getItemInfo(String(id)) : null;
            return {
                itemId: id,
                qty,
                name: resolveLootDisplayName(id, null),
                iconID: info?.iconID ?? id,
            };
        });
    }

    addBattleLoot(attacker, drops) {
        if (!this.isOwnedUnit(attacker)) return;
        for (const d of drops) {
            this.battleLoot[d.itemId] = (this.battleLoot[d.itemId] || 0) + (d.qty ?? 1);
        }
    }

    async playKillLootVFX(target, attacker) {
        if (!target?.monsterKey) return;
        if (this.lootVfxPlayed.has(target.id)) return;
        this.lootVfxPlayed.add(target.id);
        const drops = rollMonsterDrops(target.monsterKey, MonsterDB);
        if (!drops.length) return;
        const recipient = this.resolveLootRecipientUnit(attacker);
        const targetPos3D = target.pos3D || this.renderer.getSlot3D(target.slotNumber);
        const toPos3D = recipient?.pos3D || this.renderer.getSlot3D(recipient?.slotNumber);
        for (const d of drops) {
            playBattleSfx('loot');
            if (this.renderer?.triggerLootDrop) {
                await this.renderer.triggerLootDrop(targetPos3D, toPos3D, d.itemId);
            }
            this.addBattleLoot(attacker, [d]);
        }
    }

    buildSettleSnapshotData() {
        if (this.pvpBattle || this._battleSnapshotSaved) return null;
        const username = getBattleUsername();
        if (!username) return null;

        let heroUnit;
        if (this.partyBattle) {
            const ownerIds = this.getOwnerUnitIds();
            heroUnit = this.units.find(u => u.isHero && ownerIds.includes(u.id));
        } else {
            heroUnit = this.units.find(u => u.id === 'player-main' && u.isHero);
        }
        if (!heroUnit) return null;

        const hero = {
            username,
            expGained: 0,
            currentHp: Math.max(0, heroUnit.curHp),
            currentMp: heroUnit.curMp ?? heroUnit.mp ?? heroUnit.maxMp ?? 0,
            fled: true,
            win: false,
            kills: [],
        };

        let pet = null;
        const activePet = this.tierInfo?.pet || window.player?.active_pet;
        let petUnit = null;
        if (this.partyBattle) {
            const ownerIds = this.getOwnerUnitIds();
            petUnit = this.units.find(u =>
                ownerIds.includes(u.id)
                && (u.id === 'pet-main' || u.id.startsWith('pet-') || u.id.startsWith('player-pet'))
            );
        } else {
            petUnit = this.units.find(u => u.id.startsWith('player-pet') || u.id === 'pet-main');
        }
        if (activePet?.pet_id && petUnit && window.player?.char_id) {
            pet = {
                charId: window.player.char_id,
                petId: activePet.pet_id,
                currentHp: Math.max(0, petUnit.curHp),
                currentMp: Math.max(0, petUnit.curMp ?? petUnit.mp ?? 0),
                fled: true,
                win: false,
                kills: [],
                battleKills: [],
            };
        }
        return { hero, pet };
    }

    async settleBattleSnapshot() {
        if (this.pvpBattle || this._battleSnapshotSaved) return false;
        const snapshot = this.buildSettleSnapshotData();
        if (!snapshot) return false;
        this._battleSnapshotSaved = true;

        try {
            await fetch('https://molai.mycloudnas.com:3001/update-battle-result', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(snapshot.hero),
            });
            if (window.player) {
                window.player.hp = snapshot.hero.currentHp;
                window.player.mp = snapshot.hero.currentMp;
            }
        } catch (e) {
            console.error('[settleBattleSnapshot] hero', e);
        }

        if (snapshot.pet) {
            try {
                const resp = await fetch('https://molai.mycloudnas.com:3001/update-pet-battle-result', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(snapshot.pet),
                });
                const data = await resp.json();
                if (data.success && window.player?.active_pet) {
                    if (snapshot.pet.currentHp <= 0 || data.autoRest) {
                        if (typeof window.updateMyPlayerPet === 'function') {
                            window.updateMyPlayerPet(null);
                        } else {
                            window.player.active_pet = null;
                        }
                    } else {
                        window.player.active_pet.hp = data.hp ?? snapshot.pet.currentHp;
                        if (data.mp != null) window.player.active_pet.mp = data.mp;
                    }
                }
            } catch (e) {
                console.error('[settleBattleSnapshot] pet', e);
            }
        }
        return true;
    }

    async syncBattleHpOnly(playerUnit) {
        if (playerUnit && !this.partyBattle) {
            const heroUnit = this.units.find(u => u.id === 'player-main' && u.isHero) || playerUnit;
            if (heroUnit && heroUnit.curHp == null && playerUnit.curHp != null) {
                heroUnit.curHp = playerUnit.curHp;
            }
        }
        await this.settleBattleSnapshot();
    }

    nextUnitDecision() {
        const aliveHeroes = this.getDecisionHeroes();
        if (this.currentDecisionIndex >= aliveHeroes.length) {
            if (this.gameState.timerId) {
                clearInterval(this.gameState.timerId);
                this.gameState.timerId = null;
            }
            if (this.timerDisplayEl) this.timerDisplayEl.style.display = 'none';
            if (this.partyBattle) {
                if (!this.waitingForTimeline) this.submitPartyCommands();
                this.menuZone.style.display = 'none';
                this.gridWrapper.style.display = 'none';
            } else {
                this.startExecutionPhase();
            }
            return;
        }
        const unit = aliveHeroes[this.currentDecisionIndex];
        if (this.partyBattle && !this.pvpBattle && !this.isOwnedUnit(unit)) {
            this.currentDecisionIndex++;
            this.nextUnitDecision();
            return;
        }
        if (this.partyBattle && this.isOwnedUnit(unit)) {
            this.gameState.phase = 'decision';
            this.gridWrapper.style.display = 'grid';
            this.menuZone.style.pointerEvents = 'auto';
            this.restoreMainMenuGrid();
        }
    }

    autoSelectCommands() {
        if (this.tierInfo?.gatherBattle) {
            this.autoSelectGatherCommands();
            return;
        }
        const aliveHeroes = this.getDecisionHeroes();
        for (let i = this.currentDecisionIndex; i < aliveHeroes.length; i++) {
            if (this.partyBattle && !this.pvpBattle && !this.isOwnedUnit(aliveHeroes[i])) continue;
            this.commandQueue.push({ attackerId: aliveHeroes[i].id, type: 'defense' });
        }
    }

    autoSelectGatherCommands() {
        const boss = this.units.find(u => u.side === 'red' && u.alive);
        const aliveHeroes = this.getDecisionHeroes();
        for (let i = this.currentDecisionIndex; i < aliveHeroes.length; i++) {
            if (this.partyBattle && !this.pvpBattle && !this.isOwnedUnit(aliveHeroes[i])) continue;
            if (boss) {
                this.commandQueue.push({ attackerId: aliveHeroes[i].id, type: 'attack', targetId: boss.id });
            } else {
                this.commandQueue.push({ attackerId: aliveHeroes[i].id, type: 'defense' });
            }
        }
    }

    restoreMainMenuGrid() {
        if (!this.gridWrapper) return;
        if (this.isGatherFleeOnly()) {
            this.buildGatherFleeGrid();
            return;
        }
        this.gridWrapper.className = '';
        this.gridWrapper.innerHTML = '';
        const battleLabels = (window.PIKA_LANG === 'en')
            ? [
                { label: "Attack", icon: "⚔️" }, { label: "Defend", icon: "🛡️" }, { label: "Skills", icon: "✨" },
                { label: "Items", icon: "🎒" }, { label: "Position", icon: "📍" }, { label: "Flee", icon: "💨" }
            ]
            : [
                { label: "攻擊", icon: "⚔️" }, { label: "防禦", icon: "🛡️" }, { label: "技能", icon: "✨" },
                { label: "物品", icon: "🎒" }, { label: "位置", icon: "📍" }, { label: "逃跑", icon: "💨" }
            ];
        const menuOptions = battleLabels;
        menuOptions.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.className = 'battle-cmd-btn';
            btn.innerHTML = `<span class="btn-icon">${opt.icon}</span><span class="btn-text">${opt.label}</span>`;
            btn.onclick = () => { playBattleSfx('ui_click'); this.handleMenuSelect(idx); };
            this.gridWrapper.appendChild(btn);
        });
    }

    createSkillEmptySlot() {
        const el = document.createElement('div');
        el.className = 'battle-skill-slot-empty';
        el.setAttribute('aria-hidden', 'true');
        return el;
    }

    createSkillButton(sk, curUnit) {
        const mp = sk.computedStats?.mpCost ?? sk.meta?.baseMp ?? 0;
        const curMp = getUnitMp(curUnit);
        const meta = getSkillMeta(sk.skillKey) || sk.meta || {};
        const unarmedBlocked = isSkillBlockedByWeapon(meta, curUnit);
        const btn = document.createElement('button');
        btn.className = 'battle-cmd-btn';
        btn.innerHTML = `<span class="btn-text">${sk.name} Lv${sk.level}<br>${mp} MP</span>`;
        if (unarmedBlocked) {
            btn.classList.add('battle-skill-blocked');
            btn.title = '裝備武器時不能使用氣功彈';
            btn.innerHTML = [
                '<span class="battle-skill-block-x" aria-hidden="true">✕</span>',
                `<span class="btn-text">${sk.name} Lv${sk.level}<br>${mp} MP</span>`,
                '<span class="battle-skill-block-reason">裝備武器不能用</span>',
            ].join('');
            btn.onclick = () => { playBattleSfx('ui_click'); battleAlert('裝備武器時不能使用氣功彈，請先卸除武器', 'error'); };
        } else if (curMp < mp) {
            btn.style.opacity = '0.45';
            btn.onclick = () => { playBattleSfx('ui_click'); battleAlert(`MP 不足（需要 ${mp}）`, 'error'); };
        } else {
            btn.onclick = () => { playBattleSfx('ui_click'); this.selectSkill(sk, curUnit); };
        }
        return btn;
    }

    createSkillNavCell(page, totalPages, curUnit) {
        const wrap = document.createElement('div');
        wrap.className = 'battle-skill-nav-cell';

        if (totalPages <= 1) {
            wrap.className = 'battle-skill-slot-empty';
            wrap.setAttribute('aria-hidden', 'true');
            return wrap;
        }

        const mkNavBtn = (label, targetPage) => {
            const btn = document.createElement('button');
            btn.className = 'battle-cmd-btn battle-skill-nav-btn';
            btn.innerHTML = `<span class="btn-text">${label}</span>`;
            btn.onclick = () => { playBattleSfx('ui_click'); this.showSkillMenu(curUnit, targetPage); };
            return btn;
        };

        if (page > 0) wrap.appendChild(mkNavBtn('<', page - 1));
        if (page < totalPages - 1) wrap.appendChild(mkNavBtn('>', page + 1));
        return wrap;
    }

    showSkillMenu(curUnit, page = 0) {
        const SKILLS_PER_PAGE = 7;
        const skills = this.getBattleSkills();
        if (!skills.length) {
            battleAlert('尚未學習戰鬥技能，請到武器店或魔術店學習（200G）', 'error');
            return;
        }
        const totalPages = Math.ceil(skills.length / SKILLS_PER_PAGE);
        const safePage = Math.max(0, Math.min(page, totalPages - 1));
        this._skillMenuPage = safePage;

        this.gameState.phase = 'select_skill';
        this.gridWrapper.className = 'battle-skill-grid';
        this.gridWrapper.style.display = 'grid';
        this.gridWrapper.innerHTML = '';

        const pageSkills = skills.slice(
            safePage * SKILLS_PER_PAGE,
            safePage * SKILLS_PER_PAGE + SKILLS_PER_PAGE
        );

        for (let i = 0; i < SKILLS_PER_PAGE; i++) {
            if (pageSkills[i]) {
                this.gridWrapper.appendChild(this.createSkillButton(pageSkills[i], curUnit));
            } else {
                this.gridWrapper.appendChild(this.createSkillEmptySlot());
            }
        }
        this.gridWrapper.appendChild(this.createSkillEmptySlot());
        this.gridWrapper.appendChild(this.createSkillNavCell(safePage, totalPages, curUnit));
        this.cancelButton.style.setProperty('display', 'flex', 'important');
    }

    selectSkill(skill, curUnit) {
        const meta = getSkillMeta(skill.skillKey) || skill.meta || {};
        if (isSkillBlockedByWeapon(meta, curUnit)) {
            battleAlert('裝備武器時不能使用氣功彈，請先卸除武器', 'error');
            return;
        }
        const isHealSkill = meta.isHeal || isHealAnyTargetSkill(meta);
        const playTransition = isHealSkill
            ? this.playAllyTargetTransition.bind(this, curUnit)
            : this.playEnemyTargetTransition.bind(this, curUnit);

        if (meta.targetsSelf) {
            const pushSelfSkill = () => {
                const mpCost = skill.computedStats?.mpCost
                    ?? computeSkillMpCost(meta.baseMp, skill.level || 1, meta);
                this.commandQueue.push({
                    attackerId: curUnit.id,
                    type: 'skill',
                    skillKey: skill.skillKey,
                    targetId: curUnit.id,
                    effectId: skill.effectId || meta.effectId,
                    isMagic: false,
                    mpCost,
                });
                this.currentDecisionIndex++;
                this.restoreDecisionUIAfterSkillPick();
                this.nextUnitDecision();
            };
            if (meta.skillKind === 'v2_counter_stance' || meta.skillKind === 'v2_position_guard') {
                pushSelfSkill();
                return;
            }
            this.menuZone.style.pointerEvents = 'none';
            this.gridWrapper.style.display = 'none';
            this.cancelButton.style.setProperty('display', 'flex', 'important');
            this.renderer.setControlsLocked(true);
            playTransition(pushSelfSkill, { quickConfirm: true });
            return;
        }
        if (meta.skillKind === 'v2_group_magic' || meta.skillKind === 'v2_group_heal') {
            this.pendingSkill = skill;
            this.gameState.phase = 'select_skill_slot';
            this.renderer.groupSlotPreviewMode = meta.skillKind === 'v2_group_heal' ? 'ally' : 'enemy';
            this.gridWrapper.style.display = 'none';
            this.menuZone.style.pointerEvents = 'none';
            this.cancelButton.style.setProperty('display', 'flex', 'important');
            this.renderer.setControlsLocked(true);
            this._showGroupMagicAimHint(meta.skillKind === 'v2_group_heal');
            if (playTransition) {
                playTransition(() => {
                    if (meta.skillKind === 'v2_group_heal') {
                        console.log('💚 [GameController] 三連治療：點選我方位置（空位亦可）');
                    } else {
                        console.log('🔮 [GameController] 群體魔法：點選敵方位置（空位亦可）');
                    }
                }, { quickConfirm: true });
            }
            return;
        }
        this.pendingSkill = skill;
        this.gameState.phase = 'select_skill_target';
        const mySide = curUnit?.side || 'blue';
        const healAny = isHealAnyTargetSkill(meta);
        this.gameState.skillTargetSide = healAny
            ? null
            : (meta.isHeal ? mySide : null);
        this.gridWrapper.style.display = 'none';
        this.menuZone.style.pointerEvents = 'none';
        this.cancelButton.style.setProperty('display', 'flex', 'important');
        this.renderer.setControlsLocked(true);
        if (playTransition) {
            playTransition(() => {
                if (meta.isHeal) {
                    console.log(`💚 選擇治療目標：${skill.name}`);
                } else {
                    console.log('⚔️ [GameController] 技能選敵分鏡播放完畢，開放點選目標！');
                }
            });
        }
    }

    handleSkillTargetClick() {
        const clickedTarget = this.renderer.get3DIntersectedUnit(
            this.gameState.mousePos,
            this.units,
            this.gameState.skillTargetSide,
        );
        if (!clickedTarget || !this.pendingSkill) return;
        const curUnit = this.getCurrentDecisionUnit();
        if (!curUnit) return;
        const meta = getSkillMeta(this.pendingSkill.skillKey) || {};
        if (isSkillBlockedByWeapon(meta, curUnit)) {
            battleAlert('裝備武器時不能使用氣功彈，請先卸除武器', 'error');
            return;
        }
        const healAny = isHealAnyTargetSkill(meta);
        if (healAny) {
            if (!clickedTarget.alive) {
                battleAlert('請選擇存活目標');
                return;
            }
        } else if (meta.isHeal) {
            if (clickedTarget.side !== curUnit.side || !clickedTarget.alive) {
                battleAlert('請選擇友方目標');
                return;
            }
        } else if (!clickedTarget.alive) {
            battleAlert('請選擇存活目標');
            return;
        }
        if (!skillBypassesFrontBlock(meta) && this.isTargetBlocked(clickedTarget, curUnit)) {
            battleAlert(`🛡️ 前排保護：[${clickedTarget.name}] 正受到前方隊友掩護！`);
            return;
        }
        const mpCost = this.pendingSkill.computedStats?.mpCost
            ?? computeSkillMpCost(meta.baseMp, this.pendingSkill.level || 1, meta);
        this.commandQueue.push({
            attackerId: curUnit.id,
            type: 'skill',
            skillKey: this.pendingSkill.skillKey,
            targetId: clickedTarget.id,
            effectId: this.pendingSkill.effectId || meta.effectId,
            isMagic: !!meta.isMagic,
            mpCost,
        });
        this.pendingSkill = null;
        this.currentDecisionIndex++;
        this.handleCancelAction();
        this.nextUnitDecision();
    }

    getBattleUsableItems() {
        const inv = window.playerInventory || [];
        const out = [];
        for (let slot = 0; slot < inv.length; slot++) {
            const row = inv[slot];
            if (!row || !(Number(row.count) > 0)) continue;
            const itemId = Number(row.id);
            if (!Number.isFinite(itemId)) continue;
            const info = typeof window.getItemInfo === 'function' ? window.getItemInfo(String(itemId)) : null;
            if (!info) continue;
            const effect = info.effect || {};
            const isHealItem = info.type === 'consumable' && Number(effect.hp || 0) > 0;
            const isManaItem = info.type === 'consumable' && Number(effect.mp || 0) > 0;
            const isCaptureBall = info.type === 'capture_ball';
            if (!isHealItem && !isManaItem && !isCaptureBall) continue;
            out.push({
                slot,
                itemId,
                count: Number(row.count) || 0,
                info,
                itemKind: isCaptureBall ? 'capture' : (isHealItem ? 'hp' : 'mp'),
                targetSide: isCaptureBall ? 'red' : 'blue',
                captureBallLevel: Number(info.captureBallLevel || 1) || 1,
            });
        }
        return out;
    }

    createItemButton(item, curUnit) {
        const btn = document.createElement('button');
        btn.className = `battle-cmd-btn battle-item-btn item-kind-${item.itemKind}`;
        const name = item.info?.name || `道具${item.itemId}`;
        btn.title = `${name} ×${item.count}`;
        const iconID = item.info?.iconID ?? item.itemId;
        const hasScript = !!(window.ScriptIcon?.getScriptIconId?.(item.itemId));
        const scriptSprite = hasScript ? window.ScriptIcon.getScriptIconSpriteInfo(item.itemId) : null;
        if (scriptSprite?.sheet || window.getItemSpriteInfo) {
            const sprite = scriptSprite || window.getItemSpriteInfo(iconID);
            if (sprite?.sheet) {
                const cvs = document.createElement('canvas');
                cvs.className = 'battle-item-icon-canvas';
                cvs.width = 41;
                cvs.height = 40;
                const ctx = cvs.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                const draw = () => {
                    ctx.clearRect(0, 0, 41, 40);
                    if (hasScript && window.ScriptIcon?.drawScriptIconInBox) {
                        window.ScriptIcon.drawScriptIconInBox(ctx, item.itemId, 0, 0, 41, 40);
                    } else {
                        ctx.drawImage(sprite.sheet, sprite.sx, sprite.sy, sprite.sw, sprite.sh, 0, 0, 41, 40);
                    }
                };
                if (sprite.sheet.complete || sprite.sheet instanceof HTMLCanvasElement) draw();
                else sprite.sheet.onload = draw;
                btn.appendChild(cvs);
            }
        }
        const nameEl = document.createElement('span');
        nameEl.className = 'battle-item-name';
        nameEl.textContent = name.length > 6 ? `${name.slice(0, 6)}…` : name;
        btn.appendChild(nameEl);
        if (item.itemKind === 'capture' && item.captureBallLevel) {
            const lv = document.createElement('span');
            lv.className = 'battle-item-lv';
            lv.textContent = `L${item.captureBallLevel}`;
            btn.appendChild(lv);
        }
        if (item.count > 1) {
            const qty = document.createElement('span');
            qty.className = 'battle-item-qty';
            qty.textContent = String(item.count);
            btn.appendChild(qty);
        }
        btn.onclick = () => { playBattleSfx('ui_click'); this.selectBattleItem(item, curUnit); };
        return btn;
    }

    createItemNavCell(page, totalPages, curUnit) {
        const wrap = document.createElement('div');
        wrap.className = 'battle-skill-nav-cell';
        if (totalPages <= 1) {
            wrap.className = 'battle-skill-slot-empty';
            wrap.setAttribute('aria-hidden', 'true');
            return wrap;
        }
        const mkNavBtn = (label, targetPage) => {
            const btn = document.createElement('button');
            btn.className = 'battle-cmd-btn battle-skill-nav-btn';
            btn.innerHTML = `<span class="btn-text">${label}</span>`;
            btn.onclick = () => { playBattleSfx('ui_click'); this.showItemMenu(curUnit, targetPage); };
            return btn;
        };
        if (page > 0) wrap.appendChild(mkNavBtn('<', page - 1));
        if (page < totalPages - 1) wrap.appendChild(mkNavBtn('>', page + 1));
        return wrap;
    }

    showItemMenu(curUnit, page = 0) {
        const ITEMS_PER_PAGE = 7;
        const items = this.getBattleUsableItems();
        if (!items.length) {
            battleAlert('背包中沒有可在戰鬥使用的道具');
            return;
        }
        const totalPages = Math.ceil(items.length / ITEMS_PER_PAGE);
        const safePage = Math.max(0, Math.min(page, totalPages - 1));
        this._itemMenuPage = safePage;

        this.gameState.phase = 'select_item';
        this.gridWrapper.className = 'battle-item-grid';
        this.gridWrapper.style.display = 'grid';
        this.gridWrapper.innerHTML = '';

        const pageItems = items.slice(
            safePage * ITEMS_PER_PAGE,
            safePage * ITEMS_PER_PAGE + ITEMS_PER_PAGE,
        );
        for (let i = 0; i < ITEMS_PER_PAGE; i++) {
            if (pageItems[i]) {
                this.gridWrapper.appendChild(this.createItemButton(pageItems[i], curUnit));
            } else {
                this.gridWrapper.appendChild(this.createSkillEmptySlot());
            }
        }
        this.gridWrapper.appendChild(this.createSkillEmptySlot());
        this.gridWrapper.appendChild(this.createItemNavCell(safePage, totalPages, curUnit));
        this.cancelButton.style.setProperty('display', 'flex', 'important');
    }

    selectBattleItem(selected, curUnit) {
        this.pendingItem = selected;
        this.gameState.phase = 'select_item_target';
        this.gameState.attackTargetSide = selected.targetSide;
        this.gridWrapper.style.display = 'none';
        this.menuZone.style.pointerEvents = 'none';
        this.cancelButton.style.setProperty('display', 'flex', 'important');
        this.renderer.setControlsLocked(true);
        const playTransition = selected.targetSide === 'red'
            ? this.playEnemyTargetTransition.bind(this)
            : this.playAllyTargetTransition.bind(this);
        playTransition(curUnit, () => {});
    }

    handleItemTargetClick() {
        if (!this.pendingItem) return;
        const curUnit = this.getCurrentDecisionUnit();
        if (!curUnit) return;
        const clickedTarget = this.renderer.get3DIntersectedUnit(
            this.gameState.mousePos,
            this.units,
            this.pendingItem.targetSide,
        );
        if (!clickedTarget || !clickedTarget.alive) {
            battleAlert('請選擇存活目標');
            return;
        }
        if (this.pendingItem.targetSide === 'blue' && clickedTarget.side !== curUnit.side) {
            battleAlert('此道具只能對我方使用', 'error');
            return;
        }
        if (this.pendingItem.targetSide === 'red' && clickedTarget.side === curUnit.side) {
            battleAlert('封印球只能對敵方使用', 'error');
            return;
        }
        if (this.pendingItem.itemKind === 'capture') {
            if (getSealTargetTier(clickedTarget.monsterKey) == null) {
                battleAlert('此魔物暫未能封印', 'error');
                return;
            }
        }
        if (this.pendingItem.targetSide === 'red' && this.isTargetBlocked(clickedTarget, curUnit)) {
            battleAlert(`🛡️ 前排保護：[${clickedTarget.name}] 正受到前方隊友掩護！`);
            return;
        }
        const itemCmd = {
            attackerId: curUnit.id,
            type: 'item',
            itemId: this.pendingItem.itemId,
            targetId: clickedTarget.id,
            itemKind: this.pendingItem.itemKind,
            captureBallLevel: this.pendingItem.captureBallLevel,
            itemName: this.pendingItem.info?.name,
        };
        if (
            itemCmd.itemKind === 'capture'
            && (this.tierInfo?.tutorialCaptureGuaranteed || this.tierInfo?.tutorialBattle)
        ) {
            itemCmd.captureSuccess = true;
            itemCmd.captureRate = 100;
            itemCmd.captureRoll = 0;
        }
        this.commandQueue.push(itemCmd);
        this.pendingItem = null;
        this.currentDecisionIndex++;
        this.handleCancelAction();
        this.nextUnitDecision();
    }

    handleGroupMagicSlotClick() {
        if (!this.pendingSkill) return;
        const curUnit = this.getCurrentDecisionUnit();
        if (!curUnit) return;
        const meta = getSkillMeta(this.pendingSkill.skillKey) || {};
        const isGroupHeal = meta.skillKind === 'v2_group_heal';
        if (meta.skillKind !== 'v2_group_magic' && !isGroupHeal) return;

        let targetSlot = null;
        const slotHit = this.renderer.get3DIntersectedSlot(this.gameState.mousePos);
        if (isGroupHeal) {
            if (slotHit?.side === 'blue' && slotHit.slotNumber <= 20) {
                targetSlot = slotHit.slotNumber;
            } else {
                const clickedUnit = this.renderer.get3DIntersectedUnit(
                    this.gameState.mousePos,
                    this.units,
                    'blue',
                );
                if (clickedUnit?.alive && clickedUnit.slotNumber <= 20) {
                    targetSlot = clickedUnit.slotNumber;
                }
            }
        } else if (slotHit?.side === 'red' && slotHit.slotNumber >= SLOT_RED_START) {
            targetSlot = slotHit.slotNumber;
        } else {
            const clickedUnit = this.renderer.get3DIntersectedUnit(
                this.gameState.mousePos,
                this.units,
                'red',
            );
            if (clickedUnit?.alive && clickedUnit.slotNumber >= SLOT_RED_START) {
                targetSlot = clickedUnit.slotNumber;
            }
        }

        const cam = this.renderer.camera?.position;
        const look = this.renderer.controls?.target;
        const splashAxis = resolveGroupMagicAxis(cam, look);
        const ground = this.renderer.raycastBattleGround?.(this.gameState.mousePos);

        const resolved = isGroupHeal
            ? resolveGroupHealTargetAnchor({
                explicitSlot: targetSlot,
                point3D: ground,
                axis: splashAxis,
                units: this.units,
                slotToPos3D: (s) => this.renderer.getSlot3D(s),
            })
            : resolveGroupMagicTargetAnchor({
                explicitSlot: targetSlot,
                point3D: ground,
                axis: splashAxis,
                units: this.units,
                slotToPos3D: (s) => this.renderer.getSlot3D(s),
            });
        targetSlot = resolved.anchorSlot;

        if (!targetSlot) return;

        this._hideGroupMagicAimHint();

        const mpCost = this.pendingSkill.computedStats?.mpCost
            ?? computeSkillMpCost(meta.baseMp, this.pendingSkill.level || 1, meta);
        this.commandQueue.push({
            attackerId: curUnit.id,
            type: 'skill',
            skillKey: this.pendingSkill.skillKey,
            targetSlot,
            splashAxis,
            effectId: this.pendingSkill.effectId || meta.effectId,
            isMagic: true,
            mpCost,
        });
        this.pendingSkill = null;
        this.renderer.groupSlotPreviewMode = 'enemy';
        this.currentDecisionIndex++;
        this.handleCancelAction();
        this.nextUnitDecision();
    }

    handleMenuSelect(cmdIndex) {
        if (this.gameState.phase !== 'decision') return;
        const curUnit = this.getCurrentDecisionUnit();
        if (!curUnit) return;

        const menuKeys = ['attack', 'defense', 'skill', 'item', 'position', 'flee'];
        const allowed = this.tierInfo?.allowedMenus;
        if (allowed && !allowed.includes(menuKeys[cmdIndex])) {
            if (this.tierInfo?.tutorialBattle) {
                battleAlert('教學中,不能點擊');
            }
            return;
        }
        if (this.tierInfo?.disableFlee && cmdIndex === 5) {
            if (this.tierInfo?.tutorialBattle) {
                battleAlert('教學中,不能點擊');
            }
            return;
        }

        if (this.tierInfo?.tutorialBattle && window.TutorialSystem?.onEvent) {
            if (cmdIndex === 0) window.TutorialSystem.onEvent('battle_attack');
            if (cmdIndex === 3) window.TutorialSystem.onEvent('battle_item');
        }

        switch (cmdIndex) {
            case 0:
                this.gameState.phase = 'select_target';
                this.gameState.attackTargetSide = null;
                this.gridWrapper.style.display = 'none';
                this.menuZone.style.pointerEvents = 'none';
                this.cancelButton.style.setProperty('display', 'flex', 'important');
                this.renderer.setControlsLocked(true);

                this.playEnemyTargetTransition(curUnit, () => {
                    console.log('⚔️ [GameController] 選目標分鏡播放完畢，開放點選目標！');
                });
                break;
            case 1:
                curUnit.isDefending = true;
                this.commandQueue.push({ attackerId: curUnit.id, type: 'defense' });
                this.currentDecisionIndex++;
                this.nextUnitDecision();
                break;
            case 2:
                this.showSkillMenu(curUnit);
                break;
            case 3:
                this.showItemMenu(curUnit);
                break;
            case 4: {
                this.gameState.phase = 'select_position';
                this.gameState.availableSlots = Array.from({ length: 20 }, (_, i) => i + 1)
                    .filter(n => n !== curUnit.slotNumber);
                this.gridWrapper.style.display = 'none';
                this.menuZone.style.pointerEvents = 'none';
                this.cancelButton.style.setProperty('display', 'flex', 'important');
                this.renderer.setControlsLocked(true);
                this.playAllyTargetTransition(curUnit, () => {
                    console.log('📍 [GameController] 選我方位置分鏡播放完畢，開放點選目標位置！');
                });
                break;
            }
            case 5:
                this.attemptFlee(curUnit);
                break;
        }
    }

    isPartyLeader() {
        return !!(this.partyBattle && this.partyLeaderId && window.myId === this.partyLeaderId);
    }

    attemptFlee(curUnit) {
        if (!curUnit || this._fleeing || this._exitedBattle) return;

        if (this.partyBattle) {
            this.gameState.phase = 'flee_pending';
            this.stopTurnCountdown();
            this.menuZone.style.display = 'none';
            this.gridWrapper.style.display = 'none';
            if (this.timerDisplayEl) this.timerDisplayEl.style.display = 'none';
            this.renderer.setControlsLocked(true);

            const submitFleeCommand = () => {
                this.commandQueue.push({ attackerId: curUnit.id, type: 'flee' });
                this.currentDecisionIndex++;
                this.nextUnitDecision();
            };

            if (this.renderer && typeof this.renderer.playFleeMenuTransition === 'function') {
                this.renderer.playFleeMenuTransition(this.units, submitFleeCommand);
            } else {
                submitFleeCommand();
            }
            return;
        }

        this.gameState.phase = 'fleeing';
        this.menuZone.style.display = 'none';
        this.gridWrapper.style.display = 'none';
        if (this.timerDisplayEl) this.timerDisplayEl.style.display = 'none';
        if (this.gameState.timerId) { clearInterval(this.gameState.timerId); this.gameState.timerId = null; }
        this.renderer.setControlsLocked(true);

        const afterFleeShot = () => {
            if (Math.random() < 0.80) {
                this.executeSoloFleeSuccess(curUnit);
            } else {
                this.handleSoloFleeFail(curUnit);
            }
        };

        if (this.renderer && typeof this.renderer.playFleeMenuTransition === 'function') {
            this.renderer.playFleeMenuTransition(this.units, afterFleeShot);
        } else {
            afterFleeShot();
        }
    }

    handleSoloFleeFail(curUnit) {
        console.log('逃跑失敗');
        this.performFleeFromTimeline(curUnit, { fleeSuccess: false }).then(() => {
            this.gameState.phase = 'decision';
            this.renderer.setControlsLocked(false);
            this.commandQueue.push({ attackerId: curUnit.id, type: 'skip' });
            this.currentDecisionIndex++;
            this.menuZone.style.display = 'block';
            this.gridWrapper.style.display = 'grid';
            this.menuZone.style.pointerEvents = 'auto';
            this.nextUnitDecision();
        });
    }

    executeSoloFleeSuccess(curUnit) {
        if (!curUnit || this._fleeing) return;
        this._fleeing = true;
        curUnit.isFleeing = true;
        this.performFleeFromTimeline(curUnit, { fleeSuccess: true }).then(() => {
            curUnit.alive = false;
            this.endBattle(false, true);
        });
    }

    performFleeFromTimeline(attacker, cmd) {
        return new Promise(resolve => {
            if (!attacker) return resolve();
            if (!attacker.pos3D) this.initUnitPos3D(attacker, false);
            const home = this.getUnitHome3D(attacker);
            playBattleSfx('flee_start');

            if (cmd.fleeSuccess) {
                playBattleSfx('flee_success');
                attacker.isFleeing = true;
                const fleeTarget = {
                    x: (attacker.pos3D?.x ?? home.x) - 8,
                    y: attacker.pos3D?.y ?? home.y,
                    z: attacker.pos3D?.z ?? home.z,
                };
                this.moveSmooth3D(attacker, fleeTarget, () => {
                    attacker.alive = false;
                    resolve();
                });
                return;
            }

            playBattleSfx('flee_fail');
            const stepFwd = {
                x: (attacker.pos3D?.x ?? home.x) - 1.5,
                y: attacker.pos3D?.y ?? home.y,
                z: attacker.pos3D?.z ?? home.z,
            };
            this.moveSmooth3D(attacker, stepFwd, () => {
                this.moveSmooth3D(attacker, home, () => resolve(), 12);
            }, 10);
        });
    }

    preapplyDefenseFlags(commands) {
        if (!Array.isArray(commands)) return;
        commands.forEach(cmd => {
            if (cmd?.type !== 'defense') return;
            const unit = this.findUnit(cmd.attackerId);
            if (unit?.alive) unit.isDefending = true;
        });
    }

    async performDefenseSmooth(unit) {
        if (!unit || !unit.alive) return;
        unit.isDefending = true;
        playBattleSfx('defend');
        const pos3D = unit.pos3D || this.renderer?.getSlot3D?.(unit.slotNumber);
        const defenseLabel = window.PIKA_LANG === 'en' ? 'Defend' : '防禦';
        if (pos3D && typeof this.renderer?.showUnitSpeechBubble === 'function') {
            await this.renderer.showUnitSpeechBubble(pos3D, `🛡️ ${defenseLabel}`, DEFENSE_ACTION_MS);
        } else {
            await delay(DEFENSE_ACTION_MS);
        }
    }

    async exitAfterMemberFlee() {
        if (this._exitedBattle) return;
        this._exitedBattle = true;
        this.remoteTimeline = [];
        this.pendingBattleEnd = false;
        this.pendingFled = false;
        if (this.gameState.timerId) {
            clearInterval(this.gameState.timerId);
            this.gameState.timerId = null;
        }
        if (typeof window.leaveParty === 'function') {
            window.leaveParty({ fromBattleFlee: true });
        }
        await this.endBattle(false, true);
    }

    forceFleeFromBattle() {
        if (this._fleeing || this._exitedBattle || this.isFinalizingBattle) return;
        this._fleeing = true;
        if (this.gameState.timerId) { clearInterval(this.gameState.timerId); this.gameState.timerId = null; }
        console.log('[戰鬥] 強制逃跑（斷線／離隊）');
        this.endBattle(false, true);
    }

    _showGroupMagicAimHint(isGroupHeal = false) {
        const container = document.getElementById('gameCanvas-container');
        if (!container) return;
        let el = document.getElementById('group-magic-aim-hint');
        if (!el) {
            el = document.createElement('div');
            el.id = 'group-magic-aim-hint';
            el.style.cssText = [
                'position:absolute',
                'top:10%',
                'left:50%',
                'transform:translateX(-50%)',
                'z-index:120',
                'pointer-events:none',
                'padding:10px 18px',
                'border-radius:10px',
                'background:rgba(0,0,0,0.72)',
                'color:#ffeb3b',
                'font-size:15px',
                'font-weight:bold',
                'text-align:center',
                'line-height:1.45',
                'white-space:nowrap',
                'box-shadow:0 0 16px rgba(255,200,0,0.35)',
            ].join(';');
            container.appendChild(el);
        }
        const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        const targetLabel = isGroupHeal ? '我方' : '敵方';
        el.style.color = isGroupHeal ? '#a5f5a5' : '#ffeb3b';
        el.style.boxShadow = isGroupHeal
            ? '0 0 16px rgba(100,255,120,0.35)'
            : '0 0 16px rgba(255,200,0,0.35)';
        el.innerHTML = touch
            ? `拖動手指預覽落點（${targetLabel}）<br><span style="font-size:13px;color:#fff;">${isGroupHeal ? '綠圈' : '黃圈'}=主格 · ${isGroupHeal ? '淺綠' : '橙圈'}=旁格 · 放開確認</span>`
            : `移動滑鼠預覽落點（${targetLabel}）<br><span style="font-size:13px;color:#fff;">${isGroupHeal ? '綠圈' : '黃圈'}=主格 · ${isGroupHeal ? '淺綠' : '橙圈'}=旁格 · 點擊確認</span>`;
        el.style.display = 'block';
    }

    _hideGroupMagicAimHint() {
        const el = document.getElementById('group-magic-aim-hint');
        if (el) el.style.display = 'none';
        if (this.renderer) {
            this.renderer._touchAimingGroupMagic = false;
            this.renderer.groupSlotPreviewMode = 'enemy';
        }
    }

    handleCancelAction(options = {}) {
        this._hideGroupMagicAimHint();
        this.gameState.phase = 'decision';
        this.gameState.availableSlots = [];
        this.gameState.skillTargetSide = null;
        this.gameState.attackTargetSide = null;
        this.pendingSkill = null;
        this.pendingItem = null;
        this.cancelButton.style.setProperty('display', 'none', 'important');
        this.menuZone.style.pointerEvents = 'auto';
        this.gridWrapper.style.display = 'grid';
        this.restoreMainMenuGrid();
        this.renderer.setControlsLocked(false);

        if (options.skipCameraReset) return;

        if (this.renderer && typeof this.renderer.playCancelMenuTransition === 'function') {
            this.renderer.playCancelMenuTransition(() => {
                console.log("🎬 [GameController] 鏡頭已重置並回歸開場隨機環繞。");
            });
        }
    }

    restoreDecisionUIAfterSkillPick() {
        this.gameState.phase = 'decision';
        this.gameState.skillTargetSide = null;
        this.pendingSkill = null;
        this.pendingItem = null;
        this.cancelButton.style.setProperty('display', 'none', 'important');
        this.menuZone.style.pointerEvents = 'auto';
        this.gridWrapper.style.display = 'grid';
        this.restoreMainMenuGrid();
        this.renderer.setControlsLocked(false);
    }

    handlePositionClick() {
        const hit = this.renderer.get3DIntersectedSlot(this.gameState.mousePos);
        const curUnit = this.getCurrentDecisionUnit();
        if (!curUnit || !hit || hit.side !== curUnit.side) return;
        if (hit.slotNumber < 1 || hit.slotNumber > 20) return;
        if (!this.gameState.availableSlots.includes(hit.slotNumber)) return;

        this.commandQueue.push({ attackerId: curUnit.id, type: 'swap', destSlot: hit.slotNumber });
        this.currentDecisionIndex++;
        this.handleCancelAction();
        this.nextUnitDecision();
    }

    handleTargetClick() {
        const curUnit = this.getCurrentDecisionUnit();
        if (!curUnit) return;
        const clickedTarget = this.renderer.get3DIntersectedUnit(
            this.gameState.mousePos,
            this.units,
            null,
        );
        if (!clickedTarget) return;

        if (!clickedTarget.alive) {
            battleAlert('請選擇存活目標');
            return;
        }
        if (this.isTargetBlocked(clickedTarget, curUnit)) {
            battleAlert(`🛡️ 前排保護：[${clickedTarget.name}] 正受到前方隊友掩護！`);
            return;
        }

        this.commandQueue.push({ attackerId: curUnit.id, type: 'attack', targetId: clickedTarget.id });
        if (this.tierInfo?.tutorialBattle) {
            this.tutorialPlayerAttackCount = (this.tutorialPlayerAttackCount || 0) + 1;
            if (this.tutorialPlayerAttackCount >= 2 && window.TutorialSystem?.onEvent) {
                window.TutorialSystem.onEvent('battle_attack_rounds_done');
            }
        }
        this.currentDecisionIndex++;
        this.handleCancelAction();
        this.nextUnitDecision();
    }

    submitPartyCommands() {
        if (!this.partyBattle || !this.battleId || typeof window.sendBattleCommand !== 'function') return;
        if (this.waitingForTimeline) return;

        const ownerIds = this.getOwnerUnitIds();
        let toSend = Array.isArray(this.commandQueue)
            ? this.commandQueue.filter(cmd => ownerIds.includes(cmd.attackerId)).slice()
            : [];
        this.commandQueue = [];

        if (toSend.length === 0 && ownerIds.length > 0) {
            ownerIds.forEach(id => {
                const unit = this.findUnit(id);
                if (unit && unit.alive) {
                    toSend.push({ attackerId: id, type: 'defense' });
                } else if (unit && !unit.alive) {
                    // 死者送 skip，避免組隊卡在等指令（伺服器亦只等存活者）
                    toSend.push({ attackerId: id, type: 'skip' });
                }
            });
        }
        if (toSend.length === 0) return;

        this.waitingForTimeline = true;
        let sent = 0;
        toSend.forEach(cmd => {
            if (cmd && cmd.attackerId && cmd.type) {
                try {
                    window.sendBattleCommand(this.battleId, cmd);
                    sent++;
                } catch (e) {
                    console.error('sendBattleCommand failed', e);
                }
            }
        });
        if (sent === 0) this.waitingForTimeline = false;
    }

    receiveBattleTimeline(payload) {
        if (this._exitedBattle) return;
        const data = Array.isArray(payload) ? { timeline: payload } : payload;
        const timeline = data?.timeline;
        if (!Array.isArray(timeline)) return;

        if (data.round != null) {
            // Timeline carries executed round; server already advanced to next round for animation ack.
            this.serverRound = data.battleEnded ? data.round : data.round + 1;
        }
        this.pendingUnitState = Array.isArray(data.unitState) ? data.unitState : null;
        this.pendingBattleEnd = !!data.battleEnded;
        this.pendingFled = !!data.fled;
        this.stopTurnCountdown();

        if (this._skipPetLadderPlayback) {
            this.waitingForTimeline = false;
            this.remoteTimeline = [];
            if (this.pendingUnitState) {
                this.applyServerUnitState(this.pendingUnitState);
                this.pendingUnitState = null;
            }
            if (this.endPayload) this.tryFinalizeBattle();
            return;
        }

        this.remoteTimeline = [...timeline];
        this.waitingForTimeline = false;
        this.startRemoteExecutionPhase();
    }

    applyBattleEnd(payload) {
        if (!payload || this.endPayload) return;
        this.endPayload = payload;
        if (payload.fled) this.pendingFled = true;
        this.stopTurnCountdown();
        if (this.renderer?.cameraTimeline?.isPlaying) {
            this.renderer.cameraTimeline.isPlaying = false;
        }
        if (typeof this.renderer?.resetCameraManipulationFlag === 'function') {
            this.renderer.resetCameraManipulationFlag();
        }
        if (this._skipPetLadderPlayback) {
            this.abortPetLadderPlayback();
        }
        const mine = Array.isArray(payload.settlements)
            ? payload.settlements.find(s => s.socketId === window.myId)
            : null;
        if (mine) {
            const parts = [];
            if (mine.heroExp > 0) parts.push(`角色 +${mine.heroExp} EXP`);
            if (mine.healCharExp > 0) {
                const healNotes = [];
                if (mine.recoverUses > 0) healNotes.push(`單體 ${mine.recoverUses}`);
                if (mine.groupHealUses > 0) healNotes.push(`三連 ${mine.groupHealUses}`);
                parts.push(`治療魔法 +${mine.healCharExp} 人物 EXP${healNotes.length ? `（${healNotes.join(' · ')} 次）` : ''}`);
            }
            if (mine.petExp > 0) parts.push(`寵物 +${mine.petExp} EXP`);
            if (parts.length) console.log(`[組隊戰鬥結算] ${parts.join('，')}`);
        }
        this.tryFinalizeBattle();
    }

    tryFinalizeBattle() {
        if (this.isFinalizingBattle) return;
        if (this._skipPetLadderPlayback && this.endPayload) {
            this.waitingForTimeline = false;
            if (this.gameState.phase === 'execution' || this.gameState.phase === 'intro') {
                this.gameState.phase = 'post_execution';
            }
        } else {
            if (this.waitingForTimeline) return;
            if (this.gameState.phase === 'execution') return;
        }
        if (!this.partyBattle || !this.endPayload) return;

        this.isFinalizingBattle = true;
        if (this.endPayload.fled || this.pendingFled) {
            this.endBattle(false, true, true);
            return;
        }
        this.endBattle(!!this.endPayload.win, false, true);
    }

    buildBattleResultSummary(win) {
        const heroName = window.player?.name || this.tierInfo?.name || '角色';
        const activePet = this.tierInfo?.pet || window.player?.active_pet;
        const petName = activePet?.name || activePet?.pet_name || '寵物';

        if (this.petLadder && this.endPayload) {
            const mine = Array.isArray(this.endPayload.settlements)
                ? this.endPayload.settlements.find(s => s.socketId === window.myId)
                : null;
            const result = this.endPayload.petLadderResult || {};
            return {
                win: !!this.endPayload.win,
                heroName,
                petName: '寵物天梯',
                heroExp: 0,
                petExp: 0,
                heroKills: 0,
                petKills: 0,
                heroLeveledUp: false,
                petLeveledUp: false,
                lootItems: [],
                skillExpReport: [],
                pvpBattle: true,
                petLadder: true,
                capturedPets: [],
                goldAwarded: mine?.goldAwarded ?? result.goldAwarded ?? 0,
                defensePending: mine?.defensePending ?? result.defensePending ?? 0,
                ranksChanged: !!(mine?.ranksChanged ?? result.ranksChanged),
            };
        }

        if (this.pvpBattle && this.endPayload) {
            return {
                win: !!this.endPayload.win,
                heroName,
                petName,
                heroExp: 0,
                petExp: 0,
                heroKills: 0,
                petKills: 0,
                heroLeveledUp: false,
                petLeveledUp: false,
                lootItems: [],
                skillExpReport: [],
                pvpBattle: true,
                capturedPets: [],
            };
        }

        if (this.partyBattle && this.endPayload) {
            const mine = Array.isArray(this.endPayload.settlements)
                ? this.endPayload.settlements.find(s => s.socketId === window.myId)
                : null;
            const killExp = mine?.killExp ?? Math.max(0, (mine?.heroExp || 0) - (mine?.healCharExp || 0) - (mine?.partyBonusExp || 0));
            const petKillExp = mine?.petKillExp ?? Math.max(0, (mine?.petExp || 0) - (mine?.partyBonusExp || 0));
            return {
                win: !!this.endPayload.win,
                heroName,
                petName,
                heroExp: mine?.heroExp || 0,
                killExp,
                healCharExp: mine?.healCharExp || 0,
                recoverUses: mine?.recoverUses || 0,
                groupHealUses: mine?.groupHealUses || 0,
                partyBonusExp: mine?.partyBonusExp || 0,
                partySize: mine?.partySize || 1,
                partyBonusRate: mine?.partyBonusRate ?? getPartyBonusRate(mine?.partySize || 1),
                petExp: mine?.petExp || 0,
                petKillExp,
                heroKills: mine?.heroKills || 0,
                petKills: mine?.petKills || 0,
                heroLeveledUp: !!mine?.leveledUp,
                petLeveledUp: !!mine?.petLeveledUp,
                petSettlements: Array.isArray(mine?.petSettlements) ? mine.petSettlements : undefined,
                lootItems: this.formatBattleLootItems(mine?.lootItems || []),
                skillExpReport: mine?.skillExpReport || [],
                hasPet: !!(activePet?.pet_id || mine?.petId),
                capturedPets: Array.isArray(this.capturedPetsThisBattle) ? this.capturedPetsThisBattle : [],
            };
        }

        const ownerIds = ['player-main'];
        const playerUnit = this.units.find(u => ownerIds.includes(u.id) && u.isHero);
        const myPetUnit = this.units.find(u =>
            u.id.startsWith('player-pet') || u.id === 'pet-main' || u.id === `pet-${window.myId}`
        );
        const heroKills = win ? this.killLog.filter(k => k.killerId === playerUnit?.id).length : 0;
        const petKills = win ? this.killLog.filter(k => k.killerId === myPetUnit?.id).length : 0;
        const resolveVictimLevel = (k) => {
            if (k.victimLevel != null) return k.victimLevel;
            const victim = this.units.find(u => u.id === k.victimId);
            return victim?.level ?? 1;
        };
        const charLevel = window.player?.level ?? playerUnit?.level ?? 1;
        const petLevel = myPetUnit?.level ?? window.player?.active_pet?.level ?? charLevel;
        const killExp = win ? sumKillExpForKills(this.killLog, playerUnit?.id, resolveVictimLevel, charLevel) : 0;
        const healCharExp = computeHealCharExpFromUses(charLevel, this.skillUseCounts);
        const recoverUses = this.skillUseCounts?.ml_recover || 0;
        const groupHealUses = this.skillUseCounts?.ml_v2_group_heal || 0;
        const totalBattleKillExp = win ? sumTotalKillExpForKills(this.killLog, resolveVictimLevel, charLevel) : 0;
        const partyBonusExp = win ? calcPartyBonusExp(totalBattleKillExp, 1) : 0;
        const petKillExp = win ? sumKillExpForKills(this.killLog, myPetUnit?.id, resolveVictimLevel, petLevel) : 0;
        const petTotalBattleKillExp = win ? sumTotalKillExpForKills(this.killLog, resolveVictimLevel, petLevel) : 0;
        const petPartyBonusExp = win ? calcPartyBonusExp(petTotalBattleKillExp, 1) : 0;
        const petSettlements = Array.isArray(this._petSettlementResults) ? this._petSettlementResults.filter(Boolean) : [];
        const multiPet = petSettlements.length > 1;
        const singleSettled = !multiPet && petSettlements.length === 1 ? petSettlements[0] : null;
        const totalPetExp = multiPet
            ? petSettlements.reduce((sum, p) => sum + (p.petExp || 0), 0)
            : (singleSettled?.petExp ?? (petKillExp + petPartyBonusExp));
        const totalPetKills = multiPet
            ? petSettlements.reduce((sum, p) => sum + (p.petKills || 0), 0)
            : (singleSettled?.petKills ?? (win ? this.killLog.filter(k => k.killerId === myPetUnit?.id).length : 0));
        return {
            win: !!win,
            heroName,
            petName,
            heroExp: killExp + healCharExp + partyBonusExp,
            killExp,
            healCharExp,
            recoverUses,
            groupHealUses,
            partyBonusExp,
            partySize: 1,
            partyBonusRate: getPartyBonusRate(1),
            petExp: totalPetExp,
            petKillExp: multiPet
                ? petSettlements.reduce((sum, p) => sum + (p.petKillExp || 0), 0)
                : (singleSettled?.petKillExp ?? petKillExp),
            petExpBase: singleSettled?.petExpBase,
            affinityMult: singleSettled?.affinityMult ?? 1,
            heroKills,
            petKills: totalPetKills,
            heroLeveledUp: !!this._heroLeveledUp,
            petLeveledUp: !!this._petLeveledUp,
            hasPet: multiPet || !!(activePet?.pet_id && (myPetUnit || singleSettled)),
            petSettlements: multiPet ? petSettlements : undefined,
            lootItems: this.formatBattleLootItems(
                this.lootGrantedFromServer || this.battleLoot
            ),
            skillExpReport: this.skillExpReport || [],
            capturedPets: Array.isArray(this.capturedPetsThisBattle) ? this.capturedPetsThisBattle : [],
        };
    }

    _buildMultiPetExpSection(petSettlements) {
        if (!Array.isArray(petSettlements) || !petSettlements.length) return '';
        const lines = petSettlements.map((p) => {
            const name = (p.petName || '寵物').replace(/</g, '&lt;');
            const expVal = Number(p.petExp) || 0;
            const notes = [];
            if ((p.petKillExp ?? 0) > 0) notes.push(`尾刀${p.petKills || 0}`);
            if ((p.partyBonusExp ?? 0) > 0) notes.push('單人加成');
            if ((p.affinityMult ?? 1) > 1) notes.push(`親和x${p.affinityMult}`);
            if (p.leveledUp) notes.push('★');
            const noteText = notes.length ? notes.join(' ') : (expVal <= 0 ? '無' : '');
            const zeroCls = expVal <= 0 ? ' br-pet-line-zero' : '';
            const expDisplay = expVal > 0 ? `+${expVal}` : '+0';
            return `<div class="br-pet-line${zeroCls}"><span class="br-pet-line-name">${name}</span><span class="br-pet-line-exp">${expDisplay}</span>${noteText ? `<span class="br-pet-line-note">${noteText}</span>` : ''}</div>`;
        }).join('');
        return `<div class="br-section br-section-pets-wide">
            <div class="br-section-header">寵物 EXP</div>
            <div class="br-pet-list">${lines}</div>
        </div>`;
    }

    _buildExpRow(label, value, note = '') {
        const noteHtml = note ? `<span class="br-row-note">${note}</span>` : '';
        return `<div class="br-row"><span class="br-row-label">${label}</span><span><span class="br-row-value">+${value}</span>${noteHtml}</span></div>`;
    }

    _partyBonusLabel(summary) {
        const rate = Math.round((summary.partyBonusRate ?? getPartyBonusRate(summary.partySize || 1)) * 100);
        if ((summary.partySize || 1) <= 1) return `單人加成 (${rate}%)`;
        return `組隊加成 (${summary.partySize}人 ${rate}%)`;
    }

    _buildExpUnitSection({ sectionLabel, name, rows, leveledUp, showWhenLose = false }) {
        if (!rows.length && !showWhenLose) return '';
        const rowHtml = rows.map(r => this._buildExpRow(r.label, r.value, r.note || '')).join('');
        const levelHtml = leveledUp ? '<div class="br-levelup">★ 升級了！</div>' : '';
        return `<div class="br-section">
            <div class="br-section-header">${sectionLabel} · <span class="br-section-name">${name}</span></div>
            ${rowHtml}
            ${levelHtml}
        </div>`;
    }

    _buildBattleResultHtml(summary) {
        if (summary.petLadder) {
            const lines = [];
            if (summary.win) {
                lines.push(summary.goldAwarded > 0 ? `挑戰成功！獲得 ${summary.goldAwarded}G` : '挑戰成功！');
                if (summary.ranksChanged) lines.push('天梯位置已更新');
                else lines.push('位置維持不變');
            } else {
                lines.push('挑戰失敗');
                if (summary.defensePending > 0) lines.push(`對手獲得守層獎勵 ${summary.defensePending}G（待領）`);
                if (summary.ranksChanged) lines.push('天梯位置已對調');
            }
            return `<div class="br-empty">${lines.join('<br>')}</div>`;
        }
        if (summary.pvpBattle) {
            return '<div class="br-empty">切磋結束（不結算 HP/MP/EXP）</div>';
        }
        if (!summary.win) {
            return `<div class="br-empty">${summary.heroName} — 本次無 EXP 結算</div>`;
        }

        const heroRows = [];
        if (summary.killExp > 0) heroRows.push({ label: `尾刀 ${summary.heroKills} 隻`, value: summary.killExp });
        if (summary.healCharExp > 0) {
            const healNotes = [];
            if (summary.recoverUses > 0) healNotes.push(`單體${summary.recoverUses}`);
            if (summary.groupHealUses > 0) healNotes.push(`三連${summary.groupHealUses}`);
            heroRows.push({
                label: healNotes.length ? `治療 · ${healNotes.join('·')}` : '治療',
                value: summary.healCharExp,
            });
        }
        if (summary.partyBonusExp > 0) heroRows.push({ label: this._partyBonusLabel(summary), value: summary.partyBonusExp });

        const heroSection = this._buildExpUnitSection({
            sectionLabel: '角色',
            name: summary.heroName,
            rows: heroRows,
            leveledUp: summary.heroLeveledUp,
            showWhenLose: summary.win,
        });

        let petSection = '';
        const hasPet = summary.hasPet ?? !!(this.tierInfo?.pet || window.player?.active_pet);
        const multiPetSettlements = summary.petSettlements;
        if (hasPet && Array.isArray(multiPetSettlements) && multiPetSettlements.length > 1) {
            petSection = this._buildMultiPetExpSection(multiPetSettlements);
        } else if (hasPet) {
            const petRows = [];
            if ((summary.petKillExp ?? 0) > 0) petRows.push({ label: `尾刀 ${summary.petKills} 隻`, value: summary.petKillExp });
            if (summary.partyBonusExp > 0) petRows.push({ label: this._partyBonusLabel(summary), value: summary.partyBonusExp });
            if ((summary.affinityMult ?? 1) > 1 && (summary.petExp ?? 0) > 0) {
                petRows.push({
                    label: `寵物親和 x${summary.affinityMult}`,
                    value: summary.petExp,
                    note: summary.petExpBase != null ? `基礎 ${summary.petExpBase}` : '',
                });
            } else if ((summary.petExp ?? 0) > 0 && petRows.length === 0) {
                petRows.push({ label: '合計', value: summary.petExp });
            }
            petSection = this._buildExpUnitSection({
                sectionLabel: '寵物',
                name: summary.petName,
                rows: petRows,
                leveledUp: summary.petLeveledUp,
                showWhenLose: summary.win,
            });
        }

        const gridCls = (Array.isArray(multiPetSettlements) && multiPetSettlements.length > 1)
            ? 'br-units-grid multi-pet'
            : 'br-units-grid';
        const unitsHtml = heroSection && petSection
            ? `<div class="${gridCls}">${heroSection}${petSection}</div>`
            : [heroSection, petSection].filter(Boolean).join('');

        const lootSection = this._buildLootResultHtml(summary.lootItems, summary.win);
        const skillSection = this._buildSkillExpResultHtml(summary.skillExpReport);
        const captureSection = this._buildCaptureResultHtml(summary.capturedPets);

        return [unitsHtml, captureSection, lootSection, skillSection].filter(Boolean).join('');
    }

    _buildCaptureResultHtml(capturedPets) {
        const list = Array.isArray(capturedPets) ? capturedPets : [];
        if (!list.length) return '';
        const text = list.map((p) => (p.name || p.monsterKey || '寵物').replace(/</g, '&lt;')).join('、');
        return `<div class="br-section"><div class="br-section-title">封印成功</div><div class="br-loot-text">${text}</div></div>`;
    }

    _buildSkillExpResultHtml(skillExpReport) {
        const rows = skillExpReport || [];
        if (!rows.length) {
            return `<div class="br-section"><div class="br-section-title">技能 EXP</div><div class="br-empty">無</div></div>`;
        }
        const rowHtml = rows.map(r => {
            const prog = r.expProgress;
            const progText = prog && r.level < 10
                ? ` (${prog.current}/${prog.span} → Lv${r.level + 1})`
                : '';
            const up = r.leveledUp ? ' ★' : '';
            return `<div class="br-row"><span class="br-row-label">${r.name} Lv${r.level}</span><span><span class="br-row-value">+${r.gained}</span><span class="br-row-note">${up}${progText}</span></span></div>`;
        }).join('');
        return `<div class="br-section"><div class="br-section-title">技能 EXP</div>${rowHtml}</div>`;
    }

    _buildLootResultHtml(lootItems, win) {
        if (!win) return '';
        const items = lootItems || [];
        if (!items.length) {
            return `<div class="br-section"><div class="br-section-title">掉落</div><div class="br-empty">無</div></div>`;
        }
        const text = items.map(i => {
            const id = Number(i.itemId ?? i.id ?? 0);
            const name = resolveLootDisplayName(id, i.name);
            return `${name} ×${i.qty}`;
        }).join('、');
        return `<div class="br-section"><div class="br-section-title">掉落</div><div class="br-loot-text">${text}</div></div>`;
    }

    showBattleResultOverlay(summary) {
        return new Promise(resolve => {
            const container = document.getElementById('gameCanvas-container');
            if (!container) { resolve(); return; }

            if (this.resultOverlayEl) this.resultOverlayEl.remove();

            playBattleSfx(summary.win ? 'victory' : 'defeat');

            const overlay = document.createElement('div');
            overlay.id = 'battle-result-overlay';
            const titleClass = summary.win ? '' : ' defeat';
            const titleText = summary.petLadder
                ? (summary.win ? '天梯勝利！' : '天梯落敗')
                : summary.pvpBattle
                    ? (summary.win ? '切磋勝利！' : '切磋落敗')
                    : (summary.win ? '勝利！' : '戰敗');

            const bodyHtml = this._buildBattleResultHtml(summary);

            overlay.innerHTML = `
                <div class="battle-result-panel">
                    <div class="battle-result-title${titleClass}">【 ${titleText} 】</div>
                    <div class="battle-result-divider"></div>
                    ${bodyHtml}
                    <button id="battle-result-confirm-btn" type="button">確定</button>
                </div>
            `;

            container.appendChild(overlay);
            this.resultOverlayEl = overlay;

            const confirmBtn = overlay.querySelector('#battle-result-confirm-btn');
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;
                if (this.resultOverlayEl) {
                    this.resultOverlayEl.remove();
                    this.resultOverlayEl = null;
                }
                resolve();
            };
            if (confirmBtn) confirmBtn.onclick = finish;
            this._dismissResultOverlay = finish;
            setTimeout(finish, 3000);
        }).finally(() => {
            this._dismissResultOverlay = null;
        });
    }

    abortBattleUi() {
        if (this.gameState?.timerId) {
            clearInterval(this.gameState.timerId);
            this.gameState.timerId = null;
        }
        if (typeof this._dismissResultOverlay === 'function') {
            this._dismissResultOverlay();
        } else if (this.resultOverlayEl) {
            this.resultOverlayEl.remove();
            this.resultOverlayEl = null;
        }
    }

    async startRemoteExecutionPhase() {
        if (!this.partyBattle || !Array.isArray(this.remoteTimeline) || this._exitedBattle) return;
        if (this._skipPetLadderPlayback) {
            this.remoteTimeline = [];
            if (this.pendingUnitState) {
                this.applyServerUnitState(this.pendingUnitState);
                this.pendingUnitState = null;
            }
            this.waitingForTimeline = false;
            this.gameState.phase = 'post_execution';
            if (this.endPayload) this.tryFinalizeBattle();
            return;
        }
        if (this.remoteTimeline.length === 0) {
            this.pendingBattleEnd = false;
            if (this.pendingUnitState) {
                this.applyServerUnitState(this.pendingUnitState);
                this.pendingUnitState = null;
            }
            if (this.endPayload) {
                this.tryFinalizeBattle();
                return;
            }
            this.beginNewDecisionRound();
            return;
        }
        if (this.gameState.phase === 'execution') return;
        this.gameState.phase = 'execution';
        this.stopTurnCountdown();
        this.executionAttackCameraPlayed = false;
        this.beginV2ChargeCamera();
        this.menuZone.style.display = 'none';
        this.gridWrapper.style.display = 'none';
        if (this.timerDisplayEl) this.timerDisplayEl.style.display = 'none';

        this.preapplyDefenseFlags(this.remoteTimeline);

        for (let cmdIndex = 0; cmdIndex < this.remoteTimeline.length; cmdIndex++) {
            if (this._skipPetLadderPlayback || this._exitedBattle) break;
            const cmd = this.remoteTimeline[cmdIndex];
            const attacker = this.findUnit(cmd.attackerId);
            if (!attacker) continue;
            if (cmd.type === 'attack') {
                let target = this.findUnit(cmd.targetId);
                if (!target) continue;
                if (cmd.weaponClass) attacker.weaponClass = cmd.weaponClass;
                if (cmd.protectSwap) {
                    await this.applyTimelineProtectSwap(cmd);
                    target = this.findUnit(cmd.targetId) || target;
                }
                await this.performAttackSmooth(attacker, target, {
                    damage: cmd.damage,
                    targetHpAfter: cmd.targetHpAfter,
                    targetAlive: cmd.targetAlive,
                    missed: cmd.missed,
                    isMagic: cmd.isMagic,
                    isCrit: cmd.isCrit,
                    counterChain: cmd.counterChain || [],
                    pierceHits: cmd.pierceHits || null,
                    spearPierce: !!cmd.simultaneousPierce,
                    weaponClass: cmd.weaponClass || null,
                    rangedStay: !!cmd.rangedStay || cmd.weaponClass === 'bow',
                });
            } else if (cmd.type === 'skill') {
                if (cmd.skillKey === 'ml_v2_flash_strike' || cmd.flashPhase === 'stance') {
                    await this.performV2FlashStrikeStanceSmooth(attacker, cmd.level ?? 1, {
                        effectId: cmd.effectId || 'ml_v2_counter_stance',
                    });
                    continue;
                }
                if (cmd.skillKey === 'ml_v2_position_guard') {
                    await this.performV2PositionGuardSmooth(attacker, cmd.level ?? 1, {
                        effectId: cmd.effectId || 'ml_v2_counter_stance',
                    });
                    continue;
                }
                if (cmd.skillKey === 'ml_v2_counter_stance' || cmd.buffOnly) {
                    await this.performV2CounterStanceSmooth(attacker, cmd.level ?? 1, {
                        effectId: cmd.effectId || 'ml_v2_counter_stance',
                    });
                    continue;
                }
                if (cmd.groupHealHit) {
                    const effectId = cmd.effectId || 'ml_heal_all';
                    const level = cmd.level ?? 1;
                    const slots = cmd.slots || [];
                    const presetHits = cmd.healHits || [];
                    if (!slots.length) continue;
                    await this.performV2GroupHealSmooth(
                        attacker,
                        level,
                        { effectId, skillKind: 'v2_group_heal' },
                        cmd.targetSlot,
                        cmd.splashAxis || 'row',
                        { presetHits, skipChant: cmd.phase !== 'main' },
                    );
                    continue;
                }
                if (cmd.groupMagicHit) {
                    const effectId = cmd.effectId || cmd.skillKey;
                    const level = cmd.level ?? 1;
                    const attackElement = cmd.attackElement ?? null;

                    if (cmd.phase === 'main') {
                        const splashSlot = cmd.splashSlot ?? cmd.targetSlot;
                        if (!splashSlot) continue;
                        const anchorPos3D = this.renderer.getSlot3D(splashSlot);
                        const cameraAnchor = this.findUnit(cmd.targetId)
                            || { pos3D: anchorPos3D, slotNumber: splashSlot, side: 'red' };
                        this.beginV2ChargeCamera();
                        this.playExecutionCameraIfNeeded(attacker, cameraAnchor, 0);
                        await this.applyGroupMagicSlotHit(attacker, splashSlot, {
                            effectId,
                            level,
                            attackElement,
                            magicImpactOnly: false,
                            damage: cmd.damage,
                            targetHpAfter: cmd.targetHpAfter,
                            advantage: !!cmd.advantage,
                        });
                    } else if (cmd.phase === 'splash' && Array.isArray(cmd.splashHits)) {
                        await delay(GROUP_MAGIC_SPLASH_DELAY_MS);
                        const splashSlots = cmd.splashHits.map(h => h.splashSlot);
                        await this.applyGroupMagicSplashHits(attacker, splashSlots, {
                            effectId,
                            level,
                            attackElement,
                            presetHits: cmd.splashHits,
                        });
                    }
                    continue;
                }
                let target = this.findUnit(cmd.targetId);
                if (cmd.comboHit) {
                    try {
                        // 組隊 timeline：完全信任 server targetId（已含保護結算），唔好再跑前排擋位
                        if (cmd.protectSwap) {
                            await this.applyTimelineProtectSwap(cmd);
                            target = this.findUnit(cmd.targetId) || this.findUnit(cmd.protectorId) || target;
                        }
                        if (!target) {
                            target = this.resolveV2ComboHitTarget(
                                attacker,
                                cmd.hitIndex ?? 0,
                                cmd.hitIndex === 0 ? cmd.targetId : null,
                                getSkillMeta(cmd.skillKey),
                            );
                        }
                        if (target) {
                            if (cmd.hitIndex === 0 && cmd.comboTotal > 0) {
                                this.playExecutionCameraIfNeeded(attacker, target, 0);
                                await this.playTechChargeAtHome(
                                    attacker,
                                    target,
                                    cmd.effectId || cmd.skillKey,
                                    cmd.level ?? 1
                                );
                            }
                            const nextCmd = this.remoteTimeline[cmdIndex + 1];
                            const hasMoreComboHits = nextCmd?.comboHit
                                && nextCmd.attackerId === cmd.attackerId
                                && nextCmd.skillKey === cmd.skillKey;
                            const isKillingBlow = cmd.targetAlive === false
                                || (cmd.targetHpAfter != null && cmd.targetHpAfter <= 0);
                            const deferFinalize = hasMoreComboHits && !isKillingBlow;
                            const noReturnHome = hasMoreComboHits;
                            await this.performSkillMoveHit(attacker, target, {
                                effectId: cmd.effectId || cmd.skillKey,
                                skillKey: cmd.skillKey,
                                skillKind: 'v2_combo',
                                comboHit: true,
                                level: cmd.level ?? 1,
                                hitCount: 1,
                                skipCamera: cmd.hitIndex > 0,
                                fastMove: cmd.hitIndex > 0,
                                noReturnHome,
                                deferFinalize,
                                damage: cmd.damage,
                                missed: cmd.missed,
                                isCrit: cmd.isCrit,
                                counterChain: cmd.counterChain || [],
                                targetHpAfter: cmd.targetHpAfter,
                                targetAlive: cmd.targetAlive,
                                allowDeadTarget: true,
                            });
                        }
                    } catch (err) {
                        console.error('[comboHit]', err);
                    }
                    // 連擊序列結束：確保返家＋清攻擊旗標（保護跳段／throw 都唔好企定定）
                    {
                        const nextCmd = this.remoteTimeline[cmdIndex + 1];
                        const hasMoreComboHits = nextCmd?.comboHit
                            && nextCmd.attackerId === cmd.attackerId
                            && nextCmd.skillKey === cmd.skillKey;
                        if (!hasMoreComboHits && attacker) {
                            await this.ensureAttackerHome(attacker);
                        }
                    }
                    continue;
                }
                if (!target) continue;
                if (cmd.skillKey === 'ml_v2_power_slash') {
                    this.playExecutionCameraIfNeeded(attacker, target, 0);
                    await this.playTechChargeAtHome(
                        attacker,
                        target,
                        cmd.effectId || 'ml_v2_power_slash',
                        cmd.level ?? 1
                    );
                    if (cmd.protectSwap) {
                        await this.applyTimelineProtectSwap(cmd);
                        target = this.findUnit(cmd.targetId) || target;
                    }
                    if (this.renderer?.playSkillEffect) {
                        const tPos = target.pos3D || this.renderer.getSlot3D(target.slotNumber);
                        const cPos = attacker.pos3D || this.getUnitHome3D(attacker);
                        this.renderer.playSkillEffect(cmd.effectId || 'ml_v2_power_slash', tPos, cPos, {
                            level: cmd.level ?? 1,
                            skipTechCharge: true,
                            strikeOnly: true,
                            fxScale: (this.renderer.getBattleFxScale?.() ?? 0.56) * 1.32,
                            fireAndForget: true,
                            ...this.skillFxAnchors(attacker, target),
                        });
                    }
                    await this.performAttackSmooth(attacker, target, {
                        forcePierceTargets: true,
                        spearPierce: true,
                        skipCamera: true,
                        skillKey: 'ml_v2_power_slash',
                        skillKind: 'v2_power_slash',
                        powerSlash: true,
                        damage: cmd.damage,
                        missed: cmd.missed,
                        isCrit: cmd.isCrit,
                        counterChain: cmd.counterChain || [],
                        targetHpAfter: cmd.targetHpAfter,
                        targetAlive: cmd.targetAlive,
                        pierceHits: cmd.pierceHits || null,
                    });
                } else if (cmd.skillKey === 'ml_v2_armor_break' || cmd.armorBreak) {
                    if (cmd.protectSwap) {
                        await this.applyTimelineProtectSwap(cmd);
                        target = this.findUnit(cmd.targetId) || target;
                    }
                    await this.performV2ArmorBreakSmooth(attacker, target, cmd.level ?? 1, {
                        effectId: cmd.effectId || 'ml_v2_armor_break',
                        damage: cmd.damage,
                        missed: cmd.missed,
                        isCrit: cmd.isCrit,
                        counterChain: cmd.counterChain || [],
                        targetHpAfter: cmd.targetHpAfter,
                        targetAlive: cmd.targetAlive,
                    });
                } else if (cmd.skillKey === 'ml_v2_mercy_strike' || cmd.mercyStrike) {
                    await this.performV2MercyStrikeSmooth(attacker, target, cmd.level ?? 1, {
                        effectId: cmd.effectId || 'ml_v2_counter_stance',
                        damage: cmd.damage,
                        missed: cmd.missed,
                        isCrit: cmd.isCrit,
                        counterChain: cmd.counterChain || [],
                        targetHpAfter: cmd.targetHpAfter,
                        targetAlive: cmd.targetAlive,
                    });
                } else if (cmd.qiBulletVolley || cmd.skillKey === 'ml_v2_qi_bullet') {
                    await this.performV2QiBulletSmooth(
                        attacker,
                        cmd.level ?? 1,
                        {
                            effectId: cmd.effectId || 'ml_v2_qi_bullet',
                            skillKind: 'v2_qi_bullet',
                            skillKey: 'ml_v2_qi_bullet',
                        },
                        cmd.targetId,
                        {
                            hits: cmd.hits || [{
                                targetId: cmd.targetId,
                                damage: cmd.damage,
                                missed: cmd.missed,
                                isCrit: cmd.isCrit,
                                targetHpAfter: cmd.targetHpAfter,
                                targetAlive: cmd.targetAlive,
                                advantage: cmd.advantage,
                            }],
                            protectSwap: cmd.protectSwap,
                            protectorId: cmd.protectorId,
                            wardId: cmd.wardId,
                            protectorSlot: cmd.protectorSlot,
                            wardSlot: cmd.wardSlot,
                        },
                    );
                } else {
                    if (cmd.protectSwap) {
                        await this.applyTimelineProtectSwap(cmd);
                        target = this.findUnit(cmd.targetId) || target;
                    }
                    await this.performSkillSmooth(attacker, target, {
                        skillKey: cmd.skillKey,
                        effectId: cmd.effectId,
                        damage: cmd.damage,
                        healAmount: cmd.healAmount,
                        missed: cmd.missed,
                        isMagic: cmd.isMagic,
                        targetHpAfter: cmd.targetHpAfter,
                        targetAlive: cmd.targetAlive,
                        level: cmd.level,
                        advantage: !!cmd.advantage,
                    });
                }
            } else if (cmd.type === 'flee') {
                await this.performFleeFromTimeline(attacker, cmd);
                if (cmd.fleeSuccess && this.isOwnedUnit(attacker) && !cmd.isLeader) {
                    await this.exitAfterMemberFlee();
                    return;
                }
            } else if (cmd.type === 'item') {
                if (cmd.itemFailed) {
                    const pos3D = attacker.pos3D || this.renderer.getSlot3D(attacker.slotNumber);
                    this.renderer.trigger3DLabelText(pos3D, cmd.petFull ? 'pet full' : 'item fail', '#FF6B6B', 30);
                    continue;
                }
                const target = this.findUnit(cmd.targetId);
                if (!target) continue;
                // 伺服器已扣球；本地同步背包顯示（成功／失敗同扣）
                if (this.isOwnedUnit(attacker) && cmd.itemId != null) {
                    this.consumeLocalBattleItem(cmd.itemId);
                }
                await this.performBattleItemSmooth(attacker, target, cmd);
            } else if (cmd.type === 'defense') {
                await this.performDefenseSmooth(attacker);
            } else if (cmd.type === 'swap' && cmd.destSlot !== undefined) {
                await this.performPositionSwap(attacker, cmd);
            }
        }
        this.remoteTimeline = [];
        this.pendingBattleEnd = false;

        if (this.pendingUnitState) {
            this.applyServerUnitState(this.pendingUnitState);
            this.pendingUnitState = null;
        }

        this.gameState.phase = 'post_execution';

        if (this._skipPetLadderPlayback) {
            this.waitingForTimeline = false;
            if (typeof this.renderer?.stopSkillEffect === 'function') {
                try { this.renderer.stopSkillEffect(); } catch (_) {}
            }
            if (this.endPayload) {
                this.tryFinalizeBattle();
                return;
            }
            return;
        }

        if (this.pendingBattleEnd && this.pendingFled) {
            this.isFinalizingBattle = true;
            await this.endBattle(false, true, true);
            return;
        }

        if (this.endPayload) {
            this.tryFinalizeBattle();
            return;
        }

        if (!this._exitedBattle) {
            this.beginNewDecisionRound();
        }
    }

    async startExecutionPhase() {
        if (this.gameState.phase === 'execution') return;
        this.gameState.phase = 'execution';
        this.stopTurnCountdown();
        this.executionAttackCameraPlayed = false;
        if (this.renderer?.haltMenuCameraTransition) {
            this.renderer.haltMenuCameraTransition();
        }
        this.beginV2ChargeCamera();
        this.menuZone.style.display = 'none';
        if (this.timerDisplayEl) this.timerDisplayEl.style.display = 'none';

        const aiUnits = this.units.filter(u => u.alive && (u.tutorialAlly || !u.isHero || u.side === 'red'));
        aiUnits.forEach(unit => {
            if (unit.id === 'tutorial-guide') {
                if (pushTutorialGuideHealCommand(this, unit, this.commandQueue)) return;
            }
            const isPetUnit = unit.id.startsWith('player-pet') || unit.id === 'pet-main'
                || (unit.side === 'blue' && unit.id.startsWith('pet-'));
            if (this.tierInfo?.gatherBattle && unit.side === 'red') {
                this.commandQueue.push({ attackerId: unit.id, type: 'defense' });
                return;
            }
            if (this.tierInfo?.gatherBattle && isPetUnit) {
                const boss = this.units.find(u => u.side === 'red' && u.alive);
                if (boss) {
                    this.commandQueue.push({ attackerId: unit.id, type: 'attack', targetId: boss.id });
                } else {
                    this.commandQueue.push({ attackerId: unit.id, type: 'skip' });
                }
                return;
            }
            if (this.tierInfo?.tutorialBattle && isPetUnit) {
                const attackableEnemies = this.units.filter(u => u.side === 'red' && u.alive);
                const validTargets = attackableEnemies.filter(t => !this.isTargetBlocked(t, unit));
                const finalTargets = validTargets.length > 0 ? validTargets : attackableEnemies;
                if (finalTargets.length > 0) {
                    const target = finalTargets[Math.floor(Math.random() * finalTargets.length)];
                    this.commandQueue.push({ attackerId: unit.id, type: 'attack', targetId: target.id });
                } else {
                    this.commandQueue.push({ attackerId: unit.id, type: 'skip' });
                }
                return;
            }
            if (isPetUnit) {
                if (unit.ai_commands && unit.ai_commands.length > 0) {
                    const command = unit.ai_commands[Math.floor(Math.random() * unit.ai_commands.length)];
                    const pushPetAttack = () => {
                        const attackableEnemies = this.units.filter(u => u.side === 'red' && u.alive);
                        const validTargets = attackableEnemies.filter(t => !this.isTargetBlocked(t, unit));
                        const finalTargets = validTargets.length > 0 ? validTargets : attackableEnemies;
                        if (finalTargets.length > 0) {
                            const target = finalTargets[Math.floor(Math.random() * finalTargets.length)];
                            this.commandQueue.push({ attackerId: unit.id, type: 'attack', targetId: target.id });
                        } else {
                            this.commandQueue.push({ attackerId: unit.id, type: 'skip' });
                        }
                    };
                    const parsed = parsePetSkillCommand(command);
                    if (parsed) {
                        const catalogMeta = getSkillMeta(parsed.skillKey);
                        if (isPetRefinementSkillMeta(catalogMeta)) {
                            this.commandQueue.push({ attackerId: unit.id, type: 'defense' });
                        } else {
                        const mpCost = computePetSkillMpCost(parsed.skillKey, parsed.level, catalogMeta);
                        if ((unit.curMp ?? 0) < mpCost) {
                            if (isPetTechniqueSkillKey(parsed.skillKey)) {
                                pushPetAttack();
                            } else {
                                this.commandQueue.push({ attackerId: unit.id, type: 'skip' });
                            }
                        } else {
                            unit.curMp = Math.max(0, (unit.curMp ?? 0) - mpCost);
                            let targetId = null;
                            const attackableEnemies = this.units.filter(u => u.side === 'red' && u.alive);
                            const isSelfBuff = catalogMeta?.skillKind === 'v2_counter_stance'
                                || catalogMeta?.skillKind === 'v2_position_guard';
                            if (!isSelfBuff && catalogMeta?.skillKind !== 'v2_combo' && attackableEnemies.length > 0) {
                                const validTargets = attackableEnemies.filter(t => !this.isTargetBlocked(t, unit));
                                const finalTargets = validTargets.length > 0 ? validTargets : attackableEnemies;
                                targetId = finalTargets[Math.floor(Math.random() * finalTargets.length)].id;
                            } else if (catalogMeta?.skillKind === 'v2_combo') {
                                const preview = attackableEnemies[Math.floor(Math.random() * attackableEnemies.length)];
                                targetId = preview?.id ?? null;
                            }
                            this.commandQueue.push({
                                attackerId: unit.id,
                                type: 'skill',
                                skillKey: parsed.skillKey,
                                level: parsed.level,
                                targetId,
                                mpCost,
                                mpPrepaid: true,
                                effectId: catalogMeta?.effectId,
                            });
                        }
                        }
                    } else switch (command) {
                        case 'attack':
                        case 'force_attack':
                            pushPetAttack();
                            break;
                        case 'defense':
                        case 'force_defense':
                            this.commandQueue.push({ attackerId: unit.id, type: 'defense' });
                            break;
                        default:
                            this.commandQueue.push({ attackerId: unit.id, type: 'skip' });
                    }
                } else {
                    this.commandQueue.push({ attackerId: unit.id, type: 'skip' });
                }
            } else if (unit.side === 'red') {
                const aliveHeroes = this.units.filter(u => u.side === 'blue' && u.alive);
                if (aliveHeroes.length === 0) return;
                const traitAction = pickMonsterCombatAction(unit.monsterKey, MonsterDB, Math.random, unit);
                if (traitAction) {
                    if (traitAction.type === 'skip'
                        || (this.tierInfo?.tutorialBattle && traitAction.type === 'skill')) return;
                    if (traitAction.type === 'defense') {
                        this.commandQueue.push({ attackerId: unit.id, type: 'defense' });
                        return;
                    }
                    const validTargets = aliveHeroes.filter(hero => !this.isTargetBlocked(hero, unit));
                    const finalTargets = validTargets.length > 0 ? validTargets : aliveHeroes;
                    const targetHero = finalTargets[Math.floor(Math.random() * finalTargets.length)];
                    if (traitAction.type === 'attack') {
                        this.commandQueue.push({ attackerId: unit.id, type: 'attack', targetId: targetHero.id });
                        return;
                    }
                    if (traitAction.type === 'skill' && traitAction.skillKey) {
                        this.commandQueue.push({
                            attackerId: unit.id,
                            type: 'skill',
                            skillKey: traitAction.skillKey,
                            level: traitAction.level || 1,
                            targetId: targetHero.id,
                            mpPrepaid: true,
                        });
                        return;
                    }
                }
                const rand = Math.random();
                if (rand < 0.5) {
                    const validTargets = aliveHeroes.filter(hero => !this.isTargetBlocked(hero, unit));
                    const finalTargets = validTargets.length > 0 ? validTargets : aliveHeroes;
                    const targetHero = finalTargets[Math.floor(Math.random() * finalTargets.length)];
                    this.commandQueue.push({ attackerId: unit.id, type: 'attack', targetId: targetHero.id });
                } else if (rand < 0.8) {
                    this.commandQueue.push({ attackerId: unit.id, type: 'defense' });
                } else {
                    this.commandQueue.push({ attackerId: unit.id, type: 'skip' });
                }
            }
        });

        const orderedTimeline = expandFlashStrikeTimeline(this.commandQueue
            .map(cmd => {
                const unit = this.findUnit(cmd.attackerId);
                return {
                    ...cmd,
                    agi: unit?.agi ?? 0,
                    attackerName: unit?.name ?? cmd.attackerName,
                };
            }))
            .sort((a, b) => compareBattleActionOrder(a, b, getSkillMeta));

        for (const action of orderedTimeline) {
            const attacker = this.findUnit(action.attackerId);
            if (attacker && action.type === 'defense') attacker.isDefending = true;
            if (attacker && action.type === 'skill' && action.skillKey) {
                const meta = getSkillMeta(action.skillKey);
                if (meta?.skillKind === 'v2_counter_stance') {
                    const isPetUnit = attacker.id.startsWith('player-pet') || attacker.id === 'pet-main'
                        || (attacker.side === 'blue' && attacker.id.startsWith('pet-'));
                    const isEnemyUnit = attacker.side === 'red';
                    const useCmdSkillLevel = isPetUnit || isEnemyUnit || this.partyBattle;
                    const skillEntry = useCmdSkillLevel ? null : this.getSkillEntry(action.skillKey);
                    const level = useCmdSkillLevel
                        ? (action.level || 1)
                        : (skillEntry?.level || action.level || 1);
                    applyCounterStanceBuff(attacker, level);
                }
                if (meta?.skillKind === 'v2_flash_strike' && action.flashPhase !== 'attack') {
                    const isPetUnit = attacker.id.startsWith('player-pet') || attacker.id === 'pet-main'
                        || (attacker.side === 'blue' && attacker.id.startsWith('pet-'));
                    const isEnemyUnit = attacker.side === 'red';
                    const useCmdSkillLevel = isPetUnit || isEnemyUnit || this.partyBattle;
                    const skillEntry = useCmdSkillLevel ? null : this.getSkillEntry(action.skillKey);
                    const level = useCmdSkillLevel
                        ? (action.level || 1)
                        : (skillEntry?.level || action.level || 1);
                    applyDodgeStanceBuff(attacker, level);
                }
                if (meta?.skillKind === 'v2_position_guard') {
                    const isPetUnit = attacker.id.startsWith('player-pet') || attacker.id === 'pet-main'
                        || (attacker.side === 'blue' && attacker.id.startsWith('pet-'));
                    const isEnemyUnit = attacker.side === 'red';
                    const useCmdSkillLevel = isPetUnit || isEnemyUnit || this.partyBattle;
                    const skillEntry = useCmdSkillLevel ? null : this.getSkillEntry(action.skillKey);
                    const level = useCmdSkillLevel
                        ? (action.level || 1)
                        : (skillEntry?.level || action.level || 1);
                    applyPositionGuardBuff(attacker, level);
                }
            }
        }

        this._activeOrderedTimeline = orderedTimeline;

        this._activeOrderedTimeline = orderedTimeline;
        for (let actionIdx = 0; actionIdx < orderedTimeline.length; actionIdx++) {
            const action = orderedTimeline[actionIdx];
            this._timelineRemainingActions = orderedTimeline.slice(actionIdx + 1);
            const cmd = action;
            const attacker = this.findUnit(cmd.attackerId);
            if (!attacker || !attacker.alive) continue;
            // 飾物「每回合 +HP」：裝備者行動時先播 ml_recover + 回血，再做之後嘅攻擊／技能
            try {
                await this.playAccessoryHpRegenOnAction(attacker);
            } catch (_) { /* heal failure should not block the action */ }
            try {
                if (cmd.type === 'attack') {
                    let target = this.retargetOffensiveIfDead(attacker, this.findUnit(cmd.targetId));
                    if (target && target.alive) {
                        await this.performAttackSmooth(attacker, target);
                    }
                } else if (cmd.type === 'skill') {
                    let target = this.findUnit(cmd.targetId);
                    const catalogMeta = getSkillMeta(cmd.skillKey);
                    if (!catalogMeta) continue;
                    const isPetUnit = attacker.id.startsWith('player-pet') || attacker.id === 'pet-main'
                        || (attacker.side === 'blue' && attacker.id.startsWith('pet-'));
                    const isEnemyUnit = attacker.side === 'red';
                    const useCmdSkillLevel = isPetUnit || isEnemyUnit;
                    const skillEntry = useCmdSkillLevel ? null : this.getSkillEntry(cmd.skillKey);
                    const level = useCmdSkillLevel ? (cmd.level || 1) : (skillEntry?.level || cmd.level || 1);
                    if (!this.partyBattle) {
                        const mpCost = cmd.mpCost ?? (isPetUnit
                            ? computePetSkillMpCost(cmd.skillKey, level, catalogMeta)
                            : computeSkillMpCost(catalogMeta?.baseMp || 0, level, catalogMeta));
                        if (!cmd.mpPrepaid) {
                            if ((attacker.curMp ?? 0) < mpCost) continue;
                            attacker.curMp = Math.max(0, (attacker.curMp ?? 0) - mpCost);
                        }
                        if (!attacker.id.startsWith('player-pet')) {
                            this.recordSkillUse(cmd.skillKey);
                        }
                    }
                    if ((catalogMeta?.isHeal && catalogMeta?.skillKind !== 'v2_group_heal') || cmd.healAmount != null) {
                        if (!target || !target.alive) continue;
                        if (!this.partyBattle) {
                            const heal = computeRecoverHeal(level, target.level ?? 1);
                            await this.performSkillSmooth(attacker, target, {
                                skillKey: cmd.skillKey,
                                effectId: cmd.effectId || catalogMeta?.effectId,
                                healAmount: heal,
                                isMagic: true,
                                level,
                            });
                        } else {
                            await this.performSkillSmooth(attacker, target, { ...cmd, level });
                        }
                    } else if (catalogMeta.skillKind === 'v2_combo') {
                        if (!this.partyBattle) {
                            await this.performV2ComboSmooth(attacker, level, catalogMeta, cmd.targetId);
                        } else if (target) {
                            await this.performV2ComboSmooth(attacker, level, catalogMeta, cmd.targetId);
                        }
                    } else if (catalogMeta.skillKind === 'v2_power_slash') {
                        target = this.retargetOffensiveIfDead(attacker, target, catalogMeta);
                        if (!target || !target.alive) continue;
                        if (!this.partyBattle) {
                            await this.performV2PowerSlashSmooth(attacker, target, level, catalogMeta);
                        } else {
                            await this.performAttackSmooth(attacker, target, cmd);
                        }
                    } else if (catalogMeta.skillKind === 'v2_armor_break') {
                        target = this.retargetOffensiveIfDead(attacker, target, catalogMeta);
                        if (!target || !target.alive) continue;
                        await this.performV2ArmorBreakSmooth(attacker, target, level, catalogMeta);
                    } else if (catalogMeta.skillKind === 'v2_mercy_strike') {
                        target = this.retargetOffensiveIfDead(attacker, target, catalogMeta);
                        if (!target || !target.alive) continue;
                        await this.performV2MercyStrikeSmooth(attacker, target, level, catalogMeta);
                    } else if (catalogMeta.skillKind === 'v2_counter_stance') {
                        if (!this.partyBattle) {
                            await this.performV2CounterStanceSmooth(attacker, level, catalogMeta);
                        } else {
                            await this.performV2CounterStanceSmooth(attacker, level, catalogMeta);
                        }
                    } else if (catalogMeta.skillKind === 'v2_flash_strike') {
                        await this.performV2FlashStrikeStanceSmooth(attacker, level, catalogMeta);
                    } else if (catalogMeta.skillKind === 'v2_position_guard') {
                        await this.performV2PositionGuardSmooth(attacker, level, catalogMeta);
                    } else if (catalogMeta.skillKind === 'v2_qi_bullet') {
                        if (!target?.alive) {
                            target = this.retargetOffensiveIfDead(attacker, target, catalogMeta);
                            if (target) cmd.targetId = target.id;
                        }
                        if (!target || !target.alive) continue;
                        if (!this.partyBattle) {
                            await this.performV2QiBulletSmooth(attacker, level, catalogMeta, cmd.targetId);
                        } else {
                            await this.performV2QiBulletSmooth(attacker, level, catalogMeta, cmd.targetId);
                        }
                    } else if (catalogMeta.skillKind === 'v2_group_magic') {
                        const anchorSlot = cmd.targetSlot;
                        const splashAxis = cmd.splashAxis || 'row';
                        if (!anchorSlot || this.partyBattle) continue;
                        await this.performV2GroupMagicSmooth(
                            attacker, level, catalogMeta, anchorSlot, splashAxis,
                        );
                    } else if (catalogMeta.skillKind === 'v2_group_heal') {
                        const anchorSlot = cmd.targetSlot;
                        const splashAxis = cmd.splashAxis || 'row';
                        if (!anchorSlot || this.partyBattle) continue;
                        await this.performV2GroupHealSmooth(
                            attacker, level, catalogMeta, anchorSlot, splashAxis,
                        );
                    } else if (catalogMeta.skillKind === 'v2_magic') {
                        target = this.retargetOffensiveIfDead(attacker, target, catalogMeta);
                        if (!target || !target.alive) continue;
                        if (!this.partyBattle) {
                            const attackElement = catalogMeta?.element || null;
                            let guardTarget = target;
                            const intercept = tryPositionGuardIntercept(attacker, target, this.units, { missed: false });
                            if (intercept.intercepted) {
                                if (intercept.swapInfo) {
                                    await this.playPositionGuardInterceptFx(intercept.protector, intercept.ward);
                                }
                                retargetActionsAfterProtect(
                                    this._timelineRemainingActions,
                                    target.id || target.unitId,
                                    intercept.protector.id || intercept.protector.unitId,
                                );
                                this.recordSkillUse('ml_v2_position_guard');
                                guardTarget = intercept.protector;
                            }
                            const targetAttrs = getTargetElementAttrs(guardTarget);
                            const dmg = computeMagicDamageWithElement(level, attackElement, guardTarget, attacker);
                            const advantage = hasElementAdvantage(attackElement, targetAttrs);
                            await this.performSkillSmooth(attacker, guardTarget, {
                                skillKey: cmd.skillKey,
                                effectId: cmd.effectId || catalogMeta?.effectId,
                                damage: dmg,
                                missed: false,
                                isMagic: true,
                                level,
                                advantage,
                            });
                        } else {
                            await this.performSkillSmooth(attacker, target, { ...cmd, level });
                        }
                    } else {
                        target = this.retargetOffensiveIfDead(attacker, target, catalogMeta);
                        if (!target || !target.alive) continue;
                        if (!this.partyBattle) {
                            if (this.isTargetBlocked(target, attacker)) {
                                const blocker = this.findBlocker(target, attacker);
                                if (blocker) target = blocker;
                            }
                            const missed = !rollSkillHit(attacker, target, catalogMeta, level);
                            let dmg = 0;
                            let skillTarget = target;
                            if (!missed) {
                                const intercept = tryPositionGuardIntercept(attacker, target, this.units, { missed: false });
                                if (intercept.intercepted) {
                                    if (intercept.swapInfo) {
                                        await this.playPositionGuardInterceptFx(intercept.protector, intercept.ward);
                                    }
                                    retargetActionsAfterProtect(
                                        this._timelineRemainingActions,
                                        target.id || target.unitId,
                                        intercept.protector.id || intercept.protector.unitId,
                                    );
                                    this.recordSkillUse('ml_v2_position_guard');
                                    skillTarget = intercept.protector;
                                }
                                dmg = computeSkillDamage(attacker, skillTarget, catalogMeta, level, Math.random, getPhysicalElementOptions(attacker, skillTarget));
                            }
                            await this.performSkillSmooth(attacker, skillTarget, {
                                skillKey: cmd.skillKey,
                                effectId: cmd.effectId || catalogMeta?.effectId,
                                damage: dmg,
                                missed,
                                isMagic: !!catalogMeta?.isMagic,
                                level,
                                advantage: !catalogMeta?.isMagic && hasPhysicalAdvantage(attacker, skillTarget),
                            });
                        } else {
                            await this.performSkillSmooth(attacker, target, { ...cmd, level });
                        }
                    }
                } else if (cmd.type === 'item') {
                    let target = this.findUnit(cmd.targetId);
                    if (!target) continue;
                    // 單人戰封印球：先扣 DB（成功／失敗同扣），再播演出
                    if (this.isBattleCaptureItem(cmd)) {
                        const serverOk = await this.persistSoloBattleItemConsume(cmd.itemId);
                        if (!serverOk) {
                            console.warn(`[Battle] capture ball consume failed: ${cmd.itemId}`);
                            const pos3D = attacker.pos3D || this.renderer.getSlot3D(attacker.slotNumber);
                            this.renderer.trigger3DLabelText(pos3D, 'item fail', '#FF6B6B', 30);
                            continue;
                        }
                        this.consumeLocalBattleItem(cmd.itemId);
                    } else if (!this.consumeLocalBattleItem(cmd.itemId)) {
                        console.warn(`[Battle] item missing in inventory: ${cmd.itemId}`);
                        continue;
                    }
                    await this.performBattleItemSmooth(attacker, target, cmd);
                } else if (cmd.type === 'defense') {
                    await this.performDefenseSmooth(attacker);
                } else if (cmd.type === 'swap') {
                    await this.performPositionSwap(attacker, cmd);
                }
            } catch (e) {
                console.error(`執行 ${cmd.type} 指令時發生嚴重錯誤:`, e);
                // 位置保護換位／動畫中斷時，攻擊者可能停喺敵陣前
                if (attacker?.alive) {
                    try { await this.ensureAttackerHome(attacker); } catch (_) { /* ignore */ }
                }
            }
            if (this.checkBattleEnd()) return;
        }

        if (this.tierInfo?.gatherBattle) {
            await this.settleGatherRound();
            return;
        }

        this.startTurnCountdown();
        this.startDecisionPhase();
    }

    async settleGatherRound() {
        if (this._gatherSettling) return;
        this._gatherSettling = true;
        try {
            const boss = this.units.find(u => u.side === 'red' && u.alive);
            const playerUnit = this.units.find(u => u.id === 'player-main');
            const itemId = this.tierInfo?.gatherRewardItemId ?? 301;
            const skillKey = this.tierInfo?.gatherSkillKey ?? 'life_logging';
            const mpCost = this.tierInfo?.gatherMpCost ?? 5;

            if (boss && playerUnit) {
                const from3D = boss.pos3D || this.renderer.getSlot3D(boss.slotNumber);
                const to3D = playerUnit.pos3D || this.renderer.getSlot3D(playerUnit.slotNumber);
                if (this.renderer?.triggerLootDrop) {
                    await this.renderer.triggerLootDrop(from3D, to3D, itemId);
                }
            }

            const localData = JSON.parse(localStorage.getItem('game_user_data') || '{}');
            const charId = localData.char_id || localData.id;
            const res = await fetch('https://molai.mycloudnas.com:3001/gather-round', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ charId, skillKey, itemId, qty: 1 }),
            });
            const data = await res.json();
            if (!data.success) {
                battleAlert(data.message || '採集失敗', 'error');
                this._gatherSettling = false;
                this.endBattle(false, true);
                return;
            }
            if (window.player) {
                window.player.mp = data.mp;
                if (data.hp != null) window.player.hp = data.hp;
            }
            if (playerUnit) {
                playerUnit.curMp = data.mp;
                playerUnit.mp = data.mp;
                if (data.hp != null) playerUnit.curHp = data.hp;
            }
            if (data.skillKey && Array.isArray(window.playerSkills)) {
                const sk = window.playerSkills.find((s) => s.skillKey === data.skillKey);
                if (sk) {
                    sk.level = data.level;
                    sk.exp = data.exp;
                }
            }
            if (typeof window.sendPlayerState === 'function' && window.player) {
                window.sendPlayerState({ ...window.player, mp: data.mp, hp: data.hp ?? window.player.hp });
            }
            const expGain = Number(data.skillExpGained) || 0;
            let toast = data.message || `採集成功，得到 ${data.itemName || '素材'} x${data.qty || 1}`;
            if (expGain > 0 && !/技能EXP/.test(toast)) {
                toast += `，技能EXP +${expGain}`;
            }
            try {
                const { addSystemChatMessage } = await import('../modules/chat.js');
                addSystemChatMessage(toast);
            } catch (_) {
                battleAlert(toast, 'ok');
            }

            if ((data.mp ?? 0) < mpCost) {
                battleAlert('MP 不足，自動結束採集', 'error');
                this._gatherSettling = false;
                this.endBattle(false, true);
                return;
            }

            if (boss) {
                boss.curHp = boss.maxHp;
                boss.displayHp = boss.maxHp;
                boss.alive = true;
            }

            this.commandQueue = [];
            this.currentDecisionIndex = 0;
            this._gatherSettling = false;
            this.startTurnCountdown();
            this.startDecisionPhase();
        } catch (e) {
            console.error('[settleGatherRound]', e);
            this._gatherSettling = false;
            this.endBattle(false, true);
        }
    }

    async playTechChargeAtHome(attacker, target, effectId, level = 1, hitCount = null, opts = {}) {
        if (!opts.skipChargeCamera) this.beginV2ChargeCamera();
        playBattleSfx(isTechChargeRedTheme(effectId, opts) ? 'chin_red' : 'chin');
        const anchorTarget = target || attacker;
        const homePos = this.getUnitHome3D(attacker);
        const targetPos3D = anchorTarget.pos3D || this.renderer.getSlot3D(anchorTarget.slotNumber);
        if (this.renderer?.playSkillEffect) {
            await this.renderer.playSkillEffect(effectId, targetPos3D, homePos, {
                level,
                ...(hitCount != null ? { hitCount } : {}),
                gatherOnly: true,
                ...this.skillFxAnchors(attacker, anchorTarget),
            });
        } else {
            await delay(V2_TECH_CHARGE_MS);
        }
    }

    getAttackApproachPos(attacker, target) {
        const home3D = this.getUnitHome3D(attacker);
        const target3D = target.pos3D || this.getUnitHome3D(target);
        const attacker3D = attacker.pos3D || home3D;
        const APPROACH_DIST = 1.4 * BATTLE_VISUAL_SCALE;
        const dx = attacker3D.x - target3D.x;
        const dz = attacker3D.z - target3D.z;
        const len = Math.hypot(dx, dz) || 1;
        return {
            x: target3D.x + (dx / len) * APPROACH_DIST,
            y: 0,
            z: target3D.z + (dz / len) * APPROACH_DIST,
        };
    }

    applyHitResult(attacker, target, opts = {}) {
        const wasAlive = target.alive && getUnitHp(target) > 0;
        const missed = !!opts.missed;

        if (missed) {
            target.evadeShift = 14;
            target.evadeDir = Math.random() > 0.5 ? 1 : -1;
            return { dmg: 0, missed: true, wasAlive, killed: false };
        }

        const hpBefore = getUnitHp(target);
        const dmg = opts.damage;
        target._lastHitHpBefore = opts.hpBefore != null ? Number(opts.hpBefore) : hpBefore;
        target._lastHitDamage = dmg != null ? Number(dmg) : 0;

        if (opts.targetHpAfter != null) {
            setUnitHp(target, opts.targetHpAfter, { deferDeath: opts.deferDeath });
        } else if (dmg != null) {
            applyDamageToUnit(target, dmg, { deferDeath: opts.deferDeath });
        }
        const tutorialMinHp = Number(this.tierInfo?.tutorialEnemyMinHp);
        if (
            this.tierInfo?.tutorialBattle
            && target.side === 'red'
            && Number.isFinite(tutorialMinHp)
            && tutorialMinHp > 0
            && !opts.allowTutorialKill
        ) {
            const hpNow = getUnitHp(target);
            if (hpNow < tutorialMinHp) {
                setUnitHp(target, tutorialMinHp, { deferDeath: opts.deferDeath });
            }
        }
        if (!opts.deferDeath) {
            target.alive = getUnitHp(target) > 0;
        }
        if (dmg > 0 && !opts.skipShake) target.shake = 10;

        const killed = !opts.deferDeath && wasAlive && !target.alive && target.side === 'red';
        if (target.gatherInvincible) {
            target.curHp = target.maxHp;
            if (target.hp !== undefined) target.hp = target.maxHp;
            target.displayHp = target.maxHp;
            target.alive = true;
            return { dmg: dmg || 0, missed: false, wasAlive, killed: false };
        }
        if (killed) {
            this.killLog.push({
                killerId: attacker.id,
                victimId: target.id,
                monsterKey: target.monsterKey,
                victimLevel: target.level ?? 1,
            });
        }
        return { dmg: dmg || 0, missed: false, wasAlive, killed };
    }

    finalizeTargetDeath(attacker, target, opts = {}) {
        target.alive = getUnitHp(target) > 0;
        if (target.displayHp != null) target.displayHp = getUnitHp(target);
        if (!target.alive && target.side === 'red') {
            this.recordClientKillOnMeleeHit(attacker, target);
        }
    }

    resolveHitHpBefore(target, opts = {}) {
        if (opts.hpBefore != null) return Math.max(0, Number(opts.hpBefore) || 0);
        if (target?._lastHitHpBefore != null) return Math.max(0, Number(target._lastHitHpBefore) || 0);
        const damage = Number(opts.damage) || 0;
        if (opts.targetHpAfter != null) {
            return Math.max(0, (Number(opts.targetHpAfter) || 0) + damage);
        }
        return Math.max(0, getUnitHp(target) + damage);
    }

    /** 打飛：沿攻擊衝角 + 隨機偏角，向高飛起（Y），撞方格邊反彈後飛出場 */
    playKnockFlyAnim(victim, attacker) {
        return new Promise(resolve => {
            if (!victim) {
                resolve();
                return;
            }
            const home = this.getUnitHome3D(victim);
            if (!victim.pos3D) victim.pos3D = { ...home };
            victim.pos3D.y = Number(victim.pos3D.y) || 0;

            const aPos = attacker?.pos3D || (attacker ? this.getUnitHome3D(attacker) : home);
            const tPos = victim.pos3D;
            let dx = tPos.x - aPos.x;
            let dz = tPos.z - aPos.z;
            const len = Math.hypot(dx, dz) || 1;
            dx /= len;
            dz /= len;

            // 水平隨機偏角 ±35°，仰角 30°–60° 向高飛起
            const yawJitter = (Math.random() * 2 - 1) * (Math.PI / 180) * 35;
            const cosY = Math.cos(yawJitter);
            const sinY = Math.sin(yawJitter);
            const hx = dx * cosY - dz * sinY;
            const hz = dx * sinY + dz * cosY;
            const elev = (30 + Math.random() * 30) * (Math.PI / 180);
            const speed = 14 + Math.random() * 5;
            let vx = hx * Math.cos(elev) * speed;
            let vz = hz * Math.cos(elev) * speed;
            let vy = Math.sin(elev) * speed;
            const gravity = 18;

            const bounds = this.renderer?.getBattleGridBounceBounds?.() || {
                minX: -9.5, maxX: 9.5, minZ: -5, maxZ: 5,
            };
            let bounces = 0;
            const maxBounces = 3;
            const startTs = performance.now();
            const maxDur = 2800;
            let spin = Number(victim.critSpinAngle) || 0;
            let lastTs = null;

            const step = (ts) => {
                if (lastTs == null) lastTs = ts;
                const dt = Math.min(0.05, (ts - lastTs) / 1000);
                lastTs = ts;
                const elapsed = ts - startTs;

                vy -= gravity * dt;
                victim.pos3D.x += vx * dt;
                victim.pos3D.y += vy * dt;
                victim.pos3D.z += vz * dt;
                if (victim.pos3D.y < 0) {
                    victim.pos3D.y = 0;
                    if (vy < 0) {
                        vy *= -0.55;
                        if (Math.abs(vy) < 1.2) vy = 0;
                    }
                }
                spin += 16 * dt;
                victim.critSpinAngle = spin;

                if (bounces < maxBounces) {
                    if (victim.pos3D.x < bounds.minX) {
                        victim.pos3D.x = bounds.minX;
                        vx = Math.abs(vx);
                        bounces++;
                    } else if (victim.pos3D.x > bounds.maxX) {
                        victim.pos3D.x = bounds.maxX;
                        vx = -Math.abs(vx);
                        bounces++;
                    }
                    if (victim.pos3D.z < bounds.minZ) {
                        victim.pos3D.z = bounds.minZ;
                        vz = Math.abs(vz);
                        bounces++;
                    } else if (victim.pos3D.z > bounds.maxZ) {
                        victim.pos3D.z = bounds.maxZ;
                        vz = -Math.abs(vz);
                        bounces++;
                    }
                } else {
                    const boost = 1 + 2.2 * dt;
                    vx *= boost;
                    vz *= boost;
                }

                const outDist = 7;
                const out = victim.pos3D.x < bounds.minX - outDist
                    || victim.pos3D.x > bounds.maxX + outDist
                    || victim.pos3D.z < bounds.minZ - outDist
                    || victim.pos3D.z > bounds.maxZ + outDist
                    || victim.pos3D.y > 16;
                if (out || elapsed >= maxDur) {
                    resolve();
                    return;
                }
                requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        });
    }

    /** 普通死亡：灰透定格閃爍，向敵方反方向轉 90°，1.5 秒後結束 */
    playNormalDeathAnim(victim, attacker) {
        return new Promise(resolve => {
            if (!victim) {
                resolve();
                return;
            }
            const aPos = attacker?.pos3D || (attacker ? this.getUnitHome3D(attacker) : null);
            const vPos = victim.pos3D || this.getUnitHome3D(victim);
            let tiltSign = aPos ? Math.sign((vPos.x - aPos.x) || 0) : 0;
            if (!tiltSign) tiltSign = victim.side === 'blue' ? -1 : 1;

            victim.isAttacking = false;
            victim.moving = false;
            victim.deathFx = {
                start: performance.now(),
                duration: 1500,
                tiltSign,
                freezeFrame: Math.floor(Date.now() / 333) % 6,
            };
            victim.deathTiltAngle = 0;

            const start = victim.deathFx.start;
            const duration = victim.deathFx.duration;

            const step = (ts) => {
                const t = Math.min(1, (ts - start) / duration);
                const tiltT = t < 0.35 ? 0 : (t - 0.35) / 0.65;
                const ease = tiltT * tiltT;
                victim.deathTiltAngle = tiltSign * (Math.PI / 2) * ease;
                if (t >= 1) {
                    resolve();
                    return;
                }
                requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        });
    }

    /**
     * 致死演出：打飛或普通死亡，與掉落並行。
     * 預設唔阻塞攻擊流程（特效背景播）；主角被打飛仍會等到登出回城。
     */
    async resolveDeathPresentation(attacker, target, opts = {}) {
        if (!target) return { flew: false, died: false };
        if (target.gatherInvincible) {
            this.finalizeTargetDeath(attacker, target, opts);
            return { flew: false, died: false };
        }

        const hp = getUnitHp(target);
        if (hp > 0) {
            this.finalizeTargetDeath(attacker, target, opts);
            return { flew: false, died: false };
        }
        if (target.dying) {
            return { flew: false, died: true };
        }

        const damage = Number(opts.damage != null ? opts.damage : target._lastHitDamage) || 0;
        const hpBefore = this.resolveHitHpBefore(target, opts);
        const shouldFly = applyKnockFlyOnKill(target, { damage, hpBefore });

        target.alive = false;
        target.dying = true;
        if (target.displayHp != null) target.displayHp = 0;

        if (target.side === 'red' && attacker) {
            this.recordClientKillOnMeleeHit(attacker, target);
        }

        const playerKnockFly = shouldFly && this._isLocalPlayerHero(target);
        const mustBlock = playerKnockFly || opts.waitForDeathFx === true;
        const run = () => this._runDeathPresentationBody(attacker, target, { shouldFly });

        if (mustBlock) {
            await run();
        } else {
            run().catch((e) => console.error('[resolveDeathPresentation]', e));
        }

        return { flew: shouldFly, died: true };
    }

    async _runDeathPresentationBody(attacker, target, { shouldFly }) {
        playBattleSfx(shouldFly ? 'knock_fly' : 'death');
        const lootPromise = target.side === 'red'
            ? this.playKillLootVFX(target, attacker).catch(() => {})
            : Promise.resolve();

        if (shouldFly) {
            const aPos = attacker?.pos3D || (attacker ? this.getUnitHome3D(attacker) : null);
            if (aPos && this.renderer?.trigger3DLabelText) {
                this.renderer.trigger3DLabelText(aPos, '擊飛', '#FF6B00', 36);
            }
            await Promise.all([this.playKnockFlyAnim(target, attacker), lootPromise]);
        } else {
            await Promise.all([this.playNormalDeathAnim(target, attacker), lootPromise]);
        }

        target.dying = false;
        target.deathFx = null;
        target.deathTiltAngle = 0;
        target.critSpinAngle = 0;
        target.alive = false;
        if (target.displayHp != null) target.displayHp = 0;

        if (shouldFly && this._isLocalPlayerHero(target)) {
            this.isFinalizingBattle = true;
            this._exitedBattle = true;
            if (typeof window.returnToGameplay === 'function') {
                await window.returnToGameplay();
            } else if (typeof window.returnToLogin === 'function') {
                await window.returnToLogin();
            } else {
                await this.endBattle(false);
            }
        }
    }

    _isLethalHitOpts(target, opts = {}) {
        if (!target || target.gatherInvincible) return false;
        if (getUnitHp(target) <= 0) return true;
        const damage = Number(opts.damage != null ? opts.damage : target._lastHitDamage) || 0;
        const hpBefore = this.resolveHitHpBefore(target, opts);
        if (opts.targetHpAfter != null) return Number(opts.targetHpAfter) <= 0;
        return Math.max(0, hpBefore - damage) <= 0;
    }

    /** 本地操控嘅主角（非教學盟友／隊友嘅角色） */
    _isLocalPlayerHero(unit) {
        if (!unit?.isHero || unit.side !== 'blue' || unit.tutorialAlly) return false;
        return this.isOwnedUnit(unit);
    }

    _willKnockFlyFromOpts(target, opts = {}) {
        if (!target || target.gatherInvincible) return false;
        const damage = Number(opts.damage != null ? opts.damage : target._lastHitDamage) || 0;
        const hpBefore = this.resolveHitHpBefore(target, opts);
        const hpAfter = opts.targetHpAfter != null
            ? Number(opts.targetHpAfter)
            : Math.max(0, hpBefore - damage);
        const alreadyDead = getUnitHp(target) <= 0;
        if (hpAfter > 0 && !alreadyDead) return false;
        return peekKnockFly(target, { damage, hpBefore });
    }

    async animateTargetHpBar(target, toHp, durationMs = 420) {
        const fromHp = target.displayHp ?? getUnitHp(target);
        target.displayHp = fromHp;
        const endHp = Math.max(0, Math.floor(toHp));
        if (fromHp === endHp) {
            target.curHp = endHp;
            if (target.hp !== undefined) target.hp = endHp;
            target.displayHp = endHp;
            return;
        }
        const animMs = Math.max(1, durationMs / getBattlePlaybackSpeed());
        const start = performance.now();
        await new Promise(resolve => {
            const step = (now) => {
                const t = Math.min(1, (now - start) / animMs);
                const eased = t * (2 - t);
                target.displayHp = Math.max(0, Math.round(fromHp + (endHp - fromHp) * eased));
                if (t < 1) requestAnimationFrame(step);
                else {
                    target.displayHp = endHp;
                    target.curHp = endHp;
                    if (target.hp !== undefined) target.hp = endHp;
                    resolve();
                }
            };
            requestAnimationFrame(step);
        });
    }

    playCritHitReact(victim, attacker) {
        return new Promise(resolve => {
            if (!victim || !attacker) {
                resolve();
                return;
            }
            const home = this.getUnitHome3D(victim);
            if (!victim.pos3D) victim.pos3D = { ...home };

            const vPos = victim.pos3D;
            const aPos = attacker.pos3D || this.getUnitHome3D(attacker);
            let dx = vPos.x - aPos.x;
            let dz = vPos.z - aPos.z;
            const len = Math.hypot(dx, dz) || 1;
            dx /= len;
            dz /= len;
            const knockDist = 0.7 * BATTLE_VISUAL_SCALE;
            const backX = home.x + dx * knockDist;
            const backZ = home.z + dz * knockDist;

            const spd = getBattlePlaybackSpeed();
            const phase1 = 550 / spd;
            const phase2 = 350 / spd;
            let startTs = null;

            const anim = (ts) => {
                if (startTs == null) startTs = ts;
                const elapsed = ts - startTs;

                if (elapsed < phase1) {
                    const t = elapsed / phase1;
                    const ease = t * (2 - t);
                    victim.pos3D.x = home.x + (backX - home.x) * ease;
                    victim.pos3D.z = home.z + (backZ - home.z) * ease;
                    victim.critSpinAngle = ease * Math.PI * 4;
                } else if (elapsed < phase1 + phase2) {
                    const t = (elapsed - phase1) / phase2;
                    const ease = t * (2 - t);
                    victim.pos3D.x = backX + (home.x - backX) * ease;
                    victim.pos3D.z = backZ + (home.z - backZ) * ease;
                    victim.critSpinAngle = (1 - ease) * Math.PI * 4;
                } else {
                    victim.pos3D.x = home.x;
                    victim.pos3D.z = home.z;
                    victim.pos3D.y = home.y;
                    victim.critSpinAngle = 0;
                    resolve();
                    return;
                }
                requestAnimationFrame(anim);
            };
            requestAnimationFrame(anim);
        });
    }

    _playMeleeHitSfx(attacker, opts = {}) {
        if (opts.missed) {
            playBattleSfx('miss');
            return;
        }
        if (isComboHitSfxOpts(opts)) playBattleSfx('combo_slash');
        if (isPowerSlashSfxOpts(opts)) playBattleSfx('power_slash');
        const hitId = typeof window.meleeHitSfxId === 'function'
            ? window.meleeHitSfxId(attacker)
            : (typeof window.weaponSfxId === 'function'
                ? window.weaponSfxId(getUnitWeaponClass(attacker))
                : 'pet_attack');
        if (hitId) playBattleSfx(hitId);
        if (opts.isCrit) playBattleSfx('crit');
    }

    async playMeleeHitFx(attacker, target, {
        dmg = 0, missed = false, isCrit = false, extraTargets = null,
        skipWeaponFx = false, skipCritReact = false, skipHitSfx = false,
        skillKey = null, skillKind = null, effectId = null,
        comboHit = false, powerSlash = false, weaponClass: weaponClassOpt = null,
    } = {}) {
        const sfxOpts = {
            missed, isCrit, skillKey, skillKind, effectId, comboHit, powerSlash,
        };
        const playHitSfx = () => {
            if (!skipHitSfx) this._playMeleeHitSfx(attacker, sfxOpts);
        };
        if (!this.renderer) {
            playHitSfx();
            return;
        }
        const targetPos3D = target.pos3D || this.renderer.getSlot3D(target.slotNumber);
        const attackerPos3D = attacker.pos3D || this.getUnitHome3D(attacker);
        const weaponClass = weaponClassOpt || getUnitWeaponClass(attacker);
        // 與連擊相同：每幀用 3D 地圖座標重投影（普攻弓箭對位）
        const anchors = this.skillFxAnchors(attacker, target);

        if (missed) {
            playHitSfx();
            if (target?.dodgeStance) {
                await this.playDodgeStanceEvadeFx(target, attacker);
            } else if (this.renderer.trigger3DMissParticle) {
                this.renderer.trigger3DMissParticle(targetPos3D);
            }
            return;
        }

        if (isCrit) {
            // Crit 跳字同聲效一齊出
            playHitSfx();
            if (this.renderer.trigger3DCritAttack) {
                this.renderer.trigger3DCritAttack(targetPos3D, dmg);
            } else if (this.renderer.trigger3DAttackParticle) {
                this.renderer.trigger3DAttackParticle(targetPos3D, dmg);
            }
            if (this.renderer.trigger3DLabelText) {
                this.renderer.trigger3DLabelText(attackerPos3D, 'Critical', '#FFB300', 38);
            }
            if (!skipWeaponFx && weaponClass && this.renderer.playWeaponHitFx) {
                await this.renderer.playWeaponHitFx(weaponClass, null, null, {
                    amount: 0,
                    extraTargets3D: extraTargets,
                    ...anchors,
                });
            }
            if (!skipCritReact) {
                await this.playCritHitReact(target, attacker);
            }
            return;
        }

        if (!skipWeaponFx && weaponClass && this.renderer.playWeaponHitFx) {
            // 武器命中：聲效跟跳字同一拍（近戰即時；弓箭在起飛時播，仍比全段結束早）
            playHitSfx();
            await this.renderer.playWeaponHitFx(weaponClass, null, null, {
                amount: dmg,
                extraTargets3D: extraTargets,
                ...anchors,
            });
            return;
        }

        // 寵物／徒手：聲效同傷害跳字一齊
        playHitSfx();
        if (this.renderer.trigger3DAttackParticle) {
            this.renderer.trigger3DAttackParticle(targetPos3D, dmg);
        }
    }

    /** 斧：走近停留點（敵人前剩一段距離，再進入跳砍） */
    getAxeLeapApproachPos(attacker, target) {
        const target3D = target.pos3D || this.getUnitHome3D(target);
        const attacker3D = attacker.pos3D || this.getUnitHome3D(attacker);
        const APPROACH_DIST = 2.8 * BATTLE_VISUAL_SCALE;
        const dx = attacker3D.x - target3D.x;
        const dz = attacker3D.z - target3D.z;
        const len = Math.hypot(dx, dz) || 1;
        return {
            x: target3D.x + (dx / len) * APPROACH_DIST,
            y: 0,
            z: target3D.z + (dz / len) * APPROACH_DIST,
        };
    }

    /** 斧：帶 Y 軸拋物線跳（戰鬥場上可見跳起） */
    moveSmooth3DArc(u, target3D, cb, frameCount = 24, jumpHeight = null) {
        if (!u.pos3D) u.pos3D = { ...this.getUnitHome3D(u) };
        const peak = jumpHeight ?? (2.75 * BATTLE_VISUAL_SCALE);
        const startPos = { x: u.pos3D.x, y: u.pos3D.y || 0, z: u.pos3D.z };
        const endY = target3D.y ?? 0;
        const dx = target3D.x - startPos.x;
        const dz = target3D.z - startPos.z;
        const durationMs = Math.max(16, (Number(frameCount) || 24) * (1000 / 60) / getBattlePlaybackSpeed());
        if (isNaN(dx) || isNaN(dz)) { if (cb) cb(); return; }

        const faceLen = Math.hypot(dx, dz) || 1;
        if (faceLen > 0.05) {
            u.facingX = dx / faceLen;
            u.facingZ = dz / faceLen;
        }

        u.moving = true;
        let startTs = null;
        const finish = () => {
            u.pos3D = { x: target3D.x, y: endY, z: target3D.z };
            u.moving = false;
            if (cb) cb();
        };
        if (this._skipPetLadderPlayback) {
            finish();
            return;
        }
        const anim = (ts) => {
            if (this._skipPetLadderPlayback) {
                finish();
                return;
            }
            if (startTs == null) startTs = ts;
            const t = Math.min(1, (ts - startTs) / durationMs);
            // sin 拋物線：中段最高點最明顯
            const arc = Math.sin(t * Math.PI);
            u.pos3D.x = startPos.x + dx * t;
            u.pos3D.z = startPos.z + dz * t;
            u.pos3D.y = startPos.y + (endY - startPos.y) * t + peak * arc;

            if (t < 1) requestAnimationFrame(anim);
            else finish();
        };
        requestAnimationFrame(anim);
    }

    /**
     * 斧移動：
     * - 換目標：走近剩距離 → Y 軸跳砍落到攻擊位
     * - 同目標連擊：原地跳起再砍
     */
    async axeLeapToTarget(attacker, target, { frames = COMBAT_MOVE_FRAMES, sameTarget = false } = {}) {
        if (!attacker?.pos3D) attacker.pos3D = { ...this.getUnitHome3D(attacker) };
        const hopPeak = 2.9 * BATTLE_VISUAL_SCALE;
        const leapPeak = 3.2 * BATTLE_VISUAL_SCALE;

        if (sameTarget) {
            const hopFrames = Math.max(14, Math.floor(frames * 0.42));
            const here = {
                x: attacker.pos3D.x,
                y: 0,
                z: attacker.pos3D.z,
            };
            await new Promise(r => this.moveSmooth3DArc(attacker, here, r, hopFrames, hopPeak));
            return;
        }

        const landPos = this.getAttackApproachPos(attacker, target);
        const approachPos = this.getAxeLeapApproachPos(attacker, target);
        const cur = attacker.pos3D;
        const distToLand = Math.hypot(landPos.x - cur.x, landPos.z - cur.z);
        const distApproachToLand = Math.hypot(landPos.x - approachPos.x, landPos.z - approachPos.z);
        const walkFrames = Math.max(10, Math.floor(frames * 0.55));
        const leapFrames = Math.max(14, Math.floor(frames * 0.38));

        // 已夠近則直接短跳；否則先走到位再跳最後一段
        if (distToLand > distApproachToLand + 0.35 * BATTLE_VISUAL_SCALE) {
            await new Promise(r => this.moveSmooth3D(attacker, approachPos, r, walkFrames));
            if (attacker.pos3D) attacker.pos3D.y = 0;
        }
        await new Promise(r => this.moveSmooth3DArc(attacker, landPos, r, leapFrames, leapPeak));
    }

    /** 槍／強力斬：同一欄最前最多 2 人 */
    resolveSpearStyleTargets(primaryTarget) {
        if (!primaryTarget) return [];
        return getSpearColumnPierceTargets(primaryTarget, this.units);
    }

    async performCounterStrike(counterer, target, opts = {}) {
        if (!counterer || !target) return;

        counterer.isAttacking = true;
        const countererHome = counterer.pos3D
            ? { x: counterer.pos3D.x, y: counterer.pos3D.y, z: counterer.pos3D.z }
            : { ...this.getUnitHome3D(counterer) };
        const countererPos = counterer.pos3D || countererHome;
        const targetPos3D = target.pos3D || this.renderer?.getSlot3D?.(target.slotNumber);
        const stanceLv = counterer.counterStance?.level ?? 1;
        const useRedFx = !!counterer.counterStance;
        const missed = !!opts.missed;
        playBattleSfx(useRedFx ? 'chin_red' : 'chin');

        if (this.renderer?.playCounterGatherEffect) {
            await this.renderer.playCounterGatherEffect(countererPos, {
                theme: useRedFx ? 'red' : 'cyan',
                level: stanceLv,
                ...(useRedFx ? { durationMult: COUNTER_STANCE_GATHER_MULT } : {}),
            });
        }
        if (this.renderer?.trigger3DLabelText) {
            this.renderer.trigger3DLabelText(
                countererPos,
                useRedFx ? '反擊' : 'Counter',
                useRedFx ? '#FF3344' : '#00E5FF',
                34
            );
        }
        if (useRedFx && this.renderer?.trigger3DCounterTint) {
            this.renderer.trigger3DCounterTint();
        }
        await delay(useRedFx ? COUNTER_STANCE_PRE_HIT_MS : 100);

        if (missed) {
            await this.playMeleeHitFx(counterer, target, { missed: true });
            counterer.isAttacking = false;
            await delay(Math.floor(COMBAT_HIT_PAUSE_MS * 0.5));
            return;
        }

        if (useRedFx && targetPos3D) {
            const attackPos = this.getAttackApproachPos(counterer, target);
            await new Promise(resolve => this.moveSmooth3D(counterer, attackPos, resolve, 14));
        }

        if (useRedFx && this.renderer?.playCounterStrikeHit && targetPos3D) {
            await this.renderer.playCounterStrikeHit(targetPos3D, {
                level: stanceLv,
                isCrit: !!opts.isCrit,
            });
        } else if (!useRedFx) {
            await delay(120);
        }

        target.shake = opts.isCrit ? 14 : 10;
        if (useRedFx && this.renderer?.trigger3DCounterTint) {
            this.renderer.trigger3DCounterTint();
        }

        const dmg = opts.damage || 0;

        if (opts.isCrit) {
            await this.playMeleeHitFx(counterer, target, {
                dmg,
                missed: false,
                isCrit: true,
                skipCritReact: this._willKnockFlyFromOpts(target, opts),
            });
        } else if (dmg > 0) {
            if (this.renderer?.trigger3DDamageNumber) {
                this.renderer.trigger3DDamageNumber(targetPos3D, dmg);
            } else {
                await this.playMeleeHitFx(counterer, target, { dmg, missed: false, isCrit: false });
            }
        }

        const hasHpChange = opts.targetHpAfter != null || dmg > 0;
        const lethalHit = this._isLethalHitOpts(target, opts);
        if (hasHpChange) {
            this.applyHitResult(counterer, target, { ...opts, skipShake: true, deferDeath: true });
            if (lethalHit) {
                target.displayHp = getUnitHp(target);
            } else {
                await this.animateTargetHpBar(target, getUnitHp(target), 260);
                await delay(180);
            }
        }

        if (lethalHit) {
            this.resolveDeathPresentation(counterer, target, opts);
        }

        if (useRedFx) {
            await new Promise(resolve => this.moveSmooth3D(counterer, countererHome, resolve, 12));
        }

        counterer.isAttacking = false;
        await delay(useRedFx ? COUNTER_STANCE_POST_HIT_MS : (lethalHit ? COMBAT_KILL_RECOVERY_MS : Math.floor(COMBAT_HIT_PAUSE_MS * 0.35)));
    }

    restoreUnitForCounterAnimation(target, entry) {
        if (!target || entry?.missed) return;
        target.alive = true;
        const dmg = Number(entry.damage) || 0;
        const hpAfter = entry.targetHpAfter;
        if (hpAfter != null && dmg > 0) {
            const hpBefore = Math.max(hpAfter + dmg, hpAfter);
            if (getUnitHp(target) < hpBefore) {
                setUnitHp(target, hpBefore, { deferDeath: true });
            }
            if (target.displayHp == null || target.displayHp < hpBefore) {
                target.displayHp = hpBefore;
            }
        } else if (getUnitHp(target) > 0) {
            if (target.displayHp == null || target.displayHp <= 0) {
                target.displayHp = getUnitHp(target);
            }
        }
    }

    async playCounterChain(chain) {
        if (!Array.isArray(chain) || chain.length === 0) return;
        for (const entry of chain) {
            const counterer = this.findUnit(entry.attackerId);
            const target = this.findUnit(entry.targetId);
            if (!counterer || !target) continue;
            this.restoreUnitForCounterAnimation(target, entry);
            await this.performCounterStrike(counterer, target, entry);
            if (this.checkBattleEnd()) break;
        }
    }

    recordClientKillOnMeleeHit(attacker, defender) {
        if (defender.side === 'red' && !defender.alive) {
            const already = this.killLog.some(k => k.victimId === defender.id);
            if (!already) {
                this.killLog.push({
                    killerId: attacker.id,
                    victimId: defender.id,
                    monsterKey: defender.monsterKey,
                    victimLevel: defender.level ?? 1,
                });
            }
        }
    }

    resolveLocalMeleeHit(attacker, target, options = {}) {
        const onKill = (killer, victim) => this.recordClientKillOnMeleeHit(killer, victim);
        const physicalElementOptions = options.physicalElementOptions || getPhysicalElementOptions(attacker, target);
        return applyMeleePhysicalHit(attacker, target, Math.random, {
            getUnitId: (u) => u.id,
            onKill,
            physicalElementOptions,
            ...options,
        });
    }

    async performSkillMoveHit(attacker, target, opts = {}) {
        if (!attacker || !target) return null;
        // 組隊 timeline 預設傷害：即使本地已標死都要播完段數，唔好吞掉連擊
        // 單人連擊：以 HP 為準（位置保護／deferDeath 可能暫標 !alive）
        const hasPresetHit = opts.damage != null || opts.targetHpAfter != null || opts.allowDeadTarget;
        const hpOk = getUnitHp(target) > 0;
        if (!hasPresetHit && !hpOk) return null;
        if (!hasPresetHit && !opts.comboHit && !target.alive) return null;

        if (opts.weaponClass) attacker.weaponClass = opts.weaponClass;
        const weaponClass = opts.weaponClass || getUnitWeaponClass(attacker);
        const isBow = weaponClass === 'bow' || opts.rangedStay === true;
        const isAxe = weaponClass === 'axe';

        if (!opts.skipCamera) {
            this.playExecutionCameraIfNeeded(attacker, target);
        }

        attacker.combatSlowMove = !isBow;
        attacker.isAttacking = false;

        const moveFrames = opts.fastMove
            ? Math.max(12, Math.floor(COMBAT_MOVE_FRAMES * 0.62))
            : COMBAT_MOVE_FRAMES;

        if (!isBow) {
            if (isAxe) {
                const sameTarget = !!opts.axeSameTarget
                    || (opts.fastMove && attacker._axeComboLastId != null && attacker._axeComboLastId === target.id);
                await this.axeLeapToTarget(attacker, target, { frames: moveFrames, sameTarget });
                attacker._axeComboLastId = target.id;
            } else {
                const attackPos = this.getAttackApproachPos(attacker, target);
                await new Promise(resolve => this.moveSmooth3D(attacker, attackPos, resolve, moveFrames));
            }
        }
        if (!hasPresetHit && getUnitHp(target) <= 0) {
            attacker.isAttacking = false;
            attacker.combatSlowMove = false;
            if (!opts.noReturnHome && !isBow) {
                await this.returnAttackerHome(attacker);
            }
            return null;
        }
        if (!hasPresetHit && !opts.comboHit && !target.alive) {
            attacker.isAttacking = false;
            attacker.combatSlowMove = false;
            if (!opts.noReturnHome && !isBow) {
                await this.returnAttackerHome(attacker);
            }
            return null;
        }

        attacker.isAttacking = true;
        const targetPos3D = target.pos3D || this.renderer.getSlot3D(target.slotNumber);
        const effectId = opts.effectId;
        const isTechnique = effectId?.startsWith('ml_v2_') && !effectId?.includes('magic');

        let hit = opts;
        let hpResolved = false;
        if (opts.damage == null && !this.partyBattle) {
            hit = this.resolveLocalMeleeHit(attacker, target, {
                deferDeath: true,
                deferHpUpdate: true,
                ...(opts.meleeResolve || {}),
            });
            hpResolved = true;
            if (!hit.missed) {
                hit = await this.applyPositionGuardIfNeeded(
                    attacker,
                    { ...hit, target },
                    this._timelineRemainingActions,
                    opts.meleeResolve || null,
                );
                target = hit.target;
            }
            opts = {
                ...opts,
                damage: hit.damage,
                missed: hit.missed,
                isCrit: hit.isCrit,
                counterChain: hit.counterChain,
                targetHpAfter: hit.targetHpAfter,
                targetAlive: hit.targetAlive,
                hpBefore: hit.hpBefore,
            };
        }

        const hitSfxOpts = {
            skillKey: opts.skillKey,
            skillKind: opts.skillKind,
            effectId: opts.effectId || effectId,
            comboHit: !!opts.comboHit,
            powerSlash: !!opts.powerSlash,
        };

        if (opts.missed) {
            this._playMeleeHitSfx(attacker, { missed: true, ...hitSfxOpts });
            target.evadeShift = 14;
            target.evadeDir = Math.random() > 0.5 ? 1 : -1;
            if (this.renderer?.trigger3DMissParticle) {
                this.renderer.trigger3DMissParticle(targetPos3D);
            }
        } else {
            const casterPos3D = attacker.pos3D || this.getUnitHome3D(attacker);
            const techFxScale = (this.renderer.getBattleFxScale?.() ?? 0.56) * 1.32;
            const toHp = opts.targetHpAfter ?? Math.max(0, getUnitHp(target) - (opts.damage || 0));
            let hpBarPromise = Promise.resolve();
            let strikeDamageShown = false;
            let hitSfxPlayed = false;
            const lethalHit = this._isLethalHitOpts(target, opts);

            const playStrikeSfx = () => {
                if (hitSfxPlayed) return;
                hitSfxPlayed = true;
                this._playMeleeHitSfx(attacker, {
                    missed: false,
                    isCrit: !!opts.isCrit,
                    ...hitSfxOpts,
                });
            };

            const showStrikeDamage = () => {
                if (strikeDamageShown || opts.isCrit) return;
                strikeDamageShown = true;
                // 連擊／技能：聲效跟傷害跳字同一幀
                playStrikeSfx();
                if ((opts.damage || 0) > 0) target.shake = 10;
                if ((opts.damage || 0) > 0 && this.renderer?.trigger3DDamageNumber) {
                    // Weapon FX already shows -N for weapon hits; for combo use weapon FX number, skip duplicate
                    if (!weaponClass) this.renderer.trigger3DDamageNumber(targetPos3D, opts.damage);
                }
                if ((opts.damage || 0) > 0 || opts.targetHpAfter != null) {
                    if (lethalHit) {
                        target.displayHp = toHp;
                    } else {
                        hpBarPromise = this.animateTargetHpBar(target, toHp);
                    }
                }
            };

            if (!hpResolved && (opts.damage != null || opts.targetHpAfter != null)) {
                this.applyHitResult(attacker, target, { ...opts, skipShake: opts.isCrit, deferDeath: true });
            }

            const playWeaponLayer = async () => {
                if (!weaponClass || !this.renderer?.playWeaponHitFx) return;
                // 與普攻相同：只用 live resolve（唔鎖死開火瞬間嘅靜態螢幕座標）
                await this.renderer.playWeaponHitFx(weaponClass, null, null, {
                    amount: opts.isCrit ? 0 : (opts.damage || 0),
                    ...this.skillFxAnchors(attacker, target),
                });
            };

            if (isTechnique && effectId && this.renderer?.playSkillEffect) {
                // Stack weapon FX with skill strike frame
                const weaponPromise = playWeaponLayer();
                await this.renderer.playSkillEffect(effectId, targetPos3D, casterPos3D, {
                    level: opts.level ?? 1,
                    hitCount: opts.hitCount ?? 1,
                    skipTechCharge: true,
                    strikeOnly: true,
                    fxScale: techFxScale,
                    onStrike: showStrikeDamage,
                    ...this.skillFxAnchors(attacker, target),
                });
                await weaponPromise;
            } else if (weaponClass) {
                playStrikeSfx();
                await playWeaponLayer();
                showStrikeDamage();
            } else if (!opts.isCrit && (opts.damage || 0) > 0) {
                target.shake = 10;
            }

            if (opts.isCrit) {
                await this.playMeleeHitFx(attacker, target, {
                    dmg: opts.damage || 0,
                    missed: false,
                    isCrit: true,
                    skipWeaponFx: true,
                    skipCritReact: this._willKnockFlyFromOpts(target, opts),
                    skipHitSfx: hitSfxPlayed,
                    ...hitSfxOpts,
                });
                if (!hitSfxPlayed) hitSfxPlayed = true;
                if ((opts.damage || 0) > 0 || opts.targetHpAfter != null) {
                    if (lethalHit) {
                        target.displayHp = toHp;
                    } else {
                        hpBarPromise = this.animateTargetHpBar(target, toHp);
                    }
                }
            } else {
                if (!hitSfxPlayed) playStrikeSfx();
                if ((opts.damage || 0) > 0) {
                    if (!strikeDamageShown) showStrikeDamage();
                    if (!lethalHit) await delay(180);
                } else if (opts.targetHpAfter != null) {
                    if (lethalHit) {
                        target.displayHp = toHp;
                    } else {
                        hpBarPromise = this.animateTargetHpBar(target, toHp);
                    }
                }
            }

            if (hpResolved && opts.targetHpAfter != null) {
                if (opts.hpBefore != null) target._lastHitHpBefore = opts.hpBefore;
                target._lastHitDamage = Number(opts.damage) || 0;
                setUnitHp(target, opts.targetHpAfter, { deferDeath: true });
            }
            if (!lethalHit) await hpBarPromise;
            if (lethalHit) {
                this.resolveDeathPresentation(attacker, target, opts);
            }
        }

        await this.playCounterChain(opts.counterChain || []);

        if (!opts.noReturnHome && !isBow) {
            const killed = this._isLethalHitOpts(target, opts);
            await delay(killed ? COMBAT_KILL_RECOVERY_MS : COMBAT_HIT_PAUSE_MS);
            await this.returnAttackerHome(attacker);
        }
        // 連擊最後一擊返家後必須清旗標，否則會卡喺攻擊姿勢（企定定）
        attacker.isAttacking = false;
        attacker.combatSlowMove = false;
        return { target };
    }

    performAttackSmooth(attacker, target, opts = {}) {
        return new Promise(async (resolve, reject) => {
            if (!attacker || !target) return reject("攻擊動畫的單位資訊不完整");

            if (opts.weaponClass) attacker.weaponClass = opts.weaponClass;
            const weaponClass = opts.weaponClass || getUnitWeaponClass(attacker);
            const isBow = weaponClass === 'bow' || opts.rangedStay === true;
            const isAxe = weaponClass === 'axe';
            const isSpear = weaponClass === 'spear' || opts.spearPierce === true;
            const usePierce = isSpear || opts.forcePierceTargets;

            attacker.combatSlowMove = !isBow;
            attacker.isAttacking = false;

            if (!opts.skipCamera) {
                this.playExecutionCameraIfNeeded(attacker, target);
            }

            try {
                if (!isBow) {
                    if (isAxe) {
                        await this.axeLeapToTarget(attacker, target, {
                            frames: COMBAT_MOVE_FRAMES,
                            sameTarget: false,
                        });
                        attacker._axeComboLastId = target.id;
                    } else {
                        const attackPos = this.getAttackApproachPos(attacker, target);
                        await new Promise(r => this.moveSmooth3D(attacker, attackPos, r, COMBAT_MOVE_FRAMES));
                    }
                }

                attacker.isAttacking = true;

                // Spear / power-slash pierce: resolve all targets together
                let pierceTargets = [target];
                if (usePierce && opts.damage == null && !opts.pierceHits) {
                    pierceTargets = this.resolveSpearStyleTargets(target);
                    if (!pierceTargets.length) pierceTargets = [target];
                }

                const resolveOne = (t, preset) => {
                    if (preset) {
                        return {
                            target: t,
                            damage: preset.damage,
                            missed: !!preset.missed,
                            isCrit: !!preset.isCrit,
                            counterChain: preset.counterChain || [],
                            targetHpAfter: preset.targetHpAfter,
                            targetAlive: preset.targetAlive,
                        };
                    }
                    const perTarget = typeof opts.meleeResolveForTarget === 'function'
                        ? opts.meleeResolveForTarget(t)
                        : (opts.meleeResolve || {});
                    return {
                        target: t,
                        ...this.resolveLocalMeleeHit(attacker, t, {
                            rollHit: () => rollPhysicalHit(attacker, t, Math.random, !!opts.isMagic),
                            deferDeath: true,
                            deferHpUpdate: true,
                            ...perTarget,
                        }),
                    };
                };

                let hits;
                if (opts.pierceHits?.length) {
                    const primary = resolveOne(target, {
                        damage: opts.damage,
                        missed: opts.missed,
                        isCrit: opts.isCrit,
                        counterChain: opts.counterChain || [],
                        targetHpAfter: opts.targetHpAfter,
                        targetAlive: opts.targetAlive,
                    });
                    const extras = opts.pierceHits.map((ph) => resolveOne(
                        this.units.find(u => u.id === ph.targetId || u.unitId === ph.targetId) || target,
                        ph,
                    )).filter(h => h.target && h.target !== primary.target);
                    hits = [primary, ...extras];
                } else if (opts.damage != null) {
                    hits = [resolveOne(target, opts)];
                } else if (usePierce && pierceTargets.length > 1) {
                    hits = pierceTargets.map((t, i) => {
                        const h = resolveOne(t, null);
                        // Counter only from primary (first / original target)
                        if (i > 0) h.counterChain = [];
                        return h;
                    });
                    // Prefer counter on the clicked/primary target if present
                    const primaryIdx = hits.findIndex(h => h.target === target || h.target?.id === target.id);
                    if (primaryIdx > 0) {
                        hits.forEach((h, i) => { if (i !== primaryIdx) h.counterChain = []; });
                    } else {
                        hits.forEach((h, i) => { if (i > 0) h.counterChain = []; });
                    }
                } else {
                    hits = [resolveOne(target, null)];
                }

                // 位置保護：命中後、扣血前攔截換位（閃避 miss 不觸發）
                // 槍刺穿：只保護前排（pierceTargets[0]／hits[0]），後排不佔保護次數
                if (opts.damage == null && !this.partyBattle) {
                    const rem = this._timelineRemainingActions || null;
                    const spearFrontOnly = usePierce && isSpearWeapon(attacker) && hits.length > 1;
                    for (let hi = 0; hi < hits.length; hi++) {
                        if (hits[hi].missed) continue;
                        if (spearFrontOnly && hi > 0) continue;
                        hits[hi] = await this.applyPositionGuardIfNeeded(attacker, hits[hi], rem);
                    }
                }

                const primaryHit = hits.find(h => h.target === target || h.protected) || hits[0];

                for (const h of hits) {
                    if (h.missed) {
                        h.target.evadeShift = 14;
                        h.target.evadeDir = Math.random() > 0.5 ? 1 : -1;
                    } else if (opts.damage != null) {
                        this.applyHitResult(attacker, h.target, {
                            damage: h.damage,
                            missed: false,
                            targetHpAfter: h.targetHpAfter,
                            hpBefore: h.hpBefore,
                            skipShake: h.isCrit,
                            deferDeath: true,
                        });
                    } else if (h.damage > 0 && !h.isCrit) {
                        h.target.shake = 10;
                    }
                }

                if (!opts.skipAttackFx && this.renderer) {
                    const extras = hits
                        .filter(h => h !== primaryHit && !h.missed && (h.damage || 0) > 0)
                        .map(h => ({
                            pos3D: h.target.pos3D || this.renderer.getSlot3D(h.target.slotNumber),
                            amount: h.isCrit ? 0 : (h.damage || 0),
                        }));
                    await this.playMeleeHitFx(attacker, primaryHit.target, {
                        dmg: primaryHit.isCrit ? (primaryHit.damage || 0) : (primaryHit.damage || 0),
                        missed: primaryHit.missed,
                        isCrit: primaryHit.isCrit,
                        extraTargets: extras.length ? extras : null,
                        skipCritReact: this._willKnockFlyFromOpts(primaryHit.target, primaryHit),
                        skillKey: opts.skillKey,
                        skillKind: opts.skillKind,
                        effectId: opts.effectId,
                        comboHit: !!opts.comboHit,
                        powerSlash: !!opts.powerSlash,
                        weaponClass,
                    });
                    // Secondary non-crit numbers already in weapon FX for spear; for crit secondaries show numbers
                    for (const h of hits) {
                        if (h === primaryHit || h.missed) continue;
                        if (h.isCrit && this.renderer.trigger3DCritAttack) {
                            const p = h.target.pos3D || this.renderer.getSlot3D(h.target.slotNumber);
                            this.renderer.trigger3DCritAttack(p, h.damage || 0);
                        } else if (h.isCrit && this.renderer.trigger3DDamageNumber) {
                            const p = h.target.pos3D || this.renderer.getSlot3D(h.target.slotNumber);
                            this.renderer.trigger3DDamageNumber(p, h.damage || 0);
                        }
                    }
                }

                const hpAnims = [];
                let anyLethal = false;
                for (const h of hits) {
                    if (!h.missed && h.targetHpAfter != null && opts.damage == null) {
                        if (h.hpBefore != null) h.target._lastHitHpBefore = h.hpBefore;
                        h.target._lastHitDamage = Number(h.damage) || 0;
                        setUnitHp(h.target, h.targetHpAfter, { deferDeath: true });
                        const lethal = this._isLethalHitOpts(h.target, h);
                        if (lethal) {
                            anyLethal = true;
                            h.target.displayHp = h.targetHpAfter;
                        } else {
                            hpAnims.push(this.animateTargetHpBar(h.target, h.targetHpAfter, 260));
                        }
                    }
                }
                if (hpAnims.length) await Promise.all(hpAnims);

                for (const h of hits) {
                    if (!h.missed && this._isLethalHitOpts(h.target, h)) {
                        this.resolveDeathPresentation(attacker, h.target, h);
                    }
                }

                await this.playCounterChain(primaryHit.counterChain || []);

                const finishReturn = () => {
                    if (opts.noReturnHome || isBow) {
                        attacker.isAttacking = false;
                        attacker.combatSlowMove = false;
                        resolve();
                        return;
                    }
                    attacker.isAttacking = false;
                    this.returnAttackerHome(attacker).then(() => {
                        attacker.combatSlowMove = false;
                        resolve();
                    });
                };

                await delay(anyLethal ? COMBAT_KILL_RECOVERY_MS : COMBAT_HIT_PAUSE_MS);
                finishReturn();
            } catch (err) {
                attacker.isAttacking = false;
                attacker.combatSlowMove = false;
                try { await this.ensureAttackerHome(attacker); } catch (_) { /* ignore */ }
                reject(err);
            }
        });
    }

    performSkillSmooth(attacker, target, opts = {}) {
        return new Promise((resolve, reject) => {
            if (!attacker || !target) return reject('技能目標不完整');
            const targetPos3D = target.pos3D || this.renderer.getSlot3D(target.slotNumber);
            const effectId = opts.effectId || opts.skillKey;
            const casterPos3D = attacker.pos3D || this.getUnitHome3D(attacker);
            const isV2Magic = effectId?.startsWith('ml_v2_magic_') || effectId === 'ml_heal_all';
            if (isV2Magic) this.beginV2ChargeCamera();
            this.playExecutionCameraIfNeeded(attacker, target, 0);

            const applyHitDamage = () => {
                if (opts.targetHpAfter != null) {
                    setUnitHp(target, opts.targetHpAfter, { deferDeath: true });
                } else if (opts.damage != null && !opts.missed) {
                    applyDamageToUnit(target, opts.damage, { deferDeath: true });
                    if (opts.damage > 0) target.shake = 10;
                } else if (opts.healAmount != null) {
                    setUnitHp(target, Math.min(target.maxHp, getUnitHp(target) + opts.healAmount));
                }
            };

            const finalizeTargetAlive = () => {
                target.alive = getUnitHp(target) > 0;
            };

            const afterFx = () => {
                attacker.isAttacking = false;
                resolve();
            };

            const playFx = async () => {
                if (opts.missed) {
                    afterFx();
                    return;
                }
                const fxAnchors = this.skillFxAnchors(attacker, target);
                const isHealFx = effectId === 'ml_heal_all' || opts.skillKey === 'ml_recover';
                const healFxScale = isHealFx
                    ? (this.renderer.getBattleFxScale?.() ?? 0.56) * computeRecoverFxScale(opts.level ?? 1)
                    : undefined;
                try {
                    if (effectId && this.renderer?.playSkillEffect) {
                        const fxOpts = {
                            level: opts.level ?? 1,
                            hitCount: opts.hitCount,
                            advantage: !!opts.advantage,
                            ...fxAnchors,
                            ...(healFxScale != null ? { fxScale: healFxScale } : {}),
                        };
                        if (isV2Magic) {
                            playMagicChantAndImpactSfx(
                                opts.attackElement || opts.element,
                                effectId,
                                opts.skillKey,
                                { impactOnly: !!opts.magicImpactOnly },
                            );
                            this.renderer.playSkillEffect(effectId, targetPos3D, casterPos3D, {
                                ...fxOpts,
                                fireAndForget: true,
                            });
                            await delay(getV2MagicImpactMs(effectId));
                        } else {
                            await this.renderer.playSkillEffect(effectId, targetPos3D, casterPos3D, fxOpts);
                        }
                    }
                    const wasAlive = target.alive && getUnitHp(target) > 0;
                    const hpBeforeHit = getUnitHp(target);
                    applyHitDamage();
                    const isHeal = opts.healAmount != null
                        || (opts.targetHpAfter != null && !opts.damage);
                    if (isHeal) {
                        await this.animateTargetHpBar(target, getUnitHp(target), 360);
                    }
                    if (!opts.missed && opts.damage > 0) {
                        target._lastHitHpBefore = opts.hpBefore != null ? opts.hpBefore : hpBeforeHit;
                        target._lastHitDamage = Number(opts.damage) || 0;
                    }
                    if (opts.healAmount) {
                        if (this.renderer.trigger3DHealParticle) {
                            this.renderer.trigger3DHealParticle(fxAnchors.resolveTarget(), opts.healAmount);
                        } else {
                            this.renderer.trigger3DAttackParticle(fxAnchors.resolveTarget(), opts.healAmount);
                        }
                    } else if (opts.damage > 0) {
                        if (isV2Magic && this.renderer.trigger3DDamageNumber) {
                            this.renderer.trigger3DDamageNumber(fxAnchors.resolveTarget(), opts.damage);
                        } else {
                            this.renderer.trigger3DAttackParticle(fxAnchors.resolveTarget(), opts.damage);
                        }
                    }
                    if (!opts.missed && wasAlive && getUnitHp(target) <= 0) {
                        this.resolveDeathPresentation(attacker, target, {
                            ...opts,
                            hpBefore: target._lastHitHpBefore ?? hpBeforeHit,
                            damage: opts.damage,
                        });
                    } else {
                        finalizeTargetAlive();
                    }
                } catch (e) {
                    console.error('[performSkillSmooth]', e);
                }
                afterFx();
            };

            attacker.isAttacking = true;
            playFx();
        });
    }

    consumeLocalBattleItem(itemId) {
        const inv = window.playerInventory || [];
        for (let i = 0; i < inv.length; i++) {
            const row = inv[i];
            if (!row || Number(row.id) !== Number(itemId) || Number(row.count) <= 0) continue;
            row.count = Math.max(0, Number(row.count) - 1);
            if (row.count <= 0) inv[i] = null;
            if (typeof window.BookSystem?.drawIcons === 'function') {
                try { window.BookSystem.drawIcons(); } catch (_) { /* ignore */ }
            }
            return true;
        }
        return false;
    }

    /** 單人戰：先扣伺服器背包，再同步本地（封印成功／失敗都要扣） */
    async persistSoloBattleItemConsume(itemId) {
        try {
            const localData = JSON.parse(localStorage.getItem('game_user_data') || '{}');
            const charId = localData.char_id || localData.id;
            const username = localData.username || getBattleUsername() || null;
            if (!charId || !username || itemId == null) return false;
            const res = await fetch('https://molai.mycloudnas.com:3001/battle-consume-item', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ charId, username, itemId: Number(itemId) }),
            });
            const data = await res.json();
            if (!data?.success) {
                console.warn('[Battle] solo item consume failed:', data?.message);
                return false;
            }
            return true;
        } catch (err) {
            console.warn('[Battle] solo item consume error:', err);
            return false;
        }
    }

    isBattleCaptureItem(cmd = {}) {
        if (cmd.itemKind === 'capture') return true;
        const info = typeof window.getItemInfo === 'function'
            ? window.getItemInfo(String(cmd.itemId))
            : null;
        return info?.type === 'capture_ball';
    }

    animateCaptureShrink(target, durationMs = 2000) {
        return new Promise((resolve) => {
            if (!target) {
                resolve();
                return;
            }
            const start = performance.now();
            target._captureVisualScale = 1;
            const tick = (now) => {
                const t = Math.min(1, (now - start) / durationMs);
                // ease-in: 後半加速縮小
                const eased = t * t;
                target._captureVisualScale = Math.max(0, 1 - eased);
                if (t < 1) {
                    requestAnimationFrame(tick);
                } else {
                    target._captureVisualScale = 0;
                    resolve();
                }
            };
            requestAnimationFrame(tick);
        });
    }

    restoreCaptureVisual(target) {
        if (!target) return;
        delete target._captureVisualScale;
    }

    computeCaptureRateForLocal(itemLevel, target) {
        const sealTier = getSealTargetTier(target?.monsterKey);
        if (sealTier == null) return 0;
        const maxHp = Math.max(1, Number(target?.maxHp || 1));
        const hp = Math.max(0, Number(target?.curHp ?? target?.hp ?? maxHp));
        const lostHpPct = ((maxHp - hp) / maxHp) * 100;
        let rate = 5 + lostHpPct * 0.45;
        const ballLv = Math.max(1, Number(itemLevel || 1));
        if (ballLv < sealTier) {
            rate = rate / (2 ** (sealTier - ballLv));
        } else if (ballLv > sealTier) {
            rate += (ballLv - sealTier) * 10;
        }
        return Math.max(1, Math.min(95, rate));
    }

    async persistSoloCapturedPet(target) {
        try {
            const localData = JSON.parse(localStorage.getItem('game_user_data') || '{}');
            const charId = localData.char_id || localData.id;
            const username = localData.username || getBattleUsername() || null;
            if (!charId || !target?.monsterKey) return null;
            const res = await fetch('https://molai.mycloudnas.com:3001/battle-capture-pet', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    charId,
                    username,
                    monsterKey: target.monsterKey,
                    name: target.name,
                    level: target.level || 1,
                    hp: Math.max(1, Number(target._captureSnapHp ?? getUnitHp(target)) || 1),
                    mp: Math.max(0, Number(target._captureSnapMp ?? getUnitMp(target)) || 0),
                    maxHp: target.maxHp,
                    maxMp: target.maxMp || 0,
                    scale: target.renderScale ?? target.scale,
                    skin: target.skin ?? null,
                    attributes: target.attributes || null,
                    skills: target.skills || null,
                    bp: target.bp || null,
                    ai_commands: Array.isArray(target.ai_commands) ? target.ai_commands : null,
                }),
            });
            const data = await res.json();
            if (!data?.success) {
                console.warn('[Battle] solo capture persist failed:', data?.message);
                return null;
            }
            return data.pet || null;
        } catch (err) {
            console.warn('[Battle] solo capture persist error:', err);
            return null;
        }
    }

    async performBattleItemSmooth(attacker, target, cmd = {}) {
        if (!attacker || !target) return;
        const itemInfo = typeof window.getItemInfo === 'function'
            ? window.getItemInfo(String(cmd.itemId))
            : null;
        const effect = itemInfo?.effect || {};
        const itemKind = cmd.itemKind
            || (itemInfo?.type === 'capture_ball' ? 'capture' : ((effect.hp || 0) > 0 ? 'hp' : ((effect.mp || 0) > 0 ? 'mp' : '')));
        const targetPos3D = target.pos3D || this.renderer.getSlot3D(target.slotNumber);
        const casterPos3D = attacker.pos3D || this.getUnitHome3D(attacker);

        if (itemKind === 'hp') {
            const healAmount = Number(cmd.healAmount ?? effect.hp ?? 0);
            await this.renderer.playSkillEffect('ml_item_heal_red', targetPos3D, casterPos3D, { level: 1 });
            if (healAmount > 0) {
                const nextHp = cmd.targetHpAfter ?? Math.min(target.maxHp, getUnitHp(target) + healAmount);
                setUnitHp(target, nextHp);
                await this.animateTargetHpBar(target, nextHp, 360);
                this.renderer.trigger3DLabelText(targetPos3D, `+${healAmount} HP`, '#ff4d4d', 34);
            }
            return;
        }

        if (itemKind === 'mp') {
            const mpAmount = Number(cmd.mpAmount ?? effect.mp ?? 0);
            await this.renderer.playSkillEffect('ml_item_heal_blue', targetPos3D, casterPos3D, { level: 1 });
            if (mpAmount > 0) {
                const nextMp = cmd.targetMpAfter ?? Math.min(Number(target.maxMp || 0), getUnitMp(target) + mpAmount);
                setUnitMp(target, nextMp);
                this.renderer.trigger3DLabelText(targetPos3D, `+${mpAmount} MP`, '#33aaff', 34);
            }
            return;
        }

        if (itemKind === 'capture') {
            const sealTier = getSealTargetTier(target.monsterKey);
            const roll = Number(cmd.captureRoll ?? (Math.random() * 100));
            const rate = Number(cmd.captureRate ?? this.computeCaptureRateForLocal(cmd.captureBallLevel, target));
            const success = cmd.captureSuccess != null
                ? !!cmd.captureSuccess
                : (sealTier != null && roll < rate);
            const captureFxOpts = { level: cmd.captureBallLevel || 1, projectGround: true };
            await this.renderer.playSkillEffect('capture_throw', targetPos3D, casterPos3D, captureFxOpts);
            const shrinkPromise = this.animateCaptureShrink(target, 2000);
            const suctionPromise = this.renderer.playSkillEffect(
                'capture_suction', targetPos3D, casterPos3D, captureFxOpts,
            );
            await Promise.all([shrinkPromise, suctionPromise]);
            if (success) {
                const snapHp = Math.max(1, getUnitHp(target) || 1);
                const snapMp = Math.max(0, getUnitMp(target) || 0);
                setUnitHp(target, 0);
                target.alive = false;
                target._captureVisualScale = 0;
                this.renderer.trigger3DLabelText(targetPos3D, 'successful', '#7CFF7C', 38);
                if (!Array.isArray(this.capturedPetsThisBattle)) this.capturedPetsThisBattle = [];
                this.capturedPetsThisBattle.push({
                    name: target.name || target.monsterKey || '寵物',
                    monsterKey: target.monsterKey || '',
                });
                const persistLocal = !this.partyBattle
                    && (cmd.captureSuccess == null || this.tierInfo?.tutorialBattle);
                if (persistLocal) {
                    target._captureSnapHp = snapHp;
                    target._captureSnapMp = snapMp;
                    await this.persistSoloCapturedPet(target);
                }
                if (this.tierInfo?.tutorialBattle && attacker) {
                    this.killLog.push({
                        killerId: attacker.id,
                        victimId: target.id,
                        monsterKey: target.monsterKey,
                        victimLevel: target.level ?? 1,
                    });
                }
            } else {
                this.restoreCaptureVisual(target);
                this.renderer.trigger3DLabelText(targetPos3D, 'fail', '#FF6B6B', 38);
            }
        }
    }

    pickRandomEnemy(attacker) {
        const enemies = this.units.filter(u => u.side !== attacker.side && u.alive && getUnitHp(u) > 0);
        if (!enemies.length) return null;
        const picked = pickAttackTarget(
            this._unitForRules(attacker),
            enemies.map(u => this._unitForRules(u)),
            this._unitsForRules(),
        );
        if (!picked) return null;
        return this.findUnit(picked.unitId);
    }

    /** 進攻目標已死時轉火（連擊以外）；原目標仍存活則照舊含擋位 */
    retargetOffensiveIfDead(attacker, target, skillMeta = null) {
        if (target?.alive && getUnitHp(target) > 0) {
            return this.resolveSkillTarget(attacker, target, skillMeta);
        }
        const alt = this.pickRandomEnemy(attacker);
        if (!alt) return null;
        return this.resolveSkillTarget(attacker, alt, skillMeta);
    }

    resolveSkillTarget(attacker, target, skillMeta = null) {
        if (!target) return null;
        if (!skillBypassesFrontBlock(skillMeta) && this.isTargetBlocked(target, attacker)) {
            const blocker = this.findBlocker(target, attacker);
            if (blocker) return blocker;
        }
        return target;
    }

    resolveV2ComboHitTarget(attacker, hitIndex, initialTargetId, meta, lockedTarget = null) {
        // 後續段：鎖住上一刀實際目標（保護後即保護者）；以 HP 為準（deferDeath 可能暫標 !alive）
        if (hitIndex > 0 && lockedTarget && getUnitHp(lockedTarget) > 0) {
            return lockedTarget;
        }
        if (hitIndex > 0) {
            const alt = this.pickRandomEnemy(attacker);
            if (alt && getUnitHp(alt) > 0) {
                const resolvedAlt = this.resolveSkillTarget(attacker, alt, meta);
                if (resolvedAlt && getUnitHp(resolvedAlt) > 0) return resolvedAlt;
            }
            return null;
        }
        let target = null;
        if (initialTargetId) {
            const specified = this.findUnit(initialTargetId);
            if (specified && getUnitHp(specified) > 0) {
                target = this.resolveSkillTarget(attacker, specified, meta);
            }
        }
        if (!target || getUnitHp(target) <= 0) {
            target = this.pickRandomEnemy(attacker);
            if (target) target = this.resolveSkillTarget(attacker, target, meta);
        }
        return target && getUnitHp(target) > 0 ? target : null;
    }

    async performV2ComboSmooth(attacker, level, meta, initialTargetId = null) {
        const hits = computeV2ComboHitCount(level);
        const effectId = meta.effectId || 'ml_v2_combo';
        attacker.isAttacking = true;

        const firstTarget = this.resolveV2ComboHitTarget(attacker, 0, initialTargetId, meta);
        if (!firstTarget) {
            attacker.isAttacking = false;
            await this.ensureAttackerHome(attacker);
            return;
        }

        let lockedTarget = firstTarget;
        attacker._axeComboLastId = null;

        this.playExecutionCameraIfNeeded(attacker, firstTarget, 0);
        await this.playTechChargeAtHome(attacker, firstTarget, effectId, level);

        try {
            for (let i = 0; i < hits; i++) {
                if (!attacker.alive || getUnitHp(attacker) <= 0) break;
                const target = this.resolveV2ComboHitTarget(attacker, i, initialTargetId, meta, lockedTarget);
                // 冇任何可打目標先斷；唔因 !alive 暫標／換位 cut 連擊
                if (!target || getUnitHp(target) <= 0) break;
                const axeSameTarget = i > 0 && lockedTarget && lockedTarget.id === target.id;
                const isLastHit = i >= hits - 1;
                let hitResult = null;
                try {
                    hitResult = await this.performSkillMoveHit(attacker, target, {
                        effectId,
                        skillKey: meta.skillKey || 'ml_v2_combo',
                        skillKind: 'v2_combo',
                        comboHit: true,
                        level,
                        hitCount: 1,
                        skipCamera: i > 0,
                        fastMove: i > 0,
                        axeSameTarget,
                        noReturnHome: !isLastHit,
                        deferFinalize: false,
                        allowDeadTarget: true,
                        meleeResolve: {
                            rollHit: () => rollPhysicalHit(attacker, target, Math.random),
                            computeHitDamage: () => computeV2ComboHitDamageWithCrit(
                                attacker, target, level, Math.random, getPhysicalElementOptions(attacker, target)
                            ),
                            computeHitDamageFor: (prot) => computeV2ComboHitDamageWithCrit(
                                attacker, prot, level, Math.random, getPhysicalElementOptions(attacker, prot)
                            ),
                            physicalElementOptions: getPhysicalElementOptions(attacker, target),
                        },
                        advantage: hasPhysicalAdvantage(attacker, target),
                    });
                } catch (err) {
                    console.error('[performV2ComboSmooth hit]', err);
                    // 單段失敗唔吞剩低段數；清鎖若目標已死再試下一段
                    if (lockedTarget && getUnitHp(lockedTarget) <= 0) lockedTarget = null;
                    continue;
                }
                // 鎖住實際食刀者（含位置保護後嘅保護者）；保護後即使暫標死都保留鎖（HP>0）
                if (hitResult?.target && getUnitHp(hitResult.target) > 0) {
                    lockedTarget = hitResult.target;
                } else if (target && getUnitHp(target) > 0) {
                    lockedTarget = target;
                } else if (lockedTarget && getUnitHp(lockedTarget) <= 0) {
                    lockedTarget = null;
                }
            }
        } finally {
            this.units.forEach(u => syncUnitAliveFromHp(u));
            // 連擊提早中斷（保護後目標死／無目標／throw）時中間段可能 noReturnHome，必須補返家
            await this.ensureAttackerHome(attacker);
            attacker.isAttacking = false;
        }
        if (this.checkBattleEnd()) return;
    }

    async performV2QiBulletHit(attacker, target, level, meta, opts = {}) {
        if (!target?.alive || getUnitHp(target) <= 0) return;
        const effectId = meta.effectId || 'ml_v2_qi_bullet';
        const targetPos3D = target.pos3D || this.renderer.getSlot3D(target.slotNumber);
        const casterPos3D = attacker.pos3D || this.getUnitHome3D(attacker);
        const techFxScale = (this.renderer.getBattleFxScale?.() ?? 0.56) * 1.32;
        const physOpts = getPhysicalElementOptions(attacker, target);

        let hit = opts;
        let hpResolved = false;
        if (opts.damage == null && !this.partyBattle) {
            hit = applyMeleePhysicalHit(attacker, target, Math.random, {
                getUnitId: (u) => u.id,
                onKill: (killer, victim) => this.recordClientKillOnMeleeHit(killer, victim),
                physicalElementOptions: physOpts,
                computeHitDamage: () => computeQiBulletDamageWithCrit(attacker, target, Math.random, physOpts),
                deferDeath: true,
                deferHpUpdate: true,
                skipCounter: true, // 氣功彈屬遠攻，不可被反擊
            });
            hpResolved = true;
            hit = {
                ...opts,
                damage: hit.damage,
                missed: hit.missed,
                isCrit: hit.isCrit,
                counterChain: hit.counterChain,
                targetHpAfter: hit.targetHpAfter,
                targetAlive: hit.targetAlive,
                hpBefore: hit.hpBefore,
            };
        }

        if (opts.skipCamera !== true) {
            this.playExecutionCameraIfNeeded(attacker, target, 0);
        }

        attacker.isAttacking = true;
        const toHp = hit.targetHpAfter ?? Math.max(0, getUnitHp(target) - (hit.damage || 0));
        let hpBarPromise = Promise.resolve();
        let strikeDamageShown = false;
        const lethalHit = this._isLethalHitOpts(target, hit);

        const showStrikeDamage = () => {
            if (strikeDamageShown || hit.isCrit) return;
            strikeDamageShown = true;
            if ((hit.damage || 0) > 0) target.shake = 10;
            if ((hit.damage || 0) > 0) {
                if (this.renderer?.trigger3DDamageNumber) {
                    this.renderer.trigger3DDamageNumber(targetPos3D, hit.damage);
                } else if (this.renderer?.trigger3DAttackParticle) {
                    this.renderer.trigger3DAttackParticle(targetPos3D, hit.damage);
                }
            }
            if ((hit.damage || 0) > 0 || hit.targetHpAfter != null) {
                if (lethalHit) {
                    target.displayHp = toHp;
                } else {
                    hpBarPromise = this.animateTargetHpBar(target, toHp);
                }
            }
        };

        if (hit.missed) {
            target.evadeShift = 14;
            target.evadeDir = Math.random() > 0.5 ? 1 : -1;
            if (this.renderer?.trigger3DMissParticle) {
                this.renderer.trigger3DMissParticle(targetPos3D);
            }
            attacker.isAttacking = false;
            return;
        }

        if (!hpResolved && (hit.damage != null || hit.targetHpAfter != null)) {
            this.applyHitResult(attacker, target, { ...hit, skipShake: hit.isCrit, deferDeath: true });
        }

        if (this.renderer?.playSkillEffect) {
            await this.renderer.playSkillEffect(effectId, targetPos3D, casterPos3D, {
                level: level ?? 1,
                skipTechCharge: true,
                rangedRelease: true,
                strikeOnly: true,
                fxScale: techFxScale,
                onStrike: showStrikeDamage,
                advantage: hasPhysicalAdvantage(attacker, target),
                ...this.skillFxAnchors(attacker, target),
            });
        }

        if (hit.isCrit) {
            await this.playMeleeHitFx(attacker, target, {
                dmg: hit.damage || 0,
                missed: false,
                isCrit: true,
                skipCritReact: this._willKnockFlyFromOpts(target, hit),
            });
            if ((hit.damage || 0) > 0 || hit.targetHpAfter != null) {
                if (lethalHit) {
                    target.displayHp = toHp;
                } else {
                    hpBarPromise = this.animateTargetHpBar(target, toHp);
                }
            }
        } else if ((hit.damage || 0) > 0) {
            if (!strikeDamageShown) showStrikeDamage();
            if (!lethalHit) await delay(180);
        } else if (hit.targetHpAfter != null) {
            if (lethalHit) {
                target.displayHp = toHp;
            } else {
                hpBarPromise = this.animateTargetHpBar(target, toHp);
            }
        }

        if (hpResolved && hit.targetHpAfter != null) {
            if (hit.hpBefore != null) target._lastHitHpBefore = hit.hpBefore;
            target._lastHitDamage = Number(hit.damage) || 0;
            setUnitHp(target, hit.targetHpAfter, { deferDeath: true });
        }
        if (!lethalHit) await hpBarPromise;
        if (lethalHit) {
            this.resolveDeathPresentation(attacker, target, hit);
        }
        await this.playCounterChain(hit.counterChain || []);
        attacker.isAttacking = false;
    }

    async performV2QiBulletSmooth(attacker, level, meta, initialTargetId = null, partyOpts = null) {
        if (isSkillBlockedByWeapon(meta, attacker)) return;
        const effectId = meta.effectId || 'ml_v2_qi_bullet';
        attacker.isAttacking = true;

        const presetHits = Array.isArray(partyOpts?.hits) ? partyOpts.hits : null;
        let targets = [];
        if (presetHits?.length) {
            targets = presetHits
                .map((h) => ({ unit: this.findUnit(h.targetId), preset: h }))
                .filter((t) => t.unit);
        } else {
            let primaryTarget = initialTargetId ? this.findUnit(initialTargetId) : null;
            if (!primaryTarget?.alive || getUnitHp(primaryTarget) <= 0) {
                primaryTarget = this.pickRandomEnemy(attacker);
            }
            if (!primaryTarget?.alive || getUnitHp(primaryTarget) <= 0) {
                attacker.isAttacking = false;
                return;
            }
            primaryTarget = this.resolveSkillTarget(attacker, primaryTarget, meta) || primaryTarget;
            const slotToPos3D = (slot) => this.renderer.getSlot3D(slot);
            const splash = getQiBulletSplashTargets(
                primaryTarget.slotNumber,
                level,
                this.units,
                attacker.slotNumber,
                slotToPos3D,
            );
            targets = splash.map(({ unit }) => ({ unit, preset: null }));
        }

        targets = targets.filter((t) => t.unit?.alive && getUnitHp(t.unit) > 0);
        if (!targets.length) {
            attacker.isAttacking = false;
            return;
        }

        const primaryTarget = targets[0].unit;
        this.playExecutionCameraIfNeeded(attacker, primaryTarget, 0);
        if (partyOpts?.protectSwap) {
            await this.applyTimelineProtectSwap(partyOpts);
        }
        await this.playTechChargeAtHome(attacker, primaryTarget, effectId, level);

        // 預先結算每發傷害（單機）／套用伺服器預算（組隊），再同時飛出全部氣功彈
        const resolved = [];
        for (const { unit: target, preset } of targets) {
            if (!attacker.alive) break;
            if (!target?.alive || getUnitHp(target) <= 0) continue;
            const physOpts = getPhysicalElementOptions(attacker, target);
            let hit = preset || {};
            let hpResolved = false;
            if (preset?.damage == null && !this.partyBattle) {
                const local = applyMeleePhysicalHit(attacker, target, Math.random, {
                    getUnitId: (u) => u.id,
                    onKill: (killer, victim) => this.recordClientKillOnMeleeHit(killer, victim),
                    physicalElementOptions: physOpts,
                    computeHitDamage: () => computeQiBulletDamageWithCrit(attacker, target, Math.random, physOpts),
                    deferDeath: true,
                    deferHpUpdate: true,
                    skipCounter: true,
                });
                hpResolved = true;
                hit = {
                    damage: local.damage,
                    missed: local.missed,
                    isCrit: local.isCrit,
                    counterChain: local.counterChain,
                    targetHpAfter: local.targetHpAfter,
                    targetAlive: local.targetAlive,
                    hpBefore: local.hpBefore,
                };
            }
            resolved.push({ target, hit, hpResolved });
        }

        if (!resolved.length) {
            attacker.isAttacking = false;
            return;
        }

        const techFxScale = (this.renderer.getBattleFxScale?.() ?? 0.56) * 1.32;
        const casterPos3D = attacker.pos3D || this.getUnitHome3D(attacker);
        const multiImpactAnchors = resolved.map(({ target, hit }, i) => ({
            resolveTarget: () => target.pos3D || this.renderer.getSlot3D(target.slotNumber),
            advantage: !!hit.advantage || hasPhysicalAdvantage(attacker, target),
            impactIndex: i,
        }));

        const applyAllStrikes = () => {
            for (const { target, hit, hpResolved } of resolved) {
                if (hit.missed) {
                    target.evadeShift = 14;
                    target.evadeDir = Math.random() > 0.5 ? 1 : -1;
                    if (this.renderer?.trigger3DMissParticle) {
                        const p = target.pos3D || this.renderer.getSlot3D(target.slotNumber);
                        this.renderer.trigger3DMissParticle(p);
                    }
                    continue;
                }
                if (!hpResolved && (hit.damage != null || hit.targetHpAfter != null)) {
                    this.applyHitResult(attacker, target, { ...hit, skipShake: hit.isCrit, deferDeath: true });
                }
                if (!hit.isCrit && (hit.damage || 0) > 0) {
                    target.shake = 10;
                    const p = target.pos3D || this.renderer.getSlot3D(target.slotNumber);
                    if (this.renderer?.trigger3DDamageNumber) {
                        this.renderer.trigger3DDamageNumber(p, hit.damage);
                    } else if (this.renderer?.trigger3DAttackParticle) {
                        this.renderer.trigger3DAttackParticle(p, hit.damage);
                    }
                }
            }
        };

        if (this.renderer?.playSkillEffect) {
            await this.renderer.playSkillEffect(
                effectId,
                primaryTarget.pos3D || this.renderer.getSlot3D(primaryTarget.slotNumber),
                casterPos3D,
                {
                    level: level ?? 1,
                    skipTechCharge: true,
                    rangedRelease: true,
                    strikeOnly: true,
                    fxScale: techFxScale,
                    onStrike: applyAllStrikes,
                    advantage: hasPhysicalAdvantage(attacker, primaryTarget),
                    multiImpactAnchors,
                    ...this.skillFxAnchors(attacker, primaryTarget),
                },
            );
        } else {
            applyAllStrikes();
        }

        const critFx = resolved
            .filter(({ hit }) => !hit.missed && hit.isCrit)
            .map(({ target, hit }) => this.playMeleeHitFx(attacker, target, {
                dmg: hit.damage || 0,
                missed: false,
                isCrit: true,
                skipCritReact: this._willKnockFlyFromOpts(target, hit),
            }));
        if (critFx.length) await Promise.all(critFx);

        const hpAnims = [];
        for (const { target, hit, hpResolved } of resolved) {
            if (hit.missed) continue;
            const toHp = hit.targetHpAfter ?? Math.max(0, getUnitHp(target) - (hit.damage || 0));
            const lethalHit = this._isLethalHitOpts(target, hit);
            if (hpResolved && hit.targetHpAfter != null) {
                if (hit.hpBefore != null) target._lastHitHpBefore = hit.hpBefore;
                target._lastHitDamage = Number(hit.damage) || 0;
                setUnitHp(target, hit.targetHpAfter, { deferDeath: true });
            }
            if (lethalHit) {
                target.displayHp = toHp;
                this.resolveDeathPresentation(attacker, target, hit);
            } else if (hit.targetHpAfter != null || (hit.damage || 0) > 0) {
                hpAnims.push(this.animateTargetHpBar(target, toHp));
            }
        }
        if (hpAnims.length) await Promise.all(hpAnims);

        this.units.forEach(u => syncUnitAliveFromHp(u));
        attacker.isAttacking = false;
        if (this.checkBattleEnd()) return;
    }

    async applyGroupMagicSlotDamage(attacker, slot, opts = {}) {
        const level = opts.level ?? 1;
        const attackElement = opts.attackElement ?? null;
        const targetPos3D = this.renderer.getSlot3D(slot);
        const target = findUnitAtSlot(this.units, slot);

        let dmg = opts.damage;
        if (dmg == null && target?.alive) {
            dmg = computeGroupMagicDamageWithElement(level, attackElement, target, attacker);
        }
        dmg = dmg || 0;

        if (target?.alive && dmg > 0) {
            const wasAlive = getUnitHp(target) > 0;
            const hpBeforeHit = getUnitHp(target);
            if (opts.targetHpAfter != null) {
                setUnitHp(target, opts.targetHpAfter, { deferDeath: true });
            } else {
                setUnitHp(target, Math.max(0, getUnitHp(target) - dmg), { deferDeath: true });
            }
            target._lastHitHpBefore = opts.hpBefore != null ? opts.hpBefore : hpBeforeHit;
            target._lastHitDamage = dmg;
            if (wasAlive && getUnitHp(target) <= 0) {
                target.displayHp = 0;
            } else {
                await this.animateTargetHpBar(target, getUnitHp(target), 260);
            }
            if (this.renderer.trigger3DDamageNumber) {
                this.renderer.trigger3DDamageNumber(targetPos3D, dmg);
            }
            if (wasAlive && getUnitHp(target) <= 0) {
                this.resolveDeathPresentation(attacker, target, {
                    damage: dmg,
                    hpBefore: target._lastHitHpBefore,
                    targetHpAfter: 0,
                });
            } else {
                target.alive = getUnitHp(target) > 0;
            }
        }
        return { dmg, target };
    }

    async applyGroupMagicSlotHit(attacker, slot, opts = {}) {
        const effectId = opts.effectId;
        const level = opts.level ?? 1;
        const attackElement = opts.attackElement ?? null;
        const magicImpactOnly = opts.magicImpactOnly === true;
        const targetPos3D = this.renderer.getSlot3D(slot);
        const casterPos3D = attacker.pos3D || this.getUnitHome3D(attacker);
        const target = findUnitAtSlot(this.units, slot);

        let advantage = !!opts.advantage;
        if (!advantage && target?.alive && attackElement) {
            advantage = hasElementAdvantage(attackElement, getTargetElementAttrs(target));
        }

        if (!opts.skipVfx && this.renderer?.playSkillEffect) {
            playMagicChantAndImpactSfx(attackElement, effectId, opts.skillKey, { impactOnly: magicImpactOnly });
            this.renderer.playSkillEffect(effectId, targetPos3D, casterPos3D, {
                level,
                advantage,
                magicImpactOnly,
                fireAndForget: true,
                resolveTarget: () => targetPos3D,
                resolveCaster: () => casterPos3D,
            });
        }
        const waitMs = magicImpactOnly ? getV2MagicStrikeMs(effectId) : getV2MagicImpactMs(effectId);
        if (!opts.skipVfx) await delay(waitMs);

        return this.applyGroupMagicSlotDamage(attacker, slot, opts);
    }

    async applyGroupMagicSplashHits(attacker, splashSlots, opts = {}) {
        if (!splashSlots?.length) return;

        const effectId = opts.effectId;
        const level = opts.level ?? 1;
        const attackElement = opts.attackElement ?? null;
        const casterPos3D = attacker.pos3D || this.getUnitHome3D(attacker);
        const presetHits = opts.presetHits || [];

        const multiImpactAnchors = splashSlots.map((slot, i) => {
            const pos3D = this.renderer.getSlot3D(slot);
            const preset = presetHits[i];
            let advantage = !!preset?.advantage;
            if (!advantage) {
                const target = findUnitAtSlot(this.units, slot);
                if (target?.alive && attackElement) {
                    advantage = hasElementAdvantage(attackElement, getTargetElementAttrs(target));
                }
            }
            return { resolveTarget: () => pos3D, advantage, impactIndex: i };
        });

        const firstPos3D = this.renderer.getSlot3D(splashSlots[0]);
        if (this.renderer?.playSkillEffect) {
            playMagicChantAndImpactSfx(attackElement, effectId, opts.skillKey, { impactOnly: true });
            this.renderer.playSkillEffect(effectId, firstPos3D, casterPos3D, {
                level,
                fireAndForget: true,
                magicImpactOnly: true,
                multiImpactAnchors,
                resolveTarget: multiImpactAnchors[0].resolveTarget,
                resolveCaster: () => casterPos3D,
            });
        }
        await delay(getV2MagicStrikeMs(effectId));

        await Promise.all(splashSlots.map((slot, i) => this.applyGroupMagicSlotDamage(attacker, slot, {
            level,
            attackElement,
            damage: presetHits[i]?.damage,
            targetHpAfter: presetHits[i]?.targetHpAfter,
            advantage: presetHits[i]?.advantage,
        })));
    }

    async performV2GroupMagicSmooth(attacker, level, meta, anchorSlot, splashAxis) {
        const effectId = meta.effectId;
        const attackElement = meta.element || null;
        const slots = getGroupMagicSplashSlots(anchorSlot, splashAxis);
        if (!slots.length || !effectId) return;

        const mainSlot = slots[0];
        const splashSlots = slots.slice(1);

        attacker.isAttacking = true;
        const anchorPos3D = this.renderer.getSlot3D(mainSlot);
        const cameraAnchor = findUnitAtSlot(this.units, mainSlot)
            || { pos3D: anchorPos3D, slotNumber: mainSlot, side: 'red' };
        this.beginV2ChargeCamera();
        this.playExecutionCameraIfNeeded(attacker, cameraAnchor, 0);

        await this.applyGroupMagicSlotHit(attacker, mainSlot, {
            effectId,
            level,
            attackElement,
            magicImpactOnly: false,
        });

        if (this.checkBattleEnd()) {
            attacker.isAttacking = false;
            return;
        }

        if (splashSlots.length) {
            await delay(GROUP_MAGIC_SPLASH_DELAY_MS);
            await this.applyGroupMagicSplashHits(attacker, splashSlots, {
                effectId,
                level,
                attackElement,
            });
        }

        attacker.isAttacking = false;
    }

    async applyGroupHealSlotHeal(attacker, slot, opts = {}) {
        const level = opts.level ?? 1;
        const targetPos3D = this.renderer.getSlot3D(slot);
        const target = findUnitAtSlot(this.units, slot);

        let heal = opts.healAmount;
        if (heal == null && target?.alive) {
            heal = computeGroupHealAmount(level, target.level ?? 1);
        }
        heal = heal || 0;

        if (target?.alive && heal > 0) {
            if (opts.targetHpAfter != null) {
                setUnitHp(target, opts.targetHpAfter);
            } else {
                setUnitHp(target, Math.min(target.maxHp, getUnitHp(target) + heal));
            }
            await this.animateTargetHpBar(target, getUnitHp(target), 360);
            if (this.renderer.trigger3DHealParticle) {
                this.renderer.trigger3DHealParticle(targetPos3D, heal);
            } else if (this.renderer.trigger3DAttackParticle) {
                this.renderer.trigger3DAttackParticle(targetPos3D, heal);
            }
        }
        return { heal, target };
    }

    async performV2GroupHealSmooth(attacker, level, meta, anchorSlot, splashAxis, replayOpts = {}) {
        const effectId = meta.effectId || 'ml_heal_all';
        const slots = getGroupMagicSplashSlots(anchorSlot, splashAxis);
        if (!slots.length) return;

        const presetHits = replayOpts.presetHits || [];
        const skipChant = replayOpts.skipChant === true;
        const casterPos3D = attacker.pos3D || this.getUnitHome3D(attacker);
        const healFxScale = (this.renderer.getBattleFxScale?.() ?? 0.56) * computeRecoverFxScale(level);
        const casterAnchors = this.skillFxAnchors(attacker, attacker);

        attacker.isAttacking = true;
        this.beginV2ChargeCamera();
        this.playExecutionCameraIfNeeded(attacker, attacker, 0);

        if (!skipChant && this.renderer?.playSkillEffect) {
            playBattleSfx('chant');
            await this.renderer.playSkillEffect(effectId, casterPos3D, casterPos3D, {
                ...casterAnchors,
                level,
                fxScale: healFxScale,
                magicChantOnly: true,
            });
        }

        const multiImpactAnchors = slots.map((slot) => {
            const target = findUnitAtSlot(this.units, slot);
            const pseudo = target || { slotNumber: slot };
            return {
                ...this.skillFxAnchors(attacker, pseudo),
                impactIndex: slot,
            };
        });

        if (this.renderer?.playSkillEffect) {
            playBattleSfx('magic_heal');
            this.renderer.playSkillEffect(effectId, this.renderer.getSlot3D(slots[0]), casterPos3D, {
                ...casterAnchors,
                level,
                magicImpactOnly: true,
                multiImpactAnchors,
                fireAndForget: true,
                fxScale: healFxScale,
                resolveTarget: multiImpactAnchors[0].resolveTarget,
                resolveCaster: casterAnchors.resolveCaster,
            });
        }
        await delay(getV2MagicStrikeMs(effectId));

        await Promise.all(slots.map((slot) => {
            const preset = presetHits.find(h => h.splashSlot === slot) || presetHits[slots.indexOf(slot)];
            return this.applyGroupHealSlotHeal(attacker, slot, {
                level,
                healAmount: preset?.healAmount,
                targetHpAfter: preset?.targetHpAfter,
            });
        }));

        attacker.isAttacking = false;
    }

    async performV2PowerSlashSmooth(attacker, target, level, meta) {
        target = this.resolveSkillTarget(attacker, target);
        if (!target) return;

        const effectId = meta.effectId || 'ml_v2_power_slash';
        attacker.isAttacking = true;
        this.playExecutionCameraIfNeeded(attacker, target, 0);
        await this.playTechChargeAtHome(attacker, target, effectId, level);

        // 同槍：一次走近，同行最前最多 2 人同時結算；途中疊播強力斬技能 FX
        const pierceTargets = this.resolveSpearStyleTargets(target);
        const primary = pierceTargets[0] || target;
        const tPos = primary.pos3D || this.renderer?.getSlot3D?.(primary.slotNumber);
        const cPos = attacker.pos3D || this.getUnitHome3D(attacker);
        if (this.renderer?.playSkillEffect && tPos) {
            this.renderer.playSkillEffect(effectId, tPos, cPos, {
                level,
                skipTechCharge: true,
                strikeOnly: true,
                fxScale: (this.renderer.getBattleFxScale?.() ?? 0.56) * 1.32,
                fireAndForget: true,
                ...this.skillFxAnchors(attacker, primary),
            });
        }

        await this.performAttackSmooth(attacker, primary, {
            forcePierceTargets: true,
            spearPierce: true,
            skipCamera: true,
            skillKey: meta.skillKey || 'ml_v2_power_slash',
            skillKind: 'v2_power_slash',
            powerSlash: true,
            effectId,
            meleeResolveForTarget: (t) => ({
                rollHit: () => rollV2PowerSlashHit(attacker, t, level),
                computeHitDamage: () => computeV2PowerSlashDamageWithCrit(
                    attacker, t, level, Math.random, getPhysicalElementOptions(attacker, t)
                ),
                physicalElementOptions: getPhysicalElementOptions(attacker, t),
            }),
        });

        attacker.isAttacking = false;
    }

    async performV2ArmorBreakSmooth(attacker, target, level, meta = {}) {
        target = this.resolveSkillTarget(attacker, target);
        if (!target) return;

        const effectId = meta.effectId || 'ml_v2_armor_break';
        const hasPresetHit = meta.damage != null;

        attacker.isAttacking = true;
        this.playExecutionCameraIfNeeded(attacker, target, 0);
        await this.playTechChargeAtHome(attacker, target, effectId, level);

        const tPos = target.pos3D || this.renderer?.getSlot3D?.(target.slotNumber);
        const cPos = attacker.pos3D || this.getUnitHome3D(attacker);
        if (this.renderer?.playSkillEffect && tPos) {
            this.renderer.playSkillEffect(effectId, tPos, cPos, {
                level,
                skipTechCharge: true,
                strikeOnly: true,
                fxScale: (this.renderer.getBattleFxScale?.() ?? 0.56) * 1.32,
                fireAndForget: true,
                ...this.skillFxAnchors(attacker, target),
            });
        }

        if (hasPresetHit) {
            await this.performAttackSmooth(attacker, target, {
                skipCamera: true,
                skillKey: meta.skillKey || 'ml_v2_armor_break',
                skillKind: 'v2_armor_break',
                armorBreak: true,
                effectId,
                damage: meta.damage,
                missed: meta.missed,
                isCrit: meta.isCrit,
                counterChain: meta.counterChain || [],
                targetHpAfter: meta.targetHpAfter,
                targetAlive: meta.targetAlive,
            });
        } else {
            const guardMissed = !rollV2ArmorBreakHit(target);
            await this.performAttackSmooth(attacker, target, {
                skipCamera: true,
                skillKey: meta.skillKey || 'ml_v2_armor_break',
                skillKind: 'v2_armor_break',
                armorBreak: true,
                effectId,
                meleeResolve: {
                    rollHit: () => !guardMissed,
                    computeHitDamage: () => computeV2ArmorBreakDamageWithCrit(
                        attacker, target, level, Math.random, getPhysicalElementOptions(attacker, target)
                    ),
                    computeHitDamageFor: (prot) => computeV2ArmorBreakDamageWithCrit(
                        attacker, prot, level, Math.random, getPhysicalElementOptions(attacker, prot)
                    ),
                    physicalElementOptions: getPhysicalElementOptions(attacker, target),
                },
                advantage: hasPhysicalAdvantage(attacker, target),
            });
        }

        attacker.isAttacking = false;
    }

    async performV2CounterStanceSmooth(attacker, level, meta = {}) {
        if (!attacker) return;
        const effectId = meta.effectId || 'ml_v2_counter_stance';

        attacker.isAttacking = true;
        applyCounterStanceBuff(attacker, level);
        if (this.renderer?.haltMenuCameraTransition) {
            this.renderer.haltMenuCameraTransition();
        }

        await this.playTechChargeAtHome(attacker, attacker, effectId, level, null, {
            skipChargeCamera: true,
        });
        attacker.isAttacking = false;
    }

    async performV2FlashStrikeStanceSmooth(attacker, level, meta = {}) {
        if (!attacker) return;
        const effectId = meta.effectId || 'ml_v2_counter_stance';

        attacker.isAttacking = true;
        applyDodgeStanceBuff(attacker, level);
        if (this.renderer?.haltMenuCameraTransition) {
            this.renderer.haltMenuCameraTransition();
        }

        await this.playTechChargeAtHome(attacker, attacker, effectId, level, null, {
            skipChargeCamera: true,
        });
        attacker.isAttacking = false;
    }

    async performV2PositionGuardSmooth(attacker, level, meta = {}) {
        if (!attacker) return;
        const effectId = meta.effectId || 'ml_v2_counter_stance';

        attacker.isAttacking = true;
        applyPositionGuardBuff(attacker, level);
        if (this.renderer?.haltMenuCameraTransition) {
            this.renderer.haltMenuCameraTransition();
        }

        await this.playTechChargeAtHome(attacker, attacker, effectId, level, null, {
            skipChargeCamera: true,
        });
        attacker.isAttacking = false;
    }

    /** 位置保護攔截：對話泡泡「!」+ 換位移動 */
    async playPositionGuardInterceptFx(protector, ward) {
        if (!protector || !ward) return;
        if (this.renderer?.showUnitTrackedSpeechBubble) {
            this.renderer.showUnitTrackedSpeechBubble(protector, '! ❗', 1400);
        }
        await delay(220);
        const pHome = this.renderer.getSlot3D(protector.slotNumber);
        const wHome = this.renderer.getSlot3D(ward.slotNumber);
        if (this.renderer.getSideFromSlot) {
            protector.side = this.renderer.getSideFromSlot(protector.slotNumber);
            ward.side = this.renderer.getSideFromSlot(ward.slotNumber);
        }
        if (!protector.pos3D) this.initUnitPos3D(protector, false);
        if (!ward.pos3D) this.initUnitPos3D(ward, false);
        const frames = Math.max(10, Math.floor(COMBAT_MOVE_FRAMES * 0.45));
        await Promise.all([
            new Promise(r => this.moveSmooth3D(protector, pHome, r, frames)),
            new Promise(r => this.moveSmooth3D(ward, wHome, r, frames)),
        ]);
    }

    /** Timeline／組隊：套用 server 已結算嘅保護換位（先換位再打 targetId） */
    async applyTimelineProtectSwap(cmd) {
        if (!cmd?.protectSwap) return null;
        const protector = this.findUnit(cmd.protectorId);
        const ward = this.findUnit(cmd.wardId);
        if (protector && ward && cmd.protectorSlot != null && cmd.wardSlot != null) {
            protector.slotNumber = cmd.protectorSlot;
            ward.slotNumber = cmd.wardSlot;
        }
        if (protector) await this.playPositionGuardInterceptFx(protector, ward || protector);
        return protector;
    }

    /**
     * 命中確定後嘗試位置保護；成功則換位並把傷害轉到保護者。
     * remainingActions：同回合後續指令，改打保護者（繼續攻擊該位置）。
     * meleeResolveExtras：連擊等可傳 computeHitDamageFor(protector) 以正確重算傷害。
     */
    async applyPositionGuardIfNeeded(attacker, hit, remainingActions = null, meleeResolveExtras = null) {
        if (!hit || hit.missed || this.partyBattle) return hit;
        const ward = hit.target;
        if (!ward) return hit;
        const result = tryPositionGuardIntercept(attacker, ward, this.units, { missed: false });
        if (!result.intercepted) return hit;

        const wardId = ward.id || ward.unitId;
        const protectorId = result.protector.id || result.protector.unitId;
        if (result.swapInfo) {
            await this.playPositionGuardInterceptFx(result.protector, result.ward);
        }
        retargetActionsAfterProtect(remainingActions, wardId, protectorId);
        this.recordSkillUse('ml_v2_position_guard');

        const extras = meleeResolveExtras && typeof meleeResolveExtras === 'object' ? { ...meleeResolveExtras } : {};
        const phys = getPhysicalElementOptions(attacker, result.protector);
        let computeHitDamage;
        if (typeof extras.computeHitDamageFor === 'function') {
            computeHitDamage = () => extras.computeHitDamageFor(result.protector);
        }
        delete extras.computeHitDamageFor;
        delete extras.computeHitDamage;
        delete extras.rollHit;
        delete extras.physicalElementOptions;

        const reroll = this.resolveLocalMeleeHit(attacker, result.protector, {
            rollHit: () => true,
            deferDeath: true,
            deferHpUpdate: true,
            physicalElementOptions: phys,
            ...(computeHitDamage ? { computeHitDamage } : {}),
            ...extras,
        });
        return {
            ...hit,
            ...reroll,
            missed: false,
            target: result.protector,
            protected: true,
            wardId,
            protectorId,
        };
    }

    async performV2MercyStrikeSmooth(attacker, target, level, meta = {}) {
        if (!attacker || !target) return;
        const effectId = meta.effectId || 'ml_v2_counter_stance';
        const hasPresetHit = meta.damage != null;

        if (!hasPresetHit) {
            this.playExecutionCameraIfNeeded(attacker, target, 0);
        }

        attacker.isAttacking = true;
        if (this.renderer?.haltMenuCameraTransition) {
            this.renderer.haltMenuCameraTransition();
        }
        await this.playTechChargeAtHome(attacker, attacker, effectId, level, null, {
            skipChargeCamera: true,
        });
        attacker.isAttacking = false;

        if (hasPresetHit) {
            await this.performAttackSmooth(attacker, target, {
                damage: meta.damage,
                missed: meta.missed,
                isCrit: meta.isCrit,
                counterChain: meta.counterChain || [],
                targetHpAfter: meta.targetHpAfter,
                targetAlive: meta.targetAlive,
            });
            return;
        }

        await this.performAttackSmooth(attacker, target, {
            meleeResolve: {
                computeHitDamage: () => computeMercyMeleeDamageWithCrit(attacker, target, Math.random, getPhysicalElementOptions(attacker, target)),
                physicalElementOptions: getPhysicalElementOptions(attacker, target),
            },
            advantage: hasPhysicalAdvantage(attacker, target),
        });
    }

    resolveChatPlayerUnit(playerData) {
        if (!playerData) return null;
        const sid = playerData.id;
        const heroes = this.units.filter(u => u.isHero);
        if (!heroes.length) return null;

        if (sid) {
            const bySocket = heroes.find(u =>
                u.socketId === sid
                || u.id === `player-${sid}`
                || (u.id === 'player-opponent' && u.socketId === sid)
            );
            if (bySocket) return bySocket;

            if (sid === window.myId) {
                const mine = heroes.find(u =>
                    u.side === 'blue'
                    && (u.socketId === sid || u.id === 'player-main' || u.id === `player-${sid}`)
                );
                if (mine) return mine;
            }
        }

        const name = playerData.name || playerData.char_name;
        if (name) {
            const byName = heroes.filter(u => u.name === name);
            if (byName.length === 1) return byName[0];
        }

        return null;
    }

    showChatBubbleForPlayer(playerData, text) {
        if (!playerData || !text || !this.renderer) return;
        const unit = this.resolveChatPlayerUnit(playerData);
        if (!unit) return;
        this.renderer.showUnitTrackedSpeechBubble(unit, text, 4000);
    }

    async performPositionSwap(attacker, cmd) {
        if (!attacker || cmd.destSlot == null) return;
        const fromSlot = attacker.slotNumber;
        const destSlot = cmd.destSlot;
        if (fromSlot === destSlot) return;

        const destPos = this.renderer.getSlot3D(destSlot);
        const fromPos = this.renderer.getSlot3D(fromSlot);

        const partner = cmd.swapPartnerId
            ? this.findUnit(cmd.swapPartnerId)
            : findUnitAtSlot(this.units, destSlot);

        const isAllySwap = partner
            && partner.id !== attacker.id
            && partner.side === attacker.side
            && partner.alive;

        if (isAllySwap) {
            if (!attacker.pos3D) this.initUnitPos3D(attacker, false);
            if (!partner.pos3D) this.initUnitPos3D(partner, false);

            partner.slotNumber = fromSlot;
            attacker.slotNumber = destSlot;
            attacker.side = this.renderer.getSideFromSlot(destSlot);

            await Promise.all([
                new Promise(r => this.moveSmooth3D(attacker, destPos, r)),
                new Promise(r => this.moveSmooth3D(partner, fromPos, r)),
            ]);
            return;
        }

        attacker.slotNumber = destSlot;
        attacker.side = this.renderer.getSideFromSlot(destSlot);
        await new Promise(r => this.moveSmooth3D(attacker, destPos, r));
    }

    moveSmooth3D(u, target3D, cb, frameCount = 24) {
        if (!u.pos3D) u.pos3D = { ...this.getUnitHome3D(u) };
        const startPos = { x: u.pos3D.x, y: u.pos3D.y, z: u.pos3D.z };
        const dx = target3D.x - startPos.x;
        const dy = target3D.y - startPos.y;
        const dz = target3D.z - startPos.z;

        // Convert legacy "frameCount @ 60fps" into duration so speed is device-FPS independent.
        // Pet-ladder 1x/2x/3x must scale movement, not only delay() pauses.
        const durationMs = Math.max(16, (Number(frameCount) || 24) * (1000 / 60) / getBattlePlaybackSpeed());
        if (isNaN(dx) || isNaN(dy) || isNaN(dz)) { if (cb) cb(); return; }

        const faceLen = Math.hypot(dx, dz) || 1;
        u.facingX = dx / faceLen;
        u.facingZ = dz / faceLen;

        u.moving = true;
        let startTs = null;
        const finish = () => {
            u.pos3D = { x: target3D.x, y: target3D.y, z: target3D.z };
            u.moving = false;
            if (cb) cb();
        };
        if (this._skipPetLadderPlayback) {
            finish();
            return;
        }
        const anim = (ts) => {
            if (this._skipPetLadderPlayback) {
                finish();
                return;
            }
            if (startTs == null) startTs = ts;
            const t = Math.min(1, (ts - startTs) / durationMs);

            u.pos3D.x = startPos.x + dx * t;
            u.pos3D.y = startPos.y + dy * t;
            u.pos3D.z = startPos.z + dz * t;

            if (t < 1) requestAnimationFrame(anim);
            else finish();
        };
        requestAnimationFrame(anim);
    }

    checkBattleEnd() {
        if (this.partyBattle) return false;
        const isLiving = (u) => u.alive && u.curHp > 0;
        if (this.tierInfo?.gatherBattle) {
            const blueAlive = this.units.some(u => u.side === 'blue' && isLiving(u));
            if (!blueAlive) {
                if (!this.isFinalizingBattle) {
                    this.isFinalizingBattle = true;
                    this.endBattle(false);
                }
                return true;
            }
            return false;
        }
        const blueAlive = this.units.some(u => u.side === 'blue' && isLiving(u));
        const redAlive = this.units.some(u => u.side === 'red' && isLiving(u));
        if (!redAlive) {
            if (!this.isFinalizingBattle) {
                this.isFinalizingBattle = true;
                this.endBattle(true);
            }
            return true;
        }
        if (!blueAlive) {
            if (!this.isFinalizingBattle) {
                this.isFinalizingBattle = true;
                this.endBattle(false);
            }
            return true;
        }
        return false;
    }

    async endBattle(win, isFled = false, skipSettlement = false) {
        if (this.noDrops) skipSettlement = true;
        if (this.pvpBattle) skipSettlement = true;
        if (this.gameState.timerId) { clearInterval(this.gameState.timerId); this.gameState.timerId = null; }
        if (this.timerDisplayEl) this.timerDisplayEl.style.display = 'none';
        this.menuZone.style.display = 'none';

        if (isFled) {
            if (!skipSettlement) {
                await this.settleBattleSnapshot();
            }
            window.isBattling = false;
            if (typeof window.clearBattleBubbleEmoji === 'function') window.clearBattleBubbleEmoji();
            if (typeof window.sendBattleStatus === 'function') window.sendBattleStatus(false);
            if (typeof window.sendPlayerState === 'function' && window.player) {
                window.sendPlayerState({ ...window.player, isBattling: false });
            }
            this.shutdownBattleCanvas();
            if (this.pvpBattle) {
                try {
                    const { addSystemChatMessage } = await import('../modules/chat.js');
                    addSystemChatMessage('切磋結束：逃跑（不結算）');
                } catch (e) { /* ignore */ }
            }
            return;
        }

        console.log(`戰鬥結束，結果: ${win ? '勝利' : '失敗'}`);
        if (win) this.triggerVictoryCamera();

        if (!skipSettlement) {
            const username = getBattleUsername();
            const ownerIds = this.partyBattle ? this.getOwnerUnitIds() : ['player-main'];
            const playerUnit = this.units.find(u => ownerIds.includes(u.id) && u.isHero);

            if (!username) {
                console.warn('[endBattle] 無法取得 username，跳過 DB 結算（HP/EXP/掉落）');
            } else if (playerUnit) {
                const resolveVictimLevel = (k) => {
                    if (k.victimLevel != null) return k.victimLevel;
                    const victim = this.units.find(u => u.id === k.victimId);
                    return victim?.level ?? 1;
                };
                const charLevel = window.player?.level ?? playerUnit.level ?? 1;
                const killExp = win ? sumKillExpForKills(this.killLog, playerUnit.id, resolveVictimLevel, charLevel) : 0;
                const healCharExp = computeHealCharExpFromUses(charLevel, this.skillUseCounts);
                const recoverUses = this.skillUseCounts?.ml_recover || 0;
                const groupHealUses = this.skillUseCounts?.ml_v2_group_heal || 0;
                const totalBattleKillExp = win ? sumTotalKillExpForKills(this.killLog, resolveVictimLevel, charLevel) : 0;
                const partyBonusExp = win ? calcPartyBonusExp(totalBattleKillExp, 1) : 0;
                let heroExp = killExp + healCharExp + partyBonusExp;
                if (this.tierInfo?.minHeroExpGain) {
                    heroExp = Math.max(heroExp, this.tierInfo.minHeroExpGain);
                }
                const petUnitIds = new Set(
                    this.units
                        .filter((u) => !u.isHero && (
                            u.id === 'pet-main'
                            || u.id.startsWith('player-pet')
                            || (window.myId && u.id === `pet-${window.myId}`)
                        ))
                        .map((u) => u.id)
                );
                // Server 重算 EXP：帶 victimLevel + killer，唔再信任客戶端 expGained
                const kills = win
                    ? this.killLog.filter((k) => k.monsterKey).map((k) => ({
                        monsterKey: k.monsterKey,
                        victimLevel: resolveVictimLevel(k),
                        killer: petUnitIds.has(k.killerId) ? 'pet' : 'hero',
                    }))
                    : [];
                try {
                    const hadPetDeployed = petUnitIds.size > 0 && this.units.some((u) =>
                        petUnitIds.has(u.id)
                    );
                    const response = await fetch('https://molai.mycloudnas.com:3001/update-battle-result', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            username,
                            currentHp: Math.max(0, playerUnit.curHp),
                            currentMp: playerUnit.curMp ?? playerUnit.mp ?? playerUnit.maxMp ?? 0,
                            fled: false,
                            win: !!win,
                            kills,
                            skillUses: this.buildSkillUsesPayload(),
                            equippedWeaponClass: resolveEquippedWeaponClass(),
                            hadPetDeployed,
                            noDrops: !!this.noDrops,
                            currentFloor: Number(this.tierInfo?.level)
                                || Number(window.player?.map004Level)
                                || Number(window.player?.floor)
                                || 1,
                        })
                    });
                    const resData = await response.json();
                    if (resData.success) {
                        if (resData.leveledUp) {
                            this._heroLeveledUp = true;
                            console.log(`🎉 升級成功！當前等級: ${resData.newLevel}`);
                        }
                        if (window.player) {
                            window.player.hp = resData.hp ?? playerUnit.curHp;
                            window.player.mp = resData.mp ?? playerUnit.curMp;
                            if (resData.maxHp != null) window.player.max_hp = resData.maxHp;
                            if (resData.maxMp != null) window.player.max_mp = resData.maxMp;
                            if (resData.newLevel != null) window.player.level = resData.newLevel;
                            if (resData.newBpPoints != null) window.player.bp_points = resData.newBpPoints;
                        }
                        if (Array.isArray(resData.lootGranted) && resData.lootGranted.length) {
                            this.lootGrantedFromServer = resData.lootGranted;
                        }
                        if (Array.isArray(resData.skillExpReport)) {
                            this.skillExpReport = resData.skillExpReport;
                        }
                        // 女巫 Boss 勝利：通知 client 解鎖女巫技能
                        if (win && this.tierInfo?.bossKey === 'witch_mystery_boss') {
                            if (typeof window.__onWitchBossVictory === 'function') {
                                window.__onWitchBossVictory();
                            }
                        }
                    }
                    if (heroExp > 0) {
                        const parts = [];
                        if (killExp > 0) parts.push(`擊殺 +${killExp}`);
                        if (healCharExp > 0) {
                            const healNotes = [];
                            if (recoverUses > 0) healNotes.push(`單體 ${recoverUses}`);
                            if (groupHealUses > 0) healNotes.push(`三連 ${groupHealUses}`);
                            parts.push(`治療魔法 +${healCharExp}${healNotes.length ? `（${healNotes.join(' · ')} 次）` : ''}`);
                        }
                        if (partyBonusExp > 0) parts.push(`單人加成 +${partyBonusExp}`);
                        console.log(`[戰鬥結算] 角色 +${heroExp} EXP（${parts.join('、')}）`);
                    }
                } catch (e) {
                    console.error("上傳結算至資料庫時通訊失敗:", e);
                }
            }

            const deployPets = !this.partyBattle && Array.isArray(this.tierInfo?.deployPets) && this.tierInfo.deployPets.length
                ? this.tierInfo.deployPets
                : null;
            const skillList = (this.playerSkills?.length ? this.playerSkills : null)
                || (window.playerSkills?.length ? window.playerSkills : null)
                || this.tierInfo?.skills
                || [];
            const affinityLv = Number(skillList.find((s) => s.skillKey === 'life_pet_affinity')?.level || 0);

            const findDeployedPetUnit = (petId, formationSlot, battleSlot) => {
                const pid = Number(petId);
                const slot = Number(formationSlot);
                const bSlot = battleSlot != null ? Number(battleSlot) : null;
                return this.units.find((u) => u.id === `player-pet-${petId}-slot${slot}`)
                    || this.units.find((u) => Number(u.pet_db_id) === pid && Number(u.beastKingSlot) === slot)
                    || (bSlot != null
                        ? this.units.find((u) => Number(u.pet_db_id) === pid && Number(u.slotNumber) === bSlot)
                        : null)
                    || this.units.find((u) => Number(u.pet_db_id) === pid);
            };

            const settleOnePet = async (petId, myPetUnit, isMainPet, meta = {}) => {
                const charId = window.player?.char_id;
                const petName = meta.petName || myPetUnit?.name || '寵物';
                const formationSlot = meta.formationSlot ?? myPetUnit?.beastKingSlot ?? 3;
                const battleSlot = meta.battleSlot ?? myPetUnit?.slotNumber ?? 8;
                const emptyResult = {
                    petId, petName, formationSlot, battleSlot,
                    petKillExp: 0, partyBonusExp: 0, petExp: 0, petExpBase: 0,
                    affinityMult: 1, petKills: 0, leveledUp: false, applied: false,
                };
                if (!charId || !petId) return emptyResult;

                const resolveVictimLevel = (k) => {
                    if (k.victimLevel != null) return k.victimLevel;
                    const victim = this.units.find(u => u.id === k.victimId);
                    return victim?.level ?? 1;
                };
                const petLevel = myPetUnit?.level
                    ?? meta.petLevel
                    ?? window.player?.active_pet?.level
                    ?? 1;
                const petKills = (win && myPetUnit)
                    ? this.killLog.filter(k => k.killerId === myPetUnit.id).length
                    : 0;
                const petKillExp = (win && myPetUnit)
                    ? sumKillExpForKills(this.killLog, myPetUnit.id, resolveVictimLevel, petLevel)
                    : 0;
                const totalBattleKillExp = win
                    ? sumTotalKillExpForKills(this.killLog, resolveVictimLevel, petLevel)
                    : 0;
                const partyBonusExp = win ? calcPartyBonusExp(totalBattleKillExp, 1) : 0;
                const petExpBase = petKillExp + partyBonusExp;
                // Server applies affinity; server also recomputes EXP from kills.
                const previewAffinity = applyPetAffinityMult(petExpBase, affinityLv);
                const finalHp = Math.max(0, Number(myPetUnit?.curHp ?? meta.fallbackHp) || 0);
                const finalMp = Math.max(0, Number(myPetUnit?.curMp ?? myPetUnit?.mp ?? meta.fallbackMp) || 0);
                const petKillPayload = (win && myPetUnit)
                    ? this.killLog
                        .filter((k) => k.monsterKey && k.killerId === myPetUnit.id)
                        .map((k) => ({
                            monsterKey: k.monsterKey,
                            victimLevel: resolveVictimLevel(k),
                            killer: 'pet',
                        }))
                    : [];
                const battleKillPayload = win
                    ? this.killLog.filter((k) => k.monsterKey).map((k) => ({
                        monsterKey: k.monsterKey,
                        victimLevel: resolveVictimLevel(k),
                        killer: (myPetUnit && k.killerId === myPetUnit.id) ? 'pet' : 'hero',
                    }))
                    : [];

                let leveledUp = false;
                let applied = false;
                let petExp = 0;
                let affinityMult = 1;
                try {
                    const resp = await fetch('https://molai.mycloudnas.com:3001/update-pet-battle-result', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            charId,
                            petId,
                            currentHp: finalHp,
                            currentMp: finalMp,
                            win: !!win,
                            fled: false,
                            kills: petKillPayload,
                            battleKills: battleKillPayload,
                        }),
                    });
                    const data = await resp.json();
                    if (data.success) {
                        applied = true;
                        leveledUp = !!data.leveledUp;
                        petExp = Number(data.expApplied ?? previewAffinity.exp) || 0;
                        affinityMult = Number(data.affinityMult ?? previewAffinity.mult) || 1;
                        if (leveledUp) this._petLeveledUp = true;
                        if (isMainPet && (finalHp <= 0 || data.autoRest)) {
                            if (typeof window.updateMyPlayerPet === 'function') {
                                window.updateMyPlayerPet(null);
                            } else if (window.player) {
                                window.player.active_pet = null;
                            }
                            console.log('[戰鬥結算] 主寵 HP 歸零，已自動休戰');
                        } else if (isMainPet && window.player?.active_pet) {
                            window.player.active_pet.hp = data.hp ?? finalHp;
                            if (data.mp != null) window.player.active_pet.mp = data.mp;
                        }
                        if (petExp > 0) {
                            const parts = [];
                            if (petKillExp > 0) parts.push(`擊殺 +${petKillExp}`);
                            if (partyBonusExp > 0) parts.push(`單人加成 +${partyBonusExp}`);
                            if (affinityMult > 1) parts.push(`親和 x${affinityMult}`);
                            console.log(`[戰鬥結算] 寵物${petId} +${petExp} EXP（${parts.join('、')}）`);
                        }
                    } else {
                        console.warn('[戰鬥結算] 寵物 EXP 寫入失敗:', petId, data?.message || data);
                    }
                } catch (e) {
                    console.error('寵物結算失敗:', e);
                }
                return {
                    petId, petName, formationSlot, battleSlot,
                    petKillExp, partyBonusExp,
                    petExp: applied ? petExp : 0,
                    petExpBase,
                    affinityMult: applied ? affinityMult : 1,
                    petKills, leveledUp, applied,
                };
            };

            if (deployPets) {
                const activePetId = Number(window.player?.active_pet?.pet_id || this.tierInfo?.pet?.pet_id || 0);
                const results = [];
                for (const entry of deployPets) {
                    const pet = entry?.pet;
                    if (!pet?.pet_id) continue;
                    const formationSlot = Number(entry.slot || 3);
                    const battleSlot = entry.battleSlot ?? BEAST_KING_SLOT_TO_BATTLE_SLOT[formationSlot];
                    const myPetUnit = findDeployedPetUnit(pet.pet_id, formationSlot, battleSlot);
                    results.push(await settleOnePet(
                        pet.pet_id,
                        myPetUnit,
                        Number(pet.pet_id) === activePetId,
                        {
                            petName: pet.pet_name || pet.name || '寵物',
                            petLevel: pet.level,
                            formationSlot,
                            battleSlot,
                            fallbackHp: pet.hp,
                            fallbackMp: pet.mp,
                        },
                    ));
                }
                this._petSettlementResults = results;
            } else {
            const activePet = this.tierInfo?.pet || window.player?.active_pet;
            const myPetUnit = this.units.find(u =>
                u.id.startsWith('player-pet') || u.id === 'pet-main' || u.id === `pet-${window.myId}`
            );
            if (activePet?.pet_id) {
                const settled = await settleOnePet(
                    activePet.pet_id,
                    myPetUnit,
                    true,
                    {
                        petName: activePet.pet_name || activePet.name || '寵物',
                        petLevel: activePet.level,
                        formationSlot: 3,
                        battleSlot: myPetUnit?.slotNumber ?? 8,
                        fallbackHp: activePet.hp,
                        fallbackMp: activePet.mp,
                    },
                );
                this._petSettlementResults = [settled];
            }
            }
        }

        const summary = this.buildBattleResultSummary(win);
        await this.showBattleResultOverlay(summary);

        if (this.petLadder && !isFled) {
            if (summary.win && summary.goldAwarded > 0 && window.player) {
                window.player.gold = (Number(window.player.gold) || 0) + Number(summary.goldAwarded);
            }
            try {
                const { addSystemChatMessage } = await import('../modules/chat.js');
                const resultText = summary.win ? '勝利' : '落敗';
                const goldNote = summary.win && summary.goldAwarded
                    ? `，獲得 ${summary.goldAwarded}G`
                    : '';
                addSystemChatMessage(`寵物天梯：${resultText}${goldNote}`);
            } catch (e) { /* ignore */ }
        } else if (this.pvpBattle && !isFled) {
            try {
                const { addSystemChatMessage } = await import('../modules/chat.js');
                const resultText = summary.win ? '勝利' : '落敗';
                addSystemChatMessage(`切磋結束：${resultText}（不結算）`);
            } catch (e) { /* ignore */ }
        }

        window.isBattling = false;
        this.partyBattleEnded = true;
        if (typeof window.clearBattleBubbleEmoji === 'function') window.clearBattleBubbleEmoji();
        if (typeof window.sendBattleStatus === 'function') window.sendBattleStatus(false);
        if (typeof window.sendPlayerState === 'function' && window.player) {
            window.sendPlayerState({ ...window.player, isBattling: false });
        }
        this.shutdownBattleCanvas();

        if (this.petLadder || window._petLadderBattleActive) {
            window._petLadderBattleActive = false;
            this.removePetLadderSpeedButtons();
            if (typeof window.refreshWindmillShopAfterBattle === 'function') {
                try { await window.refreshWindmillShopAfterBattle(); } catch (e) { /* ignore */ }
            }
        }

        if (win && this.tierInfo?.floor5GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor5GuardVictory === 'function') {
            window.currentMapConfig.onFloor5GuardVictory();
        }
        if (win && this.tierInfo?.floor10GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor10GuardVictory === 'function') {
            window.currentMapConfig.onFloor10GuardVictory();
        }
        if (win && this.tierInfo?.floor15GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor15GuardVictory === 'function') {
            window.currentMapConfig.onFloor15GuardVictory();
        }
        if (win && this.tierInfo?.floor20GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor20GuardVictory === 'function') {
            window.currentMapConfig.onFloor20GuardVictory();
        }
        if (win && this.tierInfo?.floor25GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor25GuardVictory === 'function') {
            window.currentMapConfig.onFloor25GuardVictory();
        }
        if (win && this.tierInfo?.floor30GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor30GuardVictory === 'function') {
            window.currentMapConfig.onFloor30GuardVictory();
        }
        if (win && this.tierInfo?.floor35GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor35GuardVictory === 'function') {
            window.currentMapConfig.onFloor35GuardVictory();
        }
        if (win && this.tierInfo?.floor40GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor40GuardVictory === 'function') {
            window.currentMapConfig.onFloor40GuardVictory();
        }
        if (win && this.tierInfo?.floor45GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor45GuardVictory === 'function') {
            window.currentMapConfig.onFloor45GuardVictory();
        }
        if (win && this.tierInfo?.floor50GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor50GuardVictory === 'function') {
            window.currentMapConfig.onFloor50GuardVictory();
        }
        if (win && this.tierInfo?.floor55GuardBattle
            && window.currentMapConfig?.mapId === 'map004'
            && typeof window.currentMapConfig.onFloor55GuardVictory === 'function') {
            window.currentMapConfig.onFloor55GuardVictory();
        }
        if (win && this.tierInfo?.tutorialBattle && window.TutorialSystem?.onEvent) {
            window.TutorialSystem.onEvent('battle_won', {
                newLevel: window.player?.level,
                newBpPoints: window.player?.bp_points,
            });
        }
    }

    shutdownBattleCanvas() {
        if (this.resultOverlayEl) {
            this.resultOverlayEl.remove();
            this.resultOverlayEl = null;
        }
        this.removePetLadderSpeedButtons();
        const bcvs = document.getElementById(this.renderer?.canvas?.id || 'battleCanvas');
        if (bcvs) bcvs.style.display = 'none';
        if (this.timerDisplayEl) this.timerDisplayEl.style.display = 'none';
        const menuZone = document.getElementById('battle-menu-zone');
        if (menuZone) {
            menuZone.style.display = 'none';
            menuZone.style.pointerEvents = 'none';
        }
        if (this.menuZone) {
            this.menuZone.style.display = 'none';
            this.menuZone.style.pointerEvents = 'none';
        }
        const gCanvas = document.getElementById('gCanvas');
        if (gCanvas) {
            gCanvas.style.opacity = 1;
            if (!window.isBattling && window.currentMapConfig?.mapId !== 'map004') {
                gCanvas.style.display = 'block';
            }
        }
        if (!window.isBattling && window.currentMapConfig?.mapId === 'map004') {
            const map004Renderer = window.currentMapConfig?.three?.renderer;
            if (map004Renderer?.domElement) map004Renderer.domElement.style.display = 'block';
        }
        if (typeof window.restoreMapBGM === 'function') window.restoreMapBGM();
        if (window.currentMapConfig?.mapId === 'map004' && typeof window.currentMapConfig.refreshRemotePlayersAfterBattle === 'function') {
            window.currentMapConfig.refreshRemotePlayersAfterBattle();
        }
        window.battleSceneSnapshot = null;
        window.battleGroundSnapshot = null;
        if (window.currentBattleController === this) window.currentBattleController = null;
        window.__battleChatBubble = null;
        window.dispatchEvent(new CustomEvent('pika-battle-teardown'));
    }

    findUnit(unitId) { return this.units.find(u => u.id === unitId); }

    runIntroEntrance() {
        return Promise.all(this.units.map(u => {
            if (!u.pos3D) this.initUnitPos3D(u, true);
            const home = this.getUnitHome3D(u);
            return new Promise(resolve => this.moveSmooth3D(u, home, resolve));
        }));
    }

    async triggerIntroCamera() {
        this.gameState.phase = 'intro';
        await this.runIntroEntrance();

        if (!window.isBattling || this._exitedBattle) return;
        if (this._skipPetLadderPlayback) {
            if (this.endPayload) this.tryFinalizeBattle();
            return;
        }

        if (this.partyBattle) {
            this.serverRound = 1;
            this.gameState.phase = 'post_execution';
            this.notifyAnimationDone();
            if (this.pendingDecisionDeadlineMs) {
                this.applyDecisionWindow(this.pendingDecisionDeadlineMs);
            }
            return;
        }

        if (this.gameState.countdown > 0) {
            this.startDecisionPhase();
        }
    }

    triggerCombatAttackCamera(attacker, target) {
        const pAttacker = attacker.pos3D || this.renderer.getSlot3D(attacker.slotNumber);
        const pTarget = target.pos3D || this.renderer.getSlot3D(target.slotNumber);
        const midX = (pAttacker.x + pTarget.x) / 2;
        const midZ = (pAttacker.z + pTarget.z) / 2;

        this.renderer.playCameraSequence([
            { cam: { x: this.renderer.camera.position.x, y: this.renderer.camera.position.y, z: this.renderer.camera.position.z }, look: { x: midX, y: 0, z: midZ }, duration: 0.1 },
            { cam: { x: midX - 3, y: 3, z: midZ + 5 }, look: { x: midX, y: 1, z: midZ }, duration: 0.4 }
        ]);
    }

    triggerVictoryCamera() {
        this.renderer.playCameraSequence([
            { cam: { x: -15, y: 10, z: 14 }, look: { x: -2, y: 1, z: 0 }, duration: 0.1 },
            { cam: { x: -8, y: 6, z: 16 }, look: { x: -2, y: 1, z: 0 }, duration: 1.2 },
            { cam: { x: 8, y: 6, z: 15 }, look: { x: -2, y: 1, z: 0 }, duration: 1.2 }
        ]);
    }

    // 🌟 萬能定錨鎖定：箭頭函數確保 this 一直指向 GameController 實例
    loop = () => {
        const delta = this.clock.getDelta();
        this.renderer.render(this.units, this.gameState, delta);

        if (window.isBattling) {
            requestAnimationFrame(this.loop);
        }
    }
}
