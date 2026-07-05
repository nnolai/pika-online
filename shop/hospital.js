// shop/hospital.js — 摩拉村醫院（320×320 遊戲內 overlay）

import { animateMode7Zoom, getMode7ZoomFactor } from '../modules/rendering.js';
import { player, snapPlayerToGrid } from '../modules/player.js';
import { sendPlayerState } from '../modules/network.js';
import { drawShopScene, fillShopFallback } from './shop_bg.js';
import { isAnyShopBlocking } from './trade_shop_mutex.js';
import { sumHpMasteryFromSkills, sumMpMasteryFromSkills } from '../battle/BattleEngine.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const W = 320;
const H = 320;
const ENTRY_ZOOM = 0.32;

const healOptions = [
    { icon: '💚', label: '回復 MP+HP' },
    { icon: '❤️', label: '回復 HP' },
    { icon: '🐾', label: '寵物全恢復' }
];

const UI = {
    ink: '#eafff5',
    inkSoft: '#d4f5e8',
    inkMuted: '#b8e8d0',
    gold: '#ffe680',
    accent: '#6ee0a8',
    hover: 'rgba(100, 220, 160, 0.22)',
    disabled: '#8a9a90',
};

const FONT = {
    title: 'bold 14px "Microsoft JhengHei"',
    menu: 'bold 13px "Microsoft JhengHei"',
    body: '12px "Microsoft JhengHei"',
    gold: 'bold 14px Georgia',
    hint: '11px "Microsoft JhengHei"',
    bar: '10px "Microsoft JhengHei"',
};

const GOLD_BADGE = { x: 218, y: 8, w: 94, h: 28, r: 6 };
const TITLE_PANEL = { x: 12, y: 8, w: 196, h: 30, r: 6 };
const STATUS_PANEL = { x: 12, w: 214, r: 8 };
const SERVICE_PANEL = { x: 12, w: 214, r: 8 };
const OPTION_ROW_H = 26;
const OPTION_PAD = 10;

let canvas = null;
let ctx = null;
let bgImage = null;
let bgLoaded = false;
let animFrame = null;
let visible = false;

let entryGridX = 6;
let savedZoom = 1.0;

let hoverIndex = -1;
let selectedIndex = -1;
let particles = [];
let rings = [];
let ambientTimer = 0;
let toastMsg = '';
let toastTimer = 0;
let pendingPartialMp = null;
let hoverDialogBtn = null;

const PARTIAL_MP_DIALOG = { x: 20, y: 88, w: 280, h: 132, r: 8 };

const healPlayer = { level: 1, gold: 0, hp: 100, maxHp: 100, mp: 50, maxMp: 50, name: '勇者' };
let allPetsState = [];
let displayPet = null;

function getStatusPanelH() {
    return displayPet ? 80 : 56;
}

function getStatusPanelY() {
    return TITLE_PANEL.y + TITLE_PANEL.h + 8;
}

function getServicePanelY() {
    return getStatusPanelY() + getStatusPanelH() + 8;
}

function getServicePanelH() {
    return 28 + healOptions.length * OPTION_ROW_H + 12;
}

function getOptionRowRect(index) {
    const p = SERVICE_PANEL;
    const y = getServicePanelY();
    const h = getServicePanelH();
    const rowY = y + 28 + index * OPTION_ROW_H;
    return {
        x: p.x + OPTION_PAD,
        y: rowY,
        w: p.w - OPTION_PAD * 2,
        h: OPTION_ROW_H - 4,
    };
}

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, start, dur, type, gainVal) {
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime + start);
        gain.gain.setValueAtTime(gainVal, audioCtx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + start + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(audioCtx.currentTime + start);
        osc.stop(audioCtx.currentTime + start + dur);
    } catch (e) {}
}

function playHealSound() {
    playTone(523.25, 0, 0.18, 'sine', 0.08);
    playTone(659.25, 0.12, 0.18, 'sine', 0.07);
    playTone(783.99, 0.24, 0.28, 'sine', 0.06);
}

