/**
 * 技能 V2 — Luxe 打擊 + Crossgate 集氣/唱吟/元素魔法
 */

import { LuxeParticleEngine, LUXE_FACTORIES } from './skill_particle_luxe.js';
import {
    CrossgateOverlay,
    CG_TECH_CHARGE as TECH_CHARGE,
    CG_TECH_DASH as TECH_DASH,
    CG_MAGIC_CHARGE as MAGIC_CHARGE,
    CG_COMBO_HIT_GAP as COMBO_HIT_GAP
} from './crossgate_v2_engine.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

function makeParticle(cfg) {
    return {
        type: 'dot', x: 0, y: 0, vx: 0, vy: 0, size: 3, sizeEnd: 0,
        rot: 0, vr: 0, life: 1, maxLife: 1, color: '#fff', colorEnd: null,
        glow: 10, blend: 'lighter', shape: 'circle', trail: false, gravity: 0, drag: 1,
        z: 0, vz: 0, groundY: null, sx: 0, sy: 0, tx: 0, ty: 0, zPeak: 50,
        ...cfg
    };
}

function burst(n, fn) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(fn(i, n));
    return out;
}

function mgCtx(cx, cy, ctx) {
    const groundY = ctx?.groundY ?? cy;
    const lv = Math.max(1, Math.min(10, ctx?.level ?? 1));
    return {
        cx, cy, groundY, lv,
        casterX: ctx?.casterX ?? cx - 130,
        casterY: ctx?.casterY ?? groundY,
        hitCount: ctx?.hitCount ?? (2 + lv - 1),
        advantage: !!ctx?.advantage,
        scale: 0.72 + lv * 0.1
    };
}

function lvN(base, perLv, lv) {
    return Math.floor(base + (lv - 1) * perLv);
}

const WATER_COLORS = ['#0088ff', '#22ccff', '#66ddff', '#aaeeff', '#ffffff'];

function luxeCircle(cx, gy, color, r, delay = 0) {
    return [
        makeParticle({
            type: 'luxeCircle', x: cx, y: gy, groundY: gy, life: 1.05, maxLife: 1.05, delay,
            size: 6, sizeEnd: r, color, color2: '#fff8cc', glow: 14, blend: 'lighter', vr: 0.1
        }),
        makeParticle({
            type: 'luxeCircle', x: cx, y: gy, groundY: gy, inner: true, life: 0.88, maxLife: 0.88,
            delay: delay + 0.05, size: 4, sizeEnd: r * 0.58, color: '#ffffff', glow: 8, blend: 'lighter', vr: -0.12
        })
    ];
}

/** luxe_water_spiral — 細鑽石水粒螺旋 */
function waterSpiralLuxe(cx, cy, gy, lv, delay = 0) {
    const n = 36 + lv * 3;
    const spread = 44 + lv * 4;
    const rise = 68 + lv * 6;
    const spiral = Array.from({ length: n }, (_, i) => {
        const t = i / n;
        const a = t * TAU * 2.5;
        return makeParticle({
            x: cx + Math.cos(a) * t * spread, y: gy - t * rise,
            vx: Math.cos(a + Math.PI / 2) * (1.6 + lv * 0.06), vy: -0.9 - lv * 0.04,
            z: t * (50 + lv * 5), life: 0.88 - t * 0.28, maxLife: 0.88,
            delay: delay + t * 0.16,
            size: rand(3, 6) + lv * 0.2, color: pick(WATER_COLORS),
            glow: 8 + lv * 0.8, blend: 'lighter', groundY: gy, shape: 'diamond'
        });
    });
    return [
        ...luxeCircle(cx, gy, '#22aaff', 32 + lv * 4, delay),
        ...luxeCircle(cx, gy, '#66ddff', 18 + lv * 2.5, delay + 0.06),
        ...spiral,
        luxeNova(cx, cy - 12, gy, '#44ccff', '#ffffff', 55 + lv * 6, delay + 0.48, 0.75)
    ];
}

function luxeNova(cx, cy, gy, color, color2, maxR, delay = 0, life = 0.95) {
    return makeParticle({
        type: 'nova', x: cx, y: cy, groundY: gy, life, maxLife: life, delay,
        size: 16, sizeEnd: maxR, color, color2: color2 || '#ffffff', glow: 30, blend: 'lighter', z: 35
    });
}

