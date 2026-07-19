// sky.js — BUILD:20260621g

/** boot 時校驗；月相滿月閾值 0.985 = rev 2 */
export const SKY_REVISION = 2;

const SUNRISE_MIN = 6 * 60 + 30;   // 06:30 日出（東/右）
const SUNSET_MIN  = 18 * 60 + 30;  // 18:30 日落（西/左）
const DAWN_START  = 5 * 60 + 30;   // 05:30 黎明
const DUSK_END    = 19 * 60 + 30;  // 19:30 入夜
const DAY_START   = SUNRISE_MIN;
const DAY_END     = 17 * 60;       // 17:00 開始偏黃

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

function parseHex(hex) {
    return parseColor(hex);
}

function clampByte(v) {
    return Math.max(0, Math.min(255, Math.round(v)));
}

function dateSeed(hk) {
    return hk.year * 10000 + hk.month * 100 + hk.day;
}

function seededRand(seed, n) {
    const x = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453123;
    return x - Math.floor(x);
}

/** 每晚略異的夜空色（同一晚固定，次日才變） */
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
    // 漸變帶偏上：過渡集中喺天空中上段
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
    const ca = parseColor(a);
    const cb = parseColor(b);
    const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
    const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
    const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
    return `rgb(${r},${g},${bl})`;
}

function getHKTimeParts() {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Hong_Kong',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    }).formatToParts(new Date());

    const get = (type) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
    return {
        year: get('year'),
        month: get('month'),
        day: get('day'),
        hour: get('hour'),
        minute: get('minute'),
        second: get('second'),
    };
}

function hkDateKey(t) {
    return `${t.year}-${String(t.month).padStart(2, '0')}-${String(t.day).padStart(2, '0')}`;
}

function daysBetween(a, b) {
    const da = new Date(a + 'T12:00:00+08:00');
    const db = new Date(b + 'T12:00:00+08:00');
    return Math.round((db - da) / 86400000);
}

/** @returns {number} 農曆日 1–30（香港時區，按朔望月初一表） */
export function getLunarDay(hkParts) {
    const key = hkDateKey(hkParts);
    let idx = 0;
    for (let i = 0; i < LUNAR_NEW_MOONS.length; i++) {
        if (LUNAR_NEW_MOONS[i] <= key) idx = i;
        else break;
    }
    const latest = LUNAR_NEW_MOONS[idx];
    let day = daysBetween(latest, key) + 1;
    const next = LUNAR_NEW_MOONS[idx + 1];
    if (next) {
        const monthLen = daysBetween(latest, next);
        if (day > monthLen) day = monthLen;
    }
    return Math.max(1, day);
}

/** 朔望月光面比例 0~1（天文近似，29.53059 天朔望月） */
function getMoonIllumination(lunarDay) {
    const age = Math.max(0, lunarDay - 1);
    return (1 - Math.cos((2 * Math.PI * age) / 29.530588853)) / 2;
}

function getTotalMinutes(t) {
    return t.hour * 60 + t.minute + t.second / 60;
}

function getSkyColors(totalMin) {
    const NIGHT_TOP = '#060818';
    const NIGHT_BOT = '#0f1830';
    const DAWN_TOP = '#1a1040';
    const DAWN_BOT = '#ff8c42';
    const DAY_TOP = '#1e6fd9';
    const DAY_BOT = '#87ceeb';
    const GOLD_TOP = '#3a8fd9';
    const GOLD_BOT = '#ffb347';
    const DUSK_TOP = '#ff4500';
    const DUSK_BOT = '#2a1535';

    let top, bot;

    if (totalMin < DAWN_START || totalMin >= DUSK_END) {
        top = NIGHT_TOP;
        bot = NIGHT_BOT;
    } else if (totalMin < DAY_START) {
        const t = (totalMin - DAWN_START) / (DAY_START - DAWN_START);
        top = lerpColor(NIGHT_TOP, DAWN_TOP, t);
        bot = lerpColor(NIGHT_BOT, DAWN_BOT, t);
    } else if (totalMin < DAY_END) {
        const t = Math.min(1, (totalMin - DAY_START) / 60);
        top = lerpColor(DAWN_TOP, DAY_TOP, t * 0.5 + 0.5);
        bot = lerpColor(DAWN_BOT, DAY_BOT, t * 0.5 + 0.5);
    } else if (totalMin < SUNSET_MIN) {
        const t = (totalMin - DAY_END) / (SUNSET_MIN - DAY_END);
        top = lerpColor(DAY_TOP, GOLD_TOP, t);
        bot = lerpColor(DAY_BOT, GOLD_BOT, t);
    } else if (totalMin < DUSK_END) {
        const t = (totalMin - SUNSET_MIN) / (DUSK_END - SUNSET_MIN);
        top = lerpColor(GOLD_TOP, DUSK_TOP, t);
        bot = lerpColor(GOLD_BOT, DUSK_BOT, t);
        if (t > 0.5) {
            top = lerpColor(DUSK_TOP, NIGHT_TOP, (t - 0.5) * 2);
            bot = lerpColor(DUSK_BOT, NIGHT_BOT, (t - 0.5) * 2);
        }
    } else {
        top = NIGHT_TOP;
        bot = NIGHT_BOT;
    }

    return { top, bot };
}

