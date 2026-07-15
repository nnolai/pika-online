// shop/trade_shop_core.js — 通用買賣技能商店（320×320 羊皮紙）

import { animateMode7Zoom, getMode7ZoomFactor } from '../modules/rendering.js';
import { player, snapPlayerToGrid } from '../modules/player.js';
import { sendPlayerState } from '../modules/network.js';
import { drawShopScene, fillShopFallback } from './shop_bg.js';
import { handleQtyPointerDown, hideShopQtyInput, commitShopQtyInput } from './shop_qty.js';
import { isAnyShopBlocking } from './trade_shop_mutex.js';
import {
    drawShopGoldBadge,
    drawShopMainMenuRow,
    getShopFooterHint,
    formatExchangeCostLabel,
} from './shop_ui_shared.js';
import { createShopDetailController } from './shop_detail_helpers.js';
import {
    CONSIGN_MAX_SLOTS,
    CONSIGN_API,
    consignFee,
    isConsignableItem,
    consignRejectToast,
    formatRemainingTime,
    sortMarketListings,
    listingRemainingMs,
} from './consign_shared.js';

export { isAnyShopBlocking, SHOP_MUTEX_FLAGS } from './trade_shop_mutex.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const W = 320;
const H = 320;
const ENTRY_ZOOM = 0.32;

const VIEW = {
    MAIN: 'main', BUY: 'buy', SELL: 'sell', SKILL: 'skill', EXCHANGE: 'exchange',
    MARKET: 'market', CONSIGN: 'consign',
};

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

const DEFAULT_MAIN_OPTIONS = [
    { icon: '🛒', label: '買', action: 'buy' },
    { icon: '💰', label: '賣', action: 'sell' },
    { icon: '🏪', label: '玩家自由買賣', action: 'market' },
    { icon: '📦', label: '寄賣管理', action: 'consignManage' },
    { icon: '📖', label: '學習技能', action: 'skill' },
];

const BUY_ROW_H = 44;
const BUY_ICON_BOX = 36;
const EXCHANGE_SECTION_H = 26;

export function createTradeShop(config) {
    const {
        canvasId,
        bgImage: bgImageSrc,
        bgPreset,
        shopType,
        title,
        titleIcon = '🏪',
        buyCatalogTitle = '📜 商品目錄',
        titleColor = '#f5e6c4',
        buyCatalog = [],
        exchangeRecipes = [],
        exchangeCatalogTitle = '💎 精鍊石兌換',
        exchangeSectionTitles = {},
        exitGridY,
        particleStyle = 'sparkle',
        forgeAmbient = false,
        forgeAnchor = { x: W * 0.82, y: H * 0.55 },
        isInKey,
        lockKey,
        logTag = shopType,
        customViews = {},
    } = config;
    const supportsConsignment = ['armor', 'item', 'grocery'].includes(shopType);
    const mainOptions = (config.mainOptions || DEFAULT_MAIN_OPTIONS).map((opt) => (
        (opt.action === 'market' || opt.action === 'consignManage') && !supportsConsignment
            ? { ...opt, disabled: true }
            : opt
    ));
    const fullTitle = `${titleIcon} ${title}`;

    function getCustomViewKey() {
        if (typeof currentView === 'string' && currentView.startsWith('cv:')) {
            return currentView.slice(3);
        }
        return null;
    }

    function getActiveCustomView() {
        const key = getCustomViewKey();
        return key ? (customViews[key] || null) : null;
    }

let canvas = null;
let ctx = null;
let bgImage = null;
let bgLoaded = false;
let animFrame = null;
let visible = false;

let entryGridX = 14;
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
let exchangeScrollOffset = 0;
let exchangeSectionFilter = null;
let hoverExchangeIndex = -1;
let pendingExchange = null;
let exchangeTouchScroll = { active: false, pointerId: null, startY: 0, startOffset: 0, moved: false };
let pendingLearn = null;
let detailCtrl = null;
let sellTapSlot = -1;
let skillTouchScroll = { active: false, pointerId: null, startY: 0, startOffset: 0, moved: false, consumeTap: false };
let buyTouchScroll = { active: false, pointerId: null, startY: 0, startOffset: 0, moved: false };
let marketTouchScroll = { active: false, pointerId: null, startY: 0, startOffset: 0, moved: false };
let customTouchScroll = { active: false, pointerId: null };
let drag = { active: false, fromSlot: -1, ghostX: 0, ghostY: 0, startX: 0, startY: 0 };
let sellZoneHot = false;

let marketListings = [];
let marketScrollOffset = 0;
let hoverMarketIndex = -1;
let pendingMarketBuy = null;
let myConsignments = [];
let hoverConsignSlot = -1;
let pendingConsignList = null; // { instanceId, itemId, price, qty, maxQty, stackable, fee, step }
let pendingConsignAction = null; // { kind, listingId, itemId, price, step }
let consignBusy = false;
let marketBuyBusy = false;

const MARKET_CONFIRM = { x: 36, y: 64, w: 248, h: 152, r: 10 };
const CONSIGN_DIALOG = { x: 28, y: 42, w: 264, h: 204, r: 10 };
const CONSIGN_BOARD = { x: 12, y: 8, w: 296, h: 118, r: 8 };
const CONSIGN_SLOT_COLS = 5;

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

const shopBridge = {
    get shopGold() { return shopGold; },
    set shopGold(v) { shopGold = v; },
    get canvas() { return canvas; },
    FONT,
    PARCH,
    drawParchmentRect,
    drawShadowText,
    inRect,
    showToast,
    playCoinSound,
    playDeclineSound,
    getPlayerCharId,
    setCurrentViewMain() { currentView = VIEW.MAIN; },
};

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

function createForgeSparks(x, y) {
    for (let i = 0; i < 6; i++) {
        particles.push({
            x, y,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.8) * 4 - 1,
            alpha: 1,
            size: Math.random() * 2 + 1,
            glow: false,
            color: `hsl(${Math.random() * 25 + 15}, 100%, ${Math.random() * 30 + 60}%)`,
        });
    }
}

function createSparkleParticles(x, y) {
    const hues = [38, 45, 52, 30, 42];
    for (let i = 0; i < 4; i++) {
        particles.push({
            x: x + (Math.random() - 0.5) * 18,
            y: y + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 0.5,
            vy: -Math.random() * 1.2 - 0.3,
            alpha: 1,
            size: Math.random() * 2 + 1,
            glow: true,
            color: `hsl(${hues[Math.floor(Math.random() * hues.length)]}, 90%, 68%)`,
        });
    }
}

function createBubbleParticles(x, y) {
    for (let i = 0; i < 3; i++) {
        particles.push({
            x: x + (Math.random() - 0.5) * 24,
            y: y + Math.random() * 8,
            vx: (Math.random() - 0.5) * 0.4,
            vy: -Math.random() * 1.0 - 0.5,
            alpha: 0.85,
            size: Math.random() * 3 + 2,
            glow: true,
            color: `hsla(${120 + Math.random() * 40}, 70%, 72%, 0.9)`,
        });
    }
}

function createLeafParticles(x, y) {
    for (let i = 0; i < 3; i++) {
        particles.push({
            x: x + (Math.random() - 0.5) * 20,
            y: y + Math.random() * 6,
            vx: (Math.random() - 0.5) * 0.6,
            vy: -Math.random() * 0.8 - 0.2,
            alpha: 0.9,
            size: Math.random() * 2.5 + 1.5,
            glow: false,
            color: `hsl(${95 + Math.random() * 25}, 55%, ${45 + Math.random() * 20}%)`,
        });
    }
}

function createEffectParticles(x, y) {
    if (particleStyle === 'forge') createForgeSparks(x, y);
    else if (particleStyle === 'bubble') createBubbleParticles(x, y);
    else if (particleStyle === 'leaf') createLeafParticles(x, y);
    else createSparkleParticles(x, y);
    if (particleStyle === 'forge' && forgeAmbient) {
        for (let i = 0; i < 2; i++) {
            particles.push({
                x: x + (Math.random() - 0.5) * 16,
                y: y + (Math.random() - 0.5) * 8,
                vx: (Math.random() - 0.5) * 0.3,
                vy: -Math.random() * 0.6,
                alpha: 0.8,
                size: Math.random() * 1.5 + 0.8,
                glow: true,
                color: `hsl(${210 + Math.random() * 20}, 25%, 65%)`,
            });
        }
    }
}

function tickAmbientParticles() {
    const ax = forgeAnchor.x;
    const ay = forgeAnchor.y;
    if (forgeAmbient && ambientTimer % 120 === 0) {
        createForgeSparks(ax, ay);
    } else if (!forgeAmbient) {
        if (particleStyle === 'sparkle' && ambientTimer % 50 === 0) {
            createSparkleParticles(W * 0.5, H * 0.42);
        } else if (particleStyle === 'bubble' && ambientTimer % 60 === 0) {
            createBubbleParticles(W * 0.55, H * 0.65);
        } else if (particleStyle === 'leaf' && ambientTimer % 55 === 0) {
            createLeafParticles(W * 0.45, H * 0.5);
        }
    }
}