function normalAttackHit(tx, ty, gy, delay, lv, angle = null) {
    const s = 0.72 + lv * 0.1;
    const len = (rand(60, 90) + lv * 8) * s;
    return [
        makeParticle({
            type: 'slashLine', x: tx, y: ty, groundY: gy,
            angle: angle ?? rand(0, TAU), length: len, lineWidth: lv * 0.4,
            life: 1, maxLife: 1, delay, z: 15
        }),
        ...burst(lvN(14, 3, lv), () => {
            const a = rand(0, TAU);
            const spd = rand(4, 12) * s;
            return makeParticle({
                type: 'spark', x: tx, y: ty,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
                life: 0.85, maxLife: 0.85, delay: delay + rand(0, 0.04),
                color: pick(['#FFD700', '#FFFFFF']), glow: 8, groundY: gy, z: rand(5, 25)
            });
        })
    ];
}

function blueGlow(tx, ty, gy, delay, lv) {
    const s = 0.72 + lv * 0.1;
    return [
        luxeNova(tx, ty - 5, gy, '#2288ff', '#88ccff', (38 + lv * 7) * s, delay, 0.55),
        ...burst(lvN(10, 2, lv), () => {
            const a = rand(0, TAU);
            return makeParticle({
                type: 'spark', x: tx, y: ty,
                vx: Math.cos(a) * rand(3, 9) * s, vy: Math.sin(a) * rand(3, 9) * s,
                life: 0.65, maxLife: 0.65, delay: delay + rand(0, 0.06),
                color: pick(['#4488ff', '#66ccff', '#aaeeff', '#ffffff']),
                glow: 10 + lv, groundY: gy, z: rand(8, 30)
            });
        })
    ];
}

function powerSlashImpact(tx, ty, gy, angle, delay, lv) {
    const s = 0.72 + lv * 0.1;
    const len = (110 + lv * 12) * s;
    return [
        makeParticle({
            type: 'slashLine', x: tx, y: ty, groundY: gy,
            angle, length: len, lineWidth: 6 + lv * 0.8,
            life: 1, maxLife: 1, delay, z: 20
        }),
        makeParticle({
            type: 'slashLine', x: tx, y: ty, groundY: gy,
            angle: angle + 0.35, length: len * 0.65, lineWidth: 3,
            life: 0.85, maxLife: 0.85, delay: delay + 0.03, z: 18
        }),
        makeParticle({
            type: 'ring', x: tx, y: ty, groundY: gy,
            life: 0.4, maxLife: 0.4, delay: delay + 0.02,
            size: 6, sizeEnd: (55 + lv * 8) * s, color: '#ffffff', glow: 18, innerGlow: true, z: 25
        }),
        makeParticle({
            type: 'ring', x: tx, y: ty, groundY: gy,
            life: 0.35, maxLife: 0.35, delay: delay + 0.05,
            size: 4, sizeEnd: (40 + lv * 6) * s, color: '#ffcc44', glow: 14, z: 22
        }),
        ...burst(lvN(18, 4, lv), () => {
            const a = rand(0, TAU);
            const spd = rand(5, 14) * s;
            return makeParticle({
                type: 'spark', x: tx, y: ty,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
                life: 0.7, maxLife: 0.7, delay: delay + rand(0, 0.05),
                color: pick(['#ffffff', '#ffffcc', '#ffdd88']),
                glow: 12 + lv, groundY: gy, z: rand(10, 35)
            });
        }),
        luxeNova(tx, ty - 6, gy, '#ffffcc', '#ffffff', (35 + lv * 5) * s, delay + 0.04, 0.35)
    ];
}

function elementGlow(tx, ty, gy, delay, lv, color, color2, life = 0.85) {
    const r = (38 + lv * 9) * (0.72 + lv * 0.1);
    return [
        luxeNova(tx, ty - 6, gy, color, color2, r, delay, life),
        ...burst(lvN(8, 2, lv), () => {
            const a = rand(0, TAU);
            return makeParticle({
                type: 'spark', x: tx, y: ty,
                vx: Math.cos(a) * rand(3, 9), vy: Math.sin(a) * rand(3, 9),
                life: 0.65, maxLife: 0.65, delay: delay + rand(0, 0.08),
                color: color2, glow: 10 + lv, groundY: gy, z: rand(8, 28)
            });
        })
    ];
}

