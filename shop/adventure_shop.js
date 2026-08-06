// shop/adventure_shop.js — 摩拉村冒險者旅館（320×320 浮動面板）

import { animateMode7Zoom, getMode7ZoomFactor } from '../modules/rendering.js';
import { player, snapPlayerToGrid } from '../modules/player.js';
import { sendPlayerState } from '../modules/network.js';
import { computeAdvRank } from '../modules/adventure_rank.js';
import { drawShopScene, fillShopFallback } from './shop_bg.js';
import { isAnyShopBlocking } from './trade_shop_mutex.js';
import {
    drawShopMainMenuRow,
    getShopFooterHint,
} from './shop_ui_shared.js';
import { createShopDetailController } from './shop_detail_helpers.js';

export const ADVENTURE_SHOP_REVISION = 4;

function questMod() {
    const mod = window.__PIKA_SHOP_REGISTRY?.['adventure_quest.js'];
    if (!mod) throw new Error('[adventure_shop] adventure_quest not preloaded');
    return mod;
}

function commissionMod() {
    const mod = window.__PIKA_SHOP_REGISTRY?.['player_commission.js'];
    if (!mod) throw new Error('[adventure_shop] player_commission not preloaded');
    return mod;
}

function mysteryMod() {
    const mod = window.__PIKA_SHOP_REGISTRY?.['mystery_quest.js'];
    if (!mod) throw new Error('[adventure_shop] mystery_quest not preloaded');
    return mod;
}

export function drawAdventureQuestView(...args) {
    return questMod().drawAdventureQuestView(...args);
}

const API_BASE = 'https://molai.mycloudnas.com:3001';
const W = 320;
const H = 320;
const ENTRY_ZOOM = 0.32;

function getQuestViewTitle() {
    const p = window.player;
    if (!p) return 'F級討伐委託';
    const isAdv = p.is_adventurer === 1 || p.is_adventurer === true;
    if (!isAdv) return 'F級討伐委託';
    const { label } = computeAdvRank(p.reputation || 0, true);
    return label ? `${label}級討伐委託` : 'F級討伐委託';
}

