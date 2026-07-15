// shop/magic_shop.js — 摩拉村魔術店（320×320 羊皮紙浮動面板）

import { animateMode7Zoom, getMode7ZoomFactor } from '../modules/rendering.js';
import { player, snapPlayerToGrid } from '../modules/player.js';
import { sendPlayerState } from '../modules/network.js';
import { drawShopScene, fillShopFallback } from './shop_bg.js';
import { handleQtyPointerDown, hideShopQtyInput, commitShopQtyInput } from './shop_qty.js';
import { isAnyShopBlocking } from './trade_shop_mutex.js';
import {
    drawShopMainMenuRow,
    getShopFooterHint,
    layoutShopDetailPanel,
} from './shop_ui_shared.js';
import { createShopDetailController } from './shop_detail_helpers.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const W = 320;
const H = 320;
const ENTRY_ZOOM = 0.32;

const VIEW = { MAIN: 'main', BUY: 'buy', SELL: 'sell', SKILL: 'skill', FORGET: 'forget' };

const PARCH = {
    ink: '#2b1a0a',
    inkSoft: '#5c3a21',
    inkMuted: '#70543e',
    gold: '#b15b00',
    hover: 'rgba(92, 58, 33, 0.18)',
    select: '#b15b00',
    disabled: '#a09080',
};

const FONT = {
    title: 'bold 14px "Microsoft JhengHei"',
    menu: 'bold 13px "Microsoft JhengHei"',
    body: '12px "Microsoft JhengHei"',
    gold: 'bold 14px Georgia',
    btn: 'bold 12px "Microsoft JhengHei"',
    hint: '11px "Microsoft JhengHei"',
    skillTitle: 'bold 15px "Microsoft JhengHei"',
    skillRow: 'bold 14px "Microsoft JhengHei"',
    skillMeta: '12px "Microsoft JhengHei"',
};

// 版面常數
const GOLD_BADGE = { x: 218, y: 8, w: 94, h: 28, r: 6 };
const MAIN_PANEL = { x: 12, y: 8, w: 296, h: 142, r: 8 };
const MAIN_ROW_H = 24;
const MAIN_OPTS_START = 38;
const BUY_PANEL = { x: 12, y: 8, w: 296, h: 280, r: 8 };
const BUY_LIST_TOP = 34;
const BUY_LIST_PAD = 8;
const BUY_LIST_BOTTOM_PAD = 10;
const BACK_BTN = { x: 16, y: 274, w: 88, h: 28 };
const BUY_DIALOG = { x: 36, y: 64, w: 248, h: 168, r: 10 };

const SELL_COUNTER_X = 16;
const SELL_COUNTER_Y = 36;
const SELL_COUNTER_W = 288;

const INV_COLS = 5;
const INV_SLOTS = 20;

const mainOptions = [
    { icon: '🛒', label: '買', action: 'buy', disabled: false },
    { icon: '💰', label: '賣', action: 'sell' },
    { icon: '📖', label: '學習技能', action: 'skill' },
    { icon: '🗑️', label: '忘記技能', action: 'forget' },
];

const buyCatalog = [{ itemId: 2, price: 50 }];

const BUY_ROW_H = 44;
const BUY_ICON_BOX = 36;

let canvas = null;
let ctx = null;
let bgImage = null;
let bgLoaded = false;
let animFrame = null;
let visible = false;

let entryGridX = 6;
let savedZoom = 1.0;
let currentView = VIEW.MAIN;

let shopGold = 0;
let username = null;
let shopInventory = new Array(20).fill(null);

let hoverIndex = -1;
let hoverBuyIndex = -1;
let hoverInvSlot = -1;
let hoverBtn = null;

let particles = [];
let ambientTimer = 0;
let toastMsg = '';
let toastTimer = 0;

let pendingSell = null;
let pendingBuy = null;
let skillCatalog = [];
let skillCanLearnMore = true;
let skillSlotMax = 10;
let hoverSkillIndex = -1;
let skillScrollOffset = 0;
let buyScrollOffset = 0;
let pendingLearn = null;
let pendingForget = null;
let detailCtrl = null;
let forgetCatalog = [];
let skillTouchScroll = { active: false, pointerId: null, startY: 0, startOffset: 0, moved: false, consumeTap: false };
let buyTouchScroll = { active: false, pointerId: null, startY: 0, startOffset: 0, moved: false };
let drag = { active: false, fromSlot: -1, ghostX: 0, ghostY: 0 };
let sellZoneHot = false;

// 賣物背包格 — 由 SELL_BAG 動態計算
let bagSlotSize = 34;
let bagGap = 6;
let bagOriginX = 0;
let bagOriginY = 0;

// 收購櫃檯／背包 — computeSellLayout 動態計算
let sellCounterLayout = { x: SELL_COUNTER_X, y: SELL_COUNTER_Y, w: SELL_COUNTER_W, h: 54, r: 8 };
let sellBagLayout = { x: SELL_COUNTER_X, y: 98, w: SELL_COUNTER_W, h: 168, r: 8 };
let sellBtnMinus = null;
let sellBtnPlus = null;
let sellBtnConfirm = null;
let sellQtyHit = null;
let sellDropZone = null;

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function isMagicSkillTutorial() {
    return window.TutorialSystem?.getStep?.() === 'learn_skill'
        && window.TutorialSystem?.getClassChoice?.() === 'mage';
}

function magicSkillTutorialPhase() {
    return window.TutorialSystem?.getSkillTutorialPhase?.() || 'main';
}

function getPlayerCharId() {
    if (player.char_id) return player.char_id;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').char_id || null;
    } catch {
        return null;
    }
}

function playCoinSound() {
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(987.77, audioCtx.currentTime);
        osc.frequency.setValueAtTime(1318.51, audioCtx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
    } catch (e) {}
}

function playDeclineSound() {
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(120, audioCtx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
    } catch (e) {}
}

function showToast(msg) {
    toastMsg = msg;
    toastTimer = 150;
}

function getUsername() {
    try {
        const data = JSON.parse(localStorage.getItem('game_user_data') || '{}');
        return data.username || null;
    } catch {
        return null;
    }
}

function getSellUnitPrice(itemId) {
    const info = window.getItemInfo?.(itemId);
    if (!info || info.price == null) return null;
    return info.price;
}

function computeSellLayout() {
    const pad = 12;
    const titleH = 22;
    const counterH = pendingSell ? 118 : 54;

    sellCounterLayout = {
        x: SELL_COUNTER_X,
        y: SELL_COUNTER_Y,
        w: SELL_COUNTER_W,
        h: counterH,
        r: 8,
    };

    const dropH = pendingSell ? 52 : 26;
    sellDropZone = {
        x: sellCounterLayout.x + 10,
        y: sellCounterLayout.y + 24,
        w: sellCounterLayout.w - 20,
        h: dropH,
    };

    const btnRowY = sellDropZone.y + sellDropZone.h + 8;
    sellBtnMinus = { x: sellCounterLayout.x + 12, y: btnRowY, w: 32, h: 24 };
    sellBtnPlus = { x: sellCounterLayout.x + 88, y: btnRowY, w: 32, h: 24 };
    sellBtnConfirm = { x: sellCounterLayout.x + 186, y: btnRowY, w: 94, h: 24 };
    sellQtyHit = { x: sellBtnMinus.x + 34, y: sellBtnMinus.y - 2, w: 48, h: sellBtnMinus.h + 4 };

    sellBagLayout = {
        x: SELL_COUNTER_X,
        y: sellCounterLayout.y + counterH + 8,
        w: SELL_COUNTER_W,
        h: BACK_BTN.y - (sellCounterLayout.y + counterH + 8) - 6,
        r: 8,
    };

    bagOriginX = sellBagLayout.x + pad;
    bagOriginY = sellBagLayout.y + pad + titleH;
    const innerW = sellBagLayout.w - pad * 2;
    const innerH = sellBagLayout.y + sellBagLayout.h - pad - bagOriginY;
    bagGap = 5;
    const slotW = Math.floor((innerW - bagGap * (INV_COLS - 1)) / INV_COLS);
    const slotH = Math.floor((innerH - bagGap * 3) / 4);
    bagSlotSize = Math.min(slotW, slotH, 36);
}

