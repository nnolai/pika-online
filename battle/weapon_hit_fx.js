/**
 * 武器命中粒子（戰鬥 overlay 用）
 * 劍斜斬 / 斧上砍 / 槍橫刺 / 弓射箭+中箭
 */

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

export class WeaponHitEffects {
    constructor(ctx, canvas) {
        this.ctx = ctx;
        this.canvas = canvas;
        this.particles = [];
        this.arrows = [];
        this.damageTexts = [];
        this.screenShake = 0;
    }

    /** @returns {Promise<void>} resolved when bow lands (or immediately for melee) */
    playWeaponHit(weaponClass, casterScreen, targetScreen, opts = {}) {
        const amount = opts.amount ?? 0;
        const missed = !!opts.missed;
        const wx = targetScreen?.x ?? 0;
        const wy = targetScreen?.y ?? 0;
        const from = casterScreen || { x: wx - 120, y: wy };

        if (missed) return Promise.resolve();

        const cls = weaponClass || 'sword';
        if (cls === 'bow') {
            return this._playBowShot(from.x, from.y, wx, wy, amount, {
                resolveCaster: opts.resolveCaster,
                resolveTarget: opts.resolveTarget,
                project: opts.project,
            });
        }
        if (cls === 'axe') {
            this._spawnAxeChop(wx, wy, amount);
        } else if (cls === 'spear') {
            const extras = Array.isArray(opts.extraTargets) ? opts.extraTargets : [];
            this._spawnSpearThrust(from.x, from.y, wx, wy, amount);
            for (const t of extras) {
                if (!t) continue;
                this._spawnSpearImpactOnly(t.x, t.y, t.amount ?? amount);
            }
        } else {
            this._spawnSwordSlash(wx, wy, amount);
        }
        return Promise.resolve();
    }

    /** Combo layer: weapon impact only (連擊技能粒子另外播) */
    playWeaponImpactOnly(weaponClass, casterScreen, targetScreen, amount = 0) {
        return this.playWeaponHit(weaponClass, casterScreen, targetScreen, { amount, impactOnly: true });
    }

    _pushDamage(x, y, amount, arrowHit = false) {
        if (amount == null || amount <= 0) return;
        this.damageTexts.push({
            x: x + rand(-6, 6),
            y: y - 40,
            amount: Math.floor(amount),
            life: 1,
            vy: -4.5,
            arrowHit,
        });
    }

    _spawnSwordSlash(x, y, amount) {
        this.screenShake = Math.max(this.screenShake, 12);
        const angle = -Math.PI * 0.28 + rand(-0.06, 0.06);
        this.particles.push({
            type: 'slashLine', x, y, angle, length: 130, lineWidth: 7,
            age: 0, maxLife: 0.38, life: 1,
        });
        this.particles.push({
            type: 'slashLine', x: x - 6, y: y + 4, angle: angle + 0.12,
            length: 105, lineWidth: 3.5, age: -0.03, maxLife: 0.32, life: 1,
        });
        this.particles.push({ type: 'flash', x, y, r: 28, age: 0, maxLife: 0.22, life: 1 });
        this.particles.push({
            type: 'ring', x, y, r0: 6, r1: 42, r: 6, age: 0, maxLife: 0.35, life: 1, color: '#cceeff',
        });
        for (let i = 0; i < 20; i++) {
            const a = angle + rand(-0.9, 0.9);
            const spd = rand(4, 12);
            this.particles.push({
                type: 'spark', x, y,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
                age: rand(0, 0.04), maxLife: rand(0.45, 0.75), life: 1,
                color: pick(['#ffffff', '#FFD700', '#aaddff']),
            });
        }
        this._pushDamage(x, y, amount);
    }

