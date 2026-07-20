/**
 * Premium VFX showcase — overrides 3 V2 effectIds for A/B demo only.
 * Does not modify battle/ source; call applyPremium() / restoreOriginal().
 */

import { LUXE_FACTORIES } from '../battle/skill_particle_luxe.js';
import {
    CG_TECH_CHARGE as TECH_CHARGE,
    CG_TECH_DASH as TECH_DASH,
    CG_MAGIC_CHARGE as MAGIC_CHARGE,
    CG_COMBO_HIT_GAP as COMBO_HIT_GAP
} from '../battle/crossgate_v2_engine.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

const FIRE_COLORS = ['#ff2200', '#ff5500', '#ff8800', '#ffcc00', '#ffff66', '#ffffff'];
const QI_COLORS = ['#00bbff', '#44eeff', '#88ffff', '#ffffff', '#ffdd44', '#0066ff'];
const SLASH_GOLD = ['#ffffff', '#ffffee', '#ffeeaa', '#ffd700', '#88ccff'];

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
    const fx = ctx?.fxScale ?? 1;
    return {
        cx, cy, groundY, lv, fx,
        casterX: ctx?.casterX ?? cx - 130 * fx,
        casterY: ctx?.casterY ?? groundY,
        casterGroundY: ctx?.casterGroundY ?? ctx?.casterY ?? groundY,
        hitCount: ctx?.hitCount ?? (2 + lv - 1),
        advantage: !!ctx?.advantage,
        scale: (0.55 + lv * 0.05) * fx
    };
}

function lvN(base, perLv, lv) {
    return Math.floor(base + (lv - 1) * perLv);
}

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

function luxeNova(cx, cy, gy, color, color2, maxR, delay = 0, life = 0.95) {
    return makeParticle({
        type: 'nova', x: cx, y: cy, groundY: gy, life, maxLife: life, delay,
        size: 16, sizeEnd: maxR, color, color2: color2 || '#ffffff', glow: 30, blend: 'lighter', z: 35
    });
}

function elementGlow(tx, ty, gy, delay, lv, color, color2, life = 0.85) {
    const r = (42 + lv * 10) * (0.72 + lv * 0.1);
    return [
        luxeNova(tx, ty - 6, gy, color, color2, r, delay, life),
        ...burst(lvN(10, 3, lv), () => {
            const a = rand(0, TAU);
            return makeParticle({
                type: 'spark', x: tx, y: ty,
                vx: Math.cos(a) * rand(3, 10), vy: Math.sin(a) * rand(3, 10),
                life: 0.7, maxLife: 0.7, delay: delay + rand(0, 0.08),
                color: color2, glow: 12 + lv, groundY: gy, z: rand(8, 30)
            });
        })
    ];
}

function makeFlame(x, y, gy, opts = {}) {
    const s = opts.scale || 1;
    return makeParticle({
        type: 'flame', x, y, groundY: gy,
        vx: rand(-1.4, 1.4) * s, vy: rand(-6.5, -2.2) * s,
        z: rand(10, 60), vz: rand(0.5, 2.2),
        life: rand(0.5, 1.05), maxLife: 1.05,
        size: rand(12, 26) * s, sizeEnd: rand(2, 7) * s,
        color: opts.color || pick(FIRE_COLORS),
        colorEnd: pick(['#ffcc00', '#ffff66', '#ff8800']),
        glow: rand(16, 28), blend: 'lighter', drag: 0.97, flicker: true,
        delay: opts.delay || 0
    });
}

function makeEmber(x, y, gy, delay = 0, scale = 1) {
    return makeParticle({
        type: 'ember', x, y, groundY: gy,
        vx: rand(-2.5, 2.5) * scale, vy: rand(-7, -2.5) * scale,
        z: rand(8, 50), life: rand(0.55, 1.15), maxLife: 1.15,
        size: rand(2.5, 7) * scale, color: pick(FIRE_COLORS), glow: rand(12, 20),
        blend: 'lighter', trail: true, delay
    });
}

