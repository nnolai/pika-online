// item_database.js - 🌸 美子純淨 UTF-8 全域版
window.ITEM_DATABASE = {
    "0": {
        name: "回血藥",
        iconID: 0,
        description: "魔力寶貝經典藥草，回復生命值 100 點。",
        type: "consumable",
        stackable: true,
        maxStack: 20,
        price: 10,
        effect: { hp: 100 }
    },    
    "2": {
        name: "新手劍",
        description: "笨重但紮實的鐵劍。",
        type: "weapon",
        subType: "sword",
        stackable: false,
        durability: 120,
        statsRange: { atk: [10, 22], attackerAgi: [1, 5] },
        price: 10, 
        iconID: 84
    },
    "3": {
        name: "摩拉村井水",
        description: "摩拉村的清澈井水。",
        type: "consumable",
        stackable: true,
        maxStack: 20,
        price: 5,
        effect: { hp: 10 },
        iconID: 758
    },
    "4": {
        name: "新手劍",
        description: "笨重但紮實的鐵劍。",
        type: "weapon",
        subType: "sword",
        stackable: false,
        durability: 120,
        statsRange: { atk: [10, 22], attackerAgi: [1, 5] },
        price: 10, 
        iconID: 84
    },
    "101": {
        name: "國民木杖",
        iconID: 13, 
        description: "新人法師嘅起始武器。",
        type: "weapon",
        subType: "staff",
        stackable: false,
        stats: { atk: 2, matk: 10 },
        durability: 100
    },
    "201": { name: "妖嬈曼陀羅印証",description: "擊敗妖嬈曼陀羅後獲得的証明。", type: "token", stackable: true, maxStack: 100,price: 10, iconID: 298 },
    "501": { name: "紅色藥水", type: "consume", stackable: true, maxStack: 50, iconID: 18 },
    "401": { name: "木劍", iconID: 123, type: "weapon", description: "笨重但紮實的鐵劍。", stackable: false }
};

// 🌸 確保名稱雙重掛載
var ITEM_DATABASE = window.ITEM_DATABASE;

window.getItemInfo = function(dbID) {
    var item = window.ITEM_DATABASE[dbID];
    if (!item) return null;
    return Object.assign({}, item, {
        iconID: (item.iconID !== undefined) ? item.iconID : 420
    });
};