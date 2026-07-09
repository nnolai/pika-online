/** iOS / mobile visualViewport helpers for fixed overlays */

export const VIEWPORT_CHANGE_EVENT = 'pika-viewport-change';

const viewportCallbacks = new Set();
let viewportListenersBound = false;

export function getVisualViewportOffset() {
    const vv = window.visualViewport;
    if (!vv) return { x: 0, y: 0 };
    return { x: vv.offsetLeft || 0, y: vv.offsetTop || 0 };
}

export function adjustRectForViewport(rect) {
    if (!rect) return null;
    // Spotlight ring is mounted on documentElement; getBoundingClientRect coords
    // already account for body transform — no extra offset subtraction.
    return {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
    };
}

function notifyViewportChange() {
    window.dispatchEvent(new CustomEvent(VIEWPORT_CHANGE_EVENT));
    viewportCallbacks.forEach((cb) => {
        try { cb(); } catch { /* ignore */ }
    });
}

export function onViewportChange(cb) {
    viewportCallbacks.add(cb);
    ensureViewportListeners();
    return () => viewportCallbacks.delete(cb);
}

function ensureViewportListeners() {
    if (viewportListenersBound) return;
    viewportListenersBound = true;
    const vv = window.visualViewport;
    if (vv) {
        vv.addEventListener('resize', notifyViewportChange);
        vv.addEventListener('scroll', notifyViewportChange);
    }
    window.addEventListener('resize', notifyViewportChange);
    window.addEventListener(VIEWPORT_CHANGE_EVENT, () => {});
}

export function dispatchViewportChange() {
    notifyViewportChange();
}