function isNight(totalMin) {
    return totalMin < DAWN_START || totalMin >= DUSK_END;
}

/** 晚上可見月亮：日落後至日出前 */
function isMoonTime(totalMin) {
    return totalMin >= SUNSET_MIN || totalMin < DAWN_START;
}

function getNightProgress(totalMin) {
    const span = (24 * 60 - SUNSET_MIN) + DAWN_START;
    if (totalMin >= SUNSET_MIN) {
        return (totalMin - SUNSET_MIN) / span;
    }
    return (totalMin + (24 * 60 - SUNSET_MIN)) / span;
}

const NOON_MIN = 12 * 60;

const CLOUD_COUNT = 16;

/** 每日一轉風向（同一日內固定，次日換向） */
function getDailyWind(hk) {
    const s = dateSeed(hk);
    const dirs = [
        [1, 0], [0.7, -0.25], [0, -0.35], [-0.7, -0.25],
        [-1, 0], [-0.7, 0.25], [0, 0.35], [0.7, 0.25],
    ];
    const idx = Math.floor(seededRand(s, 201) * dirs.length);
    const speed = 12 + seededRand(s, 202) * 16;
    const [dx, dy] = dirs[idx];
    const len = Math.hypot(dx, dy) || 1;
    return { vx: (dx / len) * speed, vy: (dy / len) * speed };
}

function wrapCoord(v, span) {
    return ((v % span) + span) % span;
}

function fillWhiteCloud(ctx, alpha = 0.96) {
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = alpha;
    ctx.fill();
    ctx.strokeStyle = 'rgba(160, 185, 210, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
}

/** 用 arc 畫橢圓（兼容性更好） */
function cloudEllipse(ctx, cx, cy, rx, ry, rot, alpha = 0.9) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(rx, ry);
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    fillWhiteCloud(ctx, alpha);
    ctx.restore();
}

/** 5 種雲形：0蓬鬆 1長帶 2高塔 3碎絮 4扁層 */
function drawCloudShape(ctx, shape, scale, alpha = 0.9) {
    ctx.save();
    ctx.scale(scale, scale);

    switch (shape % 5) {
        case 0: {
            const puffs = [[0, 0, 16], [-18, 4, 12], [20, 2, 13], [-6, -8, 10], [10, -6, 11]];
            for (const [px, py, pr] of puffs) {
                ctx.beginPath();
                ctx.arc(px, py, pr, 0, Math.PI * 2);
                fillWhiteCloud(ctx, alpha);
            }
            break;
        }
        case 1: {
            cloudEllipse(ctx, 0, 0, 48, 15, 0, alpha);
            cloudEllipse(ctx, -32, -5, 20, 14, 0, alpha);
            cloudEllipse(ctx, 34, -4, 22, 13, 0, alpha);
            break;
        }
        case 2: {
            const stack = [[0, 10, 14], [0, -4, 18], [0, -22, 12], [-12, 2, 10], [14, 0, 11]];
            for (const [px, py, pr] of stack) {
                ctx.beginPath();
                ctx.arc(px, py, pr, 0, Math.PI * 2);
                fillWhiteCloud(ctx, alpha);
            }
            break;
        }
        case 3: {
            cloudEllipse(ctx, -20, 0, 22, 8, -0.15, alpha);
            cloudEllipse(ctx, 8, -3, 16, 7, 0.1, alpha);
            cloudEllipse(ctx, 28, 2, 14, 6, 0.2, alpha);
            break;
        }
        default: {
            cloudEllipse(ctx, 0, 0, 55, 12, 0, alpha);
            cloudEllipse(ctx, -25, -4, 16, 10, 0, alpha);
            cloudEllipse(ctx, 30, -3, 18, 9, 0, alpha);
            break;
        }
    }
    ctx.restore();
}

