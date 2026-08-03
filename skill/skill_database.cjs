/** 技能主資料（Node CommonJS；browser 用 skill_database.js） */

const LEARN_PRICE = 200;
const SKILL_EXP_PER_USE = 10;
const MASTERY_BATTLE_EXP = 10;
/** 馴獸師之王：有派寵物出戰且戰鬥勝利時 +EXP */
const BEAST_KING_BATTLE_EXP = 10;
const MASTERY_ATK_PER_LEVEL = 20;
const MAGIC_MASTERY_MP_PER_LEVEL = 150;
const STAMINA_MASTERY_HP_PER_LEVEL = 70;
const ARMOR_MASTERY_DEF_PER_LEVEL = 5;
const ARMOR_MASTERY_HP_PER_LEVEL = 30;
const REFINEMENT_BASE_PCT = 10;
const REFINEMENT_PCT_PER_LEVEL = 5;
const BP_REFINEMENT_PER_LEVEL = 5;
const MP_RECOVERY_BASE_PCT = 10;
const MP_RECOVERY_PCT_PER_LEVEL = 4;
const MP_RECOVERY_COOLDOWN_MS = 5 * 60 * 1000;
const SKILL_MAX_LEVEL = 10;

const SKILL_CATALOG = {
    ml_combo: {
        skillKey: 'ml_combo', name: '連擊', category: 'battle', subCategory: 'physical',
        baseMp: 5, powerMult: 0.85, isMagic: false, isHeal: false, effectId: 'ml_combo',
        description: '舊版物理連擊。對單體連續攻擊，每段約 85% 威力。',
    },
    ml_power_slash: {
        skillKey: 'ml_power_slash', name: '強力斬', category: 'battle', subCategory: 'physical',
        baseMp: 10, powerMult: 1.25, isMagic: false, isHeal: false, effectId: 'ml_power_slash',
        description: '舊版強力斬。單體高傷物理斬擊，約 125% 威力。',
    },
    ml_arrow_volley: {
        skillKey: 'ml_arrow_volley', name: '亂射', category: 'battle', subCategory: 'physical',
        baseMp: 15, powerMult: 1.10, isMagic: false, isHeal: false, effectId: 'ml_arrow_volley',
        description: '舊版亂射。多箭散射攻擊敵方。',
    },
    ml_qi_bullet: {
        skillKey: 'ml_qi_bullet', name: '氣功彈', category: 'battle', subCategory: 'magic',
        baseMp: 12, powerMult: 1.00, isMagic: true, isHeal: false, effectId: 'ml_qi_bullet',
        description: '舊版氣功彈。遠程魔法單體攻擊。',
    },
    ml_fire_bolt: {
        skillKey: 'ml_fire_bolt', name: '火焰箭', category: 'battle', subCategory: 'magic',
        baseMp: 18, powerMult: 1.15, isMagic: true, isHeal: false, effectId: 'ml_fire_bolt',
        description: '舊版火焰箭。火屬性魔法攻擊。',
    },
    ml_ice_bolt: {
        skillKey: 'ml_ice_bolt', name: '冰凍箭', category: 'battle', subCategory: 'magic',
        baseMp: 18, powerMult: 1.15, isMagic: true, isHeal: false, effectId: 'ml_ice_bolt',
        description: '舊版冰凍箭。水／冰屬性魔法攻擊。',
    },
    ml_thunder_bolt: {
        skillKey: 'ml_thunder_bolt', name: '雷電', category: 'battle', subCategory: 'magic',
        baseMp: 20, powerMult: 1.20, isMagic: true, isHeal: false, effectId: 'ml_thunder_bolt',
        description: '舊版雷電。風／雷屬性魔法攻擊。',
    },
    ml_recover: {
        skillKey: 'ml_recover', name: '單體治療', category: 'battle', subCategory: 'magic',
        baseMp: 15, mpPerLevel: 15, powerMult: 0, isMagic: true, isHeal: true,
        effectId: 'ml_heal_all', skillKind: 'v2_heal', healAnyTarget: true,
        description: '回復魔法。可對任意存活單位施放；回復量 = 150×技能Lv + 目標Lv×3。每次使用 +10 技能EXP、+施法者Lv×2 人物EXP。',
    },
    ml_v2_group_heal: {
        skillKey: 'ml_v2_group_heal', name: '三連治療', category: 'battle', subCategory: 'magic',
        baseMp: 20, mpPerLevel: 20, powerMult: 0, isMagic: true, isHeal: true,
        effectId: 'ml_heal_all', skillKind: 'v2_group_heal', learnPrice: 500,
        description: '群體回復魔法。點選我方位置，橫/直排最多 3 格；空位亦有特效，有友方才回血。回復 = 110×技能Lv + 目標Lv×3。MP 20 起，每升 Lv +20。每次 +10 技能EXP、+施法者Lv×2 人物EXP。',
    },
    life_appraise: {
        skillKey: 'life_appraise', name: '鑑定', category: 'life', subCategory: 'craft',
        baseMp: 5, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        description: '生活技能。鑑定未鑑定物品的等級與屬性（道具店學習）。',
    },
    life_craft_hp_potion: {
        skillKey: 'life_craft_hp_potion', name: '體力藥製造', category: 'life', subCategory: 'craft',
        baseMp: 0, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'potion_craft', craftClass: 'hp_potion',
        description: '道具店學習。消耗 MP 10 與印記／藥水材料，製作回復體力藥 Lv1–10（501–510）。同級 +10 EXP、低一級 +5、低兩級 +0。',
    },
    life_craft_mp_potion: {
        skillKey: 'life_craft_mp_potion', name: '魔力藥製造', category: 'life', subCategory: 'craft',
        baseMp: 0, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'potion_craft', craftClass: 'mp_potion',
        description: '道具店學習。消耗 MP 10 與印記／藥水材料，製作回復魔力藥 Lv1–10（511–520）。同級 +10 EXP、低一級 +5、低兩級 +0。',
    },
    life_meditate: {
        skillKey: 'life_meditate', name: '冥想', category: 'life', subCategory: 'support',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'meditate',
        description: '非戰鬥專用。原地冥想回復 MP，回復量隨技能等級提升；每 5 分鐘可用一次。',
    },
    life_dark_ritual: {
        skillKey: 'life_dark_ritual', name: '黑暗儀式', category: 'life', subCategory: 'support',
        baseMp: 10, learnPrice: 500, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'dark_ritual',
        description: '消耗 MP 10。於 map004 原地施展，立即觸發遇敵（黑暗儀式）。',
    },
    life_logging: {
        skillKey: 'life_logging', name: '伐木', category: 'life', subCategory: 'gather',
        baseMp: 5, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'gather_wood',
        description: 'map004 伐木採集。每次消耗 5 MP，成功採集木材並獲得 +5 技能EXP。',
    },
    life_mining: {
        skillKey: 'life_mining', name: '挖礦', category: 'life', subCategory: 'mining',
        baseMp: 5, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'gather_ore',
        description: 'map004 挖礦採集。每次消耗 5 MP，成功採集礦石並獲得 +5 技能EXP。',
    },
    life_threading: {
        skillKey: 'life_threading', name: '採線', category: 'life', subCategory: 'thread',
        baseMp: 5, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'gather_thread',
        description: 'map004 採線採集。每次消耗 5 MP，成功採集線材並獲得 +5 技能EXP。',
    },
    life_fur_hunting: {
        skillKey: 'life_fur_hunting', name: '獵皮', category: 'life', subCategory: 'fur',
        baseMp: 5, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'gather_fur',
        description: 'map004 獵皮採集。每次消耗 5 MP，成功採集毛皮並獲得 +5 技能EXP。',
    },
    life_pet_affinity: {
        skillKey: 'life_pet_affinity', name: '寵物親和', category: 'life', subCategory: 'pet',
        baseMp: 0, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'pet_affinity',
        description: '被動。出戰寵物獲得戰鬥EXP倍率提升：Lv1 為 1.5 倍，每升1Lv再 +20%。',
    },
    life_beast_king: {
        skillKey: 'life_beast_king', name: '馴獸師之王', category: 'life', subCategory: 'pet',
        baseMp: 0, learnPrice: 500, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'beast_king',
        description: '生活技能。可配置最多5隻寵物出戰位（中心3固定主寵；Lv1解鎖槽4=戰場7號，Lv2/3/4 依序解鎖 2/5/1）。組隊僅保留出戰主寵。每場有派寵物出戰且勝利時技能EXP+10。',
    },
    life_pet_summon: {
        skillKey: 'life_pet_summon', name: '寵物召喚', category: 'life', subCategory: 'pet',
        baseMp: 20, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'pet_summon',
        description: '生活技能。每次消耗20 MP與20個對應印記召喚寵物。召喚技能EXP基礎+20，每高1級差距-5，最低+5。',
    },
    life_craft_sword: {
        skillKey: 'life_craft_sword', name: '劍類生產', category: 'life', subCategory: 'craft',
        baseMp: 0, learnPrice: 300, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_craft', craftClass: 'sword',
        description: '武器店學習。拖入木／礦原料鍛造劍類武器（401–410）。LVn 需：5×n級木 + 5×n級礦 +（n≥2 時）2×(n-1)級木礦 + 20n MP。技能越高，鍛造下級武器越接近屬性上限。',
    },
    life_craft_axe: {
        skillKey: 'life_craft_axe', name: '斧類生產', category: 'life', subCategory: 'craft',
        baseMp: 0, learnPrice: 300, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_craft', craftClass: 'axe',
        description: '武器店學習。拖入木／礦原料鍛造斧類武器（411–420）。LVn 需：5×n級木 + 5×n級礦 +（n≥2 時）2×(n-1)級木礦 + 20n MP。技能越高，鍛造下級武器越接近屬性上限。',
    },
    life_craft_spear: {
        skillKey: 'life_craft_spear', name: '槍類生產', category: 'life', subCategory: 'craft',
        baseMp: 0, learnPrice: 300, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_craft', craftClass: 'spear',
        description: '武器店學習。拖入木／礦原料鍛造槍類武器（421–430）。LVn 需：5×n級木 + 5×n級礦 +（n≥2 時）2×(n-1)級木礦 + 20n MP。技能越高，鍛造下級武器越接近屬性上限。',
    },
    life_craft_bow: {
        skillKey: 'life_craft_bow', name: '弓類生產', category: 'life', subCategory: 'craft',
        baseMp: 0, learnPrice: 300, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_craft', craftClass: 'bow',
        description: '武器店學習。拖入木／礦原料鍛造弓類武器（431–440）。LVn 需：5×n級木 + 5×n級礦 +（n≥2 時）2×(n-1)級木礦 + 20n MP。技能越高，鍛造下級武器越接近屬性上限。',
    },
    life_craft_body: {
        skillKey: 'life_craft_body', name: '防具制作', category: 'life', subCategory: 'craft',
        baseMp: 0, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'armor_craft', craftClass: 'body',
        description: '防具店學習。拖入線／皮原料製作防具（451–460）。LV1：5×1級線 + 5×1級皮；LVn≥2：2×(n-1)級線皮 + 5×n級線 + 5×n級皮 + 20n MP。技能越高，製作下級防具越接近屬性上限。',
    },
    life_craft_feet: {
        skillKey: 'life_craft_feet', name: '鞋子制作', category: 'life', subCategory: 'craft',
        baseMp: 0, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'armor_craft', craftClass: 'feet',
        description: '防具店學習。拖入木／礦／線／皮原料製作鞋子（461–470）。LV1：5×1級線 + 5×1級皮；LVn≥2：2×(n-1)級木礦 + 5×n級線 + 5×n級皮 + 20n MP。技能越高，製作下級鞋子越接近屬性上限。',
    },
    life_craft_head: {
        skillKey: 'life_craft_head', name: '頭盔制作', category: 'life', subCategory: 'craft',
        baseMp: 0, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'armor_craft', craftClass: 'head',
        description: '防具店學習。拖入木／線／皮原料製作頭盔（471–480）。LV1：5×1級線 + 5×1級皮；LVn≥2：4×n級木 + 5×n級線 + 5×n級皮 + 20n MP。技能越高，製作下級頭盔越接近屬性上限。',
    },
    life_craft_mage_head: {
        skillKey: 'life_craft_mage_head', name: '法帽制作', category: 'life', subCategory: 'craft',
        baseMp: 0, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'armor_craft', craftClass: 'mage_head',
        description: '防具店學習。拖入礦／線／皮原料製作法帽（481–490）。LV1：5×1級線 + 5×1級皮；LVn≥2：4×n級礦 + 5×n級線 + 5×n級皮 + 20n MP。技能越高，製作下級法帽越接近屬性上限。',
    },
    ml_v2_combo: {
        skillKey: 'ml_v2_combo', name: '連擊', category: 'battle', subCategory: 'physical',
        baseMp: 5, mpPerLevel: 5, powerMult: 0.7, isMagic: false, isHeal: false, effectId: 'ml_v2_combo',
        skillKind: 'v2_combo',
        description: '鬥技。第 1 段打指定目標，之後每段隨機攻擊存活敵人；每段 70% 物理傷害，段數 = 技能Lv + 1。MP 5 起，每升 Lv +5。',
    },
    ml_v2_power_slash: {
        skillKey: 'ml_v2_power_slash', name: '強力斬', category: 'battle', subCategory: 'physical',
        baseMp: 5, mpPerLevel: 5, powerMult: 1.4, isMagic: false, isHeal: false, effectId: 'ml_v2_power_slash',
        skillKind: 'v2_power_slash',
        description: '鬥技。單體高威力斬擊（約 140% 起，隨 Lv 提升），但命中隨等級下降。MP 5 起，每升 Lv +5。',
    },
    ml_v2_armor_break: {
        skillKey: 'ml_v2_armor_break', name: '破防擊', category: 'battle', subCategory: 'physical',
        baseMp: 5, mpPerLevel: 5, powerMult: 1.4, isMagic: false, isHeal: false, effectId: 'ml_v2_armor_break',
        skillKind: 'v2_armor_break', learnPrice: 200,
        description: '鬥技。僅對本回合防禦中的敵人有效；非防禦則 MISS。命中時無視防禦減傷，威力 140% 起（每升 Lv +20%）。MP 5 起，每升 Lv +5。',
    },
    ml_v2_counter_stance: {
        skillKey: 'ml_v2_counter_stance', name: '反擊', category: 'battle', subCategory: 'physical',
        baseMp: 5, mpPerLevel: 5, powerMult: 0, isMagic: false, isHeal: false, effectId: 'ml_v2_counter_stance',
        skillKind: 'v2_counter_stance', targetsSelf: true,
        description: '鬥技。先制。原位儲氣，進入主動反擊姿態。反擊率 +40% 起（每升 Lv +5%），反擊威力 110% 起。持續回合 = 技能 Lv。MP 5 起，每升 Lv +5。每次使用 +10 技能 EXP。',
    },
    ml_v2_flash_strike: {
        skillKey: 'ml_v2_flash_strike', name: '閃擊', category: 'battle', subCategory: 'physical',
        baseMp: 5, mpPerLevel: 5, powerMult: 1, isMagic: false, isHeal: false, effectId: 'ml_v2_counter_stance',
        skillKind: 'v2_flash_strike', learnPrice: 200,
        description: '鬥技。先制紅儲氣進入閃避姿態（閃避 +40% 起，每升 Lv +5%，持續 = 技能 Lv），之後依敏捷對選定目標普通攻擊。MP 5 起，每升 Lv +5。每次使用 +10 技能 EXP。',
    },
    ml_v2_position_guard: {
        skillKey: 'ml_v2_position_guard', name: '位置保護', category: 'battle', subCategory: 'physical',
        baseMp: 5, mpPerLevel: 5, powerMult: 0, isMagic: false, isHeal: false, effectId: 'ml_v2_counter_stance',
        skillKind: 'v2_position_guard', targetsSelf: true, learnPrice: 200,
        description: '鬥技。先制。紅儲氣進入保護姿態，保護我方並自身主動承受傷害。起初可保護 2 次（每升 Lv +1 次）。多個保護時敏捷高者先擋（用盡後輪到下一隻）。每次姿態只換位一次，其餘次數只轉傷害。槍攻擊只保護該列前排；連擊攔截後續段鎖打保護者。自身受擊／閃避不觸發。每次成功保護 +人物 EXP（同回復）。MP 5 起，每升 Lv +5。每次施放 +10 技能 EXP。',
    },
    ml_v2_qi_bullet: {
        skillKey: 'ml_v2_qi_bullet', name: '氣功彈', category: 'battle', subCategory: 'physical',
        baseMp: 5, mpPerLevel: 5, powerMult: 1, isMagic: false, isHeal: false, effectId: 'ml_v2_qi_bullet',
        skillKind: 'v2_qi_bullet', requiresUnarmed: true, learnPrice: 200,
        description: '鬥技。僅空手。原位儲氣後射出大氣功彈（拋物線）；Lv N 最多命中 N 敵（首個指定，其餘主格附近）。每發 100% 物理傷害。MP 5 起，每升 Lv +5。',
    },
    ml_v2_magic_earth: {
        skillKey: 'ml_v2_magic_earth', name: '落石魔法', category: 'battle', subCategory: 'magic',
        baseMp: 10, mpPerLevel: 10, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_earth',
        skillKind: 'v2_magic', element: 'earth',
        description: '地屬性魔法。固定傷害隨技能 Lv 提升，受元素相剋影響。MP 10 起，每升 Lv +10。',
    },
    ml_v2_magic_water: {
        skillKey: 'ml_v2_magic_water', name: '水螺旋魔法', category: 'battle', subCategory: 'magic',
        baseMp: 10, mpPerLevel: 10, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_water',
        skillKind: 'v2_magic', element: 'water',
        description: '水屬性魔法。固定傷害隨技能 Lv 提升，受元素相剋影響。MP 10 起，每升 Lv +10。',
    },
    ml_v2_magic_fire: {
        skillKey: 'ml_v2_magic_fire', name: '火焰魔法', category: 'battle', subCategory: 'magic',
        baseMp: 10, mpPerLevel: 10, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_fire',
        skillKind: 'v2_magic', element: 'fire',
        description: '火屬性魔法。固定傷害隨技能 Lv 提升，受元素相剋影響。MP 10 起，每升 Lv +10。',
    },
    ml_v2_magic_wind: {
        skillKey: 'ml_v2_magic_wind', name: '閃電魔法', category: 'battle', subCategory: 'magic',
        baseMp: 10, mpPerLevel: 10, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_wind',
        skillKind: 'v2_magic', element: 'wind',
        description: '風／雷屬性魔法。固定傷害隨技能 Lv 提升，受元素相剋影響。MP 10 起，每升 Lv +10。',
    },
    ml_v2_group_magic_earth: {
        skillKey: 'ml_v2_group_magic_earth', name: '三連落石魔法', category: 'battle', subCategory: 'magic',
        baseMp: 15, mpPerLevel: 15, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_earth',
        skillKind: 'v2_group_magic', element: 'earth', learnPrice: 500,
        description: '地屬性群體魔法。點選敵方位置，依鏡頭角度打橫排或直排最多 3 格（角位 2 格）；空位亦有特效，有敵才傷害。固定傷害 Lv×80，受元素相剋影響。MP 15 起，每升 Lv +15。',
    },
    ml_v2_group_magic_water: {
        skillKey: 'ml_v2_group_magic_water', name: '三連水螺旋魔法', category: 'battle', subCategory: 'magic',
        baseMp: 15, mpPerLevel: 15, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_water',
        skillKind: 'v2_group_magic', element: 'water', learnPrice: 500,
        description: '水屬性群體魔法。點選敵方位置，依鏡頭角度打橫排或直排最多 3 格（角位 2 格）；空位亦有特效，有敵才傷害。固定傷害 Lv×80，受元素相剋影響。MP 15 起，每升 Lv +15。',
    },
    ml_v2_group_magic_fire: {
        skillKey: 'ml_v2_group_magic_fire', name: '三連火焰魔法', category: 'battle', subCategory: 'magic',
        baseMp: 15, mpPerLevel: 15, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_fire',
        skillKind: 'v2_group_magic', element: 'fire', learnPrice: 500,
        description: '火屬性群體魔法。點選敵方位置，依鏡頭角度打橫排或直排最多 3 格（角位 2 格）；空位亦有特效，有敵才傷害。固定傷害 Lv×80，受元素相剋影響。MP 15 起，每升 Lv +15。',
    },
    ml_v2_group_magic_wind: {
        skillKey: 'ml_v2_group_magic_wind', name: '三連閃電魔法', category: 'battle', subCategory: 'magic',
        baseMp: 15, mpPerLevel: 15, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_wind',
        skillKind: 'v2_group_magic', element: 'wind', learnPrice: 500,
        description: '風／雷屬性群體魔法。點選敵方位置，依鏡頭角度打橫排或直排最多 3 格（角位 2 格）；空位亦有特效，有敵才傷害。固定傷害 Lv×80，受元素相剋影響。MP 15 起，每升 Lv +15。',
    },
    life_sword_mastery: {
        skillKey: 'life_sword_mastery', name: '劍術精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_mastery', weaponClass: 'sword',
        description: '被動。攻擊 +20／Lv；裝備劍類武器並在戰鬥中使用可練功（每場 +10 EXP）。',
    },
    life_axe_mastery: {
        skillKey: 'life_axe_mastery', name: '斧術精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_mastery', weaponClass: 'axe',
        description: '被動。攻擊 +20／Lv；裝備斧類武器並在戰鬥中使用可練功（每場 +10 EXP）。',
    },
    life_spear_mastery: {
        skillKey: 'life_spear_mastery', name: '槍術精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_mastery', weaponClass: 'spear',
        description: '被動。攻擊 +20／Lv；裝備槍類武器並在戰鬥中使用可練功（每場 +10 EXP）。',
    },
    life_bow_mastery: {
        skillKey: 'life_bow_mastery', name: '弓術精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_mastery', weaponClass: 'bow',
        description: '被動。攻擊 +20／Lv；裝備弓類武器並在戰鬥中使用可練功（每場 +10 EXP）。',
    },
    life_magic_mastery: {
        skillKey: 'life_magic_mastery', name: '魔力精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'mp_mastery', mpPerLevel: MAGIC_MASTERY_MP_PER_LEVEL,
        description: '被動。MP 上限 +150／Lv；每場戰鬥結算 +10 技能 EXP。',
    },
    life_mp_recovery: {
        skillKey: 'life_mp_recovery', name: '魔力恢復', category: 'life', subCategory: 'support',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'mp_recovery',
        description: '被動。每 5 分鐘可回復自身 10% 上限 MP；每升 Lv 額外 +4% 回復比例。',
    },
    life_stamina_mastery: {
        skillKey: 'life_stamina_mastery', name: '體力精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'hp_mastery', hpPerLevel: STAMINA_MASTERY_HP_PER_LEVEL,
        description: '被動。HP 上限 +70／Lv；每場戰鬥結算 +10 技能 EXP。',
    },
    life_armor_mastery: {
        skillKey: 'life_armor_mastery', name: '防具精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'armor_mastery',
        defPerLevel: ARMOR_MASTERY_DEF_PER_LEVEL,
        hpPerLevel: ARMOR_MASTERY_HP_PER_LEVEL,
        description: '被動。DEF +5／Lv、HP上限 +30／Lv。需防具精通達 LVn 才可佩戴 LVn 防具（452–490，LV1 無要求）。戰鬥中穿戴任一件防具（身／鞋／頭）每場 +10 技能 EXP。',
    },
    life_hit_refinement: {
        skillKey: 'life_hit_refinement', name: '命中精修', category: 'life', subCategory: 'refinement',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'hit_refinement', basePct: REFINEMENT_BASE_PCT, pctPerLevel: REFINEMENT_PCT_PER_LEVEL,
        description: '被動。命中 +10% 起（每升 Lv +5%）；每場戰鬥結算 +10 技能 EXP。',
    },
    life_evade_refinement: {
        skillKey: 'life_evade_refinement', name: '閃避精修', category: 'life', subCategory: 'refinement',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'evade_refinement', basePct: REFINEMENT_BASE_PCT, pctPerLevel: REFINEMENT_PCT_PER_LEVEL,
        description: '被動。閃避 +10% 起（每升 Lv +5%）；每場戰鬥結算 +10 技能 EXP。',
    },
    life_crit_refinement: {
        skillKey: 'life_crit_refinement', name: '暴擊精修', category: 'life', subCategory: 'refinement',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'crit_refinement', basePct: REFINEMENT_BASE_PCT, pctPerLevel: REFINEMENT_PCT_PER_LEVEL,
        description: '被動。暴擊 +10% 起（每升 Lv +5%）；每場戰鬥結算 +10 技能 EXP。',
    },
    life_ctr_refinement: {
        skillKey: 'life_ctr_refinement', name: '反擊精修', category: 'life', subCategory: 'refinement',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'ctr_refinement', basePct: REFINEMENT_BASE_PCT, pctPerLevel: REFINEMENT_PCT_PER_LEVEL,
        description: '被動。反擊 +10% 起（每升 Lv +5%）；每場戰鬥結算 +10 技能 EXP。',
    },
    life_magic_refinement: {
        skillKey: 'life_magic_refinement', name: '魔法精修', category: 'life', subCategory: 'refinement',
        baseMp: 0, learnPrice: 1000, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'magic_refinement', flatBonusPerLevel: 100,
        description: '被動。所有傷害型魔法（含三連）每次結算傷害 +100（每升 Lv 再 +100）；治療不加。戰鬥結算 +10 技能 EXP。僅能於神秘的女巫處學習。',
    },
    ml_v2_mercy_strike: {
        skillKey: 'ml_v2_mercy_strike', name: '手下留情', category: 'battle', subCategory: 'physical',
        baseMp: 10, mpPerLevel: -1, powerMult: 1, isMagic: false, isHeal: false, effectId: 'ml_v2_counter_stance',
        skillKind: 'v2_mercy_strike', learnPrice: 1000,
        description: '鬥技。原位紅色儲氣後以普攻出手；若會造成致命一擊則令敵人剩 1 HP。MP 10 起，每升 Lv -1。每次使用 +10 技能 EXP。',
    },
    life_vit_refinement: {
        skillKey: 'life_vit_refinement', name: '體力精修', category: 'life', subCategory: 'refinement',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'bp_refinement', bpStat: 'vit', bpPerLevel: BP_REFINEMENT_PER_LEVEL,
        description: '被動。體力 +5／Lv；每場戰鬥結算 +10 技能 EXP。',
    },
    life_str_refinement: {
        skillKey: 'life_str_refinement', name: '力量精修', category: 'life', subCategory: 'refinement',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'bp_refinement', bpStat: 'str', bpPerLevel: BP_REFINEMENT_PER_LEVEL,
        description: '被動。力量 +5／Lv；每場戰鬥結算 +10 技能 EXP。',
    },
    life_tgh_refinement: {
        skillKey: 'life_tgh_refinement', name: '強度精修', category: 'life', subCategory: 'refinement',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'bp_refinement', bpStat: 'tgh', bpPerLevel: BP_REFINEMENT_PER_LEVEL,
        description: '被動。強度 +5／Lv；每場戰鬥結算 +10 技能 EXP。',
    },
    life_agi_refinement: {
        skillKey: 'life_agi_refinement', name: '速度精修', category: 'life', subCategory: 'refinement',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'bp_refinement', bpStat: 'agi', bpPerLevel: BP_REFINEMENT_PER_LEVEL,
        description: '被動。速度 +5／Lv；每場戰鬥結算 +10 技能 EXP。',
    },
    life_mag_refinement: {
        skillKey: 'life_mag_refinement', name: '魔法精修', category: 'life', subCategory: 'refinement',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'bp_refinement', bpStat: 'mag', bpPerLevel: BP_REFINEMENT_PER_LEVEL,
        description: '被動。魔法 +5／Lv；每場戰鬥結算 +10 技能 EXP。',
    },
    life_karate: {
        skillKey: 'life_karate', name: '空手道', category: 'life', subCategory: 'mastery',
        baseMp: 0, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'karate_mastery',
        description: '被動。不裝備武器時，所有傷害 +15% 起（每升 Lv +5%，含魔法）；空手戰鬥每場 +10 EXP。',
    },
};

