// shop/bank_shop.js — 村落銀行（寄存物品 40 / 寵物 10）

import { animateMode7Zoom, getMode7ZoomFactor } from '../modules/rendering.js';
import { player, snapPlayerToGrid } from '../modules/player.js';
import { sendPlayerState } from '../modules/network.js';
import { drawShopScene, fillShopFallback } from './shop_bg.js';
import { isAnyShopBlocking } from './trade_shop_mutex.js';
import { drawShopGoldBadge, getShopFooterHint } from './shop_ui_shared.js';
import { drawPetStaticFrame, getPetIdleImage } from '../pet/pet_renderer.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const W = 320;
const H = 320;
const ENTRY_ZOOM = 0.32;
const EXIT_GRID_Y = 12;
const ITEM_SLOTS = 40;
const PET_SLOTS = 10;
const INV_SLOTS = 20;
const DEPOSIT_FEE = 1;
const UNLOCK_FEE = 500;

const VIEW = { UNLOCK: 'unlock', ITEMS: 'items', PETS: 'pets' };

const UNLOCK_LINES = [
    '歡迎光臨村落銀行。',
    '開通銀行服務後，可以寄存最多 40 格物品，同 10 個寵物位置。',
    '每次存入一件物品或一隻寵物，收取手續費 1G；拎返唔另收費。',
    '首次開通帳戶需收費 500G，確認開通嗎？',
];

const PARCH = {
    ink: '#2b1a0a',
    inkSoft: '#5c3a21',
    inkMuted: '#70543e',
    gold: '#b15b00',
    hover: 'rgba(92, 58, 33, 0.18)',
};

const FONT = {
    title: 'bold 14px "Microsoft JhengHei"',
    menu: 'bold 13px "Microsoft JhengHei"',
    body: '12px "Microsoft JhengHei"',
    gold: 'bold 14px Georgia',
    btn: 'bold 12px "Microsoft JhengHei"',
    hint: '11px "Microsoft JhengHei"',
};

const GOLD_BADGE = { x: 218, y: 8, w: 94, h: 28, r: 6 };
const UNLOCK_DIALOG = { x: 18, y: 36, w: 284, h: 230, r: 10 };
const CONFIRM_DIALOG = { x: 36, y: 78, w: 248, h: 150, r: 10 };

let canvas = null;
let ctx = null;
let visible = false;
let bgImage = null;
let bgLoaded = false;
let animId = null;
let entryGridX = 0;
let savedZoom = 1;

let currentView = VIEW.UNLOCK;
let bankUnlocked = false;
let shopGold = 0;
let bagInventory = new Array(INV_SLOTS).fill(null);
let bankItems = new Array(ITEM_SLOTS).fill(null);
let petsOwned = [];
let petsBanked = new Array(PET_SLOTS).fill(null);

let hoverBtn = null;
let hoverBagSlot = -1;
let hoverBankSlot = -1;
let hoverOwnedPet = -1;
let hoverBankPet = -1;

let pendingConfirm = null;
let busy = false;
let toast = null;
let toastUntil = 0;

let drag = { active: false, fromSlot: -1, ghostX: 0, ghostY: 0, moved: false };

const TAB_ITEMS = { x: 16, y: 40, w: 140, h: 26 };
const TAB_PETS = { x: 164, y: 40, w: 140, h: 26 };

function getUsername() {
    if (window.player?.username) return window.player.username;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').username || null;
    } catch {
        return null;
    }
}

function getCharId() {
    if (player?.char_id) return player.char_id;
    if (window.player?.char_id) return window.player.char_id;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').char_id || null;
    } catch {
        return null;
    }
}

function inRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function showToast(msg) {
    toast = msg;
    toastUntil = performance.now() + 2200;
}

function playCoinSound() {
    try { window.playSfx?.('coin'); } catch (_) {}
}

function playDeclineSound() {
    try { window.playSfx?.('ui_click'); } catch (_) {}
}

function drawShadowText(text, x, y, font, color, align = 'left') {
    ctx.font = font;
    ctx.textAlign = align;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillText(text, x + 1, y + 1);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.textAlign = 'left';
}

