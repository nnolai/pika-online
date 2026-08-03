// shop/witch_skill_shop.js — 神秘的女巫技能面板（學／忘／進階未開放）
const API_BASE = 'https://molai.mycloudnas.com:3001';

export const WITCH_SKILL_REVISION = 1;

const VIEW = { MAIN: 'main', LEARN: 'learn', FORGET: 'forget', ADV: 'adv' };

let visible = false;
let currentView = VIEW.MAIN;
let learnCatalog = [];
let forgetCatalog = [];
let shopGold = 0;
let skillSlotMax = 10;
let learnedCount = 0;
let hoverIndex = -1;
let pendingLearn = null;
let canvas = null;
let ctx = null;
let animFrame = null;

const mainOptions = [
    { label: '學習技能', action: 'learn' },
    { label: '忘記技能', action: 'forget' },
    { label: '進階技能學習', action: 'adv', disabled: true },
];

function getCharId() {
    return window.player?.charId || window.player?.id || null;
}

function showToast(msg) {
    if (typeof window.showGameToast === 'function') window.showGameToast(msg);
    else console.log('[witch]', msg);
}

async function loadLearn() {
    const charId = getCharId();
    if (!charId) return;
    const res = await fetch(`${API_BASE}/shop-skills/${charId}?shop=witch`);
    const data = await res.json();
    if (!data.success) throw new Error(data.message || '載入失敗');
    shopGold = data.gold || 0;
    skillSlotMax = data.skillSlotMax || 10;
    learnedCount = data.learnedCount || 0;
    learnCatalog = data.catalog || [];
}

async function loadForget() {
    const charId = getCharId();
    if (!charId) return;
    const res = await fetch(`${API_BASE}/get-skills/${charId}`);
    const data = await res.json();
    forgetCatalog = (data.skills || []).map((s) => ({
        skillKey: s.skillKey,
        name: s.name || s.skillKey,
        level: s.level || 1,
    }));
}

function draw() {
    if (!visible || !ctx || !canvas) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(10,14,22,0.94)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#7ec8e8';
    ctx.font = 'bold 15px "Microsoft JhengHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('神秘的女巫', W / 2, 26);

    if (currentView === VIEW.MAIN) {
        ctx.fillStyle = '#96a3b5';
        ctx.font = '11px "Microsoft JhengHei", sans-serif';
        ctx.fillText('選擇服務', W / 2, 46);
        mainOptions.forEach((opt, i) => {
            const y = 70 + i * 48;
            const hot = hoverIndex === i;
            ctx.fillStyle = opt.disabled ? '#2a2e38' : (hot ? '#1e4a44' : '#232c38');
            ctx.strokeStyle = opt.disabled ? '#555' : '#6ec4b8';
            roundRect(ctx, 40, y, W - 80, 40, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = opt.disabled ? '#777' : '#e8edf4';
            ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif';
            ctx.fillText(opt.disabled ? `${opt.label}（未開放）` : opt.label, W / 2, y + 26);
        });
    } else if (currentView === VIEW.LEARN) {
        ctx.fillStyle = '#96a3b5';
        ctx.font = '11px sans-serif';
        ctx.fillText(`金幣 ${shopGold}　技能位 ${learnedCount}/${skillSlotMax}`, W / 2, 46);
        learnCatalog.forEach((e, i) => {
            const y = 60 + i * 44;
            ctx.fillStyle = hoverIndex === i ? '#1e4a44' : '#232c38';
            ctx.strokeStyle = '#4a5a6e';
            roundRect(ctx, 24, y, W - 48, 38, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.font = '12px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`${e.name}　${e.price}G${e.learned ? '　已學會' : ''}`, 36, y + 24);
            ctx.textAlign = 'center';
        });
        ctx.fillStyle = '#7a8799';
        ctx.font = '11px sans-serif';
        ctx.fillText('點空白返回', W / 2, H - 12);
    } else if (currentView === VIEW.FORGET) {
        forgetCatalog.forEach((e, i) => {
            const y = 56 + i * 36;
            ctx.fillStyle = hoverIndex === i ? '#4a2a2a' : '#232c38';
            roundRect(ctx, 24, y, W - 48, 30, 6);
            ctx.fill();
            ctx.fillStyle = '#eee';
            ctx.font = '12px "Microsoft JhengHei", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`${e.name} Lv${e.level}`, 36, y + 20);
            ctx.textAlign = 'center';
        });
        ctx.fillStyle = '#7a8799';
        ctx.font = '11px sans-serif';
        ctx.fillText('點空白返回', W / 2, H - 12);
    } else if (currentView === VIEW.ADV) {
        ctx.fillStyle = '#888';
        ctx.font = '14px "Microsoft JhengHei", sans-serif';
        ctx.fillText('進階技能學習尚未開放', W / 2, H / 2);
    }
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

function loop() {
    draw();
    if (visible) animFrame = requestAnimationFrame(loop);
}

function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 320;
    canvas.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:220;border:2px solid #5a7a98;border-radius:10px;cursor:pointer;';
    ctx = canvas.getContext('2d');
    document.body.appendChild(canvas);
    canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        const px = (e.clientX - r.left) * (canvas.width / r.width);
        const py = (e.clientY - r.top) * (canvas.height / r.height);
        hoverIndex = hitMain(px, py);
    });
    canvas.addEventListener('click', async (e) => {
        const r = canvas.getBoundingClientRect();
        const px = (e.clientX - r.left) * (canvas.width / r.width);
        const py = (e.clientY - r.top) * (canvas.height / r.height);
        await onClick(px, py);
    });
}

