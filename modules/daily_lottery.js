// modules/daily_lottery.js — 每日送水完成：手法寶箱轉盤

import { player } from './player.js';
import { playNpcLines, endNpcTalk } from './rendering.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const LINE_DELAY = 2500;
const OVERLAY_ID = 'daily-lottery-overlay';
const GRAY_OUTER = { from: '#9e9e9e', to: '#757575' };
const ICON_RING_RATIO = 0.18;

const DIALOGUE = {
    waterIncomplete: [
        '喂，寶箱唔係白送㗎～',
        '先幫北／東／南門守衛送完水，先有得轉呢個轉盤！',
    ],
    canSpin: [
        '送水英雄返嚟啦～',
        '記住：順時針滑動轉盤，力道自己掌握～',
    ],
    alreadyDrawn: [
        '今日份氣運已經用晒啦，聽日朝早六點後再嚟。',
    ],
};

function questTx(text) {
    if (!text || typeof text !== 'string') return text;
    if (typeof window.PIKA_translateLine === 'function') {
        const out = window.PIKA_translateLine(text);
        if (out !== text) return out;
    }
    if (typeof window.tx === 'function') return window.tx(text);
    return text;
}

function getUsername() {
    if (player.username) return player.username;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').username || null;
    } catch {
        return null;
    }
}

function getCharId() {
    if (player.char_id) return player.char_id;
    try {
        const data = JSON.parse(localStorage.getItem('game_user_data') || '{}');
        return data.char_id || data.id || null;
    } catch {
        return null;
    }
}

function showLines(npc, lines, onDone) {
    playNpcLines(npc, lines.map(questTx), { onComplete: onDone, lineDelay: LINE_DELAY });
}

function showBubble(npc, text) {
    showLines(npc, [text]);
}

async function ensureCore() {
    if (window.DailyLotteryCore) return window.DailyLotteryCore;
    await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'modules/daily_lottery_core.js';
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('load daily_lottery_core failed'));
        document.head.appendChild(s);
    });
    return window.DailyLotteryCore;
}

async function fetchStatus(charId, username) {
    const qs = new URLSearchParams({ charId: String(charId), username });
    const res = await fetch(`${API_BASE}/daily-lottery-status?${qs}`);
    return res.json().catch(() => ({}));
}

async function syncInventoryCache(username) {
    if (!username) return;
    try {
        const res = await fetch(`${API_BASE}/get-inventory?username=${encodeURIComponent(username)}`);
        if (!res.ok) return;
        const dbItems = await res.json();
        if (!Array.isArray(dbItems)) return;
        if (!window.playerInventory) window.playerInventory = new Array(20).fill(null);
        else window.playerInventory.fill(null);
        dbItems.forEach((item) => {
            const slot = parseInt(item.slot_id, 10);
            if (slot < 0 || slot >= 20) return;
            const stats = window.WeaponInstanceStats?.statsFromDbRow
                ? window.WeaponInstanceStats.statsFromDbRow(item)
                : { atk: item.atk, def: item.def };
            window.playerInventory[slot] = {
                id: item.item_id,
                count: item.quantity,
                instanceId: item.instance_id,
                stats,
            };
        });
        const overlay = document.getElementById('book-overlay');
        if (overlay && overlay.style.display !== 'none' && window.BookSystem?.renderInventoryPage) {
            await window.BookSystem.renderInventoryPage();
        }
    } catch {
        /* ignore */
    }
}

function applyGold(gold) {
    if (gold == null) return;
    if (window.ActionSystem) window.ActionSystem.inventoryGold = gold;
    if (window.BookSystem) window.BookSystem.inventoryGold = gold;
    const goldEl = document.getElementById('inv-gold-val');
    if (goldEl) goldEl.textContent = String(gold);
    if (player) player.gold = gold;
}

function hexToRgb(hex) {
    const h = String(hex || '').replace('#', '');
    if (h.length !== 6) return { r: 120, g: 120, b: 120 };
    return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
    };
}