function drawParchmentRect(x, y, w, h, radius, alpha) {
    const a = alpha ?? 0.62;
    ctx.save();
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, `rgba(245, 230, 196, ${a})`);
    grad.addColorStop(0.5, `rgba(238, 220, 165, ${a - 0.03})`);
    grad.addColorStop(1, `rgba(223, 198, 133, ${a})`);
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(92, 58, 33, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
}

function drawInvSlot(x, y, size, highlighted) {
    ctx.fillStyle = highlighted ? 'rgba(92,58,33,0.15)' : 'rgba(245,230,196,0.5)';
    ctx.strokeStyle = 'rgba(92, 58, 33, 0.65)';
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
    const sw = sprite.sw;
    const sh = sprite.sh;
    const scale = Math.min(bw / sw, bh / sh) * 0.92;
    const dw = sw * scale;
    const dh = sh * scale;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
        sprite.sheet, sprite.sx, sprite.sy, sw, sh,
        bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh
    );
}

function monsterIdNum(monsterId) {
    const m = String(monsterId || '').match(/(\d+)/);
    return m ? parseInt(m[1], 10) : 0;
}

function drawPetInBox(pet, bx, by, bw, bh) {
    if (!pet) return;
    getPetIdleImage();
    const idNum = monsterIdNum(pet.monster_id);
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx + 1, by + 1, bw - 2, bh - 2);
    ctx.clip();
    ctx.translate(bx + bw / 2, by + bh / 2 + 4);
    drawPetStaticFrame(ctx, idNum, Math.min(bw, bh) / 110, false);
    ctx.restore();
}

function bankItemRect(i) {
    const cols = 10;
    const size = 24;
    const gap = 2;
    const ox = 20;
    const oy = 92;
    const col = i % cols;
    const row = Math.floor(i / cols);
    return { x: ox + col * (size + gap), y: oy + row * (size + gap), w: size, h: size };
}

function bagSlotRect(i) {
    const cols = 10;
    const size = 24;
    const gap = 2;
    const ox = 20;
    const oy = 214;
    const col = i % cols;
    const row = Math.floor(i / cols);
    return { x: ox + col * (size + gap), y: oy + row * (size + gap), w: size, h: size };
}

function bankPetRect(i) {
    const cols = 5;
    const size = 44;
    const gap = 6;
    const ox = 26;
    const oy = 74;
    const col = i % cols;
    const row = Math.floor(i / cols);
    return { x: ox + col * (size + gap), y: oy + row * (size + gap), w: size, h: size };
}

function ownedPetRect(i) {
    const cols = 5;
    const size = 40;
    const gap = 6;
    const ox = 30;
    const oy = 198;
    const col = i % cols;
    const row = Math.floor(i / cols);
    return { x: ox + col * (size + gap), y: oy + row * (size + gap), w: size, h: size };
}

function getUnlockButtons() {
    const d = UNLOCK_DIALOG;
    return {
        yes: { x: d.x + 18, y: d.y + d.h - 42, w: 118, h: 28 },
        no: { x: d.x + d.w - 136, y: d.y + d.h - 42, w: 110, h: 28 },
    };
}

function getConfirmButtons() {
    const d = CONFIRM_DIALOG;
    return {
        confirm: { x: d.x + 28, y: d.y + d.h - 40, w: 92, h: 28 },
        cancel: { x: d.x + d.w - 120, y: d.y + d.h - 40, w: 92, h: 28 },
    };
}

function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = W / rect.width;
    const sy = H / rect.height;
    return {
        x: (clientX - rect.left) * sx,
        y: (clientY - rect.top) * sy,
    };
}

async function loadBankStatus() {
    const username = getUsername();
    const charId = getCharId();
    if (!username || !charId) {
        bankUnlocked = false;
        currentView = VIEW.UNLOCK;
        return;
    }
    try {
        const res = await fetch(
            `${API_BASE}/bank/status?username=${encodeURIComponent(username)}&charId=${encodeURIComponent(charId)}`
        );
        const data = await res.json();
        if (!data.success) throw new Error(data.message || 'load failed');
        shopGold = data.gold ?? 0;
        bankUnlocked = !!data.bankUnlocked;
        applyBankPayload(data);
        currentView = bankUnlocked ? VIEW.ITEMS : VIEW.UNLOCK;
        if (bankUnlocked) await loadBagInventory();
    } catch (e) {
        console.warn('[bank_shop] status failed', e);
        showToast('❌ 無法載入銀行');
        bankUnlocked = false;
        currentView = VIEW.UNLOCK;
    }
}

