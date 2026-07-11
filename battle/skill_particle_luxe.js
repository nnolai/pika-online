/**
 * 魔力寶貝 — 豪華版技能粒子 (Luxe)
 * 鮮艷色彩 · 火焰/冰霜/雷電專用粒子 · 全體大魔法
 */

const TAU = Math.PI * 2;
const PERSP_K = 0.58;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - (1 - t) ** 3;
const easeIn = t => t ** 3;
const easeOutBack = t => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const pick = arr => arr[randInt(0, arr.length - 1)];

function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
function lerpColor(c1, c2, t) {
    const a = hexToRgb(c1), b = hexToRgb(c2);
    return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

export function ndcToScreen(ndcX, ndcY, width, height) {
    return { x: (ndcX * 0.5 + 0.5) * width, y: (-(ndcY * 0.5) + 0.5) * height };
}

const VIVID = {
    fire: ['#ff0033', '#ff3300', '#ff7700', '#ffbb00', '#ffff66', '#ffffff'],
    ice: ['#0066ff', '#22aaff', '#66ddff', '#aaeeff', '#ffffff'],
    thunder: ['#4400ff', '#7744ff', '#bbaaff', '#ffffff', '#eeddff'],
    holy: ['#ff9900', '#ffcc22', '#ffff88', '#ffffff'],
    water: ['#0088ff', '#22ccff', '#88eeff', '#ffffff'],
    wind: ['#44ffaa', '#88ffcc', '#ccffee', '#ffffff'],
    dark: ['#6600aa', '#aa22cc', '#ff44aa', '#ff88dd'],
    nature: ['#22cc44', '#66ff88', '#ccffaa'],
    gold: ['#ffaa00', '#ffdd44', '#ffffaa', '#ffffff']
};

function makeParticle(cfg) {
    return {
        type: 'dot', x: 0, y: 0, vx: 0, vy: 0, size: 3, sizeEnd: 0,
        rot: 0, vr: 0, life: 1, maxLife: 1, color: '#fff', colorEnd: null,
        glow: 10, blend: 'lighter', shape: 'circle', trail: false, gravity: 0, drag: 1,
        z: 0, vz: 0, zGravity: 0, groundY: null, sx: 0, sy: 0, tx: 0, ty: 0, zPeak: 50,
        ...cfg
    };
}

const FACTORIES = {};
function reg(id, fn) { FACTORIES[id] = fn; }

function burst(n, fn) { const o = []; for (let i = 0; i < n; i++) o.push(fn(i, n)); return o; }
function mgCtx(cx, cy, ctx) {
    const groundY = ctx?.groundY ?? cy;
    return { cx, cy, groundY, casterX: ctx?.casterX ?? cx - 130, casterY: ctx?.casterY ?? groundY };
}
function fieldPts(cx, gy, w, h, n) {
    return Array.from({ length: n }, () => ({ x: cx + rand(-w, w), y: gy + rand(-h, h) }));
}

function luxeCircle(cx, gy, color, r, delay = 0) {
    return [
        makeParticle({ type: 'luxeCircle', x: cx, y: gy, groundY: gy, life: 1, maxLife: 1, delay,
            size: 6, sizeEnd: r, color, color2: '#fff8cc', glow: 14, blend: 'lighter', vr: 0.08 }),
        makeParticle({ type: 'luxeCircle', x: cx, y: gy, groundY: gy, inner: true, life: 0.85, maxLife: 0.85,
            delay: delay + 0.05, size: 4, sizeEnd: r * 0.55, color: '#ffffff', glow: 8, blend: 'lighter', vr: -0.12 })
    ];
}

function makeFlame(x, y, gy, opts = {}) {
    const c = pick(VIVID.fire);
    return makeParticle({
        type: 'flame', x, y, groundY: gy,
        vx: rand(-1.2, 1.2), vy: rand(-5.5, -2),
        z: rand(8, 55), vz: rand(0.4, 1.8),
        life: rand(0.45, 1), maxLife: 1,
        size: rand(10, 22), sizeEnd: rand(2, 6),
        color: opts.color || c, colorEnd: pick(['#ffcc00', '#ffff66', '#ff8800']),
        glow: rand(14, 24), blend: 'lighter', drag: 0.97, flicker: true,
        delay: opts.delay || 0
    });
}

function makeEmber(x, y, gy, delay = 0) {
    return makeParticle({
        type: 'ember', x, y, groundY: gy,
        vx: rand(-2, 2), vy: rand(-6, -2.5),
        z: rand(5, 45), life: rand(0.5, 1.1), maxLife: 1.1,
        size: rand(2, 6), color: pick(VIVID.fire), glow: rand(10, 18),
        blend: 'lighter', trail: true, delay
    });
}

function fireZone(cx, gy, spread, n, delay = 0) {
    return burst(n, () => makeFlame(cx + rand(-spread, spread), gy + rand(-8, 4), gy, { delay: delay + rand(0, 0.35) }));
}

function emberRain(cx, gy, spread, n, delay = 0) {
    return burst(n, () => makeEmber(cx + rand(-spread, spread), gy, gy, delay + rand(0, 0.4)));
}

function smokeWisp(cx, gy, spread, n, delay = 0) {
    return burst(n, () => makeParticle({
        type: 'smoke', x: cx + rand(-spread, spread), y: gy + rand(-5, 10), groundY: gy,
        vx: rand(-0.6, 0.6), vy: rand(-2.5, -0.8), z: rand(15, 60),
        life: rand(0.8, 1.5), maxLife: 1.5, size: rand(12, 28), sizeEnd: rand(30, 50),
        color: '#331100', colorEnd: '#884422', glow: 4, blend: 'source-over', delay: delay + rand(0, 0.3)
    }));
}

function luxeNova(cx, cy, gy, color, color2, maxR, delay = 0) {
    return makeParticle({
        type: 'nova', x: cx, y: cy, groundY: gy, life: 1, maxLife: 1, delay,
        size: 18, sizeEnd: maxR, color, color2: color2 || '#ffffff', glow: 32, blend: 'lighter', z: 40
    });
}

function luxePillar(cx, gy, color, h, delay = 0, w = 36) {
    return makeParticle({
        type: 'luxePillar', x: cx, y: gy, groundY: gy, life: 0.9, maxLife: 0.9, delay,
        height: h, width: w, color, color2: '#ffffff', glow: 22, blend: 'lighter'
    });
}

function hitStar(cx, cy, gy, color, delay = 0) {
    return makeParticle({
        type: 'star', x: cx, y: cy, groundY: gy, life: 0.5, maxLife: 0.5, delay,
        size: 10, sizeEnd: 36, color: color || '#ffffff', glow: 20, blend: 'lighter', z: 25
    });
}

function iceShard(x, y, gy, delay = 0) {
    return makeParticle({
        type: 'iceShard', x, y, groundY: gy,
        vx: rand(-2, 2), vy: rand(-4, -1), z: rand(10, 50),
        life: rand(0.6, 1.1), maxLife: 1.1, delay,
        size: rand(6, 14), color: pick(VIVID.ice), colorEnd: '#ffffff',
        glow: rand(10, 16), blend: 'lighter', rot: rand(0, TAU), vr: rand(-0.15, 0.15)
    });
}

function boltStrike(x, y, gy, delay = 0) {
    return makeParticle({
        type: 'bolt', x, y: y - 150, groundY: gy, life: 0.35, maxLife: 0.35, delay,
        height: 180, color: pick(VIVID.thunder), glow: 26, blend: 'lighter', segments: 8, z: 70
    });
}

// ═══ 單體 / 中範圍 — 豪華元素魔法 ═══

reg('luxe_fire_magic', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...luxeCircle(m.casterX, m.casterY, '#ff6600', 42, 0),
            makeParticle({ type: 'fireball', sx: m.casterX, sy: m.casterY - 35, tx: m.cx, ty: m.cy - 15,
                x: m.casterX, y: m.casterY, life: 0.55, maxLife: 0.55, delay: 0.22, size: 18,
                color: '#ff4400', color2: '#ffff00', glow: 24, blend: 'lighter', zPeak: 60, groundY: m.groundY, trail: true }),
            ...fireZone(m.cx, m.groundY, 45, 35, 0.55),
            ...emberRain(m.cx, m.groundY, 50, 25, 0.5),
            hitStar(m.cx, m.cy - 12, m.groundY, '#ffff88', 0.58)
        ],
        duration: 1400, shake: 10, flash: 0.3, tint: 0.35, tintColor: 'rgba(255,80,0,0.28)'
    };
});

