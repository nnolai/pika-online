// shop/well_shop.js — 賣井水的丫蒙（買-only 井水店）

import { player } from '../modules/player.js';
import { handleQtyPointerDown, hideShopQtyInput, commitShopQtyInput } from './shop_qty.js';
import { isAnyShopBlocking } from './trade_shop_mutex.js';
import {
    drawShopDetailPanel,
    layoutShopDetailPanel,
    getShopFooterHint,
    buildShopItemDetailLines,
    handleShopDetailWheel,
    SHOP_DETAIL_FONTS,
    getShopDetailTextWidth,
} from './shop_ui_shared.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const W = 320;
const H = 320;

const THEME = {
    ink: '#01579b',
    inkSoft: '#0277bd',
    inkMuted: '#4fc3f7',
    accent: '#0288d1',
    gold: '#006064',
    panel: 'rgba(225, 245, 254, 0.92)',
    panelBorder: 'rgba(2, 136, 209, 0.55)',
    hover: 'rgba(2, 136, 209, 0.18)',
    select: '#0288d1',
};

const FONT = {
    title: 'bold 14px "Microsoft JhengHei"',
    menu: 'bold 13px "Microsoft JhengHei"',
    body: '12px "Microsoft JhengHei"',
    gold: 'bold 14px Georgia',
    btn: 'bold 12px "Microsoft JhengHei"',
    hint: '11px "Microsoft JhengHei"',
};

const GOLD_BADGE = { x: 218, y: 10, w: 94, h: 28, r: 6 };
const BUY_PANEL = { x: 12, y: 44, w: 296, h: 168, r: 10 };
const BACK_BTN = { x: 16, y: 274, w: 88, h: 28 };
const BUY_DIALOG = { x: 36, y: 64, w: 248, h: 168, r: 10 };
const BUY_ROW = { x: 24, y: 88, w: 272, h: 96, r: 8 };

const buyCatalog = [{ itemId: 3, price: 5 }];
const SHOP_TITLE = '賣井水的丫蒙';

let canvas = null;
let ctx = null;
let animFrame = null;
let visible = false;
let shopGold = 0;
let username = null;
let hoverBuy = false;
let hoverBtn = null;
let pendingBuy = null;
let detailOpen = false;
let detailScroll = 0;
let detailLayout = null;
let detailHoverBtn = null;
let toastMsg = '';
let toastTimer = 0;
let particles = [];
let wellShopInited = false;

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function shopTx(text) {
    if (!text || typeof text !== 'string') return text;
    if (typeof window.PIKA_translateLine === 'function') {
        const out = window.PIKA_translateLine(text);
        if (out !== text) return out;
    }
    if (typeof window.tx === 'function') return window.tx(text);
    return text;
}

function getCharId() {
    if (player.char_id) return player.char_id;
    try {
        const data = JSON.parse(localStorage.getItem('game_user_data') || '{}');
        return data.char_id || data.id || null;
    } catch {
        return null;
    }
}

function getUsername() {
    if (player.username) return player.username;
    try {
        const data = JSON.parse(localStorage.getItem('game_user_data') || '{}');
        return data.username || null;
    } catch {
        return null;
    }
}

function inRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function playCoinSound() {
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(987.77, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
    } catch { /* ignore */ }
}

function playDeclineSound() {
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
    } catch { /* ignore */ }
}

function showToast(msg) {
    toastMsg = shopTx(msg);
    toastTimer = 90;
}

