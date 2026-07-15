// shop/player_commission.js — 玩家委託任務（兩行告示＋委託管理）

import { ADVENTURE_RANK_LABELS } from '../modules/adventure_rank.js';
import { handleQtyPointerDown, hideShopQtyInput, commitShopQtyInput } from './shop_qty.js';

export const PLAYER_COMMISSION_REVISION = 2;

const API_BASE = 'https://molai.mycloudnas.com:3001';
const POSTER_W = 88;
const POSTER_H = 102;
const POSTER_GAP = 8;
const LIST_ICON = 44;
const ZOOM_ICON = 56;
const MAX_SLOTS = 3;
const MAX_QTY = 100;
const FEE_RATE = 0.1;

const PUBLISH_DIALOG = { x: 18, y: 28, w: 284, h: 252, r: 10 };
const CONFIRM_DIALOG = { x: 36, y: 70, w: 248, h: 160, r: 10 };

let state = {
    mode: 'board', // board | manage
    market: { byExpiring: [], byNewest: [], advRank: 0, isAdventurer: false },
    mine: [],
    bagItems: [],
    scrollExpiringX: 0,
    scrollNewestX: 0,
    hoverHit: null,
    hoverBtn: null,
    zoomId: null,
    zoomAnim: 0,
    contributeQty: 1,
    busy: false,
    touchScroll: { active: false, row: null, startX: 0, startOffset: 0, moved: false },
    pendingPublish: null,
    pendingAction: null,
};

export function resetPlayerCommissionState() {
    hideShopQtyInput();
    state.zoomId = null;
    state.zoomAnim = 0;
    state.hoverHit = null;
    state.hoverBtn = null;
    state.pendingPublish = null;
    state.pendingAction = null;
    state.contributeQty = 1;
    state.scrollExpiringX = 0;
    state.scrollNewestX = 0;
}

export function closePlayerCommissionZoom() {
    state.zoomId = null;
    state.zoomAnim = 0;
    state.hoverBtn = null;
}

export function isPlayerCommissionZoomOpen() {
    return !!state.zoomId || !!state.pendingPublish || !!state.pendingAction;
}

export function isPlayerCommissionBlockingScroll() {
    return isPlayerCommissionZoomOpen();
}

function getUsername() {
    if (window.player?.username) return window.player.username;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').username || null;
    } catch {
        return null;
    }
}

function feeFor(escrow) {
    return Math.ceil(Math.max(1, escrow) * FEE_RATE);
}

function formatRemain(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (d > 0) return `${d}日${h}時`;
    if (h > 0) return `${h}時${m}分`;
    return `${m}分`;
}

function getRowLayout(W) {
    const listX = 12;
    const listW = W - 24;
    const dailyLabelY = 52;
    const dailyPosterY = 64;
    const regularLabelY = dailyPosterY + POSTER_H + 6;
    const regularPosterY = regularLabelY + 12;
    return { listX, listW, dailyLabelY, dailyPosterY, regularLabelY, regularPosterY };
}

function posterRect(i, scrollX, rowY, layout) {
    return {
        x: layout.listX + i * (POSTER_W + POSTER_GAP) - scrollX,
        y: rowY,
        w: POSTER_W,
        h: POSTER_H,
    };
}

function clampScroll(scroll, count, listW) {
    const contentW = Math.max(0, count * (POSTER_W + POSTER_GAP) - POSTER_GAP);
    const maxScroll = Math.max(0, contentW - listW);
    return Math.max(0, Math.min(maxScroll, scroll));
}

function drawItemIcon(ctx, itemId, bx, by, bw, bh) {
    if (window.ScriptIcon?.drawScriptIconInBox?.(ctx, itemId, bx, by, bw, bh)) return;
    const info = window.getItemInfo?.(itemId);
    const iconID = info?.iconID ?? itemId;
    if (!window.getItemSpriteInfo) return;
    const sprite = window.getItemSpriteInfo(iconID);
    if (!sprite?.sheet?.complete) return;
    const sw = sprite.sw;
    const sh = sprite.sh;
    const scale = Math.min(bw / sw, bh / sh) * 0.9;
    const dw = sw * scale;
    const dh = sh * scale;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
        sprite.sheet, sprite.sx, sprite.sy, sw, sh,
        bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh
    );
}