function smokeWisp(cx, gy, spread, n, delay = 0, scale = 1) {
    return burst(n, () => makeParticle({
        type: 'smoke',
        x: cx + rand(-spread, spread) * scale,
        y: gy + rand(-6, 12),
        groundY: gy,
        vx: rand(-0.7, 0.7) * scale,
        vy: rand(-2.8, -0.9) * scale,
        z: rand(18, 65),
        life: rand(0.85, 1.55), maxLife: 1.55,
        size: rand(14, 32) * scale, sizeEnd: rand(34, 58) * scale,
        color: '#2a1100', colorEnd: '#884422',
        glow: 4, blend: 'source-over',
        delay: delay + rand(0, 0.28)
    }));
}

const techRelease = TECH_CHARGE + TECH_DASH;
const TECH_FX_BOOST = 1.38;

/** Premium combo hit: ghost slash + white core + ground ring + layered sparks */
function premiumComboHit(tx, ty, gy, delay, lv, scale, isFinale) {
    const s = scale;
    const angle = rand(-0.55, 0.55) + (Math.random() > 0.5 ? Math.PI * 0.15 : -Math.PI * 0.12);
    const len = (68 + lv * 9) * s * (isFinale ? 1.25 : 1);
    const particles = [
        // ghost slash (soft trailing edge)
        makeParticle({
            type: 'slashLine', x: tx, y: ty, groundY: gy,
            angle: angle + 0.18, length: len * 0.92, lineWidth: (1.2 + lv * 0.25) * s,
            life: 0.55, maxLife: 0.55, delay: delay + 0.02, z: 12
        }),
        // main slash
        makeParticle({
            type: 'slashLine', x: tx, y: ty, groundY: gy,
            angle, length: len, lineWidth: (2.2 + lv * 0.45) * s,
            life: 1, maxLife: 1, delay, z: 18
        }),
        // white impact core
        makeParticle({
            type: 'star', x: tx, y: ty - 4 * s, groundY: gy,
            life: 0.32, maxLife: 0.32, delay: delay + 0.01,
            size: (6 + lv * 0.6) * s, sizeEnd: (22 + lv * 2.5) * s,
            color: '#ffffff', glow: 22 + lv, blend: 'lighter', z: 40
        }),
        // ground shock ring
        makeParticle({
            type: 'ring', x: tx, y: ty, groundY: gy,
            life: 0.38, maxLife: 0.38, delay: delay + 0.015,
            size: 4, sizeEnd: (28 + lv * 5) * s * (isFinale ? 1.4 : 1),
            color: '#aaddff', glow: 16, blend: 'lighter', innerGlow: true, z: 22
        }),
        // blue glow bloom
        luxeNova(tx, ty - 4 * s, gy, '#2288ff', '#88ccff', (32 + lv * 6) * s * (isFinale ? 1.35 : 1), delay + 0.03, isFinale ? 0.7 : 0.48),
        // sparks — gold/white core spray
        ...burst(Math.floor(lvN(16, 4, lv) * (isFinale ? 1.4 : 1)), () => {
            const a = rand(0, TAU);
            const spd = rand(4.5, 13) * s;
            return makeParticle({
                type: 'spark', x: tx, y: ty,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - rand(0, 2) * s,
                life: 0.75, maxLife: 0.75, delay: delay + rand(0, 0.05),
                color: pick(SLASH_GOLD), glow: 10 + lv,
                groundY: gy, z: rand(6, 32), trail: Math.random() > 0.55
            });
        }),
        // cool-tone secondary sparks
        ...burst(lvN(8, 2, lv), () => {
            const a = rand(0, TAU);
            return makeParticle({
                type: 'spark', x: tx, y: ty,
                vx: Math.cos(a) * rand(2.5, 8) * s, vy: Math.sin(a) * rand(2.5, 8) * s,
                life: 0.55, maxLife: 0.55, delay: delay + rand(0.02, 0.08),
                color: pick(['#4488ff', '#66ccff', '#aaeeff', '#ffffff']),
                glow: 12 + lv, groundY: gy, z: rand(10, 36)
            });
        })
    ];

    if (isFinale) {
        particles.push(
            makeParticle({
                type: 'ring', x: tx, y: ty, groundY: gy,
                life: 0.5, maxLife: 0.5, delay: delay + 0.04,
                size: 8, sizeEnd: (55 + lv * 8) * s,
                color: '#ffffff', glow: 22, blend: 'lighter', z: 28
            }),
            luxeNova(tx, ty - 8 * s, gy, '#ffffcc', '#ffffff', (48 + lv * 7) * s, delay + 0.05, 0.55),
            ...burst(lvN(12, 3, lv), () => {
                const a = rand(0, TAU);
                return makeParticle({
                    type: 'spark', x: tx, y: ty,
                    vx: Math.cos(a) * rand(6, 16) * s, vy: Math.sin(a) * rand(6, 16) * s - 2 * s,
                    life: 0.9, maxLife: 0.9, delay: delay + rand(0.04, 0.1),
                    color: pick(['#ffffff', '#ffee88', '#88ddff']),
                    glow: 14 + lv, groundY: gy, z: rand(15, 45), trail: true
                });
            })
        );
    }
    return particles;
}

