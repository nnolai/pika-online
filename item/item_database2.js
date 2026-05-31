window. ITEM_DATABASE = {
    "0": {
        name: "回血藥",
        iconID: 0, // 對應第一張圖的第一個
        description: "魔力寶貝經典藥草，回復生命值 20 點。",
        type: "consumable", // 消耗品
        stackable: true,    // 可疊加
        maxStack: 20,       // 最高疊 20 個
        price: 10,          // 買入價
        effect: { hp: 20 }  // 使用效果
    },    
        "2": {
        name: "新手劍",
        description: "笨重但紮實的鐵劍。",
        type: "weapon",
        subType: "sword",
        stackable: false,
        durability: 120,
        // 設計一個數值範圍，當玩家獲得時才隨機決定最終數值
        statsRange: {
            atk: [15, 22],
            hit: [1, 3]
        }
    },
     "101": {
        name: "國民木杖",
        iconID: 13, 
        description: "新人法師嘅起始武器。",
        type: "weapon",     // 裝備
        subType: "staff",   // 杖類
        stackable: false,
        stats: { atk: 2, matk: 10 }, // 數值
        durability: 100     // 耐久度
    },
    "401": { name: "史萊姆印証", type: "token", stackable: true,maxStack: 100, iconID: 13 },
    "501": { name: "紅色藥水", type: "consume", stackable: true,maxStack: 50, iconID: 18 },
    "201": { name: "木劍", iconID: 123, type: "weapon",description: "笨重但紮實的鐵劍。", stackable: false },
};






/**
 * 獲取完整的道具資料
 * 如果資料庫冇寫 iconID，預設會回傳 420
 */
function getItemInfo(dbID) {
    const item = ITEM_DATABASE[dbID];
    if (!item) return null;

    return {
        ...item,
        // 使用邏輯運算符：如果 item.iconID 係 undefined，就用 420
        iconID: (item.iconID !== undefined) ? item.iconID : 420
    };
}