    _spawnAxeChop(x, y, amount) {
        this.screenShake = Math.max(this.screenShake, 18);
        this.particles.push({
            type: 'chopArc', x, y: y - 20, angle: Math.PI * 0.5,
            length: 150, lineWidth: 10, age: 0, maxLife: 0.42, life: 1,
        });
        this.particles.push({
            type: 'slashLine', x, y: y - 8, angle: Math.PI * 0.5,
            length: 120, lineWidth: 5, age: -0.02, maxLife: 0.3, life: 1,
        });
        this.particles.push({ type: 'flash', x, y, r: 36, age: 0, maxLife: 0.25, life: 1 });
        this.particles.push({
            type: 'ring', x, y, r0: 8, r1: 55, r: 8, age: 0, maxLife: 0.4, life: 1, color: '#ffaa44',
        });
        for (let i = 0; i < 26; i++) {
            const a = rand(-Math.PI * 0.15, Math.PI + Math.PI * 0.15);
            const spd = rand(5, 14);
            this.particles.push({
                type: 'spark', x, y,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - rand(2, 6),
                age: rand(0, 0.05), maxLife: rand(0.5, 0.85), life: 1, gravity: 0.35,
                color: pick(['#ffffff', '#FFD700', '#ff8844', '#ffcc66']),
            });
        }
        this._pushDamage(x, y, amount);
    }

    _spawnSpearThrust(sx, sy, ex, ey, amount) {
        this.screenShake = Math.max(this.screenShake, 14);
        const angle = Math.atan2(ey - sy, ex - sx);
        const midX = (sx + ex) / 2;
        const midY = (sy + ey) / 2;
        const len = Math.hypot(ex - sx, ey - sy) || 120;
        this.particles.push({
            type: 'thrustBeam', x: midX, y: midY, angle,
            length: len + 40, lineWidth: 6, age: 0, maxLife: 0.32, life: 1,
        });
        this._spawnSpearImpactOnly(ex, ey, amount);
    }

    _spawnSpearImpactOnly(x, y, amount) {
        this.particles.push({ type: 'flash', x, y, r: 22, age: 0, maxLife: 0.2, life: 1 });
        this.particles.push({
            type: 'ring', x, y, r0: 4, r1: 36, r: 4, age: 0, maxLife: 0.35, life: 1, color: '#ddeeff',
        });
        for (let i = 0; i < 18; i++) {
            const spd = rand(6, 16);
            const spread = rand(-0.35, 0.35);
            this.particles.push({
                type: 'pierceSpark', x, y: y + rand(-8, 8),
                vx: Math.cos(spread) * spd, vy: Math.sin(spread) * spd * 0.35,
                age: rand(0, 0.04), maxLife: rand(0.4, 0.7), life: 1,
                color: pick(['#ffffff', '#cceeff', '#FFD700', '#88aaff']),
            });
        }
        this._pushDamage(x, y, amount);
    }

    _playBowShot(sx, sy, tx, ty, amount, anchors = {}) {
        return new Promise((resolve) => {
            const dist = Math.hypot(tx - sx, ty - sy);
            const flyLife = clamp(dist / 780, 0.22, 0.55);
            this.arrows.push({
                sx, sy, tx, ty, x: sx, y: sy,
                age: 0, flyLife, arc: 14 + rand(0, 10),
                angle: Math.atan2(ty - sy, tx - sx),
                hit: false,
                amount,
                onLand: resolve,
                resolveCaster: anchors.resolveCaster || null,
                resolveTarget: anchors.resolveTarget || null,
                project: anchors.project || null,
            });
            for (let i = 0; i < 8; i++) {
                this.particles.push({
                    type: 'spark', x: sx, y: sy,
                    vx: rand(2, 8), vy: rand(-3, 3),
                    age: 0, maxLife: 0.35, life: 1,
                    color: pick(['#ffffff', '#ffdd88']),
                });
            }
        });
    }

