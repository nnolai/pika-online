// shop/pet_shop_data.js — 寵物店完整商品數據（同步 Godot 3D 版）
// 包含指令書、兌換配方、技能學習

// 寵物指令書商品目錄（101-122）
export const PET_SHOP_BUY_CATALOG = [
    { itemId: 101, price: 100 },
    { itemId: 102, price: 100 },
    { itemId: 103, price: 100 },
    { itemId: 104, price: 100 },
    { itemId: 105, price: 100 },
    { itemId: 106, price: 100 },
    { itemId: 107, price: 100 },
    { itemId: 108, price: 100 },
    { itemId: 109, price: 100 },
    { itemId: 110, price: 100 },
    { itemId: 111, price: 100 },
    { itemId: 112, price: 100 },
    { itemId: 113, price: 100 },
    { itemId: 114, price: 100 },
    { itemId: 115, price: 100 },
    { itemId: 116, price: 100 },
    { itemId: 117, price: 100 },
    { itemId: 118, price: 100 },
    { itemId: 119, price: 100 },
    { itemId: 120, price: 100 },
    { itemId: 121, price: 100 },
    { itemId: 122, price: 100 },
];

// 寵物店技能列表
export const PET_SHOP_SKILLS = [
    {
        skillKey: 'ml_recover',
        name: '單體治療',
        category: 'battle',
        baseMp: 15,
        price: 200,
        description: '回復魔法。可對任意存活單位施放；回復量 = 150×技能Lv + 目標Lv×3。每次使用 +10 技能EXP、+施法者Lv×2 人物EXP。',
        detailLabel: 'MP 15  ·  回復',
    },
    {
        skillKey: 'life_pet_affinity',
        name: '寵物親和',
        category: 'life',
        baseMp: 0,
        price: 200,
        description: '被動。出戰寵物獲得戰鬥EXP倍率提升：Lv1 為 1.5 倍，每升1Lv再 +20%。',
        detailLabel: '被動  ·  EXP倍率',
    },
    {
        skillKey: 'life_beast_king',
        name: '馴獸師之王',
        category: 'life',
        baseMp: 0,
        price: 500,
        description: '生活技能。可配置最多5隻寵物出戰位（中心3固定主寵；Lv1解鎖槽4=戰場7號，Lv2/3/4 依序解鎖 2/5/1）。組隊僅保留出戰主寵。每場有派寵物出戰且勝利時技能EXP+10。',
        detailLabel: '生活  ·  多寵出戰',
    },
    {
        skillKey: 'life_pet_summon',
        name: '寵物召喚',
        category: 'life',
        baseMp: 20,
        price: 200,
        description: '生活技能。每次消耗20 MP與20個對應印記召喚寵物。召喚技能EXP基礎+20，每高1級差距-5，最低+5。',
        detailLabel: 'MP 20  ·  消耗印記',
    },
];

