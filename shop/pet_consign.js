// shop/pet_consign.js — 寵物店玩家自由買賣 / 寄賣寵物管理

import { PetRenderer, drawPetStaticFrame, getPetIdleImage, resolvePetSkin } from '../pet/pet_renderer.js';
import { consignFee, formatRemainingTime } from './consign_shared.js';
import { handleQtyPointerDown, hideShopQtyInput, commitShopQtyInput } from './shop_qty.js';

export const PET_CONSIGN_REVISION = 1;

const API_BASE = 'https://molai.mycloudnas.com:3001';
const PET_CONSIGN_API = '/pet-consign';
const MAX_SLOTS = 3;
const FEE_RATE = 0.1;

const POSTER_W = 88;
const POSTER_H = 102;
const POSTER_GAP = 8;
const LIST_PORTRAIT = 52;
const ZOOM_PORTRAIT = 96;

const petRenderer = new PetRenderer();

const state = {
    mode: null, // 'market' | 'manage'
    market: { byExpiring: [], byNewest: [] },
    mine: [],
    ownedPets: [],
    scrollExpiringX: 0,
    scrollNewestX: 0,
    zoomId: null,
    zoomAnim: 0,
    zoomPanel: 'main', // main | commands | detail
    hoverHit: null,
    hoverBtn: null,
    busy: false,
    pendingBuy: null,
    pendingList: null,
    pendingAction: null,
    selectedOwnedPetId: null,
    touchScroll: { active: false, row: null, startX: 0, startOffset: 0, moved: false },
};

function getUsername() {
    if (window.player?.username) return window.player.username;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').username || null;
    } catch {
        return null;
    }
}

function feeFor(price) {
    return consignFee(price) || Math.ceil(Math.max(1, price) * FEE_RATE);
}

