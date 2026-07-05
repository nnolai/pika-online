// sky.js — BUILD: 20260705_12_PRESETS_PERF_OPTIMIZED

/** boot 時校驗；月相滿月閾值 0.985 = rev 2 */
export const SKY_REVISION = 2;

const SUNRISE_MIN = 6 * 60 + 30;   // 06:30 日出（東/右）
const SUNSET_MIN  = 18 * 60 + 30;  // 18:30 日落（西/左）
const DAWN_START  = 5 * 60 + 30;   // 05:30 黎明
const DUSK_END    = 19 * 60 + 30;  // 19:30 入夜
const DAY_START   = SUNRISE_MIN;
const DAY_END     = 17 * 60;       // 17:00 開始偏黃

// 💡 拍檔智能分流開關：自動偵測流動端，用於效能與特效的智能降級
const IS_MOBILE = /Android|iPhone|iPad/i.test(navigator.userAgent);

// 農曆初一日期（香港時區，2024–2028）
const LUNAR_NEW_MOONS = [
    '2024-01-11', '2024-02-10', '2024-03-10', '2024-04-09', '2024-05-08',
    '2024-06-06', '2024-07-06', '2024-08-04', '2024-09-03', '2024-10-03',
    '2024-11-01', '2024-12-01', '2024-12-31',
    '2025-01-29', '2025-02-28', '2025-03-29', '2025-04-28', '2025-05-27',
    '2025-06-25', '2025-07-25', '2025-08-23', '2025-09-22', '2025-10-21',
    '2025-11-20', '2025-12-20',
    '2026-01-19', '2026-02-17', '2026-03-19', '2026-04-17', '2026-05-17',
    '2026-06-15', '2026-07-14', '2026-08-13', '2026-09-11', '2026-10-11',
    '2026-11-09', '2026-12-09',
    '2027-01-07', '2027-02-06', '2027-03-08', '2027-04-06', '2027-05-06',
    '2027-06-04', '2027-07-04', '2027-08-02', '2027-09-01', '2027-10-01',
    '2027-10-30', '2027-11-29', '2027-12-29',
    '2028-01-27', '2028-02-26', '2028-03-27', '2028-04-25', '2028-05-25',
    '2028-06-23', '2028-07-23', '2028-08-21', '2028-09-20', '2028-10-19',
    '2028-11-18', '2028-12-17',
];

const STAR_SEED = [
    0.12, 0.08, 0.22, 0.35, 0.41, 0.55, 0.63, 0.71, 0.78, 0.85,
    0.18, 0.28, 0.48, 0.52, 0.67, 0.73, 0.88, 0.92, 0.05, 0.15,
    0.25, 0.38, 0.45, 0.58, 0.62, 0.75, 0.82, 0.95, 0.31, 0.44,
    0.57, 0.69, 0.03, 0.19, 0.33, 0.46, 0.59, 0.72, 0.86, 0.97,
];

function parseColor(c) {
    if (c.startsWith('rgb')) {
        const m = c.match(/\d+/g);
        return [+m[0], +m[1], +m[2]];
    }
    const h = c.replace('#', '');
    return [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16),
    ];
}

function clampByte(v) { return Math.max(0, Math.min(255, Math.round(v))); }
// 修正拼寫錯誤：將 dateSeed 的傳入參數微調確保相容
function dateSeed(hk) { return (hk.year || 2026) * 10000 + (hk.month || 7) * 100 + (hk.day || 5); }

function seededRand(seed, n) {
    const x = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453123;
    return x - Math.floor(x);
}

function tintNightColor(hex, seed, slot) {
    const [r, g, b] = parseColor(hex);
    const dr = (seededRand(seed, slot) - 0.5) * 16;
    const dg = (seededRand(seed, slot + 7) - 0.5) * 12;
    const db = (seededRand(seed, slot + 13) - 0.5) * 20;
    return `rgb(${clampByte(r + dr)},${clampByte(g + dg)},${clampByte(b + db)})`;
}