reg('luxe_fire_burn', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ff4400', 58, 0),
            ...fireZone(m.cx, m.groundY, 65, 55, 0.2),
            ...emberRain(m.cx, m.groundY, 70, 40, 0.15),
            ...smokeWisp(m.cx, m.groundY, 55, 12, 0.35),
            luxeNova(m.cx, m.cy - 15, m.groundY, '#ff5500', '#ffff44', 95, 0.45),
            makeParticle({ type: 'burnGround', x: m.cx, y: m.groundY, groundY: m.groundY,
                life: 1.2, maxLife: 1.2, delay: 0.25, size: 20, sizeEnd: 85, color: '#ff2200', glow: 12, blend: 'lighter' })
        ],
        duration: 1800, shake: 12, flash: 0.35, tint: 0.4, tintColor: 'rgba(255,60,0,0.32)'
    };
});

reg('luxe_fireball', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ff8800', 52, 0),
            makeParticle({ type: 'fireball', sx: m.casterX, sy: m.casterY - 40, tx: m.cx, ty: m.cy - 20,
                x: m.casterX, y: m.casterY, life: 0.6, maxLife: 0.6, delay: 0.3, size: 24,
                color: '#ff2200', color2: '#ffdd00', glow: 28, blend: 'lighter', zPeak: 70, groundY: m.groundY, trail: true }),
            ...fireZone(m.cx, m.groundY, 55, 45, 0.65),
            luxeNova(m.cx, m.cy - 18, m.groundY, '#ff6600', '#ffffff', 110, 0.72),
            ...emberRain(m.cx, m.groundY, 60, 30, 0.68)
        ],
        duration: 1600, shake: 14, flash: 0.4, tint: 0.38, tintColor: 'rgba(255,100,0,0.3)'
    };
});

reg('luxe_mega_flame', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ff3300', 72, 0),
            ...luxeCircle(m.cx, m.groundY, '#ffcc00', 50, 0.08),
            luxePillar(m.cx, m.groundY, '#ff5500', 175, 0.28, 48),
            ...fireZone(m.cx, m.groundY, 75, 70, 0.3),
            ...emberRain(m.cx, m.groundY, 80, 50, 0.35),
            ...smokeWisp(m.cx, m.groundY, 60, 15, 0.4),
            luxeNova(m.cx, m.cy - 25, m.groundY, '#ff4400', '#ffff88', 130, 0.5)
        ],
        duration: 2000, shake: 16, flash: 0.45, tint: 0.42, tintColor: 'rgba(255,70,0,0.35)'
    };
});

reg('luxe_hell_inferno', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 50, 15, 5);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#cc0000', 80, 0),
            ...pts.flatMap((pt, i) => [
                luxePillar(pt.x, pt.y, pick(VIVID.fire), rand(120, 170), 0.25 + i * 0.07, rand(28, 40)),
                ...fireZone(pt.x, pt.y, 25, 20, 0.35 + i * 0.05)
            ]),
            ...fireZone(m.cx, m.groundY, 90, 80, 0.2),
            luxeNova(m.cx, m.cy - 30, m.groundY, '#ff0000', '#ffaa00', 150, 0.55),
            ...emberRain(m.cx, m.groundY, 90, 60, 0.5)
        ],
        duration: 2200, shake: 20, flash: 0.5, tint: 0.45, tintColor: 'rgba(200,20,0,0.38)'
    };
});

reg('luxe_phoenix', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const wings = Array.from({ length: 24 }, (_, i) => {
        const wing = i < 12 ? -1 : 1;
        const t = (i % 12) / 12;
        return makeFlame(m.cx + wing * t * 70, m.groundY + 20 - t * 100, m.groundY, {
            delay: 0.2 + t * 0.08, color: t > 0.5 ? '#ff4400' : '#ffcc00'
        });
    });
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ffaa00', 65, 0),
            ...wings,
            luxeNova(m.cx, m.cy - 40, m.groundY, '#ff8800', '#ffffff', 120, 0.65),
            ...emberRain(m.cx, m.groundY, 75, 45, 0.5)
        ],
        duration: 2100, shake: 14, flash: 0.4, tint: 0.4, tintColor: 'rgba(255,150,0,0.28)'
    };
});

reg('luxe_ice_crystal', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...luxeCircle(m.casterX, m.casterY, '#44ccff', 40, 0),
            makeParticle({ type: 'projectile', sx: m.casterX, sy: m.casterY - 30, tx: m.cx, ty: m.cy - 10,
                x: m.casterX, y: m.casterY, life: 0.5, maxLife: 0.5, delay: 0.2, size: 14,
                color: '#88eeff', glow: 18, blend: 'lighter', zPeak: 50, groundY: m.groundY, trail: true }),
            ...burst(20, () => iceShard(m.cx + rand(-40, 40), m.cy + rand(-30, 10), m.groundY, 0.48)),
            hitStar(m.cx, m.cy - 10, m.groundY, '#ccffff', 0.52),
            luxeNova(m.cx, m.cy - 12, m.groundY, '#66ccff', '#ffffff', 80, 0.55)
        ],
        duration: 1500, shake: 8, flash: 0.25, tint: 0.3, tintColor: 'rgba(80,180,255,0.22)'
    };
});

reg('luxe_frozen_world', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 60, 20, 8);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#0088ff', 70, 0),
            makeParticle({ type: 'aurora', x: m.cx, y: m.groundY - 100, groundY: m.groundY,
                life: 1.2, maxLife: 1.2, delay: 0.1, width: 280, height: 80,
                color: '#2288ff', color2: '#aaeeff', glow: 16, blend: 'lighter', z: 55 }),
            ...pts.flatMap((pt, i) => [
                luxePillar(pt.x, pt.y, '#66ccff', rand(100, 140), 0.25 + i * 0.04, 22),
                iceShard(pt.x, pt.y - 20, pt.y, 0.45 + i * 0.03)
            ]),
            luxeNova(m.cx, m.cy - 20, m.groundY, '#44aaff', '#ffffff', 115, 0.6)
        ],
        duration: 2100, shake: 12, flash: 0.35, tint: 0.35, tintColor: 'rgba(60,160,255,0.25)'
    };
});

reg('luxe_thunder', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#6644ff', 55, 0),
            boltStrike(m.cx, m.groundY, m.groundY, 0.25),
            makeParticle({ type: 'bolt', x: m.cx + rand(-15, 15), y: m.cy - 130, groundY: m.groundY,
                life: 0.28, maxLife: 0.28, delay: 0.32, height: 165, color: '#ffffff', glow: 30, blend: 'lighter', segments: 7, z: 65 }),
            luxeNova(m.cx, m.cy - 10, m.groundY, '#7744ff', '#ffffff', 90, 0.38),
            ...burst(25, () => makeParticle({
                x: m.cx, y: m.cy, vx: rand(-8, 8), vy: rand(-8, 8), z: rand(15, 40),
                life: 0.4, maxLife: 0.4, delay: 0.38, size: rand(2, 5),
                color: pick(VIVID.thunder), glow: 14, blend: 'lighter', groundY: m.groundY
            }))
        ],
        duration: 1400, shake: 16, flash: 0.55, tint: 0.35, tintColor: 'rgba(100,60,255,0.25)'
    };
});

