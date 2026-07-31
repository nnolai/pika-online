/**
 * 技能粒子特效引擎 — 試演版 v2
 * 主風格：魔力寶貝（元素魔法陣 → 施法 → 爆發）
 * 支援仿 3D：z 高度、地面影、魔法陣透視橢圓（配合 Three.js 戰鬥 2D overlay）
 */

const TAU = Math.PI * 2;
const PERSP_K = 0.58; // z 高度 → 銀幕 Y 偏移（模擬 Three.js 戰場縱深）
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - (1 - t) ** 3;
const easeIn = t => t ** 3;
const easeOutBack = t => {
    const c = 1.70158;
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
}

function lerpColor(c1, c2, t) {
    const a = hexToRgb(c1), b = hexToRgb(c2);
    return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

/** 單顆粒子 */
function makeParticle(cfg) {
    return {
        type: 'dot',
        x: 0, y: 0, vx: 0, vy: 0,
        ax: 0, ay: 0,
        size: 3, sizeEnd: 0,
        rot: 0, vr: 0,
        life: 1, maxLife: 1,
        color: '#fff', colorEnd: null,
        glow: 8, blend: 'lighter',
        shape: 'circle', // circle | square | diamond | streak | ring | beam | slash | text
        trail: false,
        gravity: 0,
        drag: 1,
        pulse: 0,
        text: '',
        width: 0, height: 0,
        angle: 0,
        z: 0, vz: 0, zGravity: 0,
        groundY: null,
        sx: 0, sy: 0, tx: 0, ty: 0, zPeak: 50,
        ...cfg
    };
}

/** Three.js 戰鬥投影：NDC → 特效 canvas 像素（同 BattleRenderer3D.trigger3DAttackParticle） */
export function ndcToScreen(ndcX, ndcY, width, height) {
    return {
        x: (ndcX * 0.5 + 0.5) * width,
        y: (-(ndcY * 0.5) + 0.5) * height
    };
}

/** 特效工廠：每個回傳 { particles, duration, shake, flash } */
const EFFECT_FACTORIES = {};

function reg(id, fn) { EFFECT_FACTORIES[id] = fn; }

function burst(cx, cy, n, fn) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(fn(i, n));
    return out;
}

function ring(cx, cy, r, n, fn) {
    const out = [];
    for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        out.push(fn(a, i, n, cx + Math.cos(a) * r, cy + Math.sin(a) * r));
    }
    return out;
}

function slash(cx, cy, angle, len, color, w = 6) {
    return makeParticle({
        type: 'slash', x: cx, y: cy, angle, life: 0.35, maxLife: 0.35,
        width: len, height: w, color, glow: 14, blend: 'lighter'
    });
}

function shockwave(cx, cy, color, maxR = 120) {
    return makeParticle({
        type: 'ring', x: cx, y: cy, life: 0.55, maxLife: 0.55,
        size: 8, sizeEnd: maxR, color, glow: 6, blend: 'lighter', pulse: 0
    });
}

function beam(cx, cy, angle, len, color, w = 4) {
    return makeParticle({
        type: 'beam', x: cx, y: cy, angle, life: 0.4, maxLife: 0.4,
        width: len, height: w, color, glow: 10, blend: 'lighter'
    });
}

function sparkle(cx, cy, color, spd = 4) {
    const a = rand(0, TAU);
    const s = rand(spd * 0.5, spd);
    return makeParticle({
        x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: rand(0.3, 0.8), maxLife: 0.8,
        size: rand(1.5, 4), sizeEnd: 0,
        color, glow: rand(4, 12), drag: 0.94, gravity: rand(0, 0.15)
    });
}

function orb(cx, cy, color, r = 20) {
    return makeParticle({
        type: 'ring', x: cx, y: cy, life: 0.7, maxLife: 0.7,
        size: r * 0.3, sizeEnd: r, color, glow: 16, blend: 'lighter', pulse: 2
    });
}

// ── 魔力寶貝風格共用元件 ──────────────────────────────────

function mgCtx(cx, cy, ctx) {
    const groundY = ctx?.groundY ?? cy;
    return {
        cx, cy, groundY,
        casterX: ctx?.casterX ?? cx - 130,
        casterY: ctx?.casterY ?? groundY
    };
}

/** 地面魔法陣（施法前搖） */
function magicCircle(cx, groundY, color, r = 48, delay = 0) {
    return [
        makeParticle({
            type: 'magicCircle', x: cx, y: groundY, groundY,
            life: 0.85, maxLife: 0.85, delay,
            size: 4, sizeEnd: r, color, glow: 10, blend: 'lighter', vr: 0.1
        }),
        makeParticle({
            type: 'magicCircle', x: cx, y: groundY, groundY, inner: true,
            life: 0.75, maxLife: 0.75, delay: delay + 0.04,
            size: 3, sizeEnd: r * 0.62, color: '#fff8e0', glow: 5, blend: 'lighter', vr: -0.14
        })
    ];
}

/** 飛行魔法彈（拋物線 z） */
function mgProjectile(sx, sy, tx, ty, color, opts = {}) {
    return makeParticle({
        type: 'projectile', sx, sy, tx, ty, x: sx, y: sy,
        life: opts.dur ?? 0.55, maxLife: opts.dur ?? 0.55,
        delay: opts.delay ?? 0.28, size: opts.size ?? 11,
        color, glow: 14, blend: 'lighter', trail: true,
        zPeak: opts.zPeak ?? 55, groundY: ty, z: 0
    });
}

/** 地面爆發光環 */
function groundBurst(cx, groundY, color, r = 90, delay = 0) {
    return [
        makeParticle({
            type: 'groundRipple', x: cx, y: groundY, groundY,
            life: 0.6, maxLife: 0.6, delay,
            size: 6, sizeEnd: r, color, glow: 4, blend: 'lighter'
        }),
        ...burst(cx, groundY, 16, () => sparkle(cx, groundY, color, 5))
            .map(p => ({ ...p, delay: delay + 0.08, groundY, z: rand(8, 25), vz: rand(-2, -0.5) }))
    ];
}

function mgSpark(cx, cy, color, n = 12, spread = 6) {
    return burst(cx, cy, n, () => {
        const a = rand(0, TAU);
        const s = rand(1, spread);
        return makeParticle({
            x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - rand(0, 2),
            z: rand(5, 30), vz: rand(-1, 1),
            life: rand(0.35, 0.75), maxLife: 0.75,
            size: rand(1.5, 3.5), sizeEnd: 0,
            color, glow: rand(5, 10), drag: 0.93, groundY: cy
        });
    });
}

/** 垂直元素柱（仿 3D 由地面升起） */
function mgPillar(cx, groundY, color, h = 130, delay = 0.22, w = 32) {
    return makeParticle({
        type: 'pillar', x: cx, y: groundY, groundY,
        life: 0.75, maxLife: 0.75, delay,
        height: h, width: w, color, glow: 18, blend: 'lighter', z: 0
    });
}

/** 範圍落彈/隕石 */
function mgFall(cx, groundY, color, opts = {}) {
    const spread = opts.spread ?? 70;
    const n = opts.n ?? 1;
    return burst(cx, groundY, n, (_, i) => makeParticle({
        type: 'meteorFall', x: cx + rand(-spread, spread), y: groundY - rand(140, 220),
        tx: cx + rand(-spread, spread), ty: groundY,
        life: rand(0.45, 0.65), maxLife: 0.65,
        delay: (opts.delay ?? 0.15) + i * (opts.stagger ?? 0.08),
        size: opts.size ?? rand(8, 14), color,
        glow: 12, blend: 'lighter', groundY, zPeak: rand(70, 110)
    }));
}

/** 補血音符 */
function healNotes(cx, cy, n = 10) {
    return burst(cx, cy, n, () => makeParticle({
        type: 'note', x: cx + rand(-30, 30), y: cy + rand(-10, 20),
        vx: rand(-0.8, 0.8), vy: rand(-3.5, -1.5),
        z: rand(10, 40), vz: rand(0.5, 1.5),
        life: rand(0.9, 1.4), maxLife: 1.4,
        size: rand(8, 14), color: rand() > 0.5 ? '#88ffaa' : '#aaffcc',
        glow: 8, groundY: cy, drag: 0.98
    }));
}

/** 狀態泡泡（昏睡/毒） */
function statusBubbles(cx, cy, color, n = 8) {
    return burst(cx, cy - 20, n, () => makeParticle({
        type: 'bubble', x: cx + rand(-35, 35), y: cy + rand(-15, 10),
        vx: rand(-0.4, 0.4), vy: rand(-1.2, -0.3),
        z: rand(15, 45), vz: rand(0.3, 0.8),
        life: rand(1, 1.6), maxLife: 1.6,
        size: rand(6, 12), color, glow: 6, groundY: cy, drag: 0.99
    }));
}

/** 四芒星命中（魔力寶貝經典） */
function hitStar(cx, cy, color, delay = 0) {
    return makeParticle({
        type: 'star', x: cx, y: cy, groundY: cy,
        life: 0.45, maxLife: 0.45, delay,
        size: 8, sizeEnd: 28, color: color || '#ffffff', glow: 16, blend: 'lighter', z: 20
    });
}

// ── 豐富色彩調色盤 & 全體大魔法元件 ────────────────────────

const PAL = {
    inferno: ['#ff0022', '#ff3300', '#ff7700', '#ffbb00', '#ffff55', '#ffffff'],
    frost: ['#001133', '#003388', '#1177dd', '#55bbff', '#aaeeff', '#ffffff'],
    thunder: ['#110033', '#330099', '#6633ff', '#aa88ff', '#eeddff', '#ffffff'],
    holy: ['#ff8800', '#ffcc22', '#ffff88', '#ffffff', '#ffeebb'],
    dark: ['#0a0015', '#330055', '#7700aa', '#cc44ff', '#ff88dd'],
    prism: ['#ff0055', '#ff6600', '#ffee00', '#33ff99', '#00bbff', '#8855ff', '#ff44cc'],
    nature: ['#226633', '#44aa55', '#88ff88', '#ccffaa', '#ffffcc']
};

function pickPal(key) {
    const arr = PAL[key] || PAL.prism;
    return arr[randInt(0, arr.length - 1)];
}

function megaCircles(cx, gy, colors, r = 110, delay = 0) {
    return colors.flatMap((c, i) => magicCircle(cx, gy, c, r - i * 12, delay + i * 0.07));
}

function fieldPoints(cx, gy, spreadW, spreadH, n) {
    return Array.from({ length: n }, () => ({
        x: cx + rand(-spreadW, spreadW),
        y: gy + rand(-spreadH, spreadH)
    }));
}

function rainbowSparks(cx, cy, gy, n, spread = 10, delay = 0) {
    return burst(cx, cy, n, () => {
        const a = rand(0, TAU);
        const s = rand(2, spread);
        const c1 = pickPal('prism');
        return makeParticle({
            x: cx + rand(-50, 50), y: cy + rand(-40, 40),
            vx: Math.cos(a) * s, vy: Math.sin(a) * s - rand(0, 4),
            z: rand(20, 100), vz: rand(-3, 3),
            life: rand(0.6, 1.4), maxLife: 1.4,
            size: rand(2, 7), sizeEnd: 0,
            color: c1, colorEnd: pickPal('prism'),
            glow: rand(10, 22), blend: 'lighter', trail: true, groundY: gy,
            delay: delay + rand(0, 0.25)
        });
    });
}

function novaBurst(cx, cy, gy, color, color2, maxR, delay = 0) {
    return makeParticle({
        type: 'nova', x: cx, y: cy - 15, groundY: gy,
        life: 0.9, maxLife: 0.9, delay,
        size: 15, sizeEnd: maxR, color, color2: color2 || '#ffffff',
        glow: 28, blend: 'lighter', z: 45
    });
}

function auroraVeil(cx, gy, colors, w, delay = 0) {
    return colors.map((c, i) => makeParticle({
        type: 'aurora', x: cx, y: gy - 90 - i * 25, groundY: gy,
        life: 1.3, maxLife: 1.3, delay: delay + i * 0.09,
        width: w, height: 70, color: c, color2: colors[(i + 1) % colors.length],
        glow: 18, blend: 'lighter', z: 50 + i * 18, vr: rand(-0.05, 0.05)
    }));
}

function laserRain(pts, color, delay, height = 170) {
    return pts.map((pt, i) => makeParticle({
        type: 'beam', x: pt.x, y: pt.y - height, groundY: pt.y,
        angle: Math.PI / 2, life: 0.4, maxLife: 0.4,
        delay: delay + i * rand(0.02, 0.06),
        width: rand(100, 150), height: rand(5, 12),
        color: Array.isArray(color) ? color[i % color.length] : color,
        glow: 16, blend: 'lighter', z: rand(55, 90)
    }));
}

function prismFan(cx, cy, gy, n, delay = 0) {
    return Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + ((i / (n - 1)) - 0.5) * Math.PI * 0.85;
        return makeParticle({
            type: 'beam', x: cx, y: cy - 30, angle: a,
            life: 0.55, maxLife: 0.55, delay: delay + i * 0.025,
            width: rand(110, 180), height: rand(7, 14),
            color: PAL.prism[i % PAL.prism.length],
            glow: 20, blend: 'lighter', z: 40, groundY: gy
        });
    });
}

function megaRipples(cx, gy, colors, maxR, delay = 0) {
    return colors.map((c, i) => makeParticle({
        type: 'groundRipple', x: cx, y: gy, groundY: gy,
        life: 1, maxLife: 1, delay: delay + i * 0.11,
        size: 20, sizeEnd: maxR - i * 18, color: c, glow: 8, blend: 'lighter'
    }));
}

function fieldPillars(pts, color, delay, hRange = [100, 170]) {
    return pts.map((pt, i) => mgPillar(
        pt.x, pt.y, Array.isArray(color) ? color[i % color.length] : color,
        rand(hRange[0], hRange[1]), delay + i * rand(0.03, 0.08), rand(24, 42)
    ));
}

function fieldMeteors(cx, gy, spread, n, colors, delay) {
    return burst(cx, gy, n, (_, i) => {
        const tx = cx + rand(-spread, spread);
        return makeParticle({
            type: 'meteorFall', x: tx, y: gy - rand(180, 280),
            tx, ty: gy + rand(-15, 15),
            life: rand(0.5, 0.75), maxLife: 0.75,
            delay: delay + i * rand(0.04, 0.12),
            size: rand(10, 20), color: Array.isArray(colors) ? colors[i % colors.length] : colors,
            glow: 18, blend: 'lighter', groundY: gy, zPeak: rand(90, 140), trail: true
        });
    });
}

function fieldStars(pts, delay) {
    return pts.map((pt, i) => hitStar(pt.x, pt.y - 12, pickPal('prism'), delay + i * 0.05));
}

function chromaticCore(cx, cy, gy, delay = 0) {
    return makeParticle({
        type: 'chromatic', x: cx, y: cy - 25, groundY: gy,
        life: 1.1, maxLife: 1.1, delay,
        size: 20, sizeEnd: 55, colors: PAL.prism,
        glow: 30, blend: 'lighter', z: 60, pulse: 4
    });
}

// ═══════════════════════════════════════════════════════════
// 魔力寶貝 — 元素魔法（主系列）
// ═══════════════════════════════════════════════════════════

reg('ml_fire_bolt', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.casterX, m.casterY, '#ff8844', 38, 0),
            mgProjectile(m.casterX, m.casterY - 30, m.cx, m.cy - 15, '#ff6622', { delay: 0.2, color2: '#ffcc00' }),
            hitStar(m.cx, m.cy - 10, '#ff4400', 0.55),
            ...mgSpark(m.cx, m.cy, '#ffaa44', 18, 7).map(p => ({ ...p, delay: 0.55 }))
        ],
        duration: 1200, shake: 5, flash: 0.15
    };
});

reg('ml_fire_ball', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ff5522', 52, 0),
            mgProjectile(m.casterX, m.casterY - 40, m.cx, m.cy - 20, '#ff3300', { delay: 0.35, size: 16, zPeak: 65 }),
            ...groundBurst(m.cx, m.groundY, '#ff6600', 100, 0.7),
            hitStar(m.cx, m.cy - 15, '#ffcc00', 0.72)
        ],
        duration: 1400, shake: 10, flash: 0.25
    };
});

reg('ml_mega_flame', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ff4400', 65, 0),
            ...magicCircle(m.cx, m.groundY, '#ffaa00', 45, 0.08),
            mgPillar(m.cx, m.groundY, '#ff5500', 160, 0.3, 45),
            ...burst(m.cx, m.groundY, 40, () => sparkle(m.cx, m.groundY, rand() > 0.5 ? '#ff8800' : '#ffcc44', 9))
                .map(p => ({ ...p, delay: 0.35, z: rand(20, 60), groundY: m.groundY })),
            ...groundBurst(m.cx, m.groundY, '#ff2200', 120, 0.45)
        ],
        duration: 1600, shake: 12, flash: 0.35
    };
});