function applyBankPayload(data) {
    bankItems = new Array(ITEM_SLOTS).fill(null);
    if (Array.isArray(data.items)) {
        for (const it of data.items) {
            const s = Number(it.bankSlot);
            if (s >= 0 && s < ITEM_SLOTS) bankItems[s] = it;
        }
    }
    petsOwned = Array.isArray(data.petsOwned) ? data.petsOwned : [];
    petsBanked = new Array(PET_SLOTS).fill(null);
    if (Array.isArray(data.petsBanked)) {
        for (const p of data.petsBanked) {
            const s = p.bank_slot != null ? Number(p.bank_slot) : -1;
            if (s >= 0 && s < PET_SLOTS) petsBanked[s] = p;
        }
    }
}

async function loadBagInventory() {
    bagInventory = new Array(INV_SLOTS).fill(null);
    const username = getUsername();
    if (!username) return;
    try {
        const res = await fetch(`${API_BASE}/get-inventory?username=${encodeURIComponent(username)}`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.inventory || data.items || []);
        list.forEach((item) => {
            const slot = Number(item.slot_id);
            if (slot >= 0 && slot < INV_SLOTS) {
                bagInventory[slot] = {
                    id: Number(item.item_id),
                    count: Number(item.quantity) || 1,
                    instanceId: item.instance_id,
                };
            }
        });
    } catch (e) {
        console.warn('[bank_shop] inventory failed', e);
    }
}

async function executeUnlock() {
    if (busy) return;
    const username = getUsername();
    const charId = getCharId();
    if (!username || !charId) {
        showToast('❌ 未登入角色');
        return;
    }
    if (shopGold < UNLOCK_FEE) {
        playDeclineSound();
        showToast(`❌ 金幣不足，開通需 ${UNLOCK_FEE}G`);
        return;
    }
    busy = true;
    try {
        const res = await fetch(`${API_BASE}/bank/unlock`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, charId }),
        });
        const data = await res.json();
        if (!data.success) {
            playDeclineSound();
            showToast(`❌ ${data.message || '開通失敗'}`);
            return;
        }
        playCoinSound();
        if (typeof data.gold === 'number') {
            shopGold = data.gold;
            if (window.player) window.player.gold = data.gold;
        }
        const fee = data.fee ?? UNLOCK_FEE;
        showToast(`✅ 銀行已開通（-${fee}G）`);
        bankUnlocked = true;
        currentView = VIEW.ITEMS;
        await loadBankStatus();
    } catch (e) {
        playDeclineSound();
        showToast('❌ 連線失敗');
    } finally {
        busy = false;
    }
}

function openDepositItem(slotIndex) {
    const item = bagInventory[slotIndex];
    if (!item) return;
    const filled = bankItems.filter(Boolean).length;
    if (filled >= ITEM_SLOTS) {
        playDeclineSound();
        showToast(`❌ 銀行物品欄已滿（最多 ${ITEM_SLOTS} 格）`);
        return;
    }
    if (shopGold < DEPOSIT_FEE) {
        playDeclineSound();
        showToast(`❌ 金幣不足，需手續費 ${DEPOSIT_FEE}G`);
        return;
    }
    const info = window.getItemInfo?.(item.id);
    pendingConfirm = {
        kind: 'deposit-item',
        bagSlot: slotIndex,
        instanceId: item.instanceId,
        itemId: item.id,
        name: info?.name || `物品${item.id}`,
        qty: item.count,
    };
}

function openWithdrawItem(bankSlot) {
    const item = bankItems[bankSlot];
    if (!item) return;
    pendingConfirm = {
        kind: 'withdraw-item',
        bankSlot,
        itemId: item.itemId,
        name: item.name || window.getItemInfo?.(item.itemId)?.name || `物品${item.itemId}`,
        qty: item.quantity,
    };
}