function buildNightSkyGradient(ctx, horizon, hk) {
    const seed = dateSeed(hk);
    const grad = ctx.createLinearGradient(0, 0, 0, horizon);
    grad.addColorStop(0, tintNightColor('#030510', seed, 1));
    grad.addColorStop(0.10, tintNightColor('#070c1e', seed, 2));
    grad.addColorStop(0.26, tintNightColor('#0c142c', seed, 3));
    grad.addColorStop(0.42, tintNightColor('#121c38', seed, 4));
    grad.addColorStop(0.56, tintNightColor('#182444', seed, 5));
    grad.addColorStop(0.68, tintNightColor('#1a2848', seed, 6));
    grad.addColorStop(1, tintNightColor('#0e1628', seed, 7));
    return grad;
}

function lerpColor(a, b, t) {
    const ca = parseColor(a); const cb = parseColor(b);
    return `rgb(${Math.round(ca[0] + (cb[0] - ca[0]) * t)},${Math.round(ca[1] + (cb[1] - ca[1]) * t)},${Math.round(ca[2] + (cb[2] - ca[2]) * t)})`;
}

function getHKTimeParts() {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Hong_Kong', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).formatToParts(new Date());
    const get = (type) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
    return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute'), second: get('second') };
}

function hkDateKey(t) { return `${t.year}-${String(t.month).padStart(2, '0')}-${String(t.day).padStart(2, '0')}`; }
function daysBetween(a, b) {
    const da = new Date(a + 'T12:00:00+08:00'); const db = new Date(b + 'T12:00:00+08:00');
    return Math.round((db - da) / 86400000);
}

export function getLunarDay(hkParts) {
    const key = hkDateKey(hkParts); let idx = 0;
    for (let i = 0; i < LUNAR_NEW_MOONS.length; i++) {
        if (LUNAR_NEW_MOONS[i] <= key) idx = i; else break;
    }
    const latest = LUNAR_NEW_MOONS[idx]; let day = daysBetween(latest, key) + 1;
    const next = LUNAR_NEW_MOONS[idx + 1];
    if (next) { const monthLen = daysBetween(latest, next); if (day > monthLen) day = monthLen; }
    return Math.max(1, day);
}

function getMoonIllumination(lunarDay) {
    const age = Math.max(0, lunarDay - 1);
    return (1 - Math.cos((2 * Math.PI * age) / 29.530588853)) / 2;
}

function getTotalMinutes(t) { return t.hour * 60 + t.minute + t.second / 60; }

function getSkyColors(totalMin) {
    const NIGHT_TOP = '#060818'; const NIGHT_BOT = '#0f1830';
    const DAWN_TOP = '#1a1040';   const DAWN_BOT = '#ff8c42';
    const DAY_TOP = '#1e6fd9';    const DAY_BOT = '#87ceeb';
    const GOLD_TOP = '#3a8fd9';   const GOLD_BOT = '#ffb347';
    const DUSK_TOP = '#ff4500';   const DUSK_BOT = '#2a1535';

    let top, bot;
    if (totalMin < DAWN_START || totalMin >= DUSK_END) { top = NIGHT_TOP; bot = NIGHT_BOT; }
    else if (totalMin < DAY_START) {
        const t = (totalMin - DAWN_START) / (DAY_START - DAWN_START);
        top = lerpColor(NIGHT_TOP, DAWN_TOP, t); bot = lerpColor(NIGHT_BOT, DAWN_BOT, t);
    } else if (totalMin < DAY_END) {
        const t = Math.min(1, (totalMin - DAY_START) / 60);
        top = lerpColor(DAWN_TOP, DAY_TOP, t * 0.5 + 0.5); bot = lerpColor(DAWN_BOT, DAY_BOT, t * 0.5 + 0.5);
    } else if (totalMin < SUNSET_MIN) {
        const t = (totalMin - DAY_END) / (SUNSET_MIN - DAY_END);
        top = lerpColor(DAY_TOP, GOLD_TOP, t); bot = lerpColor(DAY_BOT, GOLD_BOT, t);
    } else if (totalMin < DUSK_END) {
        const t = (totalMin - SUNSET_MIN) / (DUSK_END - SUNSET_MIN);
        top = lerpColor(GOLD_TOP, DUSK_TOP, t); bot = lerpColor(GOLD_BOT, DUSK_BOT, t);
        if (t > 0.5) { top = lerpColor(DUSK_TOP, NIGHT_TOP, (t - 0.5) * 2); bot = lerpColor(DUSK_BOT, NIGHT_BOT, (t - 0.5) * 2); }
    } else { top = NIGHT_TOP; bot = NIGHT_BOT; }
    return { top, bot };
}