function drawHeader() {
    if (currentView !== VIEW.MAIN) {
        drawShadowText(fullTitle, 14, 24, FONT.title, titleColor);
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
        hasList: currentView === VIEW.BUY || currentView === VIEW.SKILL || currentView === VIEW.EXCHANGE || currentView === VIEW.MARKET,
    });
    drawShadowText(hint, W / 2, H - 10, FONT.hint, titleColor, 'center');
}

function makeDetailCtrl() {
    return createShopDetailController({
        get ctx() { return ctx; },
        W,
        H,
        buyCatalog,
        get skillCatalog() { return skillCatalog; },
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
    });
}

function getMainPanelLayout() {
    const h = MAIN_OPTS_START + mainOptions.length * MAIN_ROW_H + 16;
    return { x: MAIN_PANEL.x, y: MAIN_PANEL.y, w: MAIN_PANEL.w, h, r: MAIN_PANEL.r };
}

function drawMainView() {
    const p = getMainPanelLayout();
    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);

    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.title;
    ctx.fillText(fullTitle, p.x + 12, p.y + 22);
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

function skillListMetrics() {
    const p = SKILL_PANEL;
    const listY = p.y + SKILL_LIST_TOP;
    const listH = p.h - SKILL_LIST_TOP - 10;
    const contentH = skillCatalog.length * SKILL_ROW_H;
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
    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.skillTitle;
    ctx.fillText('📖 技能修練（200G/項）', p.x + 12, p.y + 24);
    if (!skillCanLearnMore) {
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

    if (!skillCatalog.length) {
        ctx.fillStyle = PARCH.inkSoft;
        ctx.font = FONT.skillMeta;
        ctx.fillText('載入中…', p.x + 12, listY + 24);
        return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x + 4, listY, p.w - 8, listH);
    ctx.clip();

    skillCatalog.forEach((entry, index) => {
        const row = skillRowRect(index);
        if (row.y + row.h < listY || row.y > listY + listH) return;
        const isHover = hoverSkillIndex === index;
        if (isHover && !entry.learned) {
            ctx.fillStyle = PARCH.hover;
            ctx.fillRect(row.x, row.y, row.w, row.h);
        }
        ctx.strokeStyle = 'rgba(92, 58, 33, 0.2)';
        ctx.strokeRect(row.x, row.y, row.w, row.h);
        ctx.fillStyle = entry.learned ? PARCH.disabled : PARCH.ink;
        ctx.font = FONT.skillRow;
        const tag = entry.category === 'life' ? '生活' : '戰鬥';
        const status = entry.learned ? '已學' : `${entry.price}G`;
        ctx.fillText(`${tag} · ${entry.name}`, row.x + 6, row.y + 18);
        ctx.fillStyle = entry.learned ? PARCH.disabled : PARCH.inkMuted;
        ctx.font = FONT.skillMeta;
        const metaLine = entry.detailLabel || `MP ${entry.mpLabel ?? entry.baseMp}`;
        ctx.fillText(`${metaLine}  ·  ${status}  ›`, row.x + 6, row.y + 32);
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
    for (let i = 0; i < skillCatalog.length; i++) {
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
        const res = await fetch(`${API_BASE}/shop-skills/${charId}?shop=${shopType}`);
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
        console.warn(`[${logTag}] load skills failed`, e);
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
            body: JSON.stringify({ charId, skillKey: entry.skillKey, shopType }),
        });
        const data = await res.json();
        if (!data.success) {
            playDeclineSound();
            showToast(`❌ ${data.message || '學習失敗'}`);
            return;
        }
        shopGold = data.gold;
        playCoinSound();
        createEffectParticles(W / 2, H * 0.45);
        showToast(`✅ 學會 ${data.name}`);
        await loadSkillCatalog();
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

function buildExchangeDisplayList() {
    const items = [];
    if (!exchangeRecipes.length) return items;

    if (exchangeSectionFilter) {
        exchangeRecipes
            .filter((r) => r.section === exchangeSectionFilter)
            .forEach((recipe) => items.push({
                type: 'recipe',
                recipe,
                recipeIndex: exchangeRecipes.indexOf(recipe),
            }));
        return items;
    }

    const imprint = exchangeRecipes.filter((r) => r.section === 'imprint');
    const stone = exchangeRecipes.filter((r) => r.section === 'stone');
    if (imprint.length) {
        items.push({ type: 'header', label: '📿 印記兌換精鍊石' });
        imprint.forEach((recipe) => items.push({ type: 'recipe', recipe, recipeIndex: exchangeRecipes.indexOf(recipe) }));
    }
    if (stone.length) {
        items.push({ type: 'header', label: '📜 精鍊石兌換升級卷' });
        stone.forEach((recipe) => items.push({ type: 'recipe', recipe, recipeIndex: exchangeRecipes.indexOf(recipe) }));
    }
    return items;
}

function exchangeListMetrics() {
    const p = BUY_PANEL;
    const listY = p.y + BUY_LIST_TOP;
    const listH = p.h - BUY_LIST_TOP - BUY_LIST_BOTTOM_PAD;
    const display = buildExchangeDisplayList();
    let contentH = 0;
    display.forEach((entry) => {
        contentH += entry.type === 'header' ? EXCHANGE_SECTION_H : BUY_ROW_H;
    });
    const maxScroll = Math.max(0, contentH - listH);
    if (exchangeScrollOffset > maxScroll) exchangeScrollOffset = maxScroll;
    return { listY, listH, contentH, maxScroll, display };
}

function exchangeRowRect(displayIndex) {
    const p = BUY_PANEL;
    const { listY, display } = exchangeListMetrics();
    let y = listY - exchangeScrollOffset;
    for (let i = 0; i < displayIndex; i++) {
        y += display[i].type === 'header' ? EXCHANGE_SECTION_H : BUY_ROW_H;
    }
    const entry = display[displayIndex];
    const h = entry?.type === 'header' ? EXCHANGE_SECTION_H : BUY_ROW_H - 4;
    return { x: p.x + BUY_LIST_PAD, y, w: p.w - BUY_LIST_PAD * 2 - 12, h };
}

function countShopItemQty(itemId) {
    let total = 0;
    for (const slot of shopInventory) {
        if (slot && Number(slot.id) === Number(itemId)) total += slot.count || 1;
    }
    return total;
}

function getExchangeMaxQty(recipe) {
    if (!recipe?.costs?.length) return 0;
    let max = 99;
    for (const cost of recipe.costs) {
        const owned = countShopItemQty(cost.itemId);
        const batches = Math.floor(owned / cost.qty);
        max = Math.min(max, batches);
    }
    return Math.max(0, max);
}

function drawExchangeRow(entry, displayIndex, listY, listH) {
    const row = exchangeRowRect(displayIndex);
    if (row.y + row.h < listY || row.y > listY + listH) return;

    if (entry.type === 'header') {
        ctx.fillStyle = PARCH.inkSoft;
        ctx.font = FONT.menu;
        ctx.fillText(entry.label, row.x + 4, row.y + 18);
        ctx.strokeStyle = 'rgba(92, 58, 33, 0.25)';
        ctx.beginPath();
        ctx.moveTo(row.x, row.y + row.h - 2);
        ctx.lineTo(row.x + row.w, row.y + row.h - 2);
        ctx.stroke();
        return;
    }

    const recipe = entry.recipe;
    const isHover = hoverExchangeIndex === displayIndex;
    const rewardId = recipe.reward.itemId;
    const info = window.getItemInfo?.(rewardId);
    const costLabel = formatExchangeCostLabel(recipe, (id) => window.getItemInfo?.(id));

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
    drawItemIconInBox(rewardId, iconX, iconY, BUY_ICON_BOX, BUY_ICON_BOX);

    const textX = iconX + BUY_ICON_BOX + 8;
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText(truncateShopText(info?.name || `物品${rewardId}`, 16), textX, row.y + 18);

    ctx.fillStyle = PARCH.inkMuted;
    ctx.font = FONT.hint;
    ctx.fillText(truncateShopText(costLabel, 28), textX, row.y + 34);

    const canExchange = getExchangeMaxQty(recipe) > 0;
    ctx.fillStyle = canExchange ? PARCH.gold : PARCH.disabled;
    ctx.font = FONT.body;
    ctx.textAlign = 'right';
    ctx.fillText(canExchange ? '›' : '材料不足', row.x + row.w - 8, row.y + row.h / 2 + 5);
    ctx.textAlign = 'left';
}

function drawExchangeView() {
    const p = BUY_PANEL;
    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);
    const panelTitle = (exchangeSectionFilter && exchangeSectionTitles[exchangeSectionFilter])
        || exchangeCatalogTitle;
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText(panelTitle, p.x + 12, p.y + 22);
    ctx.strokeStyle = 'rgba(92, 58, 33, 0.5)';
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y + 28);
    ctx.lineTo(p.x + p.w - 12, p.y + 28);
    ctx.stroke();

    const { listY, listH, contentH, maxScroll, display } = exchangeListMetrics();
    if (!display.length) {
        ctx.fillStyle = PARCH.inkSoft;
        ctx.font = FONT.body;
        ctx.textAlign = 'center';
        ctx.fillText('暫無兌換配方', p.x + p.w / 2, p.y + p.h / 2);
        ctx.textAlign = 'left';
        return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x + 4, listY, p.w - 8, listH);
    ctx.clip();
    display.forEach((entry, index) => drawExchangeRow(entry, index, listY, listH));
    ctx.restore();

    drawListScrollbar(listY, listH, contentH, maxScroll, exchangeScrollOffset);
    if (maxScroll > 0) {
        ctx.fillStyle = PARCH.inkMuted;
        ctx.font = FONT.hint;
        ctx.textAlign = 'center';
        ctx.fillText('↕ 滑動查看更多', p.x + p.w / 2, p.y + p.h - 6);
        ctx.textAlign = 'left';
    }
}

function drawExchangeConfirmDialog() {
    if (!pendingExchange) return;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);

    const d = BUY_DIALOG;
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.88);

    const recipe = exchangeRecipes[pendingExchange.recipeIndex];
    const rewardId = recipe.reward.itemId;
    const info = window.getItemInfo?.(rewardId);
    const btns = getBuyDialogButtons();
    const costLabel = formatExchangeCostLabel(recipe, (id) => window.getItemInfo?.(id));

    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.textAlign = 'center';
    ctx.fillText('確定兌換？', d.x + d.w / 2, d.y + 22);
    ctx.textAlign = 'left';

    drawInvSlot(btns.iconBox.x, btns.iconBox.y, btns.iconBox.w, false);
    drawItemIconInBox(rewardId, btns.iconBox.x, btns.iconBox.y, btns.iconBox.w, btns.iconBox.h);

    const tx = btns.iconBox.x + btns.iconBox.w + 12;
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText(info?.name || `物品${rewardId}`, tx, d.y + 44);
    ctx.fillStyle = PARCH.inkMuted;
    ctx.font = FONT.body;
    ctx.fillText(truncateShopText(costLabel, 24), tx, d.y + 62);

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
    ctx.fillText('次數', d.x + 20, d.y + 78);

    drawQtyBtn(btns.minus, '-', 'xminus');
    if (hoverBtn === 'xqty') {
        ctx.fillStyle = PARCH.hover;
        ctx.fillRect(btns.qtyHit.x, btns.qtyHit.y, btns.qtyHit.w, btns.qtyHit.h);
        ctx.strokeStyle = PARCH.select;
        ctx.strokeRect(btns.qtyHit.x + 0.5, btns.qtyHit.y + 0.5, btns.qtyHit.w - 1, btns.qtyHit.h - 1);
    }
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.gold;
    ctx.textAlign = 'center';
    ctx.fillText(String(pendingExchange.qty), btns.qtyCenterX, btns.qtyCenterY);
    drawQtyBtn(btns.plus, '+', 'xplus');

    const totalReward = recipe.reward.qty * pendingExchange.qty;
    ctx.fillStyle = PARCH.gold;
    ctx.font = FONT.gold;
    ctx.fillText(`獲得 ×${totalReward}`, d.x + d.w / 2, btns.totalY);
    ctx.textAlign = 'left';

    const ch = hoverBtn === 'xconfirm';
    const ca = hoverBtn === 'xcancel';
    ctx.fillStyle = ch ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(btns.confirm.x, btns.confirm.y, btns.confirm.w, btns.confirm.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = FONT.btn;
    ctx.textAlign = 'center';
    ctx.fillText('兌換', btns.confirm.x + btns.confirm.w / 2, btns.confirm.y + 19);
    ctx.fillStyle = ca ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
    ctx.fillRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.strokeStyle = PARCH.inkSoft;
    ctx.strokeRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.fillStyle = PARCH.ink;
    ctx.fillText('取消', btns.cancel.x + btns.cancel.w / 2, btns.cancel.y + 19);
    ctx.textAlign = 'left';
}