const VIEW = {
    MAIN: 'main', LEARN: 'learn', FORGET: 'forget', QUEST: 'quest',
    MYSTERY: 'mystery',
    COMMISSION_BOARD: 'commission_board', COMMISSION_MANAGE: 'commission_manage',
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

const GOLD_BADGE = { x: 218, y: 8, w: 94, h: 28, r: 6 };
const MAIN_PANEL = { x: 12, y: 8, w: 248, h: 198, r: 8 };
const MAIN_ROW_H = 24;
const MAIN_OPTS_START = 38;
const BACK_BTN = { x: 16, y: 274, w: 88, h: 28 };

const SKILL_ROW_H = 36;
const SKILL_PANEL = { x: 12, y: 8, w: 296, h: 280, r: 8 };
const SKILL_LIST_TOP = 34;
const SKILL_LIST_PAD = 8;
const CONFIRM_DIALOG = { x: 36, y: 58, w: 248, h: 152, r: 10 };

const mainOptions = [
    { icon: '⚔️', label: '討伐任務', action: 'quest' },
    { icon: '🔮', label: '神秘任務', action: 'mystery' },
    { icon: '📋', label: '玩家委託任務', action: 'commissionBoard' },
    { icon: '📦', label: '委託管理', action: 'commissionManage' },
    { icon: '📖', label: '學習技能', action: 'learn' },
    { icon: '🗑️', label: '忘記技能', action: 'forget' },
];

let canvas = null;
let ctx = null;
let bgImage = null;
let bgLoaded = false;
let animFrame = null;
let visible = false;

let entryGridX = 39;
let savedZoom = 1.0;
let currentView = VIEW.MAIN;

let shopGold = 0;
let hoverIndex = -1;
let hoverBtn = null;
let hoverSkillIndex = -1;
let skillScrollOffset = 0;
let skillTouchScroll = { active: false, pointerId: null, startY: 0, startOffset: 0, moved: false, consumeTap: false };
let questTouchPointerId = null;
let questZoomTapPending = null;
let commissionTouchPointerId = null;

let learnCatalog = [];
let forgetCatalog = [];
let pendingLearn = null;
let pendingForget = null;
let detailCtrl = null;

let particles = [];
let ambientTimer = 0;
let toastMsg = '';
let toastTimer = 0;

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

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function isAdventureQuestTutorial() {
    return window.TutorialSystem?.getStep?.() === 'adventure_quest';
}

function adventureQuestTutorialPhase() {
    return window.TutorialSystem?.getQuestTutorialPhase?.() || 'menu';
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
    try { window.playSfx?.('coin'); } catch (_) {}
}

function playDeclineSound() {
    try { window.playSfx?.('ui_click'); } catch (_) {}
}

function showToast(msg) {
    toastMsg = msg;
    toastTimer = 150;
}

function inRect(px, py, r) {
    return r && px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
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

function createSparks(x, y) {
    for (let i = 0; i < 6; i++) {
        particles.push({
            x, y,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.8) * 4 - 1,
            alpha: 1,
            size: Math.random() * 2 + 1,
            color: `hsl(${Math.random() * 25 + 35}, 80%, ${Math.random() * 30 + 55}%)`,
        });
    }
}

function getActiveCatalog() {
    return currentView === VIEW.FORGET ? forgetCatalog : learnCatalog;
}

function skillListMetrics() {
    const catalog = getActiveCatalog();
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

function drawHeader() {
    if (currentView === VIEW.QUEST) {
        drawShadowText(`⚔️ ${getQuestViewTitle()}`, 14, 24, FONT.title, '#f5e6c4');
    } else if (currentView === VIEW.COMMISSION_BOARD || currentView === VIEW.COMMISSION_MANAGE) {
        // title drawn inside commission module
    } else if (currentView !== VIEW.MAIN) {
        drawShadowText('🏠 冒險者旅館', 14, 24, FONT.title, '#f5e6c4');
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
    if (currentView === VIEW.QUEST && questMod().isAdventureQuestRegisterPending()) return;
    if ((currentView === VIEW.COMMISSION_BOARD || currentView === VIEW.COMMISSION_MANAGE)
        && commissionMod().isPlayerCommissionZoomOpen()) return;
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
        hasList: currentView === VIEW.LEARN || currentView === VIEW.FORGET,
    });
    drawShadowText(hint, W / 2, H - 10, FONT.hint, '#f5e6c4', 'center');
}

function makeDetailCtrl() {
    return createShopDetailController({
        get ctx() { return ctx; },
        W,
        H,
        get learnCatalog() { return learnCatalog; },
        get forgetCatalog() { return forgetCatalog; },
        getItemInfo: (id) => window.getItemInfo?.(id),
        drawParchmentRect,
        FONT,
        showToast,
        playDeclineSound,
        openLearnConfirm,
        openForgetConfirm,
    });
}

function drawMainView() {
    const p = MAIN_PANEL;
    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.title;
    ctx.fillText('🏠 冒險者旅館', p.x + 12, p.y + 22);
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

function drawSkillView() {
    const p = SKILL_PANEL;
    const isForget = currentView === VIEW.FORGET;
    const catalog = getActiveCatalog();

    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.skillTitle;
    ctx.fillText(
        isForget ? '🗑️ 忘記技能' : '📖 技能修練（200G/項）',
        p.x + 12,
        p.y + 24
    );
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
        const canHover = isForget || !entry.learned;

        if (isHover && canHover) {
            ctx.fillStyle = PARCH.hover;
            ctx.fillRect(row.x, row.y, row.w, row.h);
        }
        ctx.strokeStyle = 'rgba(92, 58, 33, 0.2)';
        ctx.strokeRect(row.x, row.y, row.w, row.h);

        const tag = entry.category === 'life' ? '生活' : '戰鬥';
        ctx.fillStyle = isForget ? PARCH.ink : (entry.learned ? PARCH.disabled : PARCH.ink);
        ctx.font = FONT.skillRow;
        ctx.fillText(`${tag} · ${entry.name}`, row.x + 6, row.y + 18);

        ctx.fillStyle = isForget ? PARCH.inkMuted : (entry.learned ? PARCH.disabled : PARCH.inkMuted);
        ctx.font = FONT.skillMeta;
        if (isForget) {
            const lvText = entry.level != null ? `Lv.${entry.level}` : '';
            ctx.fillText(`MP ${entry.baseMp}  ·  ${lvText}  ›`, row.x + 6, row.y + 32);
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

function getConfirmDialogButtons() {
    const d = CONFIRM_DIALOG;
    return {
        confirm: { x: d.x + 28, y: d.y + 108, w: 92, h: 28 },
        cancel: { x: d.x + 132, y: d.y + 108, w: 92, h: 28 },
    };
}

function drawLearnConfirmDialog() {
    if (!pendingLearn) return;
    const entry = learnCatalog[pendingLearn.catalogIndex];
    if (!entry) return;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);

    const d = CONFIRM_DIALOG;
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.9);
    const btns = getConfirmDialogButtons();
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

function findForgetEntry(skillKey) {
    return forgetCatalog.find((e) => e.skillKey === skillKey) || null;
}

function closeShopDetail() {
    detailCtrl?.close();
}

function openSkillDetail(catalogIndex) {
    if (currentView === VIEW.FORGET) {
        detailCtrl?.openForget(catalogIndex);
    } else {
        detailCtrl?.openLearn(catalogIndex);
    }
}

function drawPendingDetail() {
    detailCtrl?.draw(hoverBtn);
}

function drawForgetConfirmDialog() {
    if (!pendingForget) return;
    const entry = findForgetEntry(pendingForget.skillKey);
    if (!entry) return;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, W, H);

    const d = CONFIRM_DIALOG;
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.9);
    const btns = getConfirmDialogButtons();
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
    ctx.fillStyle = ch ? '#8a4040' : '#6b3030';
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

function drawToast() {
    if (!toastMsg || toastTimer <= 0) return;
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
        drawShopScene(ctx, bgImage, W, H, 'adventure');
    } else {
        fillShopFallback(ctx, W, H, 'adventure');
    }

    if (ambientTimer % 140 === 0) createSparks(W * 0.18, H * 0.42);

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.alpha -= 0.02;
        if (p.alpha <= 0) particles.splice(i, 1);
        else {
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    drawHeader();
    if (currentView === VIEW.MAIN) drawMainView();
    else if (currentView === VIEW.LEARN || currentView === VIEW.FORGET) drawSkillView();
    else if (currentView === VIEW.QUEST) questMod().drawAdventureQuestView(ctx, shopBridge, W, H);
    else if (currentView === VIEW.MYSTERY) {
        mysteryMod().drawMysteryQuestView(ctx);
    } else if (currentView === VIEW.COMMISSION_BOARD || currentView === VIEW.COMMISSION_MANAGE) {
        commissionMod().drawPlayerCommissionView(ctx, shopBridge, W, H);
    }
    drawBackButton();
    drawFooterHint();
    if (pendingLearn) drawLearnConfirmDialog();
    if (pendingForget) drawForgetConfirmDialog();
    if (detailCtrl?.isOpen) drawPendingDetail();
    drawToast();

    if (toastTimer > 0) toastTimer--;
    animFrame = requestAnimationFrame(renderFrame);
}

async function loadShopGold() {
    const charId = getPlayerCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/get-ability/${charId}`);
        const data = await res.json();
        if (data.success && data.ability) {
            shopGold = data.ability.gold ?? 0;
        }
    } catch (e) {
        console.warn('[adventure_shop] load gold failed', e);
    }
}

async function loadLearnCatalog() {
    learnCatalog = [];
    const charId = getPlayerCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/shop-skills/${charId}?shop=adventure`);
        const data = await res.json();
        if (data.success) {
            shopGold = data.gold ?? shopGold;
            learnCatalog = data.catalog || [];
        }
    } catch (e) {
        console.warn('[adventure_shop] load learn skills failed', e);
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
            forgetCatalog = (data.skills || []).map(s => ({
                skillKey: s.skillKey,
                name: s.name,
                category: s.category,
                baseMp: s.meta?.baseMp ?? s.baseMp ?? 0,
                level: s.level,
            }));
        }
    } catch (e) {
        console.warn('[adventure_shop] load forget skills failed', e);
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

async function loadShopData() {
    await loadShopGold();
}

async function executeLearnSkill(index) {
    const entry = learnCatalog[index];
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
            body: JSON.stringify({ charId, skillKey: entry.skillKey, shopType: 'adventure' }),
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
        await loadLearnCatalog();
        await refreshPlayerSkills();
    } catch (e) {
        playDeclineSound();
        showToast('❌ 連線失敗');
    }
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
        createSparks(W / 2, H * 0.45);
        showToast(`✅ 已忘記 ${data.name}`);
        await loadForgetCatalog();
        await refreshPlayerSkills();
    } catch (e) {
        playDeclineSound();
        showToast('❌ 連線失敗');
    }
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