reg('ml_hell_inferno', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#aa2200', 75, 0),
            ...Array.from({ length: 5 }, (_, i) => mgPillar(m.cx + rand(-35, 35), m.groundY, '#ff4400', rand(100, 150), 0.2 + i * 0.07, rand(22, 36))),
            ...burst(m.cx, m.groundY, 55, () => makeParticle({
                x: m.cx + rand(-50, 50), y: m.groundY + rand(-20, 20),
                vx: rand(-2, 2), vy: rand(-6, -2), z: rand(10, 50),
                life: rand(0.5, 1), maxLife: 1, size: rand(4, 9),
                color: rand() > 0.5 ? '#ff2200' : '#ff8800', glow: 10, groundY: m.groundY
            })),
            ...groundBurst(m.cx, m.groundY, '#ff0000', 130, 0.5)
        ],
        duration: 1800, shake: 16, flash: 0.4
    };
});

reg('ml_explosion', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ffcc00', 58, 0),
            makeParticle({ type: 'star', x: m.cx, y: m.cy - 20, groundY: m.groundY, life: 0.5, maxLife: 0.5, delay: 0.25, size: 20, sizeEnd: 80, color: '#ffff88', glow: 20, blend: 'lighter', z: 30 }),
            ...groundBurst(m.cx, m.groundY, '#ff8800', 110, 0.35),
            ...burst(m.cx, m.cy, 35, () => sparkle(m.cx, m.cy, '#ffffff', 11)).map(p => ({ ...p, delay: 0.3, z: rand(15, 45), groundY: m.groundY }))
        ],
        duration: 1300, shake: 14, flash: 0.45
    };
});

reg('ml_ice_bolt', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.casterX, m.casterY, '#88ddff', 38, 0),
            mgProjectile(m.casterX, m.casterY - 25, m.cx, m.cy - 10, '#aaeeff', { delay: 0.22, size: 10, zPeak: 45 }),
            hitStar(m.cx, m.cy - 8, '#ccffff', 0.52),
            ...burst(m.cx, m.cy, 14, () => makeParticle({
                x: m.cx, y: m.cy, vx: rand(-3, 3), vy: rand(-3, 3),
                shape: 'diamond', size: rand(3, 6), life: 0.6, maxLife: 0.6,
                color: '#ddeeff', glow: 8, delay: 0.52, z: rand(5, 25), groundY: m.groundY
            }))
        ],
        duration: 1100, shake: 4, flash: 0.1
    };
});

reg('ml_ice_prison', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#66ccff', 55, 0),
            ...ring(m.cx, m.groundY, 0, 6, (a) => makeParticle({
                type: 'pillar', x: m.cx, y: m.groundY, groundY: m.groundY,
                angle: a, life: 0.8, maxLife: 0.8, delay: 0.2,
                height: 100, width: 14, color: '#aaeeff', glow: 10, blend: 'lighter', z: 0
            })),
            orb(m.cx, m.cy - 20, '#ccffff', 45),
            ...mgSpark(m.cx, m.cy, '#ffffff', 20, 4).map(p => ({ ...p, delay: 0.35 }))
        ],
        duration: 1500, flash: 0.12
    };
});

reg('ml_blizzard_magic', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const flakes = burst(m.cx, m.groundY, 45, () => makeParticle({
        x: m.cx + rand(-90, 90), y: m.groundY - rand(100, 200),
        vx: rand(-1.5, 1.5), vy: rand(5, 9),
        z: rand(60, 140), vz: -rand(1, 3),
        life: rand(0.7, 1.2), maxLife: 1.2,
        shape: 'diamond', size: rand(2, 5), color: '#eefaff', glow: 5, groundY: m.groundY
    }));
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#aaddff', 70, 0),
            ...flakes.map(p => ({ ...p, delay: rand(0.1, 0.35) })),
            ...groundBurst(m.cx, m.groundY, '#88ccff', 95, 0.6)
        ],
        duration: 1700, shake: 6
    };
});

reg('ml_thunder_bolt', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#6688ff', 50, 0),
            makeParticle({ type: 'lightning', x: m.cx, y: m.cy - 130, groundY: m.groundY, life: 0.3, maxLife: 0.3, delay: 0.25, height: 180, color: '#aaccff', glow: 20, blend: 'lighter', segments: 7, z: 80 }),
            makeParticle({ type: 'lightning', x: m.cx + rand(-12, 12), y: m.cy - 110, groundY: m.groundY, life: 0.22, maxLife: 0.22, delay: 0.32, height: 150, color: '#ffffff', glow: 24, blend: 'lighter', segments: 5, z: 70 }),
            hitStar(m.cx, m.cy - 5, '#ddeeff', 0.38),
            ...groundBurst(m.cx, m.groundY, '#4466ff', 85, 0.35)
        ],
        duration: 1100, shake: 12, flash: 0.5
    };
});

reg('ml_thunderstorm', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const bolts = [-60, -20, 20, 60].map((off, i) => makeParticle({
        type: 'lightning', x: m.cx + off, y: m.cy - 120, groundY: m.groundY,
        life: 0.28, maxLife: 0.28, delay: 0.2 + i * 0.1,
        height: rand(130, 170), color: i % 2 ? '#ffffff' : '#8899ff',
        glow: 18, blend: 'lighter', segments: 6, z: 60 + i * 10
    }));
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#5566cc', 80, 0),
            ...bolts,
            ...burst(m.cx, m.groundY, 30, () => sparkle(m.cx, m.groundY, '#ccddee', 8)).map(p => ({ ...p, delay: 0.35, z: rand(10, 30), groundY: m.groundY }))
        ],
        duration: 1500, shake: 14, flash: 0.55
    };
});

reg('ml_rock_throw', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.casterX, m.casterY, '#aa8866', 35, 0),
            ...mgFall(m.cx, m.groundY, '#998877', { n: 3, spread: 50, delay: 0.2, size: 12 }),
            ...groundBurst(m.cx, m.groundY, '#776655', 75, 0.55),
            hitStar(m.cx, m.cy - 10, '#ccaa88', 0.58)
        ],
        duration: 1300, shake: 10
    };
});

reg('ml_earthquake', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#886644', 85, 0),
            ...ring(m.cx, m.groundY, 0, 8, (a, i) => makeParticle({
                type: 'spike', x: m.cx, y: m.groundY, groundY: m.groundY,
                angle: a, life: 0.65, maxLife: 0.65, delay: 0.15 + i * 0.04,
                width: rand(35, 55), color: '#aa8866', glow: 2, z: 0
            })),
            ...Array.from({ length: 4 }, (_, i) => makeParticle({
                type: 'groundRipple', x: m.cx, y: m.groundY, groundY: m.groundY,
                life: 0.7, maxLife: 0.7, delay: 0.2 + i * 0.12,
                size: 10, sizeEnd: 100 + i * 25, color: '#665544', glow: 2, blend: 'lighter'
            })),
            ...burst(m.cx, m.groundY, 25, () => sparkle(m.cx, m.groundY, '#ccbbaa', 6)).map(p => ({ ...p, delay: 0.3, groundY: m.groundY }))
        ],
        duration: 1600, shake: 18, flash: 0.1
    };
});

reg('ml_wind_cutter', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.casterX, m.casterY, '#aaeedd', 32, 0),
            ...Array.from({ length: 3 }, (_, i) => makeParticle({
                type: 'arc', x: m.casterX + 20, y: m.casterY - 20 - i * 8, groundY: m.groundY,
                angle: -0.3, life: 0.45, maxLife: 0.45, delay: 0.18 + i * 0.06,
                width: 120, color: '#ccffee', glow: 6, blend: 'lighter', vx: 10, z: 25 + i * 8
            })),
            hitStar(m.cx, m.cy - 5, '#eeffff', 0.45),
            ...mgSpark(m.cx, m.cy, '#aaffdd', 14, 6).map(p => ({ ...p, delay: 0.42 }))
        ],
        duration: 1100, shake: 5
    };
});

reg('ml_tornado', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const spiral = Array.from({ length: 50 }, (_, i) => {
        const t = i / 50;
        const a = t * TAU * 4;
        const r = t * 55;
        return makeParticle({
            x: m.cx + Math.cos(a) * r, y: m.groundY - t * 100,
            vx: Math.cos(a + Math.PI / 2) * 2, vy: -1.5,
            z: t * 90, life: 1 - t * 0.4, maxLife: 1,
            size: 4, color: '#cceecc', glow: 6, groundY: m.groundY, drag: 0.98
        });
    });
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#88ddaa', 60, 0),
            ...spiral.map(p => ({ ...p, delay: rand(0.1, 0.3) }))
        ],
        duration: 1600, shake: 6
    };
});

reg('ml_holy_light', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ffeeaa', 55, 0),
            makeParticle({ type: 'pillar', x: m.cx, y: m.groundY, groundY: m.groundY, life: 0.9, maxLife: 0.9, delay: 0.2, height: 200, width: 35, color: '#fff8cc', glow: 20, blend: 'lighter' }),
            makeParticle({ type: 'beam', x: m.cx, y: m.cy - 120, angle: Math.PI / 2, life: 0.7, maxLife: 0.7, delay: 0.15, width: 220, height: 18, color: '#ffffee', glow: 16, blend: 'lighter', z: 50 }),
            hitStar(m.cx, m.cy - 15, '#ffffff', 0.5),
            ...mgSpark(m.cx, m.cy, '#ffffcc', 16, 4).map(p => ({ ...p, delay: 0.4 }))
        ],
        duration: 1400, flash: 0.35
    };
});

reg('ml_holy_rain', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const drops = burst(m.cx, m.groundY, 30, () => makeParticle({
        x: m.cx + rand(-80, 80), y: m.cy - rand(100, 180),
        vx: rand(-0.3, 0.3), vy: rand(5, 8), z: rand(50, 100),
        life: rand(0.6, 1), maxLife: 1, size: rand(2, 4),
        color: '#ffffcc', glow: 8, groundY: m.groundY, shape: 'diamond'
    }));
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#eedd88', 70, 0),
            ...drops.map(p => ({ ...p, delay: rand(0.15, 0.4) })),
            ...groundBurst(m.cx, m.groundY, '#ffeeaa', 80, 0.55)
        ],
        duration: 1600, flash: 0.2
    };
});

reg('ml_recover', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#88ffaa', 48, 0),
            orb(m.cx, m.cy - 15, '#aaffcc', 40),
            ...healNotes(m.cx, m.cy - 20, 12).map(p => ({ ...p, delay: 0.25 })),
            ...mgSpark(m.cx, m.cy, '#ccffdd', 15, 3).map(p => ({ ...p, delay: 0.3 }))
        ],
        duration: 1400, flash: 0.08
    };
});

reg('ml_heal_all', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#66ee99', 75, 0),
            ...magicCircle(m.cx, m.groundY, '#ccffee', 50, 0.1),
            makeParticle({ type: 'ring', x: m.cx, y: m.cy - 20, groundY: m.groundY, life: 1, maxLife: 1, delay: 0.2, size: 15, sizeEnd: 90, color: '#88ffbb', glow: 10, blend: 'lighter', z: 25 }),
            ...healNotes(m.cx, m.cy, 18).map(p => ({ ...p, delay: 0.3 })),
            ...ring(m.cx, m.cy, 60, 12, (a, _, __, x, y) => makeParticle({
                x, y, vx: 0, vy: -1.5, z: 20, life: 1, maxLife: 1, delay: 0.35,
                size: 4, color: '#aaffcc', glow: 8, groundY: m.groundY, shape: 'diamond'
            }))
        ],
        duration: 1700, flash: 0.12
    };
});

reg('ml_revive', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ffffaa', 60, 0),
            makeParticle({ type: 'pillar', x: m.cx, y: m.groundY, groundY: m.groundY, life: 1, maxLife: 1, delay: 0.15, height: 180, width: 40, color: '#ffffcc', glow: 22, blend: 'lighter' }),
            makeParticle({ type: 'star', x: m.cx, y: m.cy - 30, groundY: m.groundY, life: 0.8, maxLife: 0.8, delay: 0.35, size: 15, sizeEnd: 50, color: '#ffffff', glow: 20, blend: 'lighter', z: 40 }),
            ...healNotes(m.cx, m.cy - 25, 8).map(p => ({ ...p, delay: 0.4, color: '#ffff88' }))
        ],
        duration: 1800, flash: 0.3
    };
});

reg('ml_sleep', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#aaaaff', 45, 0),
            ...statusBubbles(m.cx, m.cy - 15, '#ccddee', 10).map(p => ({ ...p, delay: 0.25 })),
            makeParticle({ type: 'note', x: m.cx, y: m.cy - 40, groundY: m.groundY, life: 1.2, maxLife: 1.2, delay: 0.3, size: 16, color: '#8899ff', glow: 6, z: 30, vx: 0, vy: -0.5 })
        ],
        duration: 1500
    };
});

reg('ml_poison', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#66aa44', 50, 0),
            ...statusBubbles(m.cx, m.cy, '#88ff44', 12).map(p => ({ ...p, delay: 0.2 })),
            makeParticle({ type: 'groundRipple', x: m.cx, y: m.groundY, groundY: m.groundY, life: 0.8, maxLife: 0.8, delay: 0.25, size: 8, sizeEnd: 65, color: '#44aa22', glow: 4, blend: 'lighter' }),
            ...burst(m.cx, m.cy, 15, () => sparkle(m.cx, m.cy, '#aaff66', 3)).map(p => ({ ...p, delay: 0.3, groundY: m.groundY, z: rand(5, 20) }))
        ],
        duration: 1400
    };
});

reg('ml_drain', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#8844aa', 52, 0),
            ...ring(m.cx, m.cy, 55, 16, (a, _, __, x, y) => makeParticle({
                x, y, vx: (m.casterX - x) * 0.04, vy: (m.casterY - 30 - y) * 0.04,
                z: rand(10, 35), life: 0.85, maxLife: 0.85, delay: 0.25,
                size: 4, color: '#cc66ff', glow: 10, trail: true, groundY: m.groundY
            })),
            orb(m.casterX, m.casterY - 25, '#aa44cc', 35),
            hitStar(m.cx, m.cy - 10, '#8844aa', 0.35)
        ],
        duration: 1400, flash: 0.1
    };
});

reg('ml_dark_curse', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#440066', 58, 0),
            makeParticle({ type: 'hex', x: m.cx, y: m.cy - 15, groundY: m.groundY, life: 0.9, maxLife: 0.9, delay: 0.2, size: 45, color: '#6622aa', glow: 12, blend: 'lighter', z: 20 }),
            ...burst(m.cx, m.cy, 20, () => sparkle(m.cx, m.cy, '#aa44cc', 4)).map(p => ({ ...p, delay: 0.35, z: rand(10, 35), groundY: m.groundY })),
            ...groundBurst(m.cx, m.groundY, '#330044', 70, 0.45)
        ],
        duration: 1400, shake: 6, flash: 0.08
    };
});

reg('ml_water_splash', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.casterX, m.casterY, '#44aaff', 36, 0),
            mgProjectile(m.casterX, m.casterY - 20, m.cx, m.cy, '#66ccff', { delay: 0.22, size: 13, zPeak: 40 }),
            ...groundBurst(m.cx, m.groundY, '#44bbff', 75, 0.52),
            ...burst(m.cx, m.groundY, 20, () => makeParticle({
                x: m.cx, y: m.groundY, vx: rand(-4, 4), vy: rand(-5, -1), z: rand(5, 25),
                life: 0.6, maxLife: 0.6, delay: 0.52, size: rand(3, 6),
                color: '#aaeeff', glow: 6, groundY: m.groundY, gravity: 0.2
            }))
        ],
        duration: 1200, shake: 4
    };
});

reg('ml_aqua_barrier', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#44bbee', 55, 0),
            makeParticle({ type: 'hex', x: m.cx, y: m.cy - 20, groundY: m.groundY, life: 1.1, maxLife: 1.1, delay: 0.15, size: 55, color: '#66ccff', glow: 10, blend: 'lighter', z: 25, pulse: 2 }),
            ...ring(m.cx, m.cy - 15, 45, 10, (a, _, __, x, y) => makeParticle({
                x, y, orbitCx: m.cx, orbitCy: m.cy - 15, orbitR: 45, orbitA: a, orbitSpeed: 1.5,
                life: 1.2, maxLife: 1.2, delay: 0.2, size: 5, color: '#aaeeff', glow: 8, groundY: m.groundY, z: 20
            }))
        ],
        duration: 1600
    };
});

reg('ml_meteor', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ff8844', 80, 0),
            ...mgFall(m.cx, m.groundY, '#ff6622', { n: 1, spread: 0, delay: 0.35, size: 22 }),
            makeParticle({ type: 'star', x: m.cx, y: m.cy - 25, groundY: m.groundY, life: 0.6, maxLife: 0.6, delay: 0.75, size: 25, sizeEnd: 100, color: '#ffaa44', glow: 24, blend: 'lighter', z: 35 }),
            ...groundBurst(m.cx, m.groundY, '#ff4400', 130, 0.78)
        ],
        duration: 1800, shake: 20, flash: 0.5
    };
});