function slotRect(index) {
    const col = index % INV_COLS;
    const row = Math.floor(index / INV_COLS);
    return {
        x: bagOriginX + col * (bagSlotSize + bagGap),
        y: bagOriginY + row * (bagSlotSize + bagGap),
        w: bagSlotSize,
        h: bagSlotSize,
    };
}

function hitInvSlot(px, py) {
    for (let i = 0; i < INV_SLOTS; i++) {
        const r = slotRect(i);
        if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return i;
    }
    return -1;
}

function inRect(px, py, r) {
    return r && px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
}

function inSellZone(px, py) {
    return inRect(px, py, sellDropZone);
}

function drawShadowText(text, x, y, font, color, align) {
    ctx.font = font;
    ctx.textAlign = align || 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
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

function createMagicSparkle(x, y) {
    const hues = [200, 260, 280, 220, 300];
    for (let i = 0; i < 4; i++) {
        particles.push({
            x: x + (Math.random() - 0.5) * 20,
            y: y + (Math.random() - 0.5) * 12,
            vx: (Math.random() - 0.5) * 0.6,
            vy: -Math.random() * 1.4 - 0.2,
            alpha: 1,
            size: Math.random() * 2.5 + 1,
            glow: true,
            color: `hsl(${hues[Math.floor(Math.random() * hues.length)]}, 85%, 72%)`,
        });
    }
}

function createSparks(x, y) {
    createMagicSparkle(x, y);
}

function drawHeader() {
    if (currentView !== VIEW.MAIN) {
        drawShadowText('🔮 魔術店', 14, 24, FONT.title, '#e8d4ff');
    }
    drawParchmentRect(GOLD_BADGE.x, GOLD_BADGE.y, GOLD_BADGE.w, GOLD_BADGE.h, GOLD_BADGE.r);
    ctx.fillStyle = PARCH.inkSoft;
    ctx.font = FONT.body;
    ctx.fillText('💰', GOLD_BADGE.x + 8, GOLD_BADGE.y + 19);
    ctx.textAlign = 'right';
    ctx.fillStyle = PARCH.gold;
    ctx.font = FONT.gold;
    ctx.fillText(`${shopGold}G`, GOLD_BADGE.x + GOLD_BADGE.w - 8, GOLD_BADGE.y + 19);
    ctx.textAlign = 'left';
}

function drawBackButton() {
    if (currentView === VIEW.MAIN) return;
    const hov = hoverBtn === 'back';
    if (hov) drawParchmentRect(BACK_BTN.x - 2, BACK_BTN.y - 2, BACK_BTN.w + 4, BACK_BTN.h + 4, 6, 0.7);
    else drawParchmentRect(BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h, 6, 0.55);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.btn;
    ctx.fillText('⬅ 返回', BACK_BTN.x + 16, BACK_BTN.y + 19);
}

function drawFooterHint() {
    const hint = getShopFooterHint({
        pendingDetail: detailCtrl?.isOpen,
        detailScrollMax: detailCtrl?.getScrollMax() ?? 0,
        currentView,
        hasList: currentView === VIEW.BUY || currentView === VIEW.SKILL || currentView === VIEW.FORGET,
    });
    drawShadowText(hint, W / 2, H - 10, FONT.hint, '#f5e6c4', 'center');
}

function makeDetailCtrl() {
    return createShopDetailController({
        get ctx() { return ctx; },
        W,
        H,
        buyCatalog,
        get skillCatalog() { return skillCatalog; },
        get forgetCatalog() { return forgetCatalog; },
        get shopInventory() { return shopInventory; },
        getItemInfo: (id) => window.getItemInfo?.(id),
        formatShopStatsPreview,
        get skillCanLearnMore() { return skillCanLearnMore; },
        drawParchmentRect,
        FONT,
        drawInvSlot,
        drawItemIconInBox,
        getSellUnitPrice,
        showToast,
        playDeclineSound,
        openBuyConfirm,
        openLearnConfirm,
        openSellConfirm,
        openForgetConfirm,
    });
}

function drawMainView() {
    const p = MAIN_PANEL;
    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);

    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.title;
    ctx.fillText('🔮 魔術店', p.x + 12, p.y + 22);
    ctx.strokeStyle = 'rgba(92, 58, 33, 0.5)';
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y + 28);
    ctx.lineTo(p.x + p.w - 12, p.y + 28);
    ctx.stroke();

    const startY = p.y + MAIN_OPTS_START;
    mainOptions.forEach((opt, index) => {
        const itemY = startY + index * MAIN_ROW_H;
        const rowX = p.x + 10;
        const rowW = p.w - 20;
        drawShopMainMenuRow(ctx, {
            x: rowX,
            y: itemY - 4,
            w: rowW,
            h: MAIN_ROW_H - 4,
            hover: hoverIndex === index,
        }, opt, FONT, !!opt.disabled);
    });
}

const SKILL_ROW_H = 36;
const SKILL_PANEL = { x: 12, y: 8, w: 296, h: 280, r: 8 };
const SKILL_LIST_TOP = 34;
const SKILL_LIST_PAD = 8;
const LEARN_DIALOG = { x: 36, y: 58, w: 248, h: 152, r: 10 };

function getActiveSkillCatalog() {
    return currentView === VIEW.FORGET ? forgetCatalog : skillCatalog;
}

function skillListMetrics() {
    const catalog = getActiveSkillCatalog();
    const p = SKILL_PANEL;
    const listY = p.y + SKILL_LIST_TOP;
    const listH = p.h - SKILL_LIST_TOP - 10;
    const contentH = catalog.length * SKILL_ROW_H;
    const maxScroll = Math.max(0, contentH - listH);
    if (skillScrollOffset > maxScroll) skillScrollOffset = maxScroll;
    return { listY, listH, contentH, maxScroll };
}

function skillRowRect(index) {
    const p = SKILL_PANEL;
    const { listY } = skillListMetrics();
    const y = listY + index * SKILL_ROW_H - skillScrollOffset;
    return { x: p.x + SKILL_LIST_PAD, y, w: p.w - SKILL_LIST_PAD * 2 - 12, h: SKILL_ROW_H - 4 };
}

function drawSkillScrollbar(listY, listH, contentH, maxScroll) {
    if (maxScroll <= 0) return;
    const trackX = SKILL_PANEL.x + SKILL_PANEL.w - 10;
    const trackY = listY + 4;
    const trackH = listH - 8;
    const thumbH = Math.max(24, trackH * (listH / contentH));
    const thumbY = trackY + (skillScrollOffset / maxScroll) * (trackH - thumbH);
    ctx.fillStyle = 'rgba(92, 58, 33, 0.15)';
    ctx.fillRect(trackX, trackY, 6, trackH);
    ctx.fillStyle = 'rgba(92, 58, 33, 0.55)';
    ctx.fillRect(trackX, thumbY, 6, thumbH);
}

