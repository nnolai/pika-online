// armor_craft_config.js — 防具製作配方（伺服器用；客戶端已內嵌於 function/craft_ui.js，請保持兩檔公式同步）

const CRAFT_BASE = { body: 450, feet: 460, head: 470, mage_head: 480 };

const CRAFT_SKILL_MAP = {
    life_craft_body: 'body',
    life_craft_feet: 'feet',
    life_craft_head: 'head',
    life_craft_mage_head: 'mage_head',
};

function getWoodItemId(tier) {
    return 300 + tier;
}

function getOreItemId(tier) {
    return 310 + tier;
}

function getFurItemId(tier) {
    return 320 + tier;
}

function getThreadItemId(tier) {
    return 330 + tier;
}

function clampTier(tier) {
    return Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
}

function labelMaterials(materials, getItemName) {
    if (typeof getItemName !== 'function') return materials;
    materials.forEach((m) => {
        m.label = getItemName(m.itemId) || ('物品' + m.itemId);
    });
    return materials;
}

function getBodyRecipe(t) {
    if (t === 1) {
        return [
            { itemId: getThreadItemId(1), qty: 5 },
            { itemId: getFurItemId(1), qty: 5 },
        ];
    }
    return [
        { itemId: getThreadItemId(t - 1), qty: 2 },
        { itemId: getFurItemId(t - 1), qty: 2 },
        { itemId: getThreadItemId(t), qty: 5 },
        { itemId: getFurItemId(t), qty: 5 },
    ];
}

function getFeetRecipe(t) {
    if (t === 1) {
        return getBodyRecipe(1);
    }
    return [
        { itemId: getWoodItemId(t - 1), qty: 2 },
        { itemId: getOreItemId(t - 1), qty: 2 },
        { itemId: getThreadItemId(t), qty: 5 },
        { itemId: getFurItemId(t), qty: 5 },
    ];
}

function getHeadRecipe(t) {
    if (t === 1) {
        return getBodyRecipe(1);
    }
    return [
        { itemId: getWoodItemId(t), qty: 4 },
        { itemId: getThreadItemId(t), qty: 5 },
        { itemId: getFurItemId(t), qty: 5 },
    ];
}

function getMageHeadRecipe(t) {
    if (t === 1) {
        return getBodyRecipe(1);
    }
    return [
        { itemId: getOreItemId(t), qty: 4 },
        { itemId: getThreadItemId(t), qty: 5 },
        { itemId: getFurItemId(t), qty: 5 },
    ];
}

const RECIPE_BUILDERS = {
    body: getBodyRecipe,
    feet: getFeetRecipe,
    head: getHeadRecipe,
    mage_head: getMageHeadRecipe,
};

function getCraftRecipe(craftClass, tier, getItemName) {
    const t = clampTier(tier);
    const builder = RECIPE_BUILDERS[craftClass];
    if (!builder) return { tier: t, materials: [], mpCost: 20 * t };
    const materials = labelMaterials(builder(t), getItemName);
    return { tier: t, materials, mpCost: 20 * t };
}

function getCraftOutputItemId(craftClass, tier) {
    const base = CRAFT_BASE[craftClass];
    if (!base) return null;
    return base + clampTier(tier);
}

function getCraftClassForSkill(skillKey) {
    return CRAFT_SKILL_MAP[skillKey] || null;
}

function computeCraftSkillExp(skillLv, armorTier) {
    const diff = (skillLv || 1) - (armorTier || 1);
    return diff >= 0 ? Math.max(5, 20 - 5 * diff) : 5;
}

function formatRecipeSummary(recipe) {
    if (!recipe?.materials?.length) return '';
    const parts = recipe.materials.map((m) => (m.label || ('#' + m.itemId)) + '×' + m.qty);
    parts.push('MP ' + recipe.mpCost);
    return parts.join('、');
}

const EXTRAPOLATION_NOTES = {
    body: 'LV5–10 依此類推（2×(T-1)線皮 + 5×T線 + 5×T皮，MP 20×T）',
    feet: 'LV5–10 依此類推（2×(T-1)木礦 + 5×T線 + 5×T皮，MP 20×T）',
    head: 'LV5–10 依此類推（4×T木 + 5×T線 + 5×T皮，MP 20×T）',
    mage_head: 'LV5–10 依此類推（4×T礦 + 5×T線 + 5×T皮，MP 20×T）',
};

function formatRecipeDetailLines(craftClass, getItemName) {
    const lines = [];
    for (let t = 1; t <= 4; t++) {
        const r = getCraftRecipe(craftClass, t, getItemName);
        lines.push('LV' + t + '：' + formatRecipeSummary(r));
    }
    lines.push(EXTRAPOLATION_NOTES[craftClass] || 'LV5–10 依此類推（MP 20×T）');
    return lines.join('\n');
}

const api = {
    CRAFT_BASE,
    CRAFT_SKILL_MAP,
    getWoodItemId,
    getOreItemId,
    getFurItemId,
    getThreadItemId,
    getCraftRecipe,
    getCraftOutputItemId,
    getCraftClassForSkill,
    computeCraftSkillExp,
    formatRecipeSummary,
    formatRecipeDetailLines,
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
}

if (typeof window !== 'undefined') {
    window.ArmorCraftConfig = api;
}