reg('ml_ultimate', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const colors = ['#ff4444', '#ffaa44', '#ffff44', '#44ff44', '#4444ff', '#aa44ff'];
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ffffff', 90, 0),
            ...colors.flatMap((c, i) => magicCircle(m.cx, m.groundY, c, 60 - i * 6, 0.05 + i * 0.04)),
            mgPillar(m.cx, m.groundY, '#ffffff', 220, 0.35, 55),
            ...Array.from({ length: 6 }, (_, i) => {
                const a = (i / 6) * TAU;
                return mgProjectile(m.casterX, m.casterY - 40, m.cx + Math.cos(a) * 20, m.cy + Math.sin(a) * 10, colors[i], { delay: 0.3 + i * 0.05, size: 10, zPeak: 70 });
            }),
            makeParticle({ type: 'star', x: m.cx, y: m.cy - 30, groundY: m.groundY, life: 0.8, maxLife: 0.8, delay: 0.65, size: 30, sizeEnd: 120, color: '#ffffff', glow: 30, blend: 'lighter', z: 50 }),
            ...groundBurst(m.cx, m.groundY, '#ffffff', 140, 0.7)
        ],
        duration: 2200, shake: 22, flash: 0.65
    };
});

reg('ml_holy_cross', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ffeecc', 60, 0),
            makeParticle({ type: 'cross', x: m.cx, y: m.cy - 20, groundY: m.groundY, life: 0.8, maxLife: 0.8, delay: 0.2, size: 20, sizeEnd: 70, color: '#ffffee', glow: 18, blend: 'lighter', z: 30 }),
            ...mgSpark(m.cx, m.cy, '#ffffcc', 20, 5).map(p => ({ ...p, delay: 0.45 }))
        ],
        duration: 1400, flash: 0.3
    };
});

reg('ml_dark_nova', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            makeParticle({ type: 'ring', x: m.cx, y: m.cy - 10, groundY: m.groundY, life: 0.5, maxLife: 0.5, size: 70, sizeEnd: 15, color: '#220033', glow: 20, blend: 'source-over', z: 15 }),
            ...magicCircle(m.cx, m.groundY, '#6600aa', 65, 0.15),
            ...groundBurst(m.cx, m.groundY, '#440066', 110, 0.35),
            ...burst(m.cx, m.cy, 30, () => sparkle(m.cx, m.cy, '#aa66cc', 7)).map(p => ({ ...p, delay: 0.4, z: rand(10, 40), groundY: m.groundY }))
        ],
        duration: 1500, shake: 10, flash: 0.15
    };
});

reg('ml_element_rage', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const elems = [
        { c: '#ff6644', delay: 0.2 }, { c: '#66ccff', delay: 0.35 },
        { c: '#ffff44', delay: 0.5 }, { c: '#aa88ff', delay: 0.65 }
    ];
    return {
        particles: elems.flatMap(e => [
            ...magicCircle(m.cx, m.groundY, e.c, 45, e.delay - 0.1),
            mgPillar(m.cx + rand(-25, 25), m.groundY, e.c, rand(90, 130), e.delay, 22)
        ]).concat([
            ...groundBurst(m.cx, m.groundY, '#ffffff', 100, 0.75),
            hitStar(m.cx, m.cy - 20, '#ffffff', 0.78)
        ]),
        duration: 1900, shake: 14, flash: 0.4
    };
});

// ═══════════════════════════════════════════════════════════
// 魔力寶貝 — 物理 / 職業技能
// ═══════════════════════════════════════════════════════════

reg('ml_combo', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: Array.from({ length: 5 }, (_, i) => slash(m.cx + rand(-20, 20), m.cy - rand(0, 20), rand(-0.6, 0.6), rand(60, 90), i % 2 ? '#ffffff' : '#ffeeaa'))
            .map((p, i) => ({ ...p, delay: i * 0.08, groundY: m.groundY, z: 15 + i * 5 }))
            .concat(
                hitStar(m.cx, m.cy - 5, '#ffff88', 0.45),
                ...mgSpark(m.cx, m.cy, '#ffffff', 12, 6).map(p => ({ ...p, delay: 0.42 }))
            ),
        duration: 1100, shake: 8
    };
});

reg('ml_power_slash', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            slash(m.casterX + 40, m.casterY - 30, 0, 130, '#ff8844'),
            makeParticle({ type: 'slash', x: m.cx, y: m.cy - 10, angle: rand(-0.3, 0.3), life: 0.4, maxLife: 0.4, delay: 0.12, width: 140, height: 10, color: '#ffcc00', glow: 16, blend: 'lighter', groundY: m.groundY, z: 20 }),
            hitStar(m.cx, m.cy - 8, '#ffaa00', 0.28),
            ...groundBurst(m.cx, m.groundY, '#ff8800', 60, 0.25)
        ],
        duration: 1000, shake: 12, flash: 0.15
    };
});

reg('ml_qi_bullet', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            makeParticle({ type: 'magicCircle', x: m.casterX, y: m.casterY, groundY: m.groundY, life: 0.4, maxLife: 0.4, size: 5, sizeEnd: 30, color: '#88ccff', glow: 6, blend: 'lighter', vr: 0.15 }),
            ...Array.from({ length: 3 }, (_, i) => mgProjectile(m.casterX + 10, m.casterY - 35, m.cx + rand(-15, 15), m.cy - rand(0, 15), '#aaddff', { delay: 0.1 + i * 0.1, size: 8, zPeak: 40 })),
            hitStar(m.cx, m.cy - 5, '#cceeff', 0.45),
            ...mgSpark(m.cx, m.cy, '#ffffff', 10, 5).map(p => ({ ...p, delay: 0.48 }))
        ],
        duration: 1100, shake: 6
    };
});

reg('ml_arrow_volley', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const arrows = burst(m.casterX, m.casterY - 50, 8, (_, i) => makeParticle({
        type: 'projectile', sx: m.casterX + i * 8 - 28, sy: m.casterY - 50,
        tx: m.cx + rand(-40, 40), ty: m.cy - rand(0, 20),
        x: m.casterX, y: m.casterY - 50,
        life: 0.45, maxLife: 0.45, delay: 0.05 + i * 0.04,
        size: 5, color: '#ffeeaa', glow: 4, blend: 'lighter', zPeak: 35, groundY: m.groundY, trail: true
    }));
    return {
        particles: [
            ...arrows,
            hitStar(m.cx, m.cy - 5, '#ffcc88', 0.5),
            ...mgSpark(m.cx, m.cy, '#ffddaa', 10, 4).map(p => ({ ...p, delay: 0.52 }))
        ],
        duration: 1200, shake: 5
    };
});

reg('ml_guard_stance', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            makeParticle({ type: 'hex', x: m.cx, y: m.cy - 25, groundY: m.groundY, life: 1, maxLife: 1, size: 50, color: '#aaccff', glow: 8, blend: 'lighter', z: 20, pulse: 1 }),
            ...magicCircle(m.cx, m.groundY, '#6688cc', 42, 0),
            makeParticle({ type: 'groundRipple', x: m.cx, y: m.groundY, groundY: m.groundY, life: 0.7, maxLife: 0.7, delay: 0.1, size: 8, sizeEnd: 50, color: '#8899cc', glow: 3, blend: 'lighter' })
        ],
        duration: 1200
    };
});

reg('ml_body_check', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            makeParticle({ type: 'projectile', sx: m.casterX, sy: m.casterY - 20, tx: m.cx, ty: m.cy, x: m.casterX, y: m.casterY, life: 0.35, maxLife: 0.35, size: 18, color: '#ffaa66', glow: 6, blend: 'lighter', zPeak: 15, groundY: m.groundY }),
            ...groundBurst(m.cx, m.groundY, '#cc8866', 70, 0.32),
            hitStar(m.cx, m.cy - 5, '#ffcc88', 0.32)
        ],
        duration: 900, shake: 14, flash: 0.1
    };
});

reg('ml_flash_attack', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            makeParticle({ type: 'streak', x: m.casterX, y: m.casterY - 25, vx: (m.cx - m.casterX) * 0.15, vy: (m.cy - m.casterY) * 0.15, life: 0.25, maxLife: 0.25, size: 6, color: '#ffffff', glow: 14, blend: 'lighter', trail: true, z: 20, groundY: m.groundY }),
            slash(m.cx, m.cy - 10, rand(-0.4, 0.4), 100, '#ffffcc'),
            hitStar(m.cx, m.cy - 5, '#ffffff', 0.22),
            ...mgSpark(m.cx, m.cy, '#ffffee', 14, 8).map(p => ({ ...p, delay: 0.2 }))
        ],
        duration: 800, shake: 8, flash: 0.35
    };
});

reg('ml_whirl_slash', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...ring(m.cx, m.cy - 10, 0, 6, (a, i) => makeParticle({
                type: 'slash', x: m.cx, y: m.cy - 10, angle: a, life: 0.5, maxLife: 0.5, delay: i * 0.05,
                width: 80, height: 5, color: '#eeffff', glow: 10, blend: 'lighter', groundY: m.groundY, z: 15 + i * 3
            })),
            ...mgSpark(m.cx, m.cy, '#aaffff', 16, 7).map(p => ({ ...p, delay: 0.35 }))
        ],
        duration: 1100, shake: 6
    };
});

reg('ml_protect', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ffee88', 50, 0),
            makeParticle({ type: 'hex', x: m.cx, y: m.cy - 20, groundY: m.groundY, life: 1.2, maxLife: 1.2, delay: 0.15, size: 58, color: '#ffffaa', glow: 12, blend: 'lighter', z: 25 }),
            ...ring(m.cx, m.cy - 15, 50, 8, (a, _, __, x, y) => makeParticle({ x, y, life: 1, maxLife: 1, delay: 0.25, size: 4, color: '#ffffcc', glow: 6, groundY: m.groundY, z: 22, pulse: 3 }))
        ],
        duration: 1500, flash: 0.1
    };
});

reg('ml_reflect', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#aaaaff', 48, 0),
            makeParticle({ type: 'ring', x: m.cx, y: m.cy - 15, groundY: m.groundY, life: 0.9, maxLife: 0.9, delay: 0.15, size: 20, sizeEnd: 65, color: '#ccddee', glow: 8, blend: 'lighter', z: 20, vr: 0.1 }),
            ...Array.from({ length: 8 }, (_, i) => {
                const a = (i / 8) * TAU;
                return makeParticle({ type: 'beam', x: m.cx, y: m.cy - 15, angle: a, life: 0.5, maxLife: 0.5, delay: 0.25, width: 50, height: 2, color: '#ddeeff', glow: 6, blend: 'lighter', z: 18 });
            })
        ],
        duration: 1300
    };
});

reg('ml_mighty', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ff8844', 45, 0),
            makeParticle({ type: 'star', x: m.cx, y: m.cy - 35, groundY: m.groundY, life: 0.7, maxLife: 0.7, delay: 0.2, size: 12, sizeEnd: 35, color: '#ffaa44', glow: 12, blend: 'lighter', z: 35 }),
            ...burst(m.cx, m.cy - 20, 12, () => makeParticle({
                x: m.cx, y: m.cy, vx: rand(-1, 1), vy: rand(-4, -1), z: rand(20, 45),
                life: 0.8, maxLife: 0.8, delay: 0.3, size: rand(3, 5),
                color: '#ff6644', glow: 8, groundY: m.groundY, shape: 'diamond'
            }))
        ],
        duration: 1200, flash: 0.08
    };
});

reg('ml_assassinate', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            makeParticle({ type: 'streak', x: m.casterX, y: m.casterY - 30, vx: (m.cx - m.casterX) * 0.2, vy: (m.cy - m.casterY) * 0.2, life: 0.2, maxLife: 0.2, size: 3, color: '#442244', glow: 8, blend: 'lighter', z: 15, groundY: m.groundY }),
            slash(m.cx, m.cy - 5, rand(-0.8, 0.8), 90, '#662266'),
            hitStar(m.cx, m.cy - 5, '#aa4488', 0.18),
            ...burst(m.cx, m.cy, 8, () => sparkle(m.cx, m.cy, '#884466', 5)).map(p => ({ ...p, delay: 0.15, groundY: m.groundY }))
        ],
        duration: 700, shake: 6, flash: 0.05
    };
});

reg('ml_flame_pillar', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ff5500', 50, 0),
            mgPillar(m.cx, m.groundY, '#ff7700', 150, 0.22, 38),
            ...burst(m.cx, m.groundY - 80, 25, () => makeParticle({
                x: m.cx + rand(-15, 15), y: m.groundY - rand(60, 120),
                vx: rand(-1, 1), vy: rand(-4, -1), z: rand(40, 90),
                life: rand(0.4, 0.7), maxLife: 0.7, delay: rand(0.25, 0.45),
                size: rand(3, 7), color: rand() > 0.5 ? '#ff4400' : '#ffcc00', glow: 8, groundY: m.groundY
            }))
        ],
        duration: 1400, shake: 8, flash: 0.2
    };
});

reg('ml_ice_lance_field', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#88ddff', 65, 0),
            ...ring(m.cx, m.groundY, 0, 8, (a, i) => makeParticle({
                type: 'spike', x: m.cx, y: m.groundY, groundY: m.groundY,
                angle: a, life: 0.7, maxLife: 0.7, delay: 0.18 + i * 0.03,
                width: rand(45, 65), color: '#aaeeff', glow: 6, z: rand(0, 15)
            })),
            ...mgSpark(m.cx, m.cy, '#ffffff', 18, 4).map(p => ({ ...p, delay: 0.4 }))
        ],
        duration: 1400, shake: 6
    };
});

reg('ml_chain_combo', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const hits = [-40, -20, 0, 20, 40];
    return {
        particles: hits.flatMap((off, i) => [
            slash(m.cx + off, m.cy - 10, rand(-0.5, 0.5), 70, '#ffffcc'),
            hitStar(m.cx + off, m.cy - 8, '#ffffff', 0)
        ].map(p => ({ ...p, delay: i * 0.07, groundY: m.groundY, z: 12 + i * 4 }))),
        duration: 1000, shake: 10
    };
});

reg('ml_sacred_weapon', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...magicCircle(m.cx, m.groundY, '#ffcc44', 55, 0),
            makeParticle({ type: 'beam', x: m.cx, y: m.cy - 100, angle: Math.PI / 2, life: 0.6, maxLife: 0.6, delay: 0.2, width: 180, height: 12, color: '#ffffaa', glow: 16, blend: 'lighter', z: 45 }),
            slash(m.cx, m.cy - 15, -0.2, 110, '#ffffff'),
            hitStar(m.cx, m.cy - 10, '#ffee88', 0.45),
            ...groundBurst(m.cx, m.groundY, '#ffcc00', 75, 0.48)
        ],
        duration: 1300, shake: 10, flash: 0.25
    };
});

// ═══════════════════════════════════════════════════════════
// 💥 全體大魔法 — 震撼·豐富色彩·打全場
// ═══════════════════════════════════════════════════════════

reg('ml_aoe_mega_flare', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 155, 25, 9);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, PAL.inferno, 120, 0),
            ...fieldPillars(pts, PAL.inferno, 0.35),
            novaBurst(m.cx, m.cy - 20, m.groundY, '#ff4400', '#ffff88', 200, 0.55),
            ...megaRipples(m.cx, m.groundY, ['#ff2200', '#ff8800', '#ffcc00'], 210, 0.5),
            ...rainbowSparks(m.cx, m.cy - 30, m.groundY, 80, 14, 0.45),
            ...fieldStars(pts, 0.6)
        ],
        duration: 2600, shake: 22, flash: 0.65, tint: 0.35, tintColor: 'rgba(255,80,0,0.25)'
    };
});

reg('ml_aoe_absolute_zero', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 160, 30, 10);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, PAL.frost, 125, 0),
            ...auroraVeil(m.cx, m.groundY, ['#0044aa', '#2288ff', '#aaeeff', '#ffffff'], 320, 0.15),
            novaBurst(m.cx, m.cy - 15, m.groundY, '#55ccff', '#ffffff', 210, 0.5),
            ...pts.flatMap((pt, i) => [
                makeParticle({ type: 'spike', x: pt.x, y: pt.y, groundY: pt.y, angle: rand(0, TAU), life: 0.75, maxLife: 0.75, delay: 0.3 + i * 0.04, width: rand(40, 65), color: '#aaeeff', glow: 8, z: rand(5, 20) }),
                hitStar(pt.x, pt.y - 10, '#ccffff', 0.55 + i * 0.03)
            ]),
            ...rainbowSparks(m.cx, m.cy, m.groundY, 70, 8, 0.4).map(p => ({ ...p, color: pickPal('frost'), colorEnd: '#ffffff' }))
        ],
        duration: 2800, shake: 18, flash: 0.45, tint: 0.3, tintColor: 'rgba(80,180,255,0.2)'
    };
});