// 印記兌換精鍊石配方（Lv1-Lv10）
export const PET_SHOP_EXCHANGE_IMPRINT = [
    // Lv1 精鍊石 (item 181)
    { id: 'imprint_251_stone_lv1', section: 'imprint', costs: [{ itemId: 251, qty: 1 }], reward: { itemId: 181, qty: 1 } },
    { id: 'imprint_202_stone_lv1', section: 'imprint', costs: [{ itemId: 202, qty: 1 }], reward: { itemId: 181, qty: 1 } },
    { id: 'imprint_217_stone_lv1', section: 'imprint', costs: [{ itemId: 217, qty: 1 }], reward: { itemId: 181, qty: 1 } },
    { id: 'imprint_220_stone_lv1', section: 'imprint', costs: [{ itemId: 220, qty: 1 }], reward: { itemId: 181, qty: 1 } },
    // Lv2 精鍊石 (item 182)
    { id: 'imprint_201_stone_lv2', section: 'imprint', costs: [{ itemId: 201, qty: 1 }], reward: { itemId: 182, qty: 1 } },
    { id: 'imprint_203_stone_lv2', section: 'imprint', costs: [{ itemId: 203, qty: 1 }], reward: { itemId: 182, qty: 1 } },
    { id: 'imprint_216_stone_lv2', section: 'imprint', costs: [{ itemId: 216, qty: 1 }], reward: { itemId: 182, qty: 1 } },
    { id: 'imprint_219_stone_lv2', section: 'imprint', costs: [{ itemId: 219, qty: 1 }], reward: { itemId: 182, qty: 1 } },
    { id: 'imprint_221_stone_lv2', section: 'imprint', costs: [{ itemId: 221, qty: 1 }], reward: { itemId: 182, qty: 1 } },
    { id: 'imprint_227_stone_lv2', section: 'imprint', costs: [{ itemId: 227, qty: 1 }], reward: { itemId: 182, qty: 1 } },
    { id: 'imprint_228_stone_lv2', section: 'imprint', costs: [{ itemId: 228, qty: 1 }], reward: { itemId: 182, qty: 1 } },
    // Lv3 精鍊石 (item 183)
    { id: 'imprint_214_stone_lv3', section: 'imprint', costs: [{ itemId: 214, qty: 1 }], reward: { itemId: 183, qty: 1 } },
    { id: 'imprint_218_stone_lv3', section: 'imprint', costs: [{ itemId: 218, qty: 1 }], reward: { itemId: 183, qty: 1 } },
    { id: 'imprint_223_stone_lv3', section: 'imprint', costs: [{ itemId: 223, qty: 1 }], reward: { itemId: 183, qty: 1 } },
    { id: 'imprint_224_stone_lv3', section: 'imprint', costs: [{ itemId: 224, qty: 1 }], reward: { itemId: 183, qty: 1 } },
    { id: 'imprint_229_stone_lv3', section: 'imprint', costs: [{ itemId: 229, qty: 1 }], reward: { itemId: 183, qty: 1 } },
    { id: 'imprint_230_stone_lv3', section: 'imprint', costs: [{ itemId: 230, qty: 1 }], reward: { itemId: 183, qty: 1 } },
    { id: 'imprint_235_stone_lv3', section: 'imprint', costs: [{ itemId: 235, qty: 1 }], reward: { itemId: 183, qty: 1 } },
    { id: 'imprint_237_stone_lv3', section: 'imprint', costs: [{ itemId: 237, qty: 1 }], reward: { itemId: 183, qty: 1 } },
    // Lv4 精鍊石 (item 184) — 16-20F + 21-25F 重疊
    { id: 'imprint_227_stone_lv4', section: 'imprint', costs: [{ itemId: 227, qty: 1 }], reward: { itemId: 184, qty: 1 } },
    { id: 'imprint_228_stone_lv4', section: 'imprint', costs: [{ itemId: 228, qty: 1 }], reward: { itemId: 184, qty: 1 } },
    { id: 'imprint_221_stone_lv4', section: 'imprint', costs: [{ itemId: 221, qty: 1 }], reward: { itemId: 184, qty: 1 } },
    { id: 'imprint_219_stone_lv4', section: 'imprint', costs: [{ itemId: 219, qty: 1 }], reward: { itemId: 184, qty: 1 } },
    { id: 'imprint_216_stone_lv4', section: 'imprint', costs: [{ itemId: 216, qty: 1 }], reward: { itemId: 184, qty: 1 } },
    { id: 'imprint_229_stone_lv4', section: 'imprint', costs: [{ itemId: 229, qty: 1 }], reward: { itemId: 184, qty: 1 } },
    { id: 'imprint_223_stone_lv4', section: 'imprint', costs: [{ itemId: 223, qty: 1 }], reward: { itemId: 184, qty: 1 } },
    { id: 'imprint_224_stone_lv4', section: 'imprint', costs: [{ itemId: 224, qty: 1 }], reward: { itemId: 184, qty: 1 } },
    { id: 'imprint_235_stone_lv4', section: 'imprint', costs: [{ itemId: 235, qty: 1 }], reward: { itemId: 184, qty: 1 } },
    // Lv5 精鍊石 (item 185) — 26-30F
    { id: 'imprint_218_stone_lv5', section: 'imprint', costs: [{ itemId: 218, qty: 1 }], reward: { itemId: 185, qty: 1 } },
    { id: 'imprint_214_stone_lv5', section: 'imprint', costs: [{ itemId: 214, qty: 1 }], reward: { itemId: 185, qty: 1 } },
    { id: 'imprint_230_stone_lv5', section: 'imprint', costs: [{ itemId: 230, qty: 1 }], reward: { itemId: 185, qty: 1 } },
    { id: 'imprint_237_stone_lv5', section: 'imprint', costs: [{ itemId: 237, qty: 1 }], reward: { itemId: 185, qty: 1 } },
    // Lv6 精鍊石 (item 186) — 31-35F
    { id: 'imprint_215_stone_lv6', section: 'imprint', costs: [{ itemId: 215, qty: 1 }], reward: { itemId: 186, qty: 1 } },
    { id: 'imprint_231_stone_lv6', section: 'imprint', costs: [{ itemId: 231, qty: 1 }], reward: { itemId: 186, qty: 1 } },
    { id: 'imprint_238_stone_lv6', section: 'imprint', costs: [{ itemId: 238, qty: 1 }], reward: { itemId: 186, qty: 1 } },
    { id: 'imprint_222_stone_lv6', section: 'imprint', costs: [{ itemId: 222, qty: 1 }], reward: { itemId: 186, qty: 1 } },
    // Lv7 精鍊石 (item 187) — 36-40F
    { id: 'imprint_232_stone_lv7', section: 'imprint', costs: [{ itemId: 232, qty: 1 }], reward: { itemId: 187, qty: 1 } },
    { id: 'imprint_225_stone_lv7', section: 'imprint', costs: [{ itemId: 225, qty: 1 }], reward: { itemId: 187, qty: 1 } },
    { id: 'imprint_233_stone_lv7', section: 'imprint', costs: [{ itemId: 233, qty: 1 }], reward: { itemId: 187, qty: 1 } },
    { id: 'imprint_253_stone_lv7', section: 'imprint', costs: [{ itemId: 253, qty: 1 }], reward: { itemId: 187, qty: 1 } },
    // Lv8 精鍊石 (item 188) — 41-45F
    { id: 'imprint_226_stone_lv8', section: 'imprint', costs: [{ itemId: 226, qty: 1 }], reward: { itemId: 188, qty: 1 } },
    { id: 'imprint_213_stone_lv8', section: 'imprint', costs: [{ itemId: 213, qty: 1 }], reward: { itemId: 188, qty: 1 } },
    { id: 'imprint_236_stone_lv8', section: 'imprint', costs: [{ itemId: 236, qty: 1 }], reward: { itemId: 188, qty: 1 } },
    { id: 'imprint_246_stone_lv8', section: 'imprint', costs: [{ itemId: 246, qty: 1 }], reward: { itemId: 188, qty: 1 } },
    // Lv9 精鍊石 (item 189) — 46-55F
    { id: 'imprint_248_stone_lv9', section: 'imprint', costs: [{ itemId: 248, qty: 1 }], reward: { itemId: 189, qty: 1 } },
    { id: 'imprint_234_stone_lv9', section: 'imprint', costs: [{ itemId: 234, qty: 1 }], reward: { itemId: 189, qty: 1 } },
    { id: 'imprint_247_stone_lv9', section: 'imprint', costs: [{ itemId: 247, qty: 1 }], reward: { itemId: 189, qty: 1 } },
    { id: 'imprint_240_stone_lv9', section: 'imprint', costs: [{ itemId: 240, qty: 1 }], reward: { itemId: 189, qty: 1 } },
    { id: 'imprint_212_stone_lv9', section: 'imprint', costs: [{ itemId: 212, qty: 1 }], reward: { itemId: 189, qty: 1 } },
    { id: 'imprint_239_stone_lv9', section: 'imprint', costs: [{ itemId: 239, qty: 1 }], reward: { itemId: 189, qty: 1 } },
    { id: 'imprint_208_stone_lv9', section: 'imprint', costs: [{ itemId: 208, qty: 1 }], reward: { itemId: 189, qty: 1 } },
    { id: 'imprint_252_stone_lv9', section: 'imprint', costs: [{ itemId: 252, qty: 1 }], reward: { itemId: 189, qty: 1 } },
    // Lv10 精鍊石 (item 190) — 50+F 頂層
    { id: 'imprint_241_stone_lv10', section: 'imprint', costs: [{ itemId: 241, qty: 1 }], reward: { itemId: 190, qty: 1 } },
    { id: 'imprint_242_stone_lv10', section: 'imprint', costs: [{ itemId: 242, qty: 1 }], reward: { itemId: 190, qty: 1 } },
    { id: 'imprint_243_stone_lv10', section: 'imprint', costs: [{ itemId: 243, qty: 1 }], reward: { itemId: 190, qty: 1 } },
    { id: 'imprint_244_stone_lv10', section: 'imprint', costs: [{ itemId: 244, qty: 1 }], reward: { itemId: 190, qty: 1 } },
    { id: 'imprint_245_stone_lv10', section: 'imprint', costs: [{ itemId: 245, qty: 1 }], reward: { itemId: 190, qty: 1 } },
    { id: 'imprint_249_stone_lv10', section: 'imprint', costs: [{ itemId: 249, qty: 1 }], reward: { itemId: 190, qty: 1 } },
    { id: 'imprint_250_stone_lv10', section: 'imprint', costs: [{ itemId: 250, qty: 1 }], reward: { itemId: 190, qty: 1 } },
    { id: 'imprint_254_stone_lv10', section: 'imprint', costs: [{ itemId: 254, qty: 1 }], reward: { itemId: 190, qty: 1 } },
    { id: 'imprint_255_stone_lv10', section: 'imprint', costs: [{ itemId: 255, qty: 1 }], reward: { itemId: 190, qty: 1 } },
    { id: 'imprint_256_stone_lv10', section: 'imprint', costs: [{ itemId: 256, qty: 1 }], reward: { itemId: 190, qty: 1 } },
];

