/**
 * 技能 V2 — 戰鬥用（透明 overlay，無測試方塊/黑底）
 */

import { LuxeParticleEngine, LUXE_FACTORIES } from './skill_particle_luxe.js';
import { EFFECT_FACTORIES } from './skill_particle_effects.js';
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
function waterSpiralLuxe(cx, cy, gy, lv, delay = 0, fx = 1) {
    const n = Math.round((34 + lv * 3) * Math.min(1.15, fx + 0.15));
    const spread = (36 + lv * 3) * fx;
    const rise = (52 + lv * 4.5) * fx;
    const spiral = Array.from({ length: n }, (_, i) => {
        const t = i / n;
        const a = t * TAU * 2.5;
        return makeParticle({
            x: cx + Math.cos(a) * t * spread, y: gy - t * rise,
            vx: Math.cos(a + Math.PI / 2) * (1.6 + lv * 0.06), vy: -0.9 - lv * 0.04,
            z: t * (50 + lv * 5), life: 0.88 - t * 0.28, maxLife: 0.88,
            delay: delay + t * 0.16,
            size: rand(2.5, 5) + lv * 0.15 * fx, color: pick(WATER_COLORS),
            glow: 8 + lv * 0.8, blend: 'lighter', groundY: gy, shape: 'diamond'
        });
    });
    return [
        ...luxeCircle(cx, gy, '#22aaff', (26 + lv * 3) * fx, delay),
        ...luxeCircle(cx, gy, '#66ddff', (14 + lv * 2) * fx, delay + 0.06),
        ...spiral,
        luxeNova(cx, cy - 10 * fx, gy, '#44ccff', '#ffffff', (42 + lv * 4.5) * fx, delay + 0.48, 0.75)
    ];
}

function luxeNova(cx, cy, gy, color, color2, maxR, delay = 0, life = 0.95) {
    return makeParticle({
        type: 'nova', x: cx, y: cy, groundY: gy, life, maxLife: life, delay,
        size: 16, sizeEnd: maxR, color, color2: color2 || '#ffffff', glow: 30, blend: 'lighter', z: 35
    });
}

function normalAttackHit(tx, ty, gy, delay, lv, angle = null, scale = 1) {
    const s = scale;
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

function blueGlow(tx, ty, gy, delay, lv, scale = 1) {
    const s = scale;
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

function greenGlow(tx, ty, gy, delay, lv, scale = 1) {
    const s = scale;
    return [
        luxeNova(tx, ty - 5, gy, '#22cc66', '#88ffaa', (38 + lv * 7) * s, delay, 0.55),
        ...burst(lvN(12, 2, lv), () => {
            const a = rand(0, TAU);
            return makeParticle({
                type: 'spark', x: tx, y: ty,
                vx: Math.cos(a) * rand(3, 10) * s, vy: Math.sin(a) * rand(3, 10) * s,
                life: 0.7, maxLife: 0.7, delay: delay + rand(0, 0.06),
                color: pick(['#33dd77', '#66ff99', '#aaffcc', '#ffffff', '#00ff88']),
                glow: 10 + lv, groundY: gy, z: rand(8, 30)
            });
        })
    ];
}

function powerSlashImpact(tx, ty, gy, angle, delay, lv, scale = 1) {
    const s = scale;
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

function scaleHealParticles(particles, cx, groundY, scale) {
    if (!scale || scale === 1) return particles || [];
    return (particles || []).map(p => {
        const next = { ...p };
        const anchorY = p.groundY ?? groundY;
        if (next.x != null) next.x = cx + (next.x - cx) * scale;
        if (next.y != null) next.y = anchorY + (next.y - anchorY) * scale;
        if (next.groundY != null) next.groundY = groundY;
        if (next.size != null) next.size *= scale;
        if (next.sizeEnd != null) next.sizeEnd *= scale;
        if (next.height != null) next.height *= scale;
        if (next.width != null) next.width *= scale;
        if (next.zPeak != null) next.zPeak *= scale;
        if (next.z != null) next.z *= scale;
        if (next.sx != null) next.sx = cx + (next.sx - cx) * scale;
        if (next.sy != null) next.sy = anchorY + (next.sy - anchorY) * scale;
        if (next.tx != null) next.tx = cx + (next.tx - cx) * scale;
        if (next.ty != null) next.ty = anchorY + (next.ty - anchorY) * scale;
        return next;
    });
}

const techRelease = TECH_CHARGE + TECH_DASH;
const TECH_FX_BOOST = 1.32;

regV2('ml_v2_combo', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    m.scale *= TECH_FX_BOOST;
    const hits = m.hitCount != null
        ? Math.max(1, Math.min(11, m.hitCount))
        : Math.max(2, Math.min(11, 2 + m.lv - 1));
    const hitFx = [];
    for (let i = 0; i < hits; i++) {
        const t = techRelease + i * COMBO_HIT_GAP;
        const ox = rand(-14, 14);
        const oy = rand(-8, 10);
        hitFx.push(
            ...normalAttackHit(m.cx + ox, m.groundY + oy, m.groundY, t, m.lv, null, m.scale),
            ...blueGlow(m.cx + ox, m.groundY + oy, m.groundY, t + 0.04, m.lv, m.scale)
        );
    }
    const last = techRelease + (hits - 1) * COMBO_HIT_GAP;
    const particles = [...hitFx];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.groundY, m.groundY, last + 0.12, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles,
        duration: Math.ceil((last + 0.85) * 1000),
        shake: 5 + Math.min(m.lv, 5),
        flash: 0.06 + m.lv * 0.005
    };
});

regV2('ml_v2_power_slash', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    m.scale *= TECH_FX_BOOST;
    const t = techRelease;
    const tx = m.cx;
    const ty = m.groundY;
    const angle = Math.atan2(ty - m.casterGroundY, m.cx - m.casterX);
    const particles = [
        ...powerSlashImpact(m.cx, ty, m.groundY, angle, t, m.lv, m.scale)
    ];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.groundY, m.groundY, t + 0.15, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles, duration: Math.ceil((techRelease + 0.85) * 1000),
        shake: 16 + m.lv * 1.5,
        flash: 0.22 + m.lv * 0.02
    };
});