function truncate(s, n) {
    const t = String(s || '');
    return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

function shopInRect(px, py, r) {
    return r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function formatRemainShort(ms) {
    const t = formatRemainingTime(ms);
    return t.replace(/^剩\s*/, '');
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

function resolveSkinRow(listing) {
    const mid = listing?.monsterId || listing?.monster_id;
    return resolvePetSkin(mid, window.MonsterDB);
}

function listingAsPet(c) {
    return {
        monster_id: c.monsterId || c.monster_id,
        pet_name: c.petName || c.pet_name,
        level: c.level,
        bp: c.bp || {},
        ai_commands: c.aiCommands || c.ai_commands || [],
        scale: c.scale,
        attributes: c.attributes,
        skills: c.skills,
    };
}

function calcAbsoluteBP(pet) {
    const book = window.BookSystem;
    if (book?.calcPetAbsoluteBP) return book.calcPetAbsoluteBP(pet);
    const totalBP = 40 + ((pet.level || 1) - 1) * 5;
    const growth = pet.bp || { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 };
    const sum = Object.values(growth).reduce((a, b) => a + b, 0) || 1;
    const abs = {};
    for (const k in growth) abs[k] = (totalBP * growth[k]) / sum;
    return abs;
}

function calcCombatStats(pet) {
    const book = window.BookSystem;
    if (book?.calculatePetCombatStats) return book.calculatePetCombatStats(pet);
    const bp = calcAbsoluteBP(pet);
    const v = bp.vit || 0; const s = bp.str || 0; const t = bp.tgh || 0;
    const a = bp.agi || 0; const m = bp.mag || 0;
    const f = Math.floor;
    const atk = f(20 + v + s * 3 + t * 0.5 + a * 0.5 + m * 1.5);
    const def = f(v + s * 0.5 + t * 3 + a * 0.5 + m * 0.75);
    const agi = f(v + s * 0.5 + t * 0.5 + a * 3 + m * 0.75);
    return {
        maxHp: f(50 + v * 10 + s * 2 + t * 2 + a * 2 + m),
        maxMp: f(20 + v * 2 + s * 2 + t * 2 + a * 2 + m * 20),
        atk, def, agi,
        minDmg: Math.max(1, f(atk * 0.1)),
    };
}

function commandMeta(cmd) {
    const book = window.BookSystem;
    if (book?.getCommandCardMeta) return book.getCommandCardMeta(cmd);
    return { name: String(cmd || '—'), sub: '', cls: '' };
}

function findZoomListing() {
    if (!state.zoomId) return null;
    const all = [...state.market.byExpiring, ...state.market.byNewest];
    return all.find((c) => c.id === state.zoomId) || state.mine.find((c) => c.id === state.zoomId) || null;
}

export function resetPetConsignState() {
    hideShopQtyInput();
    state.mode = null;
    state.market = { byExpiring: [], byNewest: [] };
    state.mine = [];
    state.ownedPets = [];
    state.scrollExpiringX = 0;
    state.scrollNewestX = 0;
    state.zoomId = null;
    state.zoomAnim = 0;
    state.zoomPanel = 'main';
    state.hoverHit = null;
    state.hoverBtn = null;
    state.busy = false;
    state.pendingBuy = null;
    state.pendingList = null;
    state.pendingAction = null;
    state.selectedOwnedPetId = null;
    state.touchScroll = { active: false, row: null, startX: 0, startOffset: 0, moved: false };
}

export function closePetConsignZoom() {
    state.zoomId = null;
    state.zoomAnim = 0;
    state.zoomPanel = 'main';
    state.hoverBtn = null;
    state.pendingBuy = null;
}

export function isPetConsignZoomOpen() {
    return !!state.zoomId || !!state.pendingBuy || !!state.pendingList || !!state.pendingAction;
}

export function isPetConsignOverlayOpen() {
    return isPetConsignZoomOpen();
}

async function loadMarket(shop) {
    const username = getUsername();
    try {
        const res = await fetch(
            `${API_BASE}${PET_CONSIGN_API}/market?username=${encodeURIComponent(username || '')}`
        );
        const data = await res.json();
        if (!data.success) {
            shop.showToast(`❌ ${data.message || '載入失敗'}`);
            return false;
        }
        state.market = {
            byExpiring: data.byExpiring || [],
            byNewest: data.byNewest || [],
        };
        return true;
    } catch (_) {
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
            `${API_BASE}${PET_CONSIGN_API}/mine?username=${encodeURIComponent(username)}&charId=${encodeURIComponent(charId)}`
        );
        const data = await res.json();
        if (!data.success) {
            shop.showToast(`❌ ${data.message || '載入失敗'}`);
            return false;
        }
        state.mine = data.listings || [];
        state.ownedPets = data.pets || [];
        if (typeof data.gold === 'number') shop.shopGold = data.gold;
        return true;
    } catch (_) {
        shop.showToast('❌ 連線失敗');
        return false;
    }
}

export async function tryOpenPetMarket(shop) {
    resetPetConsignState();
    state.mode = 'market';
    await shopLoadGold(shop);
    return loadMarket(shop);
}

export async function tryOpenPetConsignManage(shop) {
    resetPetConsignState();
    state.mode = 'manage';
    return loadMine(shop);
}

async function shopLoadGold(shop) {
    const charId = shop.getPlayerCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/get-ability/${charId}`);
        const data = await res.json();
        if (data.success && data.ability && typeof data.ability.gold === 'number') {
            shop.shopGold = data.ability.gold;
        }
    } catch (_) {}
}

function drawPetPortrait(ctx, listingOrPet, cx, cy, size, animated) {
    getPetIdleImage();
    const skin = resolveSkinRow(listingOrPet);
    const mid = listingOrPet.monsterId || listingOrPet.monster_id;
    const scale = size / 96;
    ctx.save();
    if (animated) {
        // PetRenderer.draw 以「腳底」為原點（y = -destH+5），要視覺置中需下移半身高
        const destH = 96 * scale;
        ctx.translate(cx, cy + destH / 2 - 5);
        petRenderer.draw(ctx, skin, 'IDLE', scale, false, 1, {
            monsterKey: mid,
            monsterDb: window.MonsterDB,
        });
    } else {
        ctx.translate(cx, cy);
        drawPetStaticFrame(ctx, skin, scale, false, {
            monsterKey: mid,
            monsterDb: window.MonsterDB,
        });
    }
    ctx.restore();
}

/** book.js command-card 色系（淡化／半透明，配合羊皮紙） */
const CMD_STYLE = {
    atk: { top: 'rgba(192,57,43,0.55)', bot: 'rgba(146,43,33,0.55)', border: 'rgba(192,57,43,0.45)' },
    def: { top: 'rgba(46,134,193,0.55)', bot: 'rgba(31,97,141,0.55)', border: 'rgba(46,134,193,0.45)' },
    standby: { top: 'rgba(127,140,141,0.45)', bot: 'rgba(97,106,107,0.45)', border: 'rgba(127,140,141,0.4)' },
    'force-atk': { top: 'rgba(28,28,28,0.6)', bot: 'rgba(123,36,28,0.55)', border: 'rgba(192,57,43,0.7)' },
    'force-def': { top: 'rgba(28,28,28,0.6)', bot: 'rgba(31,97,141,0.55)', border: 'rgba(46,134,193,0.7)' },
    'force-standby': { top: 'rgba(28,28,28,0.55)', bot: 'rgba(77,86,86,0.5)', border: 'rgba(127,140,141,0.6)' },
    tech: { top: 'rgba(211,84,0,0.55)', bot: 'rgba(160,64,0,0.55)', border: 'rgba(230,126,34,0.55)' },
    magic: { top: 'rgba(142,68,173,0.55)', bot: 'rgba(108,52,131,0.55)', border: 'rgba(155,89,182,0.55)' },
};

function drawCommandCell(ctx, x, y, w, h, meta, slotIndex) {
    const style = CMD_STYLE[meta.cls] || CMD_STYLE.standby;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, style.top);
    g.addColorStop(1, style.bot);
    ctx.fillStyle = g;
    ctx.beginPath();
    const r = 4;
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = style.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '7px "Microsoft JhengHei"';
    ctx.fillText(`#${slotIndex + 1}`, x + w / 2, y + 9);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px "Microsoft JhengHei"';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 1;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;
    ctx.fillText(truncate(meta.name, 5), x + w / 2, y + h - 6);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
}

function drawPoster(ctx, shop, c, r) {
    shop.drawParchmentRect(r.x, r.y, r.w, r.h, 6, 0.88);
    const hov = state.hoverHit && state.hoverHit.id === c.id;
    if (hov) {
        ctx.fillStyle = 'rgba(177, 91, 0, 0.18)';
        ctx.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    }
    drawPetPortrait(ctx, c, r.x + r.w / 2, r.y + 8 + LIST_PORTRAIT / 2 + 6, LIST_PORTRAIT, false);

    ctx.textAlign = 'center';
    ctx.fillStyle = shop.PARCH.ink;
    ctx.font = '9px "Microsoft JhengHei"';
    ctx.fillText(truncate(c.petName, 6), r.x + r.w / 2, r.y + 70);
    ctx.fillStyle = shop.PARCH.inkMuted;
    ctx.font = '8px "Microsoft JhengHei"';
    ctx.fillText(`Lv${c.level}`, r.x + r.w / 2, r.y + 81);
    ctx.fillStyle = shop.PARCH.gold;
    ctx.font = 'bold 9px Georgia';
    ctx.fillText(`${c.price}G`, r.x + r.w / 2, r.y + 92);

    ctx.fillStyle = 'rgba(60,40,20,0.55)';
    ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, 11);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = '7px "Microsoft JhengHei"';
    ctx.fillText(formatRemainShort(c.remainingMs), r.x + r.w / 2, r.y + 12);
    ctx.textAlign = 'left';
}

function drawBoardRows(ctx, shop, W) {
    const layout = getRowLayout(W);
    const exp = state.market.byExpiring;
    const neu = state.market.byNewest;
    state.scrollExpiringX = clampScroll(state.scrollExpiringX, exp.length, layout.listW);
    state.scrollNewestX = clampScroll(state.scrollNewestX, neu.length, layout.listW);

    shop.drawShadowText('🏪 玩家自由買賣', 14, 40, shop.FONT.title, '#e8f8e0');

    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = '10px "Microsoft JhengHei"';
    ctx.fillText('【快到期 · 剩餘少→左】', layout.listX, layout.dailyLabelY);
    ctx.save();
    ctx.beginPath();
    ctx.rect(layout.listX, layout.dailyPosterY, layout.listW, POSTER_H);
    ctx.clip();
    exp.forEach((c, i) => {
        const r = posterRect(i, state.scrollExpiringX, layout.dailyPosterY, layout);
        drawPoster(ctx, shop, c, r);
    });
    ctx.restore();
    if (!exp.length) {
        ctx.fillStyle = shop.PARCH.inkMuted;
        ctx.font = shop.FONT.body;
        ctx.fillText('暫時無人寄賣', layout.listX + 8, layout.dailyPosterY + 50);
    }

    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = '10px "Microsoft JhengHei"';
    ctx.fillText('【最新上架 · 新→左】', layout.listX, layout.regularLabelY);
    ctx.save();
    ctx.beginPath();
    ctx.rect(layout.listX, layout.regularPosterY, layout.listW, POSTER_H);
    ctx.clip();
    neu.forEach((c, i) => {
        const r = posterRect(i, state.scrollNewestX, layout.regularPosterY, layout);
        drawPoster(ctx, shop, c, r);
    });
    ctx.restore();
    if (!neu.length) {
        ctx.fillStyle = shop.PARCH.inkMuted;
        ctx.font = shop.FONT.body;
        ctx.fillText('暫時無人寄賣', layout.listX + 8, layout.regularPosterY + 50);
    }
}

function getZoomLayout(W) {
    const cardW = 248;
    const cardH = 268;
    const cardX = (W - cardW) / 2;
    const cardY = 14;
    const midX = cardX + cardW / 2;
    const btnY = cardY + 228;
    const btnW = 68;
    const gap = 8;
    const totalBtns = btnW * 3 + gap * 2;
    const bx = midX - totalBtns / 2;
    return {
        cardX, cardY, cardW, cardH, midX,
        close: { x: cardX + cardW - 26, y: cardY + 4, w: 22, h: 22 },
        back: { x: cardX + 10, y: cardY + 4, w: 48, h: 22 },
        cmds: { x: bx, y: btnY, w: btnW, h: 26 },
        detail: { x: bx + btnW + gap, y: btnY, w: btnW, h: 26 },
        buy: { x: bx + (btnW + gap) * 2, y: btnY, w: btnW, h: 26 },
        portrait: { x: midX - ZOOM_PORTRAIT / 2, y: cardY + 28, w: ZOOM_PORTRAIT, h: ZOOM_PORTRAIT },
    };
}

function drawIdlePetLarge(ctx, c, L) {
    const p = L.portrait;
    ctx.strokeStyle = 'rgba(43, 26, 10, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
    ctx.clip();
    drawPetPortrait(ctx, c, p.x + p.w / 2, p.y + p.h / 2, Math.min(p.w, p.h) * 0.92, true);
    ctx.restore();
}

function drawZoomMain(ctx, shop, c, L) {
    const pet = listingAsPet(c);
    const bp = calcAbsoluteBP(pet);
    shop.drawShadowText(truncate(c.petName, 10), L.midX, L.cardY + 22, shop.FONT.menu, shop.PARCH.ink, 'center');
    drawIdlePetLarge(ctx, c, L);

    ctx.textAlign = 'center';
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = shop.FONT.body;
    ctx.fillText(`Lv${c.level}`, L.midX, L.cardY + 136);
    ctx.font = '10px "Microsoft JhengHei"';
    ctx.fillText(
        `BP 體${Math.floor(bp.vit || 0)} 力${Math.floor(bp.str || 0)} 強${Math.floor(bp.tgh || 0)} 敏${Math.floor(bp.agi || 0)} 魔${Math.floor(bp.mag || 0)}`,
        L.midX,
        L.cardY + 152
    );
    ctx.fillStyle = shop.PARCH.inkMuted;
    ctx.fillText(`賣家 ${truncate(c.sellerCharName, 8)} · ${formatRemainingTime(c.remainingMs)}`, L.midX, L.cardY + 168);
    ctx.fillStyle = shop.PARCH.gold;
    ctx.font = shop.FONT.gold;
    ctx.fillText(`${c.price}G`, L.midX, L.cardY + 188);

    const canBuy = !c.isOwn && !state.busy;
    for (const [btn, label, key, enabled] of [
        [L.cmds, '指令', 'zcmds', true],
        [L.detail, '詳細', 'zdetail', true],
        [L.buy, c.isOwn ? '自己' : '購買', 'zbuy', canBuy],
    ]) {
        ctx.fillStyle = enabled
            ? (state.hoverBtn === key ? '#8a6f48' : '#5c3a21')
            : '#a09080';
        ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
        ctx.fillStyle = '#f5e6c4';
        ctx.font = shop.FONT.btn;
        ctx.textAlign = 'center';
        ctx.fillText(label, btn.x + btn.w / 2, btn.y + 18);
    }
    ctx.textAlign = 'left';
}

function drawZoomCommands(ctx, shop, c, L) {
    shop.drawShadowText('指令', L.midX, L.cardY + 22, shop.FONT.menu, shop.PARCH.ink, 'center');
    drawIdlePetLarge(ctx, c, {
        ...L,
        portrait: { x: L.midX - 36, y: L.cardY + 28, w: 72, h: 72 },
    });
    const cmds = (c.aiCommands || []).slice(0, 20);
    while (cmds.length < 20) cmds.push('standby');
    const cols = 4;
    const cellW = 52;
    const cellH = 24;
    const ox = L.cardX + 14;
    const oy = L.cardY + 108;
    for (let i = 0; i < 20; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = ox + col * (cellW + 4);
        const y = oy + row * (cellH + 2);
        drawCommandCell(ctx, x, y, cellW, cellH, commandMeta(cmds[i]), i);
    }
    ctx.textAlign = 'left';
    drawSubBackHint(ctx, shop, L);
}

function drawZoomDetail(ctx, shop, c, L) {
    shop.drawShadowText('詳細', L.midX, L.cardY + 22, shop.FONT.menu, shop.PARCH.ink, 'center');
    drawIdlePetLarge(ctx, c, {
        ...L,
        portrait: { x: L.midX - 36, y: L.cardY + 28, w: 72, h: 72 },
    });
    const combat = calcCombatStats(listingAsPet(c));
    const sizeLabel = (() => {
        const book = window.BookSystem;
        if (book?.getPetSizeLabel) {
            const info = book.getPetSizeLabel(listingAsPet(c));
            return info?.label ? `${info.label}（${Number(c.scale || 1).toFixed(2)}）` : null;
        }
        return `體型 ${Number(c.scale || 1).toFixed(2)}`;
    })();
    const lines = [
        `生命 ${combat.maxHp}　魔力 ${combat.maxMp}`,
        `攻擊 ${combat.atk}　防禦 ${combat.def}　敏捷 ${combat.agi}`,
        `最小傷害 ${combat.minDmg}`,
        combat.hitVsRef != null ? `命中率 ${combat.hitVsRef}%` : null,
        combat.dodgeVsRef != null ? `迴避率 ${combat.dodgeVsRef}%` : null,
        sizeLabel,
    ].filter(Boolean);
    ctx.textAlign = 'center';
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = shop.FONT.body;
    lines.forEach((line, i) => {
        ctx.fillText(line, L.midX, L.cardY + 118 + i * 18);
    });
    ctx.textAlign = 'left';
    drawSubBackHint(ctx, shop, L);
}

function drawSubBackHint(ctx, shop, L) {
    ctx.fillStyle = state.hoverBtn === 'zback' ? 'rgba(92,58,33,0.35)' : 'rgba(92,58,33,0.12)';
    ctx.fillRect(L.back.x, L.back.y, L.back.w, L.back.h);
    ctx.fillStyle = shop.PARCH.ink;
    ctx.font = '10px "Microsoft JhengHei"';
    ctx.textAlign = 'center';
    ctx.fillText('返回', L.back.x + L.back.w / 2, L.back.y + 15);
    ctx.textAlign = 'left';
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
    ctx.textAlign = 'left';

    if (state.zoomPanel === 'commands') drawZoomCommands(ctx, shop, c, L);
    else if (state.zoomPanel === 'detail') drawZoomDetail(ctx, shop, c, L);
    else drawZoomMain(ctx, shop, c, L);
}

function manageSlotRect(i) {
    return { x: 16, y: 50 + i * 38, w: 288, h: 34 };
}

function ownedPetRect(i) {
    return { x: 18, y: 188 + i * 16, w: 200, h: 15 };
}

function getManageButtons() {
    return {
        list: { x: 220, y: 236, w: 80, h: 24 },
    };
}

function drawManage(ctx, shop, W) {
    shop.drawShadowText('📦 寄賣寵物管理', 14, 40, shop.FONT.title, '#e8f8e0');
    shop.drawParchmentRect(12, 44, 296, 126, 8, 0.7);
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = '10px "Microsoft JhengHei"';
    ctx.fillText(`進行中 ${state.mine.length}/${MAX_SLOTS}（手續費 10% 上架即扣）`, 18, 58);

    for (let i = 0; i < MAX_SLOTS; i++) {
        const r = manageSlotRect(i);
        const c = state.mine[i];
        shop.drawParchmentRect(r.x, r.y, r.w, r.h, 6, c ? 0.85 : 0.4);
        if (!c) {
            ctx.fillStyle = shop.PARCH.inkMuted;
            ctx.font = shop.FONT.hint;
            ctx.fillText('空位', r.x + 12, r.y + 22);
            continue;
        }
        drawPetPortrait(ctx, c, r.x + 18, r.y + 17, 28, false);
        ctx.fillStyle = shop.PARCH.ink;
        ctx.font = '11px "Microsoft JhengHei"';
        ctx.fillText(truncate(c.petName, 8), r.x + 40, r.y + 14);
        if (c.status === 'sold') {
            ctx.fillStyle = '#c62828';
            ctx.font = 'bold 11px "Microsoft JhengHei"';
            ctx.fillText('-SOLD-', r.x + 40, r.y + 28);
            const claim = { x: r.x + r.w - 68, y: r.y + 4, w: 56, h: 26 };
            ctx.fillStyle = state.hoverBtn === `claim_${c.id}` ? '#8a6f48' : '#5c3a21';
            ctx.fillRect(claim.x, claim.y, claim.w, claim.h);
            ctx.fillStyle = '#f5e6c4';
            ctx.font = shop.FONT.btn;
            ctx.textAlign = 'center';
            ctx.fillText('領錢', claim.x + claim.w / 2, claim.y + 18);
            ctx.textAlign = 'left';
        } else {
            ctx.fillStyle = shop.PARCH.inkMuted;
            ctx.font = '9px "Microsoft JhengHei"';
            ctx.fillText(`${c.price}G · ${formatRemainShort(c.remainingMs)}`, r.x + 40, r.y + 28);
            const cancel = { x: r.x + r.w - 68, y: r.y + 4, w: 56, h: 26 };
            ctx.fillStyle = state.hoverBtn === `cancel_${c.id}` ? '#8a6f48' : '#5c3a21';
            ctx.fillRect(cancel.x, cancel.y, cancel.w, cancel.h);
            ctx.fillStyle = '#f5e6c4';
            ctx.font = shop.FONT.btn;
            ctx.textAlign = 'center';
            ctx.fillText('收回', cancel.x + cancel.w / 2, cancel.y + 18);
            ctx.textAlign = 'left';
        }
    }

    shop.drawParchmentRect(12, 174, 296, 90, 6, 0.55);
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = '9px "Microsoft JhengHei"';
    ctx.fillText('我的寵物（點選後按寄賣）', 18, 186);
    const pets = state.ownedPets.slice(0, 5);
    if (!pets.length) {
        ctx.fillStyle = shop.PARCH.inkMuted;
        ctx.fillText('沒有可寄賣寵物', 18, 208);
    } else {
        pets.forEach((p, i) => {
            const r = ownedPetRect(i);
            const sel = state.selectedOwnedPetId === p.pet_id;
            const blocked = Number(p.is_active) === 1;
            if (sel) {
                ctx.fillStyle = 'rgba(177,91,0,0.22)';
                ctx.fillRect(r.x, r.y, r.w, r.h);
            }
            ctx.fillStyle = blocked ? shop.PARCH.disabled : shop.PARCH.ink;
            ctx.font = '10px "Microsoft JhengHei"';
            const tag = blocked ? '（出戰中）' : '';
            ctx.fillText(
                `${truncate(p.pet_name, 8)} Lv${p.level}${tag}`,
                r.x + 4,
                r.y + 12
            );
        });
    }

    const listBtn = getManageButtons().list;
    const canList = state.mine.length < MAX_SLOTS && state.ownedPets.some((p) => !Number(p.is_active));
    ctx.fillStyle = canList
        ? (state.hoverBtn === 'list' ? '#8a6f48' : '#5c3a21')
        : '#a09080';
    ctx.fillRect(listBtn.x, listBtn.y, listBtn.w, listBtn.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = shop.FONT.btn;
    ctx.textAlign = 'center';
    ctx.fillText('寄賣', listBtn.x + listBtn.w / 2, listBtn.y + 17);
    ctx.textAlign = 'left';
}

function drawBuyConfirm(ctx, shop, W, H) {
    const pb = state.pendingBuy;
    if (!pb) return;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, W, H);
    const d = { x: 40, y: 90, w: 240, h: 130, r: 10 };
    shop.drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.95);
    shop.drawShadowText('確認購買', d.x + d.w / 2, d.y + 28, shop.FONT.menu, shop.PARCH.ink, 'center');
    ctx.textAlign = 'center';
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = shop.FONT.body;
    ctx.fillText(`${truncate(pb.petName, 10)} · ${pb.price}G`, d.x + d.w / 2, d.y + 56);
    ctx.fillText(`持有 ${shop.shopGold}G`, d.x + d.w / 2, d.y + 76);
    const confirm = { x: d.x + 24, y: d.y + 92, w: 88, h: 26 };
    const cancel = { x: d.x + 128, y: d.y + 92, w: 88, h: 26 };
    pb._confirm = confirm;
    pb._cancel = cancel;
    ctx.fillStyle = state.hoverBtn === 'bconfirm' ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(confirm.x, confirm.y, confirm.w, confirm.h);
    ctx.fillStyle = state.hoverBtn === 'bcancel' ? 'rgba(92,58,33,0.28)' : 'rgba(92,58,33,0.12)';
    ctx.fillRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.strokeStyle = shop.PARCH.inkSoft;
    ctx.strokeRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = shop.FONT.btn;
    ctx.fillText('確認', confirm.x + confirm.w / 2, confirm.y + 18);
    ctx.fillStyle = shop.PARCH.ink;
    ctx.fillText('取消', cancel.x + cancel.w / 2, cancel.y + 18);
    ctx.textAlign = 'left';
}