function premiumCombo(cx, cy, ctx) {
    const m = mgCtx(cx, cy, ctx);
    m.scale *= TECH_FX_BOOST;
    const hits = m.hitCount != null
        ? Math.max(1, Math.min(11, m.hitCount))
        : Math.max(2, Math.min(11, 2 + m.lv - 1));
    const hitFx = [];
    for (let i = 0; i < hits; i++) {
        const t = techRelease + i * COMBO_HIT_GAP;
        const ox = rand(-16, 16) * m.fx;
        const oy = rand(-10, 12) * m.fx;
        const isFinale = i === hits - 1;
        hitFx.push(...premiumComboHit(m.cx + ox, m.groundY + oy, m.groundY, t, m.lv, m.scale, isFinale));
    }
    const last = techRelease + (hits - 1) * COMBO_HIT_GAP;
    const particles = [...hitFx];
    if (m.advantage) {
        particles.push(...elementGlow(m.cx, m.groundY, m.groundY, last + 0.1, m.lv, '#ffcc00', '#ffffaa'));
    }
    return {
        particles,
        duration: Math.ceil((last + 0.95) * 1000),
        shake: 6 + Math.min(m.lv, 6),
        flash: 0.08 + m.lv * 0.006
    };
}

const QI_ORB_SIZE = 40;
const QI_ORB_RELEASE = TECH_CHARGE + 0.22;

function qiChargeRings(sx, sy, gy, delay, size, fx) {
    return [
        makeParticle({
            type: 'ring', x: sx, y: sy, groundY: gy,
            life: 0.45, maxLife: 0.45, delay: delay - 0.18,
            size: 8, sizeEnd: size * 1.35, color: '#00d4ff', glow: 26, blend: 'lighter', pulse: 3, z: 28
        }),
        makeParticle({
            type: 'ring', x: sx, y: sy, groundY: gy,
            life: 0.4, maxLife: 0.4, delay: delay - 0.1,
            size: 6, sizeEnd: size * 0.95, color: '#ffffff', glow: 18, blend: 'lighter', z: 30
        }),
        makeParticle({
            type: 'luxeCircle', x: sx, y: sy + 8 * fx, groundY: gy,
            life: 0.5, maxLife: 0.5, delay: delay - 0.2,
            size: 4, sizeEnd: size * 0.7, color: '#00aaff', color2: '#ffffff',
            glow: 12, blend: 'lighter', vr: 0.15
        }),
        ...burst(lvN(10, 2, 5), () => {
            const a = rand(0, TAU);
            const r = rand(18, 36) * fx;
            return makeParticle({
                type: 'spark', x: sx + Math.cos(a) * r, y: sy + Math.sin(a) * r * 0.4,
                vx: -Math.cos(a) * rand(1.5, 4), vy: -Math.sin(a) * rand(1, 3),
                life: 0.4, maxLife: 0.4, delay: delay - 0.15 + rand(0, 0.1),
                size: rand(3, 6) * fx, color: pick(QI_COLORS), glow: 14,
                blend: 'lighter', groundY: gy, z: rand(20, 50)
            });
        })
    ];
}

