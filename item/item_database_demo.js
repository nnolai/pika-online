const ITEM_DATABASE = {
    "0": {
        name: "藥草",
        iconID: 0, // 對應第一張圖的第一個
        description: "魔力寶貝經典藥草，回復生命值 20 點。",
        type: "consumable", // 消耗品
        stackable: true,    // 可疊加
        maxStack: 20,       // 最高疊 20 個
        price: 10,          // 買入價
        effect: { hp: 20 }  // 使用效果
    },
    "1": {
        name: "法麵",
        iconID: 0, // 對應第一張圖的第一個
        description: "經典法式長麵包，回復魔力值 50 點。",
        type: "consumable",
        stackable: true,
        maxStack: 40, 
        price: 30,
        effect: { mp: 50 }
    },
    "2": {
        name: "生命力回復藥(200)",
        iconID: 0, // 對應第一張圖的第一個
        description: "由醫學院研製，回復生命值 200 點。",
        type: "consumable",
        stackable: true,
        maxStack: 3, // 藥水通常疊加數較少，增加背包壓力
        price: 150,
        effect: { hp: 200 }
    },
    "50": {
        name: "白傷治療藥膏",
        description: "治療輕微傷勢（白傷）的藥膏。",
        type: "consumable",
        stackable: true,
        maxStack: 5,
        effect: { cureInjury: "white" } // 治療受傷等級
    },
    "80": {
        name: "風結晶",
        description: "注入了風之力量的結晶，短時間內改變個人屬性。",
        type: "consumable",
        stackable: false,
        effect: { element: { wind: 10, earth: 0 } } // 改變地水火風比例
    },
    "101": {
        name: "國民木杖",
        description: "新人法師嘅起始武器。",
        type: "weapon",     // 裝備
        subType: "staff",   // 杖類
        stackable: false,
        stats: { atk: 2, matk: 10 }, // 數值
        durability: 100     // 耐久度
    },
    "102": {
        name: "試作型長劍",
        description: "笨重但紮實的鐵劍。",
        type: "weapon",
        subType: "sword",
        lvlReq: 1,
        jobReq: ["劍士", "戰士", "騎士"],
        stackable: false,
        durability: 120,
        // 設計一個數值範圍，當玩家獲得時才隨機決定最終數值
        statsRange: {
            atk: [15, 22],
            hit: [1, 3]
        }
    },
    "105": {
        name: "？？？", // 未鑑定時顯示的名字
        realName: "閃亮長劍", // 鑑定後的真名
        description: "這件裝備看起來很不尋常，需要找鑑定士看看。",
        type: "weapon",
        identified: false, // 核心標記：是否已鑑定
        appraiseLvl: 3,    // 需要等級 3 的鑑定技能
        stats: null,       // 未鑑定前睇唔到數值
        realStats: { atk: 35, crit: 5 } // 鑑定後才搬過去 stats
    },
    "201": {
        name: "輕皮甲",
        description: "用野獸皮毛製成的護甲，動作輕便。",
        type: "armor",
        subType: "light_armor",
        lvlReq: 5,
        stackable: false,
        durability: 80,
        stats: { def: 12, agi: 2 } // 固定數值範例
    },
    "250": {
        name: "祈禱的耳環",
        description: "充滿虔誠氣息的耳環，能小幅提升閃躲能力。",
        type: "accessory",
        subType: "earring",
        lvlReq: 1,
        stackable: false,
        durability: 50,
        stats: { agi: 5, avd: 2 } // avd = Avoid (閃躲)
    },
    "251": {
        name: "勇氣的守護石",
        description: "冒險者工會發放的勳章，提升受傷時的抗性。",
        type: "accessory",
        subType: "charm",
        lvlReq: 10,
        stackable: false,
        durability: 100,
        stats: { ctr: 5, mdef: 10 } // ctr = Counter (反擊)
    },
    "300": {
        name: "銅條",
        description: "精煉過的銅礦，合成武器的基礎素材。",
        type: "material",
        stackable: true,
        maxStack: 20,
        price: 5
    },
    "401": {
        name: "封印卡(野獸系)",
        description: "專門用來捕捉野獸系魔物的卡片。",
        type: "pet_item",
        subType: "seal_card",
        stackable: true,
        maxStack: 10,
        useTarget: "enemy", // 對敵人使用
        targetRace: "beast"  // 指定種族
    },
    "405": {
        name: "寵物回復藥",
        description: "只對寵物有效的藥水，回復寵物 100 點生命值。",
        type: "pet_item",
        subType: "potion",
        stackable: true,
        maxStack: 10,
        useTarget: "pet" // 限制對寵物使用
    },
    "999": {
        name: "死者的戒指",
        description: "散發著不詳氣息的戒指，好像是某個任務的關鍵。",
        type: "quest",
        stackable: false,
        price: 0,
        canSell: false // 任務道具唔俾賣
    }
};