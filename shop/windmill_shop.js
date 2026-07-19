// shop/windmill_shop.js — 百人寵物天梯塔（320×320）

export const WINDMILL_SHOP_REVISION = 1;

import { animateMode7Zoom, getMode7ZoomFactor } from '../modules/rendering.js';
import { player, snapPlayerToGrid } from '../modules/player.js';
import { sendPlayerState } from '../modules/network.js';
import { drawShopScene, fillShopFallback } from './shop_bg.js';
import { isAnyShopBlocking } from './trade_shop_mutex.js';
import { drawPetStaticFrame, getPetIdleImage } from '../pet/pet_renderer.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const W = 320;
const H = 320;
const ENTRY_ZOOM = 0.32;
const EXIT_GRID_Y = 15;
const ROW_H = 72;
const HEADER_H = 52;
const LIST_TOP = 56;
const LIST_BOTTOM = 300;
const LIST_H = LIST_BOTTOM - LIST_TOP;

const IDLE_PATHS = [
    'character/player_idle01.webp', 'character/player_idle02.webp',
    'character/player_idle03.webp', 'character/player_idle04.webp',
    'character/player_idle05.webp', 'character/player_idle06.webp',
    'character/player_idle07.webp', 'character/player_idle08.webp',
    'character/player_idle09.webp', 'character/player_idle10.webp',
];

const PARCH = {
    ink: '#2b1a0a',
    inkSoft: '#5c3a21',
    inkMuted: '#70543e',
    gold: '#b15b00',
    hover: 'rgba(92, 58, 33, 0.18)',
    btn: '#8b4513',
    btnDisabled: '#a09080',
};

const FONT = {
    title: 'bold 14px "Microsoft JhengHei"',
    body: '11px "Microsoft JhengHei"',
    name: 'bold 11px "Microsoft JhengHei"',
    btn: 'bold 11px "Microsoft JhengHei"',
    hint: '10px "Microsoft JhengHei"',
    petName: '9px "Microsoft JhengHei"',
};

let canvas = null;
let ctx = null;
let visible = false;
let bgImage = null;
let bgLoaded = false;
let animId = null;
let entryGridX = 0;
let savedZoom = 1;

let ranks = [];
let myRank = null;
let challengesLeft = 10;
let challengesMax = 10;
let foughtToday = new Set();
let pendingDefenseGold = 0;
let upRange = 15;
let downRange = 10;
let enterRange = 15;

let scrollY = 0;
let maxScroll = 0;
let hoverBtn = null;
let busy = false;
let toast = null;
let toastUntil = 0;
let idleCache = new Map();
let idleFrame = 0;
let lastFrameAt = 0;

/** 手機／觸控拖曳捲動 */
const dragScroll = {
    active: false,
    moved: false,
    pointerId: null,
    startY: 0,
    startScroll: 0,
    lastY: 0,
};
const DRAG_THRESHOLD = 8;

const CLOSE_BTN = { x: 288, y: 6, w: 26, h: 22 };
const CLAIM_BTN = { x: 200, y: 28, w: 84, h: 20 };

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

function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: ((clientX - rect.left) / rect.width) * W,
        y: ((clientY - rect.top) / rect.height) * H,
    };
}

function getIdleImg(skinId) {
    const idx = Math.max(0, Math.min(9, Number(skinId) || 0));
    if (idleCache.has(idx)) return idleCache.get(idx);
    const img = new Image();
    img.src = IDLE_PATHS[idx] || IDLE_PATHS[0];
    idleCache.set(idx, img);
    return img;
}

function monsterIdNum(monsterId) {
    const m = String(monsterId || '').match(/(\d+)/);
    return m ? parseInt(m[1], 10) : 0;
}

function canChallengeEntry(entry) {
    if (!entry || busy) return false;
    if (challengesLeft <= 0) return false;
    if (foughtToday.has(Number(entry.charId))) return false;
    const myId = getCharId();
    if (myId && Number(entry.charId) === Number(myId)) return false;

    const t = Number(entry.rank);
    if (myRank == null) {
        const maxRank = ranks.reduce((m, r) => Math.max(m, r.rank), 0);
        if (!maxRank) return false;
        const minEnter = Math.max(1, maxRank - enterRange + 1);
        return t >= minEnter && t <= maxRank;
    }
    if (t === myRank) return false;
    if (t < myRank) return myRank - t <= upRange;
    return t - myRank <= downRange;
}