reg('ml_aoe_thunder_god', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 150, 20, 11);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, PAL.thunder, 115, 0),
            chromaticCore(m.cx, m.cy - 40, m.groundY, 0.2),
            ...laserRain(pts, PAL.thunder, 0.3),
            ...pts.map((pt, i) => makeParticle({
                type: 'lightning', x: pt.x, y: pt.y - 140, groundY: pt.y,
                life: 0.32, maxLife: 0.32, delay: 0.35 + i * 0.05,
                height: rand(150, 200), color: i % 2 ? '#ffffff' : '#8866ff',
                glow: 24, blend: 'lighter', segments: 8, z: 70
            })),
            novaBurst(m.cx, m.cy - 20, m.groundY, '#6633ff', '#ffffff', 195, 0.65),
            ...rainbowSparks(m.cx, m.cy, m.groundY, 65, 12, 0.5).map(p => ({ ...p, color: pickPal('thunder') }))
        ],
        duration: 2700, shake: 26, flash: 0.75, tint: 0.35, tintColor: 'rgba(100,60,255,0.22)'
    };
});

reg('ml_aoe_meteor_shower', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 165, 25, 12);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#ff6600', '#ffaa00', '#ff4400'], 110, 0),
            ...fieldMeteors(m.cx, m.groundY, 170, 14, PAL.inferno, 0.25),
            novaBurst(m.cx, m.cy - 30, m.groundY, '#ff8800', '#ffffaa', 220, 0.85),
            ...megaRipples(m.cx, m.groundY, ['#ff4400', '#ff8800', '#ffcc44'], 220, 0.7),
            ...fieldStars(pts, 0.75),
            ...rainbowSparks(m.cx, m.cy, m.groundY, 90, 15, 0.6)
        ],
        duration: 3000, shake: 28, flash: 0.7, tint: 0.4, tintColor: 'rgba(255,100,0,0.28)'
    };
});

reg('ml_aoe_holy_judgment', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 155, 22, 10);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, PAL.holy, 118, 0),
            ...prismFan(m.cx, m.cy - 50, m.groundY, 9, 0.22),
            ...laserRain(pts, PAL.holy, 0.35, 200),
            makeParticle({ type: 'cross', x: m.cx, y: m.cy - 35, groundY: m.groundY, life: 1, maxLife: 1, delay: 0.4, size: 25, sizeEnd: 90, color: '#ffffcc', glow: 24, blend: 'lighter', z: 55 }),
            novaBurst(m.cx, m.cy - 20, m.groundY, '#ffff88', '#ffffff', 205, 0.6),
            ...fieldStars(pts, 0.55).map(p => ({ ...p, color: '#ffffaa' }))
        ],
        duration: 2800, shake: 20, flash: 0.6, tint: 0.35, tintColor: 'rgba(255,220,100,0.22)'
    };
});

reg('ml_aoe_dark_apocalypse', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 150, 25, 9);
    return {
        particles: [
            makeParticle({ type: 'nova', x: m.cx, y: m.cy - 10, groundY: m.groundY, life: 0.7, maxLife: 0.7, size: 180, sizeEnd: 30, color: '#110022', color2: '#440066', glow: 30, blend: 'source-over', z: 20, delay: 0 }),
            ...megaCircles(m.cx, m.groundY, PAL.dark, 115, 0.12),
            ...pts.map((pt, i) => makeParticle({
                type: 'nova', x: pt.x, y: pt.y - 10, groundY: pt.y,
                life: 0.65, maxLife: 0.65, delay: 0.35 + i * 0.07,
                size: 8, sizeEnd: rand(50, 75), color: '#6600aa', color2: '#ff44cc', glow: 20, blend: 'lighter', z: 25
            })),
            ...megaRipples(m.cx, m.groundY, ['#220033', '#660099', '#aa44cc'], 200, 0.45),
            ...rainbowSparks(m.cx, m.cy, m.groundY, 60, 10, 0.5).map(p => ({ ...p, color: pickPal('dark') }))
        ],
        duration: 2900, shake: 24, flash: 0.35, tint: 0.45, tintColor: 'rgba(40,0,60,0.35)'
    };
});

reg('ml_aoe_element_catastrophe', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 160, 28, 12);
    const waves = [
        { pal: PAL.inferno, d: 0.15 }, { pal: PAL.frost, d: 0.45 },
        { pal: PAL.thunder, d: 0.75 }, { pal: PAL.nature, d: 1.05 }
    ];
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, PAL.prism, 130, 0),
            ...waves.flatMap(w => [
                novaBurst(m.cx, m.cy - 15, m.groundY, w.pal[2], w.pal[5] || '#fff', 170, w.d),
                ...fieldPillars(pts.slice(0, 6), w.pal, w.d + 0.05, [80, 130])
            ]),
            chromaticCore(m.cx, m.cy - 35, m.groundY, 1.2),
            ...rainbowSparks(m.cx, m.cy, m.groundY, 100, 16, 0.9)
        ],
        duration: 3200, shake: 28, flash: 0.8, tint: 0.4, tintColor: 'rgba(180,100,255,0.18)'
    };
});

reg('ml_aoe_omega_burst', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 165, 30, 14);
    return {
        particles: [
            ...PAL.prism.flatMap((c, i) => magicCircle(m.cx, m.groundY, c, 130 - i * 8, i * 0.05)),
            chromaticCore(m.cx, m.cy - 45, m.groundY, 0.25),
            ...prismFan(m.cx, m.cy - 40, m.groundY, 12, 0.35),
            ...PAL.prism.map((c, i) => novaBurst(m.cx, m.cy - 20, m.groundY, c, '#ffffff', 190 - i * 12, 0.5 + i * 0.08)),
            ...fieldStars(pts, 0.7),
            ...rainbowSparks(m.cx, m.cy - 40, m.groundY, 120, 18, 0.55),
            ...megaRipples(m.cx, m.groundY, PAL.prism, 230, 0.65)
        ],
        duration: 3100, shake: 30, flash: 0.85, tint: 0.5, tintColor: 'rgba(255,255,255,0.15)'
    };
});

reg('ml_aoe_chaos_storm', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, PAL.prism, 125, 0),
            ...Array.from({ length: 80 }, (_, i) => {
                const t = i / 80;
                const a = t * TAU * 5 + rand(-0.2, 0.2);
                const r = t * 160;
                return makeParticle({
                    x: m.cx + Math.cos(a) * r, y: m.groundY - t * 120,
                    vx: Math.cos(a + Math.PI / 2) * rand(2, 6), vy: rand(-2, 1),
                    z: t * 100, life: 1.1 - t * 0.4, maxLife: 1.1,
                    size: rand(3, 7), color: pickPal('prism'), colorEnd: pickPal('prism'),
                    glow: rand(10, 20), blend: 'lighter', trail: true, groundY: m.groundY,
                    delay: rand(0.1, 0.4)
                });
            }),
            novaBurst(m.cx, m.cy - 25, m.groundY, '#ff0066', '#00ccff', 210, 0.75),
            chromaticCore(m.cx, m.cy - 30, m.groundY, 0.5)
        ],
        duration: 2900, shake: 22, flash: 0.55, tint: 0.35, tintColor: 'rgba(200,80,255,0.2)'
    };
});

reg('ml_aoe_glacial_end', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 165, 35, 14);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#002255', '#1177dd', '#aaeeff', '#ffffff'], 128, 0),
            ...auroraVeil(m.cx, m.groundY, PAL.frost, 340, 0.1),
            ...pts.flatMap((pt, i) => [
                mgPillar(pt.x, pt.y, pickPal('frost'), rand(110, 160), 0.28 + i * 0.03, rand(20, 35)),
                makeParticle({ type: 'star', x: pt.x, y: pt.y - 15, groundY: pt.y, life: 0.55, maxLife: 0.55, delay: 0.55 + i * 0.04, size: 10, sizeEnd: 35, color: '#ccffff', glow: 14, blend: 'lighter', z: 30 })
            ]),
            novaBurst(m.cx, m.cy - 20, m.groundY, '#88ddff', '#ffffff', 215, 0.65),
            ...burst(m.cx, m.groundY, 60, () => makeParticle({
                x: m.cx + rand(-170, 170), y: m.groundY - rand(80, 220),
                vx: rand(-1, 1), vy: rand(6, 11), z: rand(60, 130),
                shape: 'diamond', size: rand(3, 7), color: pickPal('frost'),
                glow: 8, groundY: m.groundY, life: rand(0.8, 1.3), maxLife: 1.3, delay: rand(0.15, 0.5)
            }))
        ],
        duration: 3000, shake: 20, flash: 0.5, tint: 0.35, tintColor: 'rgba(100,200,255,0.22)'
    };
});

reg('ml_aoe_inferno_world', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 168, 30, 15);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#aa0000', '#ff2200', '#ff6600', '#ffaa00'], 135, 0),
            ...fieldPillars(pts, PAL.inferno, 0.2, [120, 190]),
            makeParticle({ type: 'nova', x: m.cx, y: m.cy - 30, groundY: m.groundY, life: 1.2, maxLife: 1.2, delay: 0.4, size: 25, sizeEnd: 230, color: '#ff4400', color2: '#ffff00', glow: 35, blend: 'lighter', z: 50 }),
            ...pts.map((pt, i) => groundBurst(pt.x, pt.y, pickPal('inferno'), rand(55, 80), 0.5 + i * 0.04)).flat(),
            ...rainbowSparks(m.cx, m.cy - 50, m.groundY, 100, 16, 0.45).map(p => ({ ...p, color: pickPal('inferno') }))
        ],
        duration: 3100, shake: 28, flash: 0.75, tint: 0.45, tintColor: 'rgba(255,60,0,0.3)'
    };
});

reg('ml_aoe_divine_wrath', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 158, 25, 13);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#ffcc00', '#ffff88', '#ffffff'], 120, 0),
            ...laserRain(pts, ['#ffffaa', '#ffffff', '#ffdd66'], 0.28, 220),
            ...pts.map((pt, i) => makeParticle({
                type: 'cross', x: pt.x, y: pt.y - 20, groundY: pt.y,
                life: 0.7, maxLife: 0.7, delay: 0.45 + i * 0.04,
                size: 12, sizeEnd: 45, color: '#ffffcc', glow: 18, blend: 'lighter', z: 35
            })),
            novaBurst(m.cx, m.cy - 35, m.groundY, '#ffff88', '#ffffff', 210, 0.55),
            chromaticCore(m.cx, m.cy - 50, m.groundY, 0.15)
        ],
        duration: 2750, shake: 22, flash: 0.65, tint: 0.4, tintColor: 'rgba(255,240,150,0.25)'
    };
});

reg('ml_aoe_plasma_nova', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 150, 22, 10);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#4400cc', '#8844ff', '#cc88ff'], 115, 0),
            chromaticCore(m.cx, m.cy - 35, m.groundY, 0.18),
            ...pts.flatMap((pt, i) => [
                novaBurst(pt.x, pt.y - 8, pt.y, '#6633ff', '#ffffff', rand(55, 80), 0.4 + i * 0.06),
                makeParticle({ type: 'lightning', x: pt.x, y: pt.y - 120, groundY: pt.y, life: 0.28, maxLife: 0.28, delay: 0.38 + i * 0.05, height: 160, color: '#bbaaff', glow: 20, blend: 'lighter', segments: 7, z: 65 })
            ]),
            novaBurst(m.cx, m.cy - 25, m.groundY, '#7744ff', '#ffffff', 200, 0.7),
            ...rainbowSparks(m.cx, m.cy, m.groundY, 75, 13, 0.5).map(p => ({ ...p, color: pickPal('thunder') }))
        ],
        duration: 2850, shake: 26, flash: 0.7, tint: 0.35, tintColor: 'rgba(120,80,255,0.25)'
    };
});

reg('ml_aoe_aurora_cascade', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 160, 28, 11);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, PAL.prism, 122, 0),
            ...auroraVeil(m.cx, m.groundY, PAL.prism, 350, 0.08),
            ...auroraVeil(m.cx, m.groundY, [...PAL.prism].reverse(), 300, 0.35),
            ...laserRain(pts, PAL.prism, 0.5, 180),
            ...fieldStars(pts, 0.65),
            novaBurst(m.cx, m.cy - 30, m.groundY, '#88ffcc', '#ff88cc', 205, 0.85),
            ...rainbowSparks(m.cx, m.cy - 60, m.groundY, 95, 14, 0.4)
        ],
        duration: 2950, shake: 18, flash: 0.55, tint: 0.3, tintColor: 'rgba(100,255,200,0.15)'
    };
});

reg('ml_aoe_prismatic_rain', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 170, 30, 16);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, PAL.prism, 128, 0),
            ...prismFan(m.cx, m.cy - 60, m.groundY, 14, 0.15),
            ...laserRain(pts, PAL.prism, 0.25, 210),
            ...pts.flatMap((pt, i) => burst(pt.x, pt.y - 20, 4, () => {
                const c = pickPal('prism');
                return makeParticle({ x: pt.x, y: pt.y - 20, vx: rand(-2, 2), vy: rand(-5, -1), z: rand(15, 50), life: 0.7, maxLife: 0.7, delay: 0.55 + i * 0.03, size: rand(3, 6), color: c, glow: 12, groundY: pt.y, blend: 'lighter' });
            })),
            chromaticCore(m.cx, m.cy - 45, m.groundY, 0.3),
            novaBurst(m.cx, m.cy - 25, m.groundY, '#ffffff', '#ff66cc', 215, 0.75)
        ],
        duration: 3000, shake: 20, flash: 0.65, tint: 0.35, tintColor: 'rgba(255,200,255,0.18)'
    };
});

reg('ml_aoe_void_supernova', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 155, 28, 10);
    return {
        particles: [
            makeParticle({ type: 'nova', x: m.cx, y: m.cy - 15, groundY: m.groundY, life: 1, maxLife: 1, size: 200, sizeEnd: 20, color: '#000011', color2: '#440088', glow: 40, blend: 'source-over', z: 30, delay: 0 }),
            ...megaCircles(m.cx, m.groundY, ['#110022', '#440066', '#8800cc'], 120, 0.2),
            ...pts.map((pt, i) => makeParticle({
                x: pt.x, y: pt.y, vx: (m.cx - pt.x) * 0.06, vy: (m.groundY - pt.y) * 0.04,
                z: rand(20, 60), life: 0.9, maxLife: 0.9, delay: 0.35 + i * 0.05,
                size: rand(4, 8), color: pickPal('dark'), glow: 14, trail: true, groundY: m.groundY, blend: 'lighter'
            })),
            novaBurst(m.cx, m.cy - 20, m.groundY, '#aa44ff', '#ffffff', 210, 0.75),
            ...megaRipples(m.cx, m.groundY, ['#220044', '#6600aa', '#cc66ff'], 215, 0.55)
        ],
        duration: 2950, shake: 26, flash: 0.45, tint: 0.5, tintColor: 'rgba(30,0,50,0.4)'
    };
});

reg('ml_aoe_solar_eruption', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 160, 30, 12);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#ff6600', '#ffaa00', '#ffff66', '#ffffff'], 130, 0),
            makeParticle({ type: 'nova', x: m.cx, y: m.cy - 40, groundY: m.groundY, life: 1.3, maxLife: 1.3, delay: 0.3, size: 30, sizeEnd: 240, color: '#ffaa00', color2: '#ffffff', glow: 40, blend: 'lighter', z: 70 }),
            ...Array.from({ length: 16 }, (_, i) => {
                const a = (i / 16) * TAU;
                return makeParticle({ type: 'beam', x: m.cx, y: m.cy - 40, angle: a, life: 0.7, maxLife: 0.7, delay: 0.35 + i * 0.02, width: rand(120, 200), height: rand(8, 16), color: PAL.inferno[i % 6], glow: 22, blend: 'lighter', z: 55, groundY: m.groundY });
            }),
            ...fieldPillars(pts, PAL.inferno, 0.45, [100, 150]),
            ...rainbowSparks(m.cx, m.cy - 60, m.groundY, 110, 18, 0.4).map(p => ({ ...p, color: pickPal('inferno') }))
        ],
        duration: 3050, shake: 28, flash: 0.8, tint: 0.45, tintColor: 'rgba(255,180,0,0.28)'
    };
});

reg('ml_aoe_lunar_eclipse', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 150, 25, 10);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#110022', '#330066', '#6644aa', '#cc88ff'], 118, 0),
            makeParticle({ type: 'ring', x: m.cx, y: m.cy - 60, groundY: m.groundY, life: 1.2, maxLife: 1.2, delay: 0.15, size: 40, sizeEnd: 120, color: '#442266', glow: 20, blend: 'lighter', z: 80, vr: 0.06 }),
            ...pts.map((pt, i) => makeParticle({
                type: 'nova', x: pt.x, y: pt.y - 10, groundY: pt.y,
                life: 0.7, maxLife: 0.7, delay: 0.4 + i * 0.06,
                size: 10, sizeEnd: rand(45, 70), color: '#5533aa', color2: '#ddaaff', glow: 16, blend: 'lighter', z: 30
            })),
            ...laserRain(pts, ['#6644aa', '#aa88ff'], 0.35, 160),
            novaBurst(m.cx, m.cy - 25, m.groundY, '#7744cc', '#eeccff', 200, 0.75)
        ],
        duration: 2850, shake: 20, flash: 0.4, tint: 0.4, tintColor: 'rgba(60,20,100,0.3)'
    };
});

