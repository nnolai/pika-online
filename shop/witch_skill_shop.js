// shop/witch_skill_shop.js — 神秘的女巫技能面板（魔術店副技能 + 精修）

import { drawShopScene, fillShopFallback } from './shop_bg.js';
import {
    drawShopMainMenuRow,
    getShopFooterHint,
} from './shop_ui_shared.js';

export const WITCH_SKILL_REVISION = 1;

const API_BASE = 'https://molai.mycloudnas.com:3001';
const W = 320;
const H = 320;

const VIEW = { MAIN: 'main', SKILL: 'skill', FORGET: 'forget' };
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
    body: '12px "Microsoft JhengHei"',
    btn: 'bold 12px "Microsoft JhengHei"',
    hint: '11px "Microsoft JhengHei"',
    skillTitle: 'bold 15px "Microsoft JhengHei"',
    skillRow: 'bold 13px "Microsoft JhengHei"',
    skillMeta: '11px "Microsoft JhengHei"',
};
const SKILL_ROW_H = 36;
const SKILL_PANEL = { x: 12, y: 8, w: 296, h: 280, r: 8 };
const SKILL_LIST_TOP = 34;
const SKILL_LIST_PAD = 8;
const CONFIRM_DIALOG = { x: 36, y: 58, w: 248, h: 152, r: 10 };
const BACK_BTN = { x: 16, y: 274, w: 88, h: 28 };

// 女巫專屬魔法技能
const WITCH_MAGIC_SKILLS = [
    { skillKey: 'ml_v2_magic_earth', icon: '🪨', label: '落石魔法', element: '地' },
    { skillKey: 'ml_v2_magic_water', icon: '🌊', label: '水螺旋魔法', element: '水' },
    { skillKey: 'ml_v2_magic_fire', icon: '🔥', label: '火焰魔法', element: '火' },
    { skillKey: 'ml_v2_magic_wind', icon: '⚡', label: '閃電魔法', element: '風' },
];

let canvas = null;
let ctx = null;
let bgImage = null;
let bgLoaded = false;
let animFrame = null;
let visible = false;
let currentView = VIEW.MAIN;

let shopGold = 0;
let skillCatalog = [];
let forgetCatalog = [];
let pendingLearn = null;
let pendingForget = null;
let hoverIndex = -1;
let hoverBtn = null;
let hoverSkillIndex = -1;
let skillScrollOffset = 0;
let toastMsg = '';
let toastTimer = 0;

function playCoinSound() { try { window.playSfx?.('coin'); } catch (_) {} }
function playDeclineSound() { try { window.playSfx?.('decline'); } catch (_) {} }

function getPlayerCharId() {
    if (window.player?.char_id) return window.player.char_id;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').char_id || null;
    } catch { return null; }
}

function showToast(msg) {
    toastMsg = msg;
    toastTimer = 120;
}

function drawToast() {
    if (!toastMsg || toastTimer <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, toastTimer / 30);
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(W / 2 - 100, H / 2 - 20, 200, 40);
    ctx.fillStyle = '#fff';
    ctx.font = '12px "Microsoft JhengHei"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(toastMsg, W / 2, H / 2);
    ctx.globalAlpha = 1;
    ctx.restore();
}

function drawParchmentRect(x, y, w, h, r) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#f0dbb5');
    g.addColorStop(1, '#e8c888');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(92,58,33,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
}

function renderFrame() {
    if (!visible) return;
    if (!canvas) return;
    ctx.clearRect(0, 0, W, H);
    drawShopScene(ctx, bgImage, W, H);

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, 0, W, H);

    drawHeader();
    if (currentView === VIEW.MAIN) drawMainView();
    else if (currentView === VIEW.SKILL || currentView === VIEW.FORGET) drawSkillView();
    drawBackButton();
    if (pendingLearn) drawLearnConfirmDialog();
    if (pendingForget) drawForgetConfirmDialog();
    drawToast();

    if (toastTimer > 0) toastTimer--;
    animFrame = requestAnimationFrame(renderFrame);
}

function drawHeader() {
    const title = currentView === VIEW.SKILL ? '📖 學習魔法（100G/項）'
        : currentView === VIEW.FORGET ? '🗑️ 忘記魔法'
        : '🔮 神秘的女巫';
    drawParchmentRect(12, 8, 296, 40, 6);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.title;
    ctx.fillText(title, 20, 28);
}