function drawWaterBg() {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#b3e5fc');
    grad.addColorStop(0.45, '#e1f5fe');
    grad.addColorStop(1, '#81d4fa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.12;
    for (let i = 0; i < 6; i++) {
        const y = 40 + i * 48 + Math.sin(Date.now() / 800 + i) * 4;
        ctx.fillStyle = THEME.accent;
        ctx.beginPath();
        ctx.ellipse(160, y, 140 - i * 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawPanel(x, y, w, h, r, alpha = 0.92) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = THEME.panel;
    ctx.strokeStyle = THEME.panelBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

function drawInvSlot(x, y, size) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.strokeStyle = THEME.panelBorder;
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, size, size);
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
}

function drawItemIconInBox(itemId, bx, by, bw, bh) {
    if (window.ScriptIcon?.drawScriptIconInBox?.(ctx, itemId, bx, by, bw, bh)) return;
    const info = window.getItemInfo?.(itemId);
    const iconID = info?.iconID ?? itemId;
    if (!window.getItemSpriteInfo) return;
    const sprite = window.getItemSpriteInfo(iconID);
    if (!sprite?.sheet?.complete) return;
    const scale = Math.min(bw / sprite.sw, bh / sprite.sh) * 0.92;
    const dw = sprite.sw * scale;
    const dh = sprite.sh * scale;
    ctx.imageSmoothingEnabled = false; // 保持魔力像素顆粒感
    ctx.drawImage(
        sprite.sheet, sprite.sx, sprite.sy, sprite.sw, sprite.sh,
        bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh
    );
}

function createSparks(x, y) {
    for (let i = 0; i < 6; i++) {
        particles.push({
            x, y,
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.8) * 3 - 1,
            alpha: 1,
            size: Math.random() * 2 + 1,
            color: `hsl(${190 + Math.random() * 20}, 80%, ${Math.random() * 20 + 55}%)`,
        });
    }
}

function drawParticles() {
    particles = particles.filter((p) => p.alpha > 0.05);
    particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.025;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
}

function drawHeader() {
    ctx.fillStyle = THEME.ink;
    ctx.font = FONT.title;
    ctx.fillText('💧 ' + SHOP_TITLE, 14, 28);

    drawPanel(GOLD_BADGE.x, GOLD_BADGE.y, GOLD_BADGE.w, GOLD_BADGE.h, GOLD_BADGE.r);
    ctx.fillStyle = THEME.inkSoft;
    ctx.font = FONT.body;
    ctx.fillText('💰', GOLD_BADGE.x + 8, GOLD_BADGE.y + 19);
    ctx.textAlign = 'right';
    ctx.fillStyle = THEME.gold;
    ctx.font = FONT.gold;
    ctx.fillText(`${shopGold}G`, GOLD_BADGE.x + GOLD_BADGE.w - 8, GOLD_BADGE.y + 19);
    ctx.textAlign = 'left';
}

function drawParchmentRect(x, y, w, h, r, alpha = 0.94) {
    drawPanel(x, y, w, h, r, alpha);
}

function drawBuyView() {
    const p = BUY_PANEL;
    drawPanel(p.x, p.y, p.w, p.h, p.r);
    ctx.fillStyle = THEME.ink;
    ctx.font = FONT.menu;
    ctx.fillText('🫙 井水目錄', p.x + 14, p.y + 22);
    ctx.strokeStyle = THEME.panelBorder;
    ctx.beginPath();
    ctx.moveTo(p.x + 14, p.y + 28);
    ctx.lineTo(p.x + p.w - 14, p.y + 28);
    ctx.stroke();

    const entry = buyCatalog[0];
    const info = window.getItemInfo?.(entry.itemId);
    const row = BUY_ROW;

    if (hoverBuy) {
        ctx.fillStyle = THEME.hover;
        ctx.fillRect(row.x, row.y, row.w, row.h);
        ctx.strokeStyle = THEME.select;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(row.x, row.y, row.w, row.h);
    }

    const iconBox = 56;
    const iconX = row.x + 12;
    const iconY = row.y + (row.h - iconBox) / 2;
    drawInvSlot(iconX, iconY, iconBox);
    drawItemIconInBox(entry.itemId, iconX, iconY, iconBox, iconBox);

    const textX = iconX + iconBox + 12;
    const midY = row.y + row.h / 2;
    ctx.fillStyle = THEME.ink;
    ctx.font = FONT.menu;
    ctx.fillText(info?.name || `物品${entry.itemId}`, textX, midY);
    ctx.fillStyle = THEME.gold;
    ctx.font = FONT.gold;
    ctx.textAlign = 'right';
    ctx.fillText(`${entry.price}G / 樽  ›`, row.x + row.w - 12, midY + 5);
    ctx.textAlign = 'left';
}

function openWellDetail() {
    detailOpen = true;
    detailScroll = 0;
    detailLayout = null;
    if (window.TutorialSystem?.getStep?.() === 'buy_water') {
        window.TutorialSystem.onEvent('water_detail_opened');
        requestAnimationFrame(() => window.TutorialSystem?.refreshWellShopSpotlight?.());
    }
}

function closeWellDetail() {
    detailOpen = false;
    detailScroll = 0;
    detailLayout = null;
    detailHoverBtn = null;
}

function drawWellDetail() {
    if (!detailOpen) return;
    const entry = buyCatalog[0];
    const info = window.getItemInfo?.(entry.itemId);
    if (!info) return;
    const textW = getShopDetailTextWidth(true);
    const lines = buildShopItemDetailLines(ctx, info, '', textW, SHOP_DETAIL_FONTS.body);
    detailLayout = drawShopDetailPanel(ctx, W, H, {
        title: info.name || '井水',
        lines,
        metaLines: [],
        priceLabel: '售價',
        priceAmount: entry.price,
        priceSuffix: 'G/樽',
        primaryLabel: '購買',
        scrollOffset: detailScroll,
        hoverBack: detailHoverBtn === 'dback',
        hoverPrimary: detailHoverBtn === 'dprimary',
        iconDraw: (ix, iy, sz) => {
            drawInvSlot(ix, iy, sz);
            drawItemIconInBox(entry.itemId, ix, iy, sz, sz);
        },
    // 傳入背景繪製函數及字型設置
    }, drawParchmentRect, FONT);
}

function drawBackButton() {
    const hov = hoverBtn === 'back';
    ctx.fillStyle = hov ? THEME.accent : THEME.inkSoft;
    ctx.fillRect(BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h);
    ctx.fillStyle = '#fff';
    ctx.font = FONT.btn;
    ctx.textAlign = 'center';
    ctx.fillText('← 返回', BACK_BTN.x + BACK_BTN.w / 2, BACK_BTN.y + 19);
    ctx.textAlign = 'left';
}

function getBuyDialogButtons() {
    const d = BUY_DIALOG;
    const qtyY = d.y + 84;
    return {
        minus: { x: d.x + 48, y: qtyY, w: 32, h: 26 },
        plus: { x: d.x + 124, y: qtyY, w: 32, h: 26 },
        qtyHit: { x: d.x + 72, y: qtyY - 2, w: 48, h: 30 },
        qtyCenterX: d.x + 96,
        qtyCenterY: qtyY + 18,
        totalY: d.y + 118,
        confirm: { x: d.x + 28, y: d.y + 140, w: 92, h: 28 },
        cancel: { x: d.x + 132, y: d.y + 140, w: 92, h: 28 },
        iconBox: { x: d.x + 20, y: d.y + 36, w: 48, h: 48 },
    };
}

function drawBuyConfirmDialog() {
    if (!pendingBuy) return;
    ctx.fillStyle = 'rgba(0, 40, 80, 0.35)';
    ctx.fillRect(0, 0, W, H);

    const d = BUY_DIALOG;
    drawPanel(d.x, d.y, d.w, d.h, d.r, 0.95);

    const entry = buyCatalog[pendingBuy.catalogIndex];
    const info = window.getItemInfo?.(entry.itemId);
    const btns = getBuyDialogButtons();

    ctx.fillStyle = THEME.ink;
    ctx.font = FONT.menu;
    ctx.textAlign = 'center';
    ctx.fillText('確定購買？', d.x + d.w / 2, d.y + 22);
    ctx.textAlign = 'left';

    drawInvSlot(btns.iconBox.x, btns.iconBox.y, btns.iconBox.w);
    drawItemIconInBox(entry.itemId, btns.iconBox.x, btns.iconBox.y, btns.iconBox.w, btns.iconBox.h);

    const tx = btns.iconBox.x + btns.iconBox.w + 12;
    ctx.fillStyle = THEME.ink;
    ctx.font = FONT.menu;
    ctx.fillText(info?.name || `物品${entry.itemId}`, tx, d.y + 48);
    ctx.fillStyle = THEME.inkMuted;
    ctx.font = FONT.body;
    ctx.fillText(`單價 ${entry.price}G`, tx, d.y + 66);

    const drawQtyBtn = (r, label, key) => {
        const hov = hoverBtn === key;
        ctx.fillStyle = hov ? 'rgba(2,136,209,0.35)' : 'rgba(2,136,209,0.12)';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = THEME.inkSoft;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = THEME.ink;
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(label, r.x + r.w / 2, r.y + 18);
        ctx.textAlign = 'left';
    };

    ctx.fillStyle = THEME.inkSoft;
    ctx.font = FONT.body;
    ctx.fillText('數量', d.x + 20, d.y + 78);
    drawQtyBtn(btns.minus, '-', 'bminus');
    if (hoverBtn === 'bqty') {
        ctx.fillStyle = THEME.hover;
        ctx.fillRect(btns.qtyHit.x, btns.qtyHit.y, btns.qtyHit.w, btns.qtyHit.h);
        ctx.strokeStyle = THEME.select;
        ctx.strokeRect(btns.qtyHit.x + 0.5, btns.qtyHit.y + 0.5, btns.qtyHit.w - 1, btns.qtyHit.h - 1);
    }
    ctx.fillStyle = THEME.gold;
    ctx.font = FONT.gold;
    ctx.textAlign = 'center';
    ctx.fillText(String(pendingBuy.qty), btns.qtyCenterX, btns.qtyCenterY);
    drawQtyBtn(btns.plus, '+', 'bplus');

    const total = entry.price * pendingBuy.qty;
    ctx.fillStyle = THEME.gold;
    ctx.font = FONT.gold;
    ctx.fillText(`合計 ${total}G`, d.x + d.w / 2, btns.totalY);
    ctx.textAlign = 'left';

    const ch = hoverBtn === 'bconfirm';
    const ca = hoverBtn === 'bcancel';
    ctx.fillStyle = ch ? '#01579b' : THEME.accent;
    ctx.fillRect(btns.confirm.x, btns.confirm.y, btns.confirm.w, btns.confirm.h);
    ctx.fillStyle = '#fff';
    ctx.font = FONT.btn;
    ctx.textAlign = 'center';
    ctx.fillText('確認購買', btns.confirm.x + btns.confirm.w / 2, btns.confirm.y + 19);

    ctx.fillStyle = ca ? 'rgba(2,136,209,0.25)' : 'rgba(2,136,209,0.1)';
    ctx.fillRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.strokeStyle = THEME.inkSoft;
    ctx.strokeRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.fillStyle = THEME.ink;
    ctx.fillText('取消', btns.cancel.x + btns.cancel.w / 2, btns.cancel.y + 19);
    ctx.textAlign = 'left';
}

function drawToast() {
    if (toastTimer <= 0 || !toastMsg) return;
    const tw = 270;
    const th = 30;
    const tx = (W - tw) / 2;
    const ty = 44;
    ctx.save();
    ctx.globalAlpha = Math.min(1, toastTimer / 25);
    drawPanel(tx, ty, tw, th, 6);
    ctx.fillStyle = toastMsg.startsWith('❌') ? '#c62828' : THEME.ink;
    ctx.font = FONT.body;
    ctx.textAlign = 'center';
    ctx.fillText(toastMsg, tx + tw / 2, ty + 19);
    ctx.textAlign = 'left';
    ctx.restore();
}

function renderFrame() {
    if (!visible || !ctx) return;
    ctx.clearRect(0, 0, W, H);
    drawWaterBg();
    drawParticles();
    drawHeader();
    drawBuyView();
    drawBackButton();
    const footerHint = getShopFooterHint({
        pendingDetail: detailOpen,
        detailScrollMax: detailLayout?.layout?.scrollMax ?? 0,
        currentView: 'buy',
        hasList: !detailOpen,
    });
    ctx.fillStyle = THEME.inkMuted;
    ctx.font = FONT.hint;
    ctx.textAlign = 'center';
    ctx.fillText(footerHint, W / 2, H - 8);
    ctx.textAlign = 'left';
    if (detailOpen) drawWellDetail();
    if (pendingBuy) drawBuyConfirmDialog();
    drawToast();
    if (toastTimer > 0) toastTimer--;
    animFrame = requestAnimationFrame(renderFrame);
}

async function loadShopGold() {
    const charId = getCharId();
    username = getUsername();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/get-ability/${charId}`);
        const data = await res.json();
        if (data.success && data.ability) {
            shopGold = data.ability.gold ?? 0;
        }
    } catch (e) {
        console.warn('[well_shop] load gold failed', e);
    }
}

function getBuyMaxQty(entry) {
    const info = window.getItemInfo?.(entry.itemId);
    const byGold = Math.floor(shopGold / entry.price) || 0;
    if (info?.stackable === false) return Math.min(1, byGold);
    const stackMax = info?.maxStack || 20;
    return Math.max(1, Math.min(byGold, stackMax, 99));
}

function openBuyConfirm() {
    const entry = buyCatalog[0];
    const maxQty = getBuyMaxQty(entry);
    if (maxQty < 1) {
        playDeclineSound();
        showToast(`❌ 金幣不足 ${entry.price}G`);
        return;
    }
    const inTutorial = window.TutorialSystem?.getStep?.() === 'buy_water';
    pendingBuy = {
        catalogIndex: 0,
        itemId: entry.itemId,
        price: entry.price,
        qty: inTutorial ? Math.min(3, maxQty) : 1,
        maxQty,
    };
    if (inTutorial) {
        window.TutorialSystem?.onEvent?.('water_buy_opened', { qty: pendingBuy.qty });
        if (pendingBuy.qty >= 3) {
            window.TutorialSystem?.onEvent?.('water_qty_ready');
        }
    }
}

async function executeBuy() {
    commitShopQtyInput();
    if (!pendingBuy) return;
    const entry = buyCatalog[pendingBuy.catalogIndex];
    const total = entry.price * pendingBuy.qty;
    if (shopGold < total) {
        playDeclineSound();
        showToast(`❌ 金幣不足 ${total}G`);
        return;
    }
    const charId = getCharId();
    if (!username) username = getUsername();
    if (!charId || !username) {
        showToast('❌ 未登入角色');
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/shop-buy`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                charId,
                username,
                itemId: entry.itemId,
                price: entry.price,
                quantity: pendingBuy.qty,
            }),
        });
        const data = await res.json();
        if (!data.success) {
            playDeclineSound();
            showToast(`❌ ${data.message || '購買失敗'}`);
            return;
        }
        shopGold = data.gold;
        const boughtQty = data.quantity || 1;
        pendingBuy = null;
        playCoinSound();
        createSparks(W / 2, H * 0.45);
        const info = window.getItemInfo?.(entry.itemId);
        showToast(`✅ 購入 ${info?.name || '井水'} ×${boughtQty}`);
        if (window.TutorialSystem?.getStep?.() === 'buy_water') {
            window.TutorialSystem.onEvent('water_bought', { quantity: boughtQty });
        }
    } catch (e) {
        console.error('[well_shop] buy failed', e);
        playDeclineSound();
        showToast('❌ 連線失敗');
    }
}