reg('luxe_holy_light', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ffcc00', 58, 0),
            luxePillar(m.cx, m.groundY, '#ffffaa', 200, 0.2, 42),
            makeParticle({ type: 'holyRay', x: m.cx, y: m.cy - 120, groundY: m.groundY,
                life: 0.8, maxLife: 0.8, delay: 0.15, width: 220, height: 22, color: '#ffffcc', glow: 24, blend: 'lighter', z: 50 }),
            ...burst(20, () => makeParticle({
                type: 'dot', x: m.cx + rand(-50, 50), y: m.cy + rand(-40, 20),
                vx: rand(-0.5, 0.5), vy: rand(-3, -1), z: rand(20, 50),
                life: rand(0.8, 1.3), maxLife: 1.3, delay: 0.3,
                size: rand(3, 6), color: pick(VIVID.holy), glow: 12, groundY: m.groundY, shape: 'diamond'
            })),
            hitStar(m.cx, m.cy - 20, m.groundY, '#ffffff', 0.45)
        ],
        duration: 1700, shake: 10, flash: 0.45, tint: 0.35, tintColor: 'rgba(255,220,100,0.28)'
    };
});

reg('luxe_water_spiral', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const spiral = Array.from({ length: 40 }, (_, i) => {
        const t = i / 40, a = t * TAU * 2.5;
        return makeParticle({
            x: m.cx + Math.cos(a) * t * 60, y: m.groundY - t * 80,
            vx: Math.cos(a + Math.PI / 2) * 2, vy: -1,
            z: t * 70, life: 0.9 - t * 0.3, maxLife: 0.9,
            size: rand(4, 8), color: pick(VIVID.water), glow: 10, blend: 'lighter',
            groundY: m.groundY, delay: 0.15 + t * 0.2, shape: 'diamond'
        });
    });
    return { particles: [...luxeCircle(m.cx, m.groundY, '#22aaff', 52, 0), ...spiral, luxeNova(m.cx, m.cy - 15, m.groundY, '#44ccff', '#ffffff', 85, 0.7)],
        duration: 1600, shake: 6, tint: 0.25, tintColor: 'rgba(40,180,255,0.2)' };
});

reg('luxe_wind_gale', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...luxeCircle(m.casterX, m.casterY, '#66ffbb', 38, 0),
            ...Array.from({ length: 6 }, (_, i) => makeParticle({
                type: 'arc', x: m.casterX + 30, y: m.casterY - 25, groundY: m.groundY,
                angle: -0.2 + i * 0.05, life: 0.5, maxLife: 0.5, delay: 0.15 + i * 0.05,
                width: rand(90, 130), color: '#aaffdd', glow: 8, blend: 'lighter', z: 30
            })),
            hitStar(m.cx, m.cy - 8, m.groundY, '#ccffee', 0.42),
            ...burst(18, () => makeParticle({
                x: m.cx, y: m.cy, vx: rand(-6, 6), vy: rand(-4, 4), z: rand(10, 35),
                life: 0.6, maxLife: 0.6, delay: 0.4, size: rand(3, 6),
                color: pick(VIVID.wind), glow: 8, groundY: m.groundY, shape: 'diamond'
            }))
        ],
        duration: 1300, shake: 5
    };
});

reg('luxe_dark_curse', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#8800cc', 55, 0),
            makeParticle({ type: 'hex', x: m.cx, y: m.cy - 20, groundY: m.groundY,
                life: 1, maxLife: 1, delay: 0.2, size: 50, color: '#aa44ff', glow: 16, blend: 'lighter', z: 25 }),
            luxeNova(m.cx, m.cy - 15, m.groundY, '#6600aa', '#ff88cc', 90, 0.45),
            ...burst(20, () => makeParticle({
                x: m.cx + rand(-50, 50), y: m.cy + rand(-30, 20),
                vx: rand(-2, 2), vy: rand(-3, 0), z: rand(10, 40),
                life: 0.8, maxLife: 0.8, delay: 0.35, size: rand(3, 7),
                color: pick(VIVID.dark), glow: 12, groundY: m.groundY, blend: 'lighter'
            }))
        ],
        duration: 1600, shake: 10, flash: 0.15, tint: 0.35, tintColor: 'rgba(80,0,120,0.3)'
    };
});

// ═══ 全體大魔法 — 豪華重製 ═══

reg('luxe_aoe_inferno_sea', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 155, 28, 12);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ff2200', 125, 0),
            ...luxeCircle(m.cx, m.groundY, '#ffaa00', 85, 0.08),
            ...pts.flatMap((pt, i) => [
                luxePillar(pt.x, pt.y, pick(VIVID.fire), rand(130, 185), 0.3 + i * 0.04, rand(30, 44)),
                ...fireZone(pt.x, pt.y, 30, 18, 0.35 + i * 0.03)
            ]),
            ...fireZone(m.cx, m.groundY, 100, 90, 0.25),
            ...emberRain(m.cx, m.groundY, 100, 70, 0.4),
            ...smokeWisp(m.cx, m.groundY, 80, 18, 0.45),
            luxeNova(m.cx, m.cy - 30, m.groundY, '#ff3300', '#ffff66', 220, 0.65),
            makeParticle({ type: 'burnGround', x: m.cx, y: m.groundY, groundY: m.groundY,
                life: 1.4, maxLife: 1.4, delay: 0.4, size: 30, sizeEnd: 200, color: '#ff1100', glow: 16, blend: 'lighter' })
        ],
        duration: 3000, shake: 26, flash: 0.65, tint: 0.5, tintColor: 'rgba(255,50,0,0.38)'
    };
});

reg('luxe_aoe_absolute_frost', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 160, 30, 14);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#0088ff', 120, 0),
            makeParticle({ type: 'aurora', x: m.cx, y: m.groundY - 110, groundY: m.groundY,
                life: 1.4, maxLife: 1.4, delay: 0.1, width: 340, height: 90,
                color: '#0066ff', color2: '#ccffff', glow: 20, blend: 'lighter', z: 60 }),
            ...pts.flatMap((pt, i) => [luxePillar(pt.x, pt.y, '#55bbff', rand(110, 160), 0.28 + i * 0.035, 24), iceShard(pt.x, pt.y - 15, pt.y, 0.5 + i * 0.03)]),
            luxeNova(m.cx, m.cy - 25, m.groundY, '#44aaff', '#ffffff', 215, 0.7),
            ...burst(50, () => makeParticle({
                x: m.cx + rand(-170, 170), y: m.groundY - rand(80, 220),
                vx: rand(-1, 1), vy: rand(5, 9), z: rand(50, 120), shape: 'diamond',
                life: rand(0.7, 1.2), maxLife: 1.2, delay: rand(0.15, 0.45),
                size: rand(3, 7), color: pick(VIVID.ice), glow: 10, groundY: m.groundY
            }))
        ],
        duration: 2900, shake: 18, flash: 0.45, tint: 0.4, tintColor: 'rgba(60,180,255,0.28)'
    };
});

reg('luxe_aoe_thunder_realm', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 150, 22, 13);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#5500ff', 115, 0),
            makeParticle({ type: 'chromatic', x: m.cx, y: m.cy - 45, groundY: m.groundY,
                life: 1.1, maxLife: 1.1, delay: 0.15, size: 25, sizeEnd: 60, colors: VIVID.thunder, glow: 28, blend: 'lighter', z: 55 }),
            ...pts.flatMap((pt, i) => [boltStrike(pt.x, pt.y, pt.y, 0.28 + i * 0.045), hitStar(pt.x, pt.y - 12, pt.y, '#ddeeff', 0.42 + i * 0.03)]),
            luxeNova(m.cx, m.cy - 25, m.groundY, '#6633ff', '#ffffff', 205, 0.72),
            ...burst(60, () => makeParticle({
                x: m.cx + rand(-160, 160), y: m.cy + rand(-60, 40), vx: rand(-10, 10), vy: rand(-10, 10),
                z: rand(20, 70), life: rand(0.3, 0.6), maxLife: 0.6, delay: rand(0.35, 0.65),
                size: rand(2, 5), color: pick(VIVID.thunder), glow: rand(12, 20), blend: 'lighter', groundY: m.groundY, trail: true
            }))
        ],
        duration: 2800, shake: 28, flash: 0.75, tint: 0.4, tintColor: 'rgba(100,50,255,0.28)'
    };
});