reg('ml_aoe_world_breaker', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 170, 35, 16);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#553322', '#886644', '#ccaa88'], 125, 0),
            ...Array.from({ length: 6 }, (_, i) => makeParticle({
                type: 'groundRipple', x: m.cx, y: m.groundY, groundY: m.groundY,
                life: 1.1, maxLife: 1.1, delay: 0.2 + i * 0.15,
                size: 15, sizeEnd: 230 - i * 20, color: ['#665544', '#998877', '#ccbbaa'][i % 3], glow: 5, blend: 'lighter'
            })),
            ...pts.flatMap((pt, i) => [
                makeParticle({ type: 'spike', x: pt.x, y: pt.y, groundY: pt.y, angle: rand(0, TAU), life: 0.8, maxLife: 0.8, delay: 0.25 + i * 0.03, width: rand(50, 80), color: '#aa8866', glow: 4, z: rand(0, 15) }),
                hitStar(pt.x, pt.y - 8, '#ffcc88', 0.5 + i * 0.03)
            ]),
            ...fieldMeteors(m.cx, m.groundY, 175, 8, ['#886655', '#ccaa88', '#ffddaa'], 0.35),
            novaBurst(m.cx, m.cy - 15, m.groundY, '#aa8866', '#ffffcc', 215, 0.7)
        ],
        duration: 3000, shake: 30, flash: 0.55, tint: 0.35, tintColor: 'rgba(120,80,40,0.25)'
    };
});

reg('ml_aoe_genesis_light', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 165, 30, 14);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#ffffff', '#ffffcc', '#ffeeaa', '#ffcc66'], 135, 0),
            makeParticle({ type: 'pillar', x: m.cx, y: m.groundY, groundY: m.groundY, life: 1.4, maxLife: 1.4, delay: 0.2, height: 250, width: 60, color: '#ffffee', glow: 30, blend: 'lighter' }),
            ...laserRain(pts, '#ffffcc', 0.35, 230),
            ...prismFan(m.cx, m.cy - 70, m.groundY, 10, 0.25),
            chromaticCore(m.cx, m.cy - 55, m.groundY, 0.1),
            novaBurst(m.cx, m.cy - 40, m.groundY, '#ffffff', '#ffffaa', 225, 0.6),
            ...fieldStars(pts, 0.55).map(p => ({ ...p, color: '#ffffff', sizeEnd: 40 }))
        ],
        duration: 3200, shake: 22, flash: 0.85, tint: 0.5, tintColor: 'rgba(255,255,220,0.3)'
    };
});

reg('ml_aoe_ragnarok', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 168, 32, 14);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#ff0044', '#ff8800', '#ffff00', '#00aaff', '#8800ff'], 140, 0),
            ...fieldMeteors(m.cx, m.groundY, 175, 10, PAL.inferno, 0.2),
            ...laserRain(pts.slice(0, 8), PAL.thunder, 0.4),
            ...pts.slice(0, 8).map((pt, i) => mgPillar(pt.x, pt.y, pickPal('frost'), rand(100, 150), 0.55 + i * 0.04, 28)),
            chromaticCore(m.cx, m.cy - 50, m.groundY, 0.35),
            ...PAL.prism.map((c, i) => novaBurst(m.cx, m.cy - 25, m.groundY, c, '#ffffff', 200 - i * 10, 0.85 + i * 0.06)),
            ...rainbowSparks(m.cx, m.cy - 60, m.groundY, 130, 18, 0.5),
            ...megaRipples(m.cx, m.groundY, PAL.prism, 240, 0.8)
        ],
        duration: 3300, shake: 32, flash: 0.9, tint: 0.55, tintColor: 'rgba(255,200,255,0.2)'
    };
});

reg('ml_aoe_stellar_collapse', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 165, 28, 15);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, ['#110033', '#330066', '#6666ff', '#ffffff'], 125, 0),
            ...burst(m.cx, m.cy - 80, 40, () => makeParticle({
                type: 'streak', x: m.cx + rand(-180, 180), y: m.cy - rand(120, 260),
                vx: rand(-2, 2), vy: rand(10, 16), z: rand(80, 150),
                life: rand(0.6, 1), maxLife: 1, size: rand(3, 8),
                color: pickPal('prism'), glow: 16, groundY: m.groundY, trail: true,
                delay: rand(0.1, 0.45), blend: 'lighter'
            })),
            ...fieldStars(pts, 0.6),
            novaBurst(m.cx, m.cy - 30, m.groundY, '#6666ff', '#ffffff', 220, 0.8),
            ...pts.map((pt, i) => groundBurst(pt.x, pt.y, pickPal('prism'), rand(50, 75), 0.65 + i * 0.04)).flat()
        ],
        duration: 2950, shake: 24, flash: 0.7, tint: 0.35, tintColor: 'rgba(80,80,255,0.2)'
    };
});

reg('ml_aoe_empress_nova', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 160, 28, 12);
    return {
        particles: [
            ...PAL.prism.flatMap((c, i) => [
                magicCircle(m.cx, m.groundY, c, 125 - i * 6, i * 0.04),
                novaBurst(m.cx, m.cy - 20, m.groundY, c, '#ffffff', 195 - i * 8, 0.35 + i * 0.1)
            ]),
            chromaticCore(m.cx, m.cy - 45, m.groundY, 0.15),
            ...prismFan(m.cx, m.cy - 55, m.groundY, 16, 0.2),
            ...fieldStars(pts, 0.7),
            ...rainbowSparks(m.cx, m.cy - 50, m.groundY, 110, 17, 0.45),
            ...megaRipples(m.cx, m.groundY, PAL.prism, 235, 0.75)
        ],
        duration: 3150, shake: 28, flash: 0.85, tint: 0.45, tintColor: 'rgba(255,180,255,0.22)'
    };
});

reg('ml_aoe_quantum_storm', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPoints(m.cx, m.groundY, 170, 32, 16);
    return {
        particles: [
            ...megaCircles(m.cx, m.groundY, PAL.prism, 130, 0),
            ...Array.from({ length: 100 }, (_, i) => {
                const a = rand(0, TAU);
                const r = rand(20, 170);
                return makeParticle({
                    x: m.cx + Math.cos(a) * r, y: m.groundY - rand(20, 140),
                    vx: Math.cos(a + Math.PI / 2) * rand(1, 5), vy: rand(-3, 2),
                    z: rand(25, 110), life: rand(0.7, 1.3), maxLife: 1.3,
                    size: rand(2, 6), color: pickPal('prism'), colorEnd: pickPal('prism'),
                    glow: rand(12, 24), blend: 'lighter', trail: Math.random() > 0.4,
                    groundY: m.groundY, delay: rand(0.05, 0.5), shape: rand() > 0.5 ? 'diamond' : 'circle'
                });
            }),
            ...laserRain(pts, PAL.prism, 0.45, 190),
            chromaticCore(m.cx, m.cy - 40, m.groundY, 0.25),
            novaBurst(m.cx, m.cy - 30, m.groundY, '#ffffff', '#ff44cc', 225, 0.85)
        ],
        duration: 3100, shake: 26, flash: 0.75, tint: 0.4, tintColor: 'rgba(150,100,255,0.2)'
    };
});

// ═══════════════════════════════════════════════════════════
// 劍技 / 物理 — 克勞德風格
// ═══════════════════════════════════════════════════════════

reg('slash_flash', (cx, cy) => ({
    particles: [
        slash(cx, cy, rand(-0.3, 0.3), rand(90, 140), '#e8f4ff'),
        ...burst(cx, cy, 24, () => sparkle(cx, cy, rand() > 0.5 ? '#fff' : '#a8d4ff', 8))
    ],
    duration: 800, shake: 6, flash: 0.25
}));

reg('cross_cut', (cx, cy) => ({
    particles: [
        slash(cx, cy, -Math.PI / 4, 110, '#ffffff'),
        slash(cx, cy, Math.PI / 4, 110, '#c8e8ff'),
        shockwave(cx, cy, '#88ccff', 80)
    ],
    duration: 900, shake: 8, flash: 0.2
}));

reg('triple_slash', (cx, cy) => ({
    particles: [
        slash(cx, cy, -0.5, 100, '#fff'),
        makeParticle({ type: 'slash', x: cx, y: cy, angle: 0.2, life: 0.5, maxLife: 0.5, width: 95, height: 5, color: '#b8e0ff', glow: 12, blend: 'lighter', delay: 0.08 }),
        makeParticle({ type: 'slash', x: cx, y: cy, angle: 0.8, life: 0.5, maxLife: 0.5, width: 105, height: 4, color: '#fff', glow: 14, blend: 'lighter', delay: 0.16 }),
        ...burst(cx, cy, 18, () => sparkle(cx, cy, '#ffd700', 6))
    ],
    duration: 1100, shake: 10, flash: 0.15
}));

reg('sonic_blade', (cx, cy) => ({
    particles: [
        beam(cx, cy - 30, Math.PI / 2, 180, '#6ecbff', 8),
        ...burst(cx, cy, 30, (_, i, n) => {
            const a = (i / n) * TAU;
            return makeParticle({
                x: cx, y: cy, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12,
                life: 0.5, maxLife: 0.5, size: 2, sizeEnd: 0,
                color: '#00d4ff', glow: 10, drag: 0.88
            });
        }),
        shockwave(cx, cy, '#00aaff', 100)
    ],
    duration: 1000, shake: 12, flash: 0.3
}));

reg('whirlwind_blade', (cx, cy) => ({
    particles: ring(cx, cy, 5, 16, (a) => makeParticle({
        x: cx, y: cy, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9,
        life: 0.7, maxLife: 0.7, size: 3, color: '#e0f0ff', glow: 8, drag: 0.92,
        trail: true, rot: a
    })).concat([
        makeParticle({ type: 'ring', x: cx, y: cy, life: 0.8, maxLife: 0.8, size: 10, sizeEnd: 90, color: '#88ccff', glow: 4, blend: 'lighter', vr: 0.12 })
    ]),
    duration: 1200, shake: 5
}));

reg('meteor_slash', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'streak', x: cx + rand(-40, 40), y: cy - 200, vx: rand(-1, 1), vy: 14, life: 0.6, maxLife: 0.6, size: 4, color: '#ffaa44', glow: 12, gravity: 0.3, trail: true }),
        makeParticle({ type: 'streak', x: cx + rand(-60, 60), y: cy - 160, vx: rand(-2, 2), vy: 12, life: 0.55, maxLife: 0.55, size: 3, color: '#ff6622', glow: 10, gravity: 0.25, trail: true, delay: 0.05 }),
        makeParticle({ type: 'streak', x: cx, y: cy - 220, vx: 0, vy: 16, life: 0.5, maxLife: 0.5, size: 5, color: '#fff', glow: 16, gravity: 0.35, trail: true, delay: 0.1 }),
        slash(cx, cy, rand(-0.2, 0.2), 130, '#ff8844'),
        shockwave(cx, cy, '#ff4400', 110)
    ],
    duration: 1300, shake: 14, flash: 0.35
}));

reg('braver', (cx, cy) => ({
    particles: [
        beam(cx, cy, -Math.PI / 2, 160, '#44aaff', 12),
        beam(cx + 20, cy, -Math.PI / 2, 140, '#88ccff', 6),
        beam(cx - 20, cy, -Math.PI / 2, 140, '#88ccff', 6),
        ...burst(cx, cy - 60, 20, () => sparkle(cx, cy - 60, '#aaddff', 5)),
        shockwave(cx, cy - 40, '#4488ff', 70)
    ],
    duration: 1000, shake: 10, flash: 0.2
}));

reg('climhazzard', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'beam', x: cx, y: cy + 80, angle: -Math.PI / 2, life: 0.6, maxLife: 0.6, width: 220, height: 14, color: '#00ccff', glow: 20, blend: 'lighter' }),
        makeParticle({ type: 'beam', x: cx, y: cy + 80, angle: -Math.PI / 2, life: 0.5, maxLife: 0.5, width: 180, height: 6, color: '#ffffff', glow: 24, blend: 'lighter', delay: 0.05 }),
        ...burst(cx, cy - 80, 35, () => sparkle(cx, cy - 80, rand() > 0.3 ? '#00eeff' : '#fff', 10)),
        shockwave(cx, cy - 60, '#00aacc', 130)
    ],
    duration: 1400, shake: 16, flash: 0.4
}));

reg('blade_dance', (cx, cy) => ({
    particles: Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * TAU + rand(-0.1, 0.1);
        return slash(cx, cy, a, rand(70, 100), i % 2 ? '#ffd700' : '#fff');
    }).concat(burst(cx, cy, 28, () => sparkle(cx, cy, '#ffe066', 7))),
    duration: 1200, shake: 8, flash: 0.2
}));

reg('limit_break', (cx, cy) => ({
    particles: [
        shockwave(cx, cy, '#ff2244', 150),
        ...Array.from({ length: 6 }, (_, i) => slash(cx, cy, (i / 6) * TAU, 120, i % 2 ? '#ff4466' : '#ffaa00')),
        ...burst(cx, cy, 50, () => sparkle(cx, cy, rand() > 0.5 ? '#ff0044' : '#ffcc00', 12)),
        makeParticle({ type: 'ring', x: cx, y: cy, life: 1, maxLife: 1, size: 20, sizeEnd: 160, color: '#ff0022', glow: 8, blend: 'lighter', pulse: 3 })
    ],
    duration: 1600, shake: 20, flash: 0.5
}));

// ═══════════════════════════════════════════════════════════
// 光 / 聖 — 歧路旅人風格
// ═══════════════════════════════════════════════════════════

reg('holy_light', (cx, cy) => ({
    particles: [
        beam(cx, cy - 100, Math.PI / 2, 200, '#fff8dc', 20),
        beam(cx, cy - 100, Math.PI / 2, 200, '#ffffff', 8),
        ...burst(cx, cy, 20, () => sparkle(cx, cy, '#fffacd', 3)),
        orb(cx, cy, '#ffe566', 50)
    ],
    duration: 1200, flash: 0.35
}));

reg('divine_ray', (cx, cy) => ({
    particles: [
        ...[-30, 0, 30].map(off => beam(cx + off, cy - 120, Math.PI / 2, 240, '#fff5cc', 6)),
        ...ring(cx, cy, 0, 12, (a, i) => makeParticle({
            x: cx, y: cy - 100, vx: Math.cos(a) * 2, vy: 8,
            life: 0.9, maxLife: 0.9, size: rand(2, 4), color: '#fff', glow: 10, gravity: 0.05
        })),
        shockwave(cx, cy, '#ffee88', 90)
    ],
    duration: 1300, flash: 0.3
}));

reg('angel_feather', (cx, cy) => ({
    particles: burst(cx, cy - 40, 40, () => makeParticle({
        x: cx + rand(-60, 60), y: cy - rand(20, 80),
        vx: rand(-1, 1), vy: rand(1, 3),
        life: rand(1, 1.8), maxLife: 1.8,
        size: rand(3, 7), sizeEnd: 1,
        color: rand() > 0.5 ? '#fff' : '#e8d5ff',
        shape: 'diamond', rot: rand(0, TAU), vr: rand(-0.08, 0.08),
        glow: 6, gravity: 0.08, drag: 0.98
    })),
    duration: 1800
}));

reg('blessing_aura', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'ring', x: cx, y: cy, life: 1.2, maxLife: 1.2, size: 15, sizeEnd: 100, color: '#88ffaa', glow: 6, blend: 'lighter' }),
        ...ring(cx, cy, 30, 20, (a, _, __, x, y) => makeParticle({
            x, y, vx: Math.cos(a + Math.PI / 2) * 1.5, vy: Math.sin(a + Math.PI / 2) * 1.5,
            life: 1, maxLife: 1, size: 3, color: '#aaffcc', glow: 8, pulse: 4
        }))
    ],
    duration: 1400
}));

reg('radiant_burst', (cx, cy) => ({
    particles: [
        ...Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * TAU;
            return beam(cx, cy, a, rand(60, 100), '#ffffcc', 3);
        }),
        orb(cx, cy, '#ffffff', 70),
        ...burst(cx, cy, 30, () => sparkle(cx, cy, '#ffff88', 6))
    ],
    duration: 1000, flash: 0.45, shake: 6
}));

reg('lux_arcana', (cx, cy) => ({
    particles: ring(cx, cy, 40, 24, (a, i) => makeParticle({
        x: cx, y: cy, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6,
        life: 0.8, maxLife: 0.8, size: 4, sizeEnd: 0,
        color: i % 2 ? '#c8a8ff' : '#fff5a0', glow: 12, drag: 0.9,
        trail: true
    })).concat([orb(cx, cy, '#e8c8ff', 60)]),
    duration: 1100, flash: 0.25
}));

// ═══════════════════════════════════════════════════════════
// 冰系
// ═══════════════════════════════════════════════════════════

reg('frost_nova', (cx, cy) => ({
    particles: [
        shockwave(cx, cy, '#aaddff', 110),
        ...burst(cx, cy, 36, () => {
            const a = rand(0, TAU);
            return makeParticle({
                x: cx, y: cy, vx: Math.cos(a) * rand(3, 8), vy: Math.sin(a) * rand(3, 8),
                life: rand(0.5, 0.9), maxLife: 0.9,
                size: rand(2, 5), shape: 'diamond', color: '#cceeff', glow: 8, drag: 0.93
            });
        })
    ],
    duration: 1100, shake: 8
}));