function regV2(id, fn) {
    LUXE_FACTORIES[id] = fn;
}

const techRelease = TECH_CHARGE + TECH_DASH;

regV2('ml_v2_combo', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const hits = Math.max(2, Math.min(11, m.hitCount));
    const hitFx = [];
    for (let i = 0; i < hits; i++) {
        const t = techRelease + i * COMBO_HIT_GAP;
        const ox = rand(-14, 14);
        const oy = rand(-8, 10);
        hitFx.push(
            ...normalAttackHit(m.cx + ox, m.cy - 10 + oy, m.groundY, t, m.lv),
            ...blueGlow(m.cx + ox, m.cy - 10 + oy, m.groundY, t + 0.04, m.lv)
        );
    }
    const last = techRelease + (hits - 1) * COMBO_HIT_GAP;
    const particles = [...hitFx];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.cy, m.groundY, last + 0.12, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles,
        duration: Math.ceil((last + 0.85) * 1000),
        shake: 5 + Math.min(m.lv, 5),
        flash: 0.06 + m.lv * 0.005
    };
});

regV2('ml_v2_power_slash', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const t = techRelease;
    const tx = m.cx;
    const ty = m.cy - 10;
    const angle = Math.atan2(m.cy - m.casterY, m.cx - m.casterX);
    const particles = [
        ...powerSlashImpact(tx, ty, m.groundY, angle, t, m.lv)
    ];
    if (m.advantage) particles.push(...elementGlow(tx, ty, m.groundY, t + 0.15, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles, duration: 1250,
        shake: 16 + m.lv * 1.5,
        flash: 0.22 + m.lv * 0.02
    };
});

regV2('ml_v2_magic_earth', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const release = MAGIC_CHARGE;
    const impact = release + 0.72;
    const rockSize = 30 + m.lv * 5;
    const particles = [
        makeParticle({
            type: 'rock', sx: m.cx, sy: m.groundY - 320, tx: m.cx, ty: m.groundY - 14,
            x: m.cx, y: m.groundY - 300, life: 0.72, maxLife: 0.72, delay: release,
            size: rockSize, sizeEnd: rockSize, color: '#887766', color2: '#ccbbaa',
            glow: 10, blend: 'source-over', zPeak: 40 + m.lv * 3,
            groundY: m.groundY, rot: rand(0, TAU), vr: 0.16
        })
    ];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.cy, m.groundY, impact + 0.1, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles, duration: 1650, shake: 14 + m.lv * 1.2,
        flash: 0.16 + m.lv * 0.02,
        tint: 0.12 + m.lv * 0.015,
        tintColor: 'rgba(40,180,60,0.2)'
    };
});

regV2('ml_v2_magic_water', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const release = MAGIC_CHARGE;
    const particles = [
        ...waterSpiralLuxe(m.cx, m.cy, m.groundY, m.lv, release + 0.02)
    ];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.cy, m.groundY, release + 0.85, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles, duration: 1850, shake: 8 + m.lv * 0.5,
        flash: 0.12 + m.lv * 0.015,
        tint: 0.2 + m.lv * 0.02,
        tintColor: 'rgba(30,120,255,0.25)'
    };
});

regV2('ml_v2_magic_fire', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const particles = [];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.cy, m.groundY, MAGIC_CHARGE + 0.9, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles, duration: 1750, shake: 12 + m.lv,
        flash: 0.2 + m.lv * 0.02,
        tint: 0.28 + m.lv * 0.02,
        tintColor: 'rgba(255,60,0,0.3)'
    };
});

regV2('ml_v2_magic_wind', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const particles = [];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.cy, m.groundY, MAGIC_CHARGE + 0.75, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles, duration: 1550, shake: 12 + m.lv * 1.2,
        flash: 0.32 + m.lv * 0.025,
        tint: 0.2 + m.lv * 0.02,
        tintColor: 'rgba(255,220,0,0.24)'
    };
});