reg('luxe_aoe_holy_domain', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 155, 25, 12);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ffcc00', 118, 0),
            ...pts.flatMap((pt, i) => [
                makeParticle({ type: 'holyRay', x: pt.x, y: pt.y - 180, groundY: pt.y,
                    life: 0.45, maxLife: 0.45, delay: 0.3 + i * 0.04, width: 150, height: rand(8, 14), color: '#ffffaa', glow: 18, blend: 'lighter', z: 65 }),
                hitStar(pt.x, pt.y - 15, pt.y, '#ffffcc', 0.48 + i * 0.03)
            ]),
            luxePillar(m.cx, m.groundY, '#ffffcc', 230, 0.22, 55),
            luxeNova(m.cx, m.cy - 35, m.groundY, '#ffff88', '#ffffff', 210, 0.58),
            makeParticle({ type: 'cross', x: m.cx, y: m.cy - 30, groundY: m.groundY,
                life: 0.9, maxLife: 0.9, delay: 0.4, size: 28, sizeEnd: 95, color: '#ffffee', glow: 24, blend: 'lighter', z: 50 })
        ],
        duration: 2850, shake: 18, flash: 0.6, tint: 0.45, tintColor: 'rgba(255,230,120,0.3)'
    };
});

reg('luxe_aoe_meteor_crown', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 165, 30, 14);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ff6600', 122, 0),
            ...pts.map((pt, i) => makeParticle({
                type: 'fireball', sx: pt.x + rand(-20, 20), sy: m.groundY - rand(200, 280), tx: pt.x, ty: pt.y - 10,
                x: pt.x, y: m.groundY - 250, life: rand(0.55, 0.75), maxLife: 0.75,
                delay: 0.2 + i * 0.06, size: rand(14, 22), color: '#ff4400', color2: '#ffcc00',
                glow: 22, blend: 'lighter', zPeak: rand(90, 130), groundY: pt.y, trail: true
            })),
            ...pts.flatMap((pt, i) => [...fireZone(pt.x, pt.y, 28, 15, 0.55 + i * 0.04), hitStar(pt.x, pt.y - 10, pt.y, '#ffaa44', 0.6 + i * 0.03)]),
            luxeNova(m.cx, m.cy - 30, m.groundY, '#ff8800', '#ffffff', 225, 0.85)
        ],
        duration: 3100, shake: 30, flash: 0.7, tint: 0.45, tintColor: 'rgba(255,100,0,0.32)'
    };
});

reg('luxe_aoe_prism_cataclysm', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 160, 28, 12);
    const all = [...VIVID.fire, ...VIVID.ice, ...VIVID.thunder];
    return {
        particles: [
            ...all.slice(0, 8).flatMap((c, i) => luxeCircle(m.cx, m.groundY, c, 120 - i * 8, i * 0.05)),
            makeParticle({ type: 'chromatic', x: m.cx, y: m.cy - 50, groundY: m.groundY,
                life: 1.3, maxLife: 1.3, delay: 0.2, size: 30, sizeEnd: 70, colors: all, glow: 32, blend: 'lighter', z: 60 }),
            ...pts.flatMap((pt, i) => [luxeNova(pt.x, pt.y - 10, pt.y, all[i % all.length], '#ffffff', rand(55, 75), 0.45 + i * 0.06), hitStar(pt.x, pt.y - 8, pt.y, '#ffffff', 0.55 + i * 0.04)]),
            luxeNova(m.cx, m.cy - 30, m.groundY, '#ffffff', '#ff88cc', 230, 0.85),
            ...burst(90, () => makeParticle({
                x: m.cx + rand(-170, 170), y: m.cy + rand(-80, 60), vx: rand(-6, 6), vy: rand(-6, 6), z: rand(25, 90),
                life: rand(0.6, 1.2), maxLife: 1.2, delay: rand(0.3, 0.7),
                size: rand(3, 7), color: pick(all), colorEnd: pick(all), glow: rand(12, 22), blend: 'lighter', trail: true, groundY: m.groundY
            }))
        ],
        duration: 3200, shake: 26, flash: 0.8, tint: 0.5, tintColor: 'rgba(255,200,255,0.22)'
    };
});

reg('luxe_aoe_void_empress', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 150, 28, 11);
    return {
        particles: [
            makeParticle({ type: 'nova', x: m.cx, y: m.cy - 15, groundY: m.groundY, life: 0.9, maxLife: 0.9,
                size: 190, sizeEnd: 25, color: '#110022', color2: '#6600aa', glow: 35, blend: 'source-over', z: 25, delay: 0 }),
            ...luxeCircle(m.cx, m.groundY, '#aa44ff', 115, 0.15),
            ...pts.map((pt, i) => luxeNova(pt.x, pt.y - 8, pt.y, pick(VIVID.dark), '#ff88dd', rand(50, 72), 0.38 + i * 0.07)),
            makeParticle({ type: 'chromatic', x: m.cx, y: m.cy - 40, groundY: m.groundY,
                life: 1.2, maxLife: 1.2, delay: 0.55, size: 22, sizeEnd: 65, colors: VIVID.dark, glow: 28, blend: 'lighter', z: 50 }),
            luxeNova(m.cx, m.cy - 25, m.groundY, '#cc44ff', '#ffffff', 215, 0.78)
        ],
        duration: 2950, shake: 24, flash: 0.45, tint: 0.5, tintColor: 'rgba(60,0,100,0.38)'
    };
});

reg('luxe_aoe_genesis', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 165, 30, 14);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ffffff', 130, 0),
            ...VIVID.gold.map((c, i) => luxeCircle(m.cx, m.groundY, c, 100 - i * 10, 0.05 + i * 0.04)),
            luxePillar(m.cx, m.groundY, '#ffffee', 260, 0.18, 62),
            ...pts.flatMap((pt, i) => [
                makeParticle({ type: 'holyRay', x: pt.x, y: pt.y - 200, groundY: pt.y,
                    life: 0.5, maxLife: 0.5, delay: 0.32 + i * 0.035, width: 160, height: 12, color: '#ffffcc', glow: 20, blend: 'lighter', z: 70 }),
                hitStar(pt.x, pt.y - 12, pt.y, '#ffffff', 0.5 + i * 0.03)
            ]),
            luxeNova(m.cx, m.cy - 40, m.groundY, '#ffffff', '#ffeeaa', 235, 0.62),
            makeParticle({ type: 'cross', x: m.cx, y: m.cy - 35, groundY: m.groundY,
                life: 1, maxLife: 1, delay: 0.45, size: 30, sizeEnd: 100, color: '#ffffcc', glow: 28, blend: 'lighter', z: 55 })
        ],
        duration: 3300, shake: 22, flash: 0.85, tint: 0.55, tintColor: 'rgba(255,255,220,0.35)'
    };
});