function openDepositPet(ownedIndex) {
    const pet = petsOwned[ownedIndex];
    if (!pet) return;
    if (Number(pet.is_active) === 1) {
        playDeclineSound();
        showToast('❌ 請先收回出戰寵物再寄存');
        return;
    }
    const filled = petsBanked.filter(Boolean).length;
    if (filled >= PET_SLOTS) {
        playDeclineSound();
        showToast(`❌ 銀行寵物欄已滿（最多 ${PET_SLOTS} 格）`);
        return;
    }
    if (shopGold < DEPOSIT_FEE) {
        playDeclineSound();
        showToast(`❌ 金幣不足，需手續費 ${DEPOSIT_FEE}G`);
        return;
    }
    pendingConfirm = {
        kind: 'deposit-pet',
        petId: pet.pet_id,
        name: pet.pet_name || '寵物',
        level: pet.level,
    };
}

function openWithdrawPet(bankSlot) {
    const pet = petsBanked[bankSlot];
    if (!pet) return;
    pendingConfirm = {
        kind: 'withdraw-pet',
        bankSlot,
        name: pet.pet_name || '寵物',
        level: pet.level,
    };
}

async function executeConfirm() {
    if (!pendingConfirm || busy) return;
    const username = getUsername();
    const charId = getCharId();
    if (!username || !charId) {
        showToast('❌ 未登入角色');
        return;
    }
    const pc = pendingConfirm;
    busy = true;
    try {
        let url = '';
        let body = { username, charId };
        if (pc.kind === 'deposit-item') {
            url = `${API_BASE}/bank/deposit-item`;
            body.instanceId = pc.instanceId;
        } else if (pc.kind === 'withdraw-item') {
            url = `${API_BASE}/bank/withdraw-item`;
            body.bankSlot = pc.bankSlot;
        } else if (pc.kind === 'deposit-pet') {
            url = `${API_BASE}/bank/deposit-pet`;
            body.petId = pc.petId;
        } else if (pc.kind === 'withdraw-pet') {
            url = `${API_BASE}/bank/withdraw-pet`;
            body.bankSlot = pc.bankSlot;
        } else {
            return;
        }
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!data.success) {
            playDeclineSound();
            showToast(`❌ ${data.message || '操作失敗'}`);
            return;
        }
        playCoinSound();
        if (typeof data.gold === 'number') shopGold = data.gold;
        if (pc.kind === 'deposit-item') showToast(`✅ 已寄存（-${DEPOSIT_FEE}G）`);
        else if (pc.kind === 'deposit-pet') showToast(`✅ 寵物已寄存（-${DEPOSIT_FEE}G）`);
        else if (pc.kind === 'withdraw-item') showToast('✅ 已取出物品');
        else showToast('✅ 已取出寵物');
        pendingConfirm = null;
        await loadBankStatus();
        if (window.player?.gold != null && typeof data.gold === 'number') {
            window.player.gold = data.gold;
        }
        if (document.getElementById('book-overlay')?.classList.contains('active')
            && typeof window.BookSystem?.renderInventoryPage === 'function') {
            await window.BookSystem.renderInventoryPage();
        }
    } catch (e) {
        playDeclineSound();
        showToast('❌ 連線失敗');
    } finally {
        busy = false;
    }
}

function drawHeader() {
    drawShadowText('🏦 村落銀行', 14, 26, FONT.title, '#f8e8c8');
    drawShopGoldBadge(ctx, GOLD_BADGE, shopGold, { gold: FONT.gold, body: FONT.body });
}

function drawTabs() {
    if (!bankUnlocked || currentView === VIEW.UNLOCK) return;
    for (const [tab, label, view] of [
        [TAB_ITEMS, '寄存物品', VIEW.ITEMS],
        [TAB_PETS, '寄存寵物', VIEW.PETS],
    ]) {
        const active = currentView === view;
        const hov = hoverBtn === (view === VIEW.ITEMS ? 'tab_items' : 'tab_pets');
        drawParchmentRect(tab.x, tab.y, tab.w, tab.h, 6, active ? 0.88 : (hov ? 0.72 : 0.55));
        ctx.fillStyle = active ? PARCH.ink : PARCH.inkMuted;
        ctx.font = FONT.btn;
        ctx.textAlign = 'center';
        ctx.fillText(label, tab.x + tab.w / 2, tab.y + 18);
    }
    ctx.textAlign = 'left';
}

