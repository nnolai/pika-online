/** 寵物店精鍊石兌換配方（server / Node） */

const IMPRINT_TO_LV1 = [251, 202, 217, 220];
const IMPRINT_TO_LV2 = [201, 203, 216, 219, 221, 227, 228];
const IMPRINT_TO_LV3 = [214, 218, 223, 224, 229, 230, 235, 237];

const PET_SHOP_EXCHANGE_RECIPES = [];

IMPRINT_TO_LV1.forEach((itemId) => {
    PET_SHOP_EXCHANGE_RECIPES.push({
        id: `imprint_${itemId}_stone_lv1`,
        shopType: 'pet',
        section: 'imprint',
        costs: [{ itemId, qty: 1 }],
        reward: { itemId: 181, qty: 1 },
    });
});

IMPRINT_TO_LV2.forEach((itemId) => {
    PET_SHOP_EXCHANGE_RECIPES.push({
        id: `imprint_${itemId}_stone_lv2`,
        shopType: 'pet',
        section: 'imprint',
        costs: [{ itemId, qty: 1 }],
        reward: { itemId: 182, qty: 1 },
    });
});

IMPRINT_TO_LV3.forEach((itemId) => {
    PET_SHOP_EXCHANGE_RECIPES.push({
        id: `imprint_${itemId}_stone_lv3`,
        shopType: 'pet',
        section: 'imprint',
        costs: [{ itemId, qty: 1 }],
        reward: { itemId: 183, qty: 1 },
    });
});

for (let tier = 1; tier <= 10; tier++) {
    PET_SHOP_EXCHANGE_RECIPES.push({
        id: `stone_lv${tier}_scroll`,
        shopType: 'pet',
        section: 'stone',
        costs: [{ itemId: 180 + tier, qty: 10 }],
        reward: { itemId: 190 + tier, qty: 1 },
    });
}

const RECIPE_BY_ID = Object.fromEntries(PET_SHOP_EXCHANGE_RECIPES.map((r) => [r.id, r]));

function getPetShopExchangeRecipe(recipeId) {
    return RECIPE_BY_ID[String(recipeId || '')] || null;
}

module.exports = {
    PET_SHOP_EXCHANGE_RECIPES,
    getPetShopExchangeRecipe,
};