    _spawnBowImpact(x, y, amount) {
        this.screenShake = Math.max(this.screenShake, 10);
        this.particles.push({
            type: 'stuckArrow', x: x - 4, y, angle: rand(-0.15, 0.1),
            age: 0, maxLife: 0.5, life: 1,
        });
        this.particles.push({ type: 'flash', x, y, r: 20, age: 0, maxLife: 0.18, life: 1 });
        this.particles.push({
            type: 'ring', x, y, r0: 3, r1: 30, r: 3, age: 0, maxLife: 0.32, life: 1, color: '#ff8866',
        });
        for (let i = 0; i < 18; i++) {
            const a = rand(0, TAU);
            const spd = rand(3, 11);
            this.particles.push({
                type: 'spark', x, y,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - rand(0, 3),
                age: rand(0, 0.05), maxLife: rand(0.45, 0.8), life: 1,
                color: pick(['#ffffff', '#ff6644', '#FFD700', '#ffaa88']),
            });
        }
        for (let i = 0; i < 6; i++) {
            this.particles.push({
                type: 'ember', x: x + rand(-4, 4), y: y + rand(-4, 4),
                vx: rand(-2, 5), vy: rand(-5, -1),
                age: 0, maxLife: rand(0.5, 0.85), life: 1, gravity: 0.45,
                color: pick(['#cc3344', '#ff5566', '#aa2233']),
            });
        }
        this._pushDamage(x, y, amount, true);
    }

    update(dt = 1 / 60) {
        const step = Math.min(0.05, dt > 0 ? dt : 1 / 60);

        this.particles = this.particles.filter((p) => {
            p.age = (p.age ?? 0) + step;
            if (p.age < 0) return true;
            const lifeT = p.age / (p.maxLife || 0.5);
            p.life = 1 - lifeT;
            if (p.type === 'spark' || p.type === 'ember' || p.type === 'pierceSpark') {
                p.x += p.vx * step * 60;
                p.y += p.vy * step * 60;
                p.vx *= 0.92;
                p.vy *= 0.92;
                if (p.gravity) p.vy += p.gravity * step * 60 * 0.15;
            } else if (p.type === 'ring') {
                p.r = lerp(p.r0 || 4, p.r1 || 40, easeOutCubic(clamp(lifeT, 0, 1)));
            }
            return p.life > 0;
        });

        this.arrows = this.arrows.filter((a) => {
            a.age += step;
            const u = clamp(a.age / a.flyLife, 0, 1);
            const ease = u * (2 - u);
            // Live 3D→screen (camera / unit move)，跟連擊特效對位方式一致
            if (a.project && (a.resolveCaster || a.resolveTarget)) {
                try {
                    if (a.resolveCaster) {
                        const c3 = a.resolveCaster();
                        if (c3) {
                            const s = a.project(c3);
                            a.sx = s.x;
                            a.sy = s.y;
                        }
                    }
                    if (a.resolveTarget) {
                        const t3 = a.resolveTarget();
                        if (t3) {
                            const s = a.project(t3);
                            a.tx = s.x;
                            a.ty = s.y;
                        }
                    }
                } catch (_) { /* keep last */ }
            }
            a.x = lerp(a.sx, a.tx, ease);
            a.y = lerp(a.sy, a.ty, ease) - Math.sin(u * Math.PI) * a.arc;
            a.angle = Math.atan2(a.ty - a.sy, a.tx - a.sx);
            if (u >= 1 && !a.hit) {
                a.hit = true;
                this._spawnBowImpact(a.tx, a.ty, a.amount);
                if (a.onLand) a.onLand();
            }
            return u < 1 || a.age < a.flyLife + 0.05;
        });

        this.damageTexts = this.damageTexts.filter((d) => {
            d.y += d.vy;
            d.vy += 0.35;
            d.life -= 0.025;
            return d.life > 0;
        });

        if (this.screenShake > 0.4) this.screenShake *= 0.82;
        else this.screenShake = 0;
    }

