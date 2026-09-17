// shared_export.js
// 將 BattleEngine / MonsterDB / skill_database 嘅核心 metadata export 成 JSON，
// 畀 Godot client 透過 /api/shared/* endpoint 攞。
//
// 設計原則：metadata 變動頻率低(僅 balance 改動時 export)，
// runtime data(player state / session) 唔出。

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const OUT_DIR = path.join(__dirname, 'shared_export');

async function loadBE() {
    return await import(pathToFileURL(path.join(__dirname, 'battle', 'BattleEngine.js')).href);
}

function ensureDir(dir) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function exportSkillMeta() {
    const BE = await loadBE();
    const skillDb = require('./skill/skill_database.cjs');

    // SKILL_CATALOG 可能包喺 { SKILL_CATALOG } 或者 root
    const catalog = (skillDb.SKILL_CATALOG && typeof skillDb.SKILL_CATALOG === 'object')
        ? skillDb.SKILL_CATALOG
        : skillDb;

    // 抽 skill_database.cjs 嘅 skill_meta + BE 公式常數
    const skillMeta = {};
    for (const [key, meta] of Object.entries(catalog)) {
        if (!meta || typeof meta !== 'object') continue;
        if (!meta.skillKey && !meta.skill_key) continue;
        skillMeta[key] = {
            skillKey: meta.skillKey || meta.skill_key || key,
            name: meta.name || key,
            category: meta.category || '',
            subCategory: meta.subCategory || meta.sub_category || '',
            skillKind: meta.skillKind || meta.skill_kind || '',
            effectId: meta.effectId || meta.effect_id || '',
            baseMp: Number(meta.baseMp ?? meta.base_mp_cost ?? 0),
            baseMpCost: Number(meta.baseMpCost ?? meta.base_mp_cost ?? 0),
            maxLevel: Number(meta.maxLevel ?? meta.max_level ?? 10),
            description: meta.description || '',
            targetType: meta.targetType || meta.target_type || 'single',
            isMagic: !!(meta.isMagic ?? meta.is_magic),
            isHeal: !!(meta.isHeal ?? meta.is_heal),
            weaponClass: meta.weaponClass || meta.weapon_class || '',
            element: meta.element || '',
            targetsSelf: !!(meta.targetsSelf ?? meta.targets_self),
            powerMult: Number(meta.powerMult ?? meta.power_mult ?? 0),
            craftClass: meta.craftClass || meta.craft_class || '',
            bpStat: meta.bpStat || meta.bp_stat || '',
            bpPerLevel: Number(meta.bpPerLevel ?? meta.bp_per_level ?? 0),
            mpPerLevel: Number(meta.mpPerLevel ?? meta.mp_per_level ?? 0),
            hpPerLevel: Number(meta.hpPerLevel ?? meta.hp_per_level ?? 0),
            basePct: Number(meta.basePct ?? meta.base_pct ?? 0),
            pctPerLevel: Number(meta.pctPerLevel ?? meta.pct_per_level ?? 0),
            requiresUnarmed: !!(meta.requiresUnarmed ?? meta.requires_unarmed),
            learnPrice: Number(meta.learnPrice ?? meta.learn_price ?? 0),
        };
    }

    // BE 公式常數
    const constants = {
        CRIT_ATK_MULT: BE.CRIT_ATK_MULT,
        BASE_CRIT_RATE: BE.BASE_CRIT_RATE,
        BASE_COUNTER_RATE: BE.BASE_COUNTER_RATE,
        MAX_COUNTER_CHAIN: BE.MAX_COUNTER_CHAIN,
        BASE_EVADE_RATE: BE.BASE_EVADE_RATE,
        MIN_EVADE_RATE: BE.MIN_EVADE_RATE,
        MAX_EVADE_RATE: BE.MAX_EVADE_RATE,
        MIN_HIT_RATE: BE.MIN_HIT_RATE,
        MAX_HIT_RATE: BE.MAX_HIT_RATE,
        KILL_EXP_PER_MONSTER: BE.KILL_EXP_PER_MONSTER,
        KILL_EXP_LEVEL_MULT: BE.KILL_EXP_LEVEL_MULT,
        KILL_EXP_MULT_EARLY: BE.KILL_EXP_MULT_EARLY,
        KILL_EXP_MULT_MID: BE.KILL_EXP_MULT_MID,
        KILL_EXP_MULT_HIGH: BE.KILL_EXP_MULT_HIGH,
        KILL_EXP_MULT_LATE: BE.KILL_EXP_MULT_LATE,
        KILL_EXP_ANCHOR_EARLY: BE.KILL_EXP_ANCHOR_EARLY,
        KILL_EXP_ANCHOR_MID: BE.KILL_EXP_ANCHOR_MID,
        KILL_EXP_ANCHOR_HIGH: BE.KILL_EXP_ANCHOR_HIGH,
        REFINEMENT_BASE_PCT: BE.REFINEMENT_BASE_PCT,
        REFINEMENT_PCT_PER_LEVEL: BE.REFINEMENT_PCT_PER_LEVEL,
        FLEE_SUCCESS_RATE: BE.FLEE_SUCCESS_RATE,
        PARTY_HERO_SLOTS: BE.PARTY_HERO_SLOTS,
        BATTLE_LAYOUT_COLS: BE.BATTLE_LAYOUT_COLS,
        BATTLE_LAYOUT_ROWS: BE.BATTLE_LAYOUT_ROWS,
        FRONT_ROW_BYPASS_DEPTH: BE.FRONT_ROW_BYPASS_DEPTH,
    };

    return { skillMeta, constants };
}