/** 武器店：連擊、強力斬、反擊、閃擊 */
const WEAPON_SHOP_SKILL_KEYS = [
    'ml_v2_combo',
    'ml_v2_power_slash',
    'ml_v2_armor_break',
    'ml_v2_counter_stance',
    'ml_v2_flash_strike',
    'ml_v2_position_guard',
    'ml_v2_mercy_strike',
    'life_logging',
    'life_mining',
    'life_threading',
    'life_fur_hunting',
    'life_craft_sword',
    'life_craft_axe',
    'life_craft_spear',
    'life_craft_bow',
];

/** 魔術店：四系元素魔法、恢復魔法、冥想 */
const MAGIC_SHOP_SKILL_KEYS = [
    'ml_v2_magic_earth',
    'ml_v2_magic_water',
    'ml_v2_magic_fire',
    'ml_v2_magic_wind',
    'ml_v2_group_magic_earth',
    'ml_v2_group_magic_water',
    'ml_v2_group_magic_fire',
    'ml_v2_group_magic_wind',
    'ml_recover',
    'ml_v2_group_heal',
    'life_meditate',
    'life_dark_ritual',
    'life_magic_mastery',
    'life_mp_recovery',
];

/** 冒險者旅館：武器精通、命中/閃避/暴擊精修 */
const ADVENTURE_SHOP_SKILL_KEYS = [
    'life_karate',
    'ml_v2_qi_bullet',
    'ml_v2_armor_break',
    'life_hit_refinement',
    'life_evade_refinement',
    'life_crit_refinement',
    'life_ctr_refinement',
    'life_sword_mastery',
    'life_axe_mastery',
    'life_spear_mastery',
    'life_bow_mastery',
    'life_stamina_mastery',
    'life_dark_ritual',
];