/** 封印球 — 拋射軌跡 + 落地閃光 */
regV2('capture_throw', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const bx = m.cx;
    const by = m.groundY - 14;
    const CAPTURE_COLORS = ['#cc66ff', '#aa44ff', '#88ccff', '#ffffff', '#ffaaee'];
    return {
        particles: [
            makeParticle({
                type: 'projectile', sx: m.casterX + 8, sy: m.casterY - 52,
                tx: bx, ty: by - 22,
                x: m.casterX, y: m.casterY - 52,
                life: 0.92, maxLife: 0.92, delay: 0,
                size: 16, color: '#bb55ff', color2: '#ffffff',
                glow: 22, blend: 'lighter', zPeak: 75, groundY: m.groundY, trail: true
            }),
            ...burst(14, () => {
                const a = rand(0, TAU);
                const spd = rand(3, 9);
                return makeParticle({
                    type: 'spark', x: bx, y: by - 22,
                    vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 2,
                    life: 0.55, maxLife: 0.55, delay: 0.88 + rand(0, 0.06),
                    color: pick(CAPTURE_COLORS), glow: 10, groundY: m.groundY, z: rand(8, 28)
                });
            }),
            luxeNova(bx, by - 28, m.groundY, '#9944ff', '#ffffff', 52, 0.88, 0.75),
            ...luxeCircle(bx, m.groundY, '#7733cc', 32, 0.88)
        ],
        duration: 1100, shake: 5, flash: 0.18
    };
});

/** 封印球 — 法陣吸入（上至下） */
regV2('capture_suction', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const bx = m.cx;
    const by = m.groundY - 18;
    const CAPTURE_COLORS = ['#33dd66', '#33aaff', '#ff4444', '#ffdd33'];
    const particles = [];
    const sealTopY = by - 150;
    const sealBottomY = by - 18;
    for (let wave = 0; wave < 12; wave++) {
        const delay = wave * 0.11;
        const ringR = 50 + wave * 3;
        for (let i = 0; i < 18; i++) {
            const a = (i / 18) * TAU + wave * 0.18;
            const syBase = sealTopY + (wave % 4) * 10;
            const sx = bx + Math.cos(a) * ringR * rand(0.75, 1.05);
            const sy = syBase + Math.sin(a * 1.3) * 8;
            particles.push(makeParticle({
                type: 'projectile', sx, sy, tx: bx, ty: sealBottomY,
                x: sx, y: sy,
                life: 0.66 + rand(0, 0.14), maxLife: 0.82,
                delay, size: rand(1.8, 3.6), sizeEnd: 0.55,
                color: pick(CAPTURE_COLORS), glow: 9, blend: 'lighter',
                groundY: m.groundY, z: rand(10, 30), trail: Math.random() > 0.7
            }));
            // 第二層營光：更淡、更慢、略大，疊出法陣吸入光暈
            particles.push(makeParticle({
                type: 'projectile', sx: sx + rand(-2, 2), sy: sy + rand(-2, 2), tx: bx, ty: sealBottomY - 2,
                x: sx, y: sy,
                life: 0.72 + rand(0, 0.18), maxLife: 0.95,
                delay: delay + rand(0.01, 0.06), size: rand(2.6, 4.8), sizeEnd: 1.1,
                color: '#ffffff', colorEnd: pick(CAPTURE_COLORS), glow: 12, blend: 'lighter',
                groundY: m.groundY, z: rand(12, 34), trail: false
            }));
        }
        particles.push(makeParticle({
            type: 'ring', x: bx, y: sealTopY + 10 + (wave % 3) * 16, groundY: m.groundY,
            life: 0.48, maxLife: 0.48, delay: delay,
            size: ringR * 0.5, sizeEnd: 6, color: CAPTURE_COLORS[wave % CAPTURE_COLORS.length],
            glow: 8, blend: 'lighter', innerGlow: true, z: 18
        }));
    }
    particles.push(
        ...luxeCircle(bx, m.groundY, '#33dd66', 24, 0),
        ...luxeCircle(bx, m.groundY, '#33aaff', 30, 0.24),
        ...luxeCircle(bx, m.groundY, '#ff4444', 34, 0.5),
        ...luxeCircle(bx, m.groundY, '#ffdd33', 38, 0.76),
        luxeNova(bx, by - 24, m.groundY, '#66ccff', '#ffffff', 30, 1.0, 0.45),
        luxeNova(bx, by - 24, m.groundY, '#ffdd33', '#ffffff', 24, 1.45, 0.38)
    );
    return {
        particles, duration: 2800, shake: 3, flash: 0.08,
        tint: 0.09, tintColor: 'rgba(70,120,255,0.14)'
    };
});

