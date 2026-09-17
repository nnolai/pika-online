// item/hd_item_icons.js — HD 圖片加載器（用於高清顯示特定物品）
// 這些是來自 Godot 項目的高清資源

const HD_ITEM_BASE_PATH = 'item/hd/';

// HD 物品映射表（itemId -> 圖片檔名，不含副檔名）
const HD_ITEM_MAP = {
    // 寵物指令書 101-122
    101: 'item_101_hd',
    102: 'item_102_hd',
    103: 'item_103_hd',
    104: 'item_104_hd',
    105: 'item_105_hd',
    106: 'item_106_hd',
    107: 'item_107_hd',
    108: 'item_108_hd',
    109: 'item_109_hd',
    110: 'item_110_hd',
    111: 'item_111_hd',
    112: 'item_112_hd',
    113: 'item_113_hd',
    114: 'item_114_hd',
    115: 'item_115_hd',
    116: 'item_116_hd',
    117: 'item_117_hd',
    118: 'item_118_hd',
    119: 'item_119_hd',
    120: 'item_120_hd',
    121: 'item_121_hd',
    122: 'item_122_hd',
    // 寵物指令書 123 (如果有)
    123: 'item_123_hd',
};

// HD 圖片緩存
const hdImageCache = new Map();
let hdImagesLoaded = false;
let hdLoadPromise = null;

/**
 * 檢查是否有 HD 圖片
 * @param {number} itemId - 物品 ID
 * @returns {boolean}
 */
export function hasHDImage(itemId) {
    return HD_ITEM_MAP.hasOwnProperty(itemId);
}

/**
 * 獲取 HD 圖片 URL
 * @param {number} itemId - 物品 ID
 * @returns {string|null}
 */
export function getHDImageUrl(itemId) {
    if (!hasHDImage(itemId)) return null;
    return HD_ITEM_BASE_PATH + HD_ITEM_MAP[itemId] + '.png';
}

/**
 * 預加載所有 HD 圖片
 * @returns {Promise<void>}
 */
export function preloadHDImages() {
    if (hdImagesLoaded) return Promise.resolve();
    if (hdLoadPromise) return hdLoadPromise;

    hdLoadPromise = new Promise((resolve) => {
        const loadPromises = [];
        const missingImages = [];

        for (const [itemId, filename] of Object.entries(HD_ITEM_MAP)) {
            const img = new Image();
            const url = HD_ITEM_BASE_PATH + filename + '.png';
            
            const loadPromise = new Promise((res) => {
                img.onload = () => {
                    hdImageCache.set(parseInt(itemId), img);
                    res();
                };
                img.onerror = () => {
                    missingImages.push(itemId);
                    res();
                };
            });
            
            loadPromises.push(loadPromise);
            img.src = url;
        }

        Promise.all(loadPromises).then(() => {
            hdImagesLoaded = true;
            if (missingImages.length > 0) {
                console.log(`[HD Icons] Missing images for items: ${missingImages.join(', ')}`);
            } else {
                console.log(`[HD Icons] All ${hdImageCache.size} HD images loaded successfully`);
            }
            resolve();
        });
    });

    return hdLoadPromise;
}

/**
 * 獲取 HD 圖片（同步，如果已加載）
 * @param {number} itemId - 物品 ID
 * @returns {HTMLImageElement|null}
 */
export function getHDImage(itemId) {
    return hdImageCache.get(itemId) || null;
}

/**
 * 在 Canvas 上繪製 HD 物品圖示
 * @param {CanvasRenderingContext2D} ctx - Canvas 上下文
 * @param {number} itemId - 物品 ID
 * @param {number} x - 目標 X 座標
 * @param {number} y - 目標 Y 座標
 * @param {number} w - 目標寬度
 * @param {number} h - 目標高度
 * @returns {boolean} 是否成功繪製
 */
export function drawHDItemIcon(ctx, itemId, x, y, w, h) {
    const img = getHDImage(itemId);
    if (!img) return false;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x, y, w, h);
    return true;
}

/**
 * 獲取 HD 圖片尺寸
 * @param {number} itemId - 物品 ID
 * @returns {{width: number, height: number}|null}
 */
export function getHDImageSize(itemId) {
    const img = getHDImage(itemId);
    if (!img) return null;
    return { width: img.naturalWidth, height: img.naturalHeight };
}

// 導出給 window 全域使用
if (typeof window !== 'undefined') {
    window.HDIconLoader = {
        hasHDImage,
        getHDImageUrl,
        preloadHDImages,
        getHDImage,
        drawHDItemIcon,
        getHDImageSize,
    };
}