/** 道具店：鑑定 */
const ITEM_SHOP_SKILL_KEYS = ['life_appraise', 'life_craft_hp_potion', 'life_craft_mp_potion'];

/** 寵物店：單體治療、寵物系生活技能 */
const PET_SHOP_SKILL_KEYS = ['ml_recover', 'life_pet_affinity', 'life_beast_king', 'life_pet_summon'];

/** 防具店：體力精通、防具精通、五維精修、製作 */
const ARMOR_SHOP_SKILL_KEYS = [
    'life_stamina_mastery',
    'life_armor_mastery',
    'life_vit_refinement',
    'life_str_refinement',
    'life_tgh_refinement',
    'life_agi_refinement',
    'life_mag_refinement',
    'life_craft_body',
    'life_craft_feet',
    'life_craft_head',
    'life_craft_mage_head',
];

/** 雜貨店：冥想 */
const GROCERY_SHOP_SKILL_KEYS = ['life_meditate', 'life_logging', 'life_mining', 'life_threading', 'life_fur_hunting'];

/** 神秘的女巫：魔法精修（傷害） */
const WITCH_SHOP_SKILL_KEYS = ['life_magic_refinement'];

/** 被動精通／精修：每場戰鬥結算 +10 EXP */
const STAT_MASTERY_BATTLE_EXP_KEYS = [
    'life_magic_mastery',
    'life_stamina_mastery',
    'life_hit_refinement',
    'life_evade_refinement',
    'life_crit_refinement',
    'life_ctr_refinement',
    'life_magic_refinement',
    'life_vit_refinement',
    'life_str_refinement',
    'life_tgh_refinement',
    'life_agi_refinement',
    'life_mag_refinement',
];