regV2('ml_v2_armor_break', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    m.scale *= TECH_FX_BOOST;
    const t = techRelease;
    const ox = rand(-8, 8);
    const oy = rand(-6, 8);
    const particles = [
        ...normalAttackHit(m.cx + ox, m.groundY + oy, m.groundY, t, m.lv, null, m.scale),
        ...greenGlow(m.cx + ox, m.groundY + oy, m.groundY, t + 0.04, m.lv, m.scale),
        ...greenGlow(m.cx, m.groundY, m.groundY, t + 0.1, m.lv, m.scale * 0.85),
    ];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.groundY, m.groundY, t + 0.15, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles,
        duration: Math.ceil((techRelease + 0.85) * 1000),
        shake: 8 + Math.min(m.lv, 5),
        flash: 0.1 + m.lv * 0.008,
    };
});

const QI_ORB_SIZE = 38;
const QI_ORB_RELEASE = TECH_CHARGE + 0.22;

function qiFlyTrail(sx, sy, ex, ey, color, delay, n, fx) {
    return burst(n, (_, i) => {
        const t = i / n;
        return makeParticle({
            x: sx + (ex - sx) * t, y: sy + (ey - sy) * t - 20 * fx,
            vx: rand(-2, 2), vy: rand(-1, 3),
            life: rand(0.3, 0.6), maxLife: 0.6,
            delay: delay + 0.1 + i * 0.025,
            size: rand(4, 9) * fx, sizeEnd: 0,
            color, glow: rand(12, 22), blend: 'lighter', trail: true,
            groundY: sy, z: rand(15, 50),
        });
    });
}

function qiMegaImpact(tx, ty, gy, colors, delay, fx) {
    const c = colors[0];
    const particles = [
        makeParticle({
            type: 'nova', x: tx, y: ty, groundY: gy,
            life: 0.85, maxLife: 0.85, delay,
            size: QI_ORB_SIZE * 0.6 * fx, sizeEnd: QI_ORB_SIZE * 3.5 * fx,
            color: c, color2: colors[1] || '#ffffff',
            glow: 40, blend: 'lighter', z: 50,
        }),
        makeParticle({
            type: 'ring', x: tx, y: ty, groundY: gy,
            life: 0.7, maxLife: 0.7, delay: delay + 0.05,
            size: 10, sizeEnd: QI_ORB_SIZE * 4 * fx,
            color: colors[2] || c, glow: 20, blend: 'lighter', z: 40,
        }),
        makeParticle({
            type: 'star', x: tx, y: ty, groundY: gy,
            life: 0.55, maxLife: 0.55, delay: delay + 0.02,
            size: 12, sizeEnd: QI_ORB_SIZE * 1.8 * fx,
            color: '#ffffff', glow: 30, blend: 'lighter', z: 55,
        }),
    ];
    colors.forEach((col, ci) => {
        particles.push(...burst(20, () => {
            const a = rand(0, TAU);
            const s = rand(4, 14);
            return makeParticle({
                x: tx, y: ty,
                vx: Math.cos(a) * s, vy: Math.sin(a) * s - rand(1, 4),
                z: rand(10, 60), vz: rand(-2, 2),
                life: rand(0.5, 1.0), maxLife: 1.0,
                delay: delay + 0.04 + ci * 0.02,
                size: rand(3, 8), sizeEnd: 0,
                color: col, glow: rand(10, 24), blend: 'lighter',
                drag: 0.94, groundY: gy, trail: true,
            });
        }));
    });
    return particles;
}

