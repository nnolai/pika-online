// English/canvas_i18n.js — translate canvas fillText/strokeText via PIKA_translateLine
(function () {
    if (window.PIKA_LANG !== 'en') return;

    function translateCanvasText(text) {
        if (text == null) return text;
        const raw = String(text);
        if (typeof window.PIKA_translateLine === 'function') {
            return window.PIKA_translateLine(raw);
        }
        return typeof window.tx === 'function' ? window.tx(raw) : raw;
    }

    function wrap(proto, method) {
        const orig = proto[method];
        if (!orig || orig.__pikaI18n) return;
        proto[method] = function (text, ...args) {
            return orig.call(this, translateCanvasText(text), ...args);
        };
        proto[method].__pikaI18n = true;
    }

    wrap(CanvasRenderingContext2D.prototype, 'fillText');
    wrap(CanvasRenderingContext2D.prototype, 'strokeText');
    wrap(CanvasRenderingContext2D.prototype, 'measureText');
})();
