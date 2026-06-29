/** 技能主資料（Node CommonJS；browser 用 skill_database.js） */

const LEARN_PRICE = 200;
const SKILL_EXP_PER_USE = 10;
const MASTERY_BATTLE_EXP = 10;
const MASTERY_ATK_PER_LEVEL = 20;
const MAGIC_MASTERY_MP_PER_LEVEL = 150;
const STAMINA_MASTERY_HP_PER_LEVEL = 70;
const MP_RECOVERY_BASE_PCT = 10;
const MP_RECOVERY_PCT_PER_LEVEL = 4;
const MP_RECOVERY_COOLDOWN_MS = 10 * 60 * 1000;
const SKILL_MAX_LEVEL = 10;

const SKILL_CATALOG = {
    ml_combo: {
        skillKey: 'ml_combo', name: '連擊', category: 'battle', subCategory: 'physical',
        baseMp: 5, powerMult: 0.85, isMagic: false, isHeal: false, effectId: 'ml_combo',
    },
    ml_power_slash: {
        skillKey: 'ml_power_slash', name: '強力斬', category: 'battle', subCategory: 'physical',
        baseMp: 10, powerMult: 1.25, isMagic: false, isHeal: false, effectId: 'ml_power_slash',
    },
    ml_arrow_volley: {
        skillKey: 'ml_arrow_volley', name: '亂射', category: 'battle', subCategory: 'physical',
        baseMp: 15, powerMult: 1.10, isMagic: false, isHeal: false, effectId: 'ml_arrow_volley',
    },
    ml_qi_bullet: {
        skillKey: 'ml_qi_bullet', name: '氣功彈', category: 'battle', subCategory: 'magic',
        baseMp: 12, powerMult: 1.00, isMagic: true, isHeal: false, effectId: 'ml_qi_bullet',
    },
    ml_fire_bolt: {
        skillKey: 'ml_fire_bolt', name: '火焰箭', category: 'battle', subCategory: 'magic',
        baseMp: 18, powerMult: 1.15, isMagic: true, isHeal: false, effectId: 'ml_fire_bolt',
    },
    ml_ice_bolt: {
        skillKey: 'ml_ice_bolt', name: '冰凍箭', category: 'battle', subCategory: 'magic',
        baseMp: 18, powerMult: 1.15, isMagic: true, isHeal: false, effectId: 'ml_ice_bolt',
    },
    ml_thunder_bolt: {
        skillKey: 'ml_thunder_bolt', name: '雷電', category: 'battle', subCategory: 'magic',
        baseMp: 20, powerMult: 1.20, isMagic: true, isHeal: false, effectId: 'ml_thunder_bolt',
    },
    ml_recover: {
        skillKey: 'ml_recover', name: '單體治療', category: 'battle', subCategory: 'magic',
        baseMp: 15, mpPerLevel: 15, powerMult: 0, isMagic: true, isHeal: true,
        effectId: 'ml_heal_all', skillKind: 'v2_heal', healAnyTarget: true,
    },
    life_appraise: {
        skillKey: 'life_appraise', name: '鑑定', category: 'life', subCategory: 'craft',
        baseMp: 5, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
    },
    life_meditate: {
        skillKey: 'life_meditate', name: '冥想', category: 'life', subCategory: 'support',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
    },
    life_dark_ritual: {
        skillKey: 'life_dark_ritual', name: '黑暗儀式', category: 'life', subCategory: 'support',
        baseMp: 10, learnPrice: 500, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'dark_ritual',
    },
    life_logging: {
        skillKey: 'life_logging', name: '伐木', category: 'life', subCategory: 'gather',
        baseMp: 5, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'gather_wood',
    },
    life_mining: {
        skillKey: 'life_mining', name: '挖礦', category: 'life', subCategory: 'mining',
        baseMp: 5, learnPrice: 200, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'gather_ore',
    },
    ml_v2_combo: {
        skillKey: 'ml_v2_combo', name: '連擊', category: 'battle', subCategory: 'physical',
        baseMp: 10, mpPerLevel: 5, powerMult: 0.7, isMagic: false, isHeal: false, effectId: 'ml_v2_combo',
        skillKind: 'v2_combo',
    },
    ml_v2_power_slash: {
        skillKey: 'ml_v2_power_slash', name: '強力斬', category: 'battle', subCategory: 'physical',
        baseMp: 10, mpPerLevel: 5, powerMult: 1.4, isMagic: false, isHeal: false, effectId: 'ml_v2_power_slash',
        skillKind: 'v2_power_slash',
    },
    ml_v2_magic_earth: {
        skillKey: 'ml_v2_magic_earth', name: '落石魔法', category: 'battle', subCategory: 'magic',
        baseMp: 10, mpPerLevel: 10, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_earth',
        skillKind: 'v2_magic', element: 'earth',
    },
    ml_v2_magic_water: {
        skillKey: 'ml_v2_magic_water', name: '水螺旋魔法', category: 'battle', subCategory: 'magic',
        baseMp: 10, mpPerLevel: 10, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_water',
        skillKind: 'v2_magic', element: 'water',
    },
    ml_v2_magic_fire: {
        skillKey: 'ml_v2_magic_fire', name: '火焰魔法', category: 'battle', subCategory: 'magic',
        baseMp: 10, mpPerLevel: 10, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_fire',
        skillKind: 'v2_magic', element: 'fire',
    },
    ml_v2_magic_wind: {
        skillKey: 'ml_v2_magic_wind', name: '閃電魔法', category: 'battle', subCategory: 'magic',
        baseMp: 10, mpPerLevel: 10, powerMult: 0, isMagic: true, isHeal: false, effectId: 'ml_v2_magic_wind',
        skillKind: 'v2_magic', element: 'wind',
    },
    life_sword_mastery: {
        skillKey: 'life_sword_mastery', name: '劍術精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_mastery', weaponClass: 'sword',
    },
    life_axe_mastery: {
        skillKey: 'life_axe_mastery', name: '斧術精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_mastery', weaponClass: 'axe',
    },
    life_spear_mastery: {
        skillKey: 'life_spear_mastery', name: '槍術精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_mastery', weaponClass: 'spear',
    },
    life_bow_mastery: {
        skillKey: 'life_bow_mastery', name: '弓術精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'weapon_mastery', weaponClass: 'bow',
    },
    life_magic_mastery: {
        skillKey: 'life_magic_mastery', name: '魔力精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'mp_mastery', mpPerLevel: MAGIC_MASTERY_MP_PER_LEVEL,
    },
    life_mp_recovery: {
        skillKey: 'life_mp_recovery', name: '魔力恢復', category: 'life', subCategory: 'support',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'mp_recovery',
    },
    life_stamina_mastery: {
        skillKey: 'life_stamina_mastery', name: '體力精通', category: 'life', subCategory: 'mastery',
        baseMp: 0, powerMult: 0, isMagic: false, isHeal: false, effectId: null,
        skillKind: 'hp_mastery', hpPerLevel: STAMINA_MASTERY_HP_PER_LEVEL,
    },
};