function playCoinPaySound() {
    playTone(987.77, 0, 0.25, 'sine', 0.06);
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

function calcMpHealCost(p) {
    const missingMp = p.maxMp - p.mp;
    const missingHp = p.maxHp - p.hp;
    const bonusHp = missingMp * 4;
    const actualHpGain = Math.min(missingHp, bonusHp);
    return { cost: missingMp, missingMp, missingHp, bonusHp, actualHpGain };
}

function calcHpHealCost(p) {
    const missingHp = p.maxHp - p.hp;
    if (missingHp <= 0) return { cost: 0, missingHp: 0, free: false };
    if (p.level <= 10) return { cost: 0, missingHp, free: true };
    return { cost: Math.ceil(missingHp / 10), missingHp, free: false };
}

function calcAllPetsHealCost(pets) {
    if (!pets.length) return { needsHeal: false, count: 0, needCount: 0 };
    let needCount = 0;
    for (const pt of pets) {
        const missingHp = pt.maxHp - pt.hp;
        const missingMp = pt.maxMp - pt.mp;
        if (missingHp > 0 || missingMp > 0) needCount++;
    }
    return { needsHeal: needCount > 0, count: pets.length, needCount };
}

function calcHeroMaxFromBp(bp, skills = []) {
    const v = bp?.vit || 0, s = bp?.str || 0, t = bp?.tgh || 0, a = bp?.agi || 0, m = bp?.mag || 0;
    const f = Math.floor;
    const baseMaxHp = f(50 + v * 10 + s * 2 + t * 2 + a * 2 + m);
    const baseMaxMp = f(20 + v * 2 + s * 2 + t * 2 + a * 2 + m * 20);
    return {
        maxHp: baseMaxHp + sumHpMasteryFromSkills(skills),
        maxMp: baseMaxMp + sumMpMasteryFromSkills(skills),
    };
}

function samePetId(a, b) {
    if (a == null || b == null) return false;
    return Number(a) === Number(b);
}

function formatBarLabel(kind, hp, maxHp) {
    const h = Number(hp);
    const m = Number(maxHp);
    if (!Number.isFinite(h) || !Number.isFinite(m) || m <= 0) return `${kind} —`;
    return `${kind} ${Math.round(h)}/${Math.round(m)}`;
}

function buildPetDisplayState(pet) {
    const maxStats = calcPetMaxFromData(pet);
    return {
        petId: pet.pet_id,
        name: pet.pet_name || pet.name || '寵物',
        hp: Math.max(0, Number(pet.hp ?? maxStats.maxHp) || 0),
        mp: Math.max(0, Number(pet.mp ?? maxStats.maxMp) || 0),
        maxHp: maxStats.maxHp,
        maxMp: maxStats.maxMp,
    };
}

function applyMpHeal(p) {
    const mpGain = p.maxMp - p.mp;
    p.mp = p.maxMp;
    p.hp = Math.min(p.maxHp, p.hp + mpGain * 4);
    return mpGain;
}

function applyHpHeal(p) { p.hp = p.maxHp; }

function applyPetHeal(pt) {
    pt.hp = pt.maxHp;
    pt.mp = pt.maxMp;
}

function applyAllPetsHeal(pets) {
    pets.forEach(applyPetHeal);
}

function getOptionPreview(index) {
    if (index === 0) {
        const c = calcMpHealCost(healPlayer);
        if (c.missingMp <= 0 && c.missingHp <= 0) return { costLabel: '無', summary: '已滿', cost: 0, canHeal: false };
        if (c.missingMp <= 0) return { costLabel: '無', summary: 'MP已滿', cost: 0, canHeal: false };
        return { costLabel: `${c.cost}G`, summary: `+${c.missingMp}MP`, cost: c.cost, canHeal: true };
    }
    if (index === 1) {
        const c = calcHpHealCost(healPlayer);
        if (c.missingHp <= 0) return { costLabel: '無', summary: 'HP已滿', cost: 0, canHeal: false };
        if (c.free) return { costLabel: '免費', summary: `+${c.missingHp}HP`, cost: 0, canHeal: true };
        return { costLabel: `${c.cost}G`, summary: `+${c.missingHp}HP`, cost: c.cost, canHeal: true };
    }
    const c = calcAllPetsHealCost(allPetsState);
    if (allPetsState.length === 0) return { costLabel: '無', summary: '無寵物', cost: 0, canHeal: false };
    if (!c.needsHeal) return { costLabel: '無', summary: '已滿', cost: 0, canHeal: false };
    return { costLabel: '免費', summary: `全體${c.count}隻`, cost: 0, canHeal: true };
}

function showToast(msg) {
    toastMsg = msg;
    toastTimer = 150;
}

function inRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function getPartialMpDialogButtons() {
    const d = PARTIAL_MP_DIALOG;
    return {
        confirm: { x: d.x + 36, y: d.y + 96, w: 88, h: 26 },
        cancel: { x: d.x + 156, y: d.y + 96, w: 88, h: 26 },
    };
}

function calcPartialMpHealPreview() {
    const c = calcMpHealCost(healPlayer);
    const gold = healPlayer.gold;
    const mpGain = Math.min(c.missingMp, gold);
    const hpGain = Math.min(c.missingHp, mpGain * 4);
    return { ...c, gold, mpGain, hpGain };
}

function openPartialMpConfirm() {
    pendingPartialMp = calcPartialMpHealPreview();
    hoverDialogBtn = null;
}

function closePartialMpConfirm() {
    pendingPartialMp = null;
    hoverDialogBtn = null;
}

function drawPartialMpConfirmDialog() {
    if (!pendingPartialMp) return;
    const p = pendingPartialMp;
    const d = PARTIAL_MP_DIALOG;
    const btns = getPartialMpDialogButtons();

    ctx.fillStyle = 'rgba(0, 30, 20, 0.45)';
    ctx.fillRect(0, 0, W, H);
    drawMedPanel(d.x, d.y, d.w, d.h, d.r, 0.92);

    ctx.fillStyle = UI.ink;
    ctx.font = FONT.menu;
    ctx.textAlign = 'center';
    ctx.fillText('金幣不足回滿 MP', d.x + d.w / 2, d.y + 22);

    ctx.font = FONT.body;
    ctx.fillStyle = UI.inkSoft;
    ctx.fillText(`需要 ${p.cost}G，現有 ${p.gold}G`, d.x + d.w / 2, d.y + 44);
    ctx.fillStyle = UI.accent;
    ctx.fillText(`用哂 ${p.gold}G 可回 +${p.mpGain}MP`, d.x + d.w / 2, d.y + 62);
    if (p.hpGain > 0) {
        ctx.fillStyle = UI.inkMuted;
        ctx.fillText(`附贈 +${p.hpGain}HP`, d.x + d.w / 2, d.y + 78);
    }
    ctx.textAlign = 'left';

    const drawBtn = (r, label, key, filled) => {
        const hov = hoverDialogBtn === key;
        if (filled) {
            ctx.fillStyle = hov ? '#4bc88a' : UI.accent;
            ctx.fillRect(r.x, r.y, r.w, r.h);
            ctx.fillStyle = '#fff';
        } else {
            ctx.fillStyle = hov ? 'rgba(100, 220, 160, 0.25)' : 'rgba(100, 220, 160, 0.12)';
            ctx.fillRect(r.x, r.y, r.w, r.h);
            ctx.strokeStyle = UI.accent;
            ctx.strokeRect(r.x, r.y, r.w, r.h);
            ctx.fillStyle = UI.ink;
        }
        ctx.font = FONT.menu;
        ctx.textAlign = 'center';
        ctx.fillText(label, r.x + r.w / 2, r.y + 17);
        ctx.textAlign = 'left';
    };

    drawBtn(btns.confirm, '確認', 'mpconfirm', true);
    drawBtn(btns.cancel, '取消', 'mpcancel', false);
}

function createAmbientCross(x, y) {
    for (let i = 0; i < 3; i++) {
        particles.push({
            x: x + (Math.random() - 0.5) * 20,
            y: y + (Math.random() - 0.5) * 12,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -0.5 - Math.random() * 0.6,
            alpha: 0.8,
            size: 2 + Math.random() * 2,
            color: `hsl(${145 + Math.random() * 25}, 70%, 65%)`,
            shape: 'cross'
        });
    }
}

function createHealBurst(x, y, isFree) {
    const baseHue = isFree ? 45 : 155;
    for (let i = 0; i < 14; i++) {
        const angle = (Math.PI * 2 * i) / 14;
        particles.push({
            x, y,
            vx: Math.cos(angle) * (1 + Math.random() * 1.5),
            vy: -1.2 - Math.random() * 2,
            alpha: 1,
            size: 1.5 + Math.random() * 2.5,
            color: isFree
                ? `hsl(${baseHue + Math.random() * 15}, 90%, 75%)`
                : `hsl(${baseHue + Math.random() * 20}, 75%, 60%)`,
            shape: 'orb'
        });
    }
    rings.push({ x, y, radius: 6, maxRadius: 40, alpha: 0.65, color: isFree ? '#ffe680' : '#88ffbb' });
}

function calcPetMaxFromData(ap) {
    const level = ap.level || 1;
    const totalBP = 40 + (level - 1) * 5;
    const growth = ap.bp || { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 };
    const sum = Object.values(growth).reduce((a, b) => a + b, 0) || 1;
    const abs = {};
    for (const k in growth) abs[k] = (totalBP * growth[k]) / sum;
    const v = abs.vit || 0, s = abs.str || 0, t = abs.tgh || 0, a = abs.agi || 0, m = abs.mag || 0;
    const f = Math.floor;
    return {
        maxHp: f(50 + v * 10 + s * 2 + t * 2 + a * 2 + m),
        maxMp: f(20 + v * 2 + s * 2 + t * 2 + a * 2 + m * 20)
    };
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

function drawMedPanel(x, y, w, h, radius, alpha) {
    const a = alpha ?? 0.62;
    ctx.save();
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, `rgba(220, 248, 238, ${a})`);
    grad.addColorStop(0.5, `rgba(200, 238, 225, ${a - 0.04})`);
    grad.addColorStop(1, `rgba(175, 225, 210, ${a})`);
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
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
    ctx.strokeStyle = 'rgba(80, 180, 140, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
}

function drawBar(x, y, bw, bh, ratio, fillColor, label) {
    ctx.fillStyle = 'rgba(20, 40, 32, 0.75)';
    ctx.fillRect(x, y, bw, bh);
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y, bw * Math.max(0, Math.min(1, ratio)), bh);
    ctx.strokeStyle = 'rgba(45, 90, 72, 0.55)';
    ctx.strokeRect(x, y, bw, bh);
    ctx.fillStyle = '#fff';
    ctx.font = FONT.bar;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + bw / 2, y + bh - 2);
    ctx.textAlign = 'left';
}

