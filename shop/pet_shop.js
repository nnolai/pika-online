// shop/pet_shop.js — 寵物店（含高清指令書圖示）
import { createTradeShop } from './trade_shop_core.js';
import { PET_SHOP_BUY_CATALOG, PET_SHOP_EXCHANGE_RECIPES_FULL, PET_SHOP_SKILLS } from './pet_shop_data.js';
import {
    tryOpenPetMarket,
    tryOpenPetConsignManage,
    drawPetConsignView,
    updatePetConsignHover,
    handlePetConsignPointerDown,
    petConsignWheel,
    petConsignPointerDownScroll,
    petConsignPointerMoveScroll,
    petConsignPointerUpScroll,
    resetPetConsignState,
    closePetConsignZoom,
    isPetConsignZoomOpen,
    isPetConsignOverlayOpen,
} from './pet_consign.js';

// HD 圖片加載
let hdPreloaded = false;
let hdPreloadPromise = null;

async function preloadHDImages() {
    if (hdPreloaded) return;
    if (hdPreloadPromise) {
        await hdPreloadPromise;
        return;
    }
    
    hdPreloadPromise = new Promise(async (resolve) => {
        try {
            const { preloadHDImages: preload } = await import('../item/hd_item_icons.js');
            await preload();
            hdPreloaded = true;
            console.log('[Pet Shop] HD images preloaded');
        } catch (err) {
            console.warn('[Pet Shop] HD image preload failed:', err);
        }
        resolve();
    });
    
    await hdPreloadPromise;
}

// 覆蓋繪製函數以支持 HD 圖示
const petConsignViewHandlers = {
    open: tryOpenPetMarket,
    draw: drawPetConsignView,
    updateHover: updatePetConsignHover,
    pointerDown: handlePetConsignPointerDown,
    wheel: petConsignWheel,
    pointerDownScroll: petConsignPointerDownScroll,
    pointerMoveScroll: petConsignPointerMoveScroll,
    pointerUpScroll: petConsignPointerUpScroll,
    reset: resetPetConsignState,
    closeZoom: closePetConsignZoom,
    isZoomOpen: isPetConsignZoomOpen,
    isOverlayOpen: isPetConsignOverlayOpen,
};

const petConsignManageHandlers = {
    ...petConsignViewHandlers,
    open: tryOpenPetConsignManage,
};

// 寵物店配置
const shop = createTradeShop({
    canvasId: 'petShopCanvas',
    bgImage: 'shop/pet_shop.webp',
    bgPreset: 'pet',
    shopType: 'pet',
    title: '寵物店',
    titleIcon: '🐾',
    buyCatalogTitle: '📜 寵物指令書（101-122）',
    titleColor: '#e8f8e0',
    mainOptions: [
        { icon: '🛒', label: '買指令書', action: 'buy' },
        { icon: '💎', label: '印記兌換', action: 'exchange', exchangeSection: 'imprint' },
        { icon: '📜', label: '精鍊石→升級卷', action: 'exchange', exchangeSection: 'stone' },
        { icon: '🏪', label: '玩家自由買賣', action: 'petMarket' },
        { icon: '📦', label: '寄賣寵物管理', action: 'petConsign' },
        { icon: '📖', label: '學習技能', action: 'skill' },
    ],
    exchangeSectionTitles: {
        imprint: '📿 印記 → 精鍊石',
        stone: '📜 精鍊石 → 升級卷軸',
    },
    // 使用高清指令書商品目錄
    buyCatalog: PET_SHOP_BUY_CATALOG,
    // 使用完整兌換配方
    exchangeRecipes: PET_SHOP_EXCHANGE_RECIPES_FULL,
    exitGridY: 13,
    particleStyle: 'bubble',
    forgeAmbient: false,
    isInKey: 'isInPetShop',
    lockKey: 'petShopEntryLock',
    logTag: 'pet_shop',
    customViews: {
        petMarket: petConsignViewHandlers,
        petConsign: petConsignManageHandlers,
    },
    // 技能目錄
    get skillCatalog() { return PET_SHOP_SKILLS; },
});

// 掛鉤進入/退出以預加載 HD 圖片
const originalInit = shop.init;
shop.init = async function(...args) {
    await preloadHDImages();
    return originalInit.apply(this, args);
};

export const initPetShop = shop.init;
export const startPetShopEntry = shop.startEntry;
export const exitPetShop = shop.exit;

// 導出 HD 圖片加載函數供外部調用
export { preloadHDImages };