function drawSkillView() {
    const p = SKILL_PANEL;
    const isForget = currentView === VIEW.FORGET;
    const catalog = getActiveSkillCatalog();
    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.skillTitle;
    ctx.fillText(
        isForget ? '🗑️ 忘記技能' : '📖 技能修練（200G/項）',
        p.x + 12,
        p.y + 24
    );
    if (!isForget && !skillCanLearnMore) {
        ctx.fillStyle = '#a04020';
        ctx.font = FONT.hint;
        ctx.fillText(`技能格已滿 ${skillSlotMax}/${skillSlotMax}`, p.x + 168, p.y + 24);
    }
    ctx.strokeStyle = 'rgba(92, 58, 33, 0.5)';
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y + 30);
    ctx.lineTo(p.x + p.w - 12, p.y + 30);
    ctx.stroke();

    const { listY, listH, contentH, maxScroll } = skillListMetrics();

    if (!catalog.length) {
        ctx.fillStyle = PARCH.inkSoft;
        ctx.font = FONT.skillMeta;
        ctx.fillText(isForget ? '尚未學習任何技能' : '載入中…', p.x + 12, listY + 24);
        return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x + 4, listY, p.w - 8, listH);
    ctx.clip();

    catalog.forEach((entry, index) => {
        const row = skillRowRect(index);
        if (row.y + row.h < listY || row.y > listY + listH) return;
        const isHover = hoverSkillIndex === index;
        const canSelect = isForget || !entry.learned;
        if (isHover && canSelect) {
            ctx.fillStyle = PARCH.hover;
            ctx.fillRect(row.x, row.y, row.w, row.h);
        }
        ctx.strokeStyle = 'rgba(92, 58, 33, 0.2)';
        ctx.strokeRect(row.x, row.y, row.w, row.h);
        ctx.fillStyle = isForget ? PARCH.ink : (entry.learned ? PARCH.disabled : PARCH.ink);
        ctx.font = FONT.skillRow;
        const tag = entry.category === 'life' ? '生活' : '戰鬥';
        ctx.fillText(`${tag} · ${entry.name}`, row.x + 6, row.y + 18);
        ctx.fillStyle = isForget ? PARCH.inkMuted : (entry.learned ? PARCH.disabled : PARCH.inkMuted);
        ctx.font = FONT.skillMeta;
        if (isForget) {
            const lvText = entry.level != null ? `Lv.${entry.level}` : '';
            const metaLine = entry.detailLabel || `MP ${entry.baseMp}`;
            ctx.fillText(`${metaLine}  ·  ${lvText}  ›`, row.x + 6, row.y + 32);
        } else {
            const status = entry.learned ? '已學' : `${entry.price}G`;
            const metaLine = entry.detailLabel || `MP ${entry.mpLabel ?? entry.baseMp}`;
            ctx.fillText(`${metaLine}  ·  ${status}  ›`, row.x + 6, row.y + 32);
        }
    });
    ctx.restore();

    drawSkillScrollbar(listY, listH, contentH, maxScroll);
    if (maxScroll > 0) {
        ctx.fillStyle = PARCH.inkMuted;
        ctx.font = FONT.hint;
        ctx.textAlign = 'center';
        ctx.fillText('↕ 滑動查看更多', p.x + p.w / 2, p.y + p.h - 6);
        ctx.textAlign = 'left';
    }
}

function hitTestSkill(px, py) {
    const { listY, listH } = skillListMetrics();
    if (py < listY || py > listY + listH) return -1;
    const catalog = getActiveSkillCatalog();
    for (let i = 0; i < catalog.length; i++) {
        const row = skillRowRect(i);
        if (inRect(px, py, row)) return i;
    }
    return -1;
}

function getLearnDialogButtons() {
    const d = LEARN_DIALOG;
    return {
        confirm: { x: d.x + 28, y: d.y + 108, w: 92, h: 28 },
        cancel: { x: d.x + 132, y: d.y + 108, w: 92, h: 28 },
    };
}

function openLearnConfirm(index) {
    const entry = skillCatalog[index];
    if (!entry || entry.learned) return;
    if (!skillCanLearnMore) {
        showToast(`❌ 技能格已滿（${skillSlotMax}）`);
        playDeclineSound();
        return;
    }
    pendingLearn = { catalogIndex: index, step: 1 };
    pendingForget = null;
    if (window.TutorialSystem?.getStep?.() === 'learn_skill') {
        window.TutorialSystem.onEvent('skill_learn_opened');
    }
}

function findForgetEntry(skillKey) {
    return forgetCatalog.find((e) => e.skillKey === skillKey) || null;
}

function openForgetConfirm(index) {
    const entry = forgetCatalog[index];
    if (!entry?.skillKey) return;
    pendingLearn = null;
    pendingForget = { skillKey: entry.skillKey, step: 1 };
}

function drawForgetConfirmDialog() {
    if (!pendingForget) return;
    const entry = findForgetEntry(pendingForget.skillKey);
    if (!entry) return;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);

    const d = LEARN_DIALOG;
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.9);
    const btns = getLearnDialogButtons();
    const step = pendingForget.step;

    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.skillTitle;
    ctx.textAlign = 'center';
    ctx.fillText(step === 1 ? '確定忘記技能？' : '再次確認', d.x + d.w / 2, d.y + 26);

    ctx.font = FONT.skillRow;
    ctx.fillText(`「${entry.name}」`, d.x + d.w / 2, d.y + 52);

    ctx.fillStyle = PARCH.inkMuted;
    ctx.font = FONT.skillMeta;
    if (step === 1) {
        const lvText = entry.level != null ? `Lv.${entry.level}` : '';
        ctx.fillText(`類型：${entry.category === 'life' ? '生活' : '戰鬥'}  ·  ${lvText}`, d.x + d.w / 2, d.y + 72);
        ctx.fillText('忘記後需重新學習', d.x + d.w / 2, d.y + 92);
    } else {
        ctx.fillText('等級與經驗將全部消失', d.x + d.w / 2, d.y + 76);
        ctx.fillText('確定要忘記嗎？', d.x + d.w / 2, d.y + 94);
    }

    const ch = hoverBtn === 'fconfirm';
    const ca = hoverBtn === 'fcancel';
    ctx.fillStyle = ch ? '#6b4080' : '#4a2860';
    ctx.fillRect(btns.confirm.x, btns.confirm.y, btns.confirm.w, btns.confirm.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = FONT.btn;
    ctx.fillText(step === 1 ? '下一步' : '確認忘記', btns.confirm.x + btns.confirm.w / 2, btns.confirm.y + 19);

    ctx.fillStyle = ca ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
    ctx.fillRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.strokeStyle = PARCH.inkSoft;
    ctx.strokeRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.fillStyle = PARCH.ink;
    ctx.fillText(step === 1 ? '取消' : '返回', btns.cancel.x + btns.cancel.w / 2, btns.cancel.y + 19);
    ctx.textAlign = 'left';
}

function drawLearnConfirmDialog() {
    if (!pendingLearn) return;
    const entry = skillCatalog[pendingLearn.catalogIndex];
    if (!entry) return;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);

    const d = LEARN_DIALOG;
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.9);
    const btns = getLearnDialogButtons();
    const step = pendingLearn.step;

    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.skillTitle;
    ctx.textAlign = 'center';
    ctx.fillText(step === 1 ? '確定學習技能？' : '再次確認', d.x + d.w / 2, d.y + 26);

    ctx.font = FONT.skillRow;
    ctx.fillText(`「${entry.name}」`, d.x + d.w / 2, d.y + 52);

    ctx.fillStyle = PARCH.inkMuted;
    ctx.font = FONT.skillMeta;
    if (step === 1) {
        ctx.fillText(`類型：${entry.category === 'life' ? '生活' : '戰鬥'}  ·  MP ${entry.baseMp}`, d.x + d.w / 2, d.y + 72);
        ctx.fillStyle = PARCH.gold;
        ctx.font = FONT.gold;
        ctx.fillText(`費用 ${entry.price}G`, d.x + d.w / 2, d.y + 92);
    } else {
        ctx.fillText('此操作將扣除金幣且無法退還', d.x + d.w / 2, d.y + 76);
        ctx.fillText('確定要學習嗎？', d.x + d.w / 2, d.y + 94);
    }

    const ch = hoverBtn === 'lconfirm';
    const ca = hoverBtn === 'lcancel';
    ctx.fillStyle = ch ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(btns.confirm.x, btns.confirm.y, btns.confirm.w, btns.confirm.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = FONT.btn;
    ctx.fillText(step === 1 ? '下一步' : '確認學習', btns.confirm.x + btns.confirm.w / 2, btns.confirm.y + 19);

    ctx.fillStyle = ca ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
    ctx.fillRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.strokeStyle = PARCH.inkSoft;
    ctx.strokeRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.fillStyle = PARCH.ink;
    ctx.fillText(step === 1 ? '取消' : '返回', btns.cancel.x + btns.cancel.w / 2, btns.cancel.y + 19);
    ctx.textAlign = 'left';
}