function drawItemsView() {
    const used = bankItems.filter(Boolean).length;
    drawParchmentRect(12, 70, 296, 130, 8, 0.58);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText(`📦 銀行物品（${used}/${ITEM_SLOTS}）· 存入 ${DEPOSIT_FEE}G`, 18, 88);
    for (let i = 0; i < ITEM_SLOTS; i++) {
        const r = bankItemRect(i);
        drawInvSlot(r.x, r.y, r.w, hoverBankSlot === i);
        const item = bankItems[i];
        if (!item) continue;
        drawItemIconInBox(item.itemId, r.x, r.y, r.w, r.h);
        if (item.quantity > 1) {
            ctx.fillStyle = PARCH.ink;
            ctx.font = 'bold 9px Arial';
            ctx.textAlign = 'right';
            ctx.fillText(String(item.quantity), r.x + r.w - 2, r.y + r.h - 2);
            ctx.textAlign = 'left';
        }
    }

    drawParchmentRect(12, 202, 296, 78, 8, 0.58);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.hint;
    ctx.fillText('🎒 背包（點擊／拖放入銀行）', 18, 216);
    for (let i = 0; i < INV_SLOTS; i++) {
        const r = bagSlotRect(i);
        const item = bagInventory[i];
        drawInvSlot(r.x, r.y, r.w, hoverBagSlot === i || drag.fromSlot === i);
        if (!item) continue;
        drawItemIconInBox(item.id, r.x, r.y, r.w, r.h);
        if (item.count > 1) {
            ctx.fillStyle = PARCH.ink;
            ctx.font = 'bold 9px Arial';
            ctx.textAlign = 'right';
            ctx.fillText(String(item.count), r.x + r.w - 2, r.y + r.h - 2);
            ctx.textAlign = 'left';
        }
    }
    if (drag.active && drag.fromSlot >= 0 && bagInventory[drag.fromSlot]) {
        ctx.save();
        ctx.globalAlpha = 0.8;
        const item = bagInventory[drag.fromSlot];
        drawItemIconInBox(item.id, drag.ghostX - 13, drag.ghostY - 13, 26, 26);
        ctx.restore();
    }
}

function drawPetsView() {
    const used = petsBanked.filter(Boolean).length;
    drawParchmentRect(12, 70, 296, 118, 8, 0.58);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText(`🐾 銀行寵物（${used}/${PET_SLOTS}）· 存入 ${DEPOSIT_FEE}G`, 18, 88);
    for (let i = 0; i < PET_SLOTS; i++) {
        const r = bankPetRect(i);
        drawInvSlot(r.x, r.y, r.w, hoverBankPet === i);
        const pet = petsBanked[i];
        if (!pet) continue;
        drawPetInBox(pet, r.x, r.y, r.w, r.h);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(r.x, r.y + r.h - 12, r.w, 12);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 8px "Microsoft JhengHei"';
        ctx.textAlign = 'center';
        ctx.fillText(`Lv${pet.level || 1}`, r.x + r.w / 2, r.y + r.h - 3);
        ctx.textAlign = 'left';
    }

    drawParchmentRect(12, 192, 296, 98, 8, 0.58);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.hint;
    ctx.fillText(`🎒 持有寵物（${petsOwned.length}/5）· 點擊寄存`, 18, 208);
    for (let i = 0; i < Math.max(5, petsOwned.length); i++) {
        if (i >= 5) break;
        const r = ownedPetRect(i);
        const pet = petsOwned[i];
        drawInvSlot(r.x, r.y, r.w, hoverOwnedPet === i);
        if (!pet) continue;
        drawPetInBox(pet, r.x, r.y, r.w, r.h);
        if (Number(pet.is_active) === 1) {
            ctx.fillStyle = 'rgba(160,40,40,0.55)';
            ctx.fillRect(r.x, r.y + r.h - 12, r.w, 12);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 8px "Microsoft JhengHei"';
            ctx.textAlign = 'center';
            ctx.fillText('出戰中', r.x + r.w / 2, r.y + r.h - 3);
        } else {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.fillRect(r.x, r.y + r.h - 12, r.w, 12);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 8px "Microsoft JhengHei"';
            ctx.textAlign = 'center';
            ctx.fillText(`Lv${pet.level || 1}`, r.x + r.w / 2, r.y + r.h - 3);
        }
        ctx.textAlign = 'left';
    }
}