function truncate(s, n) {
    const t = String(s || '');
    return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

function findZoomListing() {
    if (!state.zoomId) return null;
    const all = [...state.market.byExpiring, ...state.market.byNewest];
    return all.find((c) => c.id === state.zoomId) || state.mine.find((c) => c.id === state.zoomId) || null;
}

export async function tryOpenCommissionBoard(shop) {
    resetPlayerCommissionState();
    state.mode = 'board';
    const ok = await loadMarket(shop);
    return ok;
}

export async function tryOpenCommissionManage(shop) {
    resetPlayerCommissionState();
    state.mode = 'manage';
    const ok = await loadMine(shop);
    await loadBagForPublish();
    return ok;
}

async function loadMarket(shop) {
    const charId = shop.getPlayerCharId();
    const username = getUsername();
    if (!charId) {
        shop.showToast('❌ 未登入角色');
        return false;
    }
    try {
        const res = await fetch(
            `${API_BASE}/player-commission/market?charId=${encodeURIComponent(charId)}&username=${encodeURIComponent(username || '')}`
        );
        const data = await res.json();
        if (!data.success) {
            shop.showToast(`❌ ${data.message || '載入失敗'}`);
            return false;
        }
        if (!data.isAdventurer) {
            shop.showToast('❌ 請先註冊成為冒險者');
            return false;
        }
        state.market = {
            byExpiring: data.byExpiring || [],
            byNewest: data.byNewest || [],
            advRank: data.advRank || 1,
            isAdventurer: true,
        };
        if (typeof data.gold === 'number') shop.shopGold = data.gold;
        return true;
    } catch (e) {
        shop.showToast('❌ 連線失敗');
        return false;
    }
}

async function loadMine(shop) {
    const charId = shop.getPlayerCharId();
    const username = getUsername();
    if (!charId || !username) {
        shop.showToast('❌ 未登入角色');
        return false;
    }
    try {
        const res = await fetch(
            `${API_BASE}/player-commission/mine?username=${encodeURIComponent(username)}&charId=${encodeURIComponent(charId)}`
        );
        const data = await res.json();
        if (!data.success) {
            shop.showToast(`❌ ${data.message || '載入失敗'}`);
            return false;
        }
        state.mine = data.listings || [];
        return true;
    } catch (e) {
        shop.showToast('❌ 連線失敗');
        return false;
    }
}

async function loadBagForPublish() {
    state.bagItems = [];
    const username = getUsername();
    if (!username) return;
    try {
        const res = await fetch(`${API_BASE}/get-inventory?username=${encodeURIComponent(username)}`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        const map = new Map();
        for (const item of list) {
            const slot = Number(item.slot_id);
            if (slot < 0 || slot > 19) continue;
            const id = Number(item.item_id);
            const qty = Number(item.quantity) || 1;
            const prev = map.get(id) || 0;
            map.set(id, prev + qty);
        }
        state.bagItems = [...map.entries()].map(([itemId, qty]) => ({
            itemId,
            qty,
            name: window.getItemInfo?.(itemId)?.name || `物品${itemId}`,
        }));
    } catch (_) {}
}

function drawPoster(ctx, shop, c, r, locked) {
    shop.drawParchmentRect(r.x, r.y, r.w, r.h, 6, locked ? 0.45 : 0.78);
    ctx.fillStyle = shop.PARCH.ink;
    ctx.font = 'bold 9px "Microsoft JhengHei"';
    ctx.textAlign = 'center';
    ctx.fillText('委託', r.x + r.w / 2, r.y + 12);

    const ix = r.x + (r.w - LIST_ICON) / 2;
    const iy = r.y + 16;
    drawItemIcon(ctx, c.itemId, ix, iy, LIST_ICON, LIST_ICON);
    if (locked) {
        ctx.fillStyle = 'rgba(40,30,20,0.45)';
        ctx.fillRect(r.x + 4, r.y + 14, r.w - 8, LIST_ICON + 4);
    }

    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = '9px "Microsoft JhengHei"';
    ctx.fillText(truncate(c.itemName, 6), r.x + r.w / 2, r.y + 68);
    ctx.fillStyle = shop.PARCH.gold;
    ctx.fillText(`${c.unitPrice}G`, r.x + r.w / 2, r.y + 80);
    ctx.fillStyle = shop.PARCH.inkMuted;
    ctx.font = '8px "Microsoft JhengHei"';
    ctx.fillText(`${c.filledQty}/${c.targetQty}`, r.x + r.w / 2, r.y + 90);
    ctx.fillText(truncate(c.publisherCharName, 7), r.x + r.w / 2, r.y + 99);

    if (locked) {
        ctx.fillStyle = 'rgba(90,40,40,0.75)';
        ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, 14);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 8px "Microsoft JhengHei"';
        ctx.fillText(`需${c.requiredRankLabel}`, r.x + r.w / 2, r.y + 14);
    } else {
        ctx.fillStyle = 'rgba(60,40,20,0.55)';
        ctx.fillRect(r.x + 4, r.y + r.h - 12, r.w - 8, 10);
        ctx.fillStyle = '#f5e6c4';
        ctx.font = '7px "Microsoft JhengHei"';
        ctx.fillText(formatRemain(c.remainingMs), r.x + r.w / 2, r.y + r.h - 4);
    }
    ctx.textAlign = 'left';
}

function drawBoardRows(ctx, shop, W) {
    const layout = getRowLayout(W);
    const exp = state.market.byExpiring;
    const neu = state.market.byNewest;
    state.scrollExpiringX = clampScroll(state.scrollExpiringX, exp.length, layout.listW);
    state.scrollNewestX = clampScroll(state.scrollNewestX, neu.length, layout.listW);

    shop.drawShadowText('📋 玩家委託任務', 14, 40, shop.FONT.title, '#f8e8c8');

    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = '10px "Microsoft JhengHei"';
    ctx.fillText('【即將到期 · 剩餘時間少→左】', layout.listX, layout.dailyLabelY);
    ctx.save();
    ctx.beginPath();
    ctx.rect(layout.listX, layout.dailyPosterY, layout.listW, POSTER_H);
    ctx.clip();
    exp.forEach((c, i) => {
        const r = posterRect(i, state.scrollExpiringX, layout.dailyPosterY, layout);
        drawPoster(ctx, shop, c, r, !!c.locked);
    });
    ctx.restore();
    if (!exp.length) {
        ctx.fillStyle = shop.PARCH.inkMuted;
        ctx.font = shop.FONT.body;
        ctx.fillText('暫時未有委託', layout.listX + 8, layout.dailyPosterY + 50);
    }

    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = '10px "Microsoft JhengHei"';
    ctx.fillText('【最新發佈 · 新→左】', layout.listX, layout.regularLabelY);
    ctx.save();
    ctx.beginPath();
    ctx.rect(layout.listX, layout.regularPosterY, layout.listW, POSTER_H);
    ctx.clip();
    neu.forEach((c, i) => {
        const r = posterRect(i, state.scrollNewestX, layout.regularPosterY, layout);
        drawPoster(ctx, shop, c, r, !!c.locked);
    });
    ctx.restore();
    if (!neu.length) {
        ctx.fillStyle = shop.PARCH.inkMuted;
        ctx.font = shop.FONT.body;
        ctx.fillText('暫時未有委託', layout.listX + 8, layout.regularPosterY + 50);
    }
}

function getZoomLayout(W) {
    const cardW = 236;
    const cardH = 250;
    const cardX = (W - cardW) / 2;
    const midX = cardX + cardW / 2;
    const btnW = 28;
    const gap = 44;
    return {
        cardX,
        cardY: 18,
        cardW,
        cardH,
        midX,
        close: { x: cardX + cardW - 26, y: 22, w: 22, h: 22 },
        minus: { x: midX - gap - btnW, y: 176, w: btnW, h: 24 },
        plus: { x: midX + gap, y: 176, w: btnW, h: 24 },
        submit: { x: cardX + 28, y: 218, w: cardW - 56, h: 28 },
    };
}

function drawZoom(ctx, shop, W, H) {
    const c = findZoomListing();
    if (!c) return;
    if (state.zoomAnim < 1) state.zoomAnim = Math.min(1, state.zoomAnim + 0.12);
    ctx.fillStyle = `rgba(0,0,0,${0.45 * state.zoomAnim})`;
    ctx.fillRect(0, 0, W, H);

    const L = getZoomLayout(W);
    shop.drawParchmentRect(L.cardX, L.cardY, L.cardW, L.cardH, 10, 0.94);
    ctx.fillStyle = state.hoverBtn === 'zclose' ? 'rgba(92,58,33,0.35)' : 'rgba(92,58,33,0.12)';
    ctx.fillRect(L.close.x, L.close.y, L.close.w, L.close.h);
    ctx.fillStyle = shop.PARCH.ink;
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('×', L.close.x + L.close.w / 2, L.close.y + 16);

    shop.drawShadowText(truncate(c.itemName, 12), L.midX, L.cardY + 28, shop.FONT.menu, shop.PARCH.ink, 'center');
    drawItemIcon(ctx, c.itemId, L.midX - ZOOM_ICON / 2, L.cardY + 36, ZOOM_ICON, ZOOM_ICON);

    ctx.textAlign = 'center';
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = shop.FONT.body;
    ctx.fillText(`發佈：${c.publisherCharName}`, L.midX, L.cardY + 108);
    ctx.fillText(`進度 ${c.filledQty}/${c.targetQty} · 單價 ${c.unitPrice}G`, L.midX, L.cardY + 126);
    ctx.fillText(`持有 ${c.ownedQty ?? 0} · 剩 ${formatRemain(c.remainingMs)}`, L.midX, L.cardY + 144);

    const maxQty = Math.max(0, Math.min(c.remainingQty, c.ownedQty || 0));
    if (state.contributeQty > maxQty) state.contributeQty = Math.max(1, maxQty);
    if (maxQty < 1) state.contributeQty = 1;

    const can = !c.locked && !c.isOwn && maxQty > 0 && !state.busy;
    ctx.fillStyle = shop.PARCH.inkMuted;
    ctx.fillText('繳交數量', L.midX, L.cardY + 166);
    for (const [btn, label, key] of [
        [L.minus, '-', 'zminus'],
        [L.plus, '+', 'zplus'],
    ]) {
        ctx.fillStyle = state.hoverBtn === key ? 'rgba(92,58,33,0.28)' : 'rgba(92,58,33,0.12)';
        ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
        ctx.strokeStyle = shop.PARCH.inkSoft;
        ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
        ctx.fillStyle = shop.PARCH.ink;
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(label, btn.x + btn.w / 2, btn.y + 17);
    }
    ctx.fillStyle = shop.PARCH.ink;
    ctx.font = shop.FONT.gold;
    ctx.textAlign = 'center';
    ctx.fillText(String(state.contributeQty), L.midX, L.cardY + 194);

    const pay = state.contributeQty * c.unitPrice;
    ctx.fillStyle = can ? (state.hoverBtn === 'zsubmit' ? '#8a6f48' : '#5c3a21') : '#a09080';
    ctx.fillRect(L.submit.x, L.submit.y, L.submit.w, L.submit.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = shop.FONT.btn;
    ctx.textAlign = 'center';
    let label = `繳交（+${pay}G）`;
    if (c.isOwn) label = '自己的委託';
    else if (c.locked) label = `需${c.requiredRankLabel}`;
    else if (maxQty < 1) label = '物品不足';
    ctx.fillText(label, L.submit.x + L.submit.w / 2, L.submit.y + 19);
    ctx.textAlign = 'left';
}

function manageSlotRect(i) {
    return { x: 16, y: 48 + i * 52, w: 288, h: 46 };
}

function getManageButtons() {
    return {
        publish: { x: 100, y: 214, w: 120, h: 28 },
    };
}

function drawManage(ctx, shop, W) {
    shop.drawShadowText('📦 委託管理', 14, 40, shop.FONT.title, '#f8e8c8');
    shop.drawParchmentRect(12, 44, 296, 162, 8, 0.7);
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = '10px "Microsoft JhengHei"';
    ctx.fillText(`進行中 ${state.mine.length}/${MAX_SLOTS}（完成後請領取物品）`, 18, 58);

    for (let i = 0; i < MAX_SLOTS; i++) {
        const r = manageSlotRect(i);
        const c = state.mine[i];
        shop.drawParchmentRect(r.x, r.y, r.w, r.h, 6, c ? 0.85 : 0.4);
        if (!c) {
            ctx.fillStyle = shop.PARCH.inkMuted;
            ctx.font = shop.FONT.hint;
            ctx.fillText('空位', r.x + 12, r.y + 28);
            continue;
        }
        drawItemIcon(ctx, c.itemId, r.x + 8, r.y + 6, 34, 34);
        ctx.fillStyle = shop.PARCH.ink;
        ctx.font = shop.FONT.body;
        ctx.fillText(truncate(c.itemName, 10), r.x + 48, r.y + 16);
        const statusText = c.status === 'filled'
            ? 'COMPLETE · 可領取'
            : `進度 ${c.filledQty}/${c.targetQty} · 剩${formatRemain(c.remainingMs)}`;
        ctx.fillStyle = c.status === 'filled' ? '#2e7d32' : shop.PARCH.inkMuted;
        ctx.font = '10px "Microsoft JhengHei"';
        ctx.fillText(statusText, r.x + 48, r.y + 32);

        if (c.status === 'filled') {
            const claim = { x: r.x + r.w - 70, y: r.y + 10, w: 58, h: 26 };
            ctx.fillStyle = state.hoverBtn === `claim_${c.id}` ? '#8a6f48' : '#5c3a21';
            ctx.fillRect(claim.x, claim.y, claim.w, claim.h);
            ctx.fillStyle = '#f5e6c4';
            ctx.font = shop.FONT.btn;
            ctx.textAlign = 'center';
            ctx.fillText('領取', claim.x + 29, claim.y + 18);
            ctx.textAlign = 'left';
        } else if (c.status === 'active') {
            const cancel = { x: r.x + r.w - 70, y: r.y + 10, w: 58, h: 26 };
            ctx.fillStyle = state.hoverBtn === `cancel_${c.id}` ? 'rgba(140,60,40,0.35)' : 'rgba(92,58,33,0.12)';
            ctx.fillRect(cancel.x, cancel.y, cancel.w, cancel.h);
            ctx.strokeStyle = shop.PARCH.inkSoft;
            ctx.strokeRect(cancel.x, cancel.y, cancel.w, cancel.h);
            ctx.fillStyle = shop.PARCH.ink;
            ctx.font = shop.FONT.btn;
            ctx.textAlign = 'center';
            ctx.fillText('取消', cancel.x + 29, cancel.y + 18);
            ctx.textAlign = 'left';
        }
    }

    const pub = getManageButtons().publish;
    const canPub = state.mine.length < MAX_SLOTS;
    ctx.fillStyle = canPub
        ? (state.hoverBtn === 'publish' ? '#8a6f48' : '#5c3a21')
        : '#a09080';
    ctx.fillRect(pub.x, pub.y, pub.w, pub.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = shop.FONT.btn;
    ctx.textAlign = 'center';
    ctx.fillText(canPub ? '發佈委託' : '欄位已滿', pub.x + pub.w / 2, pub.y + 19);
    ctx.textAlign = 'left';

    ctx.fillStyle = shop.PARCH.inkMuted;
    ctx.font = shop.FONT.hint;
    ctx.fillText('發佈：按金＝數量×單價，另收 10% 手續費（唔退）', 16, 260);
}

function drawPublishDialog(ctx, shop, W, H) {
    const ps = state.pendingPublish;
    if (!ps) return;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, W, H);
    const d = PUBLISH_DIALOG;
    shop.drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.95);
    shop.drawShadowText(ps.step === 1 ? '發佈委託' : '確認發佈', d.x + d.w / 2, d.y + 22, shop.FONT.menu, shop.PARCH.ink, 'center');

    if (ps.step === 1) {
        ctx.fillStyle = shop.PARCH.inkSoft;
        ctx.font = shop.FONT.body;
        ctx.textAlign = 'center';
        ctx.fillText(truncate(ps.name, 14), d.x + d.w / 2, d.y + 44);
        drawItemIcon(ctx, ps.itemId, d.x + d.w / 2 - 22, d.y + 50, 44, 44);

        const drawAdj = (y, label, value, key, { editable = false } = {}) => {
            ctx.fillStyle = shop.PARCH.inkMuted;
            ctx.font = shop.FONT.hint;
            ctx.textAlign = 'left';
            ctx.fillText(label, d.x + 16, y + 16);
            const minus = { x: d.x + 100, y, w: 28, h: 24 };
            const plus = { x: d.x + 210, y, w: 28, h: 24 };
            const valueHit = { x: d.x + 132, y: y - 1, w: 74, h: 26 };
            for (const [btn, t, k] of [[minus, '-', `${key}m`], [plus, '+', `${key}p`]]) {
                ctx.fillStyle = state.hoverBtn === k ? 'rgba(92,58,33,0.28)' : 'rgba(92,58,33,0.12)';
                ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
                ctx.strokeStyle = shop.PARCH.inkSoft;
                ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
                ctx.fillStyle = shop.PARCH.ink;
                ctx.font = 'bold 14px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(t, btn.x + 14, btn.y + 16);
            }
            if (editable) {
                ctx.fillStyle = state.hoverBtn === `${key}v`
                    ? 'rgba(92,58,33,0.28)'
                    : 'rgba(245,230,196,0.75)';
                ctx.fillRect(valueHit.x, valueHit.y, valueHit.w, valueHit.h);
                ctx.strokeStyle = shop.PARCH.inkSoft;
                ctx.strokeRect(valueHit.x + 0.5, valueHit.y + 0.5, valueHit.w - 1, valueHit.h - 1);
            }
            ctx.fillStyle = shop.PARCH.ink;
            ctx.font = shop.FONT.gold;
            ctx.textAlign = 'center';
            ctx.fillText(String(value), valueHit.x + valueHit.w / 2, y + 17);
            return { minus, plus, valueHit };
        };
        ps._qtyBtns = drawAdj(d.y + 104, '數量', ps.targetQty, 'pq', { editable: true });
        ps._priceBtns = drawAdj(d.y + 134, '單價G', ps.unitPrice, 'pp', { editable: true });
        ps._rankBtns = drawAdj(d.y + 164, '等級', ps.requiredRank === 0 ? '無' : (ADVENTURE_RANK_LABELS[ps.requiredRank - 1] || ''), 'pr');

        const escrow = ps.targetQty * ps.unitPrice;
        const fee = feeFor(escrow);
        ctx.fillStyle = shop.PARCH.gold;
        ctx.font = shop.FONT.body;
        ctx.textAlign = 'center';
        ctx.fillText(`按金 ${escrow}G + 手續費 ${fee}G = ${escrow + fee}G`, d.x + d.w / 2, d.y + 206);
    } else {
        const escrow = ps.targetQty * ps.unitPrice;
        const fee = feeFor(escrow);
        ctx.fillStyle = shop.PARCH.inkSoft;
        ctx.font = shop.FONT.body;
        ctx.textAlign = 'center';
        ctx.fillText(truncate(ps.name, 14), d.x + d.w / 2, d.y + 56);
        ctx.fillText(`收集 ${ps.targetQty} × ${ps.unitPrice}G`, d.x + d.w / 2, d.y + 80);
        ctx.fillText(`可見：${ps.requiredRank === 0 ? '無限制' : `${ADVENTURE_RANK_LABELS[ps.requiredRank - 1]}級以上`}`, d.x + d.w / 2, d.y + 104);
        ctx.fillStyle = shop.PARCH.gold;
        ctx.fillText(`合計扣除 ${escrow + fee}G（手續費唔退）`, d.x + d.w / 2, d.y + 132);
        ctx.fillStyle = shop.PARCH.inkMuted;
        ctx.fillText(`持有 ${shop.shopGold}G · 維持 7 日`, d.x + d.w / 2, d.y + 156);
    }

    const confirm = { x: d.x + 28, y: d.y + d.h - 40, w: 100, h: 28 };
    const cancel = { x: d.x + d.w - 128, y: d.y + d.h - 40, w: 100, h: 28 };
    ps._confirm = confirm;
    ps._cancel = cancel;
    ctx.fillStyle = state.hoverBtn === 'pconfirm' ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(confirm.x, confirm.y, confirm.w, confirm.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = shop.FONT.btn;
    ctx.textAlign = 'center';
    ctx.fillText(ps.step === 1 ? '下一步' : '確認發佈', confirm.x + 50, confirm.y + 19);
    ctx.fillStyle = state.hoverBtn === 'pcancel' ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
    ctx.fillRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.strokeStyle = shop.PARCH.inkSoft;
    ctx.strokeRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.fillStyle = shop.PARCH.ink;
    ctx.fillText(ps.step === 1 ? '取消' : '返回', cancel.x + 50, cancel.y + 19);
    ctx.textAlign = 'left';
}

function drawActionDialog(ctx, shop, W, H) {
    const pa = state.pendingAction;
    if (!pa) return;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, W, H);
    const d = CONFIRM_DIALOG;
    shop.drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.94);
    ctx.fillStyle = shop.PARCH.ink;
    ctx.font = shop.FONT.menu;
    ctx.textAlign = 'center';
    const isClaim = pa.kind === 'claim';
    ctx.fillText(isClaim ? '領取收集物品？' : '取消委託？', d.x + d.w / 2, d.y + 28);
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = shop.FONT.body;
    ctx.fillText(truncate(pa.name, 14), d.x + d.w / 2, d.y + 56);
    if (isClaim) {
        ctx.fillText(`將領取 ${pa.filledQty} 件`, d.x + d.w / 2, d.y + 84);
    } else {
        ctx.fillText(`退回剩餘按金 ${pa.escrowRemaining}G`, d.x + d.w / 2, d.y + 78);
        ctx.fillText(`取回已收集 ${pa.filledQty} 件（手續費唔退）`, d.x + d.w / 2, d.y + 98);
    }
    const confirm = { x: d.x + 28, y: d.y + d.h - 40, w: 92, h: 28 };
    const cancel = { x: d.x + d.w - 120, y: d.y + d.h - 40, w: 92, h: 28 };
    pa._confirm = confirm;
    pa._cancel = cancel;
    ctx.fillStyle = state.hoverBtn === 'aconfirm' ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(confirm.x, confirm.y, confirm.w, confirm.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = shop.FONT.btn;
    ctx.fillText('確認', confirm.x + 46, confirm.y + 19);
    ctx.fillStyle = state.hoverBtn === 'acancel' ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
    ctx.fillRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.strokeStyle = shop.PARCH.inkSoft;
    ctx.strokeRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.fillStyle = shop.PARCH.ink;
    ctx.fillText('返回', cancel.x + 46, cancel.y + 19);
    ctx.textAlign = 'left';
}

function drawPickItemOverlay(ctx, shop, W, H) {
    const ps = state.pendingPublish;
    if (!ps || ps.phase !== 'pick') return;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, W, H);
    shop.drawParchmentRect(20, 40, 280, 230, 10, 0.95);
    shop.drawShadowText('選擇樣板物品', 160, 62, shop.FONT.menu, shop.PARCH.ink, 'center');
    const items = state.bagItems.slice(0, 12);
    items.forEach((it, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const r = { x: 36 + col * 64, y: 78 + row * 54, w: 56, h: 48 };
        shop.drawParchmentRect(r.x, r.y, r.w, r.h, 4, state.hoverBtn === `pick_${it.itemId}` ? 0.9 : 0.65);
        drawItemIcon(ctx, it.itemId, r.x + 10, r.y + 2, 36, 36);
        ctx.fillStyle = shop.PARCH.ink;
        ctx.font = '8px "Microsoft JhengHei"';
        ctx.textAlign = 'center';
        ctx.fillText(`×${it.qty}`, r.x + 28, r.y + 44);
    });
    if (!items.length) {
        ctx.fillStyle = shop.PARCH.inkMuted;
        ctx.font = shop.FONT.body;
        ctx.textAlign = 'center';
        ctx.fillText('背包沒有可發佈的物品', 160, 160);
    }
    const cancel = { x: 110, y: 242, w: 100, h: 24 };
    ctx.fillStyle = state.hoverBtn === 'pick_cancel' ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
    ctx.fillRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.strokeStyle = shop.PARCH.inkSoft;
    ctx.strokeRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.fillStyle = shop.PARCH.ink;
    ctx.font = shop.FONT.btn;
    ctx.fillText('取消', 160, 259);
    ctx.textAlign = 'left';
    state._pickCancel = cancel;
    state._pickItems = items.map((it, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        return { ...it, rect: { x: 36 + col * 64, y: 78 + row * 54, w: 56, h: 48 } };
    });
}