regV2('ml_v2_qi_bullet', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const fx = m.fx;
    const orbSize = QI_ORB_SIZE * fx;
    // 沿螢幕 X 軸水平飛向敵人（zPeak=0，Y 固定），保證朝目標的 X 位移 > 0
    const dirX = Math.sign((m.cx - m.casterX) || 1);
    const flyY = Math.min(m.casterY, m.groundY) - 28 * fx;
    const sx = m.casterX + dirX * 18 * fx;
    const sy = flyY;
    const ex = m.cx;
    const ey = flyY;
    const orbDelay = QI_ORB_RELEASE;
    const impactDelay = orbDelay + 0.55;
    const particles = [
        makeParticle({
            type: 'ring', x: m.casterX, y: m.casterY - 32 * fx, groundY: m.groundY,
            life: 0.4, maxLife: 0.4, delay: orbDelay - 0.1,
            size: 12, sizeEnd: orbSize * 1.2, color: '#00d4ff', glow: 24, blend: 'lighter', pulse: 3, z: 25,
        }),
        makeParticle({
            type: 'qiOrb', sx, sy, tx: ex, ty: ey, x: sx, y: sy,
            life: 0.58, maxLife: 0.58, delay: orbDelay,
            size: orbSize, sizeEnd: orbSize,
            color: '#00ccff', color2: '#ffffff', color3: '#0066ff',
            glow: 38, blend: 'lighter', zPeak: 0, groundY: m.groundY, trail: true, pulse: 2,
        }),
        ...qiFlyTrail(sx, sy, ex, ey, '#ffdd44', orbDelay, 18, fx),
        ...burst(8, (_, i) => makeParticle({
            type: 'spark', x: sx, y: sy,
            vx: Math.abs(ex - sx) * 0.04 * dirX, vy: 0,
            life: 0.35, maxLife: 0.35, delay: orbDelay + i * 0.03,
            size: 6, color: i % 2 ? '#00ccff' : '#ffcc00', glow: 16, blend: 'lighter', trail: true, groundY: sy, z: 20,
        })),
        ...qiMegaImpact(ex, ey, m.groundY, ['#00bbff', '#ffff88', '#0066ff'], impactDelay, fx),
    ];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.groundY, m.groundY, impactDelay + 0.08, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles,
        duration: Math.ceil((impactDelay + 0.85) * 1000),
        shake: 16 + m.lv,
        flash: 0.15,
    };
});

regV2('ml_v2_magic_earth', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const release = MAGIC_CHARGE;
    const impact = release + 0.72;
    const rockSize = (22 + m.lv * 3.5) * m.fx;
    const fallH = 200 * m.fx;
    const particles = [
        makeParticle({
            type: 'rock', sx: m.cx, sy: m.groundY - fallH, tx: m.cx, ty: m.groundY,
            x: m.cx, y: m.groundY - fallH + 20 * m.fx, life: 0.72, maxLife: 0.72, delay: release,
            size: rockSize, sizeEnd: rockSize, color: '#887766', color2: '#ccbbaa',
            glow: 8, blend: 'source-over', zPeak: (32 + m.lv * 2.5) * m.fx,
            groundY: m.groundY, rot: rand(0, TAU), vr: 0.16
        })
    ];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.groundY, m.groundY, impact + 0.1, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles, duration: Math.ceil((MAGIC_CHARGE + 0.92) * 1000), shake: 14 + m.lv * 1.2,
        flash: 0.16 + m.lv * 0.02,
        tint: 0.12 + m.lv * 0.015,
        tintColor: 'rgba(40,180,60,0.2)'
    };
});

regV2('ml_v2_magic_water', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const release = MAGIC_CHARGE;
    const particles = [
        ...waterSpiralLuxe(m.cx, m.groundY, m.groundY, m.lv, release + 0.02, m.fx)
    ];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.groundY, m.groundY, release + 0.85, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles, duration: Math.ceil((MAGIC_CHARGE + 0.95) * 1000), shake: 8 + m.lv * 0.5,
        flash: 0.12 + m.lv * 0.015,
        tint: 0.2 + m.lv * 0.02,
        tintColor: 'rgba(30,120,255,0.25)'
    };
});

