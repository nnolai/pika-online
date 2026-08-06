function shopMod(file) {
    const mod = window.__PIKA_SHOP_REGISTRY?.[file];
    if (!mod) throw new Error(`[Pika] Shop module not preloaded: ${file}`);
    return mod;
}

export const initHospital = (...args) => shopMod('hospital.js').initHospital(...args);
export const startHospitalEntry = (...args) => shopMod('hospital.js').startHospitalEntry(...args);
export const exitHospital = (...args) => shopMod('hospital.js').exitHospital(...args);

export const initWeaponShop = (...args) => shopMod('weapon_shop.js').initWeaponShop(...args);
export const startWeaponShopEntry = (...args) => shopMod('weapon_shop.js').startWeaponShopEntry(...args);
export const exitWeaponShop = (...args) => shopMod('weapon_shop.js').exitWeaponShop(...args);

export const initMagicShop = (...args) => shopMod('magic_shop.js').initMagicShop(...args);
export const startMagicShopEntry = (...args) => shopMod('magic_shop.js').startMagicShopEntry(...args);
export const exitMagicShop = (...args) => shopMod('magic_shop.js').exitMagicShop(...args);

export const initAdventureShop = (...args) => shopMod('adventure_shop.js').initAdventureShop(...args);
export const startAdventureShopEntry = (...args) => shopMod('adventure_shop.js').startAdventureShopEntry(...args);
export const exitAdventureShop = (...args) => shopMod('adventure_shop.js').exitAdventureShop(...args);

export const initWellShop = (...args) => shopMod('well_shop.js').initWellShop(...args);
export const openWellShop = (...args) => shopMod('well_shop.js').openWellShop(...args);
export const exitWellShop = (...args) => shopMod('well_shop.js').exitWellShop(...args);

export const initItemShop = (...args) => shopMod('item_shop.js').initItemShop(...args);
export const startItemShopEntry = (...args) => shopMod('item_shop.js').startItemShopEntry(...args);
export const exitItemShop = (...args) => shopMod('item_shop.js').exitItemShop(...args);

export const initPetShop = (...args) => shopMod('pet_shop.js').initPetShop(...args);
export const startPetShopEntry = (...args) => shopMod('pet_shop.js').startPetShopEntry(...args);
export const exitPetShop = (...args) => shopMod('pet_shop.js').exitPetShop(...args);

export const initArmorShop = (...args) => shopMod('armor_shop.js').initArmorShop(...args);
export const startArmorShopEntry = (...args) => shopMod('armor_shop.js').startArmorShopEntry(...args);
export const exitArmorShop = (...args) => shopMod('armor_shop.js').exitArmorShop(...args);

export const initGroceryShop = (...args) => shopMod('grocery_shop.js').initGroceryShop(...args);
export const startGroceryShopEntry = (...args) => shopMod('grocery_shop.js').startGroceryShopEntry(...args);
export const exitGroceryShop = (...args) => shopMod('grocery_shop.js').exitGroceryShop(...args);

export const initBankShop = (...args) => shopMod('bank_shop.js').initBankShop(...args);
export const startBankShopEntry = (...args) => shopMod('bank_shop.js').startBankShopEntry(...args);
export const exitBankShop = (...args) => shopMod('bank_shop.js').exitBankShop(...args);

export const initWindmillShop = (...args) => shopMod('windmill_shop.js').initWindmillShop(...args);
export const startWindmillShopEntry = (...args) => shopMod('windmill_shop.js').startWindmillShopEntry(...args);
export const exitWindmillShop = (...args) => shopMod('windmill_shop.js').exitWindmillShop(...args);

export const initWitchShop = (...args) => shopMod('witch_skill_shop.js').initWitchShop(...args);
export const exitWitchShop = (...args) => shopMod('witch_skill_shop.js').closeWitchShopExport?.(...args);