function hitMain(px, py) {
    if (currentView === VIEW.MAIN) {
        for (let i = 0; i < mainOptions.length; i++) {
            const y = 70 + i * 48;
            if (px >= 40 && px <= 280 && py >= y && py <= y + 40) return i;
        }
    } else if (currentView === VIEW.LEARN) {
        for (let i = 0; i < learnCatalog.length; i++) {
            const y = 60 + i * 44;
            if (px >= 24 && px <= 296 && py >= y && py <= y + 38) return i;
        }
    } else if (currentView === VIEW.FORGET) {
        for (let i = 0; i < forgetCatalog.length; i++) {
            const y = 56 + i * 36;
            if (px >= 24 && px <= 296 && py >= y && py <= y + 30) return i;
        }
    }
    return -1;
}

async function onClick(px, py) {
    const idx = hitMain(px, py);
    if (currentView === VIEW.MAIN) {
        if (idx < 0) {
            closeWitchSkillShop();
            return;
        }
        const opt = mainOptions[idx];
        if (opt.disabled) {
            showToast('進階技能學習尚未開放');
            return;
        }
        if (opt.action === 'learn') {
            await loadLearn();
            currentView = VIEW.LEARN;
            hoverIndex = -1;
        } else if (opt.action === 'forget') {
            await loadForget();
            currentView = VIEW.FORGET;
            hoverIndex = -1;
        }
        return;
    }
    if (idx < 0) {
        currentView = VIEW.MAIN;
        hoverIndex = -1;
        return;
    }
    if (currentView === VIEW.LEARN) {
        const entry = learnCatalog[idx];
        if (!entry || entry.learned) {
            showToast(entry?.learned ? '已學會' : '無效');
            return;
        }
        if (!confirm(`花費 ${entry.price}G 學習「${entry.name}」？`)) return;
        const charId = getCharId();
        const res = await fetch(`${API_BASE}/learn-skill`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, skillKey: entry.skillKey, shopType: 'witch' }),
        });
        const data = await res.json();
        if (!data.success) {
            showToast(data.message || '學習失敗');
            return;
        }
        showToast(`已學會 ${entry.name}`);
        if (Array.isArray(data.skills)) window.playerSkills = data.skills;
        await loadLearn();
    } else if (currentView === VIEW.FORGET) {
        const entry = forgetCatalog[idx];
        if (!entry) return;
        if (!confirm(`忘記「${entry.name}」？`)) return;
        const charId = getCharId();
        const res = await fetch(`${API_BASE}/forget-skill`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, skillKey: entry.skillKey }),
        });
        const data = await res.json();
        if (!data.success) {
            showToast(data.message || '失敗');
            return;
        }
        showToast(`已忘記 ${entry.name}`);
        if (Array.isArray(data.skills)) window.playerSkills = data.skills;
        await loadForget();
    }
}

export function openWitchSkillShop() {
    ensureCanvas();
    visible = true;
    currentView = VIEW.MAIN;
    hoverIndex = -1;
    canvas.style.display = 'block';
    if (!animFrame) loop();
}

export function closeWitchSkillShop() {
    visible = false;
    if (animFrame) {
        cancelAnimationFrame(animFrame);
        animFrame = null;
    }
    if (canvas) canvas.style.display = 'none';
}

export function isWitchSkillShopOpen() {
    return visible;
}