export function drawPlayerCommissionView(ctx, shop, W, H) {
    if (state.mode === 'board') drawBoardRows(ctx, shop, W);
    else drawManage(ctx, shop, W);

    if (state.zoomId) drawZoom(ctx, shop, W, H);
    if (state.pendingPublish?.phase === 'pick') drawPickItemOverlay(ctx, shop, W, H);
    else if (state.pendingPublish) drawPublishDialog(ctx, shop, W, H);
    if (state.pendingAction) drawActionDialog(ctx, shop, W, H);
}

function hitTestBoard(px, py, W) {
    const layout = getRowLayout(W);
    for (let i = 0; i < state.market.byExpiring.length; i++) {
        const r = posterRect(i, state.scrollExpiringX, layout.dailyPosterY, layout);
        if (px >= layout.listX && px <= layout.listX + layout.listW && shopInRect(px, py, r)) {
            return { row: 'expiring', index: i, id: state.market.byExpiring[i].id };
        }
    }
    for (let i = 0; i < state.market.byNewest.length; i++) {
        const r = posterRect(i, state.scrollNewestX, layout.regularPosterY, layout);
        if (px >= layout.listX && px <= layout.listX + layout.listW && shopInRect(px, py, r)) {
            return { row: 'newest', index: i, id: state.market.byNewest[i].id };
        }
    }
    return null;
}

function shopInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function updatePlayerCommissionHover(px, py, shop, W, H) {
    state.hoverHit = null;
    state.hoverBtn = null;
    if (state.pendingAction) {
        if (shopInRect(px, py, state.pendingAction._confirm || {})) state.hoverBtn = 'aconfirm';
        else if (shopInRect(px, py, state.pendingAction._cancel || {})) state.hoverBtn = 'acancel';
        return;
    }
    if (state.pendingPublish?.phase === 'pick') {
        for (const it of state._pickItems || []) {
            if (shopInRect(px, py, it.rect)) state.hoverBtn = `pick_${it.itemId}`;
        }
        if (shopInRect(px, py, state._pickCancel || {})) state.hoverBtn = 'pick_cancel';
        return;
    }
    if (state.pendingPublish) {
        const ps = state.pendingPublish;
        if (shopInRect(px, py, ps._confirm || {})) state.hoverBtn = 'pconfirm';
        else if (shopInRect(px, py, ps._cancel || {})) state.hoverBtn = 'pcancel';
        else if (ps.step === 1) {
            if (shopInRect(px, py, ps._qtyBtns?.minus || {})) state.hoverBtn = 'pqm';
            else if (shopInRect(px, py, ps._qtyBtns?.plus || {})) state.hoverBtn = 'pqp';
            else if (shopInRect(px, py, ps._qtyBtns?.valueHit || {})) state.hoverBtn = 'pqv';
            else if (shopInRect(px, py, ps._priceBtns?.minus || {})) state.hoverBtn = 'ppm';
            else if (shopInRect(px, py, ps._priceBtns?.plus || {})) state.hoverBtn = 'ppp';
            else if (shopInRect(px, py, ps._priceBtns?.valueHit || {})) state.hoverBtn = 'ppv';
            else if (shopInRect(px, py, ps._rankBtns?.minus || {})) state.hoverBtn = 'prm';
            else if (shopInRect(px, py, ps._rankBtns?.plus || {})) state.hoverBtn = 'prp';
        }
        return;
    }
    if (state.zoomId) {
        const L = getZoomLayout(W);
        if (shopInRect(px, py, L.close)) state.hoverBtn = 'zclose';
        else if (shopInRect(px, py, L.minus)) state.hoverBtn = 'zminus';
        else if (shopInRect(px, py, L.plus)) state.hoverBtn = 'zplus';
        else if (shopInRect(px, py, L.submit)) state.hoverBtn = 'zsubmit';
        return;
    }
    if (state.mode === 'board') {
        state.hoverHit = hitTestBoard(px, py, W);
    } else {
        if (shopInRect(px, py, getManageButtons().publish)) state.hoverBtn = 'publish';
        for (const c of state.mine) {
            const idx = state.mine.indexOf(c);
            const r = manageSlotRect(idx);
            if (c.status === 'filled') {
                const claim = { x: r.x + r.w - 70, y: r.y + 10, w: 58, h: 26 };
                if (shopInRect(px, py, claim)) state.hoverBtn = `claim_${c.id}`;
            } else if (c.status === 'active') {
                const cancel = { x: r.x + r.w - 70, y: r.y + 10, w: 58, h: 26 };
                if (shopInRect(px, py, cancel)) state.hoverBtn = `cancel_${c.id}`;
            }
        }
    }
}