function mixHex(a, b, t) {
    const A = hexToRgb(a);
    const B = hexToRgb(b);
    const r = Math.round(A.r + (B.r - A.r) * t);
    const g = Math.round(A.g + (B.g - A.g) * t);
    const bl = Math.round(A.b + (B.b - A.b) * t);
    return `rgb(${r},${g},${bl})`;
}

function removeOverlay() {
    const el = document.getElementById(OVERLAY_ID);
    if (el) el.remove();
    window.isInDailyLottery = false;
}

/**
 * 開啟轉盤 overlay
 */
function openLotteryWheel(npc) {
    removeOverlay();
    const core = window.DailyLotteryCore;
    if (!core) return;

    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.style.cssText = [
        'position:fixed', 'inset:0', 'z-index:20000',
        'background:rgba(8,10,18,0.78)',
        'display:flex', 'align-items:center', 'justify-content:center',
        'touch-action:none', 'user-select:none',
    ].join(';');

    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;';

    const hint = document.createElement('div');
    hint.textContent = questTx('請順時針滑動轉盤');
    hint.style.cssText = 'color:#ffe082;font:bold 16px "Microsoft JhengHei",sans-serif;text-shadow:0 1px 4px #000;';

    const canvas = document.createElement('canvas');
    const size = Math.min(340, Math.floor(Math.min(window.innerWidth, window.innerHeight) * 0.78));
    canvas.width = size;
    canvas.height = size;
    canvas.style.cssText = 'border-radius:50%;box-shadow:0 0 28px rgba(0,0,0,0.55);cursor:grab;touch-action:none;';

    const resultEl = document.createElement('div');
    resultEl.style.cssText = 'min-height:28px;color:#fff;font:bold 15px "Microsoft JhengHei",sans-serif;text-align:center;text-shadow:0 1px 3px #000;';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = questTx('關閉');
    closeBtn.style.cssText = 'padding:8px 22px;border:0;border-radius:8px;background:#546e7a;color:#fff;font:bold 14px sans-serif;cursor:pointer;display:none;';
    closeBtn.onclick = () => {
        removeOverlay();
        endNpcTalk(npc);
    };

    wrap.appendChild(hint);
    wrap.appendChild(canvas);
    wrap.appendChild(resultEl);
    wrap.appendChild(closeBtn);
    overlay.appendChild(wrap);
    document.body.appendChild(overlay);
    window.isInDailyLottery = true;

    const ctx = canvas.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.46;
    const colorRadius = radius * (1 - ICON_RING_RATIO);
    const ranges = core.SEGMENT_RANGES;

    let wheelAngle = 0;
    let spinning = false;
    let glowKey = null;
    let glowUntil = 0;
    let tipFlash = 0;
    let raf = 0;

    const drag = {
        active: false,
        lastAngle: 0,
        lastT: 0,
        samples: [],
        radiusNorm: 0.7,
    };

    function pointerAngle(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left - rect.width / 2;
        const y = clientY - rect.top - rect.height / 2;
        // canvas: 0 at +x, clockwise positive for our wheel (atan2 then convert: top=0 clockwise)
        // standard atan2(y,x): 0 at +x, CCW positive. We want 0 at top, CW positive.
        const atan = Math.atan2(y, x); // -PI..PI, 0 = right
        // convert: top = -PI/2 in atan2 → 0 in our system; CW = increasing
        return core.normalizeAngle(atan + Math.PI / 2);
    }

    function pointerRadiusNorm(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left - rect.width / 2;
        const y = clientY - rect.top - rect.height / 2;
        const dist = Math.sqrt(x * x + y * y);
        const maxR = Math.min(rect.width, rect.height) / 2;
        return core.clamp(dist / maxR, core.PHYS.MIN_RADIUS_NORM, core.PHYS.MAX_RADIUS_NORM);
    }

    function drawWheel(now) {
        ctx.clearRect(0, 0, size, size);

        // outer soft ring
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
        ctx.fillStyle = '#263238';
        ctx.fill();

        const glowPulse = glowKey
            ? 0.45 + 0.55 * Math.abs(Math.sin(((now || performance.now()) / 250) * Math.PI))
            : 0;

        for (const seg of ranges) {
            const a0 = -Math.PI / 2 + wheelAngle + seg.start;
            const a1 = -Math.PI / 2 + wheelAngle + seg.end;
            const isGlow = glowKey === seg.prizeKey && (now || 0) < glowUntil;

            // color wedge (inner)
            const grad = ctx.createRadialGradient(cx, cy, colorRadius * 0.15, cx, cy, colorRadius);
            grad.addColorStop(0, mixHex(seg.colorFrom, '#ffffff', 0.25));
            grad.addColorStop(0.55, seg.colorFrom);
            grad.addColorStop(1, seg.colorTo);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, colorRadius, a0, a1);
            ctx.closePath();
            if (isGlow) {
                ctx.shadowColor = seg.colorFrom;
                ctx.shadowBlur = 22 * glowPulse;
            } else {
                ctx.shadowBlur = 0;
            }
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.shadowBlur = 0;

            if (isGlow) {
                ctx.globalAlpha = 0.25 + 0.35 * glowPulse;
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                ctx.globalAlpha = 1;
            }

            // gray icon ring sector
            ctx.beginPath();
            ctx.arc(cx, cy, radius, a0, a1);
            ctx.arc(cx, cy, colorRadius, a1, a0, true);
            ctx.closePath();
            const gGrad = ctx.createRadialGradient(cx, cy, colorRadius, cx, cy, radius);
            gGrad.addColorStop(0, GRAY_OUTER.from);
            gGrad.addColorStop(1, GRAY_OUTER.to);
            ctx.fillStyle = gGrad;
            ctx.fill();

            // divider
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a0) * colorRadius * 0.2, cy + Math.sin(a0) * colorRadius * 0.2);
            ctx.lineTo(cx + Math.cos(a0) * radius, cy + Math.sin(a0) * radius);
            ctx.strokeStyle = 'rgba(0,0,0,0.28)';
            ctx.lineWidth = 1;
            ctx.stroke();

            // icon at mid outer
            const mid = (a0 + a1) / 2;
            const ir = (colorRadius + radius) / 2;
            const ix = cx + Math.cos(mid) * ir;
            const iy = cy + Math.sin(mid) * ir;
            drawSegIcon(ctx, seg, ix, iy, Math.min(28, radius * 0.14));
        }

        // hub
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.16, 0, Math.PI * 2);
        const hubGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * 0.16);
        hubGrad.addColorStop(0, '#eceff1');
        hubGrad.addColorStop(1, '#546e7a');
        ctx.fillStyle = hubGrad;
        ctx.fill();
        ctx.strokeStyle = '#37474f';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (!spinning && !glowKey) {
            ctx.fillStyle = '#263238';
            ctx.font = `bold ${Math.max(10, Math.floor(size * 0.032))}px "Microsoft JhengHei",sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(questTx('順時針'), cx, cy - 6);
            ctx.fillText(questTx('滑動'), cx, cy + 10);
        }

        // pointer (fixed top)
        ctx.beginPath();
        ctx.moveTo(cx, cy - radius - 2);
        ctx.lineTo(cx - 12, cy - radius - 22);
        ctx.lineTo(cx + 12, cy - radius - 22);
        ctx.closePath();
        ctx.fillStyle = '#ffca28';
        ctx.strokeStyle = '#f57f17';
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();

        if (tipFlash > now) {
            ctx.fillStyle = 'rgba(255,80,80,0.9)';
            ctx.font = 'bold 14px "Microsoft JhengHei",sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(questTx('要順時針轉呀～'), cx, cy + radius + 18);
        }
    }

    function drawSegIcon(c, seg, x, y, box) {
        c.save();
        c.beginPath();
        c.roundRect?.(x - box / 2, y - box / 2, box, box, 4);
        if (!c.roundRect) {
            c.rect(x - box / 2, y - box / 2, box, box);
        }
        c.fillStyle = '#9e9e9e';
        c.fill();
        c.strokeStyle = '#616161';
        c.lineWidth = 1;
        c.stroke();

        if (seg.goldText) {
            c.fillStyle = '#fff8e1';
            c.font = `bold ${Math.max(9, Math.floor(box * 0.42))}px sans-serif`;
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText(seg.goldText, x, y);
            c.restore();
            return;
        }

        const itemId = seg.iconItemId;
        if (itemId != null) {
            const db = window.ITEM_DATABASE?.[String(itemId)] || window.ITEM_DATABASE?.[itemId];
            const iconID = db?.iconID != null ? db.iconID : itemId;
            if (typeof window.getItemSpriteInfo === 'function') {
                const info = window.getItemSpriteInfo(iconID);
                if (info?.sheet?.complete) {
                    const scale = box / Math.max(info.sw, info.sh);
                    const dw = info.sw * scale * 0.85;
                    const dh = info.sh * scale * 0.85;
                    c.drawImage(info.sheet, info.sx, info.sy, info.sw, info.sh, x - dw / 2, y - dh / 2, dw, dh);
                }
            }
        }
        c.restore();
    }

    function loop(now) {
        drawWheel(now);
        if (glowKey && now < glowUntil) {
            raf = requestAnimationFrame(loop);
        } else if (glowKey && now >= glowUntil) {
            glowKey = null;
            drawWheel(now);
            closeBtn.style.display = 'inline-block';
        } else if (spinning) {
            raf = requestAnimationFrame(loop);
        }
    }

    drawWheel(performance.now());

    function onDown(e) {
        if (spinning || glowKey) return;
        const ev = e.touches ? e.touches[0] : e;
        drag.active = true;
        drag.lastAngle = pointerAngle(ev.clientX, ev.clientY);
        drag.lastT = performance.now();
        drag.samples = [];
        drag.radiusNorm = pointerRadiusNorm(ev.clientX, ev.clientY);
        canvas.style.cursor = 'grabbing';
        e.preventDefault();
    }

    function onMove(e) {
        if (!drag.active || spinning) return;
        const ev = e.touches ? e.touches[0] : e;
        const ang = pointerAngle(ev.clientX, ev.clientY);
        const t = performance.now();
        let dAng = ang - drag.lastAngle;
        // shortest signed delta, then only apply clockwise (positive) to wheel for live feel; allow small CCW for finger tracking
        while (dAng > Math.PI) dAng -= Math.PI * 2;
        while (dAng < -Math.PI) dAng += Math.PI * 2;

        // live drag: follow finger (both ways) before release
        wheelAngle = core.normalizeAngle(wheelAngle + dAng);
        drag.radiusNorm = pointerRadiusNorm(ev.clientX, ev.clientY);
        const dt = Math.max(1, t - drag.lastT);
        const speed = dAng / (dt / 1000); // rad/s of finger around center
        drag.samples.push({ t, dAng, speed, ang });
        if (drag.samples.length > 8) drag.samples.shift();
        drag.lastAngle = ang;
        drag.lastT = t;
        drawWheel(t);
        e.preventDefault();
    }

    async function onUp(e) {
        if (!drag.active || spinning) return;
        drag.active = false;
        canvas.style.cursor = 'grab';
        e.preventDefault();

        // estimate clockwise tangential speed from recent samples
        const recent = drag.samples.filter((s) => performance.now() - s.t < 120);
        const use = recent.length ? recent : drag.samples.slice(-3);
        let avgRadPerSec = 0;
        if (use.length) {
            avgRadPerSec = use.reduce((s, x) => s + x.speed, 0) / use.length;
        }
        // convert angular finger speed to tangential px/s approx
        const rect = canvas.getBoundingClientRect();
        const maxR = Math.min(rect.width, rect.height) / 2;
        const tangentialSpeed = avgRadPerSec * (maxR * drag.radiusNorm);

        if (!(tangentialSpeed > 8) || !(avgRadPerSec > 0)) {
            tipFlash = performance.now() + 1600;
            drawWheel(performance.now());
            resultEl.textContent = questTx('要順時針轉呀～');
            return;
        }

        spinning = true;
        hint.style.opacity = '0.35';
        resultEl.textContent = questTx('轉動中…');

        const charId = getCharId();
        const username = getUsername();
        const wheelAngle0 = wheelAngle;
        const omega0 = core.omegaFromSwipe({
            tangentialSpeed,
            radiusNorm: drag.radiusNorm,
        });

        let data;
        try {
            const res = await fetch(`${API_BASE}/daily-lottery-spin`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    charId,
                    username,
                    omega0,
                    wheelAngle0,
                    radiusNorm: drag.radiusNorm,
                    tangentialSpeed,
                }),
            });
            data = await res.json().catch(() => ({}));
            if (!res.ok || !data.success) {
                spinning = false;
                hint.style.opacity = '1';
                const msg = questTx(data.message || '抽獎失敗');
                resultEl.textContent = msg;
                if (data.code === 'need_clockwise') tipFlash = performance.now() + 1600;
                if (data.code === 'already_drawn' || data.code === 'water_incomplete' || data.code === 'bag_full') {
                    closeBtn.style.display = 'inline-block';
                }
                drawWheel(performance.now());
                const { addSystemChatMessage } = await import('./chat.js');
                addSystemChatMessage(msg);
                return;
            }
        } catch {
            spinning = false;
            hint.style.opacity = '1';
            resultEl.textContent = questTx('連線失敗，稍後再試');
            closeBtn.style.display = 'inline-block';
            return;
        }

        // animate to server finalAngle over duration
        const startAng = wheelAngle0;
        let target = Number(data.finalAngle);
        // pick representation closest while spinning forward (clockwise = increasing)
        while (target < startAng) target += Math.PI * 2;
        // ensure at least almost the simulated delta
        const minDelta = Number(data.deltaAngle) || 0;
        if (target - startAng < minDelta * 0.98) {
            target = startAng + minDelta;
        }
        const duration = Math.max(0.2, Number(data.duration) || 1) * 1000;
        const t0 = performance.now();

        await new Promise((resolve) => {
            function step(now) {
                const u = Math.min(1, (now - t0) / duration);
                // ease-out matching exponential friction feel
                const eased = 1 - Math.exp(-3.2 * u);
                wheelAngle = startAng + (target - startAng) * eased;
                drawWheel(now);
                if (u < 1) {
                    raf = requestAnimationFrame(step);
                } else {
                    wheelAngle = core.normalizeAngle(target);
                    resolve();
                }
            }
            raf = requestAnimationFrame(step);
        });

        spinning = false;
        glowKey = data.prizeKey;
        glowUntil = performance.now() + 2000;
        const label = questTx(`叮！恭喜你抽中【${data.rewardLabel}】！`);
        resultEl.textContent = label;
        applyGold(data.gold);
        await syncInventoryCache(username);
        try {
            const { addSystemChatMessage } = await import('./chat.js');
            addSystemChatMessage(label);
        } catch { /* ignore */ }

        showBubble(npc, label);
        raf = requestAnimationFrame(loop);
    }

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay && closeBtn.style.display !== 'none') {
            removeOverlay();
            endNpcTalk(npc);
        }
    });
}

export async function handleDailyLotteryClick(npc) {
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) {
        showBubble(npc, '請先登入角色');
        return;
    }

    try {
        await ensureCore();
    } catch {
        showBubble(npc, '轉盤載入失敗');
        return;
    }

    let status;
    try {
        status = await fetchStatus(charId, username);
    } catch {
        showBubble(npc, '讀取資料失敗，稍後再試');
        return;
    }

    if (!status?.success) {
        showBubble(npc, status?.message || '讀取資料失敗');
        return;
    }

    if (!status.waterComplete) {
        showLines(npc, DIALOGUE.waterIncomplete);
        return;
    }

    if (status.alreadyDrawn) {
        showLines(npc, DIALOGUE.alreadyDrawn);
        return;
    }

    showLines(npc, DIALOGUE.canSpin, () => {
        openLotteryWheel(npc);
    });
}