async function loadSkillCatalog() {
    skillCatalog = [];
    const charId = getPlayerCharId();
    if (!charId) {
        showToast('❌ 未登入角色，無法載入技能');
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/shop-skills/${charId}?shop=magic`);
        const data = await res.json();
        if (data.success) {
            shopGold = data.gold ?? shopGold;
            skillCatalog = data.catalog || [];
            skillCanLearnMore = data.canLearnMore !== false;
            skillSlotMax = data.skillSlotMax ?? 10;
        } else {
            showToast(`❌ ${data.message || '技能列表載入失敗'}`);
        }
    } catch (e) {
        console.warn('[magic_shop] load skills failed', e);
        showToast('❌ 無法連接伺服器載入技能');
    }
}

async function executeLearnSkill(index) {
    const entry = skillCatalog[index];
    if (!entry || entry.learned) return;
    const charId = getPlayerCharId();
    if (!charId) {
        showToast('❌ 未登入角色');
        return;
    }
    if (shopGold < entry.price) {
        playDeclineSound();
        showToast(`❌ 金幣不足 ${entry.price}G`);
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/learn-skill`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, skillKey: entry.skillKey, shopType: 'magic' }),
        });
        const data = await res.json();
        if (!data.success) {
            playDeclineSound();
            showToast(`❌ ${data.message || '學習失敗'}`);
            return;
        }
        shopGold = data.gold;
        playCoinSound();
        createSparks(W / 2, H * 0.45);
        showToast(`✅ 學會 ${data.name}`);
        if (window.TutorialSystem?.getStep?.() === 'learn_skill') {
            window.TutorialSystem.onEvent('skill_learned');
        }
        await loadSkillCatalog();
        await refreshPlayerSkills();
    } catch (e) {
        playDeclineSound();
        showToast('❌ 連線失敗');
    }
}

async function loadForgetCatalog() {
    forgetCatalog = [];
    const charId = getPlayerCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/get-skills/${charId}`);
        const data = await res.json();
        if (data.success) {
            forgetCatalog = (data.skills || []).map((s) => ({
                skillKey: s.skillKey,
                name: s.name,
                category: s.category,
                baseMp: s.meta?.baseMp ?? s.baseMp ?? 0,
                level: s.level,
                detailLabel: s.detailLabel,
            }));
        }
    } catch (e) {
        console.warn('[magic_shop] load forget skills failed', e);
    }
}

async function refreshPlayerSkills() {
    const charId = getPlayerCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/get-skills/${charId}`);
        const data = await res.json();
        if (data.success) window.playerSkills = data.skills || [];
    } catch (e) {}
}