function drawMainView() {
    const p = { x: 12, y: 8, w: 296, h: 284, r: 8 };
    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);

    const options = [
        { icon: '📖', label: '學習魔法', action: 'skill' },
        { icon: '🗑️', label: '忘記魔法', action: 'forget' },
    ];
    const startY = p.y + 50;
    options.forEach((opt, i) => {
        const rowY = startY + i * 36;
        ctx.fillStyle = hoverIndex === i ? PARCH.hover : 'transparent';
        ctx.fillRect(p.x + 10, rowY, p.w - 20, 30);
        ctx.font = FONT.body;
        ctx.fillStyle = PARCH.ink;
        ctx.fillText(opt.icon + ' ' + opt.label, p.x + 18, rowY + 20);
    });

    ctx.font = FONT.hint;
    ctx.fillStyle = PARCH.inkMuted;
    ctx.fillText('💡 擊敗女巫 Boss 後可學習專屬魔法', p.x + 14, p.y + p.h - 16);
}

function drawSkillView() {
    const p = SKILL_PANEL;
    const isForget = currentView === VIEW.FORGET;
    const catalog = isForget ? forgetCatalog : skillCatalog;
    drawParchmentRect(p.x, p.y, p.w, p.h, p.r);

    ctx.strokeStyle = 'rgba(92, 58, 33, 0.5)';
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y + 30);
    ctx.lineTo(p.x + p.w - 12, p.y + 30);
    ctx.stroke();

    const { listY, listH, contentH, maxScroll } = skillListMetrics();

    if (!catalog.length) {
        ctx.fillStyle = PARCH.inkMuted;
        ctx.font = FONT.body;
        ctx.fillText(isForget ? '沒有可忘記的魔法' : '沒有可學習的魔法', p.x + 14, listY + 20);
    }

    catalog.forEach((entry, i) => {
        const row = skillRowRect(i);
        if (row.y + row.h < listY || row.y > listY + listH) return;
        const isHover = hoverSkillIndex === i;
        ctx.fillStyle = isHover ? PARCH.hover : 'transparent';
        ctx.fillRect(row.x, row.y, row.w, row.h);
        ctx.font = FONT.skillRow;
        ctx.fillStyle = entry.learned ? PARCH.disabled : PARCH.ink;
        ctx.fillText(entry.icon + ' ' + entry.label, row.x + 8, row.y + row.h / 2 + 4);
        if (!entry.learned) {
            ctx.font = FONT.skillMeta;
            ctx.fillStyle = PARCH.gold;
            ctx.fillText(entry.price + 'G', row.x + row.w - 40, row.y + row.h / 2 + 4);
        }
    });

    drawSkillScrollbar(listY, listH, contentH, maxScroll);
}

function drawSkillScrollbar(listY, listH, contentH, maxScroll) {
    if (maxScroll <= 0) return;
    const trackX = SKILL_PANEL.x + SKILL_PANEL.w - 10;
    const trackH = listH - 8;
    const thumbH = Math.max(24, trackH * (listH / contentH));
    const thumbY = listY + 4 + (skillScrollOffset / maxScroll) * (trackH - thumbH);
    ctx.fillStyle = 'rgba(92,58,33,0.15)';
    ctx.fillRect(trackX, listY + 4, 6, trackH);
    ctx.fillStyle = 'rgba(92,58,33,0.55)';
    ctx.fillRect(trackX, thumbY, 6, thumbH);
}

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
    const { listY } = skillListMetrics();
    return {
        x: SKILL_PANEL.x + SKILL_LIST_PAD,
        y: listY + index * SKILL_ROW_H - skillScrollOffset,
        w: SKILL_PANEL.w - SKILL_LIST_PAD * 2 - 12,
        h: SKILL_ROW_H - 4,
    };
}

function drawBackButton() {
    if (currentView === VIEW.MAIN) return;
    const b = BACK_BTN;
    ctx.fillStyle = hoverBtn === 'back' ? '#5c3a21' : '#7a5230';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 6);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.font = FONT.btn;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('返回', b.x + b.w / 2, b.y + b.h / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
}

function drawLearnConfirmDialog() {
    const d = CONFIRM_DIALOG;
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.title;
    ctx.textAlign = 'center';
    ctx.fillText('確認學習', d.x + d.w / 2, d.y + 28);
    ctx.font = FONT.body;
    const entry = pendingLearn;
    if (entry) {
        ctx.fillText(`${entry.icon} ${entry.label}`, d.x + d.w / 2, d.y + 60);
        ctx.fillStyle = PARCH.gold;
        ctx.fillText(`代價 ${entry.price}G`, d.x + d.w / 2, d.y + 84);
    }
    const yes = { x: d.x + 14, y: d.y + 104, w: 100, h: 28 };
    const no = { x: d.x + 134, y: d.y + 104, w: 100, h: 28 };
    ctx.fillStyle = hoverBtn === 'confirm' ? '#6d4c2a' : '#8b5e3c';
    ctx.beginPath();
    ctx.roundRect(yes.x, yes.y, yes.w, yes.h, 6);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.fillText('確定', yes.x + yes.w / 2, yes.y + yes.h / 2);
    ctx.fillStyle = hoverBtn === 'cancel' ? '#5c3a21' : '#7a5230';
    ctx.beginPath();
    ctx.roundRect(no.x, no.y, no.w, no.h, 6);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.fillText('取消', no.x + no.w / 2, no.y + no.h / 2);
    ctx.textAlign = 'left';
}

