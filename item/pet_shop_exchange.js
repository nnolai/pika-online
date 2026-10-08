// item/pet_shop_exchange.js — 寵物店精鍊石兌換配方（瀏覽器）
(function (root) {
    const IMPRINT_TO_LV1 = [251, 202, 217, 220];
    const IMPRINT_TO_LV2 = [201, 203, 216, 219, 221, 227, 228];
    const IMPRINT_TO_LV3 = [214, 218, 223, 224, 229, 230, 235, 237];
    const IMPRINT_TO_LV4 = [
        // 16-20F: 027, 028, 021, 019, 016
        227, 228, 221, 219, 216,
        // 21-25F: 029, 023, 024, 035
        229, 223, 224, 235
    ];
    const IMPRINT_TO_LV5 = [
        // 26-30F: 018, 014, 030, 037
        218, 214, 230, 237
    ];
    const IMPRINT_TO_LV6 = [
        // 31-35F: 015, 031, 038, 022
        215, 231, 238, 222
    ];
    const IMPRINT_TO_LV7 = [
        // 36-40F: 032, 025, 033, 053
        232, 225, 233, 253
    ];
    const IMPRINT_TO_LV8 = [
        // 41-45F: 026, 013, 036, 046
        226, 213, 236, 246
    ];
    const IMPRINT_TO_LV9 = [
        // 46-55F: 048, 034, 047, 040, 012, 039, 008, 052
        248, 234, 247, 240, 212, 239, 208, 252
    ];
    const IMPRINT_TO_LV10 = [
        // 50+F 頂層怪物：041-045, 049-050, 054-056
        241, 242, 243, 244, 245, 249, 250, 254, 255, 256
    ];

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

    IMPRINT_TO_LV4.forEach((itemId) => {
        recipes.push({
            id: `imprint_${itemId}_stone_lv4`,
            shopType: 'pet',
            section: 'imprint',
            costs: [{ itemId, qty: 1 }],
            reward: { itemId: 184, qty: 1 },
        });
    });

    IMPRINT_TO_LV5.forEach((itemId) => {
        recipes.push({
            id: `imprint_${itemId}_stone_lv5`,
            shopType: 'pet',
            section: 'imprint',
            costs: [{ itemId, qty: 1 }],
            reward: { itemId: 185, qty: 1 },
        });
    });

    IMPRINT_TO_LV6.forEach((itemId) => {
        recipes.push({
            id: `imprint_${itemId}_stone_lv6`,
            shopType: 'pet',
            section: 'imprint',
            costs: [{ itemId, qty: 1 }],
            reward: { itemId: 186, qty: 1 },
        });
    });

    IMPRINT_TO_LV7.forEach((itemId) => {
        recipes.push({
            id: `imprint_${itemId}_stone_lv7`,
            shopType: 'pet',
            section: 'imprint',
            costs: [{ itemId, qty: 1 }],
            reward: { itemId: 187, qty: 1 },
        });
    });

    IMPRINT_TO_LV8.forEach((itemId) => {
        recipes.push({
            id: `imprint_${itemId}_stone_lv8`,
            shopType: 'pet',
            section: 'imprint',
            costs: [{ itemId, qty: 1 }],
            reward: { itemId: 188, qty: 1 },
        });
    });

    IMPRINT_TO_LV9.forEach((itemId) => {
        recipes.push({
            id: `imprint_${itemId}_stone_lv9`,
            shopType: 'pet',
            section: 'imprint',
            costs: [{ itemId, qty: 1 }],
            reward: { itemId: 189, qty: 1 },
        });
    });

    IMPRINT_TO_LV10.forEach((itemId) => {
        recipes.push({
            id: `imprint_${itemId}_stone_lv10`,
            shopType: 'pet',
            section: 'imprint',
            costs: [{ itemId, qty: 1 }],
            reward: { itemId: 190, qty: 1 },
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
