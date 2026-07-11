/** 寵物指令格精修（Node — 委派 BattleEngine） */
module.exports = {
    async loadFromBattleEngine() {
        const { pathToFileURL } = require('url');
        const path = require('path');
        const bePath = pathToFileURL(path.join(__dirname, '..', 'battle', 'BattleEngine.js')).href;
        const be = await import(bePath);
        return {
            isPetRefinementSkillMeta: be.isPetRefinementSkillMeta,
            parsePetRefinementSkillsFromCommands: be.parsePetRefinementSkillsFromCommands,
            buildPetCombatFromPet: be.buildPetCombatFromPet,
            buildPetBattleUnitStats: be.buildPetBattleUnitStats,
            applyRefinementBonusesToUnit: be.applyRefinementBonusesToUnit,
        };
    },
};
