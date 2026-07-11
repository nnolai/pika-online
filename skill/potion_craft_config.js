// potion_craft_config.js — 體力／魔力藥製造配方（伺服器用；客戶端內嵌於 function/craft_ui.js）

const CRAFT_BASE = { hp_potion: 500, mp_potion: 510 };

const CRAFT_SKILL_MAP = {
    life_craft_hp_potion: 'hp_potion',
    life_craft_mp_potion: 'mp_potion',
};

const HP_IMPRINT_ID = 251;
const MP_IMPRINT_ID = 202;
const MP_COST = 10;

function getHpPotionMaterialId(tier) {
    const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
    if (t === 1) return 3;
    if (t === 2) return 32;
    return 500 + t - 1;
}

function getMpPotionMaterialId(tier) {
    const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
    if (t === 1) return 3;
    if (t === 2) return 33;
    return 510 + t - 1;
}

function getImprintId(craftClass) {
    return craftClass === 'mp_potion' ? MP_IMPRINT_ID : HP_IMPRINT_ID;
}

function getCraftRecipe(craftClass, tier, getItemName) {
    const cls = craftClass === 'mp_potion' ? 'mp_potion' : 'hp_potion';
    const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
    const matId = cls === 'mp_potion' ? getMpPotionMaterialId(t) : getHpPotionMaterialId(t);
    const materials = [
        { itemId: matId, qty: 1 },
        { itemId: getImprintId(cls), qty: 1 },
    ];
    if (typeof getItemName === 'function') {
        materials.forEach((m) => {
            m.label = getItemName(m.itemId) || ('物品' + m.itemId);
        });
    }
    return { tier: t, materials, mpCost: MP_COST };
}

function getCraftOutputItemId(craftClass, tier) {
    const base = CRAFT_BASE[craftClass];
    if (!base) return null;
    const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
    return base + t;
}

function getCraftClassForSkill(skillKey) {
    return CRAFT_SKILL_MAP[skillKey] || null;
}

function computePotionCraftSkillExp(skillLv, tier) {
    const diff = (skillLv || 1) - (tier || 1);
    if (diff <= 0) return 10;
    if (diff === 1) return 5;
    return 0;
}

function formatRecipeSummary(recipe) {
    if (!recipe?.materials?.length) return '';
    const parts = recipe.materials.map((m) => (m.label || ('#' + m.itemId)) + '×' + m.qty);
    parts.push('MP ' + recipe.mpCost);
    return parts.join('、');
}

function formatRecipeDetailLines(craftClass, getItemName) {
    const lines = [];
    for (let t = 1; t <= 3; t++) {
        const r = getCraftRecipe(craftClass, t, getItemName);
        lines.push('LV' + t + '：' + formatRecipeSummary(r));
    }
    if (craftClass === 'hp_potion') {
        lines.push('LV4–10：上一級體力藥×1 + 妖草曼陀羅印記×1，MP 10');
    } else {
        lines.push('LV4–10：上一級魔力藥×1 + 妖嬈曼陀羅印記×1，MP 10');
    }
    lines.push('技能 EXP：同級 +10、低一級 +5、低兩級 +0');
    return lines.join('\n');
}

const api = {
    CRAFT_BASE,
    CRAFT_SKILL_MAP,
    MP_COST,
    getCraftRecipe,
    getCraftOutputItemId,
    getCraftClassForSkill,
    computePotionCraftSkillExp,
    formatRecipeSummary,
    formatRecipeDetailLines,
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
}
