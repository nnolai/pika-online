// English/item_info_bridge.js — overlay English names/descriptions in getItemInfo()
(function () {
    if (window.PIKA_LANG !== 'en') return;

    function translateItemFields(info, dbID) {
        if (!info) return info;
        const EN = window.PIKA_EN;
        if (!EN) return info;

        const id = String(dbID);
        const catalog = EN.items && EN.items[id];
        const byZh = EN.byZh || {};
        const tx = typeof window.tx === 'function' ? window.tx : function (t) { return t; };

        const descZh = info.description;
        const catalogDesc = catalog && catalog.description;
        const enDesc = (catalogDesc && !/[\u4e00-\u9fff]/.test(catalogDesc))
            ? catalogDesc
            : (descZh && byZh[descZh])
            || (catalogDesc && byZh[catalogDesc])
            || catalogDesc
            || tx(descZh);

        return Object.assign({}, info, {
            name: (catalog && catalog.name)
                || (info.name && byZh[info.name])
                || tx(info.name),
            description: enDesc,
        });
    }

    window.installItemInfoBridge = function installItemInfoBridge() {
        if (!window.getItemInfo || window.getItemInfo.__pikaEnBridge) return;
        const orig = window.getItemInfo;
        window.getItemInfo = function (dbID) {
            return translateItemFields(orig(dbID), dbID);
        };
        window.getItemInfo.__pikaEnBridge = true;
    };
})();