function qiFlyTrailPremium(sx, sy, ex, ey, delay, n, fx) {
    const particles = [];
    for (let i = 0; i < n; i++) {
        const t = i / n;
        const x = sx + (ex - sx) * t;
        const y = sy + (ey - sy) * t - 22 * fx;
        // cyan core trail
        particles.push(makeParticle({
            x, y,
            vx: rand(-1.5, 1.5), vy: rand(-1, 2.5),
            life: rand(0.35, 0.65), maxLife: 0.65,
            delay: delay + 0.08 + i * 0.022,
            size: rand(5, 11) * fx, sizeEnd: 0,
            color: pick(['#00ccff', '#44eeff', '#88ffff']),
            glow: rand(14, 24), blend: 'lighter', trail: true,
            groundY: sy, z: rand(20, 55)
        }));
        // gold accent trail
        if (i % 2 === 0) {
            particles.push(makeParticle({
                x: x + rand(-4, 4), y: y + rand(-3, 3),
                vx: rand(-2, 2), vy: rand(-1, 2),
                life: rand(0.28, 0.5), maxLife: 0.5,
                delay: delay + 0.1 + i * 0.022,
                size: rand(3, 7) * fx, sizeEnd: 0,
                color: pick(['#ffdd44', '#ffff88', '#ffaa00']),
                glow: rand(10, 18), blend: 'lighter', trail: true,
                groundY: sy, z: rand(15, 45)
            }));
        }
    }
    return particles;
}

function qiMegaImpactPremium(tx, ty, gy, delay, fx, lv) {
    const orb = QI_ORB_SIZE * fx;
    const particles = [
        // white flash core
        makeParticle({
            type: 'star', x: tx, y: ty, groundY: gy,
            life: 0.4, maxLife: 0.4, delay,
            size: 14 * fx, sizeEnd: orb * 2.2,
            color: '#ffffff', glow: 36, blend: 'lighter', z: 60
        }),
        // primary nova
        makeParticle({
            type: 'nova', x: tx, y: ty, groundY: gy,
            life: 0.9, maxLife: 0.9, delay,
            size: orb * 0.55, sizeEnd: orb * 3.8,
            color: '#00bbff', color2: '#ffff88',
            glow: 44, blend: 'lighter', z: 52
        }),
        // shockwave rings (layered)
        makeParticle({
            type: 'ring', x: tx, y: ty, groundY: gy,
            life: 0.72, maxLife: 0.72, delay: delay + 0.03,
            size: 10, sizeEnd: orb * 4.2,
            color: '#0066ff', glow: 22, blend: 'lighter', z: 42
        }),
        makeParticle({
            type: 'ring', x: tx, y: ty, groundY: gy,
            life: 0.55, maxLife: 0.55, delay: delay + 0.08,
            size: 6, sizeEnd: orb * 3.2,
            color: '#ffffff', glow: 18, blend: 'lighter', z: 44
        }),
        // residual glow
        luxeNova(tx, ty - 6 * fx, gy, '#44ccff', '#ffffff', orb * 2.4, delay + 0.18, 0.7),
        ...luxeCircle(tx, gy, '#00aaff', 36 + lv * 2, delay + 0.05)
    ];

    // debris spray — multi color layers
    ['#00bbff', '#ffff88', '#0066ff', '#ffffff'].forEach((col, ci) => {
        particles.push(...burst(22 + lv, () => {
            const a = rand(0, TAU);
            const spd = rand(5, 16) * fx;
            return makeParticle({
                x: tx, y: ty,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - rand(1, 5) * fx,
                z: rand(12, 70), vz: rand(-2, 3),
                life: rand(0.55, 1.1), maxLife: 1.1,
                delay: delay + 0.03 + ci * 0.018,
                size: rand(3.5, 9) * fx, sizeEnd: 0,
                color: col, glow: rand(12, 26), blend: 'lighter',
                drag: 0.93, groundY: gy, trail: true
            });
        }));
    });

    // rising residual sparks
    particles.push(...burst(lvN(14, 3, lv), () => makeParticle({
        type: 'spark', x: tx + rand(-20, 20) * fx, y: ty,
        vx: rand(-2, 2), vy: rand(-8, -3) * fx,
        life: 0.8, maxLife: 0.8, delay: delay + rand(0.1, 0.35),
        size: rand(4, 8) * fx, color: pick(QI_COLORS), glow: 16,
        blend: 'lighter', groundY: gy, z: rand(25, 60), trail: true
    })));

    return particles;
}

