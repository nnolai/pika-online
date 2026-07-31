// English/dom_i18n.js — translate DOM text nodes (battle buttons, book, etc.)
(function () {
    if (window.PIKA_LANG !== 'en') return;

    function translateLine(text) {
        if (!text || !/[\u4e00-\u9fff]/.test(text)) return text;
        if (typeof window.PIKA_translateLine === 'function') {
            return window.PIKA_translateLine(text);
        }
        if (typeof window.tx === 'function') {
            const t = window.tx(text);
            if (t !== text) return t;
        }
        const patterns = window.PIKA_EN && window.PIKA_EN.patterns;
        if (Array.isArray(patterns)) {
            for (let i = 0; i < patterns.length; i++) {
                const row = patterns[i];
                if (!row || row.length < 2) continue;
                const re = new RegExp(row[0]);
                if (re.test(text)) return text.replace(re, row[1]);
            }
        }
        return text;
    }

    function translateTextNode(node) {
        const raw = node.textContent;
        if (!raw || !/[\u4e00-\u9fff]/.test(raw)) return;
        const lines = raw.split('\n');
        let changed = false;
        const out = lines.map(function (line) {
            const t = translateLine(line);
            if (t !== line) changed = true;
            return t;
        });
        if (changed) node.textContent = out.join('\n');
    }

    function walkRoot(root) {
        if (!root) return;
        try {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
            let n;
            while ((n = walker.nextNode())) translateTextNode(n);
        } catch (_) { /* */ }
    }

    function scanDom() {
        walkRoot(document.getElementById('guardQuestConfirm'));
        walkRoot(document.getElementById('battle-overlay'));
        walkRoot(document.getElementById('battle-ui'));
        walkRoot(document.querySelector('.battle-command-grid'));
        walkRoot(document.getElementById('gameCanvas-container'));
        walkRoot(document.getElementById('book-overlay'));
        walkRoot(document.getElementById('parchment-menu'));
        walkRoot(document.getElementById('action-overlay'));
        walkRoot(document.getElementById('action-parchment-menu'));
        walkRoot(document.getElementById('trade-mode-hint'));
        walkRoot(document.getElementById('skill-detail-overlay'));
        walkRoot(document.getElementById('item-detail-panel'));
        walkRoot(document.getElementById('tutorial-overlay-root'));
        walkRoot(document.getElementById('tutorial-banner'));
        walkRoot(document.getElementById('tutorial-gesture-hint'));
        walkRoot(document.getElementById('tutorial-spotlight-root'));
        walkRoot(document.querySelector('.craft-panel'));
        walkRoot(document.getElementById('craft-overlay'));
        document.querySelectorAll(
            '.skill-card, .stat-section, .item-detail-name, .item-detail-desc, .item-detail-stats, .item-detail-btn, .skill-meta-line, .skill-name, .craft-panel, #tutorial-overlay-root, #tutorial-banner'
        ).forEach(function (el) {
            walkRoot(el);
        });
        document.querySelectorAll('.btn-text, #guardQuestYes, #guardQuestNo, #guardQuestConfirmText, #tutorial-btn-yes, #tutorial-btn-no, #tutorial-line-next, #tutorial-reward-ok').forEach(function (el) {
            if (el && el.childNodes.length === 1 && el.childNodes[0].nodeType === 3) {
                translateTextNode(el.childNodes[0]);
            } else if (el) {
                walkRoot(el);
            }
        });
    }

    const observer = new MutationObserver(function () {
        scanDom();
    });

    function start() {
        scanDom();
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
        setInterval(scanDom, 400);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