function drawUnlockDialog() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(0, 0, W, H);
    const d = UNLOCK_DIALOG;
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.94);
    drawShadowText('📜 開通銀行服務', d.x + d.w / 2, d.y + 26, FONT.title, PARCH.ink, 'center');
    ctx.fillStyle = PARCH.inkSoft;
    ctx.font = FONT.body;
    ctx.textAlign = 'left';
    let lineY = d.y + 48;
    for (const line of UNLOCK_LINES) {
        wrapText(line, d.x + 16, lineY, d.w - 32, 16);
        lineY += Math.ceil(measureLines(line, d.w - 32).length) * 16 + 4;
    }
    ctx.fillStyle = PARCH.gold;
    ctx.font = FONT.body;
    ctx.textAlign = 'center';
    ctx.fillText(`持有 ${shopGold}G · 開通 ${UNLOCK_FEE}G`, d.x + d.w / 2, d.y + d.h - 52);
    const btns = getUnlockButtons();
    ctx.fillStyle = hoverBtn === 'unlock_yes' ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(btns.yes.x, btns.yes.y, btns.yes.w, btns.yes.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = FONT.btn;
    ctx.textAlign = 'center';
    ctx.fillText(`開通（${UNLOCK_FEE}G）`, btns.yes.x + btns.yes.w / 2, btns.yes.y + 19);
    ctx.fillStyle = hoverBtn === 'unlock_no' ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
    ctx.fillRect(btns.no.x, btns.no.y, btns.no.w, btns.no.h);
    ctx.strokeStyle = PARCH.inkSoft;
    ctx.strokeRect(btns.no.x, btns.no.y, btns.no.w, btns.no.h);
    ctx.fillStyle = PARCH.ink;
    ctx.fillText('以後再說', btns.no.x + btns.no.w / 2, btns.no.y + 19);
    ctx.textAlign = 'left';
}

function measureLines(text, maxW) {
    const words = String(text);
    const lines = [];
    let line = '';
    for (const ch of words) {
        const test = line + ch;
        if (ctx.measureText(test).width > maxW && line) {
            lines.push(line);
            line = ch;
        } else {
            line = test;
        }
    }
    if (line) lines.push(line);
    return lines;
}

function wrapText(text, x, y, maxW, lineH) {
    const lines = measureLines(text, maxW);
    lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lineH));
}

function drawConfirmDialog() {
    if (!pendingConfirm) return;
    const pc = pendingConfirm;
    const d = CONFIRM_DIALOG;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.92);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.textAlign = 'center';
    let title = '';
    let sub = '';
    if (pc.kind === 'deposit-item') {
        title = '寄存物品？';
        sub = `${pc.name} ×${pc.qty}　手續費 ${DEPOSIT_FEE}G`;
    } else if (pc.kind === 'withdraw-item') {
        title = '取出物品？';
        sub = `${pc.name} ×${pc.qty}　免費`;
    } else if (pc.kind === 'deposit-pet') {
        title = '寄存寵物？';
        sub = `${pc.name} Lv${pc.level || 1}　手續費 ${DEPOSIT_FEE}G`;
    } else {
        title = '取出寵物？';
        sub = `${pc.name} Lv${pc.level || 1}　免費`;
    }
    ctx.fillText(title, d.x + d.w / 2, d.y + 32);
    ctx.fillStyle = PARCH.inkMuted;
    ctx.font = FONT.body;
    ctx.fillText(sub, d.x + d.w / 2, d.y + 60);
    if (pc.kind.startsWith('deposit')) {
        ctx.fillStyle = PARCH.gold;
        ctx.fillText(`持有 ${shopGold}G`, d.x + d.w / 2, d.y + 86);
    }
    const btns = getConfirmButtons();
    ctx.fillStyle = hoverBtn === 'confirm' ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(btns.confirm.x, btns.confirm.y, btns.confirm.w, btns.confirm.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = FONT.btn;
    ctx.fillText('確認', btns.confirm.x + btns.confirm.w / 2, btns.confirm.y + 19);
    ctx.fillStyle = hoverBtn === 'cancel' ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
    ctx.fillRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.strokeStyle = PARCH.inkSoft;
    ctx.strokeRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.fillStyle = PARCH.ink;
    ctx.fillText('取消', btns.cancel.x + btns.cancel.w / 2, btns.cancel.y + 19);
    ctx.textAlign = 'left';
}