function drawClouds(ctx, W, skyH, hk, now, nightDim = 1) {
    const seed = dateSeed(hk);
    const wind = getDailyWind(hk);
    const daySec = hk.hour * 3600 + hk.minute * 60 + hk.second + (now % 1000) / 1000;
    const cloudZone = skyH * 0.46;
    const span = W + 100;

    const anchors = [
        [0.1, 0.15, 0], [0.35, 0.25, 1], [0.6, 0.12, 2], [0.8, 0.3, 3],
        [0.2, 0.35, 4], [0.5, 0.2, 0], [0.75, 0.18, 1], [0.45, 0.32, 2],
    ];

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';

    for (let i = 0; i < anchors.length; i++) {
        const [ax, ay, shape] = anchors[i];
        const scale = 0.9 + seededRand(seed, i + 20) * 0.6;
        const layerAlpha = Math.min(1, (0.94 + seededRand(seed, i + 50) * 0.06) * nightDim);
        const baseX = ax * span;
        const baseY = 16 + ay * cloudZone;
        const x = wrapCoord(baseX + wind.vx * daySec * 0.08, span);
        const y = baseY + wind.vy * daySec * 0.008;
        ctx.save();
        ctx.translate(x, y);
        drawCloudShape(ctx, shape, scale, layerAlpha);
        ctx.restore();
    }
    ctx.restore();
}

function getSunPosition(totalMin, W, horizon) {
    if (totalMin < SUNRISE_MIN || totalMin > SUNSET_MIN) return null;

    const margin = 0.06;
    const yBase = horizon * 0.88;
    const yPeak = horizon * 0.10;

    if (totalMin <= NOON_MIN) {
        const t = (totalMin - SUNRISE_MIN) / (NOON_MIN - SUNRISE_MIN);
        const x = W * (1 - margin) + (W * 0.5 - W * (1 - margin)) * t;
        const p = Math.sin(t * Math.PI / 2);
        return { x, y: yBase - (yBase - yPeak) * p };
    }

    const t = (totalMin - NOON_MIN) / (SUNSET_MIN - NOON_MIN);
    const x = W * 0.5 + (W * margin - W * 0.5) * t;
    const p = Math.cos(t * Math.PI / 2);
    return { x, y: yBase - (yBase - yPeak) * p };
}

function getMoonPosition(totalMin, W, horizon) {
    if (!isMoonTime(totalMin)) return null;

    const progress = getNightProgress(totalMin);
    // 娥眉月／上弦後：日落後偏向西方（畫面左側）天空
    return {
        x: W * (0.18 + 0.42 * progress),
        y: horizon * (0.08 + 0.42 * Math.sin(Math.min(1, progress * 1.6) * Math.PI)),
    };
}

function drawHorizonHaze(ctx, W, horizon, totalMin) {
    if (isNight(totalMin)) return;

    const hazeTop = horizon * 0.62;
    const haze = ctx.createLinearGradient(0, hazeTop, 0, horizon);
    haze.addColorStop(0, 'rgba(0,0,0,0)');
    if (totalMin >= SUNSET_MIN - 45 && totalMin < DUSK_END) {
        haze.addColorStop(0.5, 'rgba(255,120,60,0.12)');
        haze.addColorStop(1, 'rgba(80,50,40,0.35)');
    } else if (totalMin >= DAWN_START && totalMin < DAY_START) {
        haze.addColorStop(0.5, 'rgba(255,160,100,0.15)');
        haze.addColorStop(1, 'rgba(60,80,50,0.3)');
    } else {
        haze.addColorStop(0.55, 'rgba(200,230,255,0.08)');
        haze.addColorStop(1, 'rgba(62,102,67,0.28)');
    }
    ctx.fillStyle = haze;
    ctx.fillRect(0, hazeTop, W, horizon - hazeTop);

    ctx.fillStyle = 'rgba(62,102,67,0.32)';
    ctx.fillRect(0, horizon - 2, W, 2);
}