reg('luxe_aoe_ragnarok', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 168, 32, 14);
    return {
        particles: [
            ...VIVID.fire.concat(VIVID.ice, VIVID.thunder).slice(0, 10).flatMap((c, i) => luxeCircle(m.cx, m.groundY, c, 128 - i * 6, i * 0.04)),
            ...pts.flatMap((pt, i) => {
                const hits = [];
                if (i % 3 === 0) hits.push(...fireZone(pt.x, pt.y, 25, 12, 0.3 + i * 0.03));
                else if (i % 3 === 1) hits.push(iceShard(pt.x, pt.y - 15, pt.y, 0.45 + i * 0.03));
                else hits.push(boltStrike(pt.x, pt.y, pt.y, 0.4 + i * 0.04));
                hits.push(hitStar(pt.x, pt.y - 10, pt.y, '#ffffff', 0.55 + i * 0.025));
                return hits;
            }),
            makeParticle({ type: 'chromatic', x: m.cx, y: m.cy - 55, groundY: m.groundY,
                life: 1.4, maxLife: 1.4, delay: 0.3, size: 35, sizeEnd: 80,
                colors: [...VIVID.fire, ...VIVID.ice, ...VIVID.thunder], glow: 35, blend: 'lighter', z: 65 }),
            luxeNova(m.cx, m.cy - 35, m.groundY, '#ff4400', '#ffffff', 240, 0.88),
            ...fireZone(m.cx, m.groundY, 95, 50, 0.5),
            ...emberRain(m.cx, m.groundY, 95, 55, 0.55)
        ],
        duration: 3400, shake: 32, flash: 0.9, tint: 0.55, tintColor: 'rgba(255,180,255,0.25)'
    };
});

reg('luxe_aoe_element_origin', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const elems = [{ p: VIVID.fire, d: 0.2 }, { p: VIVID.water, d: 0.5 }, { p: VIVID.wind, d: 0.8 }, { p: VIVID.thunder, d: 1.1 }];
    const pts = fieldPts(m.cx, m.groundY, 155, 28, 12);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ffffff', 125, 0),
            ...elems.flatMap(e => [
                luxeNova(m.cx, m.cy - 20, m.groundY, e.p[2], e.p[4] || '#fff', 175, e.d),
                ...pts.slice(0, 4).map((pt, i) => luxePillar(pt.x + i * 10, pt.y, e.p[i % e.p.length], rand(100, 145), e.d + 0.05, 26))
            ]),
            luxeNova(m.cx, m.cy - 30, m.groundY, '#ffffff', '#ffccff', 225, 1.35),
            ...burst(80, () => makeParticle({
                x: m.cx + rand(-165, 165), y: m.cy + rand(-70, 50), vx: rand(-5, 5), vy: rand(-5, 5), z: rand(30, 95),
                life: rand(0.7, 1.3), maxLife: 1.3, delay: rand(0.4, 1),
                size: rand(3, 8), color: pick([...VIVID.fire, ...VIVID.water, ...VIVID.wind, ...VIVID.thunder]),
                glow: rand(14, 24), blend: 'lighter', trail: true, groundY: m.groundY, shape: rand() > 0.5 ? 'diamond' : 'circle'
            }))
        ],
        duration: 3200, shake: 28, flash: 0.75, tint: 0.45, tintColor: 'rgba(200,150,255,0.22)'
    };
});

reg('luxe_aoe_flame_emperor', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const pts = fieldPts(m.cx, m.groundY, 158, 28, 13);
    return {
        particles: [
            ...luxeCircle(m.cx, m.groundY, '#ff0000', 128, 0),
            ...luxeCircle(m.cx, m.groundY, '#ffdd00', 90, 0.06),
            makeParticle({ type: 'burnGround', x: m.cx, y: m.groundY, groundY: m.groundY,
                life: 1.5, maxLife: 1.5, delay: 0.35, size: 35, sizeEnd: 210, color: '#ff2200', glow: 18, blend: 'lighter' }),
            ...pts.flatMap((pt, i) => [
                luxePillar(pt.x, pt.y, pick(VIVID.fire), rand(140, 195), 0.28 + i * 0.04, rand(32, 46)),
                ...fireZone(pt.x, pt.y, 32, 22, 0.38 + i * 0.03),
                ...emberRain(pt.x, pt.y, 30, 12, 0.5 + i * 0.03)
            ]),
            ...fireZone(m.cx, m.groundY, 105, 100, 0.22),
            luxeNova(m.cx, m.cy - 35, m.groundY, '#ff1100', '#ffff44', 235, 0.75)
        ],
        duration: 3150, shake: 30, flash: 0.72, tint: 0.52, tintColor: 'rgba(255,40,0,0.4)'
    };
});

export const LUXE_NAMES = {
    luxe_fire_magic: '火焰魔法·Lux', luxe_fire_burn: '烈火焚燒', luxe_fireball: '豪華火球術',
    luxe_mega_flame: '大火炎·極', luxe_hell_inferno: '地獄業火', luxe_phoenix: '鳳凰烈焰',
    luxe_ice_crystal: '冰晶術·Lux', luxe_frozen_world: '冰封世界', luxe_thunder: '雷電術·Lux',
    luxe_holy_light: '聖光·Lux', luxe_water_spiral: '水渦螺旋', luxe_wind_gale: '疾風刃',
    luxe_dark_curse: '暗黑咒縛·Lux',
    luxe_aoe_inferno_sea: '全體·火海煉獄', luxe_aoe_absolute_frost: '全體·絕對零度',
    luxe_aoe_thunder_realm: '全體·雷獄天罰', luxe_aoe_holy_domain: '全體·聖域審判',
    luxe_aoe_meteor_crown: '全體·隕冠轟炸', luxe_aoe_prism_cataclysm: '全體·稜光灾變',
    luxe_aoe_void_empress: '全體·虛空女皇', luxe_aoe_genesis: '全體·創世聖光',
    luxe_aoe_ragnarok: '全體·諸神黃昏', luxe_aoe_element_origin: '全體·元素源起',
    luxe_aoe_flame_emperor: '全體·炎帝滅世'
};

export const LUXE_EFFECT_LIST = Object.keys(FACTORIES).map(id => ({
    id, name: LUXE_NAMES[id] || id,
    category: categorizeLuxe(id)
}));

function categorizeLuxe(id) {
    if (/^luxe_aoe_/.test(id)) return '💥 全體大魔法';
    if (/fire|burn|hell|phoenix|inferno|flame|fireball/.test(id)) return '🔥 火';
    if (/ice|frozen|frost/.test(id)) return '❄ 冰';
    if (/thunder|bolt|storm/.test(id)) return '⚡ 雷';
    if (/holy|genesis/.test(id)) return '✨ 聖';
    if (/water/.test(id)) return '💧 水';
    if (/wind|gale/.test(id)) return '🌪 風';
    if (/dark|void/.test(id)) return '🌑 暗';
    return '⭐ 豪華魔法';
}

// PLACEHOLDER_ENGINE

export class LuxeParticleEngine {
    constructor(ctx, w, h) {
        this.ctx = ctx; this.width = w; this.height = h;
        this.particles = []; this.elapsed = 0; this.duration = 1500;
        this.shake = 0; this.flash = 0; this.flashDecay = 0;
        this.tint = 0; this.tintDecay = 0; this.tintColor = null;
        this.active = false; this._raf = null; this._lastTime = 0; this.onComplete = null;
        this.groundY = h * 0.55; this.casterX = w * 0.22; this.casterY = h * 0.55;
    }

    play(id, x, y, cb, opts = {}) {
        const fn = FACTORIES[id];
        if (!fn) return false;
        const cx = x ?? this.width / 2, cy = y ?? this.height / 2;
        this.groundY = opts.groundY ?? cy;
        this.casterX = opts.casterX ?? this.width * 0.22;
        this.casterY = opts.casterY ?? this.groundY;
        const r = fn(cx, cy, { casterX: this.casterX, casterY: this.casterY, groundY: this.groundY });
        this.particles = (r.particles || []).map(p => ({ ...p, age: -(p.delay || 0), groundY: p.groundY ?? this.groundY }));
        this.duration = r.duration || 1500;
        this.shake = r.shake || 0; this.flash = r.flash || 0; this.flashDecay = this.flash;
        this.tint = r.tint || 0; this.tintDecay = this.tint; this.tintColor = r.tintColor || null;
        this.elapsed = 0; this.active = true; this.onComplete = cb || null;
        this._lastTime = performance.now();
        if (this._raf) cancelAnimationFrame(this._raf);
        this._tick();
        return true;
    }

