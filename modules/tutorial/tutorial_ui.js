/** 教學 UI：彈窗、對白、banner、高亮 */

import { adjustRectForViewport, onViewportChange } from '../viewport.js';

let overlayEl = null;
let dialogEl = null;
let bannerEl = null;
let gestureHintEl = null;
let lineResolve = null;
let spotlightRaf = null;
let spotlightUpdateFn = null;
let spotlightRoot = null;
let viewportUnsub = null;

function ensureOverlay() {
    if (overlayEl) return;
    overlayEl = document.createElement('div');
    overlayEl.id = 'tutorial-overlay-root';
    overlayEl.style.cssText = 'position:fixed;inset:0;z-index:20000;pointer-events:none;';
    document.body.appendChild(overlayEl);

    bannerEl = document.createElement('div');
    bannerEl.id = 'tutorial-banner';
    bannerEl.style.cssText = 'display:none;position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:20003;max-width:92%;background:rgba(247,237,213,0.97);border:2px solid #8a6f48;border-radius:10px;padding:10px 16px;font:bold 14px "Microsoft JhengHei",sans-serif;color:#4a3b2c;text-align:center;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.25);';
    document.body.appendChild(bannerEl);
}

function ensurePulseStyle() {
    if (document.getElementById('tutorial-pulse-style')) return;
    const st = document.createElement('style');
    st.id = 'tutorial-pulse-style';
    st.textContent = '@keyframes tutorial-pulse{0%,100%{box-shadow:0 0 0 9999px rgba(0,0,0,0.45),0 0 0 0 rgba(255,152,0,0.8)}50%{box-shadow:0 0 0 9999px rgba(0,0,0,0.45),0 0 12px 4px rgba(255,152,0,0.9)}}';
    document.head.appendChild(st);
}

function ensureSpotlightRoot() {
    if (spotlightRoot) return spotlightRoot;
    spotlightRoot = document.createElement('div');
    spotlightRoot.id = 'tutorial-spotlight-root';
    spotlightRoot.style.cssText = 'position:fixed;inset:0;z-index:20001;pointer-events:none;overflow:hidden;';
    document.documentElement.appendChild(spotlightRoot);
    return spotlightRoot;
}

function stopSpotlightTracker() {
    if (spotlightRaf) {
        cancelAnimationFrame(spotlightRaf);
        spotlightRaf = null;
    }
    spotlightUpdateFn = null;
    if (viewportUnsub) {
        viewportUnsub();
        viewportUnsub = null;
    }
}

function placeRingAtRect(rect) {
    const adjusted = adjustRectForViewport(rect);
    if (!adjusted || adjusted.width <= 0 || adjusted.height <= 0) return;
    ensurePulseStyle();
    const root = ensureSpotlightRoot();
    let ring = root.querySelector('.tutorial-spotlight-ring');
    if (!ring) {
        ring = document.createElement('div');
        ring.className = 'tutorial-spotlight-ring';
        root.appendChild(ring);
    }
    ring.style.cssText = `position:absolute;left:${adjusted.left - 6}px;top:${adjusted.top - 6}px;width:${adjusted.width + 12}px;height:${adjusted.height + 12}px;border:3px solid #ff9800;border-radius:10px;box-shadow:0 0 0 9999px rgba(0,0,0,0.45);pointer-events:none;animation:tutorial-pulse 1.2s ease-in-out infinite;`;
}

function startSpotlightTracker(updateFn) {
    stopSpotlightTracker();
    spotlightUpdateFn = updateFn;
    const tick = () => {
        if (!spotlightUpdateFn) return;
        const rect = spotlightUpdateFn();
        if (rect) placeRingAtRect(rect);
        else ensureSpotlightRoot().querySelectorAll('.tutorial-spotlight-ring').forEach(el => el.remove());
        spotlightRaf = requestAnimationFrame(tick);
    };
    tick();
    viewportUnsub = onViewportChange(() => {
        if (!spotlightUpdateFn) return;
        const rect = spotlightUpdateFn();
        if (rect) placeRingAtRect(rect);
    });
}

export function hideBanner() {
    if (bannerEl) bannerEl.style.display = 'none';
}

export function showBanner(text) {
    ensureOverlay();
    if (!text) { hideBanner(); return; }
    bannerEl.textContent = text;
    bannerEl.style.display = 'block';
}

