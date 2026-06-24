// 配置資訊
const SPRITE_CONFIG = {
    cols: 28,
    rows: 16,
    // --- 根據最新座標精確計算 ---
    itemWidth: 41,    // 根據 (46-5)
    itemHeight: 40,   // 根據 (42-2)
    startX: 5,        // ID 0 嘅左上角 X
    startY: 2,        // ID 0 嘅左上角 Y
    stepX: 50.27,     // 極精確步長：(1312 - 5) / 26
    stepY: 48         // 縱向維持約 48 (如有需要可再校正 ID 28)
};

// 載入 3 張大圖
const spriteSheets = [
    new Image(), new Image(), new Image()
];
spriteSheets[0].src = 'item/item_list01.webp';
spriteSheets[1].src = 'item/item_list02.webp';
spriteSheets[2].src = 'item/item_list03.webp';

/**
 * 獲取物品在圖集中的位置
 * @param {number} itemID - 物品的唯一 ID
 */
function getItemSpriteInfo(itemID) {
    const itemsPerSheet = SPRITE_CONFIG.cols * SPRITE_CONFIG.rows; // 448
    
    const sheetIndex = Math.floor(itemID / itemsPerSheet);
    const localIndex = itemID % itemsPerSheet;
    
    const row = Math.floor(localIndex / SPRITE_CONFIG.cols);
    const col = localIndex % SPRITE_CONFIG.cols;
    
    return {
        sheet: spriteSheets[sheetIndex],
        // 使用校正後的精確公式
        sx: SPRITE_CONFIG.startX + (col * SPRITE_CONFIG.stepX),
        sy: SPRITE_CONFIG.startY + (row * SPRITE_CONFIG.stepY),
        sw: SPRITE_CONFIG.itemWidth,
        sh: SPRITE_CONFIG.itemHeight
    };
}

/**
 * 繪製物品到 Canvas
 */
function drawItem(ctx, itemID, canvasX, canvasY) {
    const sprite = getItemSpriteInfo(itemID);
    
    if (sprite.sheet.complete) {
        ctx.drawImage(
            sprite.sheet,
            sprite.sx, sprite.sy, sprite.sw, sprite.sh,
            canvasX, canvasY, sprite.sw, sprite.sh
        );
    }
}

if (typeof window !== 'undefined') {
    window.getItemSpriteInfo = getItemSpriteInfo;
    window.drawItem = drawItem;
}