function drawParticle(p) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    if (p.shape === 'cross') {
        const s = p.size;
        ctx.fillRect(p.x - s * 0.15, p.y - s, s * 0.3, s * 2);
        ctx.fillRect(p.x - s, p.y - s * 0.15, s * 2, s * 0.3);
    } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawUI() {
    drawMedPanel(GOLD_BADGE.x, GOLD_BADGE.y, GOLD_BADGE.w, GOLD_BADGE.h, GOLD_BADGE.r);
    ctx.fillStyle = UI.inkSoft;
    ctx.font = FONT.body;
    ctx.fillText('💰', GOLD_BADGE.x + 8, GOLD_BADGE.y + 19);
    ctx.textAlign = 'right';
    ctx.fillStyle = UI.gold;
    ctx.font = FONT.gold;
    ctx.fillText(`${healPlayer.gold}G`, GOLD_BADGE.x + GOLD_BADGE.w - 8, GOLD_BADGE.y + 19);
    ctx.textAlign = 'left';

    drawMedPanel(TITLE_PANEL.x, TITLE_PANEL.y, TITLE_PANEL.w, TITLE_PANEL.h, TITLE_PANEL.r);
    ctx.fillStyle = UI.ink;
    ctx.font = FONT.title;
    ctx.fillText('💚 摩拉村醫院', TITLE_PANEL.x + 12, TITLE_PANEL.y + 20);

    const statusY = getStatusPanelY();
    const statusH = getStatusPanelH();
    drawMedPanel(STATUS_PANEL.x, statusY, STATUS_PANEL.w, statusH, STATUS_PANEL.r);
    ctx.fillStyle = UI.ink;
    ctx.font = FONT.menu;
    ctx.fillText(`${healPlayer.name}  Lv.${healPlayer.level}`, STATUS_PANEL.x + 12, statusY + 20);
    drawBar(STATUS_PANEL.x + 12, statusY + 26, 88, 10, healPlayer.hp / healPlayer.maxHp, '#27ae60',
        formatBarLabel('HP', healPlayer.hp, healPlayer.maxHp));
    drawBar(STATUS_PANEL.x + 108, statusY + 26, 88, 10, healPlayer.mp / healPlayer.maxMp, '#2980b9',
        formatBarLabel('MP', healPlayer.mp, healPlayer.maxMp));

    if (displayPet) {
        ctx.fillStyle = UI.inkMuted;
        ctx.font = FONT.body;
        ctx.fillText(`🐾 ${displayPet.name}`, STATUS_PANEL.x + 12, statusY + 48);
        drawBar(STATUS_PANEL.x + 12, statusY + 54, 88, 9, displayPet.hp / displayPet.maxHp, '#52be80',
            formatBarLabel('HP', displayPet.hp, displayPet.maxHp));
        drawBar(STATUS_PANEL.x + 108, statusY + 54, 88, 9, displayPet.mp / displayPet.maxMp, '#5dade2',
            formatBarLabel('MP', displayPet.mp, displayPet.maxMp));
    }

    const svcY = getServicePanelY();
    const svcH = getServicePanelH();
    drawMedPanel(SERVICE_PANEL.x, svcY, SERVICE_PANEL.w, svcH, SERVICE_PANEL.r);
    ctx.fillStyle = UI.inkSoft;
    ctx.font = FONT.menu;
    ctx.fillText('護士：請選擇治療', SERVICE_PANEL.x + 12, svcY + 20);
    ctx.strokeStyle = 'rgba(80, 180, 140, 0.45)';
    ctx.beginPath();
    ctx.moveTo(SERVICE_PANEL.x + 12, svcY + 24);
    ctx.lineTo(SERVICE_PANEL.x + SERVICE_PANEL.w - 12, svcY + 24);
    ctx.stroke();

    healOptions.forEach((opt, index) => {
        const row = getOptionRowRect(index);
        const preview = getOptionPreview(index);
        const canUse = preview.canHeal;

        if (index === hoverIndex && canUse) {
            ctx.fillStyle = UI.hover;
            ctx.fillRect(row.x, row.y, row.w, row.h);
        }
        if (index === selectedIndex) {
            ctx.strokeStyle = UI.accent;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(row.x - 1, row.y - 1, row.w + 2, row.h + 2);
        }

        ctx.fillStyle = canUse ? UI.ink : UI.disabled;
        ctx.font = FONT.menu;
        ctx.fillText(`${opt.icon} ${opt.label}`, row.x + 4, row.y + 16);

        ctx.textAlign = 'right';
        ctx.font = FONT.gold;
        if (preview.costLabel === '免費') ctx.fillStyle = '#7dffb0';
        else if (preview.costLabel === '無') ctx.fillStyle = UI.disabled;
        else ctx.fillStyle = UI.gold;
        ctx.fillText(preview.costLabel, row.x + row.w - 4, row.y + 16);
        ctx.textAlign = 'left';
    });

    drawShadowText('↓ 向下移動離開', W / 2, H - 10, FONT.hint, '#eafff5', 'center');

    if (toastTimer > 0 && toastMsg) {
        const tw = 260;
        const th = 30;
        const tx = (W - tw) / 2;
        const ty = 44;
        ctx.save();
        ctx.globalAlpha = Math.min(1, toastTimer / 25);
        drawMedPanel(tx, ty, tw, th, 6, 0.85);
        ctx.fillStyle = toastMsg.startsWith('❌') ? '#ffb0b0' : '#b8ffd8';
        ctx.font = FONT.body;
        ctx.textAlign = 'center';
        ctx.fillText(toastMsg, tx + tw / 2, ty + 19);
        ctx.textAlign = 'left';
        ctx.restore();
    }

    drawPartialMpConfirmDialog();
}