    drawIdle() {
        const ctx = this.ctx;
        ctx.fillStyle = '#06050a';
        ctx.fillRect(0, 0, this.width, this.height);
        this._drawGrid(ctx);
        this._drawUnits(ctx);
    }

    _project(p) {
        const z = p.z ?? 0, gy = p.groundY ?? p.y;
        return { sx: p.x, sy: p.y - z * PERSP_K, scale: 1 + z * 0.007, groundY: gy,
            shadowRx: Math.max(2, (p.size || 4) * 0.45), shadowRy: Math.max(1, (p.size || 4) * 0.18) };
    }

    _tick() {
        const now = performance.now(), dt = Math.min((now - this._lastTime) / 1000, 0.05);
        this._lastTime = now; this.elapsed += dt * 1000;
        this._update(dt); this._draw();
        if (this.elapsed < this.duration || this.particles.some(p => p.life > 0 && p.age >= 0))
            this._raf = requestAnimationFrame(() => this._tick());
        else { this.active = false; this._raf = null; if (this.onComplete) this.onComplete(); }
    }

    _update(dt) {
        if (this.shake > 0.5) this.shake *= 0.85; else this.shake = 0;
        if (this.flashDecay > 0) this.flashDecay -= dt * 2;
        if (this.tintDecay > 0) this.tintDecay -= dt * 0.75;
        for (const p of this.particles) {
            p.age = (p.age ?? 0) + dt;
            if (p.age < 0) continue;
            p.life -= dt / p.maxLife;
            if (p.life <= 0) continue;
            if (p.type === 'projectile' || p.type === 'fireball' || p.type === 'meteorFall' || p.type === 'dashBlur' || p.type === 'rock' || p.type === 'qiOrb') {
                const t = 1 - p.life / p.maxLife;
                const ease = p.type === 'qiOrb'
                    ? Math.min(t * 1.4, 1) ** 3
                    : easeIn(Math.min(t * 1.35, 1));
                p.x = lerp(p.sx, p.tx, ease);
                p.y = lerp(p.sy, p.ty, ease);
                p.z = Math.sin(ease * Math.PI) * (p.zPeak || 55);
                if (p.type === 'rock') p.rot = (p.rot || 0) + (p.vr || 0.12);
            } else if (p.type === 'slashLine') {
                p.life -= dt * 6;
            } else if (p.type === 'spark') {
                p.x += p.vx; p.y += p.vy;
                p.vx *= 0.85; p.vy *= 0.85;
            } else {
                p.vx = (p.vx || 0) * (p.drag ?? 1); p.vy = (p.vy || 0) * (p.drag ?? 1);
                p.vy += (p.gravity || 0) * dt * 60;
                p.x += p.vx; p.y += p.vy;
                if (p.vz != null || p.zGravity) { p.vz = (p.vz || 0) - (p.zGravity || 0) * dt * 60; p.z = Math.max(0, (p.z || 0) + (p.vz || 0) * dt * 60); }
            }
            p.rot = (p.rot || 0) + (p.vr || 0);
            if (p.trail && Math.random() > 0.5) {
                this.particles.push(makeParticle({ x: p.x, y: p.y, z: Math.max(0, (p.z || 0) - 4),
                    life: 0.18, maxLife: 0.18, size: (p.size || 4) * 0.4, sizeEnd: 0,
                    color: p.color, glow: (p.glow || 8) * 0.4, blend: p.blend, groundY: p.groundY, type: 'ember' }));
            }
        }
        this.particles = this.particles.filter(p => p.life > 0 || p.age < 0);
    }

    _draw() {
        const ctx = this.ctx;
        ctx.fillStyle = '#06050a';
        ctx.fillRect(0, 0, this.width, this.height);
        this._drawGrid(ctx);
        if (this.tintDecay > 0 && this.tintColor) {
            ctx.save(); ctx.globalAlpha = this.tintDecay * 0.55; ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = this.tintColor; ctx.fillRect(0, 0, this.width, this.height); ctx.restore();
        }
        if (this.flashDecay > 0) {
            ctx.fillStyle = `rgba(255,255,255,${this.flashDecay * 0.65})`;
            ctx.fillRect(0, 0, this.width, this.height);
        }
        const ox = this.shake ? (Math.random() - 0.5) * this.shake : 0;
        const oy = this.shake ? (Math.random() - 0.5) * this.shake : 0;
        ctx.save(); ctx.translate(ox, oy);
        this._drawUnits(ctx);
        for (const p of [...this.particles].sort((a, b) => (a.z ?? 0) - (b.z ?? 0))) {
            if (p.age < 0) continue;
            this._drawOne(ctx, p);
        }
        ctx.restore();
    }

