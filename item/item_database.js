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
    "4": { name: "新手劍 LV1", description: "摩拉村鐵匠的試作品，劍身平衡、握感穩定。無精通要求即可裝備，能額外提升命中，適合剛起步的劍士。", type: "weapon", weaponClass: "sword", weaponTier: 1, stackable: false, durability: 50, iconID: 84, price: 100, statsRange: { atk: [10, 20], hit: [1, 5] } },
    "5": { name: "新手斧 LV1", description: "以粗鐵鍛造的入門手斧，揮砍力道十足、ATK 波動較大。無精通要求即可裝備，附帶暴擊加成，適合追求爆發的斧手。", type: "weapon", weaponClass: "axe", weaponTier: 1, stackable: false, durability: 50, iconID: 61, price: 100, statsRange: { atk: [12, 25], crit: [1, 5] } },
    "6": { name: "新手短槍 LV1", description: "木柄配鐵尖的短槍，攻守距離適中。無精通要求即可裝備，能提升反擊機率，適合喜歡以攻為守的槍手。", type: "weapon", weaponClass: "spear", weaponTier: 1, stackable: false, durability: 50, iconID: 63, price: 100, statsRange: { atk: [10, 20], ctr: [1, 5] } },
    "7": { name: "新手弓 LV1", description: "獵戶常用的輕弓，ATK 不高但靈活順手。無精通要求即可裝備，能提升敏捷，利於搶先出手與拉開距離。", type: "weapon", weaponClass: "bow", weaponTier: 1, stackable: false, durability: 50, iconID: 149, price: 100, statsRange: { atk: [5, 10], agi: [1, 5] } },

    // 垃圾初心者套裝 27–30（見習 LV1 數值 × 1/5）
    "27": { name: "垃圾初心者劍", description: "轉生黎異世既勇者太多，村長只好求其送垃圾初心者套裝，數值垃圾，穿了等於沒穿。", type: "weapon", weaponClass: "sword", weaponTier: 1, stackable: false, durability: 90, iconID: 141, price: 1, statsRange: { atk: [4, 6], hit: [1, 1] } },
    "28": { name: "垃圾初心者布衣", description: "轉生黎異世既勇者太多，村長只好求其送垃圾初心者套裝，數值垃圾，穿了等於沒穿。", type: "armor", subType: "body", armorTier: 1, stackable: false, durability: 90, iconID: 1150, price: 1, statsRange: { def: [4, 6], evade: [1, 1] } },
    "29": { name: "垃圾初心者布帽", description: "轉生黎異世既勇者太多，村長只好求其送垃圾初心者套裝，數值垃圾，穿了等於沒穿。", type: "armor", subType: "head", armorTier: 1, stackable: false, durability: 90, iconID: 1232, price: 1, statsRange: { def: [4, 6], hp: [2, 20] } },
    "30": { name: "垃圾初心者布鞋", description: "轉生黎異世既勇者太多，村長只好求其送垃圾初心者套裝，數值垃圾，穿了等於沒穿。", type: "armor", subType: "feet", armorTier: 1, stackable: false, durability: 90, iconID: 1307, price: 1, statsRange: { def: [4, 6], agi: [1, 2] } },
    "31": {
        name: "新手戒指",
        description: "完成新手教學的紀念戒指。+50 HP、+50 MP、+10 攻、+5 防、+5 敏。不可交易。",
        type: "acc",
        subType: "ring",
        stackable: false,
        durability: 20,
        iconID: 74,
        price: 0,
        tradable: false,
        stats: { atk: 10, def: 5, hp: 50, mp: 50, agi: 5 },
    },
    "32": {
        name: "摩拉村回血藥",
        iconID: 0,
        description: "摩拉村商人只能做出基本回血藥，回復生命值 100 點。",
        type: "consumable",
        stackable: true,
        maxStack: 4,
        price: 50,
        effect: { hp: 100 }
    },
    "33": {
        name: "摩拉村回魔藥",
        iconID: 2,
        description: "摩拉村商人只能做出基本回魔藥，回復魔力值 30 點。",
        type: "consumable",
        stackable: true,
        maxStack: 4,
        price: 50,
        effect: { mp: 30 }
    },
    "34": {
        name: "封印球 Lv1",
        iconID: 327,
        description: "只可對封印等級表內敵方使用。基礎成功率 = 5% + (目標已損失HP百分比 × 0.45%)；球等級相對封印對象等級：低則每級÷2，高則每級+10%。",
        type: "capture_ball",
        stackable: true,
        maxStack: 20,
        price: 200,
        captureBallLevel: 1
    },
    "35": {
        name: "封印球 Lv2",
        iconID: 327,
        description: "只可對封印等級表內敵方使用。基礎成功率 = 5% + (目標已損失HP百分比 × 0.45%)；球等級相對封印對象等級：低則每級÷2，高則每級+10%。",
        type: "capture_ball",
        stackable: true,
        maxStack: 20,
        price: 400,
        captureBallLevel: 2
    },
    "36": {
        name: "封印球 Lv3",
        iconID: 327,
        description: "只可對封印等級表內敵方使用。基礎成功率 = 5% + (目標已損失HP百分比 × 0.45%)；球等級相對封印對象等級：低則每級÷2，高則每級+10%。",
        type: "capture_ball",
        stackable: true,
        maxStack: 20,
        price: 800,
        captureBallLevel: 3
    },
    "37": {
        name: "封印球 Lv4",
        iconID: 327,
        description: "只可對封印等級表內敵方使用。基礎成功率 = 5% + (目標已損失HP百分比 × 0.45%)；球等級相對封印對象等級：低則每級÷2，高則每級+10%。",
        type: "capture_ball",
        stackable: true,
        maxStack: 20,
        price: 1600,
        captureBallLevel: 4
    },
    "38": {
        name: "封印球 Lv5",
        iconID: 327,
        description: "只可對封印等級表內敵方使用。基礎成功率 = 5% + (目標已損失HP百分比 × 0.45%)；球等級相對封印對象等級：低則每級÷2，高則每級+10%。",
        type: "capture_ball",
        stackable: true,
        maxStack: 20,
        price: 3200,
        captureBallLevel: 5
    },
    "39": {
        name: "封印球 Lv6",
        iconID: 327,
        description: "只可對封印等級表內敵方使用。基礎成功率 = 5% + (目標已損失HP百分比 × 0.45%)；球等級相對封印對象等級：低則每級÷2，高則每級+10%。",
        type: "capture_ball",
        stackable: true,
        maxStack: 20,
        price: 6400,
        captureBallLevel: 6
    },
    "40": {
        name: "封印球 Lv7",
        iconID: 327,
        description: "只可對封印等級表內敵方使用。基礎成功率 = 5% + (目標已損失HP百分比 × 0.45%)；球等級相對封印對象等級：低則每級÷2，高則每級+10%。",
        type: "capture_ball",
        stackable: true,
        maxStack: 20,
        price: 12800,
        captureBallLevel: 7
    },
    "41": {
        name: "封印球 Lv8",
        iconID: 327,
        description: "只可對封印等級表內敵方使用。基礎成功率 = 5% + (目標已損失HP百分比 × 0.45%)；球等級相對封印對象等級：低則每級÷2，高則每級+10%。",
        type: "capture_ball",
        stackable: true,
        maxStack: 20,
        price: 25600,
        captureBallLevel: 8
    },
    "42": {
        name: "封印球 Lv9",
        iconID: 327,
        description: "只可對封印等級表內敵方使用。基礎成功率 = 5% + (目標已損失HP百分比 × 0.45%)；球等級相對封印對象等級：低則每級÷2，高則每級+10%。",
        type: "capture_ball",
        stackable: true,
        maxStack: 20,
        price: 51200,
        captureBallLevel: 9
    },
    "43": {
        name: "封印球 Lv10",
        iconID: 327,
        description: "只可對封印等級表內敵方使用。基礎成功率 = 5% + (目標已損失HP百分比 × 0.45%)；球等級相對封印對象等級：低則每級÷2，高則每級+10%。",
        type: "capture_ball",
        stackable: true,
        maxStack: 20,
        price: 102400,
        captureBallLevel: 10
    },
    // 防具店新手防具 44–47（見習 LV1 數值 × 1/2）
    "44": { name: "新毛布衣 LV1", description: "摩拉村裁縫的試作品，麻布拼縫、防護普通。無精通要求即可裝備，能略增閃避，適合剛出門的冒險者。", type: "armor", subType: "body", armorTier: 1, stackable: false, durability: 50, iconID: 1150, price: 100, statsRange: { def: [10, 15], evade: [1, 2] } },
    "45": { name: "新毛布鞋 LV1", description: "麻布縫製的入門鞋，輕便好走。無精通要求即可裝備，能略增敏捷，適合長途趕路的新手。", type: "armor", subType: "feet", armorTier: 1, stackable: false, durability: 50, iconID: 1307, price: 100, statsRange: { def: [10, 15], agi: [1, 5] } },
    "46": { name: "新毛布帽 LV1", description: "麻布縫製的入門帽，遮陽禦寒皆可。無精通要求即可裝備，能略增體力上限，適合剛出門的冒險者。", type: "armor", subType: "head", armorTier: 1, stackable: false, durability: 50, iconID: 1232, price: 100, statsRange: { def: [10, 15], hp: [5, 50] } },
    "47": { name: "新手法帽 LV1", description: "粗布縫製的入門法帽，能感受微弱魔力。無精通要求即可裝備，能略增魔力上限，適合初學魔法的冒險者。", type: "armor", subType: "mage_head", armorTier: 1, stackable: false, durability: 50, iconID: 1174, price: 100, statsRange: { def: [10, 15], mp: [10, 100] } },
    "100": {
        name: "國民木杖",
        iconID: 13, 
        description: "新人法師嘅起始武器。",
        type: "weapon",
        subType: "staff",
        stackable: false,
        stats: { atk: 2, matk: 10 },
        durability: 100
    },
    "101": { name: "攻擊指令書（待戰）", description: "將寵物一格「待戰」指令改為「攻擊」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 709, petCommandPatch: { from: "standby", to: "attack" } },
    "102": { name: "防禦指令書（待戰）", description: "將寵物一格「待戰」指令改為「防禦」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 711, petCommandPatch: { from: "standby", to: "defense" } },
    "103": { name: "待戰指令書（攻擊）", description: "將寵物一格「攻擊」、「鬥技」或「魔法」指令改為「待戰」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 718, petCommandPatch: { fromKinds: ["attack", "skill"], to: "standby" } },
    "104": { name: "待戰指令書（防禦）", description: "將寵物一格「防禦」指令改為「待戰」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 718, petCommandPatch: { from: "defense", to: "standby" } },
    "105": { name: "連擊指令書（攻擊）", description: "將寵物一格「攻擊」指令改為「連擊 Lv1」（MP 5，每升 Lv +5）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 709, petCommandPatch: { from: "attack", to: "skill", skillKey: "ml_v2_combo", level: 1 } },
    "106": { name: "強力斬指令書（攻擊）", description: "將寵物一格「攻擊」指令改為「強力斬 Lv1」（MP 5，每升 Lv +5）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 709, petCommandPatch: { from: "attack", to: "skill", skillKey: "ml_v2_power_slash", level: 1 } },
    "107": { name: "落石魔法指令書（待戰）", description: "將寵物一格「待戰」指令改為「落石魔法 Lv1」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 710, petCommandPatch: { from: "standby", to: "skill", skillKey: "ml_v2_magic_earth", level: 1 } },
    "108": { name: "火焰魔法指令書（待戰）", description: "將寵物一格「待戰」指令改為「火焰魔法 Lv1」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 710, petCommandPatch: { from: "standby", to: "skill", skillKey: "ml_v2_magic_fire", level: 1 } },
    "109": { name: "水螺旋魔法指令書（待戰）", description: "將寵物一格「待戰」指令改為「水螺旋魔法 Lv1」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 710, petCommandPatch: { from: "standby", to: "skill", skillKey: "ml_v2_magic_water", level: 1 } },
    "110": { name: "閃電魔法指令書（待戰）", description: "將寵物一格「待戰」指令改為「閃電魔法 Lv1」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 710, petCommandPatch: { from: "standby", to: "skill", skillKey: "ml_v2_magic_wind", level: 1 } },
    "111": { name: "主動反擊指令書（攻擊）", description: "將寵物一格「攻擊」指令改為「主動反擊 Lv1」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 709, petCommandPatch: { from: "attack", to: "skill", skillKey: "ml_v2_counter_stance", level: 1 } },
    "112": { name: "體力精修指令書（防禦）", description: "將寵物一格「防禦」指令改為「體力精修 Lv1」（被動 +5 體力；抽中時防禦）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 711, petCommandPatch: { from: "defense", to: "skill", skillKey: "life_vit_refinement", level: 1 } },
    "113": { name: "命中精修指令書（防禦）", description: "將寵物一格「防禦」指令改為「命中精修 Lv1」（被動 +10% 命中；抽中時防禦）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 711, petCommandPatch: { from: "defense", to: "skill", skillKey: "life_hit_refinement", level: 1 } },
    "114": { name: "閃避精修指令書（防禦）", description: "將寵物一格「防禦」指令改為「閃避精修 Lv1」（被動 +10% 閃避；抽中時防禦）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 711, petCommandPatch: { from: "defense", to: "skill", skillKey: "life_evade_refinement", level: 1 } },
    "115": { name: "暴擊精修指令書（防禦）", description: "將寵物一格「防禦」指令改為「暴擊精修 Lv1」（被動 +10% 暴擊；抽中時防禦）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 711, petCommandPatch: { from: "defense", to: "skill", skillKey: "life_crit_refinement", level: 1 } },
    "116": { name: "反擊精修指令書（防禦）", description: "將寵物一格「防禦」指令改為「反擊精修 Lv1」（被動 +10% 反擊；抽中時防禦）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 711, petCommandPatch: { from: "defense", to: "skill", skillKey: "life_ctr_refinement", level: 1 } },
    "117": { name: "力量精修指令書（防禦）", description: "將寵物一格「防禦」指令改為「力量精修 Lv1」（被動 +5 力量；抽中時防禦）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 711, petCommandPatch: { from: "defense", to: "skill", skillKey: "life_str_refinement", level: 1 } },
    "118": { name: "強度精修指令書（防禦）", description: "將寵物一格「防禦」指令改為「強度精修 Lv1」（被動 +5 強度；抽中時防禦）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 711, petCommandPatch: { from: "defense", to: "skill", skillKey: "life_tgh_refinement", level: 1 } },
    "119": { name: "速度精修指令書（防禦）", description: "將寵物一格「防禦」指令改為「速度精修 Lv1」（被動 +5 速度；抽中時防禦）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 711, petCommandPatch: { from: "defense", to: "skill", skillKey: "life_agi_refinement", level: 1 } },
    "120": { name: "魔法精修指令書（防禦）", description: "將寵物一格「防禦」指令改為「魔法精修 Lv1」（被動 +5 魔法；抽中時防禦）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 711, petCommandPatch: { from: "defense", to: "skill", skillKey: "life_mag_refinement", level: 1 } },
    "121": { name: "主動閃擊指令書（攻擊）", description: "將寵物一格「攻擊」指令改為「主動閃擊 Lv1」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 709, petCommandPatch: { from: "attack", to: "skill", skillKey: "ml_v2_flash_strike", level: 1 } },
    "122": { name: "位置保護指令書（攻擊）", description: "將寵物一格「攻擊」指令改為「位置保護 Lv1」。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 709, petCommandPatch: { from: "attack", to: "skill", skillKey: "ml_v2_position_guard", level: 1 } },
    "123": { name: "破防擊指令書（攻擊）", description: "將寵物一格「攻擊」指令改為「破防擊 Lv1」（MP 5，每升 Lv +5）。", type: "pet_command", stackable: true, maxStack: 20, price: 100, iconID: 709, petCommandPatch: { from: "attack", to: "skill", skillKey: "ml_v2_armor_break", level: 1 } },
    "181": { name: "寵物精鍊石 Lv1", description: "儲夠 10 個可兌換同級「寵物技能升級卷 Lv1」。", type: "material", subType: "pet_refine_stone", refineTier: 1, stackable: true, maxStack: 999, price: 0, iconID: 49 },
    "182": { name: "寵物精鍊石 Lv2", description: "儲夠 10 個可兌換同級「寵物技能升級卷 Lv2」。", type: "material", subType: "pet_refine_stone", refineTier: 2, stackable: true, maxStack: 999, price: 0, iconID: 77 },
    "183": { name: "寵物精鍊石 Lv3", description: "儲夠 10 個可兌換同級「寵物技能升級卷 Lv3」。", type: "material", subType: "pet_refine_stone", refineTier: 3, stackable: true, maxStack: 999, price: 0, iconID: 50 },
    "184": { name: "寵物精鍊石 Lv4", description: "儲夠 10 個可兌換同級「寵物技能升級卷 Lv4」。", type: "material", subType: "pet_refine_stone", refineTier: 4, stackable: true, maxStack: 999, price: 0, iconID: 51 },
    "185": { name: "寵物精鍊石 Lv5", description: "儲夠 10 個可兌換同級「寵物技能升級卷 Lv5」。", type: "material", subType: "pet_refine_stone", refineTier: 5, stackable: true, maxStack: 999, price: 0, iconID: 54 },
    "186": { name: "寵物精鍊石 Lv6", description: "儲夠 10 個可兌換同級「寵物技能升級卷 Lv6」。", type: "material", subType: "pet_refine_stone", refineTier: 6, stackable: true, maxStack: 999, price: 0, iconID: 53 },
    "187": { name: "寵物精鍊石 Lv7", description: "儲夠 10 個可兌換同級「寵物技能升級卷 Lv7」。", type: "material", subType: "pet_refine_stone", refineTier: 7, stackable: true, maxStack: 999, price: 0, iconID: 52 },
    "188": { name: "寵物精鍊石 Lv8", description: "儲夠 10 個可兌換同級「寵物技能升級卷 Lv8」。", type: "material", subType: "pet_refine_stone", refineTier: 8, stackable: true, maxStack: 999, price: 0, iconID: 51 },
    "189": { name: "寵物精鍊石 Lv9", description: "儲夠 10 個可兌換同級「寵物技能升級卷 Lv9」。", type: "material", subType: "pet_refine_stone", refineTier: 9, stackable: true, maxStack: 999, price: 0, iconID: 79 },
    "190": { name: "寵物精鍊石 Lv10", description: "儲夠 10 個可兌換同級「寵物技能升級卷 Lv10」。", type: "material", subType: "pet_refine_stone", refineTier: 10, stackable: true, maxStack: 999, price: 0, iconID: 80 },
    "191": { name: "寵物技能升級卷 Lv1", description: "對寵物一格「技能 Lv1」指令使用，提升至 Lv2。", type: "pet_skill_upgrade", petSkillUpgradeTier: 1, stackable: true, maxStack: 20, price: 0, iconID: 265 },
    "192": { name: "寵物技能升級卷 Lv2", description: "對寵物一格「技能 Lv2」指令使用，提升至 Lv3。", type: "pet_skill_upgrade", petSkillUpgradeTier: 2, stackable: true, maxStack: 20, price: 0, iconID: 265 },
    "193": { name: "寵物技能升級卷 Lv3", description: "對寵物一格「技能 Lv3」指令使用，提升至 Lv4。", type: "pet_skill_upgrade", petSkillUpgradeTier: 3, stackable: true, maxStack: 20, price: 0, iconID: 265 },
    "194": { name: "寵物技能升級卷 Lv4", description: "對寵物一格「技能 Lv4」指令使用，提升至 Lv5。", type: "pet_skill_upgrade", petSkillUpgradeTier: 4, stackable: true, maxStack: 20, price: 0, iconID: 265 },
    "195": { name: "寵物技能升級卷 Lv5", description: "對寵物一格「技能 Lv5」指令使用，提升至 Lv6。", type: "pet_skill_upgrade", petSkillUpgradeTier: 5, stackable: true, maxStack: 20, price: 0, iconID: 265 },
    "196": { name: "寵物技能升級卷 Lv6", description: "對寵物一格「技能 Lv6」指令使用，提升至 Lv7。", type: "pet_skill_upgrade", petSkillUpgradeTier: 6, stackable: true, maxStack: 20, price: 0, iconID: 265 },
    "197": { name: "寵物技能升級卷 Lv7", description: "對寵物一格「技能 Lv7」指令使用，提升至 Lv8。", type: "pet_skill_upgrade", petSkillUpgradeTier: 7, stackable: true, maxStack: 20, price: 0, iconID: 265 },
    "198": { name: "寵物技能升級卷 Lv8", description: "對寵物一格「技能 Lv8」指令使用，提升至 Lv9。", type: "pet_skill_upgrade", petSkillUpgradeTier: 8, stackable: true, maxStack: 20, price: 0, iconID: 265 },
    "199": { name: "寵物技能升級卷 Lv9", description: "對寵物一格「技能 Lv9」指令使用，提升至 Lv10。", type: "pet_skill_upgrade", petSkillUpgradeTier: 9, stackable: true, maxStack: 20, price: 0, iconID: 265 },
    "200": { name: "寵物技能升級卷 Lv10", description: "對寵物一格「技能 Lv10」指令使用，已達最高等級時無法再升。", type: "pet_skill_upgrade", petSkillUpgradeTier: 10, stackable: true, maxStack: 20, price: 0, iconID: 265 },
    "201": { name: "國度哥布林印記", description: "擊敗國度哥布林後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1001 },
    "202": { name: "妖嬈曼陀羅印記", description: "擊敗妖嬈曼陀羅後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1002 },
    "203": { name: "紅帽哥布林印記", description: "擊敗紅帽哥布林後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1003 },
    "204": { name: "失落士兵印記", description: "擊敗失落士兵後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1004 },
    "205": { name: "荒野盜賊印記", description: "擊敗荒野盜賊後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1005 },
    "206": { name: "守護騎士印記", description: "擊敗守護騎士後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1006 },
    "207": { name: "影子武士印記", description: "擊敗影子武士後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1007 },
    "208": { name: "異教徒印記", description: "擊敗異教徒後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1008 },
    "209": { name: "蠻族鬥士印記", description: "擊敗蠻族鬥士後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1009 },
    "210": { name: "吟遊詩人印記", description: "擊敗吟遊詩人後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1010 },
    "211": { name: "神官護衛印記", description: "擊敗神官護衛後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1011 },
    "212": { name: "枯木衛兵印記", description: "擊敗枯木衛兵後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1012 },
    "213": { name: "烈焰食人花印記", description: "擊敗烈焰食人花後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1013 },
    "214": { name: "劇毒磨菇印記", description: "擊敗劇毒磨菇後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1014 },
    "215": { name: "翠綠豌豆 shooter印記", description: "擊敗翠綠豌豆 shooter後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1015 },
    "216": { name: "寒冰苔蘚印記", description: "擊敗寒冰苔蘚後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1016 },
    "217": { name: "陽光向日葵印記", description: "擊敗陽光向日葵後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1017 },
    "218": { name: "迷幻大王花印記", description: "擊敗迷幻大王花後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1018 },
    "219": { name: "荊棘藤蔓印記", description: "擊敗荊棘藤蔓後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1019 },
    "220": { name: "浮空蒲公英印記", description: "擊敗浮空蒲公英後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1020 },
    "221": { name: "虎紋大黃蜂印記", description: "擊敗虎紋大黃蜂後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1021 },
    "222": { name: "鎧甲獨角仙印記", description: "擊敗鎧甲獨角仙後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1022 },
    "223": { name: "鐮刀螳螂印記", description: "擊敗鐮刀螳螂後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1023 },
    "224": { name: "冰晶蟬印記", description: "擊敗冰晶蟬後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1024 },
    "225": { name: "噴火蟻印記", description: "擊敗噴火蟻後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1025 },
    "226": { name: "幻紫蝴蝶印記", description: "擊敗幻紫蝴蝶後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1026 },
    "227": { name: "劇毒蠍子印記", description: "擊敗劇毒蠍子後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1027 },
    "228": { name: "跳躍蝗蟲印記", description: "擊敗跳躍蝗蟲後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1028 },
    "229": { name: "潛水龍蝨印記", description: "擊敗潛水龍蝨後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1029 },
    "230": { name: "金屬甲蟲印記", description: "擊敗金屬甲蟲後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1030 },
    "231": { name: "狂暴灰熊印記", description: "擊敗狂暴灰熊後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1031 },
    "232": { name: "疾風之狼印記", description: "擊敗疾風之狼後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1032 },
    "233": { name: "雪地白狐印記", description: "擊敗雪地白狐後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1033 },
    "234": { name: "劍齒虎印記", description: "擊敗劍齒虎後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1034 },
    "235": { name: "鋼鐵野豬印記", description: "擊敗鋼鐵野豬後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1035 },
    "236": { name: "幻影豹印記", description: "擊敗幻影豹後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1036 },
    "237": { name: "熔岩犬印記", description: "擊敗熔岩犬後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1037 },
    "238": { name: "潮汐海豹印記", description: "擊敗潮汐海豹後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1038 },
    "239": { name: "雷鳴金剛印記", description: "擊敗雷鳴金剛後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1039 },
    "240": { name: "智慧之猿印記", description: "擊敗智慧之猿後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1040 },
    "241": { name: "地穴幼龍印記", description: "擊敗地穴幼龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1041 },
    "242": { name: "噴火飛龍印記", description: "擊敗噴火飛龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1042 },
    "243": { name: "深海巨龍印記", description: "擊敗深海巨龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1043 },
    "244": { name: "雲端神龍印記", description: "擊敗雲端神龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1044 },
    "245": { name: "鋼鐵機械龍印記", description: "擊敗鋼鐵機械龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1045 },
    "246": { name: "翡翠幼龍印記", description: "擊敗翡翠幼龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1046 },
    "247": { name: "烈陽龍印記", description: "擊敗烈陽龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1047 },
    "248": { name: "冰霜之翼印記", description: "擊敗冰霜之翼後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1048 },
    "249": { name: "暴風龍印記", description: "擊敗暴風龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1049 },
    "250": { name: "混沌龍印記", description: "擊敗混沌龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1050 },
    "251": { name: "妖草曼陀羅印記", description: "擊敗妖草曼陀羅後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1051 },
    "252": { name: "幻影狼印記", description: "擊敗幻影狼後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1052 },
    "253": { name: "潮汐浪狗印記", description: "擊敗潮汐浪狗後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 298, scriptIconId: 1053 },
    "254": { name: "黃金飛龍印記", description: "擊敗黃金飛龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 329, scriptIconId: 1054 },
    "255": { name: "機械飛龍印記", description: "擊敗機械飛龍後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 326, scriptIconId: 1055 },
    "256": { name: "新手妖草印記", description: "擊敗新手妖草後獲得的証明。", type: "token", stackable: true, maxStack: 100, price: 10, iconID: 325, scriptIconId: 1056 },
    "501": { name: "回復體力藥 Lv1", description: "使用後回復 150 點 HP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 50, iconID: 5, effect: { hp: 150 } },
    "502": { name: "回復體力藥 Lv2", description: "使用後回復 300 點 HP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 100, iconID: 1, effect: { hp: 300 } },
    "503": { name: "回復體力藥 Lv3", description: "使用後回復 450 點 HP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 150, iconID: 28, effect: { hp: 450 } },
    "504": { name: "回復體力藥 Lv4", description: "使用後回復 600 點 HP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 200, iconID: 56, effect: { hp: 600 } },
    "505": { name: "回復體力藥 Lv5", description: "使用後回復 750 點 HP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 250, iconID: 9, effect: { hp: 750 } },
    "506": { name: "回復體力藥 Lv6", description: "使用後回復 900 點 HP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 300, iconID: 168, effect: { hp: 900 } },
    "507": { name: "回復體力藥 Lv7", description: "使用後回復 1050 點 HP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 350, iconID: 196, effect: { hp: 1050 } },
    "508": { name: "回復體力藥 Lv8", description: "使用後回復 1200 點 HP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 400, iconID: 197, effect: { hp: 1200 } },
    "509": { name: "回復體力藥 Lv9", description: "使用後回復 1350 點 HP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 450, iconID: 36, effect: { hp: 1350 } },
    "510": { name: "回復體力藥 Lv10", description: "使用後回復 1500 點 HP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 500, iconID: 4, effect: { hp: 1500 } },
    "511": { name: "回復魔力藥 Lv1", description: "使用後回復 50 點 MP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 50, iconID: 6, effect: { mp: 50 } },
    "512": { name: "回復魔力藥 Lv2", description: "使用後回復 100 點 MP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 100, iconID: 2, effect: { mp: 100 } },
    "513": { name: "回復魔力藥 Lv3", description: "使用後回復 150 點 MP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 150, iconID: 30, effect: { mp: 150 } },
    "514": { name: "回復魔力藥 Lv4", description: "使用後回復 200 點 MP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 200, iconID: 58, effect: { mp: 200 } },
    "515": { name: "回復魔力藥 Lv5", description: "使用後回復 250 點 MP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 250, iconID: 169, effect: { mp: 250 } },
    "516": { name: "回復魔力藥 Lv6", description: "使用後回復 300 點 MP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 300, iconID: 198, effect: { mp: 300 } },
    "517": { name: "回復魔力藥 Lv7", description: "使用後回復 350 點 MP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 350, iconID: 170, effect: { mp: 350 } },
    "518": { name: "回復魔力藥 Lv8", description: "使用後回復 400 點 MP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 400, iconID: 1, effect: { mp: 400 } },
    "519": { name: "回復魔力藥 Lv9", description: "使用後回復 450 點 MP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 450, iconID: 29, effect: { mp: 450 } },
    "520": { name: "回復魔力藥 Lv10", description: "使用後回復 500 點 MP。可堆疊，最多 4 個。", type: "consumable", stackable: true, maxStack: 4, price: 500, iconID: 57, effect: { mp: 500 } },
    "400": { name: "木劍", iconID: 123, type: "weapon", description: "笨重但紮實的鐵劍。", stackable: false },
    "401": { name: "見習直劍 LV1", description: "見習直劍，無精通要求即可裝備。擅長提升命中。", type: "weapon", weaponClass: "sword", weaponTier: 1, stackable: false, durability: 90, iconID: 141, price: 50, statsRange: { atk: [20, 30], hit: [1, 5] } },
    "402": { name: "鍛鐵長劍 LV2", description: "鍛鐵長劍，需要劍術精通 LV2。擅長提升命中。", type: "weapon", weaponClass: "sword", weaponTier: 2, stackable: false, durability: 100, iconID: 142, price: 100, statsRange: { atk: [40, 50], hit: [4, 10] }, skillReq: { skillKey: "life_sword_mastery", level: 2 } },
    "403": { name: "精鋼闊劍 LV3", description: "精鋼闊劍，需要劍術精通 LV3。擅長提升命中。", type: "weapon", weaponClass: "sword", weaponTier: 3, stackable: false, durability: 110, iconID: 140, price: 150, statsRange: { atk: [50, 70], hit: [6, 15] }, skillReq: { skillKey: "life_sword_mastery", level: 3 } },
    "404": { name: "白銀騎士劍 LV4", description: "白銀騎士劍，需要劍術精通 LV4。擅長提升命中。", type: "weapon", weaponClass: "sword", weaponTier: 4, stackable: false, durability: 120, iconID: 92, price: 200, statsRange: { atk: [60, 90], hit: [8, 20] }, skillReq: { skillKey: "life_sword_mastery", level: 4 } },
    "405": { name: "蒼狼銀刃 LV5", description: "蒼狼銀刃，需要劍術精通 LV5。擅長提升命中。", type: "weapon", weaponClass: "sword", weaponTier: 5, stackable: false, durability: 130, iconID: 84, price: 250, statsRange: { atk: [70, 110], hit: [10, 25] }, skillReq: { skillKey: "life_sword_mastery", level: 5 } },
    "406": { name: "龍紋寬劍 LV6", description: "龍紋寬劍，需要劍術精通 LV6。擅長提升命中。", type: "weapon", weaponClass: "sword", weaponTier: 6, stackable: false, durability: 140, iconID: 85, price: 300, statsRange: { atk: [80, 130], hit: [12, 30] }, skillReq: { skillKey: "life_sword_mastery", level: 6 } },
    "407": { name: "焰紋聖劍 LV7", description: "焰紋聖劍，需要劍術精通 LV7。擅長提升命中。", type: "weapon", weaponClass: "sword", weaponTier: 7, stackable: false, durability: 150, iconID: 86, price: 350, statsRange: { atk: [90, 150], hit: [14, 35] }, skillReq: { skillKey: "life_sword_mastery", level: 7 } },
    "408": { name: "星河斬劍 LV8", description: "星河斬劍，需要劍術精通 LV8。擅長提升命中。", type: "weapon", weaponClass: "sword", weaponTier: 8, stackable: false, durability: 160, iconID: 88, price: 400, statsRange: { atk: [100, 170], hit: [16, 40] }, skillReq: { skillKey: "life_sword_mastery", level: 8 } },
    "409": { name: "蒼天誓劍 LV9", description: "蒼天誓劍，需要劍術精通 LV9。擅長提升命中。", type: "weapon", weaponClass: "sword", weaponTier: 9, stackable: false, durability: 170, iconID: 87, price: 450, statsRange: { atk: [110, 190], hit: [18, 45] }, skillReq: { skillKey: "life_sword_mastery", level: 9 } },
    "410": { name: "天選神劍 LV10", description: "天選神劍，需要劍術精通 LV10。擅長提升命中。", type: "weapon", weaponClass: "sword", weaponTier: 10, stackable: false, durability: 180, iconID: 112, price: 500, statsRange: { atk: [120, 210], hit: [20, 50] }, skillReq: { skillKey: "life_sword_mastery", level: 10 } },
    "411": { name: "野營手斧 LV1", description: "野營手斧，無精通要求即可裝備。擅長提升暴擊。", type: "weapon", weaponClass: "axe", weaponTier: 1, stackable: false, durability: 90, iconID: 61, price: 50, statsRange: { atk: [25, 35], crit: [1, 5] } },
    "412": { name: "雙刃戰斧 LV2", description: "雙刃戰斧，需要斧術精通 LV2。擅長提升暴擊。", type: "weapon", weaponClass: "axe", weaponTier: 2, stackable: false, durability: 100, iconID: 59, price: 100, statsRange: { atk: [45, 60], crit: [4, 10] }, skillReq: { skillKey: "life_axe_mastery", level: 2 } },
    "413": { name: "碎骨巨斧 LV3", description: "碎骨巨斧，需要斧術精通 LV3。擅長提升暴擊。", type: "weapon", weaponClass: "axe", weaponTier: 3, stackable: false, durability: 110, iconID: 52, price: 150, statsRange: { atk: [65, 85], crit: [6, 15] }, skillReq: { skillKey: "life_axe_mastery", level: 3 } },
    "414": { name: "嗜血狂斧 LV4", description: "嗜血狂斧，需要斧術精通 LV4。擅長提升暴擊。", type: "weapon", weaponClass: "axe", weaponTier: 4, stackable: false, durability: 120, iconID: 64, price: 200, statsRange: { atk: [85, 110], crit: [8, 20] }, skillReq: { skillKey: "life_axe_mastery", level: 4 } },
    "415": { name: "雷霆裂斧 LV5", description: "雷霆裂斧，需要斧術精通 LV5。擅長提升暴擊。", type: "weapon", weaponClass: "axe", weaponTier: 5, stackable: false, durability: 130, iconID: 369, price: 250, statsRange: { atk: [105, 135], crit: [10, 25] }, skillReq: { skillKey: "life_axe_mastery", level: 5 } },
    "416": { name: "熔岩斷岳斧 LV6", description: "熔岩斷岳斧，需要斧術精通 LV6。擅長提升暴擊。", type: "weapon", weaponClass: "axe", weaponTier: 6, stackable: false, durability: 140, iconID: 206, price: 300, statsRange: { atk: [125, 160], crit: [12, 30] }, skillReq: { skillKey: "life_axe_mastery", level: 6 } },
    "417": { name: "暴風斬斧 LV7", description: "暴風斬斧，需要斧術精通 LV7。擅長提升暴擊。", type: "weapon", weaponClass: "axe", weaponTier: 7, stackable: false, durability: 150, iconID: 118, price: 350, statsRange: { atk: [145, 185], crit: [14, 35] }, skillReq: { skillKey: "life_axe_mastery", level: 7 } },
    "418": { name: "修羅滅斧 LV8", description: "修羅滅斧，需要斧術精通 LV8。擅長提升暴擊。", type: "weapon", weaponClass: "axe", weaponTier: 8, stackable: false, durability: 160, iconID: 205, price: 400, statsRange: { atk: [165, 210], crit: [16, 40] }, skillReq: { skillKey: "life_axe_mastery", level: 8 } },
    "419": { name: "魔王碎天斧 LV9", description: "魔王碎天斧，需要斧術精通 LV9。擅長提升暴擊。", type: "weapon", weaponClass: "axe", weaponTier: 9, stackable: false, durability: 170, iconID: 90, price: 450, statsRange: { atk: [185, 235], crit: [18, 45] }, skillReq: { skillKey: "life_axe_mastery", level: 9 } },
    "420": { name: "終焉破滅斧 LV10", description: "終焉破滅斧，需要斧術精通 LV10。擅長提升暴擊。", type: "weapon", weaponClass: "axe", weaponTier: 10, stackable: false, durability: 180, iconID: 372, price: 500, statsRange: { atk: [205, 260], crit: [20, 50] }, skillReq: { skillKey: "life_axe_mastery", level: 10 } },
    "421": { name: "木柄短槍 LV1", description: "木柄短槍，無精通要求即可裝備。擅長提升反擊。", type: "weapon", weaponClass: "spear", weaponTier: 1, stackable: false, durability: 90, iconID: 63, price: 50, statsRange: { atk: [25, 30], ctr: [1, 5] } },
    "422": { name: "鐵尖長槍 LV2", description: "鐵尖長槍，需要槍術精通 LV2。擅長提升反擊。", type: "weapon", weaponClass: "spear", weaponTier: 2, stackable: false, durability: 100, iconID: 119, price: 100, statsRange: { atk: [45, 60], ctr: [4, 10] }, skillReq: { skillKey: "life_spear_mastery", level: 2 } },
    "423": { name: "衝鋒騎槍 LV3", description: "衝鋒騎槍，需要槍術精通 LV3。擅長提升反擊。", type: "weapon", weaponClass: "spear", weaponTier: 3, stackable: false, durability: 110, iconID: 204, price: 150, statsRange: { atk: [65, 80], ctr: [6, 15] }, skillReq: { skillKey: "life_spear_mastery", level: 3 } },
    "424": { name: "龍鱗刺槍 LV4", description: "龍鱗刺槍，需要槍術精通 LV4。擅長提升反擊。", type: "weapon", weaponClass: "spear", weaponTier: 4, stackable: false, durability: 120, iconID: 117, price: 200, statsRange: { atk: [85, 100], ctr: [8, 20] }, skillReq: { skillKey: "life_spear_mastery", level: 4 } },
    "425": { name: "銀月長槍 LV5", description: "銀月長槍，需要槍術精通 LV5。擅長提升反擊。", type: "weapon", weaponClass: "spear", weaponTier: 5, stackable: false, durability: 130, iconID: 60, price: 250, statsRange: { atk: [105, 120], ctr: [10, 25] }, skillReq: { skillKey: "life_spear_mastery", level: 5 } },
    "426": { name: "烈焰戰矛 LV6", description: "烈焰戰矛，需要槍術精通 LV6。擅長提升反擊。", type: "weapon", weaponClass: "spear", weaponTier: 6, stackable: false, durability: 140, iconID: 116, price: 300, statsRange: { atk: [125, 140], ctr: [12, 30] }, skillReq: { skillKey: "life_spear_mastery", level: 6 } },
    "427": { name: "雷霆穿雲槍 LV7", description: "雷霆穿雲槍，需要槍術精通 LV7。擅長提升反擊。", type: "weapon", weaponClass: "spear", weaponTier: 7, stackable: false, durability: 150, iconID: 115, price: 350, statsRange: { atk: [145, 160], ctr: [14, 35] }, skillReq: { skillKey: "life_spear_mastery", level: 7 } },
    "428": { name: "蒼龍破陣槍 LV8", description: "蒼龍破陣槍，需要槍術精通 LV8。擅長提升反擊。", type: "weapon", weaponClass: "spear", weaponTier: 8, stackable: false, durability: 160, iconID: 114, price: 400, statsRange: { atk: [165, 180], ctr: [16, 40] }, skillReq: { skillKey: "life_spear_mastery", level: 8 } },
    "429": { name: "聖徽鎮魔槍 LV9", description: "聖徽鎮魔槍，需要槍術精通 LV9。擅長提升反擊。", type: "weapon", weaponClass: "spear", weaponTier: 9, stackable: false, durability: 170, iconID: 177, price: 450, statsRange: { atk: [185, 200], ctr: [18, 45] }, skillReq: { skillKey: "life_spear_mastery", level: 9 } },
    "430": { name: "滅魔神槍 LV10", description: "滅魔神槍，需要槍術精通 LV10。擅長提升反擊。", type: "weapon", weaponClass: "spear", weaponTier: 10, stackable: false, durability: 180, iconID: 176, price: 500, statsRange: { atk: [205, 220], ctr: [20, 50] }, skillReq: { skillKey: "life_spear_mastery", level: 10 } },
    "431": { name: "獵戶短弓 LV1", description: "獵戶短弓，無精通要求即可裝備。擅長提升敏捷。", type: "weapon", weaponClass: "bow", weaponTier: 1, stackable: false, durability: 90, iconID: 149, price: 50, statsRange: { atk: [20, 30], agi: [1, 10] } },
    "432": { name: "榆木長弓 LV2", description: "榆木長弓，需要弓術精通 LV2。擅長提升敏捷。", type: "weapon", weaponClass: "bow", weaponTier: 2, stackable: false, durability: 100, iconID: 120, price: 100, statsRange: { atk: [30, 50], agi: [10, 20] }, skillReq: { skillKey: "life_bow_mastery", level: 2 } },
    "433": { name: "複合獵弓 LV3", description: "複合獵弓，需要弓術精通 LV3。擅長提升敏捷。", type: "weapon", weaponClass: "bow", weaponTier: 3, stackable: false, durability: 110, iconID: 146, price: 150, statsRange: { atk: [40, 70], agi: [20, 30] }, skillReq: { skillKey: "life_bow_mastery", level: 3 } },
    "434": { name: "風行靈弓 LV4", description: "風行靈弓，需要弓術精通 LV4。擅長提升敏捷。", type: "weapon", weaponClass: "bow", weaponTier: 4, stackable: false, durability: 120, iconID: 145, price: 200, statsRange: { atk: [50, 90], agi: [30, 40] }, skillReq: { skillKey: "life_bow_mastery", level: 4 } },
    "435": { name: "銀弦獵弓 LV5", description: "銀弦獵弓，需要弓術精通 LV5。擅長提升敏捷。", type: "weapon", weaponClass: "bow", weaponTier: 5, stackable: false, durability: 130, iconID: 147, price: 250, statsRange: { atk: [60, 110], agi: [40, 50] }, skillReq: { skillKey: "life_bow_mastery", level: 5 } },
    "436": { name: "蒼鷹破空弓 LV6", description: "蒼鷹破空弓，需要弓術精通 LV6。擅長提升敏捷。", type: "weapon", weaponClass: "bow", weaponTier: 6, stackable: false, durability: 140, iconID: 375, price: 300, statsRange: { atk: [70, 130], agi: [50, 60] }, skillReq: { skillKey: "life_bow_mastery", level: 6 } },
    "437": { name: "月影無聲弓 LV7", description: "月影無聲弓，需要弓術精通 LV7。擅長提升敏捷。", type: "weapon", weaponClass: "bow", weaponTier: 7, stackable: false, durability: 150, iconID: 376, price: 350, statsRange: { atk: [80, 150], agi: [60, 70] }, skillReq: { skillKey: "life_bow_mastery", level: 7 } },
    "438": { name: "星落穿雲弓 LV8", description: "星落穿雲弓，需要弓術精通 LV8。擅長提升敏捷。", type: "weapon", weaponClass: "bow", weaponTier: 8, stackable: false, durability: 160, iconID: 377, price: 400, statsRange: { atk: [90, 170], agi: [70, 80] }, skillReq: { skillKey: "life_bow_mastery", level: 8 } },
    "439": { name: "天狼逐風弓 LV9", description: "天狼逐風弓，需要弓術精通 LV9。擅長提升敏捷。", type: "weapon", weaponClass: "bow", weaponTier: 9, stackable: false, durability: 170, iconID: 378, price: 450, statsRange: { atk: [100, 190], agi: [80, 90] }, skillReq: { skillKey: "life_bow_mastery", level: 9 } },
    "440": { name: "神弓・破曉 LV10", description: "神弓・破曉，需要弓術精通 LV10。擅長提升敏捷。", type: "weapon", weaponClass: "bow", weaponTier: 10, stackable: false, durability: 180, iconID: 379, price: 500, statsRange: { atk: [110, 210], agi: [90, 100] }, skillReq: { skillKey: "life_bow_mastery", level: 10 } },
    // 防具 body 451–460（DEF：LV1 20–30，之後每級 min+10 / max+15）
    "451": { name: "見習布衣 LV1", description: "麻布與舊布拼縫的見習防具。無精通要求即可裝備，能提升防禦並略增閃避，適合剛出門的冒險者。", type: "armor", subType: "body", armorTier: 1, stackable: false, durability: 90, iconID: 1150, price: 50, statsRange: { def: [20, 30], evade: [1, 5] } },
    "452": { name: "獵戶皮甲 LV2", description: "灰狼皮縫製的輕甲，需要防具精通 LV2。比布衣更韌，擅長提升閃避。", type: "armor", subType: "body", armorTier: 2, stackable: false, durability: 100, iconID: 1149, price: 100, statsRange: { def: [40, 50], evade: [4, 10] }, skillReq: { skillKey: "life_armor_mastery", level: 2 } },
    "453": { name: "鍛釘鎖甲 LV3", description: "鐵環與皮帶編接的中甲，需要防具精通 LV3。有效抵禦斬擊，並強化閃避。", type: "armor", subType: "body", armorTier: 3, stackable: false, durability: 110, iconID: 1153, price: 150, statsRange: { def: [50, 70], evade: [6, 15] }, skillReq: { skillKey: "life_armor_mastery", level: 3 } },
    "454": { name: "白銀胸甲 LV4", description: "白銀包邊的胸甲，需要防具精通 LV4。防護穩定，擅長提升閃避。", type: "armor", subType: "body", armorTier: 4, stackable: false, durability: 120, iconID: 1152, price: 200, statsRange: { def: [60, 85], evade: [8, 20] }, skillReq: { skillKey: "life_armor_mastery", level: 4 } },
    "455": { name: "蒼狼戰袍 LV5", description: "蒼狼毛皮襯裡的戰袍，需要防具精通 LV5。輕量卻結實，擅長提升閃避。", type: "armor", subType: "body", armorTier: 5, stackable: false, durability: 130, iconID: 1148, price: 250, statsRange: { def: [70, 100], evade: [10, 25] }, skillReq: { skillKey: "life_armor_mastery", level: 5 } },
    "456": { name: "龍紋重甲 LV6", description: "鑄有龍紋的厚甲，需要防具精通 LV6。防禦大幅提升，擅長提升閃避。", type: "armor", subType: "body", armorTier: 6, stackable: false, durability: 140, iconID: 1158, price: 300, statsRange: { def: [80, 115], evade: [12, 30] }, skillReq: { skillKey: "life_armor_mastery", level: 6 } },
    "457": { name: "焰紋聖甲 LV7", description: "焰紋加持的聖甲，需要防具精通 LV7。能減輕重擊，擅長提升閃避。", type: "armor", subType: "body", armorTier: 7, stackable: false, durability: 150, iconID: 1157, price: 350, statsRange: { def: [90, 130], evade: [14, 35] }, skillReq: { skillKey: "life_armor_mastery", level: 7 } },
    "458": { name: "星河護衣 LV8", description: "星河紋樣編織的護衣，需要防具精通 LV8。難以被輕易命中，擅長提升閃避。", type: "armor", subType: "body", armorTier: 8, stackable: false, durability: 160, iconID: 1156, price: 400, statsRange: { def: [100, 145], evade: [16, 40] }, skillReq: { skillKey: "life_armor_mastery", level: 8 } },
    "459": { name: "蒼天寶甲 LV9", description: "蒼天符文加護的寶甲，需要防具精通 LV9。近乎騎士級防護，擅長提升閃避。", type: "armor", subType: "body", armorTier: 9, stackable: false, durability: 170, iconID: 1155, price: 450, statsRange: { def: [110, 160], evade: [18, 45] }, skillReq: { skillKey: "life_armor_mastery", level: 9 } },
    "460": { name: "天選神铠 LV10", description: "天選者專用的神铠，需要防具精通 LV10。頂級防禦與閃避，獻予真正的強者。", type: "armor", subType: "body", armorTier: 10, stackable: false, durability: 180, iconID: 132, price: 500, statsRange: { def: [120, 175], evade: [20, 50] }, skillReq: { skillKey: "life_armor_mastery", level: 10 } },
    // 鞋子 feet 461–470
    "461": { name: "見習布鞋 LV1", description: "麻布縫製的見習鞋。無精通要求即可裝備，略增防禦與敏捷，適合長途趕路的新手。", type: "armor", subType: "feet", armorTier: 1, stackable: false, durability: 90, iconID: 1307, price: 50, statsRange: { def: [20, 30], agi: [1, 10] } },
    "462": { name: "獵戶皮靴 LV2", description: "灰狼皮製輕靴，需要防具精通 LV2。比布鞋更耐走，擅長提升敏捷。", type: "armor", subType: "feet", armorTier: 2, stackable: false, durability: 100, iconID: 1301, price: 100, statsRange: { def: [30, 50], agi: [10, 20] }, skillReq: { skillKey: "life_armor_mastery", level: 2 } },
    "463": { name: "鍛釘履 LV3", description: "鐵釘加固的硬底鞋，需要防具精通 LV3。穩固踏地，並強化敏捷。", type: "armor", subType: "feet", armorTier: 3, stackable: false, durability: 110, iconID: 1332, price: 150, statsRange: { def: [40, 70], agi: [30, 40] }, skillReq: { skillKey: "life_armor_mastery", level: 3 } },
    "464": { name: "白銀鏈靴 LV4", description: "白銀扣環的鏈甲靴，需要防具精通 LV4。防護與靈活兼備，擅長提升敏捷。", type: "armor", subType: "feet", armorTier: 4, stackable: false, durability: 120, iconID: 1333, price: 200, statsRange: { def: [50, 90], agi: [40, 50] }, skillReq: { skillKey: "life_armor_mastery", level: 4 } },
    "465": { name: "蒼狼足履 LV5", description: "蒼狼毛皮襯裡的足履，需要防具精通 LV5。輕快無聲，擅長提升敏捷。", type: "armor", subType: "feet", armorTier: 5, stackable: false, durability: 130, iconID: 1334, price: 250, statsRange: { def: [60, 110], agi: [50, 60] }, skillReq: { skillKey: "life_armor_mastery", level: 5 } },
    "466": { name: "龍紋戰靴 LV6", description: "鑄有龍紋的戰靴，需要防具精通 LV6。重步亦穩，擅長提升敏捷。", type: "armor", subType: "feet", armorTier: 6, stackable: false, durability: 140, iconID: 1336, price: 300, statsRange: { def: [70, 130], agi: [60, 70] }, skillReq: { skillKey: "life_armor_mastery", level: 6 } },
    "467": { name: "焰紋神足 LV7", description: "焰紋加持的神足，需要防具精通 LV7。減輕疲累，擅長提升敏捷。", type: "armor", subType: "feet", armorTier: 7, stackable: false, durability: 150, iconID: 1335, price: 350, statsRange: { def: [80, 150], agi: [70, 80] }, skillReq: { skillKey: "life_armor_mastery", level: 7 } },
    "468": { name: "星河步靴 LV8", description: "星河紋樣的步靴，需要防具精通 LV8。步伐如飛，擅長提升敏捷。", type: "armor", subType: "feet", armorTier: 8, stackable: false, durability: 160, iconID: 1331, price: 400, statsRange: { def: [90, 170], agi: [80, 90] }, skillReq: { skillKey: "life_armor_mastery", level: 8 } },
    "469": { name: "蒼天风行靴 LV9", description: "蒼天符文加護的风行靴，需要防具精通 LV9。近乎無影，擅長提升敏捷。", type: "armor", subType: "feet", armorTier: 9, stackable: false, durability: 170, iconID: 1304, price: 450, statsRange: { def: [100, 190], agi: [90, 100] }, skillReq: { skillKey: "life_armor_mastery", level: 9 } },
    "470": { name: "天選神履 LV10", description: "天選者專用的神履，需要防具精通 LV10。頂級防禦與敏捷，獻予真正的強者。", type: "armor", subType: "feet", armorTier: 10, stackable: false, durability: 180, iconID: 1337, price: 500, statsRange: { def: [110, 210], agi: [100, 110] }, skillReq: { skillKey: "life_armor_mastery", level: 10 } },
    // 頭盔 head 471–480
    "471": { name: "見習布帽 LV1", description: "麻布縫製的見習帽。無精通要求即可裝備，略增防禦與體力上限，適合剛出門的冒險者。", type: "armor", subType: "head", armorTier: 1, stackable: false, durability: 90, iconID: 1232, price: 50, statsRange: { def: [20, 30], hp: [10, 100] } },
    "472": { name: "獵戶皮盔 LV2", description: "灰狼皮製輕盔，需要防具精通 LV2。比布帽更韌，擅長提升體力上限。", type: "armor", subType: "head", armorTier: 2, stackable: false, durability: 100, iconID: 1233, price: 100, statsRange: { def: [30, 50], hp: [100, 200] }, skillReq: { skillKey: "life_armor_mastery", level: 2 } },
    "473": { name: "鍛釘盔 LV3", description: "鐵環加固的硬盔，需要防具精通 LV3。有效抵禦重擊，並強化體力上限。", type: "armor", subType: "head", armorTier: 3, stackable: false, durability: 110, iconID: 1234, price: 150, statsRange: { def: [40, 70], hp: [300, 400] }, skillReq: { skillKey: "life_armor_mastery", level: 3 } },
    "474": { name: "白銀盔 LV4", description: "白銀包邊的盔，需要防具精通 LV4。防護穩定，擅長提升體力上限。", type: "armor", subType: "head", armorTier: 4, stackable: false, durability: 120, iconID: 1235, price: 200, statsRange: { def: [50, 90], hp: [400, 500] }, skillReq: { skillKey: "life_armor_mastery", level: 4 } },
    "475": { name: "蒼狼冠 LV5", description: "蒼狼毛皮襯裡的冠盔，需要防具精通 LV5。輕量卻結實，擅長提升體力上限。", type: "armor", subType: "head", armorTier: 5, stackable: false, durability: 130, iconID: 1261, price: 250, statsRange: { def: [60, 110], hp: [500, 600] }, skillReq: { skillKey: "life_armor_mastery", level: 5 } },
    "476": { name: "龍紋重盔 LV6", description: "鑄有龍紋的厚盔，需要防具精通 LV6。防禦大幅提升，擅長提升體力上限。", type: "armor", subType: "head", armorTier: 6, stackable: false, durability: 140, iconID: 1207, price: 300, statsRange: { def: [70, 130], hp: [600, 700] }, skillReq: { skillKey: "life_armor_mastery", level: 6 } },
    "477": { name: "焰紋神冠 LV7", description: "焰紋加持的神冠，需要防具精通 LV7。能減輕重擊，擅長提升體力上限。", type: "armor", subType: "head", armorTier: 7, stackable: false, durability: 150, iconID: 1205, price: 350, statsRange: { def: [80, 150], hp: [700, 800] }, skillReq: { skillKey: "life_armor_mastery", level: 7 } },
    "478": { name: "星河冠 LV8", description: "星河紋樣的冠盔，需要防具精通 LV8。難以被輕易擊倒，擅長提升體力上限。", type: "armor", subType: "head", armorTier: 8, stackable: false, durability: 160, iconID: 1179, price: 400, statsRange: { def: [90, 170], hp: [800, 900] }, skillReq: { skillKey: "life_armor_mastery", level: 8 } },
    "479": { name: "蒼天宝冠 LV9", description: "蒼天符文加護的宝冠，需要防具精通 LV9。近乎騎士級防護，擅長提升體力上限。", type: "armor", subType: "head", armorTier: 9, stackable: false, durability: 170, iconID: 1204, price: 450, statsRange: { def: [100, 190], hp: [900, 1000] }, skillReq: { skillKey: "life_armor_mastery", level: 9 } },
    "480": { name: "天選神冠 LV10", description: "天選者專用的神冠，需要防具精通 LV10。頂級防禦與體力上限，獻予真正的強者。", type: "armor", subType: "head", armorTier: 10, stackable: false, durability: 180, iconID: 1208, price: 500, statsRange: { def: [110, 210], hp: [1000, 1100] }, skillReq: { skillKey: "life_armor_mastery", level: 10 } },
    // 法帽 mage_head 481–490
    "481": { name: "見習法帽 LV1", description: "粗布縫製的見習法帽。無精通要求即可裝備，略增防禦與魔力上限，適合初學魔法的冒險者。", type: "armor", subType: "mage_head", armorTier: 1, stackable: false, durability: 90, iconID: 1174, price: 50, statsRange: { def: [20, 30], mp: [20, 200] } },
    "482": { name: "學徒尖帽 LV2", description: "學徒常用的尖帽，需要防具精通 LV2。比布帽更穩，擅長提升魔力上限。", type: "armor", subType: "mage_head", armorTier: 2, stackable: false, durability: 100, iconID: 1173, price: 100, statsRange: { def: [30, 50], mp: [200, 400] }, skillReq: { skillKey: "life_armor_mastery", level: 2 } },
    "483": { name: "符文法冠 LV3", description: "嵌入初級符文的法冠，需要防具精通 LV3。集中精神，並強化魔力上限。", type: "armor", subType: "mage_head", armorTier: 3, stackable: false, durability: 110, iconID: 1172, price: 150, statsRange: { def: [40, 70], mp: [400, 600] }, skillReq: { skillKey: "life_armor_mastery", level: 3 } },
    "484": { name: "白銀巫帽 LV4", description: "白銀線縫的巫帽，需要防具精通 LV4。防護穩定，擅長提升魔力上限。", type: "armor", subType: "mage_head", armorTier: 4, stackable: false, durability: 120, iconID: 1171, price: 200, statsRange: { def: [50, 90], mp: [600, 800] }, skillReq: { skillKey: "life_armor_mastery", level: 4 } },
    "485": { name: "蒼狼靈帽 LV5", description: "蒼狼毛系带的靈帽，需要防具精通 LV5。輕便通靈，擅長提升魔力上限。", type: "armor", subType: "mage_head", armorTier: 5, stackable: false, durability: 130, iconID: 1170, price: 250, statsRange: { def: [60, 110], mp: [800, 1000] }, skillReq: { skillKey: "life_armor_mastery", level: 5 } },
    "486": { name: "龍紋魔冠 LV6", description: "鑄有龍紋的魔冠，需要防具精通 LV6。大幅強化魔力，擅長提升魔力上限。", type: "armor", subType: "mage_head", armorTier: 6, stackable: false, durability: 140, iconID: 1169, price: 300, statsRange: { def: [70, 130], mp: [1000, 1200] }, skillReq: { skillKey: "life_armor_mastery", level: 6 } },
    "487": { name: "焰紋咒冠 LV7", description: "焰紋加持的咒冠，需要防具精通 LV7。思緒清明，擅長提升魔力上限。", type: "armor", subType: "mage_head", armorTier: 7, stackable: false, durability: 150, iconID: 1266, price: 350, statsRange: { def: [80, 150], mp: [1200, 1400] }, skillReq: { skillKey: "life_armor_mastery", level: 7 } },
    "488": { name: "星河巫冠 LV8", description: "星河紋樣的巫冠，需要防具精通 LV8。難以被魔力反噬，擅長提升魔力上限。", type: "armor", subType: "mage_head", armorTier: 8, stackable: false, durability: 160, iconID: 1210, price: 400, statsRange: { def: [90, 170], mp: [1400, 1600] }, skillReq: { skillKey: "life_armor_mastery", level: 8 } },
    "489": { name: "蒼天聖冠 LV9", description: "蒼天符文加護的聖冠，需要防具精通 LV9。近乎大魔導級防護，擅長提升魔力上限。", type: "armor", subType: "mage_head", armorTier: 9, stackable: false, durability: 170, iconID: 1265, price: 450, statsRange: { def: [100, 190], mp: [1600, 1800] }, skillReq: { skillKey: "life_armor_mastery", level: 9 } },
    "490": { name: "天選神帽 LV10", description: "天選者專用的神帽，需要防具精通 LV10。頂級防禦與魔力上限，獻予真正的強者。", type: "armor", subType: "mage_head", armorTier: 10, stackable: false, durability: 180, iconID: 1260, price: 500, statsRange: { def: [110, 210], mp: [1800, 2000] }, skillReq: { skillKey: "life_armor_mastery", level: 10 } },
    "301": { name: "枯枝原木 LV1", description: "1級木材。樹齡極短的枯枝，質地鬆軟，適合製作初級木製裝備與工具。", type: "material", subType: "wood", materialTier: 1, stackable: true, maxStack: 20, price: 10, iconID: 25 },
    "302": { name: "松脂木段 LV2", description: "2級木材。帶松脂香氣的木段，纖維韌性提升，可用於製作進階木製裝備。", type: "material", subType: "wood", materialTier: 2, stackable: true, maxStack: 20, price: 20, iconID: 164 },
    "303": { name: "橡紋木板 LV3", description: "3級木材。紋理清晰的橡木板，堅固耐用，是中型木製裝備的常用素材。", type: "material", subType: "wood", materialTier: 3, stackable: true, maxStack: 20, price: 30, iconID: 309 },
    "304": { name: "楓香木材 LV4", description: "4級木材。色澤鮮明的楓香木，質地均勻，適合製作高品質木製裝備。", type: "material", subType: "wood", materialTier: 4, stackable: true, maxStack: 20, price: 40, iconID: 25 },
    "305": { name: "杉心原木 LV5", description: "5級木材。取自杉樹芯部的原木，抗腐性佳，可用於精良木製裝備。", type: "material", subType: "wood", materialTier: 5, stackable: true, maxStack: 20, price: 50, iconID: 164 },
    "306": { name: "榆木厚板 LV6", description: "6級木材。厚重結實的榆木板，承重能力強，是進階防具的木製素材。", type: "material", subType: "wood", materialTier: 6, stackable: true, maxStack: 20, price: 60, iconID: 309 },
    "307": { name: "鐵木樹幹 LV7", description: "7級木材。質地如鐵的稀有樹幹，極難加工，可鍛造高階木製裝備。", type: "material", subType: "wood", materialTier: 7, stackable: true, maxStack: 20, price: 70, iconID: 25 },
    "308": { name: "靈紋古木 LV8", description: "8級木材。帶有天然靈紋的千年古木，蘊含微弱魔力，是頂級木製裝備素材。", type: "material", subType: "wood", materialTier: 8, stackable: true, maxStack: 20, price: 80, iconID: 164 },
    "309": { name: "蒼龍神木 LV9", description: "9級木材。傳說蒼龍棲息之處生長的神木，堅韌無比，僅供大師級工匠使用。", type: "material", subType: "wood", materialTier: 9, stackable: true, maxStack: 20, price: 90, iconID: 309 },
    "310": { name: "世界樹心材 LV10", description: "10級木材。傳說世界樹剝落的芯材，蘊含自然之力，是頂級木製裝備的核心素材。", type: "material", subType: "wood", materialTier: 10, stackable: true, maxStack: 20, price: 100, iconID: 25 },
    "311": { name: "銅礦石 LV1", description: "1級礦石。含銅量一般的礦脈，可冶煉成初級金屬裝備素材。", type: "material", subType: "ore", materialTier: 1, stackable: true, maxStack: 20, price: 10, iconID: 22, scriptIconId: 2201 },
    "312": { name: "鐵礦石 LV2", description: "2級礦石。常見的鐵礦脈，是製作基礎金屬裝備的主要素材。", type: "material", subType: "ore", materialTier: 2, stackable: true, maxStack: 20, price: 20, iconID: 302, scriptIconId: 2202 },
    "313": { name: "錫礦石 LV3", description: "3級礦石。質地柔軟的錫礦，常與其他金屬合煉以提升裝備韌性。", type: "material", subType: "ore", materialTier: 3, stackable: true, maxStack: 20, price: 30, iconID: 330, scriptIconId: 2203 },
    "314": { name: "銀礦石 LV4", description: "4級礦石。閃耀銀光的礦脈，可冶煉成高品質銀製裝備素材。", type: "material", subType: "ore", materialTier: 4, stackable: true, maxStack: 20, price: 40, iconID: 135, scriptIconId: 2204 },
    "315": { name: "金礦石 LV5", description: "5級礦石。含金量豐富的礦脈，是精良金屬裝備的貴重素材。", type: "material", subType: "ore", materialTier: 5, stackable: true, maxStack: 20, price: 50, iconID: 23, scriptIconId: 2205 },
    "316": { name: "秘銀礦 LV6", description: "6級礦石。散發淡藍光澤的秘銀礦，輕盈而堅固，用於進階金屬裝備。", type: "material", subType: "ore", materialTier: 6, stackable: true, maxStack: 20, price: 60, iconID: 308, scriptIconId: 2206 },
    "317": { name: "黑鐵礦 LV7", description: "7級礦石。色如墨染的黑鐵礦，硬度極高，是高階金屬裝備的核心素材。", type: "material", subType: "ore", materialTier: 7, stackable: true, maxStack: 20, price: 70, iconID: 24, scriptIconId: 2207 },
    "318": { name: "龍晶礦石 LV8", description: "8級礦石。龍息淬煉而成的晶體礦脈，蘊含龍之力，僅供大師級工匠使用。", type: "material", subType: "ore", materialTier: 8, stackable: true, maxStack: 20, price: 80, iconID: 416, scriptIconId: 2208 },
    "319": { name: "隕星神鐵 LV9", description: "9級礦石。天外隕星墜落形成的神鐵，質地超凡，可鍛造傳說級金屬裝備。", type: "material", subType: "ore", materialTier: 9, stackable: true, maxStack: 20, price: 90, iconID: 417, scriptIconId: 2209 },
    "320": { name: "混沌源礦 LV10", description: "10級礦石。混沌能量凝結的究極礦脈，僅能鍛造最頂級金屬裝備。", type: "material", subType: "ore", materialTier: 10, stackable: true, maxStack: 20, price: 100, iconID: 418, scriptIconId: 2210 },
    "321": { name: "雜色獸皮 LV1", description: "1級毛皮。野外常見的雜色獸皮，皮質粗糙，適合製作初級皮製防具。", type: "material", subType: "fur", materialTier: 1, stackable: true, maxStack: 20, price: 10, iconID: 316, scriptIconId: 2001 },
    "322": { name: "灰狼毛皮 LV2", description: "2級毛皮。灰狼胸腹的柔軟毛皮，韌性尚可，可用於製作進階皮甲。", type: "material", subType: "fur", materialTier: 2, stackable: true, maxStack: 20, price: 20, iconID: 107, scriptIconId: 2002 },
    "323": { name: "野豬硬皮 LV3", description: "3級毛皮。厚實的野豬皮革，耐磨抗刮，是中型皮製防具的常用素材。", type: "material", subType: "fur", materialTier: 3, stackable: true, maxStack: 20, price: 30, iconID: 316, scriptIconId: 2003 },
    "324": { name: "棕熊厚皮 LV4", description: "4級毛皮。色澤沉穩的棕熊厚皮，保暖性佳，適合製作高品質皮甲。", type: "material", subType: "fur", materialTier: 4, stackable: true, maxStack: 20, price: 40, iconID: 107, scriptIconId: 2004 },
    "325": { name: "雪狐柔皮 LV5", description: "5級毛皮。極地雪狐的細軟皮革，輕盈柔韌，可用於精良皮製裝備。", type: "material", subType: "fur", materialTier: 5, stackable: true, maxStack: 20, price: 50, iconID: 316, scriptIconId: 2005 },
    "326": { name: "豹紋獸皮 LV6", description: "6級毛皮。帶斑紋的珍稀獸皮，韌性極佳，是進階皮甲的核心素材。", type: "material", subType: "fur", materialTier: 6, stackable: true, maxStack: 20, price: 60, iconID: 107, scriptIconId: 2006 },
    "327": { name: "龍鱗獸皮 LV7", description: "7級毛皮。似龍鱗紋理的稀有皮革，極難鞣製，可製作高階皮製防具。", type: "material", subType: "fur", materialTier: 7, stackable: true, maxStack: 20, price: 70, iconID: 316, scriptIconId: 2007 },
    "328": { name: "靈獸絨毛 LV8", description: "8級毛皮。靈獸脫落的絨毛皮革，蘊含微弱魔力，是頂級皮甲素材。", type: "material", subType: "fur", materialTier: 8, stackable: true, maxStack: 20, price: 80, iconID: 107, scriptIconId: 2008 },
    "329": { name: "蒼狼神皮 LV9", description: "9級毛皮。傳說蒼狼棲息之處剝落的神皮，堅韌無比，僅供大師級工匠使用。", type: "material", subType: "fur", materialTier: 9, stackable: true, maxStack: 20, price: 90, iconID: 316, scriptIconId: 2009 },
    "330": { name: "混沌源皮 LV10", description: "10級毛皮。混沌能量凝結的究極皮革，僅能縫製最頂級皮製防具。", type: "material", subType: "fur", materialTier: 10, stackable: true, maxStack: 20, price: 100, iconID: 107, scriptIconId: 2010 },
    "331": { name: "粗麻線 LV1", description: "1級線材。手工搓製的粗麻線，纖維不均，適合縫製初級布製防具。", type: "material", subType: "thread", materialTier: 1, stackable: true, maxStack: 20, price: 10, iconID: 400, scriptIconId: 2101 },
    "332": { name: "棉紗線 LV2", description: "2級線材。常見的棉紗紡線，手感柔和，可用於製作進階布衣。", type: "material", subType: "thread", materialTier: 2, stackable: true, maxStack: 20, price: 20, iconID: 250, scriptIconId: 2102 },
    "333": { name: "亞麻紡線 LV3", description: "3級線材。韌性良好的亞麻線，透氣耐用，是中型布甲的常用素材。", type: "material", subType: "thread", materialTier: 3, stackable: true, maxStack: 20, price: 30, iconID: 400, scriptIconId: 2103 },
    "334": { name: "絹絲線 LV4", description: "4級線材。光澤細膩的絹絲線，質地輕柔，適合縫製高品質布甲。", type: "material", subType: "thread", materialTier: 4, stackable: true, maxStack: 20, price: 40, iconID: 250, scriptIconId: 2104 },
    "335": { name: "銀紋絲線 LV5", description: "5級線材。帶銀色紋路的絲線，強韌亮澤，可用於精良布製裝備。", type: "material", subType: "thread", materialTier: 5, stackable: true, maxStack: 20, price: 50, iconID: 400, scriptIconId: 2105 },
    "336": { name: "魔紋縫線 LV6", description: "6級線材。繡有魔紋的縫紉線，韌性極高，是進階布甲的核心素材。", type: "material", subType: "thread", materialTier: 6, stackable: true, maxStack: 20, price: 60, iconID: 250, scriptIconId: 2106 },
    "337": { name: "龍筋紡絲 LV7", description: "7級線材。以龍筋萃取的紡絲，強韌難斷，可縫製高階布製防具。", type: "material", subType: "thread", materialTier: 7, stackable: true, maxStack: 20, price: 70, iconID: 400, scriptIconId: 2107 },
    "338": { name: "靈紋織線 LV8", description: "8級線材。帶天然靈紋的織線，蘊含微弱魔力，是頂級布甲素材。", type: "material", subType: "thread", materialTier: 8, stackable: true, maxStack: 20, price: 80, iconID: 250, scriptIconId: 2108 },
    "339": { name: "天際雲絲 LV9", description: "9級線材。天際流雲凝成的神絲，細若蛛網卻堅不可摧，僅供大師級工匠使用。", type: "material", subType: "thread", materialTier: 9, stackable: true, maxStack: 20, price: 90, iconID: 400, scriptIconId: 2109 },
    "340": { name: "混沌源絲 LV10", description: "10級線材。混沌能量凝結的究極絲線，僅能縫製最頂級布製防具。", type: "material", subType: "thread", materialTier: 10, stackable: true, maxStack: 20, price: 100, iconID: 250, scriptIconId: 2110 },

    // 摩拉商城專用 800–806
    "800": {
        name: "技能增加卷軸",
        description: "非常珍貴。使用後可以增加 1 個技能位。",
        type: "consumable",
        stackable: true,
        maxStack: 10,
        price: 5000,
        iconID: 265,
        scriptIconId: 2401,
        tradable: false,
        skillSlotBonus: 1
    },
    "801": {
        name: "純屬性改變劑(地)",
        description: "非常珍貴。使用後可以將自身元素屬性改變為地10。",
        type: "consumable",
        stackable: true,
        maxStack: 10,
        price: 3000,
        iconID: 0,
        scriptIconId: 2402,
        tradable: false,
        setElement: "earth"
    },
    "802": {
        name: "純屬性改變劑(水)",
        description: "非常珍貴。使用後可以將自身元素屬性改變為水10。",
        type: "consumable",
        stackable: true,
        maxStack: 10,
        price: 3000,
        iconID: 0,
        scriptIconId: 2403,
        tradable: false,
        setElement: "water"
    },
    "803": {
        name: "純屬性改變劑(火)",
        description: "非常珍貴。使用後可以將自身元素屬性改變為火10。",
        type: "consumable",
        stackable: true,
        maxStack: 10,
        price: 3000,
        iconID: 0,
        scriptIconId: 2404,
        tradable: false,
        setElement: "fire"
    },
    "804": {
        name: "純屬性改變劑(風)",
        description: "非常珍貴。使用後可以將自身元素屬性改變為風10。",
        type: "consumable",
        stackable: true,
        maxStack: 10,
        price: 3000,
        iconID: 0,
        scriptIconId: 2405,
        tradable: false,
        setElement: "wind"
    },
    "805": {
        name: "寵物增大劑",
        description: "使用後選擇一隻寵物，體型倍率 +0.1（最高 2.50）。大隻寵攻血更強。體型範圍 0.30–2.50。",
        type: "consumable",
        stackable: true,
        maxStack: 20,
        price: 10000,
        iconID: 0,
        scriptIconId: 2406,
        tradable: false,
        petScaleDelta: 0.1
    },
    "806": {
        name: "寵物縮細劑",
        description: "使用後選擇一隻寵物，體型倍率 -0.5（最低 0.30）。細隻寵敏捷更高。體型範圍 0.30–2.50。",
        type: "consumable",
        stackable: true,
        maxStack: 20,
        price: 10000,
        iconID: 0,
        scriptIconId: 2407,
        tradable: false,
        petScaleDelta: -0.5
    },
    // 女巫通行証（一次性道具；用 item 11 20層通行証換取）
    "807": {
        name: "神秘的女巫任務通行証",
        description: "神秘的女巫給予的通行証。使用後進入五層迷宮，挑戰神秘的女巫。一次性，不可交易。",
        type: "token",
        stackable: false,
        maxStack: 1,
        iconID: 0,
        scriptIconId: 2320,
        tradable: false,
        price: 0,
        consumeOnUse: true,
        jumpTo: { mapId: 'map011', floor: 1, x: 5, y: 5 },
    },
};

// 飾物打寶 901–930（6種×5品質；LV 寫在實例 acc_level）
(function registerLootAccessories() {
    function buildDefs() {
        if (typeof window !== 'undefined' && window.AccessoryStats && window.AccessoryStats.buildAccessoryItemDefs) {
            return window.AccessoryStats.buildAccessoryItemDefs();
        }
        // Fallback if accessory_stats.js not loaded yet (server vm loads this file alone)
        var QUALITY_NAMES = ['普通', '優秀', '精良', '史詩', '傳說'];
        var QUALITY_KEYS = ['common', 'rare', 'fine', 'epic', 'legendary'];
        var TYPES = [
            { key: 'necklace', name: '項鏈', primary: 'mag', secondary: 'critDmg', basePrice: 50, idStart: 901 },
            { key: 'pendant', name: '吊墜', primary: 'str', secondary: 'hit', basePrice: 50, idStart: 906 },
            { key: 'anklet', name: '腳鏈', primary: 'agi', secondary: 'evade', basePrice: 45, idStart: 911 },
            { key: 'ring', name: '戒指', primary: 'agi', secondary: 'crit', basePrice: 40, idStart: 916 },
            { key: 'bracelet', name: '手鏈', primary: 'vit', secondary: 'hpRegen', basePrice: 40, idStart: 921 },
            { key: 'bangle', name: '手鐲', primary: 'tgh', secondary: 'ctr', basePrice: 40, idStart: 926 },
        ];
        var defs = {};
        for (var ti = 0; ti < TYPES.length; ti++) {
            var type = TYPES[ti];
            for (var q = 0; q < 5; q++) {
                var id = type.idStart + q;
                defs[String(id)] = {
                    name: QUALITY_NAMES[q] + type.name,
                    description: QUALITY_NAMES[q] + type.name + '。主屬 ' + type.primary + '、副屬 ' + type.secondary + '；實際數值依掉落 LV 決定。',
                    type: 'acc',
                    subType: type.key,
                    accType: type.key,
                    quality: q,
                    qualityKey: QUALITY_KEYS[q],
                    stackable: false,
                    maxStack: 1,
                    durability: 80,
                    tradable: true,
                    buyable: false,
                    price: type.basePrice,
                    iconID: 74,
                    iconPath: 'item/webp/accessory/' + type.key + '_' + QUALITY_KEYS[q] + '.webp',
                    primaryStat: type.primary,
                    secondaryStat: type.secondary,
                };
            }
        }
        return defs;
    }
    var accDefs = buildDefs();
    Object.keys(accDefs).forEach(function (k) {
        window.ITEM_DATABASE[k] = accDefs[k];
    });
})();

// 🌸 確保名稱雙重掛載
var ITEM_DATABASE = window.ITEM_DATABASE;

// 地下城通行証 itemId 對照（公式：itemId = 7 + 通關層/5）
// 8→5F  9→10F  10→15F  11→20F  12→25F  13→30F  14→35F  15→40F
// 16→45F  17→50F  18→55F  19→60F  20→65F  21→70F  22→75F  23→80F
// 24→85F  25→90F  26→95F
(function registerDungeonPasses() {
    function makeDungeonPassDef(clearedFloor) {
        return {
            name: '地下城' + clearedFloor + '層通行証',
            description: '通關地下城第' + clearedFloor + '層的証明。使用後可傳送至隱藏迷宮第' + (clearedFloor + 1) + '層。可賣出，收購價 100G。不可與其他玩家交易。',
            type: 'token',
            stackable: false,
            maxStack: 1,
            iconID: 430,
            // scriptIconId 2301–2319（5F–95F，每 5 層）
            scriptIconId: 2300 + (clearedFloor / 5),
            dungeonPassFloor: clearedFloor,
            price: 100,
            tradable: false,
            consumeOnUse: false,
            jumpTo: { mapId: 'map004', floor: clearedFloor + 1, x: 5, y: 5 },
        };
    }
    for (let floor = 5; floor <= 95; floor += 5) {
        window.ITEM_DATABASE[String(7 + floor / 5)] = makeDungeonPassDef(floor);
    }
})();

// 寵物球 701–756（公式：itemId = 700 + monsterNumber；700 留空）
(function registerPetBalls() {
    var PET_BALL_NAMES = [
        '國度哥布林', '妖嬈曼陀羅', '紅帽哥布林', '失落士兵', '荒野盜賊',
        '守護騎士', '影子武士', '異教徒', '蠻族鬥士', '吟遊詩人',
        '神官護衛', '枯木衛兵', '烈焰食人花', '劇毒磨菇', '翠綠豌豆 shooter',
        '寒冰苔蘚', '陽光向日葵', '迷幻大王花', '荊棘藤蔓', '浮空蒲公英',
        '虎紋大黃蜂', '鎧甲獨角仙', '鐮刀螳螂', '冰晶蟬', '噴火蟻',
        '幻紫蝴蝶', '劇毒蠍子', '跳躍蝗蟲', '潛水龍蝨', '金屬甲蟲',
        '狂暴灰熊', '疾風之狼', '雪地白狐', '劍齒虎', '鋼鐵野豬',
        '幻影豹', '熔岩犬', '潮汐海豹', '雷鳴金剛', '智慧之猿',
        '地穴幼龍', '噴火飛龍', '深海巨龍', '雲端神龍', '鋼鐵機械龍',
        '翡翠幼龍', '烈陽龍', '冰霜之翼', '暴風龍', '混沌龍',
        '妖草曼陀羅', '幻影狼', '潮汐浪狗', '黃金飛龍', '機械飛龍',
        '新手妖草'
    ];
    for (var n = 1; n <= 56; n++) {
        var key = 'monster_' + String(n).padStart(3, '0');
        var monName = PET_BALL_NAMES[n - 1] || key;
        var itemId = 700 + n;
        window.ITEM_DATABASE[String(itemId)] = {
            name: monName + '寵物球',
            description: '非常珍貴。使用後可以獲得 1 隻' + monName + '（隨機異色）。',
            type: 'consumable',
            stackable: true,
            maxStack: 10,
            price: 10000,
            iconID: 327,
            scriptIconId: 2500 + n,
            tradable: false,
            grantMonsterKey: key
        };
    }
})();

window.WEAPON_CLASS_META = {
    sword: { masteryKey: 'life_sword_mastery', masteryName: '劍術精通', attackFx: 'sword' },
    axe:   { masteryKey: 'life_axe_mastery',   masteryName: '斧術精通', attackFx: 'axe' },
    spear: { masteryKey: 'life_spear_mastery', masteryName: '槍術精通', attackFx: 'spear' },
    bow:   { masteryKey: 'life_bow_mastery',   masteryName: '弓術精通', attackFx: 'bow' },
};

window.getItemInfo = function(dbID) {
    var item = window.ITEM_DATABASE[dbID];
    if (!item) return null;
    return Object.assign({}, item, {
        iconID: (item.iconID !== undefined) ? item.iconID : 420
    });
};