function isNight(totalMin) { return totalMin < DAWN_START || totalMin >= DUSK_END; }
// 晚上可見月亮：日落後至日出前
function isMoonTime(totalMin) { return totalMin >= SUNSET_MIN || totalMin < DAWN_START; }

function getNightProgress(totalMin) {
    const span = (24 * 60 - SUNSET_MIN) + DAWN_START;
    if (totalMin >= SUNSET_MIN) return (totalMin - SUNSET_MIN) / span;
    return (totalMin + (24 * 60 - SUNSET_MIN)) / span;
}

function getDailyWind(hk) {
    const s = dateSeed(hk);
    const dirs = [[1, 0], [0.7, -0.25], [0, -0.35], [-0.7, -0.25], [-1, 0], [-0.7, 0.25], [0, 0.35], [0.7, 0.25]];
    const idx = Math.floor(seededRand(s, 201) * dirs.length);
    const speed = 12 + seededRand(s, 202) * 16; const [dx, dy] = dirs[idx]; const len = Math.hypot(dx, dy) || 1;
    return { vx: (dx / len) * speed, vy: (dy / len) * speed };
}

function wrapCoord(v, span) { return ((v % span) + span) % span; }

function fillWhiteCloud(ctx, alpha = 0.96) {
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = alpha; ctx.fill();
    ctx.strokeStyle = 'rgba(160, 185, 210, 0.35)'; ctx.lineWidth = 1; ctx.stroke();
}

function cloudEllipse(ctx, cx, cy, rx, ry, rot, alpha = 0.9) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(rx, ry); ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2);
    fillWhiteCloud(ctx, alpha); ctx.restore();
}

function drawCloudShape(ctx, shape, scale, alpha = 0.9) {
    ctx.save(); ctx.scale(scale, scale);
    switch (shape % 5) {
        case 0: {
            const puffs = [[0, 0, 16], [-18, 4, 12], [20, 2, 13], [-6, -8, 10], [10, -6, 11]];
            for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); fillWhiteCloud(ctx, alpha); }
            break;
        }
        case 1: { cloudEllipse(ctx, -32, -5, 20, 14, 0, alpha); cloudEllipse(ctx, 34, -4, 22, 13, 0, alpha); cloudEllipse(ctx, 0, 0, 48, 15, 0, alpha); break; }
        case 2: {
            const stack = [[0, 10, 14], [0, -4, 18], [0, -22, 12], [-12, 2, 10], [14, 0, 11]];
            for (const [px, py, pr] of stack) { ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); fillWhiteCloud(ctx, alpha); }
            break;
        }
        case 3: { cloudEllipse(ctx, -20, 0, 22, 8, -0.15, alpha); cloudEllipse(ctx, 8, -3, 16, 7, 0.1, alpha); cloudEllipse(ctx, 28, 2, 14, 6, 0.2, alpha); break; }
        default: { cloudEllipse(ctx, 0, 0, 55, 12, 0, alpha); cloudEllipse(ctx, -25, -4, 16, 10, 0, alpha); cloudEllipse(ctx, 30, -3, 18, 9, 0, alpha); break; }
    }
    ctx.restore();
}

function getSunPosition(totalMin, W, horizon) {
    if (totalMin < SUNRISE_MIN || totalMin > SUNSET_MIN) return null;
    const margin = 0.06; const yBase = horizon * 0.88; const yPeak = horizon * 0.10;
    if (totalMin <= 12 * 60) {
        const t = (totalMin - SUNRISE_MIN) / (12 * 60 - SUNRISE_MIN);
        return { x: W * (1 - margin) + (W * 0.5 - W * (1 - margin)) * t, y: yBase - (yBase - yPeak) * Math.sin(t * Math.PI / 2) };
    }
    const t = (totalMin - 12 * 60) / (SUNSET_MIN - 12 * 60);
    return { x: W * 0.5 + (W * margin - W * 0.5) * t, y: yBase - (yBase - yPeak) * Math.cos(t * Math.PI / 2) };
}

