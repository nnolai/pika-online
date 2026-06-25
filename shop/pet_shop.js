import { createTradeShop } from './trade_shop_core.js';

const shop = createTradeShop({
    canvasId: 'petShopCanvas',
    bgImage: 'shop/pet_shop.webp',
    bgPreset: 'pet',
    shopType: 'pet',
    title: '寵物店',
    titleIcon: '🐾',
    buyCatalogTitle: '📜 寵物用品',
    titleColor: '#e8f8e0',
    buyCatalog: [],
    exitGridY: 13,
    particleStyle: 'bubble',
    forgeAmbient: false,
    isInKey: 'isInPetShop',
    lockKey: 'petShopEntryLock',
    logTag: 'pet_shop',
});

export const initPetShop = shop.init;
export const startPetShopEntry = shop.startEntry;
export const exitPetShop = shop.exit;
