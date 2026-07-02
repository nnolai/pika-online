// English/action_patch.js — translate ActionSystem menu, trade UI, item/pet details
(function () {
    if (window.PIKA_LANG !== 'en') return;

    function translateActionText(text) {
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

    function translateActionDom(root) {
        if (!root) return;
        try {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
            let node;
            while ((node = walker.nextNode())) {
                const raw = node.textContent;
                if (!raw || !/[\u4e00-\u9fff]/.test(raw)) continue;
                const translated = translateActionText(raw);
                if (translated !== raw) node.textContent = translated;
            }
            root.querySelectorAll('[title]').forEach(function (el) {
                const title = el.getAttribute('title');
                if (!title || !/[\u4e00-\u9fff]/.test(title)) return;
                const translated = translateActionText(title);
                if (translated !== title) el.setAttribute('title', translated);
            });
        } catch (_) { /* */ }
    }

    function refreshActionUi() {
        translateActionDom(document.getElementById('action-parchment-menu'));
        translateActionDom(document.getElementById('trade-mode-hint'));
    }

    function itemInfoFromBridge(itemId) {
        if (typeof window.getItemInfo === 'function') {
            return window.getItemInfo(itemId);
        }
        const db = window.ITEM_DATABASE && window.ITEM_DATABASE[String(itemId)];
        return db || null;
    }

    function wrapActionMethod(AS, name) {
        const orig = AS[name];
        if (typeof orig !== 'function' || orig.__pikaActionPatch) return;
        AS[name] = function () {
            const result = orig.apply(this, arguments);
            const done = function () { refreshActionUi(); };
            if (result && typeof result.then === 'function') {
                return result.then(function (r) {
                    done();
                    return r;
                });
            }
            done();
            return result;
        };
        AS[name].__pikaActionPatch = true;
    }

    window.installActionPatch = function installActionPatch() {
        const AS = window.ActionSystem;
        if (!AS || AS.__pikaActionUiPatch) return false;
        AS.__pikaActionUiPatch = true;

        const origDb = AS.getItemDbInfo;
        if (typeof origDb === 'function' && !origDb.__pikaActionPatch) {
            AS.getItemDbInfo = function (itemId) {
                const info = itemInfoFromBridge(itemId);
                if (info) return info;
                return origDb.call(this, itemId);
            };
            AS.getItemDbInfo.__pikaActionPatch = true;
        }

        const origFmt = AS.formatTradeItemDesc;
        if (typeof origFmt === 'function' && !origFmt.__pikaActionPatch) {
            AS.formatTradeItemDesc = function (item) {
                const out = origFmt.call(this, item);
                if (!out) return out;
                const info = itemInfoFromBridge(item.itemId || item.id);
                if (info) {
                    const qty = out.qty || item.quantity || item.count || 1;
                    out.name = qty > 1 ? info.name + ' ×' + qty : info.name;
                    out.description = info.description || out.description;
                }
                out.name = translateActionText(out.name);
                out.description = translateActionText(out.description);
                return out;
            };
            AS.formatTradeItemDesc.__pikaActionPatch = true;
        }

        const origName = AS.getItemDisplayName;
        if (typeof origName === 'function' && !origName.__pikaActionPatch) {
            AS.getItemDisplayName = function (itemId) {
                const info = itemInfoFromBridge(itemId);
                if (info && info.name) return info.name;
                return translateActionText(origName.call(this, itemId));
            };
            AS.getItemDisplayName.__pikaActionPatch = true;
        }

        ['renderMainMenu', 'renderTradePanel'].forEach(function (name) {
            wrapActionMethod(AS, name);
        });

        const origOpen = AS.open;
        if (typeof origOpen === 'function' && !origOpen.__pikaActionPatch) {
            AS.open = function () {
                const result = origOpen.apply(this, arguments);
                refreshActionUi();
                return result;
            };
            AS.open.__pikaActionPatch = true;
        }

        console.log('[English] action UI patch installed');
        return true;
    };

    function tryInstallActionPatch() {
        if (window.installActionPatch()) return;
        let tries = 0;
        const timer = setInterval(function () {
            tries++;
            if (window.installActionPatch() || tries > 40) clearInterval(timer);
        }, 100);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', tryInstallActionPatch);
    } else {
        tryInstallActionPatch();
    }
})();