function getMoonPosition(totalMin, W, horizon) {
    if (!isMoonTime(totalMin)) return null;
    const progress = getNightProgress(totalMin);
    return { x: W * (0.18 + 0.42 * progress), y: horizon * (0.08 + 0.42 * Math.sin(Math.min(1, progress * 1.6) * Math.PI)) };
}

function drawHorizonHaze(ctx, W, horizon, totalMin) {
    if (isNight(totalMin)) return;
    const hazeTop = horizon * 0.62; const haze = ctx.createLinearGradient(0, hazeTop, 0, horizon);
    haze.addColorStop(0, 'rgba(0,0,0,0)');
    if (totalMin >= SUNSET_MIN - 45 && totalMin < DUSK_END) { haze.addColorStop(0.5, 'rgba(255,120,60,0.12)'); haze.addColorStop(1, 'rgba(80,50,40,0.35)'); }
    else if (totalMin >= DAWN_START && totalMin < DAY_START) { haze.addColorStop(0.5, 'rgba(255,160,100,0.15)'); haze.addColorStop(1, 'rgba(60,80,50,0.3)'); }
    else { haze.addColorStop(0.55, 'rgba(200,230,255,0.08)'); haze.addColorStop(1, 'rgba(62,102,67,0.28)'); }
    ctx.fillStyle = haze; ctx.fillRect(0, hazeTop, W, horizon - hazeTop);
    ctx.fillStyle = 'rgba(62,102,67,0.32)'; ctx.fillRect(0, horizon - 2, W, 2);
}

function drawStars(ctx, W, horizon, now, hk) {
    const seed = dateSeed(hk); const baseAlpha = 0.78 + seededRand(seed, 50) * 0.2;
    for (let i = 0; i < STAR_SEED.length; i++) {
        const sx = STAR_SEED[i] * W; const sy = (STAR_SEED[(i + 7) % STAR_SEED.length] * 0.85 + 0.02) * horizon;
        const twinkle = 0.45 + 0.55 * Math.sin(now / 700 + i * 2.1); const size = (i % 3 === 0) ? 1.2 : 0.8;
        ctx.fillStyle = `rgba(255,${clampByte(248 + (seededRand(seed, i + 60) - 0.5) * 20)},${clampByte(240 + (seededRand(seed, i + 60) - 0.5) * 30)},${twinkle * baseAlpha})`;
        ctx.fillRect(sx, sy, size, size);
    }
}

function drawSun(ctx, x, y) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 28);
    glow.addColorStop(0, 'rgba(255,240,150,0.95)'); glow.addColorStop(0.35, 'rgba(255,200,80,0.5)'); glow.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff4a8'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
}