function drawListDialog(ctx, shop, W, H) {
    const ps = state.pendingList;
    if (!ps) return;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, W, H);
    const d = { x: 28, y: 48, w: 264, h: 220, r: 10 };
    shop.drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.95);
    const title = ps.step === 1 ? '設定售價' : '確認寄賣';
    shop.drawShadowText(title, d.x + d.w / 2, d.y + 24, shop.FONT.menu, shop.PARCH.ink, 'center');
    ctx.textAlign = 'center';
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = shop.FONT.body;
    ctx.fillText(truncate(ps.petName, 12), d.x + d.w / 2, d.y + 48);
    const fee = feeFor(ps.price);
    if (ps.step === 1) {
        ctx.fillText('售價（點中間數字可輸入）', d.x + d.w / 2, d.y + 72);
        ctx.fillText(`手續費 ${fee}G（不退）`, d.x + d.w / 2, d.y + 92);
        ctx.fillText(`持有 ${shop.shopGold}G`, d.x + d.w / 2, d.y + 112);
        const minus = { x: d.x + 40, y: d.y + 128, w: 36, h: 26 };
        const plus = { x: d.x + 188, y: d.y + 128, w: 36, h: 26 };
        const priceHit = { x: d.x + 84, y: d.y + 126, w: 96, h: 30 };
        ps._minus = minus;
        ps._plus = plus;
        ps._priceHit = priceHit;
        for (const [btn, label, key] of [[minus, '-', 'lminus'], [plus, '+', 'lplus']]) {
            ctx.fillStyle = state.hoverBtn === key ? 'rgba(92,58,33,0.28)' : 'rgba(92,58,33,0.12)';
            ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
            ctx.strokeStyle = shop.PARCH.inkSoft;
            ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
            ctx.fillStyle = shop.PARCH.ink;
            ctx.font = 'bold 16px Arial';
            ctx.fillText(label, btn.x + btn.w / 2, btn.y + 18);
        }
        ctx.fillStyle = state.hoverBtn === 'lprice' ? 'rgba(92,58,33,0.28)' : 'rgba(245,230,196,0.75)';
        ctx.fillRect(priceHit.x, priceHit.y, priceHit.w, priceHit.h);
        ctx.strokeStyle = shop.PARCH.inkSoft;
        ctx.strokeRect(priceHit.x + 0.5, priceHit.y + 0.5, priceHit.w - 1, priceHit.h - 1);
        ctx.fillStyle = shop.PARCH.gold;
        ctx.font = shop.FONT.gold;
        ctx.fillText(String(ps.price), priceHit.x + priceHit.w / 2, priceHit.y + 21);
    } else {
        ctx.fillText(`售價 ${ps.price}G`, d.x + d.w / 2, d.y + 72);
        ctx.fillText(`將扣除手續費 ${fee}G`, d.x + d.w / 2, d.y + 94);
        ctx.fillText('寄賣期限 7 日 · 取消不退費', d.x + d.w / 2, d.y + 116);
    }
    const confirm = { x: d.x + 28, y: d.y + 174, w: 96, h: 28 };
    const cancel = { x: d.x + 140, y: d.y + 174, w: 96, h: 28 };
    ps._confirm = confirm;
    ps._cancel = cancel;
    ctx.fillStyle = state.hoverBtn === 'lconfirm' ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(confirm.x, confirm.y, confirm.w, confirm.h);
    ctx.fillStyle = state.hoverBtn === 'lcancel' ? 'rgba(92,58,33,0.28)' : 'rgba(92,58,33,0.12)';
    ctx.fillRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.strokeStyle = shop.PARCH.inkSoft;
    ctx.strokeRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = shop.FONT.btn;
    ctx.fillText(ps.step === 1 ? '下一步' : '確認寄賣', confirm.x + confirm.w / 2, confirm.y + 19);
    ctx.fillStyle = shop.PARCH.ink;
    ctx.fillText('取消', cancel.x + cancel.w / 2, cancel.y + 19);
    ctx.textAlign = 'left';
}