// 精鍊石兌換升級卷配方
export const PET_SHOP_EXCHANGE_STONE = [
    { id: 'stone_lv1_scroll', section: 'stone', costs: [{ itemId: 181, qty: 10 }], reward: { itemId: 191, qty: 1 } },
    { id: 'stone_lv2_scroll', section: 'stone', costs: [{ itemId: 182, qty: 10 }], reward: { itemId: 192, qty: 1 } },
    { id: 'stone_lv3_scroll', section: 'stone', costs: [{ itemId: 183, qty: 10 }], reward: { itemId: 193, qty: 1 } },
    { id: 'stone_lv4_scroll', section: 'stone', costs: [{ itemId: 184, qty: 10 }], reward: { itemId: 194, qty: 1 } },
    { id: 'stone_lv5_scroll', section: 'stone', costs: [{ itemId: 185, qty: 10 }], reward: { itemId: 195, qty: 1 } },
    { id: 'stone_lv6_scroll', section: 'stone', costs: [{ itemId: 186, qty: 10 }], reward: { itemId: 196, qty: 1 } },
    { id: 'stone_lv7_scroll', section: 'stone', costs: [{ itemId: 187, qty: 10 }], reward: { itemId: 197, qty: 1 } },
    { id: 'stone_lv8_scroll', section: 'stone', costs: [{ itemId: 188, qty: 10 }], reward: { itemId: 198, qty: 1 } },
    { id: 'stone_lv9_scroll', section: 'stone', costs: [{ itemId: 189, qty: 10 }], reward: { itemId: 199, qty: 1 } },
    { id: 'stone_lv10_scroll', section: 'stone', costs: [{ itemId: 190, qty: 10 }], reward: { itemId: 200, qty: 1 } },
];

// 完整兌換配方列表
export const PET_SHOP_EXCHANGE_RECIPES_FULL = [
    ...PET_SHOP_EXCHANGE_IMPRINT,
    ...PET_SHOP_EXCHANGE_STONE,
];