function drawStars(ctx, W, horizon, now, hk) {
    const seed = dateSeed(hk);
    const baseAlpha = 0.78 + seededRand(seed, 50) * 0.2;
    for (let i = 0; i < STAR_SEED.length; i++) {
        const sx = STAR_SEED[i] * W;
        const sy = (STAR_SEED[(i + 7) % STAR_SEED.length] * 0.85 + 0.02) * horizon;
        const twinkle = 0.45 + 0.55 * Math.sin(now / 700 + i * 2.1);
        const size = (i % 3 === 0) ? 1.2 : 0.8;
        const starTint = seededRand(seed, i + 60);
        const r = 255;
        const g = clampByte(248 + (starTint - 0.5) * 20);
        const b = clampByte(240 + (starTint - 0.5) * 30);
        ctx.fillStyle = `rgba(${r},${g},${b},${twinkle * baseAlpha})`;
        ctx.fillRect(sx, sy, size, size);
    }
}

function drawSun(ctx, x, y) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 28);
    glow.addColorStop(0, 'rgba(255,240,150,0.95)');
    glow.addColorStop(0.35, 'rgba(255,200,80,0.5)');
    glow.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff4a8';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
}

/** 單粒柔軟雲 puff：中心亮、邊緣透明；dense 用於遮太陽 */
function drawSoftPuff(ctx, px, py, r, alpha, dense = false) {
    if (r <= 0 || alpha <= 0.01) return;
    const peak = dense ? alpha * 0.92 : alpha * 0.72;
    const mid = dense ? alpha * 0.62 : alpha * 0.42;
    const grad = ctx.createRadialGradient(px, py - r * 0.22, r * 0.05, px, py, r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${peak})`);
    grad.addColorStop(0.38, `rgba(248, 252, 255, ${mid})`);
    grad.addColorStop(0.72, `rgba(230, 242, 255, ${alpha * 0.16})`);
    grad.addColorStop(1, 'rgba(210, 228, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
}

/** 雲形 preset：每朵雲用唔同 puff 組合 */
const CLOUD_PRESETS = [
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

/** 每日風向（同一日全部雲同方向，次日換向） */
function getMap003DailyWind(hk, W) {
    const s = dateSeed(hk);
    const goLeft = seededRand(s, 201) < 0.5;
    const dirX = goLeft ? -1 : 1;
    const dirY = (seededRand(s, 202) - 0.5) * 0.14;
    const span = W + 200;
    const crossSec = 58 + seededRand(s, 203) * 4;
    const basePxPerSec = span / crossSec;
    return { dirX, dirY, basePxPerSec, span, goLeft, crossSec };
}

/** 供風車等場景物件同步雲風（東=dirX+1，西=dirX-1） */
export function getMap003WindState(W) {
    const wind = getMap003DailyWind(getHKTimeParts(), W);
    return {
        dirX: wind.dirX,
        dirY: wind.dirY,
        basePxPerSec: wind.basePxPerSec,
        goLeft: wind.goLeft,
        dir: wind.goLeft ? 'left' : 'right',
        crossSec: wind.crossSec,
    };
}

/** 每日雲量：隨機疏密（同一日固定，5～24 朵） */
function getMap003CloudCount(seed) {
    const density = seededRand(seed, 299);
    if (density < 0.12) return 5 + Math.floor(seededRand(seed, 301) * 4);
    if (density < 0.35) return 8 + Math.floor(seededRand(seed, 302) * 5);
    if (density < 0.65) return 12 + Math.floor(seededRand(seed, 303) * 5);
    return 16 + Math.floor(seededRand(seed, 304) * 9);
}

/** 速度倍率：最慢 ~6 分鐘橫越，最快 ~1 分鐘（mul=1.0） */
function getCloudSpeedMul(seed, slot) {
    const r = seededRand(seed, slot + 400);
    if (r < 0.22) return 0.16 + seededRand(seed, slot + 401) * 0.12;
    if (r < 0.50) return 0.30 + seededRand(seed, slot + 402) * 0.18;
    if (r < 0.78) return 0.50 + seededRand(seed, slot + 403) * 0.22;
    return 0.78 + seededRand(seed, slot + 404) * 0.22;
}

/** 雲可低至接近 Mode7 地平線；中心唔貼線，低過部分由地面自然遮住 */
function getMap003CloudVerticalBounds(skyLine, skyExtent) {
    const top = 6;
    const bottom = Math.min(skyExtent * 0.62, skyLine + 10);
    return { top, bottom: Math.max(top + 14, bottom) };
}

function buildMap003CloudSpecs(seed, count) {
    const specs = [];
    for (let i = 0; i < count; i++) {
        const thick = seededRand(seed, i + 710) < 0.30;
        specs.push({
            spawnPhase: seededRand(seed, i + 10),
            ay: seededRand(seed, i + 110),
            preset: Math.floor(seededRand(seed, i + 210) * CLOUD_PRESETS.length),
            scale: (0.68 + seededRand(seed, i + 310) * 0.62) * (thick ? 1.18 : 1),
            speedMul: getCloudSpeedMul(seed, i),
            alphaJitter: seededRand(seed, i + 510),
            bobPhase: seededRand(seed, i + 610) * Math.PI * 2,
            thick,
        });
    }
    return specs;
}

function computeMap003CloudPos(c, wind, now, skyLine, skyExtent) {
    const tSec = now / 1000;
    const pxPerSec = wind.basePxPerSec * c.speedMul;
    const travel = pxPerSec * tSec;
    const cx = wrapCoord(c.spawnPhase * wind.span + wind.dirX * travel, wind.span);
    const { top, bottom } = getMap003CloudVerticalBounds(skyLine, skyExtent);
    const band = bottom - top;
    const baseY = top + c.ay * band;
    const bob = Math.sin(now / 2400 + c.bobPhase) * 2.5;
    const cy = Math.max(top, Math.min(baseY + wind.dirY * travel + bob, bottom));
    return { cx, cy };
}

function drawCloudCluster(ctx, cx, cy, scale = 1, preset = 0, baseAlpha = 0.68, dense = false) {
    const puffs = CLOUD_PRESETS[preset % CLOUD_PRESETS.length];
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (const [dx, dy, r, weight] of puffs) {
        drawSoftPuff(ctx, cx + dx * scale, cy + dy * scale, r * scale, baseAlpha * weight, dense);
    }
    ctx.restore();
}

/**
 * map003 天空雲 — 畫喺 drawDynamicSky 內（同太陽同一 ctx）
 * @param {number} skyLine Mode7 地平線 Y（雲唔超過呢度）
 */
export function drawMap003CloudsInSky(ctx, W, skyExtent, skyLine, now = performance.now(), totalMin = null) {
    if (!ctx || W <= 0) return 0;

    const hk = getHKTimeParts();
    const tMin = totalMin ?? getTotalMinutes(hk);
    const seed = dateSeed(hk);
    const wind = getMap003DailyWind(hk, W);
    const night = isNight(tMin);
    const baseAlpha = night ? 0.38 : 0.62;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = true;

    const cloudCount = getMap003CloudCount(seed);
    const clouds = buildMap003CloudSpecs(seed, cloudCount);
    let count = 0;

    for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        const { cx, cy } = computeMap003CloudPos(c, wind, now, skyLine, skyExtent);

        const isFast = c.speedMul >= 0.78;
        let preset = c.thick ? 9 : c.preset;
        if (isFast && !c.thick) preset = 4;
        const scale = c.scale * (isFast && !c.thick ? 0.82 : 1);
        const alpha = (baseAlpha + c.alphaJitter * 0.14) + (c.thick ? 0.22 : 0);
        drawCloudCluster(ctx, cx, cy, scale, preset, Math.min(alpha, 0.94), c.thick);
        count++;
    }

    if (typeof window !== 'undefined') {
        window.__M003_CLOUD_COUNT = count;
        window.__M003_CLOUD_WIND = {
            dir: wind.goLeft ? 'left' : 'right',
            dirX: wind.dirX,
            dirY: wind.dirY,
            fastCrossSec: wind.crossSec,
            count: cloudCount,
            shapes: CLOUD_PRESETS.length,
        };
    }

    return count;
}

/** @deprecated 保留舊名 */
export function drawSimpleMap003Clouds(ctx, W, skyH, now = performance.now()) {
    const hk = getHKTimeParts();
    return drawMap003CloudsInSky(ctx, W, skyH, Math.min(skyH, 100), now, getTotalMinutes(hk));
}

export function drawSkyClouds(ctx, W, skyH, now = performance.now()) {
    const hk = getHKTimeParts();
    const puffs = drawMap003CloudsInSky(ctx, W, skyH, Math.min(skyH, 100), now, getTotalMinutes(hk));
    if (typeof window !== 'undefined') {
        window.__M003_CLOUD_TIME = getTotalMinutes(hk);
        window.__M003_CLOUD_PUFFS = puffs;
    }
    return { ok: true, puffs };
}

/** 香蕉彎月 + 受光邊微微發光（外圓 clip，唔用 evenodd clip，避免反弧變第二粒月） */
function drawMoonBody(ctx, x, y, r, lunarDay, waxing) {
    const illum = getMoonIllumination(lunarDay);
    if (illum < 0.015) return;

    // 僅農曆十五、十六（照度 ≥ ~0.978）畫滿圓；十七起走月相繪製
    if (illum > 0.985) {
        ctx.save();
        ctx.shadowColor = 'rgba(255,252,235,0.22)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#f0ead8';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
    }

    const shift = r * 2 * illum;
    const ix = waxing ? x - shift : x + shift;
    const litCx = waxing ? x + r * 0.42 : x - r * 0.42;
    const face = ctx.createRadialGradient(litCx, y - 1, 0, litCx, y, r * 0.48);
    face.addColorStop(0, '#fffef4');
    face.addColorStop(1, '#ebe3cc');

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.arc(ix, y, r * 0.97, 0, Math.PI * 2, true);
    ctx.fill('evenodd');

    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(litCx, y, r * 0.1, litCx, y, r * 0.75);
    glow.addColorStop(0, 'rgba(255,252,238,0.14)');
    glow.addColorStop(1, 'rgba(255,252,238,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(ix, y, r * 0.97, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawMoon(ctx, x, y, lunarDay) {
    if (lunarDay <= 1) return;
    drawMoonBody(ctx, x, y, 11, lunarDay, lunarDay <= 15);
}

/**
 * 繪製 map003 動態天空（香港時間）
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} W canvas 闊度
 * @param {number} horizon 地平線 Y
 * @param {number} [now] performance.now() 用於星星閃爍
 */
export function drawDynamicSky(ctx, W, horizon, now = performance.now()) {
    const hk = getHKTimeParts();
    const totalMin = getTotalMinutes(hk);
    const { top, bot } = getSkyColors(totalMin);

    const grad = isNight(totalMin)
        ? buildNightSkyGradient(ctx, horizon, hk)
        : ctx.createLinearGradient(0, 0, 0, horizon);
    if (!isNight(totalMin)) {
        grad.addColorStop(0, top);
        grad.addColorStop(0.34, bot);
        grad.addColorStop(0.58, lerpColor(bot, top, 0.15));
        grad.addColorStop(1, bot);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, horizon);

    drawHorizonHaze(ctx, W, horizon, totalMin);

    const lunarDay = getLunarDay(hk);
    const showStars = isNight(totalMin)
        || totalMin >= SUNSET_MIN - 30
        || totalMin <= DAWN_START + 30;
    if (showStars) {
        drawStars(ctx, W, horizon, now, hk);
    }

    if (isMoonTime(totalMin) && lunarDay > 1) {
        const moonPos = getMoonPosition(totalMin, W, horizon);
        if (moonPos) {
            drawMoon(ctx, moonPos.x, moonPos.y, lunarDay);
        }
    }

    if (!isNight(totalMin)) {
        const sun = getSunPosition(totalMin, W, horizon);
        if (sun) drawSun(ctx, sun.x, sun.y);
    }

    // 雲畫喺太陽之後，可自然遮住太陽
    drawMap003CloudsInSky(ctx, W, horizon, 95, now, totalMin);
}