async function executeExchange() {
    commitShopQtyInput();
    if (!pendingExchange) return;
    const recipe = exchangeRecipes[pendingExchange.recipeIndex];
    if (!recipe) return;
    const charId = getPlayerCharId();
    if (!username) username = getUsername();
    if (!charId || !username) {
        showToast('❌ 未登入角色');
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/shop-exchange`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                charId,
                username,
                recipeId: recipe.id,
                quantity: pendingExchange.qty,
            }),
        });
        const data = await res.json();
        if (!data.success) {
            playDeclineSound();
            showToast(`❌ ${data.message || '兌換失敗'}`);
            return;
        }
        pendingExchange = null;
        playCoinSound();
        createEffectParticles(W / 2, H * 0.45);
        const info = window.getItemInfo?.(recipe.reward.itemId);
        showToast(`✅ 兌換 ${info?.name || '物品'} ×${data.rewardQty || 1}`);
        await loadShopInventory();
    } catch (e) {
        console.error(`[${logTag}] exchange failed`, e);
        playDeclineSound();
        showToast('❌ 連線失敗');
    }
}

function openExchangeConfirm(recipeIndex) {
    const recipe = exchangeRecipes[recipeIndex];
    if (!recipe) return;
    const maxQty = getExchangeMaxQty(recipe);
    if (maxQty < 1) {
        playDeclineSound();
        showToast('❌ 材料不足');
        return;
    }
    pendingExchange = { recipeIndex, qty: 1, maxQty };
}

function hitTestExchange(px, py) {
    const { listY, listH, display } = exchangeListMetrics();
    if (py < listY || py > listY + listH) return -1;
    for (let i = 0; i < display.length; i++) {
        if (display[i].type !== 'recipe') continue;
        const row = exchangeRowRect(i);
        if (inRect(px, py, row)) return i;
    }
    return -1;
}

function drawListScrollbar(listY, listH, contentH, maxScroll, scrollOffset) {
    if (maxScroll <= 0) return;
    const trackX = BUY_PANEL.x + BUY_PANEL.w - 10;
    const trackY = listY + 4;
    const trackH = listH - 8;
    const thumbH = Math.max(24, trackH * (listH / contentH));
    const thumbY = trackY + (scrollOffset / maxScroll) * (trackH - thumbH);
    ctx.fillStyle = 'rgba(92, 58, 33, 0.15)';
    ctx.fillRect(trackX, trackY, 6, trackH);
    ctx.fillStyle = 'rgba(92, 58, 33, 0.55)';
    ctx.fillRect(trackX, thumbY, 6, thumbH);
}

function drawBuyScrollbar(listY, listH, contentH, maxScroll) {
    drawListScrollbar(listY, listH, contentH, maxScroll, buyScrollOffset);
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
    let lineY = row.y + 18;

    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText(truncateShopText(info?.name || `物品${entry.itemId}`, 22), textX, lineY);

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
    detailCtrl?.openSkill(catalogIndex);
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
    ctx.fillText(buyCatalogTitle, p.x + 12, p.y + 22);
    ctx.strokeStyle = 'rgba(92, 58, 33, 0.5)';
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y + 28);
    ctx.lineTo(p.x + p.w - 12, p.y + 28);
    ctx.stroke();

    if (!buyCatalog.length) {
        ctx.fillStyle = PARCH.inkSoft;
        ctx.font = FONT.body;
        ctx.textAlign = 'center';
        ctx.fillText('暫無商品', p.x + p.w / 2, p.y + p.h / 2);
        ctx.textAlign = 'left';
        return;
    }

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

function isConsignableForShop(itemId) {
    return supportsConsignment && isConsignableItem(shopType, itemId, (id) => window.getItemInfo?.(id));
}

function marketListMetrics() {
    const p = BUY_PANEL;
    const listY = p.y + BUY_LIST_TOP;
    const listH = p.h - BUY_LIST_TOP - BUY_LIST_BOTTOM_PAD;
    const contentH = marketListings.length * BUY_ROW_H;
    const maxScroll = Math.max(0, contentH - listH);
    if (marketScrollOffset > maxScroll) marketScrollOffset = maxScroll;
    return { listY, listH, contentH, maxScroll };
}

function marketRowRect(index) {
    const p = BUY_PANEL;
    const { listY } = marketListMetrics();
    return { x: p.x + BUY_LIST_PAD, y: listY + index * BUY_ROW_H - marketScrollOffset, w: p.w - BUY_LIST_PAD * 2 - 12, h: BUY_ROW_H - 4 };
}

function hitTestMarket(px, py) {
    const { listY, listH } = marketListMetrics();
    if (py < listY || py > listY + listH) return -1;
    return marketListings.findIndex((_, index) => inRect(px, py, marketRowRect(index)));
}

function drawMarketView() {
    const p = BUY_PANEL;
    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText('🏪 玩家自由買賣', p.x + 12, p.y + 22);
    ctx.strokeStyle = 'rgba(92, 58, 33, 0.5)';
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y + 28);
    ctx.lineTo(p.x + p.w - 12, p.y + 28);
    ctx.stroke();

    const { listY, listH, contentH, maxScroll } = marketListMetrics();
    if (!marketListings.length) {
        ctx.fillStyle = PARCH.inkMuted;
        ctx.font = FONT.body;
        ctx.textAlign = 'center';
        ctx.fillText('暫時未有玩家寄賣', p.x + p.w / 2, listY + 40);
        ctx.textAlign = 'left';
        return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x + 4, listY, p.w - 8, listH);
    ctx.clip();
    marketListings.forEach((entry, index) => {
        const row = marketRowRect(index);
        if (row.y + row.h < listY || row.y > listY + listH) return;
        const info = window.getItemInfo?.(entry.itemId);
        if (hoverMarketIndex === index) {
            ctx.fillStyle = PARCH.hover;
            ctx.fillRect(row.x, row.y, row.w, row.h);
            ctx.strokeStyle = PARCH.select;
            ctx.lineWidth = 1.5;
        } else {
            ctx.strokeStyle = 'rgba(92, 58, 33, 0.15)';
            ctx.lineWidth = 1;
        }
        ctx.strokeRect(row.x, row.y, row.w, row.h);
        const iconX = row.x + 6;
        const iconY = row.y + (row.h - BUY_ICON_BOX) / 2;
        drawInvSlot(iconX, iconY, BUY_ICON_BOX, false);
        drawItemIconInBox(entry.itemId, iconX, iconY, BUY_ICON_BOX, BUY_ICON_BOX);
        const qty = Math.max(1, Number(entry.quantity) || 1);
        const textX = iconX + BUY_ICON_BOX + 8;
        ctx.fillStyle = PARCH.ink;
        ctx.font = FONT.menu;
        const nameBase = info?.name || entry.name || `物品${entry.itemId}`;
        ctx.fillText(`${truncateShopText(nameBase, 14)} ×${qty}`, textX, row.y + 16);
        ctx.fillStyle = PARCH.inkMuted;
        ctx.font = FONT.hint;
        ctx.fillText(`賣家：${truncateShopText(entry.sellerCharName || '？', 10)}`, textX, row.y + 32);
        ctx.fillStyle = '#6a4a28';
        ctx.fillText(formatRemainingTime(listingRemainingMs(entry)), textX + 118, row.y + 32);
        ctx.fillStyle = PARCH.gold;
        ctx.font = FONT.gold;
        ctx.textAlign = 'right';
        ctx.fillText(`${entry.price}G  ›`, row.x + row.w - 8, row.y + row.h / 2 + 5);
        ctx.textAlign = 'left';
    });
    ctx.restore();
    drawListScrollbar(listY, listH, contentH, maxScroll, marketScrollOffset);
}

function getMarketConfirmButtons() {
    const d = MARKET_CONFIRM;
    return {
        confirm: { x: d.x + 28, y: d.y + 108, w: 92, h: 28 },
        cancel: { x: d.x + 132, y: d.y + 108, w: 92, h: 28 },
        iconBox: { x: d.x + 20, y: d.y + 36, w: 48, h: 48 },
    };
}

function drawMarketConfirmDialog() {
    if (!pendingMarketBuy) return;
    const entry = marketListings.find((listing) => listing.id === pendingMarketBuy.listingId) || pendingMarketBuy.entry;
    if (!entry) return;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);
    const d = MARKET_CONFIRM;
    const btns = getMarketConfirmButtons();
    const info = window.getItemInfo?.(entry.itemId);
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.9);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.textAlign = 'center';
    ctx.fillText('確定購買玩家寄賣？', d.x + d.w / 2, d.y + 22);
    ctx.textAlign = 'left';
    drawInvSlot(btns.iconBox.x, btns.iconBox.y, btns.iconBox.w, false);
    drawItemIconInBox(entry.itemId, btns.iconBox.x, btns.iconBox.y, btns.iconBox.w, btns.iconBox.h);
    const tx = btns.iconBox.x + btns.iconBox.w + 12;
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText(info?.name || entry.name || `物品${entry.itemId}`, tx, d.y + 48);
    ctx.fillStyle = PARCH.inkMuted;
    ctx.font = FONT.body;
    const qty = Math.max(1, Number(entry.quantity) || 1);
    ctx.fillText(`賣家：${entry.sellerCharName || '？'}  ·  數量 ×${qty}`, tx, d.y + 68);
    ctx.fillStyle = PARCH.gold;
    ctx.font = FONT.gold;
    ctx.fillText(`售價 ${entry.price}G`, tx, d.y + 88);
    drawDialogButtons(btns, 'mconfirm', 'mcancel', '確認購買', '取消');
}

function computeConsignLayout() {
    const pad = 12;
    sellBagLayout = { x: SELL_COUNTER_X, y: CONSIGN_BOARD.y + CONSIGN_BOARD.h + 8, w: SELL_COUNTER_W, h: BACK_BTN.y - (CONSIGN_BOARD.y + CONSIGN_BOARD.h + 8) - 6, r: 8 };
    bagOriginX = sellBagLayout.x + pad;
    bagOriginY = sellBagLayout.y + pad + 22;
    const innerW = sellBagLayout.w - pad * 2;
    const innerH = sellBagLayout.y + sellBagLayout.h - pad - bagOriginY;
    bagGap = 5;
    bagSlotSize = Math.min(Math.floor((innerW - bagGap * 4) / 5), Math.floor((innerH - bagGap * 3) / 4), 34);
}

function consignSlotRect(index) {
    const gap = 6;
    const size = 40;
    const col = index % CONSIGN_SLOT_COLS;
    const row = Math.floor(index / CONSIGN_SLOT_COLS);
    const totalW = size * CONSIGN_SLOT_COLS + gap * (CONSIGN_SLOT_COLS - 1);
    return { x: CONSIGN_BOARD.x + (CONSIGN_BOARD.w - totalW) / 2 + col * (size + gap), y: CONSIGN_BOARD.y + 26 + row * (size + gap), w: size, h: size };
}

function hitConsignSlot(px, py) {
    for (let i = 0; i < CONSIGN_MAX_SLOTS; i++) if (inRect(px, py, consignSlotRect(i))) return i;
    return -1;
}

function drawConsignView() {
    computeConsignLayout();
    const board = CONSIGN_BOARD;
    drawParchmentRect(board.x, board.y, board.w, board.h, board.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.fillText(`📦 寄賣管理（${myConsignments.length}/${CONSIGN_MAX_SLOTS}）`, board.x + 12, board.y + 18);
    for (let i = 0; i < CONSIGN_MAX_SLOTS; i++) {
        const r = consignSlotRect(i);
        const listing = myConsignments[i];
        drawInvSlot(r.x, r.y, r.w, hoverConsignSlot === i);
        if (!listing) continue;
        drawItemIconInBox(listing.itemId, r.x, r.y, r.w, r.h);
        const qty = Math.max(1, Number(listing.quantity) || 1);
        ctx.fillStyle = PARCH.ink;
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(`×${qty}`, r.x + r.w - 2, r.y + 11);
        ctx.textAlign = 'left';
        ctx.font = 'bold 9px "Microsoft JhengHei"';
        if (listing.status === 'sold') {
            ctx.fillStyle = 'rgba(160, 40, 40, 0.72)';
            ctx.fillRect(r.x, r.y + r.h - 14, r.w, 14);
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.fillText('SOLD', r.x + r.w / 2, r.y + r.h - 4);
        } else if (listing.expired) {
            ctx.fillStyle = 'rgba(80, 80, 80, 0.65)';
            ctx.fillRect(r.x, r.y + r.h - 14, r.w, 14);
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.fillText('過期', r.x + r.w / 2, r.y + r.h - 4);
        } else {
            ctx.fillStyle = PARCH.gold;
            ctx.textAlign = 'right';
            ctx.fillText(`${listing.price}G`, r.x + r.w - 2, r.y + r.h - 3);
        }
        ctx.textAlign = 'left';
    }
    const bag = sellBagLayout;
    drawParchmentRect(bag.x, bag.y, bag.w, bag.h, bag.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    const bagLabels = { armor: '防具', item: '藥水／封印球', grocery: '材料' };
    ctx.fillText(`🎒 背包（拖${bagLabels[shopType] || '物品'}上架）`, bag.x + 12, bag.y + 20);
    for (let i = 0; i < INV_SLOTS; i++) {
        const r = slotRect(i);
        const item = shopInventory[i];
        drawInvSlot(r.x, r.y, r.w, hoverInvSlot === i || drag.fromSlot === i);
        if (!item) continue;
        drawItemIconInBox(item.id, r.x, r.y, r.w, r.h);
        if (!isConsignableForShop(item.id)) {
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.fillRect(r.x, r.y, r.w, r.h);
        }
        if (item.count > 1) {
            ctx.fillStyle = PARCH.ink;
            ctx.font = 'bold 11px Arial';
            ctx.textAlign = 'right';
            ctx.fillText(String(item.count), r.x + r.w - 3, r.y + r.h - 3);
            ctx.textAlign = 'left';
        }
    }
    if (drag.active && drag.fromSlot >= 0 && shopInventory[drag.fromSlot]) {
        ctx.save();
        ctx.globalAlpha = 0.8;
        drawItemIconInBox(shopInventory[drag.fromSlot].id, drag.ghostX - bagSlotSize / 2, drag.ghostY - bagSlotSize / 2, bagSlotSize, bagSlotSize);
        ctx.restore();
    }
}

function drawDialogButtons(btns, confirmKey, cancelKey, confirmLabel, cancelLabel) {
    ctx.fillStyle = hoverBtn === confirmKey ? '#8a6f48' : '#5c3a21';
    ctx.fillRect(btns.confirm.x, btns.confirm.y, btns.confirm.w, btns.confirm.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = FONT.btn;
    ctx.textAlign = 'center';
    ctx.fillText(confirmLabel, btns.confirm.x + btns.confirm.w / 2, btns.confirm.y + 19);
    ctx.fillStyle = hoverBtn === cancelKey ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
    ctx.fillRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.strokeStyle = PARCH.inkSoft;
    ctx.strokeRect(btns.cancel.x, btns.cancel.y, btns.cancel.w, btns.cancel.h);
    ctx.fillStyle = PARCH.ink;
    ctx.fillText(cancelLabel, btns.cancel.x + btns.cancel.w / 2, btns.cancel.y + 19);
    ctx.textAlign = 'left';
}

function getConsignDialogButtons() {
    const d = CONSIGN_DIALOG;
    return {
        priceMinus: { x: d.x + 38, y: d.y + 82, w: 30, h: 24 },
        pricePlus: { x: d.x + 146, y: d.y + 82, w: 30, h: 24 },
        priceHit: { x: d.x + 72, y: d.y + 80, w: 70, h: 28 },
        qtyMinus: { x: d.x + 38, y: d.y + 112, w: 30, h: 24 },
        qtyPlus: { x: d.x + 146, y: d.y + 112, w: 30, h: 24 },
        qtyHit: { x: d.x + 72, y: d.y + 110, w: 70, h: 28 },
        confirm: { x: d.x + 28, y: d.y + 164, w: 92, h: 28 },
        cancel: { x: d.x + 144, y: d.y + 164, w: 92, h: 28 },
    };
}

function drawConsignListDialog() {
    if (!pendingConsignList) return;
    const ps = pendingConsignList;
    const info = window.getItemInfo?.(ps.itemId);
    const d = CONSIGN_DIALOG;
    const btns = getConsignDialogButtons();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.92);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.textAlign = 'center';
    ctx.fillText(ps.step === 1 ? '設定寄賣售價' : '再次確認寄賣', d.x + d.w / 2, d.y + 24);
    ctx.fillText(info?.name || `物品${ps.itemId}`, d.x + d.w / 2, d.y + 48);
    ctx.fillStyle = PARCH.inkMuted;
    ctx.font = FONT.body;
    if (ps.step === 1) {
        ctx.fillText('手續費為總售價的 10%', d.x + d.w / 2, d.y + 68);
        const drawAdjust = (minus, plus, hit, value, label, keyPrefix) => {
            ctx.textAlign = 'left';
            ctx.fillStyle = PARCH.inkSoft;
            ctx.font = FONT.body;
            ctx.fillText(label, d.x + 18, minus.y + 17);
            for (const [r, labelText, key] of [[minus, '-', `${keyPrefix}minus`], [plus, '+', `${keyPrefix}plus`]]) {
                ctx.fillStyle = hoverBtn === key ? 'rgba(92,58,33,0.28)' : 'rgba(92,58,33,0.12)';
                ctx.fillRect(r.x, r.y, r.w, r.h);
                ctx.strokeStyle = PARCH.inkSoft;
                ctx.strokeRect(r.x, r.y, r.w, r.h);
                ctx.fillStyle = PARCH.ink;
                ctx.font = 'bold 16px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(labelText, r.x + r.w / 2, r.y + 17);
            }
            if (hoverBtn === `${keyPrefix}value`) {
                ctx.fillStyle = PARCH.hover;
                ctx.fillRect(hit.x, hit.y, hit.w, hit.h);
            }
            ctx.fillStyle = PARCH.ink;
            ctx.font = FONT.gold;
            ctx.fillText(String(value), hit.x + hit.w / 2, minus.y + 17);
        };
        drawAdjust(btns.priceMinus, btns.pricePlus, btns.priceHit, ps.price, '總價', 'cprice');
        if (ps.stackable) drawAdjust(btns.qtyMinus, btns.qtyPlus, btns.qtyHit, ps.qty, '數量', 'cqty');
        ctx.fillStyle = PARCH.gold;
        ctx.font = FONT.body;
        ctx.fillText(`手續費 ${ps.fee}G（持有 ${shopGold}G）`, d.x + d.w / 2, d.y + 154);
    } else {
        ctx.fillText(`數量 ×${ps.qty} · 總價 ${ps.price}G · 手續費 ${ps.fee}G`, d.x + d.w / 2, d.y + 84);
        ctx.fillText('手續費即時扣除且不可退還', d.x + d.w / 2, d.y + 108);
        ctx.fillText('確定寄賣？', d.x + d.w / 2, d.y + 132);
    }
    drawDialogButtons(btns, 'cconfirm', 'ccancel', ps.step === 1 ? '下一步' : '確認寄賣', ps.step === 1 ? '取消' : '返回');
}

function getConsignActionButtons() {
    const d = LEARN_DIALOG;
    return {
        confirm: { x: d.x + 28, y: d.y + 108, w: 92, h: 28 },
        cancel: { x: d.x + 132, y: d.y + 108, w: 92, h: 28 },
    };
}

function drawConsignActionDialog() {
    if (!pendingConsignAction) return;
    const pa = pendingConsignAction;
    const info = window.getItemInfo?.(pa.itemId);
    const d = LEARN_DIALOG;
    const isClaim = pa.kind === 'claim';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.9);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.menu;
    ctx.textAlign = 'center';
    ctx.fillText(isClaim ? (pa.step === 1 ? '領取售價？' : '再次確認領取') : (pa.step === 1 ? '收回寄賣物品？' : '再次確認收回'), d.x + d.w / 2, d.y + 26);
    ctx.fillText(info?.name || `物品${pa.itemId}`, d.x + d.w / 2, d.y + 52);
    ctx.fillStyle = isClaim ? PARCH.gold : PARCH.inkMuted;
    ctx.font = isClaim ? FONT.gold : FONT.body;
    ctx.fillText(isClaim ? `可領取 ${pa.price}G` : '手續費不會退還', d.x + d.w / 2, d.y + 78);
    if (pa.step === 2) {
        ctx.fillStyle = PARCH.inkMuted;
        ctx.font = FONT.body;
        ctx.fillText(isClaim ? '確定領取寄賣售價？' : '物品會回到背包，手續費不退', d.x + d.w / 2, d.y + 98);
    }
    drawDialogButtons(getConsignActionButtons(), 'aconfirm', 'acancel', pa.step === 1 ? '下一步' : (isClaim ? '確認領取' : '確認收回'), pa.step === 1 ? '取消' : '返回');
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
    ctx.fillText(info?.name || `物品${entry.itemId}`, tx, d.y + 44);
    ctx.fillStyle = PARCH.inkMuted;
    ctx.font = FONT.body;
    ctx.fillText(`單價 ${entry.price}G`, tx, d.y + 62);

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
        drawShopScene(ctx, bgImage, W, H, bgPreset);
    } else {
        fillShopFallback(ctx, W, H, bgPreset);
    }

    tickAmbientParticles();

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += particleStyle === 'forge' ? 0.12 : 0.06;
        p.alpha -= particleStyle === 'forge' ? 0.02 : 0.015;
        if (p.alpha <= 0) particles.splice(i, 1);
        else {
            ctx.save();
            ctx.globalAlpha = p.alpha;
            if (p.glow) {
                ctx.shadowBlur = 8;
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
    else if (currentView === VIEW.SKILL) drawSkillView();
    else if (currentView === VIEW.EXCHANGE) drawExchangeView();
    else if (currentView === VIEW.MARKET) drawMarketView();
    else if (currentView === VIEW.CONSIGN) drawConsignView();
    else if (getActiveCustomView()) {
        getActiveCustomView().draw?.(ctx, shopBridge, W, H);
    }
    drawBackButton();
    drawFooterHint();
    if (pendingBuy) drawBuyConfirmDialog();
    if (pendingExchange) drawExchangeConfirmDialog();
    if (pendingMarketBuy) drawMarketConfirmDialog();
    if (pendingConsignList) drawConsignListDialog();
    if (pendingConsignAction) drawConsignActionDialog();
    if (pendingLearn) drawLearnConfirmDialog();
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
            console.warn(`[${logTag}] load gold failed`, e);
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
        console.warn(`[${logTag}] load inventory failed`, e);
    }
}

async function loadShopData() {
    await loadShopGold();
    if (currentView === VIEW.SELL || currentView === VIEW.CONSIGN) await loadShopInventory();
    if (currentView === VIEW.MARKET) await loadMarketListings();
    if (currentView === VIEW.CONSIGN) await loadMyConsignments();
}

async function loadMarketListings() {
    if (!supportsConsignment) return;
    marketListings = [];
    try {
        const res = await fetch(`${API_BASE}${CONSIGN_API}/market?shopType=${encodeURIComponent(shopType)}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.listings)) marketListings = sortMarketListings(data.listings);
    } catch (e) {
        console.warn(`[${logTag}] load market failed`, e);
    }
}

