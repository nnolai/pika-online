// English/book_patch.js — translate BookSystem status, pets, inventory, item detail
(function () {
    if (window.PIKA_LANG !== 'en') return;

    function translateBookText(text) {
        if (typeof text !== 'string' || !text || !/[\u4e00-\u9fff]/.test(text)) return text;
        if (typeof window.PIKA_translateLine === 'function') {
            const out = window.PIKA_translateLine(text);
            if (out !== text) return out;
        }
        if (typeof window.tx === 'function') {
            const out = window.tx(text);
            if (out !== text) return out;
        }
        return text;
    }

    function translateBookDom(root) {
        if (!root) return;
        try {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
            let node;
            while ((node = walker.nextNode())) {
                const raw = node.textContent;
                if (!raw || !/[\u4e00-\u9fff]/.test(raw)) continue;
                const translated = translateBookText(raw);
                if (translated !== raw) node.textContent = translated;
            }
        } catch (_) { /* */ }
    }

    function refreshBookUi() {
        translateBookDom(document.getElementById('parchment-menu'));
        translateBookDom(document.getElementById('item-detail-panel'));
    }

    function patchItemDetailFromBridge() {
        const BS = window.BookSystem;
        const ctx = BS && BS.detailContext;
        if (!ctx || !ctx.item) return;
        const panel = document.getElementById('item-detail-panel');
        if (!panel) return;

        const info = typeof window.getItemInfo === 'function'
            ? window.getItemInfo(ctx.item.id)
            : null;
        const dbData = info || ctx.dbData;
        if (!dbData) return;

        const nameEl = panel.querySelector('.item-detail-name');
        const descEl = panel.querySelector('.item-detail-desc');
        const statsEl = panel.querySelector('.item-detail-stats');
        if (nameEl && dbData.name) nameEl.textContent = dbData.name;
        if (descEl && dbData.description) descEl.textContent = dbData.description;
        if (statsEl && statsEl.textContent) {
            statsEl.textContent = translateBookText(statsEl.textContent);
        }
    }

    function wrapBookMethod(BS, name) {
        const orig = BS[name];
        if (typeof orig !== 'function' || orig.__pikaBookPatch) return;
        BS[name] = function () {
            const result = orig.apply(this, arguments);
            const done = function () {
                if (name === 'showItemDetail') patchItemDetailFromBridge();
                refreshBookUi();
            };
            if (result && typeof result.then === 'function') {
                return result.then(function (r) {
                    done();
                    return r;
                });
            }
            done();
            return result;
        };
        BS[name].__pikaBookPatch = true;
    }

    window.installBookPatch = function installBookPatch() {
        const BS = window.BookSystem;
        if (!BS || BS.__pikaBookUiPatch) return false;
        BS.__pikaBookUiPatch = true;

        const origFmt = BS.formatItemStats;
        if (typeof origFmt === 'function' && !origFmt.__pikaBookPatch) {
            BS.formatItemStats = function (item, dbData) {
                return translateBookText(origFmt.call(this, item, dbData));
            };
            BS.formatItemStats.__pikaBookPatch = true;
        }

        [
            'renderMainMenu',
            'renderStatusPage',
            'renderCharacterDetailPage',
            'renderPetPage',
            'renderPetStatusPage',
            'renderPetDetailPage',
            'renderPetCommandPage',
            'renderInventoryPage',
            'renderPetCommandItemPickPet',
            'renderPetCommandItemPickSlot',
            'showItemDetail',
        ].forEach(function (name) {
            wrapBookMethod(BS, name);
        });

        console.log('[English] book UI patch installed');
        return true;
    };

    function tryInstallBookPatch() {
        if (window.installBookPatch()) return;
        let tries = 0;
        const timer = setInterval(function () {
            tries++;
            if (window.installBookPatch() || tries > 40) clearInterval(timer);
        }, 100);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', tryInstallBookPatch);
    } else {
        tryInstallBookPatch();
    }
})();
