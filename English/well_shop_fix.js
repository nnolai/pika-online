// English/well_shop_fix.js — well-shop NPC: dialogue first, then open shop via registry
(function () {
    function txLine(line) {
        return typeof window.PIKA_translateLine === 'function'
            ? window.PIKA_translateLine(line)
            : (typeof window.tx === 'function' ? window.tx(line) : line);
    }

    function isWellShopReady() {
        return typeof window.openWellShop === 'function'
            && window.__PIKA_SHOP_REGISTRY
            && window.__PIKA_SHOP_REGISTRY['well_shop.js'];
    }

    function ensureWellShopInit() {
        var mod = window.__PIKA_SHOP_REGISTRY && window.__PIKA_SHOP_REGISTRY['well_shop.js'];
        if (mod && typeof mod.initWellShop === 'function') {
            mod.initWellShop();
        }
    }

    window.installWellShopFix = function installWellShopFix(appBase, build, nonce) {
        var canvas = document.getElementById('gCanvas');
        if (!canvas || canvas.dataset.pikaWellFix === '1') return;
        canvas.dataset.pikaWellFix = '1';

        var origin = location.origin;
        var renderingUrl = origin + appBase + '/modules/rendering.js?v='
            + encodeURIComponent(build) + '&_bn=' + encodeURIComponent(nonce);

        canvas.addEventListener('pointerup', function (e) {
            if (window.isBattling) return;
            (async function () {
                try {
                    var rend = await import(renderingUrl);
                    var npc = rend.pickNpcAtCanvas(e.clientX, e.clientY);
                    if (!npc || npc.action !== 'well_shop') return;
                    if (!isWellShopReady()) return;

                    e.stopImmediatePropagation();
                    if (!rend.beginNpcTalk(npc)) return;

                    var lines = (npc.lines || []).map(txLine).filter(Boolean);
                    ensureWellShopInit();

                    var openShop = async function () {
                        try {
                            await window.openWellShop();
                        } catch (err) {
                            console.error('[well_shop_fix] openWellShop failed', err);
                        } finally {
                            rend.endNpcTalk(npc);
                        }
                    };

                    if (lines.length) {
                        rend.playNpcLines(npc, lines, { onComplete: openShop });
                    } else {
                        await openShop();
                    }
                } catch (err) {
                    console.error('[well_shop_fix]', err);
                }
            })();
        }, true);

        console.log('[English] well shop NPC fix installed');
    };
})();
