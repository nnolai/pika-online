import { createTradeShop } from './trade_shop_core.js';
import { PET_SHOP_EXCHANGE_RECIPES } from '../item/pet_shop_exchange.js';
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

const shop = createTradeShop({
    canvasId: 'petShopCanvas',
    bgImage: 'shop/pet_shop.webp',
    bgPreset: 'pet',
    shopType: 'pet',
    title: '寵物店',
    titleIcon: '🐾',
    buyCatalogTitle: '📜 寵物用品',
    titleColor: '#e8f8e0',
    mainOptions: [
        { icon: '🛒', label: '買', action: 'buy' },
        { icon: '💎', label: '精鍊石兌換', action: 'exchange', exchangeSection: 'imprint' },
        { icon: '📜', label: '兌換升級卷', action: 'exchange', exchangeSection: 'stone' },
        { icon: '🏪', label: '玩家自由買賣', action: 'petMarket' },
        { icon: '📦', label: '寄賣寵物管理', action: 'petConsign' },
        { icon: '📖', label: '學習技能', action: 'skill' },
    ],
    exchangeSectionTitles: {
        imprint: '📿 印記兌換精鍊石',
        stone: '📜 精鍊石兌換升級卷',
    },
    buyCatalog: [
        { itemId: 101, price: 100 },
        { itemId: 102, price: 100 },
        { itemId: 103, price: 100 },
        { itemId: 104, price: 100 },
        { itemId: 105, price: 100 },
        { itemId: 106, price: 100 },
        { itemId: 107, price: 100 },
        { itemId: 108, price: 100 },
        { itemId: 109, price: 100 },
        { itemId: 110, price: 100 },
        { itemId: 111, price: 100 },
        { itemId: 112, price: 100 },
        { itemId: 113, price: 100 },
        { itemId: 114, price: 100 },
        { itemId: 115, price: 100 },
        { itemId: 116, price: 100 },
        { itemId: 117, price: 100 },
        { itemId: 118, price: 100 },
        { itemId: 119, price: 100 },
        { itemId: 120, price: 100 },
        { itemId: 121, price: 100 },
        { itemId: 122, price: 100 },
        { itemId: 123, price: 100 },
    ],
    exchangeRecipes: PET_SHOP_EXCHANGE_RECIPES,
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
});

export const initPetShop = shop.init;
export const startPetShopEntry = shop.startEntry;
export const exitPetShop = shop.exit;