function drawParchmentRect(x, y, w, h, radius, alpha) {
    const a = alpha ?? 0.72;
    ctx.save();
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, `rgba(245, 230, 196, ${a})`);
    grad.addColorStop(0.5, `rgba(238, 220, 165, ${a - 0.03})`);
    grad.addColorStop(1, `rgba(223, 198, 133, ${a})`);
    ctx.fillStyle = grad;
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
}

function drawShadowText(text, x, y, font, color, align = 'left') {
    ctx.font = font;
    ctx.textAlign = align;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillText(text, x + 1, y + 1);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.textAlign = 'left';
}

function drawCharIdle(skinId, cx, cy, size) {
    const img = getIdleImg(skinId);
    if (!img.complete || !img.naturalWidth) return;
    const fw = 128;
    const fh = 128;
    const sx = (idleFrame % 6) * fw;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, sx, 0, fw, fh, cx - size / 2, cy - size / 2, size, size);
    ctx.restore();
}

function drawPetMini(pet, bx, by, bw, bh) {
    if (!pet) return;
    getPetIdleImage();
    const idNum = monsterIdNum(pet.monster_id);
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx, by, bw, bh);
    ctx.clip();
    ctx.translate(bx + bw / 2, by + bh / 2 + 2);
    drawPetStaticFrame(ctx, idNum, Math.min(bw, bh) / 100, false);
    ctx.restore();
}

function updateMaxScroll() {
    const contentH = ranks.length * ROW_H;
    maxScroll = Math.max(0, contentH - LIST_H);
    scrollY = Math.max(0, Math.min(scrollY, maxScroll));
}