async function executeContribute(shop) {
    const c = findZoomListing();
    if (!c || state.busy) return;
    const username = getUsername();
    const charId = shop.getPlayerCharId();
    state.busy = true;
    try {
        const res = await fetch(`${API_BASE}/player-commission/contribute`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username, charId, commissionId: c.id, qty: state.contributeQty,
            }),
        });
        const data = await res.json();
        if (!data.success) {
            shop.playDeclineSound();
            shop.showToast(`❌ ${data.message || '繳交失敗'}`);
            return;
        }
        shop.playCoinSound();
        if (typeof data.gold === 'number') shop.shopGold = data.gold;
        shop.showToast(`✅ 繳交成功 +${data.payout}G`);
        closePlayerCommissionZoom();
        await loadMarket(shop);
    } catch (_) {
        shop.playDeclineSound();
        shop.showToast('❌ 連線失敗');
    } finally {
        state.busy = false;
    }
}

async function executePublish(shop) {
    const ps = state.pendingPublish;
    if (!ps || state.busy) return;
    const username = getUsername();
    const charId = shop.getPlayerCharId();
    state.busy = true;
    try {
        const res = await fetch(`${API_BASE}/player-commission/publish`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username,
                charId,
                itemId: ps.itemId,
                targetQty: ps.targetQty,
                unitPrice: ps.unitPrice,
                requiredRank: ps.requiredRank,
            }),
        });
        const data = await res.json();
        if (!data.success) {
            shop.playDeclineSound();
            shop.showToast(`❌ ${data.message || '發佈失敗'}`);
            return;
        }
        shop.playCoinSound();
        if (typeof data.gold === 'number') shop.shopGold = data.gold;
        shop.showToast(`✅ 已發佈（-${(data.escrow || 0) + (data.fee || 0)}G）`);
        state.pendingPublish = null;
        await loadMine(shop);
    } catch (_) {
        shop.playDeclineSound();
        shop.showToast('❌ 連線失敗');
    } finally {
        state.busy = false;
    }
}

