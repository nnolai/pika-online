const fs = require('fs');
const path = require('path');
const js = fs.readFileSync(path.join(__dirname, '../skill/skill_database.js'), 'utf8');
let cjs = js
    .replace(/^\/\*\*[\s\S]*?\*\/\s*/, '/** 技能主資料（Node CommonJS；browser 用 skill_database.js） */\n\n')
    .replace(/^export const /gm, 'const ')
    .replace(/^export function /gm, 'function ');
cjs += `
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
    STAT_MASTERY_BATTLE_EXP_KEYS,
    getSkillMeta,
    getSkillLearnPrice,
    getMasteryKeyByWeaponClass,
};
`;
fs.writeFileSync(path.join(__dirname, '../skill/skill_database.cjs'), cjs);
console.log('synced skill_database.cjs');
