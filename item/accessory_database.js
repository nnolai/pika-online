// accessory_database.js - 飾物數據定義
// 6種飾物 × 5種品質 × 10個LV = 300種組合

const ACCESSORY_TYPES = {
    necklace: { name: '項鏈', basePrice: 50, perLevelPrice: 20, primaryAttr: 'mag', secondaryAttr: 'critDmg', primaryBase: 2, secondaryBase: 2 },
    pendant: { name: '吊墜', basePrice: 50, perLevelPrice: 20, primaryAttr: 'str', secondaryAttr: 'hit', primaryBase: 2, secondaryBase: 2 },
    anklet: { name: '腳鏈', basePrice: 45, perLevelPrice: 18, primaryAttr: 'agi', secondaryAttr: 'evade', primaryBase: 1, secondaryBase: 1 },
    ring: { name: '戒指', basePrice: 40, perLevelPrice: 16, primaryAttr: 'agi', secondaryAttr: 'crit', primaryBase: 1, secondaryBase: 1 },
    bracelet: { name: '手鏈', basePrice: 40, perLevelPrice: 16, primaryAttr: 'vit', secondaryAttr: 'hpRegen', primaryBase: 2, secondaryBase: 10 },
    bangle: { name: '手鐲', basePrice: 40, perLevelPrice: 16, primaryAttr: 'tgh', secondaryAttr: 'ctr', primaryBase: 1, secondaryBase: 1 }
};

const QUALITY_NAMES = {
    0: { name: '普通', color: '#FFFFFF', multiplier: 1.0, qualityName: 'common' },
    1: { name: '優秀', color: '#00FF00', multiplier: 1.3, qualityName: 'rare' },
    2: { name: '精良', color: '#0088FF', multiplier: 1.7, qualityName: 'fine' },
    3: { name: '史詩', color: '#AA00FF', multiplier: 2.2, qualityName: 'epic' },
    4: { name: '傳說', color: '#FF8800', multiplier: 3.0, qualityName: 'legendary' }
};

// 等級屬性成長表 (LV1 ~ LV10)
const LEVEL_GROWTH = {
    primary: [1, 2, 3, 4.5, 6, 8, 10.5, 13.5, 17, 21],   // 主屬性倍數 (base × lvGrowth)
    secondary: [1, 2, 3, 4.5, 6, 8, 10.5, 13.5, 17, 21]  // 副屬性倍數
};

const LEVEL_PRICE_GROWTH = {
    necklace: [50, 70, 90, 110, 130, 150, 170, 190, 210, 230],
    pendant: [50, 70, 90, 110, 130, 150, 170, 190, 210, 230],
    anklet: [45, 63, 81, 99, 117, 135, 153, 171, 189, 207],
    ring: [40, 56, 72, 88, 104, 120, 136, 152, 168, 184],
    bracelet: [40, 56, 72, 88, 104, 120, 136, 152, 168, 184],
    bangle: [40, 56, 72, 88, 104, 120, 136, 152, 168, 184]
};

// 計算飾物實例屬性
function calcAccessoryStats(accessoryType, quality, level) {
    const typeData = ACCESSORY_TYPES[accessoryType];
    const qualityData = QUALITY_NAMES[quality];
    const lvIndex = Math.min(Math.max(level, 1), 10) - 1;
    
    const primaryValue = Math.floor(typeData.primaryBase * LEVEL_GROWTH.primary[lvIndex] * qualityData.multiplier);
    const secondaryValue = Math.floor(typeData.secondaryBase * LEVEL_GROWTH.secondary[lvIndex] * qualityData.multiplier);
    
    return {
        primaryAttr: typeData.primaryAttr,
        primaryValue: primaryValue,
        secondaryAttr: typeData.secondaryAttr,
        secondaryValue: secondaryValue
    };
}

// 計算飾物售價
function calcAccessoryPrice(accessoryType, quality, level) {
    const basePrice = LEVEL_PRICE_GROWTH[accessoryType][Math.min(level, 10) - 1];
    const qualityData = QUALITY_NAMES[quality];
    return Math.floor(basePrice * qualityData.multiplier);
}

// 生成飾物名稱
function getAccessoryName(accessoryType, quality, level) {
    const typeData = ACCESSORY_TYPES[accessoryType];
    const qualityData = QUALITY_NAMES[quality];
    return `${qualityData.name}${typeData.name} LV${level}`;
}

// 樓層掉落LV範圍
function getFloorDropLevelRange(floor) {
    if (floor <= 10) return { min: 1, max: 2 };
    if (floor <= 20) return { min: 1, max: 4 };
    if (floor <= 30) return { min: 2, max: 6 };
    if (floor <= 40) return { min: 3, max: 8 };
    return { min: 4, max: 10 };
}

// 樓層掉落品質範圍
function getFloorDropQualityRange(floor) {
    if (floor <= 10) return { min: 0, max: 1 };  // 普通~優秀
    if (floor <= 20) return { min: 0, max: 2 };  // 普通~精良
    if (floor <= 30) return { min: 1, max: 3 };  // 優秀~史詩
    if (floor <= 40) return { min: 2, max: 3 };  // 精良~史詩
    return { min: 2, max: 4 };  // 精良~傳說
}

// 導出到 window
window.ACCESSORY_TYPES = ACCESSORY_TYPES;
window.QUALITY_NAMES = QUALITY_NAMES;
window.LEVEL_GROWTH = LEVEL_GROWTH;
window.LEVEL_PRICE_GROWTH = LEVEL_PRICE_GROWTH;
window.calcAccessoryStats = calcAccessoryStats;
window.calcAccessoryPrice = calcAccessoryPrice;
window.getAccessoryName = getAccessoryName;
window.getFloorDropLevelRange = getFloorDropLevelRange;
window.getFloorDropQualityRange = getFloorDropQualityRange;
