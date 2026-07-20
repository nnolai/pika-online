// item/pet_shop_exchange.js — 寵物店精鍊石兌換配方（瀏覽器）
(function (root) {
    const IMPRINT_TO_LV1 = [251, 202, 217, 220];
    const IMPRINT_TO_LV2 = [201, 203, 216, 219, 221, 227, 228];
    const IMPRINT_TO_LV3 = [214, 218, 223, 224, 229, 230, 235, 237];

    const recipes = [];

    IMPRINT_TO_LV1.forEach((itemId) => {
        recipes.push({
            id: `imprint_${itemId}_stone_lv1`,
            shopType: 'pet',
            section: 'imprint',
            costs: [{ itemId, qty: 1 }],
            reward: { itemId: 181, qty: 1 },
        });
    });

    IMPRINT_TO_LV2.forEach((itemId) => {
        recipes.push({
            id: `imprint_${itemId}_stone_lv2`,
            shopType: 'pet',
            section: 'imprint',
            costs: [{ itemId, qty: 1 }],
            reward: { itemId: 182, qty: 1 },
        });
    });

    IMPRINT_TO_LV3.forEach((itemId) => {
        recipes.push({
            id: `imprint_${itemId}_stone_lv3`,
            shopType: 'pet',
            section: 'imprint',
            costs: [{ itemId, qty: 1 }],
            reward: { itemId: 183, qty: 1 },
        });
    });

    for (let tier = 1; tier <= 10; tier++) {
        recipes.push({
            id: `stone_lv${tier}_scroll`,
            shopType: 'pet',
            section: 'stone',
            costs: [{ itemId: 180 + tier, qty: 10 }],
            reward: { itemId: 190 + tier, qty: 1 },
        });
    }

    root.PET_SHOP_EXCHANGE_RECIPES = recipes;
})(typeof window !== 'undefined' ? window : globalThis);

export const PET_SHOP_EXCHANGE_RECIPES = typeof window !== 'undefined'
    ? window.PET_SHOP_EXCHANGE_RECIPES
    : [];
