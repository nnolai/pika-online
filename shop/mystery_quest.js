// shop/mystery_quest.js — 冒險者旅館「神秘任務」：神秘的女巫
import { ensureWitchSprites, drawWitchIdleInBox } from '../character/witch_sprite.js';

export const MYSTERY_QUEST_REVISION = 1;

const API_BASE = 'https://molai.mycloudnas.com:3001';
const COST_ITEM_ID = 11;
const REWARD_ITEM_ID = 48;

let bridge = null;
let status = { ownedCost: 0, ownedReward: 0, loading: false, pending: false };
let hoverBtn = null;

function getUsername() {
    if (window.player?.username) return window.player.username;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').username || null;
    } catch {
        return null;
    }
}

function getCharId() {
    return window.player?.charId || window.player?.id || null;
}

async function refreshStatus() {
    status.loading = true;
    try {
        const username = getUsername();
        if (!username) {
            status.ownedCost = 0;
            status.ownedReward = 0;
            return;
        }
        const res = await fetch(`${API_BASE}/get-inventory?username=${encodeURIComponent(username)}`);
        const items = await res.json();
        if (!Array.isArray(items)) {
            status.ownedCost = 0;
            status.ownedReward = 0;
            return;
        }
        let cost = 0;
        let reward = 0;
        for (const it of items) {
            const id = Number(it.item_id ?? it.itemId ?? it.id);
            const qty = Number(it.quantity ?? it.qty ?? 1) || 1;
            if (id === COST_ITEM_ID) cost += qty;
            if (id === REWARD_ITEM_ID) reward += qty;
        }
        status.ownedCost = cost;
        status.ownedReward = reward;
    } catch (e) {
        console.warn('[mystery_quest] refresh', e);
    } finally {
        status.loading = false;
    }
}

export async function tryOpenMysteryQuest(shopBridge) {
    bridge = shopBridge;
    await ensureWitchSprites('cyan');
    await refreshStatus();
    return true;
}

export function closeMysteryQuest() {
    hoverBtn = null;
}

function posterRect(canvasW, canvasH) {
    const w = Math.min(280, canvasW - 24);
    const h = 220;
    return { x: (canvasW - w) / 2, y: 56, w, h };
}

function exchangeBtnRect(pr) {
    return { x: pr.x + 24, y: pr.y + pr.h - 44, w: pr.w - 48, h: 32 };
}

export function drawMysteryQuestView(ctx, canvas) {
    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = 'rgba(12,16,24,0.92)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#7ec8e8';
    ctx.font = 'bold 16px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('神秘任務', W / 2, 28);
    ctx.fillStyle = '#96a3b5';
    ctx.font = '12px "Microsoft JhengHei", sans-serif';
    ctx.fillText('神秘的女巫', W / 2, 46);

    const pr = posterRect(W, H);
    // 羊皮紙
    ctx.fillStyle = '#2a3344';
    ctx.strokeStyle = '#5a7a98';
    ctx.lineWidth = 2;
    roundRect(ctx, pr.x, pr.y, pr.w, pr.h, 10);
    ctx.fill();
    ctx.stroke();

    // 封面：model04 cyan idle
    const cover = 96;
    const cx = pr.x + (pr.w - cover) / 2;
    const cy = pr.y + 18;
    ctx.fillStyle = '#0a1020';
    ctx.fillRect(cx - 4, cy - 4, cover + 8, cover + 8);
    if (!drawWitchIdleInBox(ctx, cx, cy, cover)) {
        ctx.fillStyle = '#485868';
        ctx.fillRect(cx, cy, cover, cover);
    }

    ctx.fillStyle = '#e8edf4';
    ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('神秘的女巫', pr.x + pr.w / 2, cy + cover + 20);

    ctx.fillStyle = '#aab6c8';
    ctx.font = '11px "Microsoft JhengHei", sans-serif';
    ctx.fillText('代價：地下城20層通行証 ×1', pr.x + pr.w / 2, cy + cover + 38);
    ctx.fillText(`持有：${status.ownedCost}　女巫証：${status.ownedReward}`, pr.x + pr.w / 2, cy + cover + 54);
    ctx.fillText('換取一次性通行証 → map011', pr.x + pr.w / 2, cy + cover + 70);

    const btn = exchangeBtnRect(pr);
    const can = status.ownedCost >= 1 && !status.pending;
    ctx.fillStyle = can ? (hoverBtn === 'ex' ? '#1e5a50' : '#1a4a44') : '#333842';
    ctx.strokeStyle = can ? '#6ec4b8' : '#555';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = can ? '#d7fff8' : '#888';
    ctx.font = 'bold 12px "Microsoft JhengHei", sans-serif';
    ctx.fillText(status.pending ? '交換中…' : '提交換取通行証', btn.x + btn.w / 2, btn.y + btn.h / 2 + 4);

    ctx.fillStyle = '#7a8799';
    ctx.font = '11px "Microsoft JhengHei", sans-serif';
    ctx.fillText('點空白處返回', W / 2, H - 14);
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

export function hitTestMysteryQuest(px, py, canvas) {
    const pr = posterRect(canvas.width, canvas.height);
    const btn = exchangeBtnRect(pr);
    if (px >= btn.x && px <= btn.x + btn.w && py >= btn.y && py <= btn.y + btn.h) {
        return 'ex';
    }
    return null;
}

export function onMysteryQuestMove(px, py, canvas) {
    hoverBtn = hitTestMysteryQuest(px, py, canvas);
}

export async function onMysteryQuestClick(px, py, canvas) {
    const hit = hitTestMysteryQuest(px, py, canvas);
    if (hit === 'ex') {
        await doExchange();
        return true;
    }
    return false;
}

async function doExchange() {
    if (status.pending) return;
    if (status.ownedCost < 1) {
        bridge?.showToast?.('需要 1 張地下城20層通行証');
        return;
    }
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) {
        bridge?.showToast?.('請先登入');
        return;
    }
    status.pending = true;
    try {
        const res = await fetch(`${API_BASE}/mystery-quest-exchange`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, username }),
        });
        const data = await res.json();
        if (!data.success) {
            bridge?.showToast?.(data.message || '交換失敗');
            return;
        }
        bridge?.showToast?.(data.message || '已換取女巫通行証');
        bridge?.playOkSound?.();
        if (typeof window.refreshPlayerInventory === 'function') {
            await window.refreshPlayerInventory();
        }
        await refreshStatus();
        bridge?.loadShopGold?.();
    } catch (e) {
        bridge?.showToast?.('網路錯誤');
        console.error(e);
    } finally {
        status.pending = false;
    }
}