function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
        px: (clientX - rect.left) * (W / rect.width),
        py: (clientY - rect.top) * (H / rect.height),
    };
}

function updateHover(px, py) {
    hoverBtn = null;
    detailHoverBtn = null;
    hoverBuy = !detailOpen && inRect(px, py, BUY_ROW);
    if (inRect(px, py, BACK_BTN)) hoverBtn = 'back';

    if (detailOpen && detailLayout) {
        const { backBtn, primaryBtn } = detailLayout;
        if (inRect(px, py, backBtn)) detailHoverBtn = 'dback';
        else if (inRect(px, py, primaryBtn)) detailHoverBtn = 'dprimary';
    }

    if (pendingBuy) {
        const btns = getBuyDialogButtons();
        if (inRect(px, py, btns.minus)) hoverBtn = 'bminus';
        else if (inRect(px, py, btns.plus)) hoverBtn = 'bplus';
        else if (inRect(px, py, btns.qtyHit)) hoverBtn = 'bqty';
        else if (inRect(px, py, btns.confirm)) hoverBtn = 'bconfirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'bcancel';
    }
}

function onPointerMove(clientX, clientY) {
    if (!visible || !canvas) return;
    const { px, py } = canvasPoint(clientX, clientY);
    updateHover(px, py);
}