reg('ice_shard_rain', (cx, cy) => ({
    particles: burst(cx, cy - 80, 25, () => makeParticle({
        x: cx + rand(-80, 80), y: cy - rand(60, 140),
        vx: rand(-1, 1), vy: rand(6, 10),
        life: rand(0.6, 1), maxLife: 1,
        size: rand(3, 6), shape: 'diamond', rot: rand(0, TAU), vr: rand(-0.15, 0.15),
        color: '#aaf0ff', glow: 6, gravity: 0.1, trail: true
    })).concat([shockwave(cx, cy, '#66ccff', 80)]),
    duration: 1300, shake: 6
}));

reg('frozen_lance', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'beam', x: cx - 100, y: cy, angle: 0, life: 0.5, maxLife: 0.5, width: 200, height: 8, color: '#88ddff', glow: 14, blend: 'lighter' }),
        makeParticle({ type: 'beam', x: cx - 100, y: cy, angle: 0, life: 0.45, maxLife: 0.45, width: 180, height: 3, color: '#ffffff', glow: 18, blend: 'lighter' }),
        ...burst(cx + 80, cy, 15, () => sparkle(cx + 80, cy, '#ccffff', 7))
    ],
    duration: 900, shake: 10
}));

reg('blizzard_spiral', (cx, cy) => ({
    particles: Array.from({ length: 60 }, (_, i) => {
        const t = i / 60;
        const a = t * TAU * 3;
        const r = t * 80;
        return makeParticle({
            x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r,
            vx: Math.cos(a + Math.PI / 2) * 2, vy: Math.sin(a + Math.PI / 2) * 2,
            life: 1 - t * 0.5, maxLife: 1, size: 3, color: '#bbeeff', glow: 6, drag: 0.97
        });
    }),
    duration: 1400
}));

reg('crystal_bloom', (cx, cy) => ({
    particles: ring(cx, cy, 0, 8, (a, i) => makeParticle({
        x: cx, y: cy, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5,
        life: 0.9, maxLife: 0.9, size: 8, sizeEnd: 2,
        shape: 'diamond', color: '#88eeff', glow: 10, drag: 0.92, rot: a, vr: 0.05
    })).concat([orb(cx, cy, '#aaffff', 55)]),
    duration: 1100, flash: 0.15
}));

reg('snowflake_dance', (cx, cy) => ({
    particles: burst(cx, cy, 50, () => makeParticle({
        x: cx + rand(-70, 70), y: cy + rand(-70, 70),
        vx: rand(-0.5, 0.5), vy: rand(-2, -0.5),
        life: rand(1, 2), maxLife: 2,
        size: rand(1, 3), shape: 'diamond', color: '#ffffff', glow: 4,
        rot: rand(0, TAU), vr: rand(-0.03, 0.03), pulse: 2
    })),
    duration: 2000
}));

// ═══════════════════════════════════════════════════════════
// 火系 — 魔力寶貝風格
// ═══════════════════════════════════════════════════════════

reg('fireball', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'ring', x: cx - 60, y: cy, life: 0.5, maxLife: 0.5, size: 15, sizeEnd: 35, color: '#ff6600', glow: 16, blend: 'lighter', vx: 8 }),
        ...burst(cx - 60, cy, 15, () => sparkle(cx - 60, cy, rand() > 0.5 ? '#ffaa00' : '#ff4400', 4)),
        shockwave(cx + 40, cy, '#ff4400', 70),
        ...burst(cx + 40, cy, 25, () => sparkle(cx + 40, cy, '#ff8800', 8))
    ],
    duration: 1000, shake: 10, flash: 0.3
}));

reg('inferno_pillar', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'beam', x: cx, y: cy + 60, angle: -Math.PI / 2, life: 0.8, maxLife: 0.8, width: 200, height: 30, color: '#ff4400', glow: 20, blend: 'lighter' }),
        makeParticle({ type: 'beam', x: cx, y: cy + 60, angle: -Math.PI / 2, life: 0.7, maxLife: 0.7, width: 160, height: 12, color: '#ffaa00', glow: 16, blend: 'lighter' }),
        ...burst(cx, cy - 40, 40, () => makeParticle({
            x: cx + rand(-20, 20), y: cy + rand(-20, 20),
            vx: rand(-2, 2), vy: rand(-8, -3),
            life: rand(0.4, 0.8), maxLife: 0.8, size: rand(3, 7),
            color: rand() > 0.5 ? '#ff6600' : '#ffcc00', glow: 10, gravity: 0.15
        }))
    ],
    duration: 1200, shake: 12, flash: 0.35
}));

reg('flame_burst', (cx, cy) => ({
    particles: [
        shockwave(cx, cy, '#ff6600', 100),
        ...burst(cx, cy, 45, () => {
            const a = rand(0, TAU);
            return makeParticle({
                x: cx, y: cy, vx: Math.cos(a) * rand(4, 10), vy: Math.sin(a) * rand(4, 10),
                life: rand(0.3, 0.7), maxLife: 0.7, size: rand(3, 8),
                color: lerpColor('#ff0000', '#ffcc00', Math.random()), glow: 8, drag: 0.9
            });
        })
    ],
    duration: 1000, shake: 8, flash: 0.25
}));

reg('phoenix_rise', (cx, cy) => ({
    particles: [
        ...Array.from({ length: 30 }, (_, i) => {
            const wing = i < 15 ? -1 : 1;
            const t = (i % 15) / 15;
            return makeParticle({
                x: cx + wing * t * 60, y: cy + 40 - t * 100,
                vx: wing * rand(0.5, 2), vy: rand(-6, -3),
                life: rand(0.6, 1.2), maxLife: 1.2, size: rand(4, 8),
                color: t > 0.5 ? '#ff4400' : '#ffaa00', glow: 12, gravity: 0.05, trail: true
            });
        }),
        orb(cx, cy - 30, '#ff6600', 50)
    ],
    duration: 1400, flash: 0.2
}));

reg('ember_storm', (cx, cy) => ({
    particles: burst(cx, cy, 60, () => makeParticle({
        x: cx + rand(-90, 90), y: cy + rand(-90, 90),
        vx: rand(-4, 4), vy: rand(-4, 4),
        life: rand(0.5, 1.2), maxLife: 1.2, size: rand(1, 4),
        color: rand() > 0.3 ? '#ff6622' : '#ffcc44', glow: 6, drag: 0.95, trail: true
    })),
    duration: 1500
}));

reg('hellfire', (cx, cy) => ({
    particles: [
        ...Array.from({ length: 5 }, (_, i) => makeParticle({
            type: 'ring', x: cx + rand(-30, 30), y: cy + rand(-20, 20),
            life: 0.8, maxLife: 0.8, size: 10, sizeEnd: rand(40, 70),
            color: i % 2 ? '#ff2200' : '#ff8800', glow: 10, blend: 'lighter', delay: i * 0.06
        })),
        ...burst(cx, cy, 35, () => sparkle(cx, cy, '#ff4400', 9))
    ],
    duration: 1300, shake: 10, flash: 0.3
}));

// ═══════════════════════════════════════════════════════════
// 雷系
// ═══════════════════════════════════════════════════════════

reg('thunder_bolt', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'lightning', x: cx, y: cy - 120, life: 0.35, maxLife: 0.35, width: 0, height: 200, color: '#aaccff', glow: 20, blend: 'lighter', segments: 8 }),
        makeParticle({ type: 'lightning', x: cx + rand(-15, 15), y: cy - 100, life: 0.25, maxLife: 0.25, width: 0, height: 160, color: '#ffffff', glow: 24, blend: 'lighter', segments: 6, delay: 0.05 }),
        shockwave(cx, cy, '#6688ff', 90),
        ...burst(cx, cy, 20, () => sparkle(cx, cy, '#aabbff', 10))
    ],
    duration: 800, shake: 14, flash: 0.5
}));

reg('chain_lightning', (cx, cy) => ({
    particles: [
        ...[0, 1, 2].flatMap(i => [
            makeParticle({ type: 'lightning', x: cx + i * 50 - 50, y: cy - 80, life: 0.3, maxLife: 0.3, height: 150, color: '#88aaff', glow: 16, blend: 'lighter', segments: 5, delay: i * 0.08 }),
            ...burst(cx + i * 50 - 50, cy, 8, () => sparkle(cx, cy, '#ccddff', 6))
        ])
    ],
    duration: 1000, shake: 8, flash: 0.4
}));

reg('thunder_cross', (cx, cy) => ({
    particles: [
        beam(cx, cy, 0, 160, '#aaccff', 6),
        beam(cx, cy, Math.PI / 2, 160, '#aaccff', 6),
        beam(cx, cy, Math.PI / 4, 120, '#ffffff', 3),
        beam(cx, cy, -Math.PI / 4, 120, '#ffffff', 3),
        orb(cx, cy, '#6688ff', 65),
        ...burst(cx, cy, 25, () => sparkle(cx, cy, '#ddeeff', 8))
    ],
    duration: 900, shake: 12, flash: 0.45
}));

reg('spark_storm', (cx, cy) => ({
    particles: burst(cx, cy, 55, () => {
        const a = rand(0, TAU);
        return makeParticle({
            x: cx, y: cy, vx: Math.cos(a) * rand(5, 14), vy: Math.sin(a) * rand(5, 14),
            life: rand(0.2, 0.5), maxLife: 0.5, size: rand(1, 3),
            color: '#eeddff', glow: rand(8, 16), drag: 0.85, trail: true
        });
    }),
    duration: 900, flash: 0.3
}));

reg('plasma_orb', (cx, cy) => ({
    particles: [
        orb(cx, cy, '#8844ff', 55),
        orb(cx, cy, '#cc88ff', 35),
        ...ring(cx, cy, 20, 16, (a) => makeParticle({
            x: cx + Math.cos(a) * 20, y: cy + Math.sin(a) * 20,
            vx: Math.cos(a) * 4, vy: Math.sin(a) * 4,
            life: 0.7, maxLife: 0.7, size: 3, color: '#ddaaff', glow: 10, trail: true
        }))
    ],
    duration: 1100, flash: 0.2
}));

reg('volt_strike', (cx, cy) => ({
    particles: [
        slash(cx, cy, rand(-0.5, 0.5), 100, '#ccddff'),
        makeParticle({ type: 'lightning', x: cx, y: cy - 60, life: 0.4, maxLife: 0.4, height: 180, color: '#ffffff', glow: 22, blend: 'lighter', segments: 10 }),
        shockwave(cx, cy, '#8899ff', 100)
    ],
    duration: 900, shake: 12, flash: 0.5
}));

// ═══════════════════════════════════════════════════════════
// 自然 / 風 / 土
// ═══════════════════════════════════════════════════════════

reg('nature_bloom', (cx, cy) => ({
    particles: ring(cx, cy, 0, 16, (a) => makeParticle({
        x: cx, y: cy, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4,
        life: 1, maxLife: 1, size: 5, sizeEnd: 2,
        color: rand() > 0.5 ? '#88ff88' : '#ff88cc', shape: 'circle', glow: 6, drag: 0.95
    })).concat([orb(cx, cy, '#aaffaa', 45)]),
    duration: 1200
}));

reg('vine_whip', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'vine', x: cx - 80, y: cy, life: 0.6, maxLife: 0.6, width: 160, color: '#44aa44', glow: 4 }),
        ...burst(cx + 60, cy, 12, () => sparkle(cx + 60, cy, '#88ff88', 5))
    ],
    duration: 900, shake: 6
}));

reg('leaf_storm', (cx, cy) => ({
    particles: burst(cx, cy, 45, () => makeParticle({
        x: cx + rand(-80, 80), y: cy + rand(-80, 80),
        vx: rand(-5, 5), vy: rand(-5, 5),
        life: rand(0.8, 1.5), maxLife: 1.5,
        size: rand(3, 6), shape: 'diamond', color: rand() > 0.5 ? '#66cc44' : '#aaff66',
        rot: rand(0, TAU), vr: rand(-0.2, 0.2), drag: 0.96, gravity: 0.05
    })),
    duration: 1500
}));

reg('healing_petals', (cx, cy) => ({
    particles: burst(cx, cy, 35, () => makeParticle({
        x: cx + rand(-40, 40), y: cy + rand(20, 60),
        vx: rand(-1, 1), vy: rand(-3, -1),
        life: rand(1, 1.8), maxLife: 1.8,
        size: rand(4, 7), shape: 'diamond',
        color: rand() > 0.5 ? '#ffaacc' : '#ffccdd',
        glow: 6, gravity: 0.04, rot: rand(0, TAU), vr: rand(-0.05, 0.05), pulse: 3
    })).concat([orb(cx, cy, '#ffaacc', 40)]),
    duration: 1600
}));

reg('gale_force', (cx, cy) => ({
    particles: [
        ...Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * TAU;
            return makeParticle({
                type: 'arc', x: cx, y: cy, angle: a, life: 0.6, maxLife: 0.6,
                width: rand(60, 100), color: '#cceeff', glow: 4, blend: 'lighter', vr: 0.15
            });
        }),
        ...burst(cx, cy, 20, () => sparkle(cx, cy, '#aaddff', 7))
    ],
    duration: 1000, shake: 5
}));

reg('earth_spike', (cx, cy) => ({
    particles: ring(cx, cy, 0, 7, (a, i) => makeParticle({
        type: 'spike', x: cx, y: cy, angle: a, life: 0.7, maxLife: 0.7,
        width: rand(40, 70), color: '#aa8866', glow: 2, delay: i * 0.04
    })).concat([shockwave(cx, cy, '#886644', 70)]),
    duration: 1000, shake: 10
}));

reg('sandstorm', (cx, cy) => ({
    particles: burst(cx, cy, 70, () => makeParticle({
        x: cx + rand(-100, 100), y: cy + rand(-60, 60),
        vx: rand(3, 8), vy: rand(-2, 2),
        life: rand(0.5, 1.2), maxLife: 1.2, size: rand(1, 4),
        color: '#ddbb88', glow: 2, drag: 0.97
    })),
    duration: 1400
}));

// ═══════════════════════════════════════════════════════════
// 暗 / 虛空
// ═══════════════════════════════════════════════════════════

reg('dark_void', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'ring', x: cx, y: cy, life: 1, maxLife: 1, size: 80, sizeEnd: 10, color: '#220033', glow: 20, blend: 'source-over', pulse: 0 }),
        ...burst(cx, cy, 30, () => {
            const a = rand(0, TAU);
            return makeParticle({
                x: cx + Math.cos(a) * rand(20, 60), y: cy + Math.sin(a) * rand(20, 60),
                vx: -Math.cos(a) * rand(2, 5), vy: -Math.sin(a) * rand(2, 5),
                life: rand(0.5, 0.9), maxLife: 0.9, size: rand(2, 5),
                color: '#8844aa', glow: 8, drag: 0.95
            });
        }),
        orb(cx, cy, '#440066', 50)
    ],
    duration: 1300, flash: 0.1
}));

reg('shadow_slash', (cx, cy) => ({
    particles: [
        slash(cx, cy, rand(-0.4, 0.4), 120, '#6644aa'),
        slash(cx, cy, rand(-0.4, 0.4) + Math.PI, 100, '#220044'),
        ...burst(cx, cy, 20, () => sparkle(cx, cy, '#8866cc', 6))
    ],
    duration: 900, shake: 6
}));

reg('soul_drain', (cx, cy) => ({
    particles: ring(cx, cy, 60, 20, (a, _, __, x, y) => makeParticle({
        x, y, vx: (cx - x) * 0.05, vy: (cy - y) * 0.05,
        life: 0.9, maxLife: 0.9, size: 4, color: '#cc88ff', glow: 8, trail: true
    })).concat([orb(cx, cy, '#6622aa', 40)]),
    duration: 1200
}));

reg('abyss_wave', (cx, cy) => ({
    particles: [
        shockwave(cx, cy, '#331144', 120),
        makeParticle({ type: 'ring', x: cx, y: cy, life: 0.9, maxLife: 0.9, size: 20, sizeEnd: 100, color: '#442266', glow: 12, blend: 'lighter' }),
        ...burst(cx, cy, 25, () => sparkle(cx, cy, '#aa66cc', 5))
    ],
    duration: 1100, shake: 8
}));

reg('curse_sigil', (cx, cy) => ({
    particles: ring(cx, cy, 35, 6, (a) => makeParticle({
        type: 'beam', x: cx, y: cy, angle: a, life: 0.8, maxLife: 0.8, width: 70, height: 2, color: '#aa0044', glow: 8, blend: 'lighter'
    })).concat([
        makeParticle({ type: 'ring', x: cx, y: cy, life: 1, maxLife: 1, size: 10, sizeEnd: 55, color: '#ff0044', glow: 6, blend: 'lighter', vr: -0.08 }),
        ...burst(cx, cy, 15, () => sparkle(cx, cy, '#ff4488', 4))
    ]),
    duration: 1200, flash: 0.15
}));