async function exportMonsterDb() {
    const BE = await loadBE();
    const { MonsterDB } = require('./pet/MonsterDB.js');

    // MonsterDB 每隻怪獸抽出對 AI / 戰鬥有用嘅欄
    const out = {};
    for (const [key, mon] of Object.entries(MonsterDB)) {
        if (!mon || typeof mon !== 'object') continue;
        out[key] = {
            monsterKey: key,
            name: mon.name || key,
            element: mon.element || '',
            weaponClass: mon.weapon_class || '',
            baseBP: mon.baseBP || mon.bp || null,
            aiCommands: Array.isArray(mon.ai_commands) ? mon.ai_commands.slice() : [],
            traitAction: mon.trait_action || mon.combat_trait || '',
            drops: mon.drops || null,
            monsterKind: mon.monster_kind || '',
        };
    }

    return out;
}

async function exportPetScaling() {
    const BE = await loadBE();
    return {
        min: BE.PET_SCALE_MIN,
        max: BE.PET_SCALE_MAX,
        weightTable: BE.PET_SCALE_WEIGHT_TABLE.map(e => ({
            scale: e.scale,
            weight: e.weight,
        })),
    };
}

async function exportRefinement() {
    // 紋理系統常數 + skill database 內標記為 refinement 嘅技能
    const BE = await loadBE();
    const skillDb = require('./skill/skill_database.cjs');
    const catalog = (skillDb.SKILL_CATALOG && typeof skillDb.SKILL_CATALOG === 'object')
        ? skillDb.SKILL_CATALOG
        : skillDb;

    const refinementSkills = {};
    for (const [key, meta] of Object.entries(catalog)) {
        if (!meta) continue;
        const subCat = meta.subCategory || meta.sub_category || '';
        const skillKind = meta.skillKind || meta.skill_kind || '';
        const isRefinement = (subCat === 'refinement')
            || String(skillKind).endsWith('_refinement')
            || skillKind === 'bp_refinement';
        if (!isRefinement) continue;
        refinementSkills[key] = {
            skillKey: key,
            skillKind: skillKind,
            subCategory: subCat,
            maxLevel: Number(meta.maxLevel || meta.max_level || 10),
            baseMp: Number(meta.baseMp || meta.base_mp_cost || 0),
            basePct: Number(meta.basePct || meta.base_pct || 0),
            pctPerLevel: Number(meta.pctPerLevel || meta.pct_per_level || 0),
            bpStat: meta.bpStat || meta.bp_stat || '',
            bpPerLevel: Number(meta.bpPerLevel || meta.bp_per_level || 0),
        };
    }

    return {
        basePct: BE.REFINEMENT_BASE_PCT,
        pctPerLevel: BE.REFINEMENT_PCT_PER_LEVEL,
        skills: refinementSkills,
    };
}

async function buildManifest() {
    return {
        version: '1',
        generatedAt: new Date().toISOString(),
        endpoints: {
            skillMeta: '/api/shared/skill_meta.json',
            monsterDb: '/api/shared/monster_db.json',
            petScaling: '/api/shared/pet_scaling.json',
            refinement: '/api/shared/refinement.json',
        },
    };
}

async function exportAll() {
    ensureDir(OUT_DIR);

    const skillMeta = await exportSkillMeta();
    const monsterDb = await exportMonsterDb();
    const petScaling = await exportPetScaling();
    const refinement = await exportRefinement();
    const manifest = await buildManifest();

    fs.writeFileSync(
        path.join(OUT_DIR, 'skill_meta.json'),
        JSON.stringify(skillMeta, null, 2)
    );
    fs.writeFileSync(
        path.join(OUT_DIR, 'monster_db.json'),
        JSON.stringify(monsterDb, null, 2)
    );
    fs.writeFileSync(
        path.join(OUT_DIR, 'pet_scaling.json'),
        JSON.stringify(petScaling, null, 2)
    );
    fs.writeFileSync(
        path.join(OUT_DIR, 'refinement.json'),
        JSON.stringify(refinement, null, 2)
    );
    fs.writeFileSync(
        path.join(OUT_DIR, 'manifest.json'),
        JSON.stringify(manifest, null, 2)
    );

    return {
        manifest,
        counts: {
            skills: Object.keys(skillMeta.skillMeta).length,
            monsters: Object.keys(monsterDb).length,
            refinementSkills: Object.keys(refinement.skills).length,
        },
    };
}

module.exports = {
    exportAll,
    exportSkillMeta,
    exportMonsterDb,
    exportPetScaling,
    exportRefinement,
    OUT_DIR,
};

if (require.main === module) {
    exportAll().then(r => {
        console.log('shared export done', r);
    }).catch(err => {
        console.error('export failed', err);
        process.exit(1);
    });
}