function isWellTutorialActive() {
    return window.TutorialSystem?.getStep?.() === 'buy_water';
}

function onPointerDown(clientX, clientY) {
    if (!visible) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const { px, py } = canvasPoint(clientX, clientY);

    // 1. 彈出數量確認視窗時的點擊處理
    if (pendingBuy) {
        const btns = getBuyDialogButtons();
        const tut = isWellTutorialActive();
        const phase = window.TutorialSystem?.getWaterTutorialPhase?.() || 'browse';
        
        if (tut && phase === 'qty') {
            if (handleQtyPointerDown(px, py, inRect, {
                canvas,
                minus: btns.minus,
                plus: btns.plus,
                qtyHit: btns.qtyHit,
                getQty: () => pendingBuy.qty,
                setQty: (q) => {
                    pendingBuy.qty = q;
                    if (q >= 3) window.TutorialSystem?.onEvent?.('water_qty_ready');
                },
                getMaxQty: () => pendingBuy.maxQty,
            })) return;
            return;
        }
        if (tut && phase === 'confirm') {
            if (inRect(px, py, btns.confirm)) {
                executeBuy();
            }
            return;
        }
        
        // 正常狀態下的數量加減與確認
        if (handleQtyPointerDown(px, py, inRect, {
            canvas,
            minus: btns.minus,
            plus: btns.plus,
            qtyHit: btns.qtyHit,
            getQty: () => pendingBuy.qty,
            setQty: (q) => { pendingBuy.qty = q; },
            getMaxQty: () => pendingBuy.maxQty,
        })) return;
        
        if (inRect(px, py, btns.confirm)) {
            executeBuy();
            return;
        }
        if (inRect(px, py, btns.cancel) || !inRect(px, py, BUY_DIALOG)) {
            hideShopQtyInput();
            pendingBuy = null;
            return;
        }
        return;
    }

    // 2. 詳情面板打開時的點擊處理
    if (detailOpen && detailLayout) {
        const { backBtn, primaryBtn } = detailLayout;
        
        if (inRect(px, py, primaryBtn)) {
            closeWellDetail();
            openBuyConfirm();
            return;
        }
        
        if (inRect(px, py, backBtn)) {
            closeWellDetail();
            if (isWellTutorialActive()) {
                window.TutorialSystem?.refreshWellShopSpotlight?.();
            }
            return;
        }
        return;
    }

    // 3. 主介面點擊處理
    if (inRect(px, py, BACK_BTN)) {
        if (!isWellTutorialActive()) exitWellShop();
        return;
    }
    
    // 點擊商品目錄行
    if (inRect(px, py, BUY_ROW)) {
        openWellDetail(); // 💡 萬能修正：不論教學定正常，點擊都一定會打開詳情面板！
        if (isWellTutorialActive()) {
            window.TutorialSystem?.refreshWellShopSpotlight?.();
        }
        return;
    }
}

