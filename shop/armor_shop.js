import { createTradeShop } from './trade_shop_core.js';

const shop = createTradeShop({
    canvasId: 'armorShopCanvas',
    bgImage: 'shop/pet_shop.webp',
    bgPreset: 'armor',
    shopType: 'armor',
    title: '防具店',
    titleIcon: '🛡️',
    buyCatalogTitle: '📜 防具目錄',
    titleColor: '#e0e8f0',
    buyCatalog: [],
    exitGridY: 19,
    particleStyle: 'forge',
    forgeAmbient: true,
    isInKey: 'isInArmorShop',
    lockKey: 'armorShopEntryLock',
    logTag: 'armor_shop',
});

export const initArmorShop = shop.init;
export const startArmorShopEntry = shop.startEntry;
export const exitArmorShop = shop.exit;