// ═══════════════════════════════════════════════════════════
// 星象 / 特殊
// ═══════════════════════════════════════════════════════════

reg('starfall', (cx, cy) => ({
    particles: Array.from({ length: 12 }, (_, i) => makeParticle({
        type: 'streak', x: cx + rand(-100, 100), y: cy - rand(100, 200),
        vx: rand(-2, 2), vy: rand(8, 14),
        life: rand(0.5, 0.9), maxLife: 0.9, size: rand(2, 5),
        color: rand() > 0.5 ? '#ffffaa' : '#ffffff', glow: 12, gravity: 0.1, trail: true,
        delay: i * 0.06
    })).concat([shockwave(cx, cy, '#ffffcc', 90)]),
    duration: 1400, shake: 8, flash: 0.25
}));

reg('cosmic_ring', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'ring', x: cx, y: cy, life: 1.2, maxLife: 1.2, size: 10, sizeEnd: 110, color: '#aaccff', glow: 8, blend: 'lighter', vr: 0.05 }),
        makeParticle({ type: 'ring', x: cx, y: cy, life: 1, maxLife: 1, size: 15, sizeEnd: 80, color: '#ffccaa', glow: 6, blend: 'lighter', vr: -0.08, delay: 0.1 }),
        ...ring(cx, cy, 50, 12, (a, _, __, x, y) => makeParticle({
            x, y, vx: 0, vy: 0, life: 1, maxLife: 1, size: 3, color: '#ffffff', glow: 6, pulse: 5
        }))
    ],
    duration: 1500, flash: 0.15
}));

reg('nebula_mist', (cx, cy) => ({
    particles: burst(cx, cy, 50, () => makeParticle({
        x: cx + rand(-60, 60), y: cy + rand(-60, 60),
        vx: rand(-0.8, 0.8), vy: rand(-0.8, 0.8),
        life: rand(1, 2), maxLife: 2, size: rand(8, 20), sizeEnd: rand(20, 40),
        color: rand() > 0.33 ? '#8866ff' : (rand() > 0.5 ? '#ff66aa' : '#66aaff'),
        glow: 15, drag: 0.99, pulse: 1
    })),
    duration: 2000
}));

reg('arcane_explosion', (cx, cy) => ({
    particles: [
        orb(cx, cy, '#ff44aa', 80),
        orb(cx, cy, '#44aaff', 60),
        ...Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * TAU;
            return beam(cx, cy, a, rand(50, 90), i % 2 ? '#ff88cc' : '#88ccff', 4);
        }),
        ...burst(cx, cy, 40, () => sparkle(cx, cy, '#ffffff', 9))
    ],
    duration: 1200, shake: 12, flash: 0.4
}));

reg('time_distortion', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'ring', x: cx, y: cy, life: 1.5, maxLife: 1.5, size: 20, sizeEnd: 100, color: '#aaaaff', glow: 10, blend: 'lighter', vr: 0.2, pulse: 2 }),
        ...ring(cx, cy, 0, 24, (a, i) => makeParticle({
            x: cx, y: cy, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3,
            life: 1.2, maxLife: 1.2, size: 2,
            color: i % 3 === 0 ? '#ffffff' : '#8888ff', glow: 6,
            drag: 0.98, trail: true
        }))
    ],
    duration: 1600
}));

reg('dragon_breath', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'cone', x: cx - 80, y: cy, angle: 0, life: 0.7, maxLife: 0.7, width: 180, height: 60, color: '#ff4400', glow: 16, blend: 'lighter' }),
        ...burst(cx + 40, cy, 40, () => makeParticle({
            x: cx + rand(-20, 80), y: cy + rand(-30, 30),
            vx: rand(2, 8), vy: rand(-3, 3),
            life: rand(0.3, 0.7), maxLife: 0.7, size: rand(4, 10),
            color: rand() > 0.5 ? '#ff6600' : '#ffcc00', glow: 8, drag: 0.92
        }))
    ],
    duration: 1100, shake: 8, flash: 0.25
}));

reg('mirror_shield', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'hex', x: cx, y: cy, life: 1, maxLife: 1, size: 60, color: '#aaccff', glow: 8, blend: 'lighter', pulse: 2 }),
        ...ring(cx, cy, 45, 12, (a, _, __, x, y) => makeParticle({
            x, y, life: 0.8, maxLife: 0.8, size: 4, color: '#ffffff', glow: 10, pulse: 4
        }))
    ],
    duration: 1200, flash: 0.1
}));

reg('summon_circle', (cx, cy) => ({
    particles: [
        makeParticle({ type: 'ring', x: cx, y: cy, life: 1.5, maxLife: 1.5, size: 15, sizeEnd: 90, color: '#ffcc44', glow: 6, blend: 'lighter' }),
        ...ring(cx, cy, 40, 8, (a) => makeParticle({
            type: 'beam', x: cx, y: cy, angle: a, life: 1, maxLife: 1, width: 50, height: 2, color: '#ffaa00', glow: 6, blend: 'lighter'
        })),
        ...burst(cx, cy, 20, () => sparkle(cx, cy, '#ffdd66', 3))
    ],
    duration: 1600, flash: 0.2
}));

reg('spirit_orbs', (cx, cy) => ({
    particles: ring(cx, cy, 50, 8, (a, i, n, x, y) => makeParticle({
        x, y,
        orbitCx: cx, orbitCy: cy, orbitR: 50, orbitA: a, orbitSpeed: 2,
        life: 1.5, maxLife: 1.5, size: 8, color: ['#ff8888', '#88ff88', '#8888ff', '#ffff88'][i % 4],
        glow: 12, pulse: 3
    })),
    duration: 1800
}));

// ═══════════════════════════════════════════════════════════
// 引擎
// ═══════════════════════════════════════════════════════════

export const EFFECT_NAMES = {
    // 魔力寶貝 — 元素魔法
    ml_fire_bolt: '火焰魔法', ml_fire_ball: '火球術', ml_mega_flame: '大火炎',
    ml_hell_inferno: '地獄火', ml_explosion: '爆炎',
    ml_ice_bolt: '冰咒術', ml_ice_prison: '冰封牢獄', ml_blizzard_magic: '暴風雪',
    ml_thunder_bolt: '雷電術', ml_thunderstorm: '雷暴',
    ml_rock_throw: '落石', ml_earthquake: '地震',
    ml_wind_cutter: '風刃', ml_tornado: '龍捲風',
    ml_holy_light: '聖光', ml_holy_rain: '神聖之雨',
    ml_recover: '補血魔法', ml_heal_all: '強力補血', ml_revive: '復活',
    ml_sleep: '昏睡魔法', ml_poison: '毒魔法', ml_drain: '吸血魔法',
    ml_dark_curse: '暗黑咒縛', ml_water_splash: '水柱', ml_aqua_barrier: '水幕',
    ml_meteor: '隕石術', ml_ultimate: '究極魔法', ml_holy_cross: '神聖十字',
    ml_dark_nova: '暗之新星', ml_element_rage: '元素狂暴',
    // 魔力寶貝 — 物理
    ml_combo: '連擊', ml_power_slash: '諸刃', ml_qi_bullet: '氣功彈',
    ml_arrow_volley: '亂射', ml_guard_stance: '防御', ml_body_check: '崩擊',
    ml_flash_attack: '閃攻', ml_whirl_slash: '旋風斬', ml_protect: '聖盾',
    ml_reflect: '魔法反射', ml_mighty: '力量強化', ml_assassinate: '暗殺',
    ml_flame_pillar: '火焰柱', ml_ice_lance_field: '冰槍陣',
    ml_chain_combo: '連環斬', ml_sacred_weapon: '聖武一擊',
    // 全體大魔法
    ml_aoe_mega_flare: '全體·大火燄', ml_aoe_absolute_zero: '全體·絕對零度',
    ml_aoe_thunder_god: '全體·雷神制裁', ml_aoe_meteor_shower: '全體·隕石暴',
    ml_aoe_holy_judgment: '全體·聖域審判', ml_aoe_dark_apocalypse: '全體·暗黨末劫',
    ml_aoe_element_catastrophe: '全體·元素浩劫', ml_aoe_omega_burst: '全體·終極爆裂',
    ml_aoe_chaos_storm: '全體·混沌風暴', ml_aoe_glacial_end: '全體·冰河世紀',
    ml_aoe_inferno_world: '全體·煉獄焦土', ml_aoe_divine_wrath: '全體·天罰神怒',
    ml_aoe_plasma_nova: '全體·電漿新星', ml_aoe_aurora_cascade: '全體·極光瀑布',
    ml_aoe_prismatic_rain: '全體·稜光之雨', ml_aoe_void_supernova: '全體·虛空超新星',
    ml_aoe_solar_eruption: '全體·日炎噴發', ml_aoe_lunar_eclipse: '全體·月蝕暗影',
    ml_aoe_world_breaker: '全體·碎界', ml_aoe_genesis_light: '全體·創世聖光',
    ml_aoe_ragnarok: '全體·諸神黃昏', ml_aoe_stellar_collapse: '全體·星體崩壞',
    ml_aoe_empress_nova: '全體·女皇超新星', ml_aoe_quantum_storm: '全體·量子風暴'
};

export const SKILL_EFFECT_LIST = Object.keys(EFFECT_FACTORIES).map(id => ({
    id,
    name: EFFECT_NAMES[id] || id.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    category: categorize(id),
    style: id.startsWith('ml_aoe_') ? '全體大魔法' : id.startsWith('ml_') ? '魔力寶貝' : '經典試演'
}));

function categorize(id) {
    if (/^ml_aoe_/.test(id)) return '💥 全體大魔法';
    if (/^ml_(fire|mega|hell|explosion|flame|ember|phoenix|inferno)/.test(id)) return '🔥 火';
    if (/^ml_(ice|blizzard|frost|frozen|crystal|snow)/.test(id)) return '❄ 冰';
    if (/^ml_(thunder|chain|spark|plasma|volt|lightning)/.test(id)) return '⚡ 雷';
    if (/^ml_(rock|earth|sand|spike)/.test(id)) return '🪨 地';
    if (/^ml_(wind|tornado|gale|leaf)/.test(id)) return '🌪 風';
    if (/^ml_(holy|recover|heal|revive|bless|protect|sacred)/.test(id)) return '✨ 聖/補';
    if (/^ml_(sleep|poison|drain|dark|curse|shadow|abyss)/.test(id)) return '🌑 暗/狀態';
    if (/^ml_(water|aqua)/.test(id)) return '💧 水';
    if (/^ml_(combo|slash|qi|arrow|guard|body|flash|whirl|assassin|mighty|reflect|chain)/.test(id)) return '⚔ 物理';
    if (/^ml_/.test(id)) return '⭐ 魔力寶貝';
    if (/slash|cut|blade|braver|climhazzard|limit|sonic|whirlwind|meteor/.test(id)) return '劍技';
    if (/holy|divine|angel|bless|radiant|lux/.test(id)) return '光';
    if (/frost|ice|frozen|blizzard|crystal|snow/.test(id)) return '冰';
    if (/fire|inferno|flame|phoenix|ember|hell/.test(id)) return '火';
    if (/thunder|chain|spark|plasma|volt/.test(id)) return '雷';
    if (/nature|vine|leaf|healing|gale|earth|sand/.test(id)) return '自然';
    if (/dark|shadow|soul|abyss|curse/.test(id)) return '暗';
    return '特殊';
}

export class SkillParticleEngine {
    constructor(ctx, width, height) {
        this.ctx = ctx;
        this.width = width;
        this.height = height;
        this.particles = [];
        this.elapsed = 0;
        this.duration = 1500;
        this.shake = 0;
        this.flash = 0;
        this.flashDecay = 0;
        this.active = false;
        this.currentId = null;
        this._raf = null;
        this._lastTime = 0;
        this.onComplete = null;
        this.groundY = height * 0.55;
        this.casterX = width * 0.28;
        this.casterY = height * 0.55;
        this.drawBattleFloor = true;
        this.tint = 0;
        this.tintDecay = 0;
        this.tintColor = null;
    }

    /** @param {object} [options] casterX, casterY, groundY, drawBattleFloor */
    play(effectId, x, y, onComplete, options = {}) {
        const factory = EFFECT_FACTORIES[effectId];
        if (!factory) return false;

        const cx = x ?? this.width / 2;
        const cy = y ?? this.height / 2;
        this.groundY = options.groundY ?? cy;
        this.casterX = options.casterX ?? this.width * 0.28;
        this.casterY = options.casterY ?? this.groundY;
        if (options.drawBattleFloor != null) this.drawBattleFloor = options.drawBattleFloor;

        const ctx3 = {
            casterX: this.casterX, casterY: this.casterY,
            groundY: this.groundY, targetX: cx, targetY: cy
        };
        const result = factory(cx, cy, ctx3);

        this.particles = (result.particles || []).map(p => ({
            ...p,
            age: -(p.delay || 0),
            groundY: p.groundY ?? this.groundY
        }));
        this.duration = result.duration || 1500;
        this.shake = result.shake || 0;
        this.flash = result.flash || 0;
        this.flashDecay = this.flash;
        this.tint = result.tint || 0;
        this.tintDecay = this.tint;
        this.tintColor = result.tintColor || null;
        this.elapsed = 0;
        this.active = true;
        this.currentId = effectId;
        this.onComplete = typeof onComplete === 'function' ? onComplete : null;
        this._lastTime = performance.now();

        if (this._raf) cancelAnimationFrame(this._raf);
        this._tick();
        return true;
    }

    stop() {
        this.active = false;
        this.particles = [];
        if (this._raf) cancelAnimationFrame(this._raf);
        this._raf = null;
    }