function showOverlay() {
    visible = true;
    if (canvas) canvas.style.display = 'block';
    if (!animFrame) animFrame = requestAnimationFrame(renderFrame);
}

function hideOverlay() {
    visible = false;
    hideShopQtyInput();
    if (canvas) canvas.style.display = 'none';
    if (animFrame) {
        cancelAnimationFrame(animFrame);
        animFrame = null;
    }
    pendingBuy = null;
    closeWellDetail();
    hoverBuy = false;
    hoverBtn = null;
    particles = [];
}

export function initWellShop() {
    if (wellShopInited) return;
    canvas = document.getElementById('wellShopCanvas');
    if (!canvas) return;
    wellShopInited = true;
    ctx = canvas.getContext('2d');
    canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        onPointerMove(e.clientX, e.clientY);
        onPointerDown(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointermove', (e) => onPointerMove(e.clientX, e.clientY));
    canvas.addEventListener('pointerup', (e) => {
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.style.touchAction = 'none';
    canvas.addEventListener('wheel', (e) => {
        if (!visible || !detailOpen) return;
        detailScroll = handleShopDetailWheel(e.deltaY, detailLayout, detailScroll);
        e.preventDefault();
    }, { passive: false });
    window.isInWellShop = false;

    window.__wellShopTutorialBuyRowRect = () => ({ x: BUY_ROW.x, y: BUY_ROW.y, w: BUY_ROW.w, h: BUY_ROW.h });
    window.__wellShopTutorialDetailPrimaryRect = () => {
        if (!detailOpen) return null;
        const layout = layoutShopDetailPanel(W, H, 1);
        return layout.primaryBtn;
    };
    window.__wellShopTutorialQtyRects = () => {
        if (!pendingBuy) return null;
        const btns = getBuyDialogButtons();
        return { minus: btns.minus, plus: btns.plus, qtyHit: btns.qtyHit };
    };
    window.__wellShopTutorialConfirmRect = () => {
        if (!pendingBuy) return null;
        return getBuyDialogButtons().confirm;
    };
}

export async function openWellShop() {
    if (window.isInWellShop) return;
    if (isAnyShopBlocking(['isInWellShop'])) return;
    pendingBuy = null;
    closeWellDetail();
    await loadShopGold();
    showOverlay();
    window.isInWellShop = true;
    window.TutorialSystem?.refreshWellShopSpotlight?.();
}

export function exitWellShop() {
    if (!window.isInWellShop) return;
    hideOverlay();
    window.isInWellShop = false;
}