function drawActionDialog(ctx, shop, W, H) {
    const pa = state.pendingAction;
    if (!pa) return;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, W, H);
    const d = { x: 40, y: 100, w: 240, h: 120, r: 10 };
    shop.drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.95);
    const title = pa.kind === 'claim' ? '領取售價' : '收回寵物';
    shop.drawShadowText(title, d.x + d.w / 2, d.y + 26, shop.FONT.menu, shop.PARCH.ink, 'center');
    ctx.textAlign = 'center';
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = shop.FONT.body;
    if (pa.kind === 'claim') {
        ctx.fillText(`${truncate(pa.petName, 10)} +${pa.price}G`, d.x + d.w / 2, d.y + 54);
    } else {
        ctx.fillText(`${truncate(pa.petName, 10)}（手續費不退）`, d.x + d.w / 2, d.y + 54);
    }
    const confirm = { x: d.x + 24, y: d.y + 78, w: 88, h: 26 };
    const cancel = { x: d.x + 128, y: d.y + 78, w: 88, h: 26 };
    pa._confirm = confirm;
    pa._cancel = cancel;
    ctx.fillStyle = state.hoverBtn === 'aconfirm' ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(confirm.x, confirm.y, confirm.w, confirm.h);
    ctx.fillStyle = state.hoverBtn === 'acancel' ? 'rgba(92,58,33,0.28)' : 'rgba(92,58,33,0.12)';
    ctx.fillRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.strokeStyle = shop.PARCH.inkSoft;
    ctx.strokeRect(cancel.x, cancel.y, cancel.w, cancel.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = shop.FONT.btn;
    ctx.fillText('確認', confirm.x + confirm.w / 2, confirm.y + 18);
    ctx.fillStyle = shop.PARCH.ink;
    ctx.fillText('取消', cancel.x + cancel.w / 2, cancel.y + 18);
    ctx.textAlign = 'left';
}

