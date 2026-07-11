// shop/shop_qty.js — 商店買賣數量 +/- 與點擊輸入

let qtyInputEl = null;
let qtyAdjustLockUntil = 0;

export function clampQty(n, min = 1, max = 999) {
    const v = parseInt(String(n).trim(), 10);
    if (Number.isNaN(v)) return min;
    return Math.max(min, Math.min(max, v));
}

/** 防止 touch + mouse 雙重觸發令數量跳 2 */
export function runQtyAdjust(fn) {
    const now = Date.now();
    if (now < qtyAdjustLockUntil) return false;
    qtyAdjustLockUntil = now + 200;
    fn();
    return true;
}

function ensureQtyInput() {
    if (qtyInputEl) return qtyInputEl;
    qtyInputEl = document.createElement('input');
    qtyInputEl.type = 'number';
    qtyInputEl.min = '1';
    qtyInputEl.inputMode = 'numeric';
    qtyInputEl.autocomplete = 'off';
    qtyInputEl.setAttribute('aria-label', '數量');
    qtyInputEl.style.cssText = [
        'position:fixed',
        'display:none',
        'z-index:300',
        'text-align:center',
        'font-size:14px',
        'font-weight:bold',
        'font-family:"Microsoft JhengHei",sans-serif',
        'border:2px solid #5c3a21',
        'border-radius:4px',
        'background:#f5e6c4',
        'color:#2b1a0a',
        'padding:0',
        'box-sizing:border-box',
    ].join(';');

    qtyInputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            qtyInputEl.blur();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            hideShopQtyInput();
        }
    });

    qtyInputEl.addEventListener('blur', () => {
        if (!isShopQtyInputOpen()) return;
        commitShopQtyInput();
    });

    document.body.appendChild(qtyInputEl);
    return qtyInputEl;
}

/**
 * @param {object} opts
 * @param {HTMLCanvasElement} opts.canvas
 * @param {{x:number,y:number,w:number,h:number}} opts.hitRect canvas 座標
 * @param {number} opts.currentQty
 * @param {number} opts.maxQty
 * @param {(qty:number)=>void} opts.onApply
 */
export function openShopQtyInput({ canvas, hitRect, currentQty, maxQty, onApply }) {
    if (!canvas || !hitRect) return;
    const el = ensureQtyInput();
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / canvas.width;
    const scaleY = rect.height / canvas.height;

    el._maxQty = maxQty;
    el._onApply = onApply;
    el.value = String(currentQty);
    el.max = String(maxQty);
    el.style.display = 'block';
    el.style.left = `${rect.left + hitRect.x * scaleX}px`;
    el.style.top = `${rect.top + hitRect.y * scaleY}px`;
    el.style.width = `${Math.max(40, hitRect.w * scaleX)}px`;
    el.style.height = `${Math.max(24, hitRect.h * scaleY)}px`;

    setTimeout(() => {
        el.focus();
        el.select();
    }, 0);
}

export function isShopQtyInputOpen() {
    return !!(qtyInputEl && qtyInputEl.style.display !== 'none');
}

/** 將輸入框內數字寫回 pending 狀態並關閉（blur 前點 canvas 確認時需要） */
export function commitShopQtyInput() {
    if (!isShopQtyInputOpen()) return false;
    const onApply = qtyInputEl._onApply;
    const maxQty = qtyInputEl._maxQty ?? 1;
    if (typeof onApply === 'function') {
        onApply(clampQty(qtyInputEl.value, 1, maxQty));
    }
    hideShopQtyInput();
    return true;
}

export function hideShopQtyInput() {
    if (!qtyInputEl) return;
    qtyInputEl.style.display = 'none';
    qtyInputEl._onApply = null;
    qtyInputEl._maxQty = 1;
}

/**
 * 處理 +/- 與點擊數量輸入
 * @returns {boolean} 有處理到則 true
 */
export function handleQtyPointerDown(px, py, inRectFn, opts) {
    const { canvas, minus, plus, qtyHit, getQty, setQty, getMaxQty } = opts;
    const onQtyHit = qtyHit && canvas && inRectFn(px, py, qtyHit);

    if (!onQtyHit && isShopQtyInputOpen()) {
        commitShopQtyInput();
    }

    if (minus && inRectFn(px, py, minus)) {
        return runQtyAdjust(() => setQty(Math.max(1, getQty() - 1)));
    }
    if (plus && inRectFn(px, py, plus)) {
        return runQtyAdjust(() => setQty(Math.min(getMaxQty(), getQty() + 1)));
    }
    if (onQtyHit) {
        openShopQtyInput({
            canvas,
            hitRect: qtyHit,
            currentQty: getQty(),
            maxQty: getMaxQty(),
            onApply: (q) => setQty(q),
        });
        return true;
    }
    return false;
}
