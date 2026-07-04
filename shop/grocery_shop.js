import { createTradeShop } from './trade_shop_core.js';

const shop = createTradeShop({
    canvasId: 'groceryShopCanvas',
    bgImage: 'shop/item_shop.webp',
    bgPreset: 'grocery',
    shopType: 'grocery',
    title: '雜貨店',
    titleIcon: '🏪',
    buyCatalogTitle: '📜 雜貨目錄',
    titleColor: '#f0f5e8',
    buyCatalog: [
        { itemId: 301, price: 20 },
        { itemId: 302, price: 40 },
        { itemId: 311, price: 20 },
        { itemId: 312, price: 40 },
        { itemId: 321, price: 20 },
        { itemId: 322, price: 40 },
        { itemId: 331, price: 20 },
        { itemId: 332, price: 40 },
    ],
    exitGridY: 33,
    particleStyle: 'leaf',
    forgeAmbient: false,
    isInKey: 'isInGroceryShop',
    lockKey: 'groceryShopEntryLock',
    logTag: 'grocery_shop',
});

export const initGroceryShop = shop.init;
export const startGroceryShopEntry = shop.startEntry;
export const exitGroceryShop = shop.exit;