function drawSoftPuff(ctx, px, py, r, alpha, dense = false) {
    if (r <= 0 || alpha <= 0.01) return;
    const peak = dense ? alpha * 0.92 : alpha * 0.42; const mid = dense ? alpha * 0.62 : alpha * 0.22;
    const grad = ctx.createRadialGradient(px, py - r * 0.22, r * 0.05, px, py, r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${peak})`); grad.addColorStop(0.38, `rgba(248, 252, 255, ${mid})`);
    grad.addColorStop(0.72, `rgba(230, 242, 255, ${alpha * 0.16})`); grad.addColorStop(1, 'rgba(210, 228, 248, 0)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
}

// ============================================================================
// 🧱 👑 萬能完美還原：正宗 12 種雲朵 Presets 數據池完全歸位！
// ============================================================================
const ALL_CLOUD_PRESETS = [
    [[0, 0, 20, 1], [-22, 5, 15, 0.82], [24, 3, 16, 0.78], [-7, -11, 12, 0.65], [13, -9, 13, 0.7], [-34, -1, 10, 0.48]],
    [[0, 2, 17, 1], [-18, -2, 13, 0.75], [20, -4, 14, 0.8], [8, 8, 11, 0.6], [-10, 10, 10, 0.55]],
    [[-8, 0, 16, 0.9], [12, -3, 18, 1], [30, 2, 13, 0.7], [-28, 4, 11, 0.58], [0, -12, 10, 0.62]],
    [[0, -4, 22, 1], [-16, 6, 14, 0.8], [18, 8, 12, 0.72], [6, -14, 11, 0.68], [28, -6, 9, 0.5]],
    [[-38, 0, 9, 0.55], [-18, -2, 11, 0.72], [0, 0, 13, 0.85], [20, 1, 10, 0.68], [38, 2, 8, 0.5]],
    [[0, 8, 12, 0.7], [0, -6, 16, 0.9], [0, -20, 13, 0.75], [-10, 0, 10, 0.6], [12, 2, 11, 0.65]],
    [[-42, 0, 14, 0.65], [-20, -3, 16, 0.8], [0, 0, 18, 1], [22, -2, 15, 0.78], [42, 2, 12, 0.6]],
    [[-24, 4, 14, 0.85], [0, 0, 20, 1], [26, 5, 13, 0.8], [0, -12, 11, 0.65], [-12, -8, 9, 0.55]],
    [[-15, 0, 10, 0.7], [5, -5, 12, 0.85], [18, 2, 9, 0.6], [30, -3, 8, 0.5], [42, 0, 7, 0.42]],
    [[0, 4, 24, 1], [-20, 8, 16, 0.82], [22, 6, 17, 0.8], [-8, -14, 14, 0.7], [10, -12, 15, 0.72], [-32, 2, 11, 0.55], [34, 0, 12, 0.58]],
    [[-28, -6, 11, 0.65], [-8, 0, 15, 0.88], [14, -4, 13, 0.75], [32, 2, 10, 0.6], [0, 12, 9, 0.5]],
    [[-50, 2, 10, 0.5], [-30, -2, 12, 0.68], [-10, 0, 14, 0.82], [12, -3, 13, 0.78], [32, 1, 11, 0.65], [50, -1, 9, 0.48]],
];

// 💡 智能兩棲配置：電腦端 12 種拉滿；手機流動端過濾出前 5 種輕量級，完美兼顧流暢度與情懷！[cite: 2, 3]
const CLOUD_PRESETS = IS_MOBILE ? ALL_CLOUD_PRESETS.slice(0, 5) : ALL_CLOUD_PRESETS;

function getMap003DailyWind(hk, W) {
    const s = dateSeed(hk); const span = W + 200; const crossSec = 58 + seededRand(s, 203) * 4;
    return { dirX: seededRand(s, 201) < 0.5 ? -1 : 1, dirY: (seededRand(s, 202) - 0.5) * 0.14, basePxPerSec: span / crossSec, span, goLeft: seededRand(s, 201) < 0.5, crossSec };
}

function getMap003CloudCount(seed) {
    const d = seededRand(seed, 299);
    const baseCount = d < 0.12 ? 4 : d < 0.35 ? 6 : d < 0.65 ? 8 : 12;
    // 手機端雲量自動砍半，防止渲染過載[cite: 2]
    return IS_MOBILE ? Math.floor(baseCount * 0.5) : baseCount;
}

function buildMap003CloudSpecs(seed, count) {
    const specs = [];
    for (let i = 0; i < count; i++) {
        specs.push({
            spawnPhase: seededRand(seed, i + 10), ay: seededRand(seed, i + 110), preset: Math.floor(seededRand(seed, i + 210) * CLOUD_PRESETS.length),
            scale: (0.68 + seededRand(seed, i + 310) * 0.62), speedMul: seededRand(seed, i + 400) < 0.5 ? 0.25 : 0.55, alphaJitter: seededRand(seed, i + 510), bobPhase: seededRand(seed, i + 610) * Math.PI * 2, thick: seededRand(seed, i + 710) < 0.18,
        });
    }
    return specs;
}

export function drawMap003CloudsInSky(ctx, W, skyExtent, skyLine, now = performance.now(), totalMin = null) {
    if (!ctx || W <= 0) return 0;
    const hk = getHKTimeParts(); const seed = dateSeed(hk); const wind = getMap003DailyWind(hk, W);
    const baseAlpha = isNight(totalMin ?? getTotalMinutes(hk)) ? 0.38 : 0.62;

    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true;
    const count = getMap003CloudCount(seed); const clouds = buildMap003CloudSpecs(seed, count);

    for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i]; const tSec = now / 1000; const travel = wind.basePxPerSec * c.speedMul * tSec;
        const cx = wrapCoord(c.spawnPhase * wind.span + wind.dirX * travel, wind.span);
        const top = 6; const bottom = Math.min(skyExtent * 0.62, skyLine + 10);
        const cy = Math.max(top, Math.min(top + c.ay * (bottom - top) + wind.dirY * travel + Math.sin(now / 2400 + c.bobPhase) * 2.5, bottom));

        const puffs = CLOUD_PRESETS[c.preset % CLOUD_PRESETS.length];
        const alpha = Math.min((baseAlpha + c.alphaJitter * 0.14) + (c.thick ? 0.22 : 0), 0.94);
        
        ctx.save();
        for (const [dx, dy, r, weight] of puffs) {
            drawSoftPuff(ctx, cx + dx * c.scale, cy + dy * c.scale, r * c.scale, alpha * weight, c.thick);
        }
        ctx.restore();
    }
    return count;
}

function drawMoonBody(ctx, x, y, r, lunarDay, waxing) {
    const illum = getMoonIllumination(lunarDay); if (illum < 0.015) return;
    if (illum > 0.985) {
        ctx.save();
        if (!IS_MOBILE) { ctx.shadowColor = 'rgba(255,252,235,0.22)'; ctx.shadowBlur = 4; } // 💡 手機端不開啟 shadowBlur[cite: 2]
        ctx.fillStyle = '#f0ead8'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return;
    }
    const shift = r * 2 * illum; const ix = waxing ? x - shift : x + shift; const litCx = waxing ? x + r * 0.42 : x - r * 0.42;
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = ctx.createRadialGradient(litCx, y - 1, 0, litCx, y, r * 0.48);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.arc(ix, y, r * 0.97, 0, Math.PI * 2, true); ctx.fill('evenodd');
    ctx.restore();
}

function drawMoon(ctx, x, y, lunarDay) { if (lunarDay <= 1) return; drawMoonBody(ctx, x, y, 11, lunarDay, lunarDay <= 15); }

export function drawDynamicSky(ctx, W, horizon, now = performance.now()) {
    const hk = getHKTimeParts(); const totalMin = getTotalMinutes(hk); const { top, bot } = getSkyColors(totalMin);
    const grad = isNight(totalMin) ? buildNightSkyGradient(ctx, horizon, hk) : ctx.createLinearGradient(0, 0, 0, horizon);
    if (!isNight(totalMin)) { grad.addColorStop(0, top); grad.addColorStop(0.34, bot); grad.addColorStop(1, bot); }
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, horizon);

    drawHorizonHaze(ctx, W, horizon, totalMin);
    if (isNight(totalMin) || totalMin >= SUNSET_MIN - 30 || totalMin <= DAWN_START + 30) drawStars(ctx, W, horizon, now, hk);
    if (isMoonTime(totalMin)) { const mPos = getMoonPosition(totalMin, W, horizon); if (mPos) drawMoon(ctx, mPos.x, mPos.y, getLunarDay(hk)); }
    if (!isNight(totalMin)) { const sun = getSunPosition(totalMin, W, horizon); if (sun) drawSun(ctx, sun.x, sun.y); }
    
    drawMap003CloudsInSky(ctx, W, horizon, 95, now, totalMin);
}

export function drawSimpleMap003Clouds(ctx, W, skyH, now = performance.now()) { return drawMap003CloudsInSky(ctx, W, skyH, Math.min(skyH, 100), now, getTotalMinutes(getHKTimeParts())); }
export function drawSkyClouds(ctx, W, skyH, now = performance.now()) { return { ok: true, puffs: drawSimpleMap003Clouds(ctx, W, skyH, now) }; }