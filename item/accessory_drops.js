// accessory_drops.js - 飾物掉落擲骰系統

// 普通怪物掉落率表
const NORMAL_DROP_RATES = {
    noDrop: 85,
    common: 10,
    rare: 4,
    fine: 1,
    epic: 0,
    legendary: 0
};

// Boss 掉落率表（每5層）
const BOSS_DROP_RATES = {
    noDrop: 50,
    common: 20,
    rare: 15,
    fine: 8,
    epic: 5,
    legendary: 2
};

// 擲骰決定是否掉落
function rollForDrop(isBoss) {
    const dropRates = isBoss ? BOSS_DROP_RATES : NORMAL_DROP_RATES;
    const roll = Math.random() * 100;
    
    let cumulative = 0;
    if (roll < (100 - dropRates.noDrop)) {
        // 有掉落，決定品質
        return rollForQuality(isBoss);
    }
    return null; // 無掉落
}

// 擲骰決定品質
function rollForQuality(isBoss) {
    const dropRates = isBoss ? BOSS_DROP_RATES : NORMAL_DROP_RATES;
    const roll = Math.random() * 100;
    
    let cumulative = 0;
    // 普通
    cumulative += dropRates.common;
    if (roll < cumulative) return 0; // 普通
    
    // 優秀
    cumulative += dropRates.rare;
    if (roll < cumulative) return 1; // 優秀
    
    // 精良
    cumulative += dropRates.fine;
    if (roll < cumulative) return 2; // 精良
    
    // 史詩
    cumulative += dropRates.epic;
    if (roll < cumulative) return 3; // 史詩
    
    // 傳說
    return 4; // 傳說
}

// 擲骰決定飾物類型
function rollForAccessoryType() {
    const types = ['necklace', 'pendant', 'anklet', 'ring', 'bracelet', 'bangle'];
    return types[Math.floor(Math.random() * types.length)];
}

// 擲骰決定 LV
function rollForLevel(floor) {
    const range = getFloorDropLevelRange(floor);
    return Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
}

// 擲骰決定最終品質（考慮樓層限制）
function rollForQualityWithFloor(floor, baseQuality) {
    const range = getFloorDropQualityRange(floor);
    // 基礎品質不能低於樓層下限
    if (baseQuality < range.min) return range.min;
    if (baseQuality > range.max) return range.max;
    return baseQuality;
}

// 生成完整掉落
function generateAccessoryDrop(floor, isBoss) {
    const baseQuality = rollForQuality(isBoss);
    const quality = rollForQualityWithFloor(floor, baseQuality);
    const accessoryType = rollForAccessoryType();
    const level = rollForLevel(floor);
    
    // 計算屬性
    const stats = calcAccessoryStats(accessoryType, quality, level);
    const price = calcAccessoryPrice(accessoryType, quality, level);
    const name = getAccessoryName(accessoryType, quality, level);
    
    return {
        accessoryType: accessoryType,
        quality: quality,
        level: level,
        primaryAttr: stats.primaryAttr,
        primaryValue: stats.primaryValue,
        secondaryAttr: stats.secondaryAttr,
        secondaryValue: stats.secondaryValue,
        price: price,
        name: name,
        isBoss: isBoss
    };
}

// 導出
window.rollForDrop = rollForDrop;
window.rollForQuality = rollForQuality;
window.rollForAccessoryType = rollForAccessoryType;
window.rollForLevel = rollForLevel;
window.generateAccessoryDrop = generateAccessoryDrop;