/** 封印球 — 完整序列（拋球 + 吸入，供測試頁一次播放） */
regV2('capture_sequence', (cx, cy, ctx) => {
    const throwFx = LUXE_FACTORIES.capture_throw(cx, cy, ctx);
    const suctionFx = LUXE_FACTORIES.capture_suction(cx, cy, ctx);
    const suctionParticles = (suctionFx.particles || []).map(p => ({
        ...p,
        delay: (p.delay || 0) + 1.0
    }));
    return {
        particles: [...(throwFx.particles || []), ...suctionParticles],
        duration: 5000,
        shake: Math.max(throwFx.shake || 0, suctionFx.shake || 0),
        flash: throwFx.flash || 0,
        tint: suctionFx.tint || 0,
        tintColor: suctionFx.tintColor || null
    };
});

export const V2_NAMES = {
    ml_v2_combo: '連擊',
    ml_v2_power_slash: '強力斬',
    ml_v2_magic_earth: '落石魔法',
    ml_v2_magic_water: '水螺旋魔法',
    ml_v2_magic_fire: '火焰魔法',
    ml_v2_magic_wind: '閃電魔法',
    capture_throw: '封印球·拋射',
    capture_suction: '封印球·吸入',
    capture_sequence: '封印球·完整序列'
};

export const V2_EFFECT_LIST = [
    { id: 'ml_v2_combo', name: '連擊', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_power_slash', name: '強力斬', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_magic_earth', name: '落石魔法', category: '✨ 元素魔法', element: 'earth', usesLevel: true },
    { id: 'ml_v2_magic_water', name: '水螺旋魔法', category: '✨ 元素魔法', element: 'water', usesLevel: true },
    { id: 'ml_v2_magic_fire', name: '火焰魔法', category: '✨ 元素魔法', element: 'fire', usesLevel: true },
    { id: 'ml_v2_magic_wind', name: '閃電魔法', category: '✨ 元素魔法', element: 'wind', usesLevel: true },
    { id: 'capture_throw', name: '封印球·拋射', category: '🔮 封印', element: null, usesLevel: false },
    { id: 'capture_suction', name: '封印球·吸入', category: '🔮 封印', element: null, usesLevel: false },
    { id: 'capture_sequence', name: '封印球·完整序列', category: '🔮 封印', element: null, usesLevel: false }
];

export class V2SkillParticleEngine extends LuxeParticleEngine {
    constructor(ctx, w, h) {
        super(ctx, w, h);
        this.crossgate = new CrossgateOverlay();
        this._effectId = null;
        this._level = 1;
        this.targetX = w * 0.55;
        this.targetY = h * 0.55;
    }