    draw() {
        const ctx = this.ctx;
        if (!ctx) return;
        const ox = (Math.random() - 0.5) * this.screenShake;
        const oy = (Math.random() - 0.5) * this.screenShake;
        ctx.save();
        ctx.translate(ox, oy);

        for (const p of this.particles) {
            if ((p.age ?? 0) < 0) continue;
            this._drawParticle(p);
        }
        for (const a of this.arrows) this._drawArrow(a);

        for (const d of this.damageTexts) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, d.life);
            // 全部武器傷害：斧砍同款字體 + 紅字
            ctx.font = 'bold 32px Segoe UI, Microsoft JhengHei, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ff3333';
            ctx.strokeStyle = 'rgba(0,0,0,0.55)';
            ctx.lineWidth = 4;
            const text = `-${d.amount}`;
            ctx.strokeText(text, d.x, d.y);
            ctx.fillText(text, d.x, d.y);
            ctx.restore();
        }
        ctx.restore();
    }

    _drawParticle(p) {
        const ctx = this.ctx;
        const life = Math.max(0, p.life);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.globalCompositeOperation = 'lighter';

        if (p.type === 'slashLine') {
            ctx.rotate(p.angle || 0);
            const len = p.length || 80;
            const grad = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
            grad.addColorStop(0, 'rgba(170,200,255,0)');
            grad.addColorStop(0.5, `rgba(255,255,255,${life})`);
            grad.addColorStop(1, 'rgba(170,200,255,0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 4 + (p.lineWidth || 0);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-len / 2, 0);
            ctx.lineTo(len / 2, 0);
            ctx.stroke();
        } else if (p.type === 'chopArc') {
            ctx.rotate(p.angle || Math.PI / 2);
            const len = p.length || 140;
            const grad = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
            grad.addColorStop(0, 'rgba(255,140,40,0)');
            grad.addColorStop(0.5, `rgba(255,255,255,${life})`);
            grad.addColorStop(1, 'rgba(255,100,20,0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = p.lineWidth || 10;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-len / 2, 0);
            ctx.quadraticCurveTo(0, -8 * life, len / 2, 0);
            ctx.stroke();
        } else if (p.type === 'thrustBeam') {
            ctx.rotate(p.angle || 0);
            const len = p.length || 120;
            const grad = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
            grad.addColorStop(0, 'rgba(180,210,255,0)');
            grad.addColorStop(0.7, `rgba(255,255,255,${life})`);
            grad.addColorStop(1, `rgba(255,255,255,${life * 0.2})`);
            ctx.strokeStyle = grad;
            ctx.lineWidth = (p.lineWidth || 5) * (0.6 + 0.4 * life);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-len / 2, 0);
            ctx.lineTo(len / 2, 0);
            ctx.stroke();
            ctx.fillStyle = `rgba(255,255,255,${life * 0.9})`;
            ctx.beginPath();
            ctx.arc(len / 2, 0, 5, 0, TAU);
            ctx.fill();
        } else if (p.type === 'spark' || p.type === 'pierceSpark') {
            ctx.strokeStyle = p.color || '#FFD700';
            ctx.globalAlpha = life;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(p.vx * 1.4, p.vy * 1.4);
            ctx.stroke();
        } else if (p.type === 'ember') {
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = life;
            ctx.fillStyle = p.color || '#cc3344';
            ctx.beginPath();
            ctx.arc(0, 0, 2.5 + life * 2, 0, TAU);
            ctx.fill();
        } else if (p.type === 'ring') {
            ctx.strokeStyle = p.color || '#ffffff';
            ctx.globalAlpha = life * 0.85;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(2, p.r || 10), 0, TAU);
            ctx.stroke();
        } else if (p.type === 'flash') {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r || 24);
            g.addColorStop(0, `rgba(255,255,255,${life})`);
            g.addColorStop(0.4, `rgba(255,240,180,${life * 0.55})`);
            g.addColorStop(1, 'rgba(255,200,100,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, p.r || 24, 0, TAU);
            ctx.fill();
        } else if (p.type === 'stuckArrow') {
            ctx.globalCompositeOperation = 'source-over';
            ctx.rotate(p.angle || 0);
            ctx.globalAlpha = life;
            this._strokeArrowShape(ctx);
        }
        ctx.restore();
    }

    _drawArrow(a) {
        const ctx = this.ctx;
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.angle || 0);
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 18);
        g.addColorStop(0, 'rgba(255,240,180,0.55)');
        g.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(-6, 0, 14, 0, TAU);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        this._strokeArrowShape(ctx);
        ctx.restore();
    }

    _strokeArrowShape(ctx) {
        ctx.strokeStyle = '#c4a574';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
        ctx.fillStyle = '#e8e8f0';
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(10, -5);
        ctx.lineTo(10, 5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#6688cc';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.lineTo(-16, -5);
        ctx.moveTo(-22, 0);
        ctx.lineTo(-16, 5);
        ctx.stroke();
    }
}