function drawFooter() {
    const hint = getShopFooterHint({
        currentView: currentView === VIEW.ITEMS ? 'consign' : currentView,
        hasList: false,
    });
    const text = currentView === VIEW.ITEMS
        ? '拖／點背包存入 · 點銀行格取出 · ↓ 離開'
        : currentView === VIEW.PETS
            ? '點持有寵存入 · 點銀行格取出 · ↓ 離開'
            : '↓ 向下移動離開';
    drawShadowText(text || hint, W / 2, H - 8, FONT.hint, '#f8e8c8', 'center');
}

function drawToast() {
    if (!toast || performance.now() > toastUntil) return;
    ctx.fillStyle = 'rgba(20, 12, 6, 0.78)';
    ctx.fillRect(24, 146, 272, 28);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = FONT.body;
    ctx.textAlign = 'center';
    ctx.fillText(toast, W / 2, 165);
    ctx.textAlign = 'left';
}

function renderFrame() {
    if (!visible || !ctx) return;
    if (bgLoaded) drawShopScene(ctx, bgImage, W, H, 'bank');
    else fillShopFallback(ctx, W, H, 'bank');

    drawHeader();
    if (currentView === VIEW.UNLOCK || !bankUnlocked) {
        drawUnlockDialog();
    } else {
        drawTabs();
        if (currentView === VIEW.ITEMS) drawItemsView();
        else drawPetsView();
        drawConfirmDialog();
    }
    drawFooter();
    drawToast();
    animId = requestAnimationFrame(renderFrame);
}

function showOverlay() {
    if (!canvas) return;
    visible = true;
    canvas.style.display = 'block';
    if (animId) cancelAnimationFrame(animId);
    animId = requestAnimationFrame(renderFrame);
}

function hideOverlay() {
    visible = false;
    pendingConfirm = null;
    drag.active = false;
    if (animId) {
        cancelAnimationFrame(animId);
        animId = null;
    }
    if (canvas) canvas.style.display = 'none';
}

function hitTestHover(px, py) {
    hoverBtn = null;
    hoverBagSlot = -1;
    hoverBankSlot = -1;
    hoverOwnedPet = -1;
    hoverBankPet = -1;

    if (currentView === VIEW.UNLOCK || !bankUnlocked) {
        const btns = getUnlockButtons();
        if (inRect(px, py, btns.yes)) hoverBtn = 'unlock_yes';
        else if (inRect(px, py, btns.no)) hoverBtn = 'unlock_no';
        return;
    }
    if (pendingConfirm) {
        const btns = getConfirmButtons();
        if (inRect(px, py, btns.confirm)) hoverBtn = 'confirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'cancel';
        return;
    }
    if (inRect(px, py, TAB_ITEMS)) hoverBtn = 'tab_items';
    else if (inRect(px, py, TAB_PETS)) hoverBtn = 'tab_pets';

    if (currentView === VIEW.ITEMS) {
        for (let i = 0; i < ITEM_SLOTS; i++) {
            if (inRect(px, py, bankItemRect(i))) { hoverBankSlot = i; break; }
        }
        for (let i = 0; i < INV_SLOTS; i++) {
            if (inRect(px, py, bagSlotRect(i))) { hoverBagSlot = i; break; }
        }
    } else if (currentView === VIEW.PETS) {
        for (let i = 0; i < PET_SLOTS; i++) {
            if (inRect(px, py, bankPetRect(i))) { hoverBankPet = i; break; }
        }
        for (let i = 0; i < Math.min(5, petsOwned.length); i++) {
            if (inRect(px, py, ownedPetRect(i))) { hoverOwnedPet = i; break; }
        }
    }
}