export function showGestureHint(mainText, subText = '') {
    ensureOverlay();
    hideGestureHint();
    gestureHintEl = document.createElement('div');
    gestureHintEl.id = 'tutorial-gesture-hint';
    gestureHintEl.style.cssText = 'position:fixed;bottom:8px;left:50%;transform:translateX(-50%);z-index:20003;max-width:96%;background:rgba(40,32,24,0.88);border:2px solid #ff9800;border-radius:12px;padding:12px 18px;font-family:"Microsoft JhengHei",sans-serif;color:#fff8e7;text-align:center;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,0.35);';
    const subHtml = subText ? `<div style="font-size:12px;color:#ffcc80;margin-top:4px;">${subText}</div>` : '';
    gestureHintEl.innerHTML = `<div style="font:bold 15px;">${mainText}</div>${subHtml}`;
    document.body.appendChild(gestureHintEl);
}

export function hideGestureHint() {
    if (gestureHintEl) {
        gestureHintEl.remove();
        gestureHintEl = null;
    }
    document.getElementById('tutorial-gesture-hint')?.remove();
}

export function clearSpotlight() {
    stopSpotlightTracker();
    document.querySelectorAll('.tutorial-spotlight-ring').forEach(el => el.remove());
    if (spotlightRoot) {
        spotlightRoot.querySelectorAll('.tutorial-spotlight-ring').forEach(el => el.remove());
    }
}

export function mapCanvasRectToViewport(canvas, rect) {
    if (!canvas || !rect) return null;
    const crect = canvas.getBoundingClientRect();
    const cw = canvas.width || crect.width;
    const ch = canvas.height || crect.height;
    const scaleX = crect.width / cw;
    const scaleY = crect.height / ch;
    return {
        left: crect.left + rect.x * scaleX,
        top: crect.top + rect.y * scaleY,
        width: rect.w * scaleX,
        height: rect.h * scaleY,
    };
}

export function spotlightElement(selector) {
    clearSpotlight();
    const resolveEl = () => (typeof selector === 'string' ? document.querySelector(selector) : selector);
    if (!resolveEl()) return;
    startSpotlightTracker(() => {
        const el = resolveEl();
        return el ? el.getBoundingClientRect() : null;
    });
}

export function spotlightCanvasRect(canvas, getRectFn) {
    clearSpotlight();
    if (!canvas || !getRectFn) return;
    startSpotlightTracker(() => {
        const r = getRectFn();
        return r ? mapCanvasRectToViewport(canvas, r) : null;
    });
}

export function spotlightFixedRect(getRectFn) {
    clearSpotlight();
    if (!getRectFn) return;
    startSpotlightTracker(() => getRectFn());
}

function closeDialog() {
    if (dialogEl) {
        dialogEl.remove();
        dialogEl = null;
    }
}

export function dismissTutorialDialog() {
    closeDialog();
}

export function showYesNoPrompt({ title, body }) {
    ensureOverlay();
    return new Promise((resolve) => {
        closeDialog();
        dialogEl = document.createElement('div');
        dialogEl.style.cssText = 'position:fixed;inset:0;z-index:20005;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.55);pointer-events:auto;';
        dialogEl.innerHTML = `
            <div style="background:linear-gradient(180deg,#f7edd5,#e8dcc8);border:3px solid #8a6f48;border-radius:12px;padding:20px 24px;max-width:320px;width:88%;text-align:center;font-family:'Microsoft JhengHei',sans-serif;">
                <div style="font:bold 16px;margin-bottom:10px;color:#4a3b2c;">${title || ''}</div>
                <div style="font-size:14px;line-height:1.6;color:#5c4731;margin-bottom:18px;">${body || ''}</div>
                <div style="display:flex;gap:12px;justify-content:center;">
                    <button type="button" id="tutorial-btn-yes" style="flex:1;padding:10px;font:bold 14px;border:2px solid #4caf50;border-radius:8px;background:#e8f5e9;cursor:pointer;">是</button>
                    <button type="button" id="tutorial-btn-no" style="flex:1;padding:10px;font:bold 14px;border:2px solid #9e9e9e;border-radius:8px;background:#f5f5f5;cursor:pointer;">否</button>
                </div>
            </div>`;
        document.body.appendChild(dialogEl);
        dialogEl.querySelector('#tutorial-btn-yes').onclick = () => { closeDialog(); resolve(true); };
        dialogEl.querySelector('#tutorial-btn-no').onclick = () => { closeDialog(); resolve(false); };
    });
}