regV2('ml_v2_magic_fire', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const particles = [];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.groundY, m.groundY, MAGIC_CHARGE + 0.9, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles, duration: Math.ceil((MAGIC_CHARGE + 0.75) * 1000), shake: 12 + m.lv,
        flash: 0.2 + m.lv * 0.02,
        tint: 0.28 + m.lv * 0.02,
        tintColor: 'rgba(255,60,0,0.3)'
    };
});

regV2('ml_v2_magic_wind', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const particles = [];
    if (m.advantage) particles.push(...elementGlow(m.cx, m.groundY, m.groundY, MAGIC_CHARGE + 0.75, m.lv, '#ffcc00', '#ffffaa'));
    return {
        particles, duration: Math.ceil((MAGIC_CHARGE + 0.85) * 1000), shake: 12 + m.lv * 1.2,
        flash: 0.32 + m.lv * 0.025,
        tint: 0.2 + m.lv * 0.02,
        tintColor: 'rgba(255,220,0,0.24)'
    };
});

regV2('ml_heal_all', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const base = EFFECT_FACTORIES.ml_heal_all(cx, cy, ctx);
    const release = MAGIC_CHARGE;
    const scale = m.fx;
    return {
        ...base,
        particles: scaleHealParticles(
            (base.particles || []).map(p => ({
                ...p,
                delay: (p.delay || 0) + release,
            })),
            cx,
            m.groundY,
            scale,
        ),
        duration: Math.ceil((MAGIC_CHARGE + 0.95) * 1000),
        shake: 6 * scale,
        flash: base.flash ?? 0.12,
    };
});

regV2('ml_item_heal_red', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const release = MAGIC_CHARGE;
    return {
        particles: [
            ...luxeCircle(cx, m.groundY, '#ff3355', 32, release + 0.02),
            ...luxeCircle(cx, m.groundY, '#ff7777', 22, release + 0.08),
            luxeNova(cx, cy - 16, m.groundY, '#ff4466', '#ffffff', 48, release + 0.2, 0.62),
        ],
        duration: Math.ceil((MAGIC_CHARGE + 0.8) * 1000),
        shake: 4,
        flash: 0.12,
        tint: 0.1,
        tintColor: 'rgba(255,80,80,0.18)',
    };
});

regV2('ml_item_heal_blue', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const release = MAGIC_CHARGE;
    return {
        particles: [
            ...luxeCircle(cx, m.groundY, '#3399ff', 32, release + 0.02),
            ...luxeCircle(cx, m.groundY, '#66d5ff', 22, release + 0.08),
            luxeNova(cx, cy - 16, m.groundY, '#33aaff', '#ffffff', 48, release + 0.2, 0.62),
        ],
        duration: Math.ceil((MAGIC_CHARGE + 0.8) * 1000),
        shake: 4,
        flash: 0.12,
        tint: 0.1,
        tintColor: 'rgba(80,140,255,0.2)',
    };
});

regV2('capture_throw', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const by = m.groundY;
    return {
        particles: [
            makeParticle({
                type: 'projectile',
                sx: m.casterX + 6,
                sy: m.casterY - 48,
                tx: cx,
                ty: by - 6,
                x: m.casterX + 6,
                y: m.casterY - 48,
                life: 0.9,
                maxLife: 0.9,
                size: 14,
                color: '#aa66ff',
                colorEnd: '#ffffff',
                glow: 20,
                blend: 'lighter',
                zPeak: 72,
                groundY: m.groundY,
                trail: true,
            }),
            luxeNova(cx, by - 10, m.groundY, '#8844ff', '#ffffff', 44, 0.86, 0.65),
        ],
        duration: 1100,
        shake: 4,
        flash: 0.14,
    };
});

