/** 所有商店互斥旗標（入場前檢查） */
export const SHOP_MUTEX_FLAGS = [
    ['isInHospital', 'hospitalEntryLock'],
    ['isInWeaponShop', 'weaponShopEntryLock'],
    ['isInMagicShop', 'magicShopEntryLock'],
    ['isInAdventureShop', 'adventureShopEntryLock'],
    ['isInWellShop', null],
    ['isInItemShop', 'itemShopEntryLock'],
    ['isInPetShop', 'petShopEntryLock'],
    ['isInArmorShop', 'armorShopEntryLock'],
    ['isInGroceryShop', 'groceryShopEntryLock'],
    ['isInBankShop', 'bankShopEntryLock'],
    ['isInWindmillShop', 'windmillShopEntryLock'],
];

export function isAnyShopBlocking(excludeKeys = []) {
    const skip = new Set(excludeKeys);
    for (const [isInKey, lockKey] of SHOP_MUTEX_FLAGS) {
        if (skip.has(isInKey)) continue;
        if (window[isInKey]) return true;
        if (lockKey && window[lockKey]) return true;
    }
    return false;
}