async function executeAction(shop) {
    const pa = state.pendingAction;
    if (!pa || state.busy) return;
    const username = getUsername();
    const charId = shop.getPlayerCharId();
    state.busy = true;
    try {
        const url = pa.kind === 'claim'
            ? `${API_BASE}/player-commission/claim`
            : `${API_BASE}/player-commission/cancel`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, charId, commissionId: pa.id }),
        });
        const data = await res.json();
        if (!data.success) {
            shop.playDeclineSound();
            shop.showToast(`❌ ${data.message || '操作失敗'}`);
            return;
        }
        shop.playCoinSound();
        if (typeof data.gold === 'number') shop.shopGold = data.gold;
        shop.showToast(pa.kind === 'claim' ? '✅ 已領取物品' : '✅ 已取消委託');
        state.pendingAction = null;
        await loadMine(shop);
        if (document.getElementById('book-overlay')?.classList.contains('active')
            && typeof window.BookSystem?.renderInventoryPage === 'function') {
            await window.BookSystem.renderInventoryPage();
        }
    } catch (_) {
        shop.playDeclineSound();
        shop.showToast('❌ 連線失敗');
    } finally {
        state.busy = false;
    }
}

export function handlePlayerCommissionPointerDown(px, py, shop, W, H) {
    updatePlayerCommissionHover(px, py, shop, W, H);

    if (state.pendingAction) {
        if (state.hoverBtn === 'aconfirm') executeAction(shop);
        else if (state.hoverBtn === 'acancel') state.pendingAction = null;
        return true;
    }
    if (state.pendingPublish?.phase === 'pick') {
        if (state.hoverBtn === 'pick_cancel') {
            state.pendingPublish = null;
            return true;
        }
        const hit = (state._pickItems || []).find((it) => state.hoverBtn === `pick_${it.itemId}`);
        if (hit) {
            state.pendingPublish = {
                phase: 'form',
                step: 1,
                itemId: hit.itemId,
                name: hit.name,
                targetQty: 10,
                unitPrice: Math.max(1, Number(window.getItemInfo?.(hit.itemId)?.price) || 10),
                requiredRank: 0,
            };
        }
        return true;
    }
    if (state.pendingPublish) {
        const ps = state.pendingPublish;
        if (ps.step === 1) {
            const canvas = shop.canvas || document.getElementById('adventureShopCanvas');
            if (handleQtyPointerDown(px, py, shopInRect, {
                canvas,
                minus: ps._qtyBtns?.minus,
                plus: ps._qtyBtns?.plus,
                qtyHit: ps._qtyBtns?.valueHit,
                getQty: () => ps.targetQty,
                setQty: (q) => { ps.targetQty = q; },
                getMaxQty: () => MAX_QTY,
            })) return true;
            if (handleQtyPointerDown(px, py, shopInRect, {
                canvas,
                minus: ps._priceBtns?.minus,
                plus: ps._priceBtns?.plus,
                qtyHit: ps._priceBtns?.valueHit,
                getQty: () => ps.unitPrice,
                setQty: (p) => { ps.unitPrice = p; },
                getMaxQty: () => 999999,
            })) return true;
            if (state.hoverBtn === 'prm') ps.requiredRank = Math.max(0, ps.requiredRank - 1);
            else if (state.hoverBtn === 'prp') ps.requiredRank = Math.min(8, ps.requiredRank + 1);
        } else {
            commitShopQtyInput();
        }
        if (state.hoverBtn === 'pconfirm') {
            commitShopQtyInput();
            if (ps.step === 1) {
                const escrow = ps.targetQty * ps.unitPrice;
                const fee = feeFor(escrow);
                if (shop.shopGold < escrow + fee) {
                    shop.playDeclineSound();
                    shop.showToast(`❌ 金幣不足（需 ${escrow + fee}G）`);
                } else {
                    hideShopQtyInput();
                    ps.step = 2;
                }
            } else {
                executePublish(shop);
            }
        } else if (state.hoverBtn === 'pcancel') {
            if (ps.step === 2) {
                ps.step = 1;
            } else {
                hideShopQtyInput();
                state.pendingPublish = null;
            }
        }
        return true;
    }
    if (state.zoomId) {
        const L = getZoomLayout(W);
        const c = findZoomListing();
        const maxQty = Math.max(0, Math.min(c?.remainingQty || 0, c?.ownedQty || 0));
        if (state.hoverBtn === 'zclose') closePlayerCommissionZoom();
        else if (state.hoverBtn === 'zminus') state.contributeQty = Math.max(1, state.contributeQty - 1);
        else if (state.hoverBtn === 'zplus') state.contributeQty = Math.min(Math.max(1, maxQty), state.contributeQty + 1);
        else if (state.hoverBtn === 'zsubmit') {
            if (c && !c.locked && !c.isOwn && maxQty > 0) executeContribute(shop);
            else shop.playDeclineSound();
        }
        return true;
    }

    if (state.mode === 'board') {
        const hit = hitTestBoard(px, py, W);
        if (hit) {
            state.zoomId = hit.id;
            state.zoomAnim = 0;
            state.contributeQty = 1;
            return true;
        }
        return false;
    }

    // manage
    if (state.hoverBtn === 'publish') {
        if (state.mine.length >= MAX_SLOTS) {
            shop.playDeclineSound();
            shop.showToast(`❌ 最多 ${MAX_SLOTS} 項委託`);
        } else {
            loadBagForPublish().then(() => {
                state.pendingPublish = { phase: 'pick' };
            });
        }
        return true;
    }
    for (const c of state.mine) {
        if (state.hoverBtn === `claim_${c.id}`) {
            state.pendingAction = {
                kind: 'claim',
                id: c.id,
                name: c.itemName,
                filledQty: c.filledQty,
            };
            return true;
        }
        if (state.hoverBtn === `cancel_${c.id}`) {
            state.pendingAction = {
                kind: 'cancel',
                id: c.id,
                name: c.itemName,
                filledQty: c.filledQty,
                escrowRemaining: c.escrowRemaining,
            };
            return true;
        }
    }
    return false;
}