regV2('capture_suction', (cx, cy, ctx) => {
    const m = mgCtx(cx, cy, ctx);
    const by = m.groundY;
    const colors = ['#33dd66', '#33aaff', '#ff4444', '#ffdd33'];
    const particles = [];
    const topY = by - 160;
    for (let w = 0; w < 10; w++) {
        const delay = w * 0.12;
        const ringR = 50 + w * 3;
        for (let i = 0; i < 16; i++) {
            const a = (i / 16) * TAU + w * 0.2;
            const sx = cx + Math.cos(a) * ringR * rand(0.8, 1.04);
            const sy = topY + (w % 4) * 10 + Math.sin(a * 1.3) * 8;
            particles.push(makeParticle({
                type: 'projectile',
                sx,
                sy,
                tx: cx,
                ty: by - 6,
                x: sx,
                y: sy,
                life: 0.72,
                maxLife: 0.9,
                delay,
                size: rand(1.8, 3.8),
                sizeEnd: 0.5,
                color: pick(colors),
                glow: 10,
                blend: 'lighter',
                groundY: m.groundY,
                trail: Math.random() > 0.7,
            }));
        }
    }
    particles.push(
        ...luxeCircle(cx, m.groundY, '#33dd66', 24, 0),
        ...luxeCircle(cx, m.groundY, '#33aaff', 30, 0.24),
        ...luxeCircle(cx, m.groundY, '#ff4444', 34, 0.5),
        ...luxeCircle(cx, m.groundY, '#ffdd33', 38, 0.76),
    );
    return {
        particles,
        duration: 2200,
        shake: 3,
        flash: 0.08,
        tint: 0.08,
        tintColor: 'rgba(70,120,255,0.14)',
    };
});

/** V2 魔法爆點時刻（毫秒，由特效開始計） */
export function getV2MagicImpactMs(effectId) {
    const base = MAGIC_CHARGE * 1000;
    if (effectId === 'ml_heal_all') return base + 700;
    if (effectId === 'ml_v2_magic_fire') return base + 630;
    if (effectId === 'ml_v2_magic_water') return base + 520;
    if (effectId === 'ml_v2_magic_earth') return base + 720;
    if (effectId === 'ml_v2_magic_wind') return base + 720;
    return base + 700;
}

/** 跳過唱吟後，僅落點段所需等待（毫秒） */
export function getV2MagicStrikeMs(effectId) {
    const chargeMs = MAGIC_CHARGE * 1000;
    return Math.max(200, getV2MagicImpactMs(effectId) - chargeMs);
}

export const V2_NAMES = {
    ml_v2_combo: '連擊',
    ml_v2_power_slash: '強力斬',
    ml_v2_armor_break: '破防擊',
    ml_v2_qi_bullet: '氣功彈',
    ml_v2_counter_stance: '反擊',
    ml_v2_flash_strike: '閃擊',
    ml_v2_position_guard: '位置保護',
    ml_v2_mercy_strike: '手下留情',
    ml_v2_magic_earth: '落石魔法',
    ml_v2_magic_water: '水螺旋魔法',
    ml_v2_magic_fire: '火焰魔法',
    ml_v2_magic_wind: '閃電魔法'
};