function hitTestSkill(px, py) {
    const { listY, listH } = skillListMetrics();
    if (py < listY || py > listY + listH) return -1;
    const catalog = getActiveCatalog();
    for (let i = 0; i < catalog.length; i++) {
        const row = skillRowRect(i);
        if (inRect(px, py, row)) return i;
    }
    return -1;
}

function updateHover(px, py) {
    hoverIndex = -1;
    hoverSkillIndex = -1;
    hoverBtn = null;

    if (detailCtrl?.isOpen) {
        const hoverRef = { current: hoverBtn };
        if (detailCtrl.updateHover(px, py, hoverRef)) {
            hoverBtn = hoverRef.current;
            return;
        }
    }

    if (pendingLearn) {
        const btns = getConfirmDialogButtons();
        if (inRect(px, py, btns.confirm)) hoverBtn = 'lconfirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'lcancel';
        return;
    }

    if (pendingForget) {
        const btns = getConfirmDialogButtons();
        if (inRect(px, py, btns.confirm)) hoverBtn = 'fconfirm';
        else if (inRect(px, py, btns.cancel)) hoverBtn = 'fcancel';
        return;
    }

    if (currentView !== VIEW.MAIN && inRect(px, py, BACK_BTN)) {
        const commissionZoom = (currentView === VIEW.COMMISSION_BOARD || currentView === VIEW.COMMISSION_MANAGE)
            && commissionMod().isPlayerCommissionZoomOpen();
        if (!(currentView === VIEW.QUEST && questMod().isAdventureQuestRegisterPending()) && !commissionZoom) {
            hoverBtn = 'back';
            return;
        }
    }

    if (currentView === VIEW.QUEST) {
        questMod().updateAdventureQuestHover(px, py, shopBridge, W, H);
        return;
    }

    if (currentView === VIEW.MYSTERY) {
        mysteryMod().updateMysteryHover(px, py);
        return;
    }

    if (currentView === VIEW.COMMISSION_BOARD || currentView === VIEW.COMMISSION_MANAGE) {
        commissionMod().updatePlayerCommissionHover(px, py, shopBridge, W, H);
        return;
    }

    if (currentView === VIEW.MAIN) {
        hoverIndex = hitTestMain(px, py);
    } else if (currentView === VIEW.LEARN || currentView === VIEW.FORGET) {
        hoverSkillIndex = hitTestSkill(px, py);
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
    if (opt.action === 'quest') {
        questMod().tryOpenAdventureQuest(shopBridge).then((ok) => {
            if (ok) {
                currentView = VIEW.QUEST;
                hoverIndex = -1;
                pendingLearn = null;
                pendingForget = null;
                closeShopDetail();
                if (isAdventureQuestTutorial()) {
                    const pending = questMod().isAdventureQuestRegisterPending?.();
                    window.TutorialSystem.onEvent('quest_menu_opened', {
                        alreadyAdventurer: !pending,
                    });
                }
            }
        });
    } else if (opt.action === 'commissionBoard') {
        commissionMod().tryOpenCommissionBoard(shopBridge).then((ok) => {
            if (ok) {
                currentView = VIEW.COMMISSION_BOARD;
                hoverIndex = -1;
                pendingLearn = null;
                pendingForget = null;
                closeShopDetail();
                loadShopGold();
            }
        });
    } else if (opt.action === 'commissionManage') {
        commissionMod().tryOpenCommissionManage(shopBridge).then((ok) => {
            if (ok) {
                currentView = VIEW.COMMISSION_MANAGE;
                hoverIndex = -1;
                pendingLearn = null;
                pendingForget = null;
                closeShopDetail();
                loadShopGold();
            }
        });
    } else if (opt.action === 'learn') {
        currentView = VIEW.LEARN;
        hoverIndex = -1;
        skillScrollOffset = 0;
        pendingLearn = null;
        pendingForget = null;
        closeShopDetail();
        loadShopGold();
        loadLearnCatalog();
    } else if (opt.action === 'forget') {
        currentView = VIEW.FORGET;
        hoverIndex = -1;
        skillScrollOffset = 0;
        pendingLearn = null;
        pendingForget = null;
        closeShopDetail();
        loadForgetCatalog();
    } else if (opt.action === 'mystery') {
        currentView = VIEW.MYSTERY;
        hoverIndex = -1;
        pendingLearn = null;
        pendingForget = null;
        closeShopDetail();
    }
}

function openLearnConfirm(index) {
    const entry = learnCatalog[index];
    if (!entry || entry.learned) return;
    pendingForget = null;
    pendingLearn = { catalogIndex: index, step: 1 };
}

function openForgetConfirm(index) {
    const entry = forgetCatalog[index];
    if (!entry?.skillKey) return;
    pendingLearn = null;
    pendingForget = { skillKey: entry.skillKey, step: 1 };
}

function canSkillScroll() {
    return (currentView === VIEW.LEARN || currentView === VIEW.FORGET)
        && !pendingLearn && !pendingForget && !detailCtrl?.isOpen;
}

function canQuestScroll() {
    return currentView === VIEW.QUEST && questMod().isAdventureQuestBlockingScroll();
}

function canCommissionScroll() {
    return currentView === VIEW.COMMISSION_BOARD && !commissionMod().isPlayerCommissionZoomOpen();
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
    updateHover(px, py);
}

function onPointerDown(clientX, clientY) {
    if (!visible) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const { px, py } = canvasPoint(clientX, clientY);

    if (isAdventureQuestTutorial()) {
        const phase = adventureQuestTutorialPhase();
        if (phase === 'menu') {
            if (currentView !== VIEW.MAIN) return;
            const idx = hitTestMain(px, py);
            if (idx === 0) handleMainClick(0);
            return;
        }
        if (phase === 'register' && currentView === VIEW.QUEST) {
            if (questMod().handleAdventureQuestPointerDown(px, py, shopBridge, W, H)) return;
            return;
        }
        return;
    }

    if (detailCtrl?.isOpen) {
        if (detailCtrl.handleClick(px, py)) return;
    }

    if (pendingLearn) {
        const btns = getConfirmDialogButtons();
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
        if (!inRect(px, py, CONFIRM_DIALOG)) {
            pendingLearn = null;
        }
        return;
    }

    if (pendingForget) {
        const btns = getConfirmDialogButtons();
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
        if (!inRect(px, py, CONFIRM_DIALOG)) {
            pendingForget = null;
        }
        return;
    }

    if (currentView !== VIEW.MAIN && inRect(px, py, BACK_BTN)) {
        if (currentView === VIEW.QUEST && questMod().isAdventureQuestZoomOpen()) {
            questMod().closeAdventureQuestZoom();
            hoverBtn = null;
            return;
        }
        if (currentView === VIEW.QUEST) {
            questMod().closeAdventureQuestZoom();
            currentView = VIEW.MAIN;
            pendingLearn = null;
            pendingForget = null;
            closeShopDetail();
            hoverBtn = null;
            return;
        }
        if ((currentView === VIEW.COMMISSION_BOARD || currentView === VIEW.COMMISSION_MANAGE)
            && commissionMod().isPlayerCommissionZoomOpen()) {
            commissionMod().closePlayerCommissionZoom();
            hoverBtn = null;
            return;
        }
        if (currentView === VIEW.COMMISSION_BOARD || currentView === VIEW.COMMISSION_MANAGE) {
            commissionMod().resetPlayerCommissionState();
            currentView = VIEW.MAIN;
            pendingLearn = null;
            pendingForget = null;
            closeShopDetail();
            hoverBtn = null;
            return;
        }
        if (currentView === VIEW.MYSTERY) {
            currentView = VIEW.MAIN;
            pendingLearn = null;
            pendingForget = null;
            closeShopDetail();
            hoverBtn = null;
            return;
        }
        if (questMod().isAdventureQuestRegisterPending()) {
            questMod().resetAdventureQuestState();
        }
        currentView = VIEW.MAIN;
        pendingLearn = null;
        pendingForget = null;
        closeShopDetail();
        hoverBtn = null;
        return;
    }

    if (currentView === VIEW.QUEST) {
        if (questMod().handleAdventureQuestPointerDown(px, py, shopBridge, W, H)) return;
        return;
    }

    if (currentView === VIEW.COMMISSION_BOARD || currentView === VIEW.COMMISSION_MANAGE) {
        if (commissionMod().handlePlayerCommissionPointerDown(px, py, shopBridge, W, H)) return;
        return;
    }

    if (currentView === VIEW.MYSTERY) {
        const action = mysteryMod().handleMysteryClick(px, py);
        if (action === 'back') {
            currentView = VIEW.MAIN;
            hoverIndex = -1;
        } else if (action === 'exchange') {
            mysteryMod().doMysteryExchange().then((data) => {
                if (data.ok) {
                    showToast('✅ 已獲得「神秘的女巫任務通行証」');
                } else {
                    showToast('❌ ' + (data.error || '兌換失敗'));
                }
            }).catch(() => {
                showToast('❌ 網絡錯誤');
            });
        }
        return;
    }

    if (currentView === VIEW.MAIN) {
        const idx = hitTestMain(px, py);
        if (idx >= 0) handleMainClick(idx);
        return;
    }

    if (currentView === VIEW.LEARN || currentView === VIEW.FORGET) {
        const idx = hitTestSkill(px, py);
        if (idx >= 0) openSkillDetail(idx);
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
    if (canvas) canvas.style.display = 'none';
    if (animFrame) {
        cancelAnimationFrame(animFrame);
        animFrame = null;
    }
    currentView = VIEW.MAIN;
    hoverIndex = -1;
    pendingLearn = null;
    pendingForget = null;
    closeShopDetail();
    questMod().resetAdventureQuestState();
    try { commissionMod().resetPlayerCommissionState(); } catch (_) {}
    skillScrollOffset = 0;
    particles = [];
}

export function initAdventureShop() {
    canvas = document.getElementById('adventureShopCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    detailCtrl = makeDetailCtrl();
    bgImage = new Image();
    bgImage.src = 'shop/adventure_shop.webp';
    bgImage.onload = () => { bgLoaded = true; };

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
        if (canSkillScroll()) {
            skillTouchScroll = { active: true, pointerId: e.pointerId, startY: e.clientY, startOffset: skillScrollOffset, moved: false, consumeTap: false };
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (canQuestScroll()) {
            const { py } = canvasPoint(e.clientX, e.clientY);
            questMod().adventureQuestPointerDownScroll(e.clientX, py, W);
            questTouchPointerId = e.pointerId;
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (canCommissionScroll()) {
            const { px, py } = canvasPoint(e.clientX, e.clientY);
            if (commissionMod().playerCommissionPointerDownScroll(px, py, W)) {
                commissionTouchPointerId = e.pointerId;
                onPointerMove(e.clientX, e.clientY);
                return;
            }
        }
        if (currentView === VIEW.QUEST && questMod().isAdventureQuestZoomOpen()) {
            onPointerMove(e.clientX, e.clientY);
            questZoomTapPending = { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY };
            return;
        }
        onPointerMove(e.clientX, e.clientY);
        onPointerDown(e.clientX, e.clientY);
        if ((viewBeforeDown === VIEW.MAIN && (currentView === VIEW.LEARN || currentView === VIEW.FORGET)) ||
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
        if (questMod().isAdventureQuestTouchScrollActive() && e.pointerId === questTouchPointerId) {
            const { py } = canvasPoint(e.clientX, e.clientY);
            questMod().adventureQuestPointerMoveScroll(e.clientX, py, W);
            onPointerMove(e.clientX, e.clientY);
            return;
        }
        if (commissionTouchPointerId != null && e.pointerId === commissionTouchPointerId) {
            const { px } = canvasPoint(e.clientX, e.clientY);
            commissionMod().playerCommissionPointerMoveScroll(px, W);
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
        if (questZoomTapPending && e.pointerId === questZoomTapPending.pointerId) {
            const pending = questZoomTapPending;
            questZoomTapPending = null;
            onPointerMove(pending.clientX, pending.clientY);
            onPointerDown(pending.clientX, pending.clientY);
            try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
            return;
        }
        if (questMod().isAdventureQuestTouchScrollActive() && e.pointerId === questTouchPointerId) {
            const moved = questMod().adventureQuestPointerUpScroll();
            questTouchPointerId = null;
            if (!moved && currentView === VIEW.QUEST) {
                onPointerMove(e.clientX, e.clientY);
                onPointerDown(e.clientX, e.clientY);
            }
            try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
            return;
        }
        if (commissionTouchPointerId != null && e.pointerId === commissionTouchPointerId) {
            const moved = commissionMod().playerCommissionPointerUpScroll();
            commissionTouchPointerId = null;
            if (!moved && currentView === VIEW.COMMISSION_BOARD) {
                onPointerMove(e.clientX, e.clientY);
                onPointerDown(e.clientX, e.clientY);
            }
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
    });
    canvas.addEventListener('pointercancel', () => {
        skillTouchScroll.active = false;
        questZoomTapPending = null;
        questMod().adventureQuestPointerUpScroll();
        questTouchPointerId = null;
        commissionMod().playerCommissionPointerUpScroll();
        commissionTouchPointerId = null;
    });
    canvas.style.touchAction = 'none';
    canvas.addEventListener('wheel', (e) => {
        if (!visible) return;
        if (detailCtrl?.isOpen) {
            detailCtrl.handleWheel(e.deltaY);
            e.preventDefault();
            return;
        }
        if (currentView === VIEW.QUEST) {
            const { py } = canvasPoint(e.clientX, e.clientY);
            questMod().adventureQuestWheel(e.deltaY, W, py);
            e.preventDefault();
            return;
        }
        if (currentView === VIEW.COMMISSION_BOARD) {
            const { py } = canvasPoint(e.clientX, e.clientY);
            commissionMod().playerCommissionWheel(e.deltaY, W, py);
            e.preventDefault();
            return;
        }
        if (currentView !== VIEW.LEARN && currentView !== VIEW.FORGET) return;
        if (pendingLearn || pendingForget || detailCtrl?.isOpen) return;
        const { maxScroll } = skillListMetrics();
        if (maxScroll <= 0) return;
        skillScrollOffset = Math.max(0, Math.min(maxScroll, skillScrollOffset + e.deltaY * 0.6));
        e.preventDefault();
    }, { passive: false });

    window.isInAdventureShop = false;
    window.adventureShopEntryLock = false;

    window.__adventureShopTutorialQuestMenuRect = () => {
        const p = MAIN_PANEL;
        const startY = p.y + MAIN_OPTS_START;
        const rowY = startY;
        return { x: p.x + 10, y: rowY - 4, w: p.w - 20, h: MAIN_ROW_H - 4 };
    };
}

export function startAdventureShopEntry(gridX, gridY) {
    if (window.isInAdventureShop || window.adventureShopEntryLock) return;
    if (isAnyShopBlocking(['isInAdventureShop'])) return;
    if (window.currentMapConfig?.mapId !== 'map003') return;

    window.adventureShopEntryLock = true;
    entryGridX = gridX;
    savedZoom = getMode7ZoomFactor();
    currentView = VIEW.MAIN;
    pendingLearn = null;
    pendingForget = null;
    closeShopDetail();

    animateMode7Zoom(savedZoom, ENTRY_ZOOM, 2000, async () => {
        await loadShopData();
        showOverlay();
        window.isInAdventureShop = true;
        window.adventureShopEntryLock = false;
        window.TutorialSystem?.refreshAdventureShopSpotlight?.();
    });
}

export function exitAdventureShop() {
    if (!window.isInAdventureShop || window.adventureShopEntryLock) return;

    hideOverlay();
    window.isInAdventureShop = false;
    window.adventureShopEntryLock = true;

    animateMode7Zoom(getMode7ZoomFactor(), savedZoom, 800, () => {
        snapPlayerToGrid(entryGridX, 23);
        sendPlayerState(player);
        window.adventureShopEntryLock = false;
    });
}
