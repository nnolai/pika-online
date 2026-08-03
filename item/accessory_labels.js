// 飾物掉落提示相關翻譯
window.ACCESSORY_LABELS = {
    // 飾物類型
    necklace: '項鏈',
    pendant: '吊墜', 
    anklet: '腳鏈',
    ring: '戒指',
    bracelet: '手鏈',
    bangle: '手鐲',
    
    // 品質名稱
    '0': '普通',
    '1': '優秀',
    '2': '精良',
    '3': '史詩',
    '4': '傳說',
    
    // 屬性名稱
    vit: '體力',
    str: '力量',
    tgh: '強度',
    agi: '敏捷',
    mag: '智力',
    crit: '暴擊率',
    critDmg: '暴擊傷害',
    hit: '命中率',
    evade: '閃避率',
    ctr: '反擊率',
    hpRegen: 'HP回覆',
    
    // 提示訊息
    dropMessage: '飾物掉落！',
    accessoryDropped: '獲得飾物：',
    equip: '裝備',
    sell: '出售',
    stats: '屬性'
};

// 飾物圖示 SVG 獲取
window.getAccessorySvgUrl = function(type, quality, level) {
    const qualityNames = ['common', 'rare', 'fine', 'epic', 'legendary'];
    const qName = qualityNames[Math.min(quality, 4)] || 'common';
    return `item/svg/accessory/${type}_${qName}_lv${level}.svg`;
};

// 飾物圖示 SVG 內聯 HTML
window.getAccessorySvgHtml = function(type, quality, level, size = 48) {
    const qualityNames = ['common', 'rare', 'fine', 'epic', 'legendary'];
    const qualityColors = ['#888888', '#00FF00', '#0088FF', '#AA00FF', '#FF8800'];
    const qName = qualityNames[Math.min(quality, 4)] || 'common';
    const color = qualityColors[Math.min(quality, 4)] || '#888888';
    
    return `<img src="item/svg/accessory/${type}_${qName}_lv${level}.svg" width="${size}" height="${size}" style="image-rendering:pixelated">`;
};

// 飾物品質邊框顏色
window.getAccessoryQualityColor = function(quality) {
    const colors = ['#888888', '#00FF00', '#0088FF', '#AA00FF', '#FF8800'];
    return colors[Math.min(quality, 4)] || '#888888';
};

// 飾物稀有度名稱
window.getAccessoryQualityName = function(quality) {
    const names = ['普通', '優秀', '精良', '史詩', '傳說'];
    return names[Math.min(quality, 4)] || '普通';
};

// 飾物類型名稱
window.getAccessoryTypeName = function(type) {
    const names = {
        necklace: '項鏈',
        pendant: '吊墜',
        anklet: '腳鏈',
        ring: '戒指',
        bracelet: '手鏈',
        bangle: '手鐲'
    };
    return names[type] || '飾物';
};