async function executeForgetSkill(skillKey) {
    if (!skillKey) return;
    const charId = getPlayerCharId();
    if (!charId) {
        showToast('❌ 未登入角色');
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/forget-skill`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, skillKey }),
        });
        const data = await res.json();
        if (!data.success) {
            playDeclineSound();
            showToast(`❌ ${data.message || '忘記失敗'}`);
            return;
        }
        playCoinSound();
        createMagicSparkle(W / 2, H * 0.45);
        showToast(`✅ 已忘記 ${data.name}`);
        await loadForgetCatalog();
        await refreshPlayerSkills();
    } catch (e) {
        playDeclineSound();
        showToast('❌ 連線失敗');
    }
}

function buyListMetrics() {
    const p = BUY_PANEL;
    const listY = p.y + BUY_LIST_TOP;
    const listH = p.h - BUY_LIST_TOP - BUY_LIST_BOTTOM_PAD;
    const contentH = buyCatalog.length * BUY_ROW_H;
    const maxScroll = Math.max(0, contentH - listH);
    if (buyScrollOffset > maxScroll) buyScrollOffset = maxScroll;
    return { listY, listH, contentH, maxScroll };
}

function buyRowRect(index) {
    const p = BUY_PANEL;
    const { listY } = buyListMetrics();
    const y = listY + index * BUY_ROW_H - buyScrollOffset;
    return { x: p.x + BUY_LIST_PAD, y, w: p.w - BUY_LIST_PAD * 2 - 12, h: BUY_ROW_H - 4 };
}

function drawBuyScrollbar(listY, listH, contentH, maxScroll) {
    if (maxScroll <= 0) return;
    const trackX = BUY_PANEL.x + BUY_PANEL.w - 10;
    const trackY = listY + 4;
    const trackH = listH - 8;
    const thumbH = Math.max(24, trackH * (listH / contentH));
    const thumbY = trackY + (buyScrollOffset / maxScroll) * (trackH - thumbH);
    ctx.fillStyle = 'rgba(92, 58, 33, 0.15)';
    ctx.fillRect(trackX, trackY, 6, trackH);
    ctx.fillStyle = 'rgba(92, 58, 33, 0.55)';
    ctx.fillRect(trackX, thumbY, 6, thumbH);
}

function drawBuyRow(entry, index, listY, listH) {
    const row = buyRowRect(index);
    if (row.y + row.h < listY || row.y > listY + listH) return;

    const isHover = hoverBuyIndex === index;
    const info = window.getItemInfo?.(entry.itemId);

    if (isHover) {
        ctx.fillStyle = PARCH.hover;
        ctx.fillRect(row.x, row.y, row.w, row.h);
        ctx.strokeStyle = PARCH.select;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(row.x, row.y, row.w, row.h);
    } else {
        ctx.strokeStyle = 'rgba(92, 58, 33, 0.15)';
        ctx.lineWidth = 1;
        ctx.strokeRect(row.x, row.y, row.w, row.h);
    }

    const iconX = row.x + 6;
    const iconY = row.y + (row.h - BUY_ICON_BOX) / 2;
    drawInvSlot(iconX, iconY, BUY_ICON_BOX, false);
    drawItemIconInBox(entry.itemId, iconX, iconY, BUY_ICON_BOX, BUY_ICON_BOX);

    const textX = iconX + BUY_ICON_BOX + 8;
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText(truncateShopText(info?.name || `物品${entry.itemId}`, 22), textX, row.y + 18);
    ctx.fillStyle = PARCH.gold;
    ctx.font = FONT.gold;
    ctx.textAlign = 'right';
    ctx.fillText(`${entry.price}G  ›`, row.x + row.w - 8, row.y + row.h / 2 + 5);
    ctx.textAlign = 'left';
}

function formatShopStatsPreview(dbData) {
    if (window.WeaponInstanceStats?.formatStatsRangePreview) {
        return window.WeaponInstanceStats.formatStatsRangePreview(dbData);
    }
    return '';
}

function truncateShopText(text, maxLen) {
    if (window.WeaponInstanceStats?.truncateText) {
        return window.WeaponInstanceStats.truncateText(text, maxLen);
    }
    const s = String(text || '');
    return s.length <= maxLen ? s : s.slice(0, maxLen - 1) + '…';
}

function closeShopDetail() {
    detailCtrl?.close();
}

function openBuyDetail(catalogIndex) {
    detailCtrl?.openBuy(catalogIndex);
}

function openSkillDetail(catalogIndex) {
    if (currentView === VIEW.FORGET) {
        detailCtrl?.openForget(catalogIndex);
        return;
    }
    if (isMagicSkillTutorial()) {
        const phase = magicSkillTutorialPhase();
        const entry = skillCatalog[catalogIndex];
        const target = window.TutorialSystem?.getSkillTutorialTargetKey?.();
        if (phase !== 'pick' || entry?.skillKey !== target) return;
    }
    detailCtrl?.openSkill(catalogIndex);
    if (isMagicSkillTutorial()) {
        window.TutorialSystem?.onEvent?.('skill_detail_opened');
    }
}

function openSellDetail(slotIndex) {
    detailCtrl?.openSell(slotIndex);
}

function drawPendingDetail() {
    detailCtrl?.draw(hoverBtn);
}

function drawBuyView() {
    const p = BUY_PANEL;
    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText('📜 軍火目錄', p.x + 12, p.y + 22);
    ctx.strokeStyle = 'rgba(92, 58, 33, 0.5)';
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y + 28);
    ctx.lineTo(p.x + p.w - 12, p.y + 28);
    ctx.stroke();

    if (!buyCatalog.length) return;

    const { listY, listH, contentH, maxScroll } = buyListMetrics();

    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x + 4, listY, p.w - 8, listH);
    ctx.clip();

    buyCatalog.forEach((entry, index) => drawBuyRow(entry, index, listY, listH));

    ctx.restore();

    drawBuyScrollbar(listY, listH, contentH, maxScroll);
    if (maxScroll > 0) {
        ctx.fillStyle = PARCH.inkMuted;
        ctx.font = FONT.hint;
        ctx.textAlign = 'center';
        ctx.fillText('↕ 滑動查看更多', p.x + p.w / 2, p.y + p.h - 6);
        ctx.textAlign = 'left';
    }
}

function drawSellView() {
    computeSellLayout();
    const counter = sellCounterLayout;
    const bag = sellBagLayout;

    drawParchmentRect(counter.x, counter.y, counter.w, counter.h, counter.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText('🏷️ 收購櫃檯', counter.x + 12, counter.y + 20);

    const zone = sellDropZone;
    ctx.fillStyle = sellZoneHot || pendingSell ? 'rgba(177, 91, 0, 0.12)' : 'rgba(245,230,196,0.35)';
    ctx.strokeStyle = sellZoneHot || pendingSell ? PARCH.select : 'rgba(92,58,33,0.45)';
    ctx.lineWidth = pendingSell || sellZoneHot ? 2 : 1;
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);

    if (pendingSell) {
        const ps = pendingSell;
        const info = window.getItemInfo?.(ps.itemId);
        const iconBox = 44;
        const ix = zone.x + 10;
        const iy = zone.y + (zone.h - iconBox) / 2;
        drawInvSlot(ix, iy, iconBox, false);
        drawItemIconInBox(ps.itemId, ix, iy, iconBox, iconBox);

        const tx = ix + iconBox + 10;
        const midY = zone.y + zone.h / 2;
        ctx.fillStyle = PARCH.ink;
        ctx.font = FONT.menu;
        ctx.fillText(info?.name || `物品${ps.itemId}`, tx, midY - 6);
        ctx.fillStyle = PARCH.inkMuted;
        ctx.font = FONT.body;
        ctx.fillText(`單價 ${ps.unitPrice}G`, tx, midY + 12);

        const drawQtyBtn = (r, label, key) => {
            const hov = hoverBtn === key;
            ctx.fillStyle = hov ? 'rgba(92,58,33,0.28)' : 'rgba(92,58,33,0.12)';
            ctx.fillRect(r.x, r.y, r.w, r.h);
            ctx.strokeStyle = PARCH.inkSoft;
            ctx.strokeRect(r.x, r.y, r.w, r.h);
            ctx.fillStyle = PARCH.ink;
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(label, r.x + r.w / 2, r.y + 17);
            ctx.textAlign = 'left';
        };
        drawQtyBtn(sellBtnMinus, '-', 'sminus');
        if (sellQtyHit && hoverBtn === 'sqty') {
            ctx.fillStyle = PARCH.hover;
            ctx.fillRect(sellQtyHit.x, sellQtyHit.y, sellQtyHit.w, sellQtyHit.h);
            ctx.strokeStyle = PARCH.select;
            ctx.strokeRect(sellQtyHit.x + 0.5, sellQtyHit.y + 0.5, sellQtyHit.w - 1, sellQtyHit.h - 1);
        }
        ctx.fillStyle = PARCH.ink;
        ctx.font = FONT.gold;
        ctx.textAlign = 'center';
        ctx.fillText(String(ps.qty), sellBtnMinus.x + 46, sellBtnMinus.y + 17);
        drawQtyBtn(sellBtnPlus, '+', 'splus');

        const total = ps.unitPrice * ps.qty;
        ctx.fillStyle = PARCH.gold;
        ctx.font = FONT.gold;
        ctx.fillText(`=${total}G`, sellBtnPlus.x + 46, sellBtnMinus.y + 17);

        const ch = hoverBtn === 'sconfirm';
        ctx.fillStyle = ch ? '#8a6f48' : '#5c3a21';
        ctx.fillRect(sellBtnConfirm.x, sellBtnConfirm.y, sellBtnConfirm.w, sellBtnConfirm.h);
        ctx.fillStyle = '#f5e6c4';
        ctx.font = FONT.btn;
        ctx.textAlign = 'center';
        ctx.fillText('確認賣出', sellBtnConfirm.x + sellBtnConfirm.w / 2, sellBtnConfirm.y + 17);
        ctx.textAlign = 'left';
    } else {
        ctx.fillStyle = PARCH.inkMuted;
        ctx.font = FONT.body;
        ctx.textAlign = 'center';
        ctx.fillText('拖物品到呢度', zone.x + zone.w / 2, zone.y + zone.h / 2 + 5);
        ctx.textAlign = 'left';
    }

    drawParchmentRect(bag.x, bag.y, bag.w, bag.h, bag.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText('🎒 背包', bag.x + 12, bag.y + 20);

    for (let i = 0; i < INV_SLOTS; i++) {
        const r = slotRect(i);
        const item = shopInventory[i];
        const highlighted = hoverInvSlot === i || drag.fromSlot === i;
        drawInvSlot(r.x, r.y, r.w, highlighted);
        if (item) {
            drawItemIconInBox(item.id, r.x, r.y, r.w, r.h);
            if (item.count > 1) {
                ctx.fillStyle = PARCH.ink;
                ctx.font = 'bold 11px Arial';
                ctx.textAlign = 'right';
                ctx.fillText(String(item.count), r.x + r.w - 3, r.y + r.h - 3);
                ctx.textAlign = 'left';
            }
        }
    }

    if (drag.active && drag.fromSlot >= 0) {
        const item = shopInventory[drag.fromSlot];
        if (item) {
            ctx.save();
            ctx.globalAlpha = 0.8;
            drawItemIconInBox(item.id, drag.ghostX - bagSlotSize / 2, drag.ghostY - bagSlotSize / 2, bagSlotSize, bagSlotSize);
            ctx.restore();
        }
    }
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

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);

    const d = BUY_DIALOG;
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.88);

    const entry = buyCatalog[pendingBuy.catalogIndex];
    const info = window.getItemInfo?.(entry.itemId);
    const btns = getBuyDialogButtons();

    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.textAlign = 'center';
    ctx.fillText('確定購買？', d.x + d.w / 2, d.y + 22);
    ctx.textAlign = 'left';

    drawInvSlot(btns.iconBox.x, btns.iconBox.y, btns.iconBox.w, false);
    drawItemIconInBox(entry.itemId, btns.iconBox.x, btns.iconBox.y, btns.iconBox.w, btns.iconBox.h);

    const tx = btns.iconBox.x + btns.iconBox.w + 12;
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText(info?.name || `物品${entry.itemId}`, tx, d.y + 48);
    ctx.fillStyle = PARCH.inkMuted;
    ctx.font = FONT.body;
    ctx.fillText(`單價 ${entry.price}G`, tx, d.y + 66);

    const drawQtyBtn = (r, label, key) => {
        const hov = hoverBtn === key;
        ctx.fillStyle = hov ? 'rgba(92,58,33,0.28)' : 'rgba(92,58,33,0.12)';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = PARCH.inkSoft;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = PARCH.ink;
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(label, r.x + r.w / 2, r.y + 18);
        ctx.textAlign = 'left';
    };

    ctx.fillStyle = PARCH.inkSoft;
    ctx.font = FONT.body;
    ctx.fillText('數量', d.x + 20, d.y + 78);

    drawQtyBtn(btns.minus, '-', 'bminus');
    if (hoverBtn === 'bqty') {
        ctx.fillStyle = PARCH.hover;
        ctx.fillRect(btns.qtyHit.x, btns.qtyHit.y, btns.qtyHit.w, btns.qtyHit.h);
        ctx.strokeStyle = PARCH.select;
        ctx.strokeRect(btns.qtyHit.x + 0.5, btns.qtyHit.y + 0.5, btns.qtyHit.w - 1, btns.qtyHit.h - 1);
    }
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.gold;
    ctx.textAlign = 'center';
    ctx.fillText(String(pendingBuy.qty), btns.qtyCenterX, btns.qtyCenterY);
    drawQtyBtn(btns.plus, '+', 'bplus');

    const total = entry.price * pendingBuy.qty;
    ctx.fillStyle = PARCH.gold;
    ctx.font = FONT.gold;
    ctx.fillText(`合計 ${total}G`, d.x + d.w / 2, btns.totalY);
    ctx.textAlign = 'left';

    const ch = hoverBtn === 'bconfirm';
    const ca = hoverBtn === 'bcancel';
    ctx.fillStyle = ch ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(btns.confirm.x, btns.confirm.y, btns.confirm.w, btns.confirm.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = FONT.btn;
    ctx.textAlign = 'center';
    ctx.fillText('確認購買', btns.confirm.x + btns.confirm.w / 2, btns.confirm.y + 19);

    ctx.fillStyle = ca ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
    ctx.fillRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.strokeStyle = PARCH.inkSoft;
    ctx.strokeRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.fillStyle = PARCH.ink;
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
    drawParchmentRect(tx, ty, tw, th, 6, 0.85);
    ctx.fillStyle = toastMsg.startsWith('❌') ? '#a00000' : PARCH.ink;
    ctx.font = FONT.body;
    ctx.textAlign = 'center';
    ctx.fillText(toastMsg, tx + tw / 2, ty + 19);
    ctx.textAlign = 'left';
    ctx.restore();
}

function renderFrame() {
    if (!visible || !ctx) return;
    ambientTimer++;

    ctx.clearRect(0, 0, W, H);
    if (bgLoaded) {
        drawShopScene(ctx, bgImage, W, H, 'magic');
    } else {
        fillShopFallback(ctx, W, H, 'magic');
    }

    if (ambientTimer % 50 === 0) {
        createMagicSparkle(W * (0.25 + Math.random() * 0.5), H * (0.45 + Math.random() * 0.25));
    }
    if (ambientTimer % 180 === 0) {
        createMagicSparkle(W * 0.5, H * 0.55);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.glow ? -0.01 : 0.12;
        p.alpha -= p.glow ? 0.012 : 0.02;
        if (p.alpha <= 0) particles.splice(i, 1);
        else {
            ctx.save();
            ctx.globalAlpha = p.alpha;
            if (p.glow) {
                ctx.shadowBlur = 10;
                ctx.shadowColor = p.color;
            }
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    drawHeader();
    if (currentView === VIEW.MAIN) drawMainView();
    else if (currentView === VIEW.BUY) drawBuyView();
    else if (currentView === VIEW.SELL) drawSellView();
    else if (currentView === VIEW.SKILL || currentView === VIEW.FORGET) drawSkillView();
    drawBackButton();
    drawFooterHint();
    if (pendingBuy) drawBuyConfirmDialog();
    if (pendingLearn) drawLearnConfirmDialog();
    if (pendingForget) drawForgetConfirmDialog();
    if (detailCtrl?.isOpen) drawPendingDetail();
    drawToast();

    if (toastTimer > 0) toastTimer--;
    animFrame = requestAnimationFrame(renderFrame);
}

async function loadShopGold() {
    const charId = getPlayerCharId();
    username = getUsername();
    if (charId) {
        try {
            const res = await fetch(`${API_BASE}/get-ability/${charId}`);
            const data = await res.json();
            if (data.success && data.ability) {
                shopGold = data.ability.gold ?? 0;
            }
        } catch (e) {
            console.warn('[magic_shop] load gold failed', e);
        }
    }
}

async function loadShopInventory() {
    shopInventory = new Array(20).fill(null);
    if (!username) username = getUsername();
    if (!username) return;
    try {
        const res = await fetch(`${API_BASE}/get-inventory?username=${encodeURIComponent(username)}`);
        if (!res.ok) return;
        const dbItems = await res.json();
        if (!Array.isArray(dbItems)) return;
        dbItems.forEach((item) => {
            const slot = parseInt(item.slot_id, 10);
            if (slot >= 0 && slot < 20) {
                shopInventory[slot] = {
                    id: item.item_id,
                    count: item.quantity,
                    instanceId: item.instance_id,
                };
            }
        });
    } catch (e) {
        console.warn('[magic_shop] load inventory failed', e);
    }
}

async function loadShopData() {
    await loadShopGold();
    if (currentView === VIEW.SELL) await loadShopInventory();
}

function getBuyMaxQty(entry) {
    const info = window.getItemInfo?.(entry.itemId);
    const byGold = Math.floor(shopGold / entry.price) || 0;
    if (info?.stackable === false) return Math.min(1, byGold);
    const stackMax = info?.maxStack || 20;
    return Math.max(1, Math.min(byGold, stackMax, 99));
}

function openBuyConfirm(catalogIndex) {
    const entry = buyCatalog[catalogIndex];
    if (!entry) return;
    const maxQty = getBuyMaxQty(entry);
    if (maxQty < 1) {
        playDeclineSound();
        showToast(`❌ 金幣不足 ${entry.price}G`);
        return;
    }
    pendingBuy = {
        catalogIndex,
        itemId: entry.itemId,
        price: entry.price,
        qty: 1,
        maxQty,
    };
}

function openSellConfirm(slotIndex) {
    const item = shopInventory[slotIndex];
    if (!item) return;
    const unitPrice = getSellUnitPrice(item.id);
    if (unitPrice == null) {
        showToast('❌ 此物品無法出售');
        playDeclineSound();
        return;
    }
    const info = window.getItemInfo?.(item.id);
    const maxQty = info?.stackable !== false ? item.count : 1;
    pendingSell = {
        slotIndex,
        instanceId: item.instanceId,
        itemId: item.id,
        maxQty,
        qty: 1,
        unitPrice,
    };
}

function hitTestMain(px, py) {
    const p = MAIN_PANEL;
    const startY = p.y + MAIN_OPTS_START;
    for (let i = 0; i < mainOptions.length; i++) {
        const itemY = startY + i * MAIN_ROW_H;
        if (px >= p.x + 10 && px <= p.x + p.w - 10 && py >= itemY - 4 && py <= itemY + MAIN_ROW_H - 6) {
            return i;
        }
    }
    return -1;
}

function hitTestBuy(px, py) {
    const { listY, listH } = buyListMetrics();
    if (py < listY || py > listY + listH) return -1;
    for (let i = 0; i < buyCatalog.length; i++) {
        const row = buyRowRect(i);
        if (inRect(px, py, row)) return i;
    }
    return -1;
}

function updateHover(px, py) {
    hoverIndex = -1;
    hoverBuyIndex = -1;
    hoverSkillIndex = -1;
    hoverInvSlot = -1;
    hoverBtn = null;
    sellZoneHot = false;

    if (pendingBuy) {
        const btns = getBuyDialogButtons();
        if (inRect(px, py, btns.minus)) hoverBtn = 'bminus';
        else if (inRect(px, py, btns.plus)) hoverBtn = 'bplus';
        else if (inRect(px, py, btns.qtyHit)) hoverBtn = 'bqty';
        else if (inRect(px, py, btns.confirm)) hoverBtn = 'bconfirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'bcancel';
        return;
    }

    if (detailCtrl?.isOpen) {
        const hoverRef = { current: hoverBtn };
        if (detailCtrl.updateHover(px, py, hoverRef)) {
            hoverBtn = hoverRef.current;
            return;
        }
    }

    if (pendingLearn) {
        const btns = getLearnDialogButtons();
        if (inRect(px, py, btns.confirm)) hoverBtn = 'lconfirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'lcancel';
        return;
    }

    if (pendingForget) {
        const btns = getLearnDialogButtons();
        if (inRect(px, py, btns.confirm)) hoverBtn = 'fconfirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'fcancel';
        return;
    }

    if (currentView !== VIEW.MAIN && inRect(px, py, BACK_BTN)) {
        hoverBtn = 'back';
        return;
    }

    if (currentView === VIEW.MAIN) {
        hoverIndex = hitTestMain(px, py);
    } else if (currentView === VIEW.BUY) {
        hoverBuyIndex = hitTestBuy(px, py);
    } else if (currentView === VIEW.SKILL || currentView === VIEW.FORGET) {
        hoverSkillIndex = hitTestSkill(px, py);
    } else if (currentView === VIEW.SELL) {
        computeSellLayout();
        hoverInvSlot = hitInvSlot(px, py);
        if (pendingSell) {
            if (inRect(px, py, sellBtnMinus)) hoverBtn = 'sminus';
            else if (inRect(px, py, sellBtnPlus)) hoverBtn = 'splus';
            else if (sellQtyHit && inRect(px, py, sellQtyHit)) hoverBtn = 'sqty';
            else if (inRect(px, py, sellBtnConfirm)) hoverBtn = 'sconfirm';
        }
        sellZoneHot = inSellZone(px, py);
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
    const charId = getPlayerCharId();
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
        pendingBuy = null;
        playCoinSound();
        createSparks(W / 2, H * 0.45);
        const info = window.getItemInfo?.(entry.itemId);
        showToast(`✅ 購入 ${info?.name || '物品'} ×${data.quantity || 1}`);
    } catch (e) {
        console.error('[magic_shop] buy failed', e);
        playDeclineSound();
        showToast('❌ 連線失敗');
    }
}

async function executeSell() {
    commitShopQtyInput();
    if (!pendingSell) return;
    if (!username) username = getUsername();
    if (!username) {
        showToast('❌ 未登入');
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/shop-sell`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username,
                instanceId: pendingSell.instanceId,
                quantity: pendingSell.qty,
            }),
        });
        const data = await res.json();
        if (!data.success) {
            playDeclineSound();
            showToast(`❌ ${data.message || '賣出失敗'}`);
            return;
        }
        shopGold = data.gold;
        pendingSell = null;
        await loadShopInventory();
        playCoinSound();
        createSparks(SELL_COUNTER_X + SELL_COUNTER_W / 2, sellCounterLayout.y + 40);
        showToast(`✅ 賣出 +${data.earned}G`);
    } catch (e) {
        console.error('[magic_shop] sell failed', e);
        playDeclineSound();
        showToast('❌ 連線失敗');
    }
}

