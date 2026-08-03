const SHOP_FILES = [
    'shop_bg.js', 'shop_qty.js', 'trade_shop_mutex.js',
    'shop_ui_shared.js', 'shop_detail_helpers.js', 'consign_shared.js', 'trade_shop_core.js',
    'hospital.js', 'weapon_shop.js', 'magic_shop.js', 'adventure_quest.js', 'mystery_quest.js', 'player_commission.js', 'adventure_shop.js',
    'witch_skill_shop.js',
    'well_shop.js', 'item_shop.js', 'pet_consign.js', 'pet_shop.js', 'armor_shop.js', 'grocery_shop.js', 'bank_shop.js',
    'windmill_shop.js',
];

function getAppBase() {
    if (window.__PIKA_APP_BASE__ != null) return window.__PIKA_APP_BASE__;
    const p = location.pathname || '';
    const i = p.indexOf('/game_play.html');
    if (i >= 0) return p.slice(0, i);
    const j = p.lastIndexOf('/');
    return j > 0 ? p.slice(0, j) : '';
}

function shopUrl(file, build, base, nonce) {
    const origin = location.origin;
    return `${origin}${base}/shop/${file}?v=${encodeURIComponent(build)}&_bn=${encodeURIComponent(nonce)}`;
}

function bustModuleCache(reason) {
    console.error('[Pika] ' + reason + ', busting module cache…');
    const bustUrl = new URL(window.location.href);
    bustUrl.searchParams.set('_t', String(Date.now()));
    bustUrl.searchParams.set('_bn', String(Date.now()));
    window.location.replace(bustUrl.toString());
}

function setStatusMessage(text) {
    const st = document.getElementById('st');
    if (st) st.textContent = text;
}

function validateShopRegistry(registry) {
    const uiShared = registry['shop_ui_shared.js'];
    const detailRev = uiShared && uiShared.SHOP_DETAIL_REVISION;
    if (detailRev !== 4) {
        console.error('[Pika] shop_ui_shared.js outdated (rev=' + detailRev + '). Re-upload shop/ folder.');
        setStatusMessage('商店模組版本過舊，請重新整理或聯絡管理員');
        return false;
    }
    const advShop = registry['adventure_shop.js'];
    const shopRev = advShop && advShop.ADVENTURE_SHOP_REVISION;
    if (shopRev !== 5) {
        bustModuleCache('adventure_shop.js outdated (rev=' + shopRev + ')');
        return false;
    }
    if (typeof advShop.drawAdventureQuestView !== 'function') {
        bustModuleCache('adventure_shop.js missing drawAdventureQuestView');
        return false;
    }
    const advQuest = registry['adventure_quest.js'];
    const questRev = advQuest && advQuest.ADVENTURE_QUEST_REVISION;
    if (questRev !== 4) {
        bustModuleCache('adventure_quest.js outdated (rev=' + questRev + ')');
        return false;
    }
    if (typeof advQuest.drawAdventureQuestView !== 'function') {
        bustModuleCache('adventure_quest.js missing drawAdventureQuestView');
        return false;
    }
    if (advQuest.ADVENTURE_QUEST_UI_ID !== 'two-row-v2') {
        bustModuleCache('adventure_quest.js UI mismatch (id=' + advQuest.ADVENTURE_QUEST_UI_ID + ')');
        return false;
    }
    return true;
}

let preloadPromise = null;

/**
 * 並行 preload 商店模組（由 game.js bootstrap 呼叫，唔阻塞 HTML boot）。
 * @returns {Promise<boolean>}
 */
export async function preloadShopModules() {
    if (window.__PIKA_SHOP_REGISTRY) return true;
    if (preloadPromise) return preloadPromise;

    preloadPromise = (async () => {
        const build = window.__PIKA_MODULE_CACHE_V__ || window.__PIKA_BUILD__;
        const nonce = window.__PIKA_BOOT_NONCE__ || String(Date.now());
        const base = getAppBase();
        if (!build) {
            console.error('[Pika] preloadShopModules: missing build');
            return false;
        }

        const entries = await Promise.all(
            SHOP_FILES.map(async (f) => [f, await import(shopUrl(f, build, base, nonce))]),
        );
        const registry = Object.fromEntries(entries);
        window.__PIKA_SHOP_REGISTRY = registry;

        if (!validateShopRegistry(registry)) return false;
        return true;
    })();

    try {
        return await preloadPromise;
    } catch (err) {
        console.error('[Pika] preloadShopModules failed', err);
        setStatusMessage('商店模組載入失敗，請重新整理');
        preloadPromise = null;
        return false;
    }
}
