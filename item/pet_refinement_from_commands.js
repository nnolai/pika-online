// item/pet_refinement_from_commands.js — 寵物指令格精修（瀏覽器 / 手冊）
(function (root) {
    const REFINEMENT_BASE_PCT = 10;
    const REFINEMENT_PCT_PER_LEVEL = 5;
    const BP_REFINEMENT_PER_LEVEL = 5;

    function parsePetSkillCommand(cmd) {
        const m = String(cmd || '').match(/^skill_(.+)_lv(\d+)$/);
        return m ? { skillKey: m[1], level: parseInt(m[2], 10) || 1 } : null;
    }

    function getSkillMeta(skillKey) {
        if (root.SKILL_DATABASE?.[skillKey]) return root.SKILL_DATABASE[skillKey];
        return REFINEMENT_SKILL_META[skillKey] || null;
    }

    const REFINEMENT_SKILL_META = {
        life_hit_refinement: { subCategory: 'refinement', skillKind: 'hit_refinement', basePct: 10, pctPerLevel: 5 },
        life_evade_refinement: { subCategory: 'refinement', skillKind: 'evade_refinement', basePct: 10, pctPerLevel: 5 },
        life_crit_refinement: { subCategory: 'refinement', skillKind: 'crit_refinement', basePct: 10, pctPerLevel: 5 },
        life_ctr_refinement: { subCategory: 'refinement', skillKind: 'ctr_refinement', basePct: 10, pctPerLevel: 5 },
        life_vit_refinement: { subCategory: 'refinement', skillKind: 'bp_refinement', bpStat: 'vit', bpPerLevel: 5 },
        life_str_refinement: { subCategory: 'refinement', skillKind: 'bp_refinement', bpStat: 'str', bpPerLevel: 5 },
        life_tgh_refinement: { subCategory: 'refinement', skillKind: 'bp_refinement', bpStat: 'tgh', bpPerLevel: 5 },
        life_agi_refinement: { subCategory: 'refinement', skillKind: 'bp_refinement', bpStat: 'agi', bpPerLevel: 5 },
        life_mag_refinement: { subCategory: 'refinement', skillKind: 'bp_refinement', bpStat: 'mag', bpPerLevel: 5 },
    };

    function isPetRefinementSkillMeta(meta) {
        if (!meta) return false;
        if (meta.subCategory === 'refinement') return true;
        return meta.skillKind === 'hit_refinement'
            || meta.skillKind === 'evade_refinement'
            || meta.skillKind === 'crit_refinement'
            || meta.skillKind === 'ctr_refinement'
            || meta.skillKind === 'bp_refinement';
    }

    function computeRefinementPctBonus(level, basePct, pctPerLevel) {
        const lv = Math.max(1, level || 1);
        return (basePct ?? REFINEMENT_BASE_PCT) + (lv - 1) * (pctPerLevel ?? REFINEMENT_PCT_PER_LEVEL);
    }

    function calcPetBP(pet) {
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

    function calcStatsFromBP(bp) {
        const v = bp.vit || 0, s = bp.str || 0, t = bp.tgh || 0, a = bp.agi || 0, m = bp.mag || 0;
        const f = Math.floor;
        return {
            hp: f(50 + v * 10 + s * 2 + t * 2 + a * 2 + m),
            mp: f(20 + v * 2 + s * 2 + t * 2 + a * 2 + m * 20),
            atk: f(20 + v + s * 3 + t * 0.5 + a * 0.5 + m * 1.5),
            def: f(v + s * 0.5 + t * 3 + a * 0.5 + m * 0.75),
            agi: f(v + s * 0.5 + t * 0.5 + a * 3 + m * 0.75),
        };
    }

    function applyBpRefinementToBP(bp, skills) {
        const out = { vit: 0, str: 0, tgh: 0, agi: 0, mag: 0, ...bp };
        for (const sk of skills || []) {
            const meta = sk.meta || {};
            if (meta.skillKind !== 'bp_refinement' || !meta.bpStat) continue;
            const perLevel = meta.bpPerLevel ?? BP_REFINEMENT_PER_LEVEL;
            out[meta.bpStat] = (out[meta.bpStat] || 0) + perLevel * Math.max(1, sk.level || 1);
        }
        return out;
    }

    function sumPctRefinement(skills, kind) {
        let sum = 0;
        for (const sk of skills || []) {
            const meta = sk.meta || {};
            if (meta.skillKind !== kind) continue;
            sum += computeRefinementPctBonus(sk.level || 1, meta.basePct, meta.pctPerLevel);
        }
        return sum;
    }

    function parsePetRefinementSkillsFromCommands(aiCommands, skillMetaResolver) {
        const resolve = skillMetaResolver || getSkillMeta;
        const out = [];
        for (const cmd of aiCommands || []) {
            const parsed = parsePetSkillCommand(cmd);
            if (!parsed) continue;
            const meta = resolve(parsed.skillKey);
            if (!isPetRefinementSkillMeta(meta)) continue;
            out.push({ skillKey: parsed.skillKey, level: parsed.level, meta });
        }
        return out;
    }

    function buildPetCombatFromPet(pet, skillMetaResolver) {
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
        const stats = calcStatsFromBP(refinedBP);
        const pctBonus = {
            hit: sumPctRefinement(refinementSkills, 'hit_refinement'),
            evade: sumPctRefinement(refinementSkills, 'evade_refinement'),
            crit: sumPctRefinement(refinementSkills, 'crit_refinement'),
            ctr: sumPctRefinement(refinementSkills, 'ctr_refinement'),
        };
        const statDelta = {
            atk: stats.atk - baseStats.atk,
            def: stats.def - baseStats.def,
            agi: stats.agi - baseStats.agi,
            hp: stats.hp - baseStats.hp,
            mp: stats.mp - baseStats.mp,
        };
        return { baseBP, refinedBP, baseStats, stats, bpBonus, pctBonus, statDelta, refinementSkills };
    }

    root.PetRefinementFromCommands = {
        isPetRefinementSkillMeta,
        parsePetRefinementSkillsFromCommands,
        buildPetCombatFromPet,
        getRefinementSkillMeta: (skillKey) => REFINEMENT_SKILL_META[skillKey] || null,
    };
})(typeof window !== 'undefined' ? window : globalThis);