function handleMainClick(index) {
    const opt = mainOptions[index];
    if (!opt || opt.disabled) {
        if (opt?.disabled) {
            playDeclineSound();
            showToast('ℹ️ 功能未開放');
        }
        return;
    }
    if (opt.action === 'buy') {
        currentView = VIEW.BUY;
        pendingBuy = null;
        buyScrollOffset = 0;
        closeShopDetail();
        hoverIndex = -1;
    } else if (opt.action === 'sell') {
        currentView = VIEW.SELL;
        hoverIndex = -1;
        pendingSell = null;
        closeShopDetail();
        loadShopGold();
        loadShopInventory();
    } else if (opt.action === 'skill') {
        currentView = VIEW.SKILL;
        hoverIndex = -1;
        skillScrollOffset = 0;
        pendingLearn = null;
        pendingForget = null;
        closeShopDetail();
        loadShopGold();
        void loadSkillCatalog().then(() => {
            if (isMagicSkillTutorial() && magicSkillTutorialPhase() === 'main') {
                const target = window.TutorialSystem?.getSkillTutorialTargetKey?.();
                const idx = skillCatalog.findIndex((e) => e.skillKey === target);
                if (idx > 0) skillScrollOffset = Math.max(0, idx * SKILL_ROW_H - 40);
                window.TutorialSystem?.onEvent?.('skill_menu_opened');
            }
        });
    } else if (opt.action === 'forget') {
        currentView = VIEW.FORGET;
        hoverIndex = -1;
        skillScrollOffset = 0;
        pendingLearn = null;
        pendingForget = null;
        closeShopDetail();
        loadForgetCatalog();
    }
}