function onPointerDown(clientX, clientY) {
    const { x: px, y: py } = canvasPoint(clientX, clientY);
    hitTestHover(px, py);

    if (currentView === VIEW.UNLOCK || !bankUnlocked) {
        const btns = getUnlockButtons();
        if (inRect(px, py, btns.yes)) {
            executeUnlock();
            return;
        }
        if (inRect(px, py, btns.no)) {
            exitBankShop();
            return;
        }
        return;
    }

    if (pendingConfirm) {
        const btns = getConfirmButtons();
        if (inRect(px, py, btns.confirm)) {
            executeConfirm();
            return;
        }
        if (inRect(px, py, btns.cancel) || !inRect(px, py, CONFIRM_DIALOG)) {
            pendingConfirm = null;
        }
        return;
    }

    if (inRect(px, py, TAB_ITEMS)) {
        currentView = VIEW.ITEMS;
        loadBagInventory();
        return;
    }
    if (inRect(px, py, TAB_PETS)) {
        currentView = VIEW.PETS;
        return;
    }

    if (currentView === VIEW.ITEMS) {
        for (let i = 0; i < INV_SLOTS; i++) {
            if (inRect(px, py, bagSlotRect(i)) && bagInventory[i]) {
                drag = { active: true, fromSlot: i, ghostX: px, ghostY: py, moved: false };
                return;
            }
        }
        for (let i = 0; i < ITEM_SLOTS; i++) {
            if (inRect(px, py, bankItemRect(i)) && bankItems[i]) {
                openWithdrawItem(i);
                return;
            }
        }
    } else if (currentView === VIEW.PETS) {
        for (let i = 0; i < Math.min(5, petsOwned.length); i++) {
            if (inRect(px, py, ownedPetRect(i)) && petsOwned[i]) {
                openDepositPet(i);
                return;
            }
        }
        for (let i = 0; i < PET_SLOTS; i++) {
            if (inRect(px, py, bankPetRect(i)) && petsBanked[i]) {
                openWithdrawPet(i);
                return;
            }
        }
    }
}

function onPointerMove(clientX, clientY) {
    const { x: px, y: py } = canvasPoint(clientX, clientY);
    hitTestHover(px, py);
    if (drag.active) {
        drag.ghostX = px;
        drag.ghostY = py;
        drag.moved = true;
    }
}

function onPointerUp(clientX, clientY) {
    const { x: px, y: py } = canvasPoint(clientX, clientY);
    if (drag.active) {
        const from = drag.fromSlot;
        const wasDrag = drag.moved;
        drag.active = false;
        drag.fromSlot = -1;
        if (from < 0 || !bagInventory[from]) return;
        if (wasDrag) {
            let overBank = false;
            for (let i = 0; i < ITEM_SLOTS; i++) {
                if (inRect(px, py, bankItemRect(i))) { overBank = true; break; }
            }
            const bankBoard = { x: 12, y: 70, w: 296, h: 130 };
            if (overBank || inRect(px, py, bankBoard)) openDepositItem(from);
        } else {
            openDepositItem(from);
        }
    }
}

export function initBankShop() {
    canvas = document.getElementById('bankShopCanvas');
    if (!canvas) {
        console.warn('[bank_shop] canvas missing');
        return;
    }
    ctx = canvas.getContext('2d');
    bgImage = new Image();
    bgImage.onload = () => { bgLoaded = true; };
    bgImage.src = 'shop/item_shop.webp';

    canvas.addEventListener('pointerdown', (e) => {
        if (!visible) return;
        canvas.setPointerCapture?.(e.pointerId);
        onPointerDown(e.clientX, e.clientY);
        e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
        if (!visible) return;
        onPointerMove(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointerup', (e) => {
        if (!visible) return;
        onPointerUp(e.clientX, e.clientY);
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointercancel', () => {
        drag.active = false;
        drag.fromSlot = -1;
    });
    canvas.style.touchAction = 'none';

    window.isInBankShop = false;
    window.bankShopEntryLock = false;
}

export function startBankShopEntry(gridX, gridY) {
    if (window.isInBankShop || window.bankShopEntryLock) return;
    if (isAnyShopBlocking(['isInBankShop'])) return;
    if (window.currentMapConfig?.mapId !== 'map003') return;

    window.bankShopEntryLock = true;
    entryGridX = gridX;
    savedZoom = getMode7ZoomFactor();
    currentView = VIEW.UNLOCK;
    pendingConfirm = null;
    drag.active = false;

    animateMode7Zoom(savedZoom, ENTRY_ZOOM, 2000, async () => {
        await loadBankStatus();
        showOverlay();
        window.isInBankShop = true;
        window.bankShopEntryLock = false;
    });
}

export function exitBankShop() {
    if (!window.isInBankShop || window.bankShopEntryLock) return;
    hideOverlay();
    window.isInBankShop = false;
    window.bankShopEntryLock = true;
    animateMode7Zoom(getMode7ZoomFactor(), savedZoom, 800, () => {
        snapPlayerToGrid(entryGridX, EXIT_GRID_Y);
        sendPlayerState(player);
        window.bankShopEntryLock = false;
    });
}