function renderFrame() {
    if (!visible || !ctx) return;
    ambientTimer++;

    ctx.clearRect(0, 0, W, H);
    if (bgLoaded) {
        drawShopScene(ctx, bgImage, W, H, 'hospital');
    } else {
        fillShopFallback(ctx, W, H, 'hospital');
    }

    if (ambientTimer % 90 === 0) createAmbientCross(W * 0.5, H * 0.38);

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy -= 0.025;
        p.alpha -= 0.014;
        if (p.alpha <= 0) particles.splice(i, 1);
        else drawParticle(p);
    }

    for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.radius += 1.8;
        r.alpha -= 0.028;
        if (r.alpha <= 0 || r.radius > r.maxRadius) {
            rings.splice(i, 1);
        } else {
            ctx.save();
            ctx.globalAlpha = r.alpha;
            ctx.strokeStyle = r.color;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }

    drawUI();
    if (toastTimer > 0) toastTimer--;
    animFrame = requestAnimationFrame(renderFrame);
}

async function loadHospitalData() {
    const charId = player.char_id;
    let skills = Array.isArray(window.playerSkills) ? window.playerSkills : [];
    if (charId) {
        try {
            const [abilityRes, skillsRes] = await Promise.all([
                fetch(`${API_BASE}/get-ability/${charId}`),
                skills.length ? Promise.resolve(null) : fetch(`${API_BASE}/get-skills/${charId}`),
            ]);
            const data = await abilityRes.json();
            if (!skills.length && skillsRes) {
                const skillsData = await skillsRes.json();
                if (skillsData.success && Array.isArray(skillsData.skills)) {
                    skills = skillsData.skills;
                    window.playerSkills = skills;
                }
            }
            if (data.success && data.ability) {
                const a = data.ability;
                const bp = a.bp || player.bp || {};
                const stats = calcHeroMaxFromBp(bp, skills);
                healPlayer.level = a.level || 1;
                healPlayer.gold = a.gold ?? 0;
                healPlayer.maxHp = stats.maxHp;
                healPlayer.maxMp = stats.maxMp;
                healPlayer.hp = Math.max(0, Math.min(healPlayer.maxHp, Number(player.hp ?? a.hp ?? healPlayer.maxHp)));
                healPlayer.mp = Math.max(0, Math.min(healPlayer.maxMp, Number(player.mp ?? a.mp ?? healPlayer.maxMp)));
                healPlayer.name = a.char_name || player.name;
            }
        } catch (e) {
            console.warn('[hospital] 載入角色數據失敗', e);
        }
    } else {
        healPlayer.name = player.name;
    }

    const ap = player.active_pet;
    allPetsState = [];
    displayPet = null;
    if (charId) {
        try {
            const res = await fetch(`${API_BASE}/get-pets/${charId}`);
            const data = await res.json();
            if (data.success && Array.isArray(data.pets)) {
                allPetsState = data.pets.map(buildPetDisplayState);
                const activeRow = data.pets.find(p => Number(p.is_active) === 1);
                if (activeRow) {
                    displayPet = buildPetDisplayState(activeRow);
                } else if (ap?.pet_id) {
                    displayPet = allPetsState.find(p => samePetId(p.petId, ap.pet_id)) || null;
                }
            }
        } catch (e) {
            console.warn('[hospital] 載入寵物列表失敗', e);
            if (ap && (ap.monster_id || ap.pet_id)) {
                displayPet = buildPetDisplayState(ap);
                allPetsState = [displayPet];
            }
        }
    }
}