export function drawPetConsignView(ctx, shop, W, H) {
    if (state.mode === 'market') drawBoardRows(ctx, shop, W);
    else if (state.mode === 'manage') drawManage(ctx, shop, W);

    if (state.zoomId) drawZoom(ctx, shop, W, H);
    if (state.pendingBuy) drawBuyConfirm(ctx, shop, W, H);
    if (state.pendingList) drawListDialog(ctx, shop, W, H);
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

export function updatePetConsignHover(px, py, shop, W, H) {
    state.hoverHit = null;
    state.hoverBtn = null;
    if (state.pendingAction) {
        if (shopInRect(px, py, state.pendingAction._confirm || {})) state.hoverBtn = 'aconfirm';
        else if (shopInRect(px, py, state.pendingAction._cancel || {})) state.hoverBtn = 'acancel';
        return;
    }
    if (state.pendingList) {
        const ps = state.pendingList;
        if (shopInRect(px, py, ps._confirm || {})) state.hoverBtn = 'lconfirm';
        else if (shopInRect(px, py, ps._cancel || {})) state.hoverBtn = 'lcancel';
        else if (ps.step === 1) {
            if (shopInRect(px, py, ps._minus || {})) state.hoverBtn = 'lminus';
            else if (shopInRect(px, py, ps._plus || {})) state.hoverBtn = 'lplus';
            else if (shopInRect(px, py, ps._priceHit || {})) state.hoverBtn = 'lprice';
        }
        return;
    }
    if (state.pendingBuy) {
        if (shopInRect(px, py, state.pendingBuy._confirm || {})) state.hoverBtn = 'bconfirm';
        else if (shopInRect(px, py, state.pendingBuy._cancel || {})) state.hoverBtn = 'bcancel';
        return;
    }
    if (state.zoomId) {
        const L = getZoomLayout(W);
        if (shopInRect(px, py, L.close)) state.hoverBtn = 'zclose';
        else if (state.zoomPanel !== 'main' && shopInRect(px, py, L.back)) state.hoverBtn = 'zback';
        else if (state.zoomPanel === 'main') {
            if (shopInRect(px, py, L.cmds)) state.hoverBtn = 'zcmds';
            else if (shopInRect(px, py, L.detail)) state.hoverBtn = 'zdetail';
            else if (shopInRect(px, py, L.buy)) state.hoverBtn = 'zbuy';
        }
        return;
    }
    if (state.mode === 'market') {
        state.hoverHit = hitTestBoard(px, py, W);
        return;
    }
    if (shopInRect(px, py, getManageButtons().list)) state.hoverBtn = 'list';
    for (const c of state.mine) {
        const idx = state.mine.indexOf(c);
        const r = manageSlotRect(idx);
        if (c.status === 'sold') {
            const claim = { x: r.x + r.w - 68, y: r.y + 4, w: 56, h: 26 };
            if (shopInRect(px, py, claim)) state.hoverBtn = `claim_${c.id}`;
        } else if (c.status === 'active') {
            const cancel = { x: r.x + r.w - 68, y: r.y + 4, w: 56, h: 26 };
            if (shopInRect(px, py, cancel)) state.hoverBtn = `cancel_${c.id}`;
        }
    }
    state.ownedPets.slice(0, 5).forEach((p, i) => {
        if (shopInRect(px, py, ownedPetRect(i))) state.hoverBtn = `pet_${p.pet_id}`;
    });
}

async function executeBuy(shop) {
    const pb = state.pendingBuy;
    if (!pb || state.busy) return;
    const username = getUsername();
    const charId = shop.getPlayerCharId();
    state.busy = true;
    try {
        const res = await fetch(`${API_BASE}${PET_CONSIGN_API}/buy`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, charId, listingId: pb.id }),
        });
        const data = await res.json();
        if (!data.success) {
            shop.playDeclineSound();
            shop.showToast(`❌ ${data.message || '購買失敗'}`);
            return;
        }
        shop.playCoinSound();
        if (typeof data.gold === 'number') shop.shopGold = data.gold;
        shop.showToast(`✅ 已購買 ${data.petName || pb.petName}`);
        state.pendingBuy = null;
        closePetConsignZoom();
        await loadMarket(shop);
    } catch (_) {
        shop.playDeclineSound();
        shop.showToast('❌ 連線失敗');
    } finally {
        state.busy = false;
    }
}