    _drawGrid(ctx) {
        const gy = this.groundY, vx = this.width / 2, vy = gy - 120;
        ctx.strokeStyle = 'rgba(80,60,120,0.2)'; ctx.lineWidth = 1;
        for (let i = -4; i <= 4; i++) {
            ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(this.width / 2 + i * 55 + i * 8, gy + 40); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(25,15,40,0.45)';
        ctx.beginPath(); ctx.moveTo(0, gy + 35); ctx.lineTo(this.width, gy + 35);
        ctx.lineTo(this.width, this.height); ctx.lineTo(0, this.height); ctx.closePath(); ctx.fill();
    }

    _drawUnits(ctx) {
        const gy = this.groundY;
        ctx.fillStyle = 'rgba(55,90,180,0.9)'; ctx.fillRect(this.casterX - 12, gy - 44, 24, 44);
        ctx.fillStyle = 'rgba(180,55,55,0.9)'; ctx.fillRect(this.width / 2 - 12, gy - 44, 24, 44);
    }

    _drawOne(ctx, p) {
        const t = 1 - p.life / p.maxLife;
        const alpha = p.type === 'rock'
            ? (p.life > 0.08 ? 1 : p.life / 0.08)
            : Math.max(0, p.life);
        const proj = this._project(p);
        let size = lerp(p.size, p.sizeEnd ?? p.size, easeOut(t)) * proj.scale;
        if ((p.type === 'rock' || p.type === 'fireball' || p.type === 'qiOrb') && p.sizeEnd === 0) {
            size = (p.size || 12) * proj.scale;
        } else if (p.type === 'qiOrb') {
            size = (p.size || 38) * proj.scale;
        }
        const color = p.colorEnd ? lerpColor(p.color, p.colorEnd, t) : p.color;
        if ((p.z ?? 0) > 3) {
            ctx.save(); ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath(); ctx.ellipse(proj.sx, proj.groundY, proj.shadowRx, proj.shadowRy, 0, 0, TAU); ctx.fill(); ctx.restore();
        }
        ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = p.blend || 'lighter';
        if (p.glow) { ctx.shadowColor = color; ctx.shadowBlur = p.glow * alpha; }
        ctx.translate(proj.sx, proj.sy);
        switch (p.type) {
            case 'flame': this._drawFlame(ctx, color, alpha, size, p); break;
            case 'ember': this._drawEmber(ctx, color, alpha, size); break;
            case 'smoke': this._drawSmoke(ctx, color, p, alpha, size, t); break;
            case 'fireball': this._drawFireball(ctx, color, p, alpha, size); break;
            case 'burnGround': this._drawBurnGround(ctx, color, alpha, size, t); break;
            case 'luxeCircle': this._drawLuxeCircle(ctx, color, p, alpha, size, t); break;
            case 'luxePillar': this._drawLuxePillar(ctx, color, p, alpha, t); break;
            case 'nova': this._drawNova(ctx, color, p, alpha, size); break;
            case 'iceShard': this._drawIceShard(ctx, color, alpha, size, p); break;
            case 'bolt': this._drawBolt(ctx, color, alpha, p, t); break;
            case 'holyRay': this._drawHolyRay(ctx, color, alpha, p, t); break;
            case 'aurora': this._drawAurora(ctx, color, p, alpha, t); break;
            case 'chromatic': this._drawChromatic(ctx, p, alpha, size); break;
            case 'star': this._drawStar(ctx, color, alpha, size); break;
            case 'cross': this._drawCross(ctx, color, alpha, size); break;
            case 'hex': this._drawHex(ctx, color, alpha, size); break;
            case 'arc': this._drawArc(ctx, color, p, alpha, t); break;
            case 'projectile': this._drawFireball(ctx, color, p, alpha, size); break;
            case 'qiOrb': this._drawQiOrb(ctx, p, alpha, size); break;
            case 'slashLine': this._drawSlashLine(ctx, p, alpha); break;
            case 'spark': this._drawSpark(ctx, color, p, alpha); break;
            case 'ring': this._drawRing(ctx, color, p, alpha, size, t); break;
            case 'rock': this._drawRock(ctx, color, p, alpha, size); break;
            case 'freezeShell': this._drawFreezeShell(ctx, color, p, alpha, size, t); break;
            default: this._drawDot(ctx, color, alpha, size, p);
        }
        ctx.restore();
    }

    _drawFlame(ctx, color, alpha, size, p) {
        const flick = p.flicker ? (0.82 + Math.random() * 0.35) : 1, s = size * flick;
        const g = ctx.createLinearGradient(0, s * 0.5, 0, -s * 0.8);
        g.addColorStop(0, rgba(p.colorEnd || '#ffff00', alpha));
        g.addColorStop(0.35, rgba(color, alpha * 0.95));
        g.addColorStop(0.7, rgba(color, alpha * 0.5));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, s * 0.45);
        ctx.bezierCurveTo(-s * 0.45, s * 0.05, -s * 0.3, -s * 0.55, 0, -s * 0.85);
        ctx.bezierCurveTo(s * 0.3, -s * 0.55, s * 0.45, s * 0.05, 0, s * 0.45);
        ctx.fill();
        ctx.fillStyle = rgba('#ffffcc', alpha * 0.6);
        ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.15, 0, TAU); ctx.fill();
    }

    _drawEmber(ctx, color, alpha, size) {
        ctx.fillStyle = rgba(color, alpha);
        ctx.beginPath(); ctx.arc(0, 0, size / 2, 0, TAU); ctx.fill();
        ctx.fillStyle = rgba('#ffffaa', alpha * 0.8);
        ctx.beginPath(); ctx.arc(-size * 0.1, -size * 0.1, size * 0.2, 0, TAU); ctx.fill();
    }

    _drawSmoke(ctx, color, p, alpha, size, t) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
        g.addColorStop(0, rgba(p.colorEnd || color, alpha * 0.35));
        g.addColorStop(0.6, rgba(color, alpha * 0.2));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g; ctx.globalCompositeOperation = 'source-over';
        ctx.beginPath(); ctx.arc(0, 0, size, 0, TAU); ctx.fill();
    }

    _drawFireball(ctx, color, p, alpha, size) {
        const s = Math.max(size, p.size || 12);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s);
        g.addColorStop(0, rgba('#ffffff', alpha));
        g.addColorStop(0.2, rgba(p.color2 || '#ffcc00', alpha * 0.98));
        g.addColorStop(0.55, rgba(color, alpha * 0.9));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); ctx.fill();
        if (p.mega) {
            ctx.strokeStyle = rgba(p.color2 || '#ffdd00', alpha * 0.75);
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, s * 1.15, 0, TAU); ctx.stroke();
            ctx.fillStyle = rgba('#ffffff', alpha * 0.35);
            ctx.beginPath(); ctx.arc(-s * 0.15, -s * 0.15, s * 0.25, 0, TAU); ctx.fill();
        }
    }

    _drawQiOrb(ctx, p, alpha, size) {
        const r = size;
        const pulse = 1 + Math.sin((this.elapsed || 0) * 0.012 * (p.pulse || 2)) * 0.06;
        const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.8 * pulse);
        halo.addColorStop(0, `rgba(255,255,255,${alpha * 0.5})`);
        halo.addColorStop(0.3, rgba(p.color, alpha * 0.6));
        halo.addColorStop(0.7, rgba(p.color3 || p.color, alpha * 0.25));
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.8 * pulse, 0, TAU); ctx.fill();

        const body = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 0, 0, 0, r * pulse);
        body.addColorStop(0, `rgba(255,255,255,${alpha})`);
        body.addColorStop(0.35, rgba(p.color2 || '#ffffff', alpha * 0.95));
        body.addColorStop(0.65, rgba(p.color, alpha * 0.85));
        body.addColorStop(1, rgba(p.color3 || p.color, alpha * 0.7));
        ctx.shadowColor = p.color;
        ctx.shadowBlur = (p.glow || 32) * alpha;
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = `rgba(255,255,255,${alpha * 0.7})`;
        ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.28, r * 0.22, 0, TAU); ctx.fill();
    }

    _drawBurnGround(ctx, color, alpha, size, t) {
        const r = size;
        ctx.scale(1, 0.35);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, rgba('#ffff44', alpha * 0.7));
        g.addColorStop(0.4, rgba(color, alpha * 0.55));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    }

    _drawLuxeCircle(ctx, color, p, alpha, size, t) {
        const r = lerp(p.size, p.sizeEnd ?? p.size, easeOut(t));
        ctx.rotate((p.vr || 0) * this.elapsed * 0.01); ctx.scale(1, 0.36);
        ctx.strokeStyle = rgba(color, alpha * (p.inner ? 0.55 : 0.95)); ctx.lineWidth = p.inner ? 1.5 : 3;
        ctx.beginPath(); ctx.arc(0, 0, Math.max(2, r), 0, TAU); ctx.stroke();
        if (!p.inner) {
            ctx.strokeStyle = rgba(p.color2 || '#fff8cc', alpha * 0.6); ctx.lineWidth = 1;
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * TAU;
                ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
                ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke();
            }
        }
    }

    _drawLuxePillar(ctx, color, p, alpha, t) {
        const h = (p.height || 130) * easeOut(Math.min(t * 1.3, 1)), w = (p.width || 34) * (0.5 + easeOut(t) * 0.5);
        const g = ctx.createLinearGradient(0, 0, 0, -h);
        g.addColorStop(0, rgba(color, alpha));
        g.addColorStop(0.4, rgba(p.color2 || '#ffffff', alpha * 0.7));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g; ctx.fillRect(-w / 2, -h, w, h);
        ctx.strokeStyle = rgba('#ffffff', alpha * 0.45); ctx.strokeRect(-w / 2, -h, w, h);
    }

    _drawNova(ctx, color, p, alpha, size) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, size));
        g.addColorStop(0, rgba('#ffffff', alpha));
        g.addColorStop(0.2, rgba(p.color2 || color, alpha * 0.9));
        g.addColorStop(0.55, rgba(color, alpha * 0.55));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, Math.max(1, size), 0, TAU); ctx.fill();
    }

    _drawIceShard(ctx, color, alpha, size, p) {
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = rgba(color, alpha);
        ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.45, 0); ctx.lineTo(0, size); ctx.lineTo(-size * 0.45, 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = rgba('#ffffff', alpha * 0.5);
        ctx.fillRect(-size * 0.08, -size * 0.5, size * 0.16, size);
    }

    _drawBolt(ctx, color, alpha, p, t) {
        const seg = p.segments || 7;
        if (!p._boltX) {
            p._boltX = [0];
            for (let i = 1; i < seg; i++) {
                p._boltX.push(i < seg - 1 ? rand(-20, 20) : 0);
            }
        }
        const h = (p.height || 160) * easeOut(t);
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = 4;
        ctx.shadowColor = color;
        ctx.shadowBlur = 14 * alpha;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let i = 1; i <= seg; i++) {
            ctx.lineTo(p._boltX[i - 1] ?? 0, (h / seg) * i);
        }
        ctx.stroke();
        ctx.strokeStyle = rgba('#ffffff', alpha * 0.75);
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    _drawHolyRay(ctx, color, alpha, p, t) {
        const len = (p.width || 180) * easeOut(t), w = p.height || 12;
        ctx.rotate(p.angle || 0);
        const g = ctx.createLinearGradient(0, 0, 0, len);
        g.addColorStop(0, rgba(color, 0)); g.addColorStop(0.3, rgba(color, alpha * 0.5));
        g.addColorStop(0.7, rgba('#ffffff', alpha)); g.addColorStop(1, rgba(color, alpha * 0.3));
        ctx.fillStyle = g; ctx.fillRect(-w / 2, 0, w, len);
    }

    _drawAurora(ctx, color, p, alpha, t) {
        const w = (p.width || 260) * easeOut(Math.min(t * 1.1, 1)), h = (p.height || 70);
        for (let layer = 0; layer < 3; layer++) {
            const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
            g.addColorStop(0, rgba(color, 0)); g.addColorStop(0.35, rgba(color, alpha * 0.45));
            g.addColorStop(0.5, rgba('#ffffff', alpha * 0.3)); g.addColorStop(0.65, rgba(p.color2 || color, alpha * 0.45));
            g.addColorStop(1, rgba(color, 0));
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-w / 2, h / 2);
            for (let i = 0; i <= 14; i++) {
                const x = -w / 2 + (w / 14) * i;
                ctx.lineTo(x, Math.sin(i * 0.7 + t * 7 + layer) * h * 0.4 - layer * 10);
            }
            ctx.lineTo(w / 2, h / 2); ctx.closePath(); ctx.fill();
        }
    }

    _drawChromatic(ctx, p, alpha, size) {
        const colors = p.colors || VIVID.holy || ['#ffffcc', '#88ddff', '#ffffff'];
        for (let i = 0; i < colors.length; i++) {
            ctx.save(); ctx.rotate((i / colors.length) * TAU + this.elapsed * 0.002);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
            g.addColorStop(0, rgba(colors[i], alpha * 0.85)); g.addColorStop(1, rgba(colors[i], 0));
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, size, 0, TAU); ctx.fill(); ctx.restore();
        }
        ctx.fillStyle = rgba('#ffffff', alpha); ctx.beginPath(); ctx.arc(0, 0, size * 0.22, 0, TAU); ctx.fill();
    }

    _drawStar(ctx, color, alpha, size) {
        ctx.fillStyle = rgba(color, alpha);
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            const a = (i / 4) * TAU - Math.PI / 4, a2 = a + Math.PI / 4;
            i === 0 ? ctx.moveTo(Math.cos(a) * size, Math.sin(a) * size) : ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
            ctx.lineTo(Math.cos(a2) * size * 0.22, Math.sin(a2) * size * 0.22);
        }
        ctx.closePath(); ctx.fill();
    }

    _drawCross(ctx, color, alpha, size) {
        ctx.fillStyle = rgba(color, alpha);
        ctx.fillRect(-size * 0.1, -size, size * 0.2, size * 2);
        ctx.fillRect(-size, -size * 0.1, size * 2, size * 0.2);
    }

    _drawHex(ctx, color, alpha, size) {
        ctx.rotate(this.elapsed * 0.001);
        ctx.strokeStyle = rgba(color, alpha * 0.75); ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU - Math.PI / 6;
            i === 0 ? ctx.moveTo(Math.cos(a) * size, Math.sin(a) * size) : ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
        }
        ctx.closePath(); ctx.stroke();
        ctx.fillStyle = rgba(color, alpha * 0.18); ctx.fill();
    }

    _drawArc(ctx, color, p, alpha, t) {
        const r = (p.width || 90) * easeOut(t);
        ctx.strokeStyle = rgba(color, alpha * 0.65); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, r, p.angle || 0, (p.angle || 0) + Math.PI * 0.55); ctx.stroke();
    }

    _drawDot(ctx, color, alpha, size, p) {
        ctx.rotate(p.rot || 0); ctx.fillStyle = rgba(color, alpha);
        if (p.shape === 'diamond') {
            ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.55, 0); ctx.lineTo(0, size); ctx.lineTo(-size * 0.55, 0);
            ctx.closePath(); ctx.fill();
        } else {
            ctx.beginPath(); ctx.arc(0, 0, size / 2, 0, TAU); ctx.fill();
        }
    }

    _drawSlashLine(ctx, p, alpha) {
        const life = Math.max(0, p.life);
        ctx.rotate(p.angle || 0);
        const len = p.length || 80;
        const grad = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
        grad.addColorStop(0, 'rgba(200,230,255,0)');
        grad.addColorStop(0.5, `rgba(255,255,255,${alpha * life})`);
        grad.addColorStop(1, 'rgba(200,230,255,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 5 + (p.lineWidth || 0);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-len / 2, 0);
        ctx.lineTo(len / 2, 0);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${alpha * life * 0.85})`;
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    _drawSpark(ctx, color, p, alpha) {
        ctx.strokeStyle = rgba(color, alpha * p.life);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(p.vx * 1.5, p.vy * 1.5);
        ctx.stroke();
    }

    _drawRing(ctx, color, p, alpha, size, t) {
        const r = lerp(p.size, p.sizeEnd ?? p.size * 2, easeOut(t));
        ctx.strokeStyle = rgba(color, alpha * 0.85);
        ctx.lineWidth = p.lineWidth || 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, r), 0, TAU);
        ctx.stroke();
        if (p.innerGlow) {
            ctx.strokeStyle = rgba('#ffffff', alpha * 0.35);
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    _drawRock(ctx, color, p, alpha, size) {
        const s = Math.max(size, p.size || 20);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = rgba('#443322', alpha);
        ctx.beginPath();
        ctx.moveTo(-s * 0.55, s * 0.2);
        ctx.lineTo(-s * 0.3, -s * 0.6);
        ctx.lineTo(s * 0.4, -s * 0.5);
        ctx.lineTo(s * 0.6, s * 0.05);
        ctx.lineTo(s * 0.2, s * 0.55);
        ctx.lineTo(-s * 0.4, s * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = rgba(color || '#887766', alpha);
        ctx.beginPath();
        ctx.moveTo(-s * 0.2, -s * 0.35);
        ctx.lineTo(s * 0.15, -s * 0.28);
        ctx.lineTo(s * 0.1, s * 0.08);
        ctx.lineTo(-s * 0.15, s * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = rgba(p.color2 || '#ccbbaa', alpha * 0.8);
        ctx.beginPath();
        ctx.moveTo(-s * 0.08, -s * 0.15);
        ctx.lineTo(s * 0.05, -s * 0.12);
        ctx.lineTo(0, s * 0.02);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba('#221100', alpha * 0.9);
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    _drawFreezeShell(ctx, color, p, alpha, size, t) {
        const h = (p.height || 80) * (0.85 + easeOut(t) * 0.15);
        const w = (p.width || 50) * (0.85 + easeOut(t) * 0.15);
        const g = ctx.createRadialGradient(0, -h * 0.2, 0, 0, 0, Math.max(w, h));
        g.addColorStop(0, rgba('#aaeeff', alpha * 0.45));
        g.addColorStop(0.5, rgba(color, alpha * 0.28));
        g.addColorStop(1, rgba(color, alpha * 0.08));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.15, w, h, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = rgba('#ffffff', alpha * 0.55);
        ctx.lineWidth = 2;
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU - Math.PI / 2;
            const px = Math.cos(a) * w * 0.85;
            const py = Math.sin(a) * h * 0.55 - h * 0.15;
            ctx.fillStyle = rgba('#ddeeff', alpha * 0.7);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px + Math.cos(a + 0.4) * 8, py + Math.sin(a + 0.4) * 8);
            ctx.lineTo(px + Math.cos(a) * 4, py + Math.sin(a) * 4);
            ctx.closePath();
            ctx.fill();
        }
    }
}

export { FACTORIES as LUXE_FACTORIES };