const HEAL_TYPES = ['mp_hp', 'hp', 'pet'];

async function performHeal(index, { partialMp = false } = {}) {
    const charId = player.char_id;
    if (!charId) {
        showToast('❌ 未登入角色');
        return;
    }

    const healType = HEAL_TYPES[index];
    try {
        const res = await fetch(`${API_BASE}/hospital-heal`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, healType, partialMp: partialMp || undefined })
        });
        const data = await res.json();
        if (!data.success) {
            playDeclineSound();
            showToast(`❌ ${data.message || '治療失敗'}`);
            return;
        }

        healPlayer.gold = data.gold;
        healPlayer.hp = data.hp;
        healPlayer.mp = data.mp;
        healPlayer.maxHp = data.maxHp;
        healPlayer.maxMp = data.maxMp;

        if (Array.isArray(data.pets)) {
            for (const healed of data.pets) {
                const local = allPetsState.find(p => samePetId(p.petId, healed.petId));
                if (local) {
                    local.hp = healed.hp;
                    local.mp = healed.mp;
                    local.maxHp = healed.maxHp;
                    local.maxMp = healed.maxMp;
                }
                if (displayPet && samePetId(displayPet.petId, healed.petId)) {
                    displayPet.hp = healed.hp;
                    displayPet.mp = healed.mp;
                    displayPet.maxHp = healed.maxHp;
                    displayPet.maxMp = healed.maxMp;
                }
            }
            if (player.active_pet) {
                const activeHealed = data.pets.find(p => samePetId(p.petId, player.active_pet.pet_id));
                if (activeHealed) {
                    player.active_pet.hp = activeHealed.hp;
                    player.active_pet.mp = activeHealed.mp;
                }
            }
        } else if (data.pet) {
            const local = allPetsState.find(p => samePetId(p.petId, data.pet.petId));
            if (local) {
                local.hp = data.pet.hp;
                local.mp = data.pet.mp;
                local.maxHp = data.pet.maxHp;
                local.maxMp = data.pet.maxMp;
            }
            if (player.active_pet && samePetId(player.active_pet.pet_id, data.pet.petId)) {
                player.active_pet.hp = data.pet.hp;
                player.active_pet.mp = data.pet.mp;
            }
        }

        player.hp = data.hp;
        player.mp = data.mp;
        if (data.gold != null) player.gold = data.gold;
        if (data.maxHp != null) player.max_hp = data.maxHp;
        if (data.maxMp != null) player.max_mp = data.maxMp;
        sendPlayerState(player);

        const isFree = data.cost === 0;
        if (data.cost > 0) playCoinPaySound();
        playHealSound();
        createHealBurst(W / 2, H * 0.45, isFree);
        if (data.partial && data.mpGain != null) {
            showToast(`✨ 回復 ${data.mpGain}MP（-${data.cost}G）`);
        } else {
            showToast('✨ 治療完成');
        }
        if (window.TutorialSystem?.getStep?.() === 'hospital') {
            if (index === 1) window.TutorialSystem.onEvent('hospital_hp_done');
            else if (index === 2) window.TutorialSystem.onEvent('hospital_pet_done');
        }
    } catch (e) {
        console.error('[hospital] heal failed', e);
        playDeclineSound();
        showToast('❌ 連線失敗');
    }
}