function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    return {
        px: (clientX - rect.left) * scaleX,
        py: (clientY - rect.top) * scaleY,
    };
}

function onPointerMove(clientX, clientY) {
    if (!visible || !canvas) return;
    const { px, py } = canvasPoint(clientX, clientY);
    if (drag.active) {
        drag.ghostX = px;
        drag.ghostY = py;
        sellZoneHot = inSellZone(px, py);
        return;
    }
    updateHover(px, py);
}

function onPointerDown(clientX, clientY) {
    if (!visible) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const { px, py } = canvasPoint(clientX, clientY);

    if (pendingBuy) {
        const btns = getBuyDialogButtons();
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

    if (detailCtrl?.isOpen) {
        if (isMagicSkillTutorial() && magicSkillTutorialPhase() !== 'detail') return;
        if (detailCtrl.handleClick(px, py)) return;
    }

    if (pendingLearn) {
        const btns = getLearnDialogButtons();
        if (isMagicSkillTutorial()) {
            const phase = magicSkillTutorialPhase();
            if (phase === 'learn1' && inRect(px, py, btns.confirm)) {
                pendingLearn.step = 2;
                window.TutorialSystem?.onEvent?.('skill_learn_step1');
                return;
            }
            if (phase === 'confirm' && inRect(px, py, btns.confirm)) {
                const idx = pendingLearn.catalogIndex;
                pendingLearn = null;
                executeLearnSkill(idx);
                return;
            }
            return;
        }
        if (inRect(px, py, btns.confirm)) {
            if (pendingLearn.step === 1) {
                pendingLearn.step = 2;
            } else {
                const idx = pendingLearn.catalogIndex;
                pendingLearn = null;
                executeLearnSkill(idx);
            }
            return;
        }
        if (inRect(px, py, btns.cancel)) {
            if (pendingLearn.step === 2) {
                pendingLearn.step = 1;
            } else {
                pendingLearn = null;
            }
            return;
        }
        if (!inRect(px, py, LEARN_DIALOG)) {
            pendingLearn = null;
        }
        return;
    }

    if (pendingForget) {
        const btns = getLearnDialogButtons();
        if (inRect(px, py, btns.confirm)) {
            if (pendingForget.step === 1) {
                pendingForget.step = 2;
            } else {
                const skillKey = pendingForget.skillKey;
                pendingForget = null;
                executeForgetSkill(skillKey);
            }
            return;
        }
        if (inRect(px, py, btns.cancel)) {
            if (pendingForget.step === 2) {
                pendingForget.step = 1;
            } else {
                pendingForget = null;
            }
            return;
        }
        if (!inRect(px, py, LEARN_DIALOG)) {
            pendingForget = null;
        }
        return;
    }

    if (currentView !== VIEW.MAIN && inRect(px, py, BACK_BTN)) {
        if (!isMagicSkillTutorial()) {
            hideShopQtyInput();
            currentView = VIEW.MAIN;
            pendingSell = null;
            pendingBuy = null;
            pendingLearn = null;
            pendingForget = null;
            closeShopDetail();
            hoverBtn = null;
        }
        return;
    }

    if (currentView === VIEW.MAIN) {
        if (isMagicSkillTutorial() && magicSkillTutorialPhase() !== 'main') return;
        const idx = hitTestMain(px, py);
        if (idx >= 0) handleMainClick(idx);
        return;
    }

    if (currentView === VIEW.BUY) {
        if (isMagicSkillTutorial()) return;
        const idx = hitTestBuy(px, py);
        if (idx >= 0) openBuyDetail(idx);
        return;
    }

    if (currentView === VIEW.SKILL || currentView === VIEW.FORGET) {
        if (isMagicSkillTutorial() && magicSkillTutorialPhase() !== 'pick') return;
        const idx = hitTestSkill(px, py);
        if (idx >= 0) openSkillDetail(idx);
        return;
    }

    if (currentView === VIEW.SELL) {
        if (isMagicSkillTutorial()) return;
        computeSellLayout();
        if (pendingSell) {
            if (handleQtyPointerDown(px, py, inRect, {
                canvas,
                minus: sellBtnMinus,
                plus: sellBtnPlus,
                qtyHit: sellQtyHit,
                getQty: () => pendingSell.qty,
                setQty: (q) => { pendingSell.qty = q; },
                getMaxQty: () => pendingSell.maxQty,
            })) return;
            if (inRect(px, py, sellBtnConfirm)) {
                executeSell();
                return;
            }
        }

        const slot = hitInvSlot(px, py);
        if (slot >= 0 && shopInventory[slot]) {
            drag.active = true;
            drag.fromSlot = slot;
            drag.ghostX = px;
            drag.ghostY = py;
        }
    }
}

function onPointerUp(clientX, clientY) {
    if (!drag.active) return;
    const { px, py } = canvasPoint(clientX, clientY);
    const moved = Math.hypot(px - drag.ghostX, py - drag.ghostY) > 8;
    computeSellLayout();
    if (!moved && drag.fromSlot >= 0 && shopInventory[drag.fromSlot]) {
        openSellDetail(drag.fromSlot);
    } else if (inSellZone(px, py) && drag.fromSlot >= 0) {
        openSellDetail(drag.fromSlot);
    }
    drag.active = false;
    drag.fromSlot = -1;
    sellZoneHot = false;
}

function showOverlay() {
    visible = true;
    if (canvas) canvas.style.display = 'block';
    computeSellLayout();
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
    currentView = VIEW.MAIN;
    hoverIndex = -1;
    hoverBuyIndex = -1;
    hoverInvSlot = -1;
    pendingSell = null;
    pendingBuy = null;
    pendingLearn = null;
    pendingForget = null;
    closeShopDetail();
    skillScrollOffset = 0;
    buyScrollOffset = 0;
    drag.active = false;
    particles = [];
}

export function initMagicShop() {
    canvas = document.getElementById('magicShopCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    detailCtrl = makeDetailCtrl();
    bgImage = new Image();
    bgImage.src = 'shop/magic_shop.webp';
    bgImage.onload = () => { bgLoaded = true; };
    computeSellLayout();

    const canSkillScroll = () => (currentView === VIEW.SKILL || currentView === VIEW.FORGET)
        && !pendingLearn && !pendingForget && !detailCtrl?.isOpen;

    canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        const viewBeforeDown = currentView;
        const hadPendingLearn = !!pendingLearn;
        const hadPendingForget = !!pendingForget;
        if (detailCtrl?.isOpen) {
            detailCtrl.startTouchScroll(e.pointerId, e.clientY);
            onPointerMove(e.clientX, e.clientY);
            onPointerDown(e.clientX, e.clientY);
            return;
        }
        if (currentView === VIEW.BUY && !pendingBuy && !detailCtrl?.isOpen) {
            buyTouchScroll = { active: true, pointerId: e.pointerId, startY: e.clientY, startOffset: buyScrollOffset, moved: false };
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (canSkillScroll()) {
            skillTouchScroll = { active: true, pointerId: e.pointerId, startY: e.clientY, startOffset: skillScrollOffset, moved: false, consumeTap: false };
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        onPointerMove(e.clientX, e.clientY);
        onPointerDown(e.clientX, e.clientY);
        if ((viewBeforeDown === VIEW.MAIN && (currentView === VIEW.SKILL || currentView === VIEW.FORGET)) ||
            (hadPendingLearn && !pendingLearn) ||
            (hadPendingForget && !pendingForget)) {
            skillTouchScroll = {
                active: true,
                pointerId: e.pointerId,
                startY: e.clientY,
                startOffset: skillScrollOffset,
                moved: false,
                consumeTap: true,
            };
        }
    });
    canvas.addEventListener('pointermove', (e) => {
        if (detailCtrl?.touchScrollActive && e.pointerId === detailCtrl.detailTouchPointerId) {
            detailCtrl.moveTouchScroll(e.pointerId, e.clientY);
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (buyTouchScroll.active && e.pointerId === buyTouchScroll.pointerId) {
            const dy = buyTouchScroll.startY - e.clientY;
            if (Math.abs(dy) > 6) buyTouchScroll.moved = true;
            const { maxScroll } = buyListMetrics();
            buyScrollOffset = Math.max(0, Math.min(maxScroll, buyTouchScroll.startOffset + dy));
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (skillTouchScroll.active && e.pointerId === skillTouchScroll.pointerId) {
            const dy = skillTouchScroll.startY - e.clientY;
            if (Math.abs(dy) > 6) skillTouchScroll.moved = true;
            const { maxScroll } = skillListMetrics();
            skillScrollOffset = Math.max(0, Math.min(maxScroll, skillTouchScroll.startOffset + dy));
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        onPointerMove(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointerup', (e) => {
        if (detailCtrl?.touchScrollActive) {
            detailCtrl.endTouchScroll(e.pointerId);
        }
        if (buyTouchScroll.active && e.pointerId === buyTouchScroll.pointerId) {
            if (!buyTouchScroll.moved && !pendingBuy && !detailCtrl?.isOpen) {
                onPointerMove(e.clientX, e.clientY);
                onPointerDown(e.clientX, e.clientY);
            }
            buyTouchScroll.active = false;
            try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
            return;
        }
        if (skillTouchScroll.active && e.pointerId === skillTouchScroll.pointerId) {
            const consume = skillTouchScroll.consumeTap;
            const moved = skillTouchScroll.moved;
            skillTouchScroll.active = false;
            if (!consume && !moved && canSkillScroll()) {
                onPointerMove(e.clientX, e.clientY);
                onPointerDown(e.clientX, e.clientY);
            }
            try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
            return;
        }
        onPointerUp(e.clientX, e.clientY);
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointercancel', () => {
        skillTouchScroll.active = false;
        buyTouchScroll.active = false;
        drag.active = false;
        drag.fromSlot = -1;
        sellZoneHot = false;
    });
    canvas.style.touchAction = 'none';
    canvas.addEventListener('wheel', (e) => {
        if (!visible) return;
        if (detailCtrl?.isOpen) {
            detailCtrl.handleWheel(e.deltaY);
            e.preventDefault();
            return;
        }
        if (currentView === VIEW.BUY && !pendingBuy && !detailCtrl?.isOpen) {
            const { maxScroll } = buyListMetrics();
            if (maxScroll <= 0) return;
            buyScrollOffset = Math.max(0, Math.min(maxScroll, buyScrollOffset + e.deltaY * 0.6));
            e.preventDefault();
            return;
        }
        if (!canSkillScroll()) return;
        const { maxScroll } = skillListMetrics();
        if (maxScroll <= 0) return;
        skillScrollOffset = Math.max(0, Math.min(maxScroll, skillScrollOffset + e.deltaY * 0.6));
        e.preventDefault();
    }, { passive: false });

    window.isInMagicShop = false;
    window.magicShopEntryLock = false;

    window.__magicShopTutorialSkillMenuRect = () => {
        const p = MAIN_PANEL;
        const startY = p.y + MAIN_OPTS_START;
        const rowY = startY + 2 * MAIN_ROW_H;
        return { x: p.x + 10, y: rowY - 4, w: p.w - 20, h: MAIN_ROW_H - 4 };
    };

    window.__magicShopTutorialSkillRowRect = (skillKey) => {
        skillListMetrics();
        const idx = skillCatalog.findIndex((e) => e.skillKey === skillKey);
        if (idx < 0) return null;
        return skillRowRect(idx);
    };

    window.__magicShopTutorialSkillDetailLearnRect = () => {
        if (!detailCtrl?.isOpen) return null;
        return detailCtrl.getPrimaryBtnRect?.() || layoutShopDetailPanel(W, H, 1).primaryBtn;
    };

    window.__magicShopTutorialLearnConfirmRect = (step) => {
        if (!pendingLearn) return null;
        if (step === 1 && pendingLearn.step !== 1) return null;
        if (step === 2 && pendingLearn.step !== 2) return null;
        return getLearnDialogButtons().confirm;
    };
}

export function startMagicShopEntry(gridX, gridY) {
    if (window.isInMagicShop || window.magicShopEntryLock) return;
    if (isAnyShopBlocking(['isInMagicShop'])) return;
    if (window.currentMapConfig?.mapId !== 'map003') return;

    window.magicShopEntryLock = true;
    entryGridX = gridX;
    savedZoom = getMode7ZoomFactor();
    currentView = VIEW.MAIN;
    pendingSell = null;
    pendingBuy = null;
    pendingLearn = null;
    pendingForget = null;
    closeShopDetail();

    animateMode7Zoom(savedZoom, ENTRY_ZOOM, 2000, async () => {
        await loadShopData();
        showOverlay();
        window.isInMagicShop = true;
        window.magicShopEntryLock = false;
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                window.TutorialSystem?.refreshSkillShopSpotlight?.();
            });
        });
    });
}

export function exitMagicShop() {
    if (!window.isInMagicShop || window.magicShopEntryLock) return;

    hideOverlay();
    window.isInMagicShop = false;
    window.magicShopEntryLock = true;

    animateMode7Zoom(getMode7ZoomFactor(), savedZoom, 800, () => {
        snapPlayerToGrid(entryGridX, 32);
        sendPlayerState(player);
        window.magicShopEntryLock = false;
    });
}