export const V2_EFFECT_LIST = [
    { id: 'ml_v2_combo', name: '連擊', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_power_slash', name: '強力斬', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_armor_break', name: '破防擊', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_qi_bullet', name: '氣功彈', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_counter_stance', name: '反擊', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_flash_strike', name: '閃擊', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_position_guard', name: '位置保護', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_mercy_strike', name: '手下留情', category: '⚔ 鬥技', element: null, usesLevel: true },
    { id: 'ml_v2_magic_earth', name: '落石魔法', category: '✨ 元素魔法', element: 'earth', usesLevel: true },
    { id: 'ml_v2_magic_water', name: '水螺旋魔法', category: '✨ 元素魔法', element: 'water', usesLevel: true },
    { id: 'ml_v2_magic_fire', name: '火焰魔法', category: '✨ 元素魔法', element: 'fire', usesLevel: true },
    { id: 'ml_v2_magic_wind', name: '閃電魔法', category: '✨ 元素魔法', element: 'wind', usesLevel: true }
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
        const gatherOnlyTech = !!options.gatherOnly && this.crossgate.isTechnique(effectId);
        if (!factory && !gatherOnlyTech) return false;

        if (this.active) {
            if (this.onComplete) {
                const prevDone = this.onComplete;
                this.onComplete = null;
                prevDone();
            }
            this.active = false;
            this._finishBattleEffect();
        }

        this._effectId = effectId;
        this.fxScale = options.fxScale ?? 1;
        this.targetX = options.targetX ?? x ?? this.width * 0.55;
        this.groundY = options.groundY ?? y ?? this.height * 0.55;
        this.targetY = this.groundY;
        this.casterX = options.casterX ?? this.width * 0.22;
        this.casterY = options.casterY ?? this.groundY;
        this.casterGroundY = options.casterGroundY ?? this.casterY;
        this._level = Math.max(1, Math.min(10, options.level ?? 1));
        this.battleDriven = options.battleDriven !== false;
        this._battleAnchor = this.battleDriven ? (options.battleAnchor || null) : null;
        this._lastBattleScreen = null;

        this.crossgate.reset();
        if (this.crossgate.isMagic(effectId)) {
            this.crossgate.initMagic(effectId, this.targetX, this.targetY, this._level);
        }

        this._gatherOnly = !!options.gatherOnly;
        this._magicChantOnly = !!options.magicChantOnly;
        this._magicImpactOnly = !!options.magicImpactOnly || !!options.skipMagicCharge;
        this._multiImpactAnchors = Array.isArray(options.multiImpactAnchors)
            ? options.multiImpactAnchors : null;
        this._extraMagicTargets = [];
        this._splashImpactTargets = [];
        if (this._gatherOnly) {
            this.particles = [];
            this.duration = Math.ceil(TECH_CHARGE * 1000);
            this.shake = 0;
            this.flash = 0;
            this.flashDecay = 0;
            this.tint = 0;
            this.tintDecay = 0;
            this.tintColor = null;
        } else if (this._magicChantOnly && this.crossgate.isMagic(effectId)) {
            this.particles = [];
            this.duration = Math.ceil(MAGIC_CHARGE * 1000);
            this.shake = 0;
            this.flash = 0;
            this.flashDecay = 0;
            this.tint = 0;
            this.tintDecay = 0;
            this.tintColor = null;
        } else {
            const impactAnchors = this._multiImpactAnchors;
            const splashCrossgateOnly = this._magicImpactOnly && impactAnchors?.length
                && effectId !== 'ml_heal_all';

            if (splashCrossgateOnly) {
                this.particles = [];
                this.shake = 0;
                this.flash = 0;
                this.flashDecay = 0;
                this.tint = 0;
                this.tintDecay = 0;
                this.tintColor = null;
                const tail = 550;
                this.duration = Math.ceil(MAGIC_CHARGE * 1000 + getV2MagicStrikeMs(effectId) + tail);
            } else {
            const screenPositions = [];
            if (impactAnchors?.length && this._battleAnchor?.project) {
                const { project } = this._battleAnchor;
                for (const anchor of impactAnchors) {
                    const pos3D = anchor.resolveTarget?.();
                    if (!pos3D) continue;
                    const s = project(pos3D);
                    screenPositions.push({ x: s.x, y: s.y, advantage: !!anchor.advantage });
                }
            }
            if (!screenPositions.length) {
                screenPositions.push({ x: this.targetX, y: this.groundY, advantage: !!options.advantage });
            }

            let allParticles = [];
            let maxDuration = 1500;
            let maxShake = 0;
            let maxFlash = 0;
            let maxTint = 0;
            let tintColor = null;

            for (const pos of screenPositions) {
                const ctx3 = {
                    casterX: this.casterX,
                    casterY: this.casterY,
                    casterGroundY: this.casterGroundY,
                    groundY: pos.y,
                    level: this._level,
                    fxScale: this.fxScale,
                    hitCount: options.hitCount ?? (2 + this._level - 1),
                    advantage: pos.advantage,
                };
                const result = factory(pos.x, pos.y, ctx3);
                const batch = (result.particles || []).map(p => ({
                    ...p,
                    age: -(p.delay || 0),
                    groundY: p.groundY ?? pos.y,
                }));
                allParticles = allParticles.concat(batch);
                maxDuration = Math.max(maxDuration, result.duration || 1500);
                maxShake = Math.max(maxShake, (result.shake || 0) * this.fxScale);
                maxFlash = Math.max(maxFlash, result.flash || 0);
                maxTint = Math.max(maxTint, result.tint || 0);
                if (result.tintColor) tintColor = result.tintColor;
            }

            this.particles = allParticles;
            this.duration = maxDuration;
            this.shake = maxShake;
            this.flash = maxFlash;
            this.flashDecay = this.flash;
            this.tint = maxTint;
            this.tintDecay = this.tint;
            this.tintColor = tintColor;
            if (options.strikeOnly) {
                const ranged = options.rangedRelease || this.crossgate.isRangedTechnique(effectId);
                const strikeAt = ranged ? TECH_CHARGE : TECH_CHARGE + TECH_DASH;
                let maxEnd = 0.4;
                this.particles = this.particles.map(p => {
                    const d = Math.max(0.03, (p.delay || 0) - strikeAt);
                    const life = p.maxLife ?? p.life ?? 0.5;
                    maxEnd = Math.max(maxEnd, d + life);
                    return { ...p, delay: d, age: -d };
                });
                this.duration = Math.ceil((maxEnd + 0.12) * 1000);
            }
            if (this._magicImpactOnly && this.crossgate.isMagic(effectId)) {
                const tail = 550;
                this.duration = Math.ceil(MAGIC_CHARGE * 1000 + getV2MagicStrikeMs(effectId) + tail);
            }
            }
        }
        this.elapsed = this._magicImpactOnly && this.crossgate.isMagic(effectId)
            ? MAGIC_CHARGE * 1000
            : ((options.skipTechCharge || options.strikeOnly || options.rangedRelease) ? TECH_CHARGE * 1000 : 0);
        this.active = true;
        this.onComplete = typeof onComplete === 'function' ? onComplete : null;
        this._onStrike = typeof options.onStrike === 'function' ? options.onStrike : null;
        this._strikeFired = false;
        this._lastTime = performance.now();

        if (this.battleDriven) {
            this._refreshBattleAnchors();
            this._syncExtraMagicTargets();
            this.active = true;
            return true;
        }
        if (this._raf) cancelAnimationFrame(this._raf);
        this._tick();
        return true;
    }

    _maybeFireStrike() {
        if (this._strikeFired || !this._onStrike) return;
        if (!this.crossgate.isTechnique(this._effectId)) return;
        const t = this.elapsed / 1000;
        const ranged = this.crossgate.isRangedTechnique(this._effectId);
        const strikeAt = ranged ? TECH_CHARGE + 0.22 : TECH_CHARGE + TECH_DASH;
        const particleHit = this.particles.some(p => p.age >= 0 && p.life > 0 && (p.type === 'qiOrb' || p.type === 'nova'));
        if (particleHit || t >= strikeAt) {
            this._strikeFired = true;
            this._onStrike();
        }
    }

    _finishBattleEffect() {
        this.particles = [];
        this.crossgate?.reset();
        this.shake = 0;
        this.flash = 0;
        this.flashDecay = 0;
        this.tint = 0;
        this.tintDecay = 0;
        this.tintColor = null;
        this._multiImpactAnchors = null;
        this._extraMagicTargets = [];
        this._splashImpactTargets = [];
    }

    /** 由 BattleRenderer3D 每幀驅動（與普通攻擊同一張 effectCanvas） */
    tickBattle(dt) {
        if (!this.active) return;
        this._refreshBattleAnchors();
        this._syncExtraMagicTargets();
        const spd = typeof window.getBattlePlaybackSpeed === 'function'
            ? window.getBattlePlaybackSpeed()
            : Math.max(1, Math.min(3, Math.floor(Number(window.battlePlaybackSpeed) || 1)));
        // Cap raw frame dt first, then apply 1x/2x/3x so low FPS still reaches full speedup.
        const step = Math.min(Math.max(dt > 0 ? dt : (1 / 60), 0), 0.05) * spd;
        this.elapsed += step * 1000;
        this._update(step);
        this._maybeFireStrike();
        this._draw();
        const cgAlive = this.crossgate.hasParticles();
        const luxeAlive = this.particles.some(p => p.life > 0 && p.age >= 0);
        const timedOut = this.elapsed > this.duration + 2000;
        if (!timedOut && (this.elapsed < this.duration || luxeAlive || cgAlive)) return;
        this.active = false;
        this._finishBattleEffect();
        if (this.onComplete) {
            const cb = this.onComplete;
            this.onComplete = null;
            cb();
        }
    }

    stop() {
        this.active = false;
        this.battleDriven = false;
        this._gatherOnly = false;
        this._magicChantOnly = false;
        this._magicImpactOnly = false;
        this._multiImpactAnchors = null;
        this._extraMagicTargets = [];
        this._splashImpactTargets = [];
        this._battleAnchor = null;
        this._lastBattleScreen = null;
        this._onStrike = null;
        this._strikeFired = false;
        if (this._raf) {
            cancelAnimationFrame(this._raf);
            this._raf = null;
        }
        this._finishBattleEffect();
    }

    _refreshBattleAnchors() {
        if (!this.battleDriven || !this._battleAnchor) return;
        const { target, caster, project, projectGround, casterProject } = this._battleAnchor;
        const projectCasterPos = casterProject || projectGround || project;
        const last = this._lastBattleScreen;

        let targetX = this.targetX;
        let groundY = this.groundY;
        const t3 = target?.();
        if (t3) {
            const s = project(t3);
            targetX = s.x;
            groundY = s.y;
        }

        let casterX = this.casterX;
        let casterGroundY = this.casterGroundY;
        const c3 = caster?.();
        if (c3) {
            const ground = projectCasterPos(c3);
            casterX = ground.x;
            casterGroundY = ground.y;
        }

        if (last) {
            const dxT = targetX - last.targetX;
            const dyT = groundY - last.groundY;
            const dxC = casterX - last.casterX;
            const dyC = casterGroundY - last.casterGroundY;
            if (dxT || dyT) this._shiftTargetLocked(dxT, dyT);
            if (dxC || dyC) this.crossgate.shiftCaster(dxC, dyC);
        }

        this.targetX = targetX;
        this.targetY = groundY;
        this.groundY = groundY;
        this.casterX = casterX;
        this.casterY = casterGroundY;
        this.casterGroundY = casterGroundY;
        this._lastBattleScreen = { targetX, groundY, casterX, casterGroundY };
        this._syncExtraMagicTargets();
    }

    _syncExtraMagicTargets() {
        if (!this._multiImpactAnchors?.length || !this._battleAnchor?.project) {
            this._extraMagicTargets = [];
            this._splashImpactTargets = [];
            return;
        }
        const { project } = this._battleAnchor;
        const screens = this._multiImpactAnchors.map((anchor, i) => {
            const pos3D = anchor.resolveTarget?.();
            if (!pos3D) return null;
            const s = project(pos3D);
            return {
                targetX: s.x,
                groundY: s.y,
                impactIndex: anchor.impactIndex ?? i,
            };
        }).filter(Boolean);
        this._splashImpactTargets = screens;
        this._extraMagicTargets = screens.length > 1 ? screens.slice(1) : [];
    }

    _shiftTargetLocked(dx, dy) {
        for (const p of this.particles) {
            p.x += dx;
            p.y += dy;
            if (p.groundY != null) p.groundY += dy;
            if (p.tx != null) p.tx += dx;
            if (p.ty != null) p.ty += dy;
            if (p.sx != null) p.sx += dx;
            if (p.sy != null) p.sy += dy;
        }
        this.crossgate.shiftTarget(dx, dy);
    }

    _cgState() {
        return {
            effectId: this._effectId,
            t: this.elapsed / 1000,
            lv: this._level,
            fxScale: this.fxScale,
            casterX: this.casterX,
            casterY: this.casterY,
            casterGroundY: this.casterGroundY,
            targetX: this.targetX,
            targetY: this.targetY,
            groundY: this.groundY,
            battleDriven: this.battleDriven,
            chantOnly: !!this._magicChantOnly,
            suppressChant: !!this._magicImpactOnly,
            impactOnly: !!this._magicImpactOnly,
            extraTargets: this._extraMagicTargets,
            splashImpactTargets: this._splashImpactTargets,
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
        if (this.crossgate.isRangedTechnique(this._effectId)) return this.casterX;
        if (t <= TECH_CHARGE) return this.casterX;
        if (t >= TECH_CHARGE + TECH_DASH) return this.targetX - 57;
        const e = (t - TECH_CHARGE) / TECH_DASH;
        const ease = e * e * (3 - 2 * e);
        return this.casterX + (this.targetX - 57 - this.casterX) * ease;
    }

    _drawUnits(_ctx) {
        // 戰鬥版：不繪製 test_effect 預覽用藍/紅方塊
    }

    _draw() {
        const ctx = this.ctx;
        if (!this.battleDriven) {
            ctx.clearRect(0, 0, this.width, this.height);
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
            ctx.save();
            ctx.globalAlpha = this.flashDecay * 0.65;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, this.width, this.height);
            ctx.restore();
        }

        const ox = this.shake ? (Math.random() - 0.5) * this.shake : 0;
        const oy = this.shake ? (Math.random() - 0.5) * this.shake : 0;
        ctx.save();
        ctx.translate(ox, oy);

        this.crossgate.drawUnder(ctx, this._cgState());

        for (const p of [...this.particles].sort((a, b) => (a.z ?? 0) - (b.z ?? 0))) {
            if (p.age < 0) continue;
            this._drawOne(ctx, p);
        }

        this.crossgate.drawOver(ctx, this._cgState());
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

        const cgAlive = this.crossgate.hasParticles();
        const luxeAlive = this.particles.some(p => p.life > 0 && p.age >= 0);
        const timedOut = this.elapsed > this.duration + 2000;
        if (!timedOut && (this.elapsed < this.duration || luxeAlive || cgAlive)) {
            this._raf = requestAnimationFrame(() => this._tick());
        } else {
            this.active = false;
            this._raf = null;
            this._finishBattleEffect();
            if (this.onComplete) this.onComplete();
        }
    }
}

export { LuxeParticleEngine as SkillParticleEngine };
