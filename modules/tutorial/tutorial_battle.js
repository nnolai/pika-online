/** 教學戰鬥 tierInfo */

export function buildTutorialBattleTierInfo() {
    return {
        tutorialBattle: true,
        fleeOnly: false,
        monsters: ['monster_051'],
        quantity: 1,
        level: 1,
        enemies: [{ battleData: { monsterKey: 'monster_051' }, slotNumber: 36 }],
        tutorialAllies: [{
            id: 'tutorial-guide',
            name: '新手解說員',
            slotNumber: 3,
            skin_id: 5,
            level: 5,
            ai: 'group_heal_allies',
        }],
        minHeroExpGain: 5,
        disableFlee: true,
        allowedMenus: ['attack', 'item'],
        tutorialCaptureGuaranteed: true,
        tutorialEnemyMinHp: 1,
    };
}

export function injectTutorialAllies(controller) {
    const allies = controller.tierInfo?.tutorialAllies;
    if (!allies?.length) return;
    for (const ad of allies) {
        const slotNumber = ad.slotNumber || 3;
        const stats = controller.engine.calcStats({ vit: 20, str: 15, tgh: 15, agi: 15, mag: 25 });
        const unit = {
            id: ad.id || 'tutorial-guide',
            side: 'blue',
            isHero: true,
            skin: Number(ad.skin_id ?? ad.skin ?? 5),
            slotNumber,
            name: ad.name || '新手解說員',
            level: ad.level || 5,
            ...stats,
            curHp: stats.hp,
            maxHp: stats.hp,
            curMp: stats.mp * 2,
            maxMp: stats.mp * 2,
            alive: true,
            isDefending: false,
            isFleeing: false,
            tutorialAlly: true,
        };
        controller.initUnitPos3D(unit, true);
        controller.units.push(unit);
    }
}

export function pushTutorialGuideHealCommand(controller, unit, commandQueue) {
    if (unit.id !== 'tutorial-guide' || !unit.alive) return false;
    const playerUnit = controller.units.find(u => u.id === 'player-main' && u.alive);
    const petUnit = controller.units.find(u => u.id?.startsWith('player-pet') && u.alive);
    if (!playerUnit && !petUnit) {
        commandQueue.push({ attackerId: unit.id, type: 'defense' });
        return true;
    }
    const anchor = playerUnit || petUnit;
    commandQueue.push({
        attackerId: unit.id,
        type: 'skill',
        skillKey: 'ml_v2_group_heal',
        level: 3,
        targetSlot: anchor.slotNumber,
        splashAxis: 'column',
        targetId: anchor.id,
        mpCost: 0,
        mpPrepaid: true,
        effectId: 'ml_v2_group_heal',
    });
    return true;
}
