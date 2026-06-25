import { createTradeShop } from './trade_shop_core.js';

const shop = createTradeShop({
    canvasId: 'itemShopCanvas',
    bgImage: 'shop/item_shop.webp',
    bgPreset: 'item',
    shopType: 'item',
    title: '道具店',
    titleIcon: '🧪',
    buyCatalogTitle: '📜 道具目錄',
    titleColor: '#f8e8c8',
    buyCatalog: [],
    exitGridY: 18,
    particleStyle: 'sparkle',
    forgeAmbient: false,
    isInKey: 'isInItemShop',
    lockKey: 'itemShopEntryLock',
    logTag: 'item_shop',
});

export const initItemShop = shop.init;
export const startItemShopEntry = shop.startEntry;
export const exitItemShop = shop.exit;