const SHOP_SKILL_KEYS = Object.keys(SKILL_CATALOG);

function getMasteryKeyByWeaponClass(weaponClass) {
    const meta = Object.values(SKILL_CATALOG).find(
        (m) => m.skillKind === 'weapon_mastery' && m.weaponClass === weaponClass
    );
    return meta?.skillKey || null;
}

function getSkillMeta(skillKey) {
    return SKILL_CATALOG[skillKey] || null;
}

function getSkillLearnPrice(skillKey) {
    const meta = getSkillMeta(skillKey);
    return meta?.learnPrice ?? LEARN_PRICE;
}

module.exports = {
    LEARN_PRICE,
    SKILL_EXP_PER_USE,
    MASTERY_BATTLE_EXP,
    BEAST_KING_BATTLE_EXP,
    MASTERY_ATK_PER_LEVEL,
    MAGIC_MASTERY_MP_PER_LEVEL,
    STAMINA_MASTERY_HP_PER_LEVEL,
    MP_RECOVERY_BASE_PCT,
    MP_RECOVERY_PCT_PER_LEVEL,
    MP_RECOVERY_COOLDOWN_MS,
    SKILL_MAX_LEVEL,
    SKILL_CATALOG,
    SHOP_SKILL_KEYS,
    WEAPON_SHOP_SKILL_KEYS,
    MAGIC_SHOP_SKILL_KEYS,
    ADVENTURE_SHOP_SKILL_KEYS,
    ITEM_SHOP_SKILL_KEYS,
    PET_SHOP_SKILL_KEYS,
    ARMOR_SHOP_SKILL_KEYS,
    GROCERY_SHOP_SKILL_KEYS,
    WITCH_SHOP_SKILL_KEYS,
    STAT_MASTERY_BATTLE_EXP_KEYS,
    getSkillMeta,
    getSkillLearnPrice,
    getMasteryKeyByWeaponClass,
};