    drawIdle() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);
        ctx.fillStyle = '#080810';
        ctx.fillRect(0, 0, this.width, this.height);
        if (this.drawBattleFloor) this._drawBattleGrid(ctx);
        this._drawUnitMarkers(ctx);
    }

    _drawUnitMarkers(ctx) {
        const gy = this.groundY;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(this.casterX, gy + 4, 16, 5, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(68,102,170,0.85)';
        ctx.fillRect(this.casterX - 12, gy - 44, 24, 44);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(this.width / 2, gy + 4, 16, 5, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(170,68,68,0.85)';
        ctx.fillRect(this.width / 2 - 12, gy - 44, 24, 44);
        ctx.restore();
    }

    _project(p) {
        const z = p.z ?? 0;
        const groundY = p.groundY ?? p.y;
        const scale = 1 + z * 0.007;
        return {
            sx: p.x,
            sy: p.y - z * PERSP_K,
            scale,
            groundY,
            shadowRx: Math.max(2, (p.size || 4) * 0.45 * (1 - z * 0.003)),
            shadowRy: Math.max(1, (p.size || 4) * 0.18 * (1 - z * 0.003))
        };
    }

    _drawShadow(ctx, p, alpha) {
        const z = p.z ?? 0;
        if (z < 3 && p.type !== 'projectile' && p.type !== 'meteorFall') return;
        const proj = this._project(p);
        ctx.save();
        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.beginPath();
        ctx.ellipse(proj.sx, proj.groundY, proj.shadowRx, proj.shadowRy, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
    }

    _tick() {
        const now = performance.now();
        const spd = typeof window.getBattlePlaybackSpeed === 'function'
            ? window.getBattlePlaybackSpeed()
            : Math.max(1, Math.min(3, Math.floor(Number(window.battlePlaybackSpeed) || 1)));
        const dt = Math.min((now - this._lastTime) / 1000, 0.05) * spd;
        this._lastTime = now;
        this.elapsed += dt * 1000;

        this._update(dt);
        this._draw();

        if (this.elapsed < this.duration || this.particles.some(p => p.life > 0 && p.age >= 0)) {
            this._raf = requestAnimationFrame(() => this._tick());
        } else {
            this.active = false;
            this._raf = null;
            const cb = this.onComplete;
            if (cb) cb();
        }
    }

    _update(dt) {
        if (this.shake > 0.5) this.shake *= 0.85;
        else this.shake = 0;
        if (this.flashDecay > 0) this.flashDecay -= dt * 2;
        if (this.tintDecay > 0) this.tintDecay -= dt * 0.8;

        for (const p of this.particles) {
            p.age = (p.age ?? 0) + dt;
            if (p.age < 0) continue;

            p.life -= dt / p.maxLife;
            if (p.life <= 0) continue;

            if (p.type === 'projectile' || p.type === 'meteorFall') {
                const t = 1 - p.life / p.maxLife;
                const ease = p.type === 'meteorFall' ? easeIn(Math.min(t * 1.3, 1)) : easeIn(Math.min(t * 1.4, 1));
                p.x = lerp(p.sx, p.tx, ease);
                p.y = lerp(p.sy, p.ty, ease);
                p.z = Math.sin(ease * Math.PI) * (p.zPeak || 50);
            } else if (p.orbitCx != null) {
                p.orbitA += (p.orbitSpeed || 1) * dt;
                p.x = p.orbitCx + Math.cos(p.orbitA) * p.orbitR;
                p.y = p.orbitCy + Math.sin(p.orbitA) * p.orbitR;
            } else {
                p.vx = (p.vx || 0) * (p.drag ?? 1);
                p.vy = (p.vy || 0) * (p.drag ?? 1);
                p.vx += (p.ax || 0) * dt * 60;
                p.vy += ((p.ay || 0) + (p.gravity || 0)) * dt * 60;
                p.x += p.vx;
                p.y += p.vy;
                if (p.zGravity || p.vz != null) {
                    p.vz = (p.vz || 0) - (p.zGravity || 0) * dt * 60;
                    p.z = Math.max(0, (p.z || 0) + p.vz * dt * 60);
                }
            }

            p.rot = (p.rot || 0) + (p.vr || 0);

            if (p.trail && Math.random() > 0.55) {
                this.particles.push(makeParticle({
                    x: p.x, y: p.y, z: Math.max(0, (p.z || 0) - 5),
                    vx: 0, vy: 0, life: 0.2, maxLife: 0.2,
                    size: (p.size || 4) * 0.45, sizeEnd: 0,
                    color: p.color, glow: (p.glow || 8) * 0.4, blend: p.blend,
                    groundY: p.groundY
                }));
            }
        }

        this.particles = this.particles.filter(p => p.life > 0 || p.age < 0);
    }

    _drawBattleGrid(ctx) {
        const gy = this.groundY;
        const vanishX = this.width / 2;
        const vanishY = gy - 120;

        ctx.save();
        ctx.strokeStyle = 'rgba(60,80,120,0.25)';
        ctx.lineWidth = 1;
        for (let i = -4; i <= 4; i++) {
            const bx = this.width / 2 + i * 55;
            ctx.beginPath();
            ctx.moveTo(vanishX, vanishY);
            ctx.lineTo(bx + i * 8, gy + 40);
            ctx.stroke();
        }
        for (let j = 0; j < 5; j++) {
            const t = j / 5;
            const y = lerp(vanishY, gy + 30, t);
            const halfW = lerp(10, this.width * 0.48, t);
            ctx.beginPath();
            ctx.moveTo(vanishX - halfW, y);
            ctx.lineTo(vanishX + halfW, y);
            ctx.stroke();
        }
        ctx.fillStyle = 'rgba(30,45,70,0.35)';
        ctx.beginPath();
        ctx.moveTo(0, gy + 35);
        ctx.lineTo(this.width, gy + 35);
        ctx.lineTo(this.width, this.height);
        ctx.lineTo(0, this.height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    _draw() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);

        if (this.drawBattleFloor) {
            ctx.fillStyle = '#080810';
            ctx.fillRect(0, 0, this.width, this.height);
            this._drawBattleGrid(ctx);
            this._drawUnitMarkers(ctx);
        }

        if (this.flashDecay > 0) {
            ctx.fillStyle = `rgba(255,255,255,${this.flashDecay * 0.6})`;
            ctx.fillRect(0, 0, this.width, this.height);
        }
        if (this.tintDecay > 0 && this.tintColor) {
            ctx.save();
            ctx.globalAlpha = this.tintDecay * 0.55;
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = this.tintColor;
            ctx.fillRect(0, 0, this.width, this.height);
            ctx.restore();
        }

        const ox = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
        const oy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;

        ctx.save();
        ctx.translate(ox, oy);

        const sorted = [...this.particles].sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
        for (const p of sorted) {
            if (p.age < 0) continue;
            const alpha = Math.max(0, p.life);
            this._drawShadow(ctx, p, alpha);
            this._drawParticle(ctx, p);
        }

        ctx.restore();
    }

    _drawParticle(ctx, p) {
        const t = 1 - p.life / p.maxLife;
        const alpha = Math.max(0, p.life);
        const proj = this._project(p);
        const size = lerp(p.size, p.sizeEnd ?? p.size, easeOut(t)) * proj.scale;
        const color = p.colorEnd ? lerpColor(p.color, p.colorEnd, t) : p.color;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.globalCompositeOperation = p.blend || 'source-over';
        if (p.glow) { ctx.shadowColor = color; ctx.shadowBlur = p.glow * alpha; }
        ctx.translate(proj.sx, proj.sy);

        switch (p.type) {
            case 'slash':
            case 'beam':
                this._drawBeam(ctx, p, color, alpha);
                break;
            case 'ring':
                this._drawRingAt(ctx, p, color, alpha, size);
                break;
            case 'lightning':
                this._drawLightningAt(ctx, p, color, alpha);
                break;
            case 'streak':
                this._drawStreakAt(ctx, p, color, alpha, size);
                break;
            case 'vine':
                this._drawVineAt(ctx, p, color, alpha);
                break;
            case 'spike':
                this._drawSpikeAt(ctx, p, color, alpha, t);
                break;
            case 'arc':
                this._drawArcAt(ctx, p, color, alpha, t);
                break;
            case 'cone':
                this._drawConeAt(ctx, p, color, alpha, t);
                break;
            case 'hex':
                this._drawHexAt(ctx, p, color, alpha, size);
                break;
            case 'magicCircle':
                this._drawMagicCircle(ctx, p, color, alpha, size);
                break;
            case 'pillar':
                this._drawPillar(ctx, p, color, alpha, t);
                break;
            case 'projectile':
            case 'meteorFall':
                this._drawProjectile(ctx, p, color, alpha, size);
                break;
            case 'groundRipple':
                this._drawGroundRipple(ctx, p, color, alpha, size);
                break;
            case 'star':
                this._drawStar(ctx, p, color, alpha, size);
                break;
            case 'cross':
                this._drawCross(ctx, p, color, alpha, size);
                break;
            case 'note':
                this._drawNote(ctx, p, color, alpha, size);
                break;
            case 'bubble':
                this._drawBubble(ctx, p, color, alpha, size);
                break;
            case 'nova':
                this._drawNova(ctx, p, color, alpha, size, t);
                break;
            case 'aurora':
                this._drawAurora(ctx, p, color, alpha, t);
                break;
            case 'chromatic':
                this._drawChromatic(ctx, p, alpha, size, t);
                break;
            default:
                this._drawDotAt(ctx, p, color, alpha, size);
        }

        ctx.shadowBlur = 0;
        ctx.restore();
    }

    _drawDotAt(ctx, p, color, alpha, size) {
        const pulse = p.pulse ? 1 + Math.sin(this.elapsed * 0.01 * p.pulse) * 0.2 : 1;
        const s = size * pulse;
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = color;
        if (p.shape === 'square') {
            ctx.fillRect(-s / 2, -s / 2, s, s);
        } else if (p.shape === 'diamond') {
            ctx.beginPath();
            ctx.moveTo(0, -s); ctx.lineTo(s * 0.6, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.6, 0);
            ctx.closePath(); ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(0.5, s / 2), 0, TAU);
            ctx.fill();
        }
    }

    _drawBeam(ctx, p, color, alpha) {
        const t = 1 - p.life / p.maxLife;
        const len = p.width * easeOut(t);
        ctx.rotate(p.angle || 0);
        const grad = ctx.createLinearGradient(0, 0, len, 0);
        grad.addColorStop(0, rgba(color, 0));
        grad.addColorStop(0.3, rgba(color, alpha * 0.6));
        grad.addColorStop(0.7, rgba('#ffffff', alpha));
        grad.addColorStop(1, rgba(color, 0));
        ctx.strokeStyle = grad;
        ctx.lineWidth = p.height || 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(len, 0);
        ctx.stroke();
        if (p.type === 'slash') {
            ctx.strokeStyle = rgba('#ffffff', alpha * 0.8);
            ctx.lineWidth = (p.height || 4) * 0.35;
            ctx.stroke();
        }
    }

    _drawRingAt(ctx, p, color, alpha, size) {
        const t = 1 - p.life / p.maxLife;
        const r = lerp(p.size, p.sizeEnd ?? p.size * 2, easeOut(t));
        ctx.strokeStyle = rgba(color, alpha * 0.8);
        ctx.lineWidth = Math.max(1, 3 * alpha);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, r), 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = rgba('#ffffff', alpha * 0.35);
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    _drawLightningAt(ctx, p, color, alpha) {
        const t = 1 - p.life / p.maxLife;
        const h = (p.height || 150) * easeOut(t);
        const segs = p.segments || 6;
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let i = 1; i <= segs; i++) {
            const sy = (h / segs) * i;
            const sx = i < segs ? rand(-18, 18) : 0;
            ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.strokeStyle = rgba('#ffffff', alpha * 0.7);
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    _drawStreakAt(ctx, p, color, alpha, size) {
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-(p.vx || 0) * 3, -(p.vy || 0) * 3);
        ctx.stroke();
    }

    _drawVineAt(ctx, p, color, alpha) {
        const t = 1 - p.life / p.maxLife;
        const len = (p.width || 120) * easeOutBack(Math.min(t * 1.2, 1));
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let i = 1; i <= 8; i++) {
            ctx.lineTo((len / 8) * i, Math.sin(i * 0.8 + t * 4) * 12);
        }
        ctx.stroke();
    }

    _drawSpikeAt(ctx, p, color, alpha, t) {
        const len = (p.width || 50) * easeOutBack(Math.min(t * 1.5, 1));
        ctx.rotate(p.angle || 0);
        ctx.fillStyle = rgba(color, alpha);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(len, -8);
        ctx.lineTo(len, 8);
        ctx.closePath();
        ctx.fill();
    }

    _drawArcAt(ctx, p, color, alpha, t) {
        const r = (p.width || 80) * easeOut(t);
        ctx.strokeStyle = rgba(color, alpha * 0.6);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, p.angle || 0, (p.angle || 0) + Math.PI * 0.6);
        ctx.stroke();
    }

    _drawConeAt(ctx, p, color, alpha, t) {
        const w = (p.width || 150) * easeOut(t);
        const h = (p.height || 50) * easeOut(t);
        ctx.rotate(p.angle || 0);
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, rgba(color, alpha * 0.2));
        grad.addColorStop(0.6, rgba(color, alpha * 0.7));
        grad.addColorStop(1, rgba('#ffffff', alpha * 0.3));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -h / 2);
        ctx.lineTo(w, 0);
        ctx.lineTo(0, h / 2);
        ctx.closePath();
        ctx.fill();
    }

    _drawHexAt(ctx, p, color, alpha, size) {
        const s = size;
        ctx.rotate(this.elapsed * 0.001 + (p.rot || 0));
        ctx.strokeStyle = rgba(color, alpha * 0.7);
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU - Math.PI / 6;
            const px = Math.cos(a) * s, py = Math.sin(a) * s;
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = rgba(color, alpha * 0.15);
        ctx.fill();
    }

    _drawMagicCircle(ctx, p, color, alpha, size) {
        const t = 1 - p.life / p.maxLife;
        const r = lerp(p.size, p.sizeEnd ?? p.size * 2, easeOut(t));
        ctx.rotate((p.vr || 0) * this.elapsed * 0.01);
        ctx.scale(1, 0.38);
        ctx.strokeStyle = rgba(color, alpha * (p.inner ? 0.5 : 0.85));
        ctx.lineWidth = p.inner ? 1 : 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, r), 0, TAU);
        ctx.stroke();
        if (!p.inner) {
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * TAU;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
                ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
                ctx.stroke();
            }
        }
    }

    _drawPillar(ctx, p, color, alpha, t) {
        const h = (p.height || 120) * easeOut(Math.min(t * 1.4, 1));
        const w = (p.width || 30) * (0.6 + easeOut(t) * 0.4);
        const grad = ctx.createLinearGradient(0, 0, 0, -h);
        grad.addColorStop(0, rgba(color, alpha * 0.9));
        grad.addColorStop(0.5, rgba('#ffffff', alpha * 0.5));
        grad.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(-w / 2, -h, w, h);
        ctx.strokeStyle = rgba('#ffffff', alpha * 0.4);
        ctx.lineWidth = 1;
        ctx.strokeRect(-w / 2, -h, w, h);
    }

    _drawProjectile(ctx, p, color, alpha, size) {
        ctx.fillStyle = rgba(color, alpha);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, size / 2), 0, TAU);
        ctx.fill();
        ctx.fillStyle = rgba('#ffffff', alpha * 0.7);
        ctx.beginPath();
        ctx.arc(-size * 0.15, -size * 0.15, size * 0.2, 0, TAU);
        ctx.fill();
    }

    _drawGroundRipple(ctx, p, color, alpha, size) {
        const t = 1 - p.life / p.maxLife;
        const r = lerp(p.size, p.sizeEnd ?? p.size * 2, easeOut(t));
        ctx.scale(1, 0.32);
        ctx.strokeStyle = rgba(color, alpha * 0.7);
        ctx.lineWidth = 2.5 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, r), 0, TAU);
        ctx.stroke();
    }

    _drawStar(ctx, p, color, alpha, size) {
        const s = size;
        ctx.fillStyle = rgba(color, alpha);
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            const a = (i / 4) * TAU - Math.PI / 4;
            const a2 = a + Math.PI / 4;
            i === 0 ? ctx.moveTo(Math.cos(a) * s, Math.sin(a) * s) : ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
            ctx.lineTo(Math.cos(a2) * s * 0.25, Math.sin(a2) * s * 0.25);
        }
        ctx.closePath();
        ctx.fill();
    }

    _drawCross(ctx, p, color, alpha, size) {
        const s = size;
        ctx.fillStyle = rgba(color, alpha);
        ctx.fillRect(-s * 0.12, -s, s * 0.24, s * 2);
        ctx.fillRect(-s, -s * 0.12, s * 2, s * 0.24);
    }

    _drawNote(ctx, p, color, alpha, size) {
        const s = size;
        ctx.fillStyle = rgba(color, alpha);
        ctx.beginPath();
        ctx.arc(-s * 0.2, s * 0.1, s * 0.35, 0, TAU);
        ctx.fill();
        ctx.fillRect(-s * 0.05, -s * 0.9, s * 0.12, s);
        ctx.beginPath();
        ctx.moveTo(s * 0.07, -s * 0.9);
        ctx.quadraticCurveTo(s * 0.5, -s * 0.5, s * 0.35, 0);
        ctx.lineWidth = s * 0.12;
        ctx.strokeStyle = rgba(color, alpha);
        ctx.stroke();
    }

    _drawBubble(ctx, p, color, alpha, size) {
        const s = size;
        ctx.strokeStyle = rgba(color, alpha * 0.8);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, s / 2, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = rgba(color, alpha * 0.25);
        ctx.fill();
        ctx.fillStyle = rgba('#ffffff', alpha * 0.5);
        ctx.beginPath();
        ctx.arc(-s * 0.15, -s * 0.15, s * 0.12, 0, TAU);
        ctx.fill();
    }

    _drawNova(ctx, p, color, alpha, size, t) {
        const r = size;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, r));
        grad.addColorStop(0, rgba('#ffffff', alpha));
        grad.addColorStop(0.25, rgba(p.color2 || color, alpha * 0.95));
        grad.addColorStop(0.55, rgba(color, alpha * 0.65));
        grad.addColorStop(0.85, rgba(color, alpha * 0.2));
        grad.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, r), 0, TAU);
        ctx.fill();
        ctx.strokeStyle = rgba('#ffffff', alpha * 0.5);
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    _drawAurora(ctx, p, color, alpha, t) {
        const w = (p.width || 200) * easeOut(Math.min(t * 1.2, 1));
        const h = (p.height || 60) * (0.5 + Math.sin(t * Math.PI) * 0.5);
        ctx.rotate(p.vr || 0);
        for (let layer = 0; layer < 3; layer++) {
            const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
            grad.addColorStop(0, rgba(layer === 1 ? p.color2 : color, 0));
            grad.addColorStop(0.3, rgba(color, alpha * 0.35));
            grad.addColorStop(0.5, rgba('#ffffff', alpha * 0.25));
            grad.addColorStop(0.7, rgba(p.color2 || color, alpha * 0.35));
            grad.addColorStop(1, rgba(color, 0));
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(-w / 2, h / 2);
            for (let i = 0; i <= 12; i++) {
                const x = -w / 2 + (w / 12) * i;
                const y = Math.sin(i * 0.8 + t * 6 + layer) * h * 0.35 - layer * 8;
                ctx.lineTo(x, y);
            }
            ctx.lineTo(w / 2, h / 2);
            ctx.closePath();
            ctx.fill();
        }
    }

    _drawChromatic(ctx, p, alpha, size, t) {
        const s = size * (1 + Math.sin(this.elapsed * 0.012) * 0.15);
        const colors = p.colors || PAL.prism;
        for (let i = 0; i < colors.length; i++) {
            const a = (i / colors.length) * TAU + this.elapsed * 0.002;
            ctx.save();
            ctx.rotate(a);
            const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, s);
            grad.addColorStop(0, rgba(colors[i], alpha * 0.8));
            grad.addColorStop(0.6, rgba(colors[i], alpha * 0.25));
            grad.addColorStop(1, rgba(colors[i], 0));
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, s, 0, TAU);
            ctx.fill();
            ctx.restore();
        }
        ctx.fillStyle = rgba('#ffffff', alpha * 0.9);
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.25, 0, TAU);
        ctx.fill();
    }
}

export { EFFECT_FACTORIES };