async function executeList(shop) {
    const ps = state.pendingList;
    if (!ps || state.busy) return;
    const username = getUsername();
    const charId = shop.getPlayerCharId();
    state.busy = true;
    try {
        const res = await fetch(`${API_BASE}${PET_CONSIGN_API}/list`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, charId, petId: ps.petId, price: ps.price }),
        });
        const data = await res.json();
        if (!data.success) {
            shop.playDeclineSound();
            shop.showToast(`❌ ${data.message || '寄賣失敗'}`);
            return;
        }
        shop.playCoinSound();
        if (typeof data.gold === 'number') shop.shopGold = data.gold;
        shop.showToast(`✅ 已寄賣（手續費 -${data.fee || 0}G）`);
        state.pendingList = null;
        state.selectedOwnedPetId = null;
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
        const path = pa.kind === 'claim' ? 'claim' : 'reclaim';
        const body = pa.kind === 'claim'
            ? { username, listingId: pa.id }
            : { username, charId, listingId: pa.id };
        const res = await fetch(`${API_BASE}${PET_CONSIGN_API}/${path}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!data.success) {
            shop.playDeclineSound();
            shop.showToast(`❌ ${data.message || '操作失敗'}`);
            return;
        }
        shop.playCoinSound();
        if (typeof data.gold === 'number') shop.shopGold = data.gold;
        if (pa.kind === 'claim') shop.showToast(`✅ 領取 +${data.earned || pa.price}G`);
        else shop.showToast(`✅ 已收回 ${data.petName || pa.petName}`);
        state.pendingAction = null;
        await loadMine(shop);
    } catch (_) {
        shop.playDeclineSound();
        shop.showToast('❌ 連線失敗');
    } finally {
        state.busy = false;
    }
}

export function handlePetConsignPointerDown(px, py, shop, W, H) {
    updatePetConsignHover(px, py, shop, W, H);

    if (state.pendingAction) {
        if (state.hoverBtn === 'aconfirm') executeAction(shop);
        else if (state.hoverBtn === 'acancel') state.pendingAction = null;
        return true;
    }
    if (state.pendingList) {
        const ps = state.pendingList;
        if (ps.step === 1) {
            const canvas = shop.canvas || document.getElementById('petShopCanvas');
            if (handleQtyPointerDown(px, py, shopInRect, {
                canvas,
                minus: ps._minus,
                plus: ps._plus,
                qtyHit: ps._priceHit,
                getQty: () => ps.price,
                setQty: (price) => { ps.price = price; },
                getMaxQty: () => 99999999,
            })) return true;
        } else {
            commitShopQtyInput();
        }
        if (state.hoverBtn === 'lconfirm') {
            commitShopQtyInput();
            if (ps.step === 1) {
                const fee = feeFor(ps.price);
                if (shop.shopGold < fee) {
                    shop.playDeclineSound();
                    shop.showToast(`❌ 金幣不足，需手續費 ${fee}G`);
                } else {
                    hideShopQtyInput();
                    ps.step = 2;
                }
            } else {
                executeList(shop);
            }
        } else if (state.hoverBtn === 'lcancel') {
            if (ps.step === 2) {
                ps.step = 1;
            } else {
                hideShopQtyInput();
                state.pendingList = null;
            }
        }
        return true;
    }
    if (state.pendingBuy) {
        if (state.hoverBtn === 'bconfirm') executeBuy(shop);
        else if (state.hoverBtn === 'bcancel') state.pendingBuy = null;
        return true;
    }
    if (state.zoomId) {
        if (state.hoverBtn === 'zclose') closePetConsignZoom();
        else if (state.hoverBtn === 'zback') state.zoomPanel = 'main';
        else if (state.hoverBtn === 'zcmds') state.zoomPanel = 'commands';
        else if (state.hoverBtn === 'zdetail') state.zoomPanel = 'detail';
        else if (state.hoverBtn === 'zbuy') {
            const c = findZoomListing();
            if (!c || c.isOwn) {
                shop.playDeclineSound();
            } else if (shop.shopGold < c.price) {
                shop.playDeclineSound();
                shop.showToast(`❌ 金幣不足 ${c.price}G`);
            } else {
                state.pendingBuy = { id: c.id, petName: c.petName, price: c.price };
            }
        }
        return true;
    }

    if (state.mode === 'market') {
        const hit = hitTestBoard(px, py, W);
        if (hit) {
            state.zoomId = hit.id;
            state.zoomAnim = 0;
            state.zoomPanel = 'main';
            return true;
        }
        return false;
    }

    if (state.hoverBtn === 'list') {
        if (state.mine.length >= MAX_SLOTS) {
            shop.playDeclineSound();
            shop.showToast(`❌ 最多 ${MAX_SLOTS} 隻寄賣`);
        } else {
            const pet = state.ownedPets.find((p) => p.pet_id === state.selectedOwnedPetId);
            if (!pet) {
                shop.playDeclineSound();
                shop.showToast('❌ 請先選擇寵物');
            } else if (Number(pet.is_active) === 1) {
                shop.playDeclineSound();
                shop.showToast('❌ 出戰中寵物不可寄賣');
            } else {
                state.pendingList = {
                    step: 1,
                    petId: pet.pet_id,
                    petName: pet.pet_name,
                    price: 100,
                };
            }
        }
        return true;
    }
    if (state.hoverBtn && state.hoverBtn.startsWith('pet_')) {
        const pid = Number(state.hoverBtn.slice(4));
        const pet = state.ownedPets.find((p) => p.pet_id === pid);
        if (pet && Number(pet.is_active) === 1) {
            shop.playDeclineSound();
            shop.showToast('❌ 出戰中不可寄賣');
        } else {
            state.selectedOwnedPetId = pid;
        }
        return true;
    }
    for (const c of state.mine) {
        if (state.hoverBtn === `claim_${c.id}`) {
            state.pendingAction = { kind: 'claim', id: c.id, petName: c.petName, price: c.price };
            return true;
        }
        if (state.hoverBtn === `cancel_${c.id}`) {
            state.pendingAction = { kind: 'reclaim', id: c.id, petName: c.petName };
            return true;
        }
    }
    return false;
}

export function petConsignWheel(deltaY, W, py) {
    if (state.mode !== 'market' || state.zoomId || state.pendingBuy) return;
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

export function petConsignPointerDownScroll(px, py, W) {
    if (state.mode !== 'market' || state.zoomId || state.pendingBuy) return false;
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

export function petConsignPointerMoveScroll(px, W) {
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

export function petConsignPointerUpScroll() {
    const moved = state.touchScroll.moved;
    state.touchScroll.active = false;
    return moved;
}