async function loadMyConsignments() {
    if (!supportsConsignment) return;
    myConsignments = [];
    if (!username) username = getUsername();
    if (!username) return;
    try {
        const res = await fetch(`${API_BASE}${CONSIGN_API}/mine?username=${encodeURIComponent(username)}&shopType=${encodeURIComponent(shopType)}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.listings)) myConsignments = data.listings.slice(0, CONSIGN_MAX_SLOTS);
    } catch (e) {
        console.warn(`[${logTag}] load consignments failed`, e);
    }
}

function openMarketConfirm(index) {
    const entry = marketListings[index];
    if (!entry) return;
    if (entry.sellerUsername && entry.sellerUsername === getUsername()) {
        playDeclineSound();
        showToast('❌ 不可購買自己的寄賣');
        return;
    }
    if (shopGold < entry.price) {
        playDeclineSound();
        showToast(`❌ 金幣不足 ${entry.price}G`);
        return;
    }
    pendingMarketBuy = { listingId: entry.id, entry };
}

function syncConsignFee() {
    if (pendingConsignList) pendingConsignList.fee = consignFee(pendingConsignList.price);
}

function openConsignListDialog(slotIndex) {
    if (consignBusy || pendingConsignList || pendingConsignAction) return;
    const item = shopInventory[slotIndex];
    if (!item) return;
    if (!isConsignableForShop(item.id)) {
        playDeclineSound();
        showToast(consignRejectToast(shopType));
        return;
    }
    if (myConsignments.length >= CONSIGN_MAX_SLOTS) {
        playDeclineSound();
        showToast(`❌ 寄賣欄已滿（最多 ${CONSIGN_MAX_SLOTS} 格）`);
        return;
    }
    const info = window.getItemInfo?.(item.id);
    const stackable = shopType === 'item' || shopType === 'grocery';
    const price = Math.max(1, Number(info?.price) || 100);
    pendingConsignList = {
        instanceId: item.instanceId,
        itemId: item.id,
        price,
        qty: 1,
        maxQty: stackable ? Math.max(1, item.count || 1) : 1,
        stackable,
        fee: consignFee(price),
        step: 1,
    };
}

function openConsignSlotAction(slotIndex) {
    if (consignBusy || pendingConsignList || pendingConsignAction) return;
    const listing = myConsignments[slotIndex];
    if (!listing) return;
    if (listing.status === 'sold') {
        pendingConsignAction = { kind: 'claim', listingId: listing.id, itemId: listing.itemId, price: listing.price, step: 1 };
    } else if (listing.status === 'active' || listing.expired) {
        pendingConsignAction = { kind: 'reclaim', listingId: listing.id, itemId: listing.itemId, step: 1 };
    }
}

async function executeMarketBuy() {
    if (!pendingMarketBuy || marketBuyBusy) return;
    if (!username) username = getUsername();
    if (!username) return showToast('❌ 未登入');
    const listingId = pendingMarketBuy.listingId;
    marketBuyBusy = true;
    pendingMarketBuy = null;
    try {
        const res = await fetch(`${API_BASE}${CONSIGN_API}/buy`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, listingId, shopType }),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.message || '購買失敗');
        shopGold = data.gold;
        playCoinSound();
        createEffectParticles(W / 2, H * 0.45);
        showToast(`✅ 購入 ${data.itemName || '物品'}`);
        await loadMarketListings();
    } catch (e) {
        playDeclineSound();
        showToast(`❌ ${e.message || '連線失敗'}`);
    } finally {
        marketBuyBusy = false;
    }
}

async function executeConsignList() {
    commitShopQtyInput();
    if (!pendingConsignList || consignBusy) return;
    if (!username) username = getUsername();
    if (!username) return showToast('❌ 未登入');
    if (shopGold < pendingConsignList.fee) {
        playDeclineSound();
        showToast(`❌ 金幣不足，需手續費 ${pendingConsignList.fee}G`);
        return;
    }
    const payload = {
        username,
        shopType,
        instanceId: pendingConsignList.instanceId,
        price: pendingConsignList.price,
        quantity: pendingConsignList.qty,
    };
    consignBusy = true;
    hideShopQtyInput();
    pendingConsignList = null;
    try {
        const res = await fetch(`${API_BASE}${CONSIGN_API}/list`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.message || '寄賣失敗');
        shopGold = data.gold;
        playCoinSound();
        createEffectParticles(W / 2, H * 0.35);
        showToast(`✅ 已寄賣（手續費 ${data.fee}G）`);
        await Promise.all([loadShopInventory(), loadMyConsignments()]);
    } catch (e) {
        playDeclineSound();
        showToast(`❌ ${e.message || '連線失敗'}`);
    } finally {
        consignBusy = false;
    }
}

async function executeConsignAction() {
    if (!pendingConsignAction || consignBusy) return;
    if (!username) username = getUsername();
    if (!username) return showToast('❌ 未登入');
    const action = pendingConsignAction;
    consignBusy = true;
    pendingConsignAction = null;
    try {
        const res = await fetch(`${API_BASE}${CONSIGN_API}/${action.kind === 'claim' ? 'claim' : 'reclaim'}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, listingId: action.listingId, shopType }),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.message || '操作失敗');
        if (action.kind === 'claim') {
            shopGold = data.gold;
            showToast(`✅ 領取 +${data.earned}G`);
        } else {
            showToast(`✅ 已收回 ${data.itemName || '物品'}`);
        }
        playCoinSound();
        await Promise.all([loadShopInventory(), loadMyConsignments(), loadShopGold()]);
    } catch (e) {
        playDeclineSound();
        showToast(`❌ ${e.message || '連線失敗'}`);
    } finally {
        consignBusy = false;
    }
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
    const p = getMainPanelLayout();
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
    hoverMarketIndex = -1;
    hoverSkillIndex = -1;
    hoverExchangeIndex = -1;
    hoverInvSlot = -1;
    hoverConsignSlot = -1;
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

    if (pendingExchange) {
        const btns = getBuyDialogButtons();
        if (inRect(px, py, btns.minus)) hoverBtn = 'xminus';
        else if (inRect(px, py, btns.plus)) hoverBtn = 'xplus';
        else if (inRect(px, py, btns.qtyHit)) hoverBtn = 'xqty';
        else if (inRect(px, py, btns.confirm)) hoverBtn = 'xconfirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'xcancel';
        return;
    }

    if (pendingMarketBuy) {
        const btns = getMarketConfirmButtons();
        if (inRect(px, py, btns.confirm)) hoverBtn = 'mconfirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'mcancel';
        return;
    }

    if (pendingConsignList) {
        const btns = getConsignDialogButtons();
        if (pendingConsignList.step === 1) {
            if (inRect(px, py, btns.priceMinus)) hoverBtn = 'cpriceminus';
            else if (inRect(px, py, btns.pricePlus)) hoverBtn = 'cpriceplus';
            else if (inRect(px, py, btns.priceHit)) hoverBtn = 'cpricevalue';
            else if (pendingConsignList.stackable && inRect(px, py, btns.qtyMinus)) hoverBtn = 'cqtyminus';
            else if (pendingConsignList.stackable && inRect(px, py, btns.qtyPlus)) hoverBtn = 'cqtyplus';
            else if (pendingConsignList.stackable && inRect(px, py, btns.qtyHit)) hoverBtn = 'cqtyvalue';
        }
        if (inRect(px, py, btns.confirm)) hoverBtn = 'cconfirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'ccancel';
        return;
    }

    if (pendingConsignAction) {
        const btns = getConsignActionButtons();
        if (inRect(px, py, btns.confirm)) hoverBtn = 'aconfirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'acancel';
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

    if (currentView !== VIEW.MAIN && inRect(px, py, BACK_BTN)) {
        hoverBtn = 'back';
        return;
    }

    if (currentView === VIEW.MAIN) {
        hoverIndex = hitTestMain(px, py);
    } else if (currentView === VIEW.BUY) {
        hoverBuyIndex = hitTestBuy(px, py);
    } else if (currentView === VIEW.MARKET) {
        hoverMarketIndex = hitTestMarket(px, py);
    } else if (currentView === VIEW.EXCHANGE) {
        hoverExchangeIndex = hitTestExchange(px, py);
    } else if (currentView === VIEW.SKILL) {
        hoverSkillIndex = hitTestSkill(px, py);
    } else if (currentView === VIEW.SELL) {
        computeSellLayout();
        hoverInvSlot = hitInvSlot(px, py);
        if (pendingSell) {
            computeSellLayout();
            if (inRect(px, py, sellBtnMinus)) hoverBtn = 'sminus';
            else if (inRect(px, py, sellBtnPlus)) hoverBtn = 'splus';
            else if (sellQtyHit && inRect(px, py, sellQtyHit)) hoverBtn = 'sqty';
            else if (inRect(px, py, sellBtnConfirm)) hoverBtn = 'sconfirm';
        }
        sellZoneHot = inSellZone(px, py);
    } else if (currentView === VIEW.CONSIGN) {
        computeConsignLayout();
        hoverInvSlot = hitInvSlot(px, py);
        hoverConsignSlot = hitConsignSlot(px, py);
    } else if (getActiveCustomView()) {
        getActiveCustomView().updateHover?.(px, py, shopBridge, W, H);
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
        createEffectParticles(W / 2, H * 0.45);
        const info = window.getItemInfo?.(entry.itemId);
        showToast(`✅ 購入 ${info?.name || '物品'} ×${data.quantity || 1}`);
    } catch (e) {
        console.error(`[${logTag}] buy failed`, e);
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
        createEffectParticles(SELL_COUNTER_X + SELL_COUNTER_W / 2, sellCounterLayout.y + 40);
        showToast(`✅ 賣出 +${data.earned}G`);
    } catch (e) {
        console.error(`[${logTag}] sell failed`, e);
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
        hoverIndex = -1;
    } else if (opt.action === 'sell') {
        currentView = VIEW.SELL;
        hoverIndex = -1;
        pendingSell = null;
        loadShopGold();
        loadShopInventory();
    } else if (opt.action === 'market' && supportsConsignment) {
        currentView = VIEW.MARKET;
        hoverIndex = -1;
        pendingMarketBuy = null;
        marketScrollOffset = 0;
        loadShopGold();
        loadMarketListings();
    } else if (opt.action === 'consignManage' && supportsConsignment) {
        currentView = VIEW.CONSIGN;
        hoverIndex = -1;
        pendingConsignList = null;
        pendingConsignAction = null;
        loadShopGold();
        Promise.all([loadShopInventory(), loadMyConsignments()]);
    } else if (opt.action === 'exchange') {
        currentView = VIEW.EXCHANGE;
        exchangeSectionFilter = opt.exchangeSection || null;
        hoverIndex = -1;
        exchangeScrollOffset = 0;
        pendingExchange = null;
        loadShopInventory();
    } else if (opt.action === 'skill') {
        currentView = VIEW.SKILL;
        hoverIndex = -1;
        skillScrollOffset = 0;
        pendingLearn = null;
        loadShopGold();
        loadSkillCatalog();
    } else if (customViews[opt.action]) {
        const cv = customViews[opt.action];
        Promise.resolve(cv.open?.(shopBridge)).then((ok) => {
            if (ok === false) return;
            currentView = `cv:${opt.action}`;
            hoverIndex = -1;
        });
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

    if (pendingExchange) {
        const btns = getBuyDialogButtons();
        if (handleQtyPointerDown(px, py, inRect, {
            canvas,
            minus: btns.minus,
            plus: btns.plus,
            qtyHit: btns.qtyHit,
            getQty: () => pendingExchange.qty,
            setQty: (q) => { pendingExchange.qty = q; },
            getMaxQty: () => pendingExchange.maxQty,
        })) return;
        if (inRect(px, py, btns.confirm)) {
            executeExchange();
            return;
        }
        if (inRect(px, py, btns.cancel) || !inRect(px, py, BUY_DIALOG)) {
            hideShopQtyInput();
            pendingExchange = null;
            return;
        }
        return;
    }

    if (pendingMarketBuy) {
        if (marketBuyBusy) return;
        const btns = getMarketConfirmButtons();
        if (inRect(px, py, btns.confirm)) {
            executeMarketBuy();
            return;
        }
        if (inRect(px, py, btns.cancel) || !inRect(px, py, MARKET_CONFIRM)) {
            pendingMarketBuy = null;
            return;
        }
        return;
    }

    if (pendingConsignList) {
        if (consignBusy) return;
        const btns = getConsignDialogButtons();
        if (pendingConsignList.step === 1) {
            const priceControl = {
                canvas, minus: btns.priceMinus, plus: btns.pricePlus, qtyHit: btns.priceHit,
                getQty: () => pendingConsignList.price,
                setQty: (price) => { pendingConsignList.price = price; syncConsignFee(); },
                getMaxQty: () => 99999999,
            };
            if (handleQtyPointerDown(px, py, inRect, priceControl)) return;
            if (pendingConsignList.stackable && handleQtyPointerDown(px, py, inRect, {
                canvas, minus: btns.qtyMinus, plus: btns.qtyPlus, qtyHit: btns.qtyHit,
                getQty: () => pendingConsignList.qty,
                setQty: (qty) => { pendingConsignList.qty = qty; },
                getMaxQty: () => pendingConsignList.maxQty,
            })) return;
        }
        if (inRect(px, py, btns.confirm)) {
            if (pendingConsignList.step === 1) {
                if (shopGold < pendingConsignList.fee) {
                    playDeclineSound();
                    showToast(`❌ 金幣不足，需手續費 ${pendingConsignList.fee}G`);
                } else {
                    pendingConsignList.step = 2;
                }
            } else {
                executeConsignList();
            }
            return;
        }
        if (inRect(px, py, btns.cancel)) {
            if (pendingConsignList.step === 2) pendingConsignList.step = 1;
            else {
                hideShopQtyInput();
                pendingConsignList = null;
            }
            return;
        }
        if (!inRect(px, py, CONSIGN_DIALOG)) {
            hideShopQtyInput();
            pendingConsignList = null;
        }
        return;
    }

    if (pendingConsignAction) {
        if (consignBusy) return;
        const btns = getConsignActionButtons();
        if (inRect(px, py, btns.confirm)) {
            if (pendingConsignAction.step === 1) pendingConsignAction.step = 2;
            else executeConsignAction();
            return;
        }
        if (inRect(px, py, btns.cancel)) {
            if (pendingConsignAction.step === 2) pendingConsignAction.step = 1;
            else pendingConsignAction = null;
            return;
        }
        if (!inRect(px, py, LEARN_DIALOG)) {
            pendingConsignAction = null;
        }
        return;
    }

    if (detailCtrl?.isOpen) {
        if (detailCtrl.handleClick(px, py)) return;
    }

    if (pendingLearn) {
        const btns = getLearnDialogButtons();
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

    if (currentView !== VIEW.MAIN && inRect(px, py, BACK_BTN)) {
        const cv = getActiveCustomView();
        if (cv?.isOverlayOpen?.() || cv?.isZoomOpen?.()) {
            cv.closeZoom?.();
            cv.closeOverlay?.();
            hoverBtn = null;
            return;
        }
        if (cv) {
            cv.reset?.();
        }
        hideShopQtyInput();
        currentView = VIEW.MAIN;
        pendingSell = null;
        pendingBuy = null;
        pendingExchange = null;
        exchangeSectionFilter = null;
        pendingLearn = null;
        pendingMarketBuy = null;
        pendingConsignList = null;
        pendingConsignAction = null;
        hoverBtn = null;
        return;
    }

    if (getActiveCustomView()) {
        getActiveCustomView().pointerDown?.(px, py, shopBridge, W, H);
        return;
    }

    if (currentView === VIEW.MAIN) {
        const idx = hitTestMain(px, py);
        if (idx >= 0) handleMainClick(idx);
        return;
    }

    if (currentView === VIEW.BUY) {
        const idx = hitTestBuy(px, py);
        if (idx >= 0) openBuyDetail(idx);
        return;
    }

    if (currentView === VIEW.MARKET) {
        const idx = hitTestMarket(px, py);
        if (idx >= 0) openMarketConfirm(idx);
        return;
    }

    if (currentView === VIEW.EXCHANGE) {
        const idx = hitTestExchange(px, py);
        if (idx >= 0) {
            const { display } = exchangeListMetrics();
            const entry = display[idx];
            if (entry?.type === 'recipe') openExchangeConfirm(entry.recipeIndex);
        }
        return;
    }

    if (currentView === VIEW.SKILL) {
        const idx = hitTestSkill(px, py);
        if (idx >= 0) openSkillDetail(idx);
        return;
    }

    if (currentView === VIEW.CONSIGN) {
        if (consignBusy) return;
        computeConsignLayout();
        const consignSlot = hitConsignSlot(px, py);
        if (consignSlot >= 0 && myConsignments[consignSlot]) {
            openConsignSlotAction(consignSlot);
            return;
        }
        const slot = hitInvSlot(px, py);
        if (slot >= 0 && shopInventory[slot]) {
            drag.active = true;
            drag.fromSlot = slot;
            drag.ghostX = drag.startX = px;
            drag.ghostY = drag.startY = py;
        }
        return;
    }

    if (currentView === VIEW.SELL) {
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
            sellTapSlot = slot;
            drag.active = true;
            drag.fromSlot = slot;
            drag.ghostX = drag.startX = px;
            drag.ghostY = drag.startY = py;
        }
    }
}

function onPointerUp(clientX, clientY) {
    const { px, py } = canvasPoint(clientX, clientY);
    if (drag.active) {
        const moved = Math.hypot(px - drag.startX, py - drag.startY) > 8;
        if (currentView === VIEW.CONSIGN) {
            const fromSlot = drag.fromSlot;
            const overBoard = inRect(px, py, CONSIGN_BOARD) || hitConsignSlot(px, py) >= 0;
            if (fromSlot >= 0 && shopInventory[fromSlot] && (!moved || overBoard)) {
                openConsignListDialog(fromSlot);
            }
            drag.active = false;
            drag.fromSlot = -1;
            return;
        }
        computeSellLayout();
        if (!moved && drag.fromSlot >= 0 && shopInventory[drag.fromSlot]) {
            openSellDetail(drag.fromSlot);
        } else if (inSellZone(px, py) && drag.fromSlot >= 0) {
            openSellDetail(drag.fromSlot);
        }
        drag.active = false;
        drag.fromSlot = -1;
        sellZoneHot = false;
        sellTapSlot = -1;
        return;
    }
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
    hoverMarketIndex = -1;
    hoverExchangeIndex = -1;
    hoverInvSlot = -1;
    hoverConsignSlot = -1;
    pendingSell = null;
    pendingBuy = null;
    pendingExchange = null;
    exchangeSectionFilter = null;
    pendingLearn = null;
    pendingMarketBuy = null;
    pendingConsignList = null;
    pendingConsignAction = null;
    closeShopDetail();
    skillScrollOffset = 0;
    buyScrollOffset = 0;
    marketScrollOffset = 0;
    exchangeScrollOffset = 0;
    drag.active = false;
    particles = [];
    const cv = getActiveCustomView();
    if (cv) cv.reset?.();
    Object.keys(customViews).forEach((k) => customViews[k]?.reset?.());
}

function init() {
    canvas = document.getElementById(canvasId);
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    detailCtrl = makeDetailCtrl();
    bgImage = new Image();
    bgImage.src = bgImageSrc;
    bgImage.onload = () => { bgLoaded = true; };
    computeSellLayout();

    canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        const viewBeforeDown = currentView;
        const hadPendingLearn = !!pendingLearn;
        if (detailCtrl?.isOpen) {
            detailCtrl.startTouchScroll(e.pointerId, e.clientY);
            onPointerMove(e.clientX, e.clientY);
            onPointerDown(e.clientX, e.clientY);
            return;
        }
        if (currentView === VIEW.SKILL && !pendingLearn) {
            skillTouchScroll = { active: true, pointerId: e.pointerId, startY: e.clientY, startOffset: skillScrollOffset, moved: false, consumeTap: false };
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (currentView === VIEW.BUY && !pendingBuy && !detailCtrl?.isOpen) {
            buyTouchScroll = { active: true, pointerId: e.pointerId, startY: e.clientY, startOffset: buyScrollOffset, moved: false };
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (currentView === VIEW.MARKET && !pendingMarketBuy) {
            marketTouchScroll = { active: true, pointerId: e.pointerId, startY: e.clientY, startOffset: marketScrollOffset, moved: false };
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (currentView === VIEW.EXCHANGE && !pendingExchange && !detailCtrl?.isOpen) {
            exchangeTouchScroll = { active: true, pointerId: e.pointerId, startY: e.clientY, startOffset: exchangeScrollOffset, moved: false };
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (getActiveCustomView()) {
            const { px, py } = canvasPoint(e.clientX, e.clientY);
            const cv = getActiveCustomView();
            if (cv.pointerDownScroll?.(px, py, W)) {
                customTouchScroll = { active: true, pointerId: e.pointerId };
                onPointerMove(e.clientX, e.clientY);
                return;
            }
        }
        onPointerMove(e.clientX, e.clientY);
        onPointerDown(e.clientX, e.clientY);
        if ((viewBeforeDown === VIEW.MAIN && currentView === VIEW.SKILL) ||
            (hadPendingLearn && !pendingLearn)) {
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
        if (skillTouchScroll.active && e.pointerId === skillTouchScroll.pointerId) {
            const dy = skillTouchScroll.startY - e.clientY;
            if (Math.abs(dy) > 6) skillTouchScroll.moved = true;
            const { maxScroll } = skillListMetrics();
            skillScrollOffset = Math.max(0, Math.min(maxScroll, skillTouchScroll.startOffset + dy));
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
        if (marketTouchScroll.active && e.pointerId === marketTouchScroll.pointerId) {
            const dy = marketTouchScroll.startY - e.clientY;
            if (Math.abs(dy) > 6) marketTouchScroll.moved = true;
            const { maxScroll } = marketListMetrics();
            marketScrollOffset = Math.max(0, Math.min(maxScroll, marketTouchScroll.startOffset + dy));
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (exchangeTouchScroll.active && e.pointerId === exchangeTouchScroll.pointerId) {
            const dy = exchangeTouchScroll.startY - e.clientY;
            if (Math.abs(dy) > 6) exchangeTouchScroll.moved = true;
            const { maxScroll } = exchangeListMetrics();
            exchangeScrollOffset = Math.max(0, Math.min(maxScroll, exchangeTouchScroll.startOffset + dy));
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (customTouchScroll.active && e.pointerId === customTouchScroll.pointerId) {
            const { px } = canvasPoint(e.clientX, e.clientY);
            getActiveCustomView()?.pointerMoveScroll?.(px, W);
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        onPointerMove(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointerup', (e) => {
        if (detailCtrl?.touchScrollActive) {
            detailCtrl.endTouchScroll(e.pointerId);
        }
        if (skillTouchScroll.active && e.pointerId === skillTouchScroll.pointerId) {
            const consume = skillTouchScroll.consumeTap;
            const moved = skillTouchScroll.moved;
            skillTouchScroll.active = false;
            if (!consume && !moved && !pendingLearn) {
                onPointerMove(e.clientX, e.clientY);
                onPointerDown(e.clientX, e.clientY);
            }
            try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
            return;
        }
        if (buyTouchScroll.active && e.pointerId === buyTouchScroll.pointerId) {
            if (!buyTouchScroll.moved && !pendingBuy) {
                onPointerMove(e.clientX, e.clientY);
                onPointerDown(e.clientX, e.clientY);
            }
            buyTouchScroll.active = false;
            try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
            return;
        }
        if (marketTouchScroll.active && e.pointerId === marketTouchScroll.pointerId) {
            if (!marketTouchScroll.moved && !pendingMarketBuy) {
                onPointerMove(e.clientX, e.clientY);
                onPointerDown(e.clientX, e.clientY);
            }
            marketTouchScroll.active = false;
            try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
            return;
        }
        if (exchangeTouchScroll.active && e.pointerId === exchangeTouchScroll.pointerId) {
            if (!exchangeTouchScroll.moved && !pendingExchange) {
                onPointerMove(e.clientX, e.clientY);
                onPointerDown(e.clientX, e.clientY);
            }
            exchangeTouchScroll.active = false;
            try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
            return;
        }
        if (customTouchScroll.active && e.pointerId === customTouchScroll.pointerId) {
            const moved = getActiveCustomView()?.pointerUpScroll?.() || false;
            customTouchScroll.active = false;
            if (!moved) {
                onPointerMove(e.clientX, e.clientY);
                onPointerDown(e.clientX, e.clientY);
            }
            try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
            return;
        }
        onPointerUp(e.clientX, e.clientY);
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointercancel', (e) => {
        skillTouchScroll.active = false;
        buyTouchScroll.active = false;
        marketTouchScroll.active = false;
        exchangeTouchScroll.active = false;
        customTouchScroll.active = false;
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
        if (currentView === VIEW.SKILL && !pendingLearn) {
            const { maxScroll } = skillListMetrics();
            if (maxScroll <= 0) return;
            skillScrollOffset = Math.max(0, Math.min(maxScroll, skillScrollOffset + e.deltaY * 0.6));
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
        if (currentView === VIEW.MARKET && !pendingMarketBuy) {
            const { maxScroll } = marketListMetrics();
            if (maxScroll <= 0) return;
            marketScrollOffset = Math.max(0, Math.min(maxScroll, marketScrollOffset + e.deltaY * 0.6));
            e.preventDefault();
            return;
        }
        if (currentView === VIEW.EXCHANGE && !pendingExchange && !detailCtrl?.isOpen) {
            const { maxScroll } = exchangeListMetrics();
            if (maxScroll <= 0) return;
            exchangeScrollOffset = Math.max(0, Math.min(maxScroll, exchangeScrollOffset + e.deltaY * 0.6));
            e.preventDefault();
            return;
        }
        if (getActiveCustomView()) {
            const { py } = canvasPoint(e.clientX, e.clientY);
            getActiveCustomView().wheel?.(e.deltaY, W, py);
            e.preventDefault();
        }
    }, { passive: false });

    window[isInKey] = false;
    window[lockKey] = false;
}

function startEntry(gridX, gridY) {
    if (window[isInKey] || window[lockKey]) return;
    if (isAnyShopBlocking([isInKey])) return;
    if (window.currentMapConfig?.mapId !== 'map003') return;

    window[lockKey] = true;
    entryGridX = gridX;
    savedZoom = getMode7ZoomFactor();
    currentView = VIEW.MAIN;
    pendingSell = null;
    pendingBuy = null;
    pendingExchange = null;
    exchangeSectionFilter = null;
    pendingMarketBuy = null;
    pendingConsignList = null;
    pendingConsignAction = null;

    animateMode7Zoom(savedZoom, ENTRY_ZOOM, 2000, async () => {
        await loadShopData();
        showOverlay();
        window[isInKey] = true;
        window[lockKey] = false;
    });
}

function exit() {
    if (!window[isInKey] || window[lockKey]) return;

    hideOverlay();
    window[isInKey] = false;
    window[lockKey] = true;

    animateMode7Zoom(getMode7ZoomFactor(), savedZoom, 800, () => {
        snapPlayerToGrid(entryGridX, exitGridY);
        sendPlayerState(player);
        window[lockKey] = false;
    });
}

return { init, startEntry, exit, isInKey, lockKey };
}