    play(effectId, x, y, onComplete, options = {}) {
        const factory = LUXE_FACTORIES[effectId];
        if (!factory) return false;

        this._effectId = effectId;
        this.targetX = x ?? this.width * 0.55;
        this.targetY = y ?? this.groundY;
        this.groundY = options.groundY ?? this.targetY;
        this.casterX = options.casterX ?? this.width * 0.22;
        this.casterY = options.casterY ?? this.groundY;
        this._level = Math.max(1, Math.min(10, options.level ?? 1));
        this.battleOverlay = options.previewMode !== true && options.battleOverlay !== false;

        this.crossgate.reset();
        if (this.crossgate.isMagic(effectId)) {
            this.crossgate.initMagic(effectId, this.targetX, this.targetY, this._level);
        }

        const cx = this.targetX;
        const cy = this.targetY;
        const ctx3 = {
            casterX: this.casterX,
            casterY: this.casterY,
            groundY: this.groundY,
            level: this._level,
            hitCount: options.hitCount ?? (2 + this._level - 1),
            advantage: !!options.advantage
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
        this.onComplete = typeof onComplete === 'function' ? onComplete : null;
        this._lastTime = performance.now();

        if (this._raf) cancelAnimationFrame(this._raf);
        this._tick();
        return true;
    }

    _cgState() {
        return {
            effectId: this._effectId,
            t: this.elapsed / 1000,
            lv: this._level,
            casterX: this.casterX,
            casterY: this.casterY,
            targetX: this.targetX,
            targetY: this.targetY,
            groundY: this.groundY
        };
    }

    _update(dt) {
        super._update(dt);
        const state = this._cgState();
        this.crossgate.tick(state, dt);
        const fb = this.crossgate.feedback;
        if (fb.shake > this.shake) this.shake = fb.shake;
        if (fb.flash > this.flashDecay) {
            this.flash = fb.flash;
            this.flashDecay = fb.flash;
        }
    }

    _getCasterDrawX() {
        const t = this.elapsed / 1000;
        if (!this.crossgate.isTechnique(this._effectId)) return this.casterX;
        if (t <= TECH_CHARGE) return this.casterX;
        if (t >= TECH_CHARGE + TECH_DASH) return this.targetX - 57;
        const e = (t - TECH_CHARGE) / TECH_DASH;
        const ease = e * e * (3 - 2 * e);
        return this.casterX + (this.targetX - 57 - this.casterX) * ease;
    }

    _drawUnits(ctx) {
        if (this.battleOverlay) return;
        const gy = this.groundY;
        const cx = this._getCasterDrawX();
        ctx.fillStyle = 'rgba(55,90,180,0.9)';
        ctx.fillRect(cx - 12, gy - 44, 24, 44);
        ctx.strokeStyle = 'rgba(100,140,220,0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 12, gy - 44, 24, 44);
        ctx.fillStyle = 'rgba(180,55,55,0.9)';
        ctx.fillRect(this.targetX - 12, gy - 44, 24, 44);
    }

    _draw() {
        const ctx = this.ctx;
        if (this.battleOverlay) {
            ctx.clearRect(0, 0, this.width, this.height);
        } else {
            ctx.fillStyle = '#06050a';
            ctx.fillRect(0, 0, this.width, this.height);
            this._drawGrid(ctx);
        }

        if (this.tintDecay > 0 && this.tintColor) {
            ctx.save();
            ctx.globalAlpha = this.tintDecay * 0.55;
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = this.tintColor;
            ctx.fillRect(0, 0, this.width, this.height);
            ctx.restore();
        }
        if (this.flashDecay > 0) {
            ctx.fillStyle = `rgba(255,255,255,${this.flashDecay * 0.65})`;
            ctx.fillRect(0, 0, this.width, this.height);
        }

        const ox = this.shake ? (Math.random() - 0.5) * this.shake : 0;
        const oy = this.shake ? (Math.random() - 0.5) * this.shake : 0;
        ctx.save();
        ctx.translate(ox, oy);

        this._drawUnits(ctx);
        this.crossgate.drawUnder(ctx, this._cgState());

        for (const p of [...this.particles].sort((a, b) => (a.z ?? 0) - (b.z ?? 0))) {
            if (p.age < 0) continue;
            this._drawOne(ctx, p);
        }

        this.crossgate.drawOver(ctx);
        ctx.restore();
    }

    _tick() {
        const now = performance.now();
        const dt = Math.min((now - this._lastTime) / 1000, 0.05);
        this._lastTime = now;
        this.elapsed += dt * 1000;
        this._update(dt);
        this._draw();

        const cgAlive = this.crossgate.hasParticles();
        const luxeAlive = this.particles.some(p => p.life > 0 && p.age >= 0);
        if (this.elapsed < this.duration || luxeAlive || cgAlive) {
            this._raf = requestAnimationFrame(() => this._tick());
        } else {
            this.active = false;
            this._raf = null;
            if (this.onComplete) this.onComplete();
        }
    }
}

export { LuxeParticleEngine as SkillParticleEngine };