function drawForgetConfirmDialog() {
    const d = CONFIRM_DIALOG;
    drawParchmentRect(d.x, d.y, d.w, d.h, d.r);
    ctx.fillStyle = PARCH.ink;
    ctx.font = FONT.title;
    ctx.textAlign = 'center';
    ctx.fillText('確認忘記？', d.x + d.w / 2, d.y + 28);
    ctx.font = FONT.body;
    const entry = pendingForget;
    if (entry) {
        ctx.fillText(`${entry.icon} ${entry.label}`, d.x + d.w / 2, d.y + 60);
        ctx.fillStyle = PARCH.inkMuted;
        ctx.fillText('費用不退', d.x + d.w / 2, d.y + 84);
    }
    const yes = { x: d.x + 14, y: d.y + 104, w: 100, h: 28 };
    const no = { x: d.x + 134, y: d.y + 104, w: 100, h: 28 };
    ctx.fillStyle = hoverBtn === 'confirm' ? '#6d4c2a' : '#8b5e3c';
    ctx.beginPath();
    ctx.roundRect(yes.x, yes.y, yes.w, yes.h, 6);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.fillText('確定', yes.x + yes.w / 2, yes.y + yes.h / 2);
    ctx.fillStyle = hoverBtn === 'cancel' ? '#5c3a21' : '#7a5230';
    ctx.beginPath();
    ctx.roundRect(no.x, no.y, no.w, no.h, 6);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.fillText('取消', no.x + no.w / 2, no.y + no.h / 2);
    ctx.textAlign = 'left';
}

async function loadShopGold() {
    const charId = getPlayerCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/get-ability/${charId}`);
        const data = await res.json();
        if (data.success && data.ability) shopGold = data.ability.gold ?? 0;
    } catch (_) {}
}

async function loadSkillCatalog() {
    skillCatalog = [];
    const charId = getPlayerCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/shop-skills/${charId}?shop=witch`);
        const data = await res.json();
        if (data.success) {
            shopGold = data.gold ?? shopGold;
            skillCatalog = (data.catalog || []).filter(e =>
                WITCH_MAGIC_SKILLS.some(w => w.skillKey === e.skillKey)
            );
        }
    } catch (_) {}
}

async function loadForgetCatalog() {
    forgetCatalog = [];
    const charId = getPlayerCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/shop-skills/${charId}?shop=witch&forget=1`);
        const data = await res.json();
        if (data.success) {
            forgetCatalog = (data.catalog || []).filter(e =>
                WITCH_MAGIC_SKILLS.some(w => w.skillKey === e.skillKey)
            );
        }
    } catch (_) {}
}

async function doLearnSkill(entry) {
    const charId = getPlayerCharId();
    if (!charId) return;
    playCoinSound();
    try {
        const res = await fetch(`${API_BASE}/learn-skill`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, skillKey: entry.skillKey, shopType: 'witch' }),
        });
        const data = await res.json();
        if (data.success) {
            showToast(`✅ 已學習 ${entry.label}`);
            await loadSkillCatalog();
            await loadForgetCatalog();
        } else {
            playDeclineSound();
            showToast('❌ ' + (data.message || '學習失敗'));
        }
    } catch (_) {
        playDeclineSound();
        showToast('❌ 網絡錯誤');
    }
}

async function doForgetSkill(entry) {
    const charId = getPlayerCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/forget-skill`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, skillKey: entry.skillKey }),
        });
        const data = await res.json();
        if (data.success) {
            playCoinSound();
            showToast(`✅ 已忘記 ${entry.label}`);
            await loadSkillCatalog();
            await loadForgetCatalog();
        } else {
            playDeclineSound();
            showToast('❌ ' + (data.message || '忘記失敗'));
        }
    } catch (_) {
        playDeclineSound();
        showToast('❌ 網絡錯誤');
    }
}