export function playerCommissionWheel(deltaY, W, py) {
    if (state.mode !== 'board' || state.zoomId || state.pendingPublish || state.pendingAction) return;
    const layout = getRowLayout(W);
    if (py >= layout.dailyPosterY && py <= layout.dailyPosterY + POSTER_H) {
        state.scrollExpiringX = clampScroll(
            state.scrollExpiringX + deltaY * 0.5,
            state.market.byExpiring.length,
            layout.listW
        );
    } else if (py >= layout.regularPosterY && py <= layout.regularPosterY + POSTER_H) {
        state.scrollNewestX = clampScroll(
            state.scrollNewestX + deltaY * 0.5,
            state.market.byNewest.length,
            layout.listW
        );
    }
}

export function playerCommissionPointerDownScroll(px, py, W) {
    if (state.mode !== 'board' || state.zoomId) return false;
    const layout = getRowLayout(W);
    if (py >= layout.dailyPosterY && py <= layout.dailyPosterY + POSTER_H) {
        state.touchScroll = {
            active: true, row: 'expiring', startX: px,
            startOffset: state.scrollExpiringX, moved: false,
        };
        return true;
    }
    if (py >= layout.regularPosterY && py <= layout.regularPosterY + POSTER_H) {
        state.touchScroll = {
            active: true, row: 'newest', startX: px,
            startOffset: state.scrollNewestX, moved: false,
        };
        return true;
    }
    return false;
}

export function playerCommissionPointerMoveScroll(px, W) {
    const ts = state.touchScroll;
    if (!ts.active) return;
    const layout = getRowLayout(W);
    const dx = ts.startX - px;
    if (Math.abs(dx) > 4) ts.moved = true;
    if (ts.row === 'expiring') {
        state.scrollExpiringX = clampScroll(
            ts.startOffset + dx, state.market.byExpiring.length, layout.listW
        );
    } else {
        state.scrollNewestX = clampScroll(
            ts.startOffset + dx, state.market.byNewest.length, layout.listW
        );
    }
}

export function playerCommissionPointerUpScroll() {
    const moved = state.touchScroll.moved;
    state.touchScroll.active = false;
    return moved;
}
