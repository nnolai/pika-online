// weapon_craft_config.js — 武器鍛造配方（伺服器用；客戶端已內嵌於 function/craft_ui.js，請保持兩檔公式同步）

const CRAFT_BASE = { sword: 400, axe: 410, spear: 420, bow: 430 };

const CRAFT_SKILL_MAP = {
    life_craft_sword: 'sword',
    life_craft_axe: 'axe',
    life_craft_spear: 'spear',
    life_craft_bow: 'bow',
};

function getWoodItemId(tier) {
    return 300 + tier;
}

function getOreItemId(tier) {
    return 310 + tier;
}

function getCraftRecipe(tier, getItemName) {
    const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
    const materials = [
        { itemId: getWoodItemId(t), qty: 5 },
        { itemId: getOreItemId(t), qty: 5 },
    ];
    if (t >= 2) {
        materials.push({ itemId: getWoodItemId(t - 1), qty: 2 });
        materials.push({ itemId: getOreItemId(t - 1), qty: 2 });
    }
    if (typeof getItemName === 'function') {
        materials.forEach((m) => {
            m.label = getItemName(m.itemId) || ('物品' + m.itemId);
        });
    }
    return { tier: t, materials, mpCost: 20 * t };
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

function computeCraftSkillExp(skillLv, weaponTier) {
    const diff = (skillLv || 1) - (weaponTier || 1);
    return diff >= 0 ? Math.max(5, 20 - 5 * diff) : 5;
}

function formatRecipeSummary(recipe) {
    if (!recipe?.materials?.length) return '';
    const parts = recipe.materials.map((m) => (m.label || ('#' + m.itemId)) + '×' + m.qty);
    parts.push('MP ' + recipe.mpCost);
    return parts.join('、');
}

function formatRecipeDetailLines(getItemName) {
    const lines = [];
    for (let t = 1; t <= 3; t++) {
        const r = getCraftRecipe(t, getItemName);
        lines.push('LV' + t + '：' + formatRecipeSummary(r));
    }
    lines.push('LV4–10 依此類推（5×T級木礦 + 2×(T-1)級木礦，MP 20×T）');
    return lines.join('\n');
}

const api = {
    CRAFT_BASE,
    CRAFT_SKILL_MAP,
    getWoodItemId,
    getOreItemId,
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
    window.WeaponCraftConfig = api;
}