function premiumQiBullet(cx, cy, ctx) {
    const m = mgCtx(cx, cy, ctx);
    const fx = m.fx;
    const orbSize = QI_ORB_SIZE * fx;
    const dirX = Math.sign((m.cx - m.casterX) || 1);
    const flyY = Math.min(m.casterY, m.groundY) - 28 * fx;
    const sx = m.casterX + dirX * 18 * fx;
    const sy = flyY;
    const ex = m.cx;
    const ey = flyY;
    const orbDelay = QI_ORB_RELEASE;
    const impactDelay = orbDelay + 0.55;

    const particles = [
        ...qiChargeRings(sx, sy, m.groundY, orbDelay, orbSize, fx),
        makeParticle({
            type: 'qiOrb', sx, sy, tx: ex, ty: ey, x: sx, y: sy,
            life: 0.58, maxLife: 0.58, delay: orbDelay,
            size: orbSize, sizeEnd: orbSize,
            color: '#00ccff', color2: '#ffffff', color3: '#0066ff',
            glow: 42, blend: 'lighter', zPeak: 0, groundY: m.groundY, trail: true, pulse: 2.5
        }),
        // secondary soft orb halo
        makeParticle({
            type: 'ring', x: sx, y: sy, groundY: m.groundY,
            life: 0.55, maxLife: 0.55, delay: orbDelay,
            size: orbSize * 0.4, sizeEnd: orbSize * 1.1,
            color: '#88eeff', glow: 20, blend: 'lighter', z: 35
        }),
        ...qiFlyTrailPremium(sx, sy, ex, ey, orbDelay, 28, fx),
        ...burst(12, (_, i) => makeParticle({
            type: 'spark', x: sx, y: sy,
            vx: Math.abs(ex - sx) * 0.045 * dirX, vy: 0,
            life: 0.4, maxLife: 0.4, delay: orbDelay + i * 0.028,
            size: 7 * fx, color: i % 2 ? '#00ccff' : '#ffcc00',
            glow: 18, blend: 'lighter', trail: true, groundY: sy, z: 20
        })),
        ...qiMegaImpactPremium(ex, ey, m.groundY, impactDelay, fx, m.lv)
    ];

    if (m.advantage) {
        particles.push(...elementGlow(m.cx, m.groundY, m.groundY, impactDelay + 0.08, m.lv, '#ffcc00', '#ffffaa'));
    }

    return {
        particles,
        duration: Math.ceil((impactDelay + 0.95) * 1000),
        shake: 18 + m.lv,
        flash: 0.2
    };
}

