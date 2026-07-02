// English/lang.js — locale helpers (loaded only by English edition)
window.PIKA_LANG = 'en';

function _getNested(obj, path) {
    if (!obj || !path) return undefined;
    const parts = String(path).split('.');
    let cur = obj;
    for (let i = 0; i < parts.length; i++) {
        if (cur == null) return undefined;
        cur = cur[parts[i]];
    }
    return cur;
}

/** Read structured key from PIKA_EN, e.g. L('battle.attack', 'Attack') */
window.L = function L(path, fallback) {
    if (window.PIKA_LANG !== 'en' || !window.PIKA_EN) return fallback;
    const v = _getNested(window.PIKA_EN, path);
    return v != null && v !== '' ? v : fallback;
};

/** Translate server / inline Chinese text */
window.LZH = function LZH(zhText) {
    if (window.PIKA_LANG !== 'en' || !zhText || !window.PIKA_EN) return zhText;
    const en = window.PIKA_EN;
    if (en.serverMessages && en.serverMessages[zhText]) return en.serverMessages[zhText];
    if (en.byZh && en.byZh[zhText]) return en.byZh[zhText];
    if (typeof window.PIKA_translateLine === 'function') {
        const line = window.PIKA_translateLine(zhText);
        if (line !== zhText) return line;
    }
    return zhText;
};

/** Shorthand for inline Chinese UI strings */
window.tx = function tx(zhText) {
    return window.LZH(zhText);
};

(function () {
    const _alert = window.alert.bind(window);
    window.alert = function (msg) {
        _alert(typeof msg === 'string' ? window.tx(msg) : msg);
    };
    const _confirm = window.confirm.bind(window);
    window.confirm = function (msg) {
        return _confirm(typeof msg === 'string' ? window.tx(msg) : msg);
    };
})();