const WEAPON_SHOP_SKILL_KEYS = [
    'ml_v2_combo',
    'ml_v2_power_slash',
    'life_logging',
    'life_mining',
];

const MAGIC_SHOP_SKILL_KEYS = [
    'ml_v2_magic_earth',
    'ml_v2_magic_water',
    'ml_v2_magic_fire',
    'ml_v2_magic_wind',
    'ml_recover',
    'life_meditate',
    'life_dark_ritual',
    'life_magic_mastery',
    'life_mp_recovery',
];

const ADVENTURE_SHOP_SKILL_KEYS = [
    'life_sword_mastery',
    'life_axe_mastery',
    'life_spear_mastery',
    'life_bow_mastery',
    'life_stamina_mastery',
    'life_dark_ritual',
];

const ITEM_SHOP_SKILL_KEYS = ['life_appraise'];
const PET_SHOP_SKILL_KEYS = ['ml_recover'];
const ARMOR_SHOP_SKILL_KEYS = ['life_stamina_mastery'];
const GROCERY_SHOP_SKILL_KEYS = ['life_meditate', 'life_logging', 'life_mining'];

const STAT_MASTERY_BATTLE_EXP_KEYS = [
    'life_magic_mastery',
    'life_stamina_mastery',
];

const SHOP_SKILL_KEYS = Object.keys(SKILL_CATALOG);

function getSkillMeta(skillKey) {
    return SKILL_CATALOG[skillKey] || null;
}

function getSkillLearnPrice(skillKey) {
    const meta = getSkillMeta(skillKey);
    return meta?.learnPrice ?? LEARN_PRICE;
}

function getMasteryKeyByWeaponClass(weaponClass) {
    const meta = Object.values(SKILL_CATALOG).find(
        (m) => m.skillKind === 'weapon_mastery' && m.weaponClass === weaponClass
    );
    return meta?.skillKey || null;
}

module.exports = {
    LEARN_PRICE,
    SKILL_EXP_PER_USE,
    MASTERY_BATTLE_EXP,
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
    STAT_MASTERY_BATTLE_EXP_KEYS,
    getSkillMeta,
    getSkillLearnPrice,
    getMasteryKeyByWeaponClass,
};