function updateHover(px, py) {
    hoverIndex = -1;
    hoverSkillIndex = -1;
    hoverBtn = null;
    if (pendingLearn || pendingForget) {
        const d = CONFIRM_DIALOG;
        const yes = { x: d.x + 14, y: d.y + 104, w: 100, h: 28 };
        const no = { x: d.x + 134, y: d.y + 104, w: 100, h: 28 };
        if (inRect(px, py, yes)) hoverBtn = 'confirm';
        else if (inRect(px, py, no)) hoverBtn = 'cancel';
        return;
    }
    if (currentView !== VIEW.MAIN && inRect(px, py, BACK_BTN)) {
        hoverBtn = 'back';
        return;
    }
    if (currentView === VIEW.MAIN) {
        const options = [
            { icon: '📖', label: '學習魔法', action: 'skill' },
            { icon: '🗑️', label: '忘記魔法', action: 'forget' },
        ];
        const startY = 58;
        options.forEach((_, i) => {
            if (py >= startY + i * 36 && py < startY + i * 36 + 30) hoverIndex = i;
        });
    } else if (currentView === VIEW.SKILL || currentView === VIEW.FORGET) {
        const catalog = currentView === VIEW.FORGET ? forgetCatalog : skillCatalog;
        for (let i = 0; i < catalog.length; i++) {
            const row = skillRowRect(i);
            if (inRect(px, py, row)) { hoverSkillIndex = i; break; }
        }
    }
}

function handlePointerDown(px, py) {
    if (pendingLearn) {
        const yes = { x: CONFIRM_DIALOG.x + 14, y: CONFIRM_DIALOG.y + 104, w: 100, h: 28 };
        const no = { x: CONFIRM_DIALOG.x + 134, y: CONFIRM_DIALOG.y + 104, w: 100, h: 28 };
        if (inRect(px, py, yes)) { doLearnSkill(pendingLearn); pendingLearn = null; }
        else if (inRect(px, py, no)) pendingLearn = null;
        return;
    }
    if (pendingForget) {
        const yes = { x: CONFIRM_DIALOG.x + 14, y: CONFIRM_DIALOG.y + 104, w: 100, h: 28 };
        const no = { x: CONFIRM_DIALOG.x + 134, y: CONFIRM_DIALOG.y + 104, w: 100, h: 28 };
        if (inRect(px, py, yes)) { doForgetSkill(pendingForget); pendingForget = null; }
        else if (inRect(px, py, no)) pendingForget = null;
        return;
    }
    if (currentView !== VIEW.MAIN && inRect(px, py, BACK_BTN)) {
        currentView = VIEW.MAIN;
        hoverBtn = null;
        return;
    }
    if (currentView === VIEW.MAIN) {
        const options = [
            { icon: '📖', label: '學習魔法', action: 'skill' },
            { icon: '🗑️', label: '忘記魔法', action: 'forget' },
        ];
        const startY = 58;
        for (let i = 0; i < options.length; i++) {
            if (py >= startY + i * 36 && py < startY + i * 36 + 30) {
                if (options[i].action === 'skill') {
                    currentView = VIEW.SKILL;
                    skillScrollOffset = 0;
                    loadSkillCatalog();
                    loadShopGold();
                } else if (options[i].action === 'forget') {
                    currentView = VIEW.FORGET;
                    skillScrollOffset = 0;
                    loadForgetCatalog();
                }
            }
        }
    } else if (currentView === VIEW.SKILL) {
        if (hoverSkillIndex >= 0) {
            const entry = skillCatalog[hoverSkillIndex];
            if (entry && !entry.learned) {
                pendingLearn = entry;
            }
        }
    } else if (currentView === VIEW.FORGET) {
        if (hoverSkillIndex >= 0) {
            const entry = forgetCatalog[hoverSkillIndex];
            if (entry) {
                pendingForget = entry;
            }
        }
    }
}

function inRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function handleWheel(deltaY) {
    if (currentView !== VIEW.SKILL && currentView !== VIEW.FORGET) return;
    const { maxScroll } = skillListMetrics();
    if (maxScroll <= 0) return;
    skillScrollOffset = Math.max(0, Math.min(maxScroll, skillScrollOffset + deltaY * 0.5));
}

function openWitchShop(c) {
    canvas = c;
    ctx = c.getContext('2d');
    visible = true;
    currentView = VIEW.MAIN;
    pendingLearn = null;
    pendingForget = null;
    skillScrollOffset = 0;
    hoverIndex = -1;
    hoverSkillIndex = -1;
    renderFrame();
}

function closeWitchShop() {
    visible = false;
    if (animFrame) { cancelAnimationFrame(animFrame); animFrame = null; }
}

export function initWitchShop(canvasEl) {
    openWitchShop(canvasEl);
}

export function handleWitchShopPointerMove(px, py) {
    updateHover(px, py);
}

export function handleWitchShopPointerDown(px, py) {
    handlePointerDown(px, py);
}

export function handleWitchShopWheel(deltaY) {
    handleWheel(deltaY);
}

export function closeWitchShopExport() {
    closeWitchShop();
}