async function executeHeal(index) {
    const preview = getOptionPreview(index);
    const tutorialDemo = window.TutorialSystem?.getStep?.() === 'hospital';
    if (!preview.canHeal) {
        if (tutorialDemo && index === 1) {
            playHealSound();
            showToast('✨ 教學示範：回復 HP');
            window.TutorialSystem?.onEvent?.('hospital_hp_done');
            return;
        }
        if (tutorialDemo && index === 2) {
            playHealSound();
            showToast('✨ 教學示範：寵物全恢復');
            window.TutorialSystem?.onEvent?.('hospital_pet_done');
            return;
        }
        if (index === 2) {
            showToast(allPetsState.length === 0 ? 'ℹ️ 無寵物' : 'ℹ️ 寵物已滿');
        } else {
            showToast(index === 0 ? 'ℹ️ MP已滿' : 'ℹ️ 無需治療');
        }
        return;
    }

    if (index === 0 && preview.cost > 0 && healPlayer.gold < preview.cost) {
        if (healPlayer.gold <= 0) {
            playDeclineSound();
            showToast(`❌ 金幣不足 ${preview.cost}G`);
            return;
        }
        openPartialMpConfirm();
        return;
    }

    if (preview.cost > 0 && healPlayer.gold < preview.cost) {
        playDeclineSound();
        showToast(`❌ 金幣不足 ${preview.cost}G`);
        return;
    }

    await performHeal(index);
}