export function showChoice({ title, body, options }) {
    ensureOverlay();
    return new Promise((resolve) => {
        closeDialog();
        dialogEl = document.createElement('div');
        dialogEl.style.cssText = 'position:fixed;inset:0;z-index:20005;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.55);pointer-events:auto;';
        const optsHtml = (options || []).map((o, i) =>
            `<button type="button" data-choice-idx="${i}" style="display:block;width:100%;margin:8px 0;padding:12px;font:bold 14px;border:2px solid #8a6f48;border-radius:8px;background:#fff8e7;cursor:pointer;">${o.label}</button>`
        ).join('');
        dialogEl.innerHTML = `
            <div style="background:linear-gradient(180deg,#f7edd5,#e8dcc8);border:3px solid #8a6f48;border-radius:12px;padding:20px 24px;max-width:320px;width:88%;text-align:center;font-family:'Microsoft JhengHei',sans-serif;">
                <div style="font:bold 16px;margin-bottom:8px;color:#4a3b2c;">${title || ''}</div>
                <div style="font-size:13px;line-height:1.5;color:#5c4731;margin-bottom:12px;white-space:pre-line;">${body || ''}</div>
                ${optsHtml}
            </div>`;
        document.body.appendChild(dialogEl);
        dialogEl.querySelectorAll('[data-choice-idx]').forEach(btn => {
            btn.onclick = () => {
                const idx = parseInt(btn.getAttribute('data-choice-idx'), 10);
                closeDialog();
                resolve(options[idx]?.id ?? null);
            };
        });
    });
}

export function showConfirm({ lines, confirmLabel = '明白' }) {
    return playLines(lines, { confirmLabel });
}

export function playLines(lines, { confirmLabel = null, lineDelay = 2200 } = {}) {
    if (!lines || !lines.length) return Promise.resolve();
    ensureOverlay();
    return new Promise((resolve) => {
        let idx = 0;
        const showLine = () => {
            closeDialog();
            if (idx >= lines.length) {
                resolve();
                return;
            }
            const isLast = idx === lines.length - 1;
            dialogEl = document.createElement('div');
            dialogEl.style.cssText = 'position:fixed;bottom:72px;left:50%;transform:translateX(-50%);z-index:20004;max-width:92%;width:340px;pointer-events:auto;';
            dialogEl.innerHTML = `
                <div style="background:linear-gradient(180deg,#f7edd5,#e8dcc8);border:2px solid #8a6f48;border-radius:10px;padding:14px 16px;font-family:'Microsoft JhengHei',sans-serif;">
                    <div style="font-size:11px;color:#8a6f48;margin-bottom:4px;">新手解說員</div>
                    <div style="font-size:14px;line-height:1.55;color:#4a3b2c;min-height:40px;">${lines[idx]}</div>
                    ${(isLast && confirmLabel) ? `<button type="button" id="tutorial-line-next" style="margin-top:10px;width:100%;padding:8px;font:bold 13px;border:2px solid #8a6f48;border-radius:8px;background:#fff8e7;cursor:pointer;">${confirmLabel}</button>` : ''}
                </div>`;
            document.body.appendChild(dialogEl);
            idx++;
            if (isLast && confirmLabel) {
                dialogEl.querySelector('#tutorial-line-next').onclick = () => { closeDialog(); resolve(); };
            } else if (!confirmLabel || !isLast) {
                setTimeout(showLine, lineDelay);
            }
        };
        showLine();
    });
}

export function showRewardPopup(itemName) {
    ensureOverlay();
    return new Promise((resolve) => {
        closeDialog();
        dialogEl = document.createElement('div');
        dialogEl.style.cssText = 'position:fixed;inset:0;z-index:20006;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);pointer-events:auto;';
        dialogEl.innerHTML = `
            <div style="background:linear-gradient(180deg,#fff8e1,#ffe082);border:3px solid #ff9800;border-radius:14px;padding:24px;text-align:center;font-family:'Microsoft JhengHei',sans-serif;max-width:300px;">
                <div style="font-size:32px;margin-bottom:8px;">🎁</div>
                <div style="font:bold 18px;color:#e65100;margin-bottom:8px;">獲得獎勵！</div>
                <div style="font-size:15px;color:#4a3b2c;margin-bottom:16px;">${itemName || '新手戒指'}</div>
                <button type="button" id="tutorial-reward-ok" style="padding:10px 24px;font:bold 14px;border:2px solid #8a6f48;border-radius:8px;background:#fff8e7;cursor:pointer;">太好了！</button>
            </div>`;
        document.body.appendChild(dialogEl);
        dialogEl.querySelector('#tutorial-reward-ok').onclick = () => { closeDialog(); resolve(); };
    });
}

export function destroyTutorialUI() {
    closeDialog();
    hideBanner();
    hideGestureHint();
    clearSpotlight();
    if (spotlightRoot) { spotlightRoot.remove(); spotlightRoot = null; }
    if (overlayEl) { overlayEl.remove(); overlayEl = null; }
    if (bannerEl) { bannerEl.remove(); bannerEl = null; }
}