function premiumFireImpact(cx, cy, gy, delay, lv, fx) {
    const s = (0.7 + lv * 0.06) * fx;
    const spread = (48 + lv * 4) * fx;
    const particles = [
        // incoming fireball (short fall into impact)
        makeParticle({
            type: 'fireball',
            sx: cx, sy: gy - 120 * fx,
            tx: cx, ty: gy - 12 * fx,
            x: cx, y: gy - 120 * fx,
            life: 0.38, maxLife: 0.38, delay: delay - 0.35,
            size: (20 + lv * 1.5) * fx,
            color: '#ff3300', color2: '#ffee00',
            glow: 30, blend: 'lighter', zPeak: 70 * fx, groundY: gy, trail: true
        }),
        // impact circles
        ...luxeCircle(cx, gy, '#ff5500', (42 + lv * 3) * fx, delay),
        ...luxeCircle(cx, gy, '#ffcc00', (28 + lv * 2) * fx, delay + 0.05),
        // rising fire pillar
        makeParticle({
            type: 'luxePillar', x: cx, y: gy, groundY: gy,
            life: 0.95, maxLife: 0.95, delay: delay + 0.02,
            height: (140 + lv * 12) * fx, width: (36 + lv * 2) * fx,
            color: '#ff4400', color2: '#ffff88', glow: 26, blend: 'lighter'
        }),
        // core nova + secondary blast
        luxeNova(cx, cy - 18 * fx, gy, '#ff4400', '#ffff66', (90 + lv * 8) * fx, delay + 0.04, 0.85),
        luxeNova(cx, cy - 10 * fx, gy, '#ff8800', '#ffffff', (55 + lv * 5) * fx, delay + 0.28, 0.55),
        // ground burn
        makeParticle({
            type: 'burnGround', x: cx, y: gy, groundY: gy,
            life: 1.25, maxLife: 1.25, delay: delay + 0.02,
            size: 18 * fx, sizeEnd: (70 + lv * 6) * fx,
            color: '#ff2200', glow: 14, blend: 'lighter'
        }),
        makeParticle({
            type: 'ring', x: cx, y: gy, groundY: gy,
            life: 0.55, maxLife: 0.55, delay: delay + 0.03,
            size: 8, sizeEnd: (70 + lv * 7) * fx,
            color: '#ffaa44', glow: 18, blend: 'lighter', z: 20
        }),
        // white flash star
        makeParticle({
            type: 'star', x: cx, y: cy - 14 * fx, groundY: gy,
            life: 0.4, maxLife: 0.4, delay: delay + 0.02,
            size: 12 * fx, sizeEnd: (40 + lv * 3) * fx,
            color: '#ffffaa', glow: 28, blend: 'lighter', z: 50
        }),
        // flame zone
        ...burst(lvN(32, 5, lv), () => makeFlame(
            cx + rand(-spread, spread),
            gy + rand(-10, 6),
            gy,
            { delay: delay + rand(0, 0.4), scale: s }
        )),
        // ember spray
        ...burst(lvN(28, 4, lv), () => makeEmber(
            cx + rand(-spread * 1.1, spread * 1.1),
            gy,
            gy,
            delay + rand(0, 0.45),
            s
        )),
        // smoke
        ...smokeWisp(cx, gy, spread * 0.9, lvN(10, 1.5, lv), delay + 0.12, fx),
        // secondary delayed micro-burst
        ...burst(lvN(12, 2, lv), () => makeFlame(
            cx + rand(-spread * 0.6, spread * 0.6),
            gy + rand(-8, 4),
            gy,
            { delay: delay + 0.32 + rand(0, 0.2), scale: s * 0.85, color: pick(['#ff6600', '#ffaa00', '#ffff44']) }
        ))
    ];
    return particles;
}

function premiumFire(cx, cy, ctx) {
    const m = mgCtx(cx, cy, ctx);
    // Sync with Crossgate fire pulse (MAGIC_CHARGE + ~0.62)
    const impact = MAGIC_CHARGE + 0.62;
    const particles = [
        ...premiumFireImpact(m.cx, m.cy, m.groundY, impact, m.lv, m.fx)
    ];
    if (m.advantage) {
        particles.push(...elementGlow(m.cx, m.groundY, m.groundY, impact + 0.45, m.lv, '#ffcc00', '#ffffaa'));
    }
    return {
        particles,
        duration: Math.ceil((impact + 1.05) * 1000),
        shake: 14 + m.lv,
        flash: 0.28 + m.lv * 0.02,
        tint: 0.32 + m.lv * 0.02,
        tintColor: 'rgba(255,50,0,0.34)'
    };
}

export const PREMIUM_EFFECT_IDS = ['ml_v2_combo', 'ml_v2_qi_bullet', 'ml_v2_magic_fire'];

export const PREMIUM_EFFECT_LIST = [
    { id: 'ml_v2_combo', name: '連擊', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_qi_bullet', name: '氣功彈', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_magic_fire', name: '火焰魔法', category: '✨ 元素魔法', element: 'fire', usesLevel: true }
];

export const PREMIUM_FACTORIES = {
    ml_v2_combo: premiumCombo,
    ml_v2_qi_bullet: premiumQiBullet,
    ml_v2_magic_fire: premiumFire
};

const _original = {};
let _applied = false;

/** Snapshot current (V2) factories, then install premium overrides. */
export function applyPremium() {
    for (const id of PREMIUM_EFFECT_IDS) {
        if (!_original[id]) _original[id] = LUXE_FACTORIES[id];
        LUXE_FACTORIES[id] = PREMIUM_FACTORIES[id];
    }
    _applied = true;
}

/** Restore factories captured before premium was applied. */
export function restoreOriginal() {
    for (const id of PREMIUM_EFFECT_IDS) {
        if (_original[id]) LUXE_FACTORIES[id] = _original[id];
    }
    _applied = false;
}

export function isPremiumActive() {
    return _applied;
}

export function registerPremiumEffects() {
    applyPremium();
}