async function confirmPartialMpHeal() {
    if (!pendingPartialMp) return;
    closePartialMpConfirm();
    await performHeal(0, { partialMp: true });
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
    hoverIndex = -1;
    closePartialMpConfirm();
    particles = [];
    rings = [];
}

function hitTestOptions(x, y) {
    for (let i = 0; i < healOptions.length; i++) {
        const row = getOptionRowRect(i);
        if (x >= row.x && x <= row.x + row.w && y >= row.y && y <= row.y + row.h) {
            return i;
        }
    }
    return -1;
}

function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
        px: (clientX - rect.left) * (W / rect.width),
        py: (clientY - rect.top) * (H / rect.height),
    };
}

function updateHover(px, py) {
    hoverDialogBtn = null;
    if (pendingPartialMp) {
        const btns = getPartialMpDialogButtons();
        if (inRect(px, py, btns.confirm)) hoverDialogBtn = 'mpconfirm';
        else if (inRect(px, py, btns.cancel)) hoverDialogBtn = 'mpcancel';
        hoverIndex = -1;
        return;
    }
    hoverIndex = hitTestOptions(px, py);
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

    if (pendingPartialMp) {
        const btns = getPartialMpDialogButtons();
        if (inRect(px, py, btns.confirm)) {
            confirmPartialMpHeal();
            return;
        }
        if (inRect(px, py, btns.cancel) || !inRect(px, py, PARTIAL_MP_DIALOG)) {
            closePartialMpConfirm();
            playDeclineSound();
            return;
        }
        return;
    }

    if (hoverIndex >= 0) {
        selectedIndex = hoverIndex;
        executeHeal(hoverIndex);
    }
}