async function loadState() {
    const charId = getCharId();
    if (!charId) {
        showToast('未登入角色');
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/pet-ladder/state?charId=${charId}`);
        const data = await res.json();
        if (!data.success) {
            showToast(data.message || '載入失敗');
            return;
        }
        ranks = Array.isArray(data.ranks) ? data.ranks : [];
        myRank = data.myRank == null ? null : Number(data.myRank);
        challengesLeft = Number(data.challengesLeft ?? 10);
        challengesMax = Number(data.challengesMax ?? 10);
        foughtToday = new Set((data.foughtTodayCharIds || []).map(Number));
        pendingDefenseGold = Number(data.pendingDefenseGold || 0);
        upRange = Number(data.upRange ?? 15);
        downRange = Number(data.downRange ?? 10);
        enterRange = Number(data.enterRange ?? 15);
        updateMaxScroll();
        if (myRank != null) {
            scrollY = Math.max(0, Math.min((myRank - 1) * ROW_H - LIST_H / 3, maxScroll));
        }
    } catch (e) {
        console.warn('[windmill_shop] loadState', e);
        showToast('連線失敗');
    }
}

async function claimDefense() {
    if (busy || pendingDefenseGold <= 0) return;
    const charId = getCharId();
    if (!charId) return;
    busy = true;
    try {
        const res = await fetch(`${API_BASE}/pet-ladder/claim-defense`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId }),
        });
        const data = await res.json();
        if (!data.success) {
            showToast(data.message || '領取失敗');
            return;
        }
        if (window.player) window.player.gold = data.gold;
        pendingDefenseGold = 0;
        showToast(`領取守層獎勵 ${data.claimed}G！`);
        try { window.playSfx?.('coin'); } catch (_) {}
    } catch (e) {
        showToast('領取失敗');
    } finally {
        busy = false;
    }
}

async function startChallenge(targetRank) {
    if (busy) return;
    const charId = getCharId();
    if (!charId) return;
    busy = true;
    try {
        const res = await fetch(`${API_BASE}/pet-ladder/challenge`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, targetRank }),
        });
        const data = await res.json();
        if (!data.success) {
            showToast(data.message || '挑戰失敗');
            busy = false;
            return;
        }
        challengesLeft = Number(data.challengesLeft ?? challengesLeft - 1);
        // 戰鬥由 socket pet_ladder_battle_start 啟動；結束後再 refresh
        hideOverlayKeepZoom();
    } catch (e) {
        showToast('挑戰失敗');
        busy = false;
    }
}

function hideOverlayKeepZoom() {
    visible = false;
    if (animId) {
        cancelAnimationFrame(animId);
        animId = null;
    }
    if (canvas) canvas.style.display = 'none';
    window.isInWindmillShop = false;
}

export async function refreshWindmillShopAfterBattle() {
    busy = false;
    if (!window.isInWindmillShop && !visible) {
        // 戰鬥結束後重新顯示商店
        showOverlay();
        window.isInWindmillShop = true;
    }
    await loadState();
}

function showOverlay() {
    visible = true;
    if (canvas) canvas.style.display = 'block';
    if (!animId) loop(performance.now());
}

function hideOverlay() {
    visible = false;
    if (animId) {
        cancelAnimationFrame(animId);
        animId = null;
    }
    if (canvas) canvas.style.display = 'none';
}

function drawHeader() {
    drawParchmentRect(8, 4, 304, HEADER_H - 6, 8, 0.82);
    drawShadowText('寵物天梯', 16, 22, FONT.title, PARCH.ink);
    const rankLabel = myRank == null ? '未上榜' : `第 ${myRank} 層`;
    drawShadowText(`今日挑戰：${challengesLeft}/${challengesMax}　${rankLabel}`, 16, 40, FONT.body, PARCH.inkSoft);

    if (pendingDefenseGold > 0) {
        const hot = hoverBtn === 'claim';
        ctx.fillStyle = hot ? '#c4681a' : PARCH.gold;
        ctx.fillRect(CLAIM_BTN.x, CLAIM_BTN.y, CLAIM_BTN.w, CLAIM_BTN.h);
        drawShadowText(`領獎 ${pendingDefenseGold}G`, CLAIM_BTN.x + CLAIM_BTN.w / 2, CLAIM_BTN.y + 14, FONT.btn, '#fff', 'center');
    }

    const closeHot = hoverBtn === 'close';
    ctx.fillStyle = closeHot ? 'rgba(120,40,20,0.85)' : 'rgba(80,40,20,0.65)';
    ctx.fillRect(CLOSE_BTN.x, CLOSE_BTN.y, CLOSE_BTN.w, CLOSE_BTN.h);
    drawShadowText('×', CLOSE_BTN.x + CLOSE_BTN.w / 2, CLOSE_BTN.y + 16, FONT.title, '#fff', 'center');
}

function drawRow(entry, y) {
    if (y + ROW_H < LIST_TOP || y > LIST_BOTTOM) return;

    const isMe = myRank != null && entry.rank === myRank;
    drawParchmentRect(10, y + 2, 300, ROW_H - 4, 6, isMe ? 0.88 : 0.68);

    drawShadowText(`第${entry.rank}層`, 16, y + 16, FONT.hint, PARCH.gold);
    drawCharIdle(entry.skinId, 36, y + 42, 36);
    const name = String(entry.charName || '???').slice(0, 6);
    drawShadowText(name, 56, y + 46, FONT.name, PARCH.ink);

    const pets = entry.pets || [];
    for (let i = 0; i < 5; i++) {
        const px = 110 + i * 30;
        const py = y + 10;
        ctx.strokeStyle = 'rgba(92,58,33,0.45)';
        ctx.strokeRect(px, py, 28, 36);
        const pet = pets[i];
        if (pet) {
            const pn = String(pet.name || '').slice(0, 3);
            drawShadowText(pn, px + 14, py + 8, FONT.petName, PARCH.ink, 'center');
            drawPetMini(pet, px, py + 8, 28, 22);
            drawShadowText(`Lv${pet.level || 1}`, px + 14, py + 34, FONT.petName, PARCH.inkSoft, 'center');
        }
    }

    const can = canChallengeEntry(entry);
    const fought = foughtToday.has(Number(entry.charId));
    const btn = { x: 268, y: y + 24, w: 40, h: 22 };
    const hot = hoverBtn === `ch-${entry.rank}`;
    ctx.fillStyle = !can ? PARCH.btnDisabled : (hot ? '#c4681a' : PARCH.btn);
    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
    const label = fought ? '已打' : '挑戰';
    drawShadowText(label, btn.x + btn.w / 2, btn.y + 15, FONT.btn, '#fff', 'center');
}

function draw() {
    if (!ctx) return;
    if (bgLoaded && bgImage) {
        drawShopScene(ctx, bgImage, W, H);
    } else {
        fillShopFallback(ctx, W, H);
    }

    drawHeader();

    ctx.save();
    ctx.beginPath();
    ctx.rect(8, LIST_TOP, 304, LIST_H);
    ctx.clip();

    for (let i = 0; i < ranks.length; i++) {
        const y = LIST_TOP + i * ROW_H - scrollY;
        drawRow(ranks[i], y);
    }
    ctx.restore();

    // scroll bar
    if (maxScroll > 0) {
        const trackH = LIST_H - 8;
        const thumbH = Math.max(24, trackH * (LIST_H / (ranks.length * ROW_H)));
        const thumbY = LIST_TOP + 4 + (trackH - thumbH) * (scrollY / maxScroll);
        ctx.fillStyle = 'rgba(80,40,20,0.35)';
        ctx.fillRect(306, LIST_TOP + 4, 6, trackH);
        ctx.fillStyle = 'rgba(177,91,0,0.85)';
        ctx.fillRect(306, thumbY, 6, thumbH);
    }

    const tip = myRank == null
        ? `滾輪瀏覽　未上榜可挑戰尾${enterRange}名`
        : `滾輪瀏覽　可挑戰上${upRange}／下${downRange}層`;
    drawShadowText(tip, 16, 312, FONT.hint, PARCH.inkMuted);

    if (toast && performance.now() < toastUntil) {
        drawParchmentRect(40, 140, 240, 36, 8, 0.92);
        drawShadowText(toast, 160, 163, FONT.body, PARCH.ink, 'center');
    } else {
        toast = null;
    }
}

function loop(now) {
    if (!visible) {
        animId = null;
        return;
    }
    if (now - lastFrameAt > 280) {
        idleFrame = (idleFrame + 1) % 6;
        lastFrameAt = now;
    }
    draw();
    animId = requestAnimationFrame(loop);
}

function hitTest(px, py) {
    hoverBtn = null;
    if (inRect(px, py, CLOSE_BTN)) {
        hoverBtn = 'close';
        return;
    }
    if (pendingDefenseGold > 0 && inRect(px, py, CLAIM_BTN)) {
        hoverBtn = 'claim';
        return;
    }
    if (py < LIST_TOP || py > LIST_BOTTOM) return;
    for (let i = 0; i < ranks.length; i++) {
        const y = LIST_TOP + i * ROW_H - scrollY;
        const btn = { x: 268, y: y + 24, w: 40, h: 22 };
        if (inRect(px, py, btn) && canChallengeEntry(ranks[i])) {
            hoverBtn = `ch-${ranks[i].rank}`;
            return;
        }
    }
}

function clampScroll(y) {
    return Math.max(0, Math.min(maxScroll, y));
}

function tryTapChallenge(px, py) {
    if (py < LIST_TOP || py > LIST_BOTTOM) return;
    for (let i = 0; i < ranks.length; i++) {
        const y = LIST_TOP + i * ROW_H - scrollY;
        const btn = { x: 268, y: y + 24, w: 40, h: 22 };
        if (inRect(px, py, btn)) {
            const entry = ranks[i];
            if (canChallengeEntry(entry)) startChallenge(entry.rank);
            else if (foughtToday.has(Number(entry.charId))) showToast('今日已挑戰過此對手');
            else if (myRank == null) showToast(`未上榜只可挑戰尾${enterRange}名`);
            else showToast('不在可挑戰範圍');
            return;
        }
    }
}

function onPointerDown(e) {
    const { x: px, y: py } = canvasPoint(e.clientX, e.clientY);
    if (inRect(px, py, CLOSE_BTN)) {
        exitWindmillShop();
        return;
    }
    if (pendingDefenseGold > 0 && inRect(px, py, CLAIM_BTN)) {
        claimDefense();
        return;
    }
    // 列表區：開始拖曳捲動（手機靠呢個）；輕點挑戰掣喺 pointerup 處理
    if (py >= LIST_TOP && py <= LIST_BOTTOM) {
        dragScroll.active = true;
        dragScroll.moved = false;
        dragScroll.pointerId = e.pointerId;
        dragScroll.startY = py;
        dragScroll.lastY = py;
        dragScroll.startScroll = scrollY;
        try { canvas.setPointerCapture?.(e.pointerId); } catch (_) {}
    }
}

function onPointerMove(e) {
    const { x: px, y: py } = canvasPoint(e.clientX, e.clientY);
    if (dragScroll.active && e.pointerId === dragScroll.pointerId) {
        const dy = py - dragScroll.startY;
        if (!dragScroll.moved && Math.abs(dy) >= DRAG_THRESHOLD) {
            dragScroll.moved = true;
        }
        if (dragScroll.moved) {
            // 手指往上拖 → 列表往下捲（睇下面嘅對手）
            scrollY = clampScroll(dragScroll.startScroll - dy);
        }
        dragScroll.lastY = py;
        return;
    }
    hitTest(px, py);
}

function onPointerUp(e) {
    if (!dragScroll.active || e.pointerId !== dragScroll.pointerId) return;
    const { x: px, y: py } = canvasPoint(e.clientX, e.clientY);
    const wasDrag = dragScroll.moved;
    try { canvas.releasePointerCapture?.(e.pointerId); } catch (_) {}
    dragScroll.active = false;
    dragScroll.pointerId = null;
    // 未拖動＝輕點，先處理挑戰掣
    if (!wasDrag) tryTapChallenge(px, py);
}

function onPointerCancel(e) {
    if (dragScroll.pointerId != null && e.pointerId !== dragScroll.pointerId) return;
    dragScroll.active = false;
    dragScroll.moved = false;
    dragScroll.pointerId = null;
}

function onWheel(e) {
    if (!visible) return;
    e.preventDefault();
    scrollY = clampScroll(scrollY + e.deltaY * 0.5);
}

export function initWindmillShop() {
    canvas = document.getElementById('windmillShopCanvas');
    if (!canvas) {
        console.warn('[windmill_shop] canvas missing');
        return;
    }
    ctx = canvas.getContext('2d');
    bgImage = new Image();
    bgImage.onload = () => { bgLoaded = true; };
    bgImage.src = 'shop/windmill_shop.webp';

    canvas.addEventListener('pointerdown', (e) => {
        if (!visible) return;
        onPointerDown(e);
        e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
        if (!visible) return;
        onPointerMove(e);
    });
    canvas.addEventListener('pointerup', (e) => {
        if (!visible) return;
        onPointerUp(e);
    });
    canvas.addEventListener('pointercancel', (e) => {
        onPointerCancel(e);
    });
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.style.touchAction = 'none';

    window.isInWindmillShop = false;
    window.windmillShopEntryLock = false;
    window.refreshWindmillShopAfterBattle = refreshWindmillShopAfterBattle;
}

export function startWindmillShopEntry(gridX, gridY) {
    if (window.isInWindmillShop || window.windmillShopEntryLock) return;
    if (isAnyShopBlocking(['isInWindmillShop'])) return;
    if (window.currentMapConfig?.mapId !== 'map003') return;

    window.windmillShopEntryLock = true;
    entryGridX = gridX;
    savedZoom = getMode7ZoomFactor();
    scrollY = 0;
    busy = false;

    animateMode7Zoom(savedZoom, ENTRY_ZOOM, 2000, async () => {
        await loadState();
        showOverlay();
        window.isInWindmillShop = true;
        window.windmillShopEntryLock = false;
    });
}

export function exitWindmillShop() {
    if (!window.isInWindmillShop || window.windmillShopEntryLock) return;
    hideOverlay();
    window.isInWindmillShop = false;
    window.windmillShopEntryLock = true;
    animateMode7Zoom(getMode7ZoomFactor(), savedZoom, 800, () => {
        snapPlayerToGrid(entryGridX, EXIT_GRID_Y);
        sendPlayerState(player);
        window.windmillShopEntryLock = false;
    });
}
