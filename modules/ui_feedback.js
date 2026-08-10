// modules/ui_feedback.js — 羊皮紙 toast / 模式提示 / confirm / 數量輸入（取代 alert/confirm/prompt）

const STYLE_ID = 'pika-ui-feedback-style';
const BANNER_ID = 'pika-mode-banner';
const TOAST_ID = 'pika-ui-toast';
const MODAL_ID = 'pika-ui-modal';

function tx(msg) {
    if (typeof msg !== 'string') return msg;
    return typeof window.tx === 'function' ? window.tx(msg) : msg;
}

function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
#${BANNER_ID} {
    position: fixed;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 10002;
    display: none;
    align-items: center;
    gap: 10px;
    max-width: min(92vw, 420px);
    padding: 8px 12px;
    background: rgba(247, 237, 213, 0.96);
    border: 2px solid #8a6f48;
    border-radius: 8px;
    box-shadow: 0 4px 14px rgba(0,0,0,0.28);
    color: #442200;
    font: 13px/1.35 "Microsoft JhengHei", sans-serif;
    pointer-events: auto;
}
#${BANNER_ID} .pika-mode-banner-text { flex: 1; text-align: center; }
#${BANNER_ID} .pika-mode-banner-cancel {
    flex-shrink: 0;
    border: 1px solid #8a6f48;
    background: rgba(255,255,255,0.55);
    color: #5c3a21;
    border-radius: 6px;
    padding: 3px 8px;
    font: bold 12px "Microsoft JhengHei", sans-serif;
    cursor: pointer;
}
#${BANNER_ID} .pika-mode-banner-cancel:hover { background: rgba(177, 91, 0, 0.18); }
#${TOAST_ID} {
    position: fixed;
    left: 50%;
    bottom: 18%;
    transform: translateX(-50%);
    z-index: 10050;
    display: none;
    max-width: min(90vw, 360px);
    padding: 10px 16px;
    background: rgba(247, 237, 213, 0.97);
    border: 2px solid #8a6f48;
    border-radius: 8px;
    box-shadow: 0 6px 18px rgba(0,0,0,0.3);
    color: #442200;
    font: 13px/1.4 "Microsoft JhengHei", sans-serif;
    text-align: center;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.18s ease;
}
#${TOAST_ID}.tone-error { border-color: #a04030; color: #6b1c12; }
#${TOAST_ID}.tone-ok { border-color: #6a8f48; }
#${MODAL_ID} {
    position: fixed;
    inset: 0;
    z-index: 10060;
    display: none;
    align-items: center;
    justify-content: center;
    background: rgba(0,0,0,0.42);
}
#${MODAL_ID} .pika-ui-modal-card {
    width: min(92vw, 320px);
    padding: 18px 16px 14px;
    background: #f7edd5;
    border: 3px solid #8b5a2b;
    border-radius: 12px;
    box-shadow: 8px 8px 0 rgba(0,0,0,0.35);
    color: #442200;
    font: 14px/1.45 "Microsoft JhengHei", sans-serif;
}
#${MODAL_ID} .pika-ui-modal-title {
    font-weight: bold;
    font-size: 15px;
    margin: 0 0 8px;
    color: #5c3a21;
}
#${MODAL_ID} .pika-ui-modal-body { margin: 0 0 14px; white-space: pre-wrap; }
#${MODAL_ID} .pika-ui-modal-input {
    width: 100%;
    box-sizing: border-box;
    margin: 0 0 14px;
    padding: 8px 10px;
    border: 2px solid #8a6f48;
    border-radius: 6px;
    background: rgba(255,255,255,0.7);
    font: 14px "Microsoft JhengHei", sans-serif;
    color: #442200;
}
#${MODAL_ID} .pika-ui-modal-actions {
    display: flex;
    gap: 10px;
    justify-content: flex-end;
}
#${MODAL_ID} .pika-ui-modal-actions button {
    min-width: 72px;
    padding: 7px 12px;
    border: 2px solid #8a6f48;
    border-radius: 7px;
    background: rgba(255,255,255,0.65);
    color: #442200;
    font: bold 13px "Microsoft JhengHei", sans-serif;
    cursor: pointer;
}
#${MODAL_ID} .pika-ui-modal-actions button.primary {
    background: #b15b00;
    border-color: #8a4500;
    color: #fff8e8;
}
#${MODAL_ID} .pika-ui-modal-actions button:hover { filter: brightness(1.05); }
`;
    document.head.appendChild(style);
}

let toastTimer = 0;
let bannerCancelHandler = null;
let escapeBound = false;
let modalResolver = null;

function ensureBanner() {
    ensureStyles();
    let el = document.getElementById(BANNER_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = BANNER_ID;
    el.innerHTML =
        '<span class="pika-mode-banner-text"></span>' +
        '<button type="button" class="pika-mode-banner-cancel"></button>';
    const btn = el.querySelector('.pika-mode-banner-cancel');
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof bannerCancelHandler === 'function') bannerCancelHandler();
        else clearAllInteractionModes();
    });
    document.body.appendChild(el);
    return el;
}

function ensureToast() {
    ensureStyles();
    let el = document.getElementById(TOAST_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = TOAST_ID;
    document.body.appendChild(el);
    return el;
}

function ensureModal() {
    ensureStyles();
    let el = document.getElementById(MODAL_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = MODAL_ID;
    el.innerHTML =
        '<div class="pika-ui-modal-card" role="dialog" aria-modal="true">' +
            '<div class="pika-ui-modal-title"></div>' +
            '<div class="pika-ui-modal-body"></div>' +
            '<input class="pika-ui-modal-input" type="number" inputmode="numeric" style="display:none" />' +
            '<div class="pika-ui-modal-actions">' +
                '<button type="button" class="cancel"></button>' +
                '<button type="button" class="primary ok"></button>' +
            '</div>' +
        '</div>';
    el.addEventListener('click', (e) => {
        if (e.target === el && modalResolver) {
            const resolve = modalResolver;
            modalResolver = null;
            hideModal();
            resolve(null);
        }
    });
    document.body.appendChild(el);
    return el;
}

function hideModal() {
    const el = document.getElementById(MODAL_ID);
    if (el) el.style.display = 'none';
}

function openModal({ title, body, showInput, inputValue, okLabel, cancelLabel }) {
    return new Promise((resolve) => {
        if (modalResolver) {
            const prev = modalResolver;
            modalResolver = null;
            prev(null);
        }
        const el = ensureModal();
        const titleEl = el.querySelector('.pika-ui-modal-title');
        const bodyEl = el.querySelector('.pika-ui-modal-body');
        const inputEl = el.querySelector('.pika-ui-modal-input');
        const okBtn = el.querySelector('.ok');
        const cancelBtn = el.querySelector('.cancel');

        titleEl.textContent = title ? tx(title) : '';
        titleEl.style.display = title ? 'block' : 'none';
        bodyEl.textContent = body ? tx(body) : '';
        okBtn.textContent = tx(okLabel || '確定');
        cancelBtn.textContent = tx(cancelLabel || '取消');

        if (showInput) {
            inputEl.style.display = 'block';
            inputEl.value = inputValue != null ? String(inputValue) : '';
        } else {
            inputEl.style.display = 'none';
        }

        const finish = (value) => {
            if (modalResolver !== finish._token) return;
            modalResolver = null;
            hideModal();
            resolve(value);
        };
        finish._token = finish;
        modalResolver = finish;

        okBtn.onclick = () => {
            if (showInput) finish(inputEl.value);
            else finish(true);
        };
        cancelBtn.onclick = () => finish(showInput ? null : false);

        el.style.display = 'flex';
        if (showInput) {
            setTimeout(() => {
                inputEl.focus();
                inputEl.select();
            }, 30);
            inputEl.onkeydown = (ev) => {
                if (ev.key === 'Enter') {
                    ev.preventDefault();
                    okBtn.click();
                } else if (ev.key === 'Escape') {
                    ev.preventDefault();
                    cancelBtn.click();
                }
            };
        }
    });
}

export function toast(msg, opts = {}) {
    if (msg == null || msg === '') return;
    const el = ensureToast();
    el.textContent = tx(String(msg));
    el.classList.remove('tone-error', 'tone-ok');
    if (opts.tone === 'error') el.classList.add('tone-error');
    if (opts.tone === 'ok') el.classList.add('tone-ok');
    el.style.display = 'block';
    requestAnimationFrame(() => { el.style.opacity = '1'; });
    clearTimeout(toastTimer);
    const ms = opts.duration != null ? opts.duration : 2200;
    toastTimer = setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => {
            if (el.style.opacity === '0') el.style.display = 'none';
        }, 200);
    }, ms);
}

export function showModeBanner(text, opts = {}) {
    const el = ensureBanner();
    const textEl = el.querySelector('.pika-mode-banner-text');
    const btn = el.querySelector('.pika-mode-banner-cancel');
    textEl.textContent = tx(text || '');
    btn.textContent = tx(opts.cancelLabel || '取消');
    bannerCancelHandler = typeof opts.onCancel === 'function' ? opts.onCancel : null;
    el.style.display = 'flex';
}

export function hideModeBanner() {
    const el = document.getElementById(BANNER_ID);
    if (el) el.style.display = 'none';
    bannerCancelHandler = null;
}

export function confirmParchment(message, opts = {}) {
    return openModal({
        title: opts.title || '確認',
        body: message,
        showInput: false,
        okLabel: opts.okLabel || '確定',
        cancelLabel: opts.cancelLabel || '取消',
    }).then((v) => !!v);
}

export function promptNumberParchment({ message, min = 1, max = 1, value = 1, title } = {}) {
    return openModal({
        title: title || '輸入數量',
        body: message || `請輸入數量（${min} ~ ${max}）`,
        showInput: true,
        inputValue: value,
        okLabel: '確定',
        cancelLabel: '取消',
    }).then((raw) => {
        if (raw == null) return null;
        const n = parseInt(String(raw).trim(), 10);
        if (!Number.isFinite(n) || n < min || n > max) {
            toast('數量無效', { tone: 'error' });
            return null;
        }
        return n;
    });
}

export function isInteractionPickMode() {
    return !!(
        window.isJoinMode
        || window.isFriendMode
        || window.isTradeMode
        || window.isPvpMode
        || window.isGatherTargetMode
    );
}

export function getInteractionHighlightColor() {
    if (window.isPvpMode) return { stroke: 'rgba(220, 70, 60, 0.95)', fill: 'rgba(220, 70, 60, 0.22)', hex: 0xdc463c };
    if (window.isTradeMode) return { stroke: 'rgba(200, 150, 40, 0.95)', fill: 'rgba(200, 150, 40, 0.22)', hex: 0xc89628 };
    if (window.isFriendMode) return { stroke: 'rgba(70, 150, 220, 0.95)', fill: 'rgba(70, 150, 220, 0.22)', hex: 0x4696dc };
    if (window.isGatherTargetMode) return { stroke: 'rgba(80, 180, 90, 0.95)', fill: 'rgba(80, 180, 90, 0.25)', hex: 0x50b45a };
    // join
    return { stroke: 'rgba(255, 210, 70, 0.95)', fill: 'rgba(255, 210, 70, 0.22)', hex: 0xffd246 };
}

export function clearAllInteractionModes() {
    if (typeof window.setJoinMode === 'function') window.setJoinMode(false);
    else window.isJoinMode = false;
    if (typeof window.setFriendMode === 'function') window.setFriendMode(false);
    else window.isFriendMode = false;
    if (typeof window.setTradeMode === 'function') window.setTradeMode(false);
    else window.isTradeMode = false;
    if (typeof window.setPvpMode === 'function') window.setPvpMode(false);
    else window.isPvpMode = false;
    if (typeof window.setGatherTargetMode === 'function') window.setGatherTargetMode(false);
    else {
        window.isGatherTargetMode = false;
        window.gatherSkillKey = null;
    }
    const canvas = document.getElementById('gCanvas');
    if (canvas) canvas.style.cursor = 'default';
    hideModeBanner();
}

const GATHER_LABEL = {
    life_logging: '伐木',
    life_mining: '挖礦',
    life_threading: '紡線',
    life_fur_hunting: '狩獵',
};

export function syncInteractionModeBanner() {
    const cancel = () => clearAllInteractionModes();
    if (window.isPvpMode) {
        const party = window.myCurrentParty;
        const teamHint = party && party.members && party.members.length > 0 ? '（全隊參戰）' : '';
        showModeBanner(`切磋${teamHint} — 點擊對方玩家`, { onCancel: cancel });
        return;
    }
    if (window.isTradeMode) {
        showModeBanner('提出交易 — 點擊附近玩家', { onCancel: cancel });
        return;
    }
    if (window.isFriendMode) {
        showModeBanner('加好友 — 點擊附近玩家', { onCancel: cancel });
        return;
    }
    if (window.isJoinMode) {
        showModeBanner('加入隊伍 — 點擊附近玩家', { onCancel: cancel });
        return;
    }
    if (window.isGatherTargetMode) {
        const label = GATHER_LABEL[window.gatherSkillKey] || '採集';
        showModeBanner(`${label} — 點擊目標`, { onCancel: cancel });
        return;
    }
    hideModeBanner();
}

function onGlobalKeydown(e) {
    if (e.key !== 'Escape') return;
    if (modalResolver) {
        const resolve = modalResolver;
        modalResolver = null;
        hideModal();
        resolve(null);
        return;
    }
    if (window.isJoinMode || window.isFriendMode || window.isTradeMode || window.isPvpMode || window.isGatherTargetMode) {
        clearAllInteractionModes();
    }
}

export function initUiFeedback() {
    ensureStyles();
    if (!escapeBound) {
        escapeBound = true;
        window.addEventListener('keydown', onGlobalKeydown);
    }
    window.UiFeedback = {
        toast,
        showModeBanner,
        hideModeBanner,
        confirm: confirmParchment,
        promptNumber: promptNumberParchment,
        syncInteractionModeBanner,
        clearAllInteractionModes,
        isInteractionPickMode,
        getInteractionHighlightColor,
    };
    window.toast = toast;
    window.confirmParchment = confirmParchment;
    window.promptNumberParchment = promptNumberParchment;
    window.syncInteractionModeBanner = syncInteractionModeBanner;
    window.clearAllInteractionModes = clearAllInteractionModes;
    window.hideModeBanner = hideModeBanner;
    window.isInteractionPickMode = isInteractionPickMode;
    window.getInteractionHighlightColor = getInteractionHighlightColor;
}

initUiFeedback();