export function initHospital() {
    canvas = document.getElementById('hospitalCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    bgImage = new Image();
    bgImage.src = 'shop/hospital.webp';
    bgImage.onload = () => { bgLoaded = true; };

    canvas.addEventListener('mousemove', (e) => onPointerMove(e.clientX, e.clientY));
    canvas.addEventListener('click', (e) => onPointerDown(e.clientX, e.clientY));
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const t = e.touches[0];
        onPointerMove(t.clientX, t.clientY);
        onPointerDown(t.clientX, t.clientY);
    }, { passive: false });

    window.isInHospital = false;
    window.hospitalEntryLock = false;

    window.__hospitalTutorialHealRects = () => ({
        hp: getOptionRowRect(1),
        pet: getOptionRowRect(2),
    });
}

export function startHospitalEntry(gridX, gridY) {
    if (window.isInHospital || window.hospitalEntryLock) return;
    if (isAnyShopBlocking(['isInHospital'])) return;
    if (window.currentMapConfig?.mapId !== 'map003') return;

    window.hospitalEntryLock = true;
    entryGridX = gridX;
    savedZoom = getMode7ZoomFactor();

    animateMode7Zoom(savedZoom, ENTRY_ZOOM, 2000, async () => {
        await loadHospitalData();
        showOverlay();
        window.isInHospital = true;
        window.hospitalEntryLock = false;
        window.TutorialSystem?.onHospitalEnter?.();
    });
}

export function exitHospital() {
    if (!window.isInHospital || window.hospitalEntryLock) return;

    hideOverlay();
    window.isInHospital = false;
    window.hospitalEntryLock = true;

    animateMode7Zoom(getMode7ZoomFactor(), savedZoom, 800, () => {
        snapPlayerToGrid(entryGridX, 23);
        sendPlayerState(player);
        window.hospitalEntryLock = false;
        if (window.TutorialSystem?.getStep?.() === 'hospital') {
            window.TutorialSystem.onEvent('hospital_exit');
        }
    });
}
