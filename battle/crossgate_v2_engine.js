/**
 * Crossgate 特效層 — 3D 錐體集氣 + 魔法唱吟 + 四層漸變元素魔法
 * 供 V2SkillParticleEngine（Luxe）疊加使用
 */

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

export const CG_TECH_CHARGE = 0.5;
export const CG_TECH_DASH = 0.2;
export const CG_MAGIC_CHARGE = 1.0;
export const CG_COMBO_HIT_GAP = 0.34;
/** 戰鬥唱吟圈對齊站位地面黃圈（與 project3DGroundToScreen 同高，不再下移） */
export const CG_CHANT_SCREEN_OFFSET_Y = 0;

function fxOf(state) {
    const base = state?.fxScale ?? 1;
    return state?.battleDriven ? Math.max(base, 0.72) : base;
}

function chantDrawY(casterGroundY, fx = 1, battleDriven = false) {
    if (!battleDriven) return casterGroundY;
    return casterGroundY + CG_CHANT_SCREEN_OFFSET_Y * fx;
}

function glowColors(c1, c2, c3, c4 = 'rgba(0,0,0,0)') {
    return { c1, c2, c3, c4 };
}

class True3DPrism {
    constructor(tx, ty, orbitAngle, startRadius, lv, colorTheme = 'default') {
        this.tx = tx;
        this.ty = ty;
        this.orbitAngle = orbitAngle;
        this.radius = startRadius;
        this.selfRotAngle = Math.random() * TAU;
        this.life = 40;
        this.maxLife = 40;
        this.length = 65 + lv * 8;
        this.width = 5 + lv * 0.6;
        this.depth = 5 + lv * 0.6;
        this.pullSpeed = 3.2 + lv * 0.28;
        this.orbitSpeed = 0.025 + lv * 0.002;
        this.spinSpeed = 0.2 + Math.random() * 0.06;
        this.colorTheme = colorTheme;
    }

    update() {
        this.radius -= this.pullSpeed;
        this.orbitAngle += this.orbitSpeed;
        this.selfRotAngle += this.spinSpeed;
        this.life--;
    }

    draw(ctx) {
        const alpha = this.life / this.maxLife;
        if (this.radius <= 2 || alpha <= 0) return;
        const cx = this.tx + Math.cos(this.orbitAngle) * this.radius;
        const cy = this.ty + Math.sin(this.orbitAngle) * (this.radius * 0.5);
        const vertices = [
            { x: 0, y: 0, z: 0 },
            { x: this.length, y: -this.width / 2, z: -this.depth / (2 * Math.sqrt(3)) },
            { x: this.length, y: this.width / 2, z: -this.depth / (2 * Math.sqrt(3)) },
            { x: this.length, y: 0, z: this.depth / Math.sqrt(3) }
        ];
        const projected = [];
        const cosA = Math.cos(this.selfRotAngle);
        const sinA = Math.sin(this.selfRotAngle);
        const facingAngle = this.orbitAngle + Math.PI;
        vertices.forEach(v => {
            const y1 = v.y * cosA - v.z * sinA;
            const rx = v.x * Math.cos(facingAngle) - y1 * Math.sin(facingAngle);
            const ry = v.x * Math.sin(facingAngle) + y1 * Math.cos(facingAngle);
            projected.push({ x: cx + rx, y: cy + ry * 0.5 });
        });
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const gradient = ctx.createRadialGradient(projected[0].x, projected[0].y, 2, projected[0].x, projected[0].y, this.length);
        if (this.colorTheme === 'red') {
            gradient.addColorStop(0, `rgba(255,255,255,${alpha})`);
            gradient.addColorStop(0.2, `rgba(255,80,60,${alpha * 0.95})`);
            gradient.addColorStop(0.55, `rgba(255,30,30,${alpha * 0.8})`);
            gradient.addColorStop(0.85, `rgba(255,120,0,${alpha * 0.55})`);
            gradient.addColorStop(1, 'rgba(255,60,0,0)');
        } else {
            gradient.addColorStop(0, `rgba(255,255,255,${alpha})`);
            gradient.addColorStop(0.2, `rgba(0,215,255,${alpha * 0.95})`);
            gradient.addColorStop(0.55, `rgba(0,255,120,${alpha * 0.8})`);
            gradient.addColorStop(0.85, `rgba(255,200,0,${alpha * 0.55})`);
            gradient.addColorStop(1, 'rgba(255,150,0,0)');
        }
        ctx.fillStyle = gradient;
        [[0, 1, 2], [0, 2, 3], [0, 3, 1]].forEach(([a, b, c]) => {
            ctx.beginPath();
            ctx.moveTo(projected[a].x, projected[a].y);
            ctx.lineTo(projected[b].x, projected[b].y);
            ctx.lineTo(projected[c].x, projected[c].y);
            ctx.closePath();
            ctx.fill();
        });
        ctx.restore();
    }
}

class LineGlowParticle {
    constructor(x, y, vx, vy, size, tint = null) {
        this.x = x; this.y = y; this.vx = vx; this.vy = vy;
        this.maxSize = size; this.size = size;
        this.life = 30 + Math.random() * 20;
        this.maxLife = this.life;
        this.angleOffset = Math.random() * TAU;
        this.tint = tint;
    }

    update() {
        this.x += this.vx + Math.sin(this.life * 0.1 + this.angleOffset) * 0.25;
        this.y += this.vy;
        this.life--;
        this.size = this.maxSize * (this.life / this.maxLife);
    }

    draw(ctx) {
        const alpha = this.life / this.maxLife;
        if (this.size <= 0 || alpha <= 0) return;
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        if (this.tint === 'water') {
            g.addColorStop(0, `rgba(255,255,255,${alpha})`);
            g.addColorStop(0.35, `rgba(100,220,255,${alpha * 0.7})`);
        } else if (this.tint === 'fire') {
            g.addColorStop(0, `rgba(255,255,255,${alpha})`);
            g.addColorStop(0.35, `rgba(255,180,80,${alpha * 0.75})`);
        } else {
            g.addColorStop(0, `rgba(255,255,255,${alpha})`);
            g.addColorStop(0.3, `rgba(135,206,250,${alpha * 0.65})`);
        }
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, TAU);
        ctx.fill();
    }
}

export class ReworkGlowParticle {
    constructor(x, y, vx, vy, colors, maxSize, maxLife, drag = 0.95, gravity = 0) {
        this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.colors = colors;
        this.maxSize = maxSize; this.size = maxSize;
        this.maxLife = maxLife; this.life = maxLife;
        this.drag = drag; this.gravity = gravity;
    }

    update() {
        this.vy += this.gravity;
        this.vx *= this.drag;
        this.vy *= this.drag;
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        this.size = this.maxSize * (this.life / this.maxLife);
    }

    draw(ctx) {
        const alpha = this.life / this.maxLife;
        if (this.size <= 0 || alpha <= 0) return;
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        g.addColorStop(0, this.colors.c1.replace('ALPHA', alpha));
        g.addColorStop(0.25, this.colors.c2.replace('ALPHA', alpha * 0.9));
        g.addColorStop(0.6, this.colors.c3.replace('ALPHA', alpha * 0.45));
        g.addColorStop(1, this.colors.c4.replace('ALPHA', 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, TAU);
        ctx.fill();
    }
}

class LightningBolt {
    constructor(x, y, height, lifeSec) {
        this.x = x; this.y = y; this.height = height;
        this.life = lifeSec; this.maxLife = lifeSec;
        this.segments = [{ x: this.x, y: this.y - this.height }];
        let px = this.x, py = this.y - this.height;
        for (let i = 1; i <= 10; i++) {
            px += rand(-16, 16);
            py += height / 10;
            this.segments.push({ x: px, y: py });
        }
    }

    update(dt) { this.life -= dt; }

    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        if (alpha <= 0) return;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255,255,180,${alpha})`;
        ctx.lineWidth = 4;
        ctx.shadowColor = '#ffff88';
        ctx.shadowBlur = 20 * alpha;
        ctx.beginPath();
        this.segments.forEach((pt, i) => {
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.9})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
    }
}

function spawnGlow(ov, x, y, vx, vy, colors, size, life, drag = 0.95, gravity = 0) {
    ov.glowParticles.push(new ReworkGlowParticle(x, y, vx, vy, colors, size, life, drag, gravity));
}

function burstGlow(ov, x, y, colors, count, sizeMin, sizeMax, speedMin, speedMax, life, gravity = 0) {
    for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU;
        const s = rand(speedMin, speedMax);
        spawnGlow(ov, x, y, Math.cos(a) * s, Math.sin(a) * s, colors, rand(sizeMin, sizeMax), life, 0.95, gravity);
    }
}

/** 集氣 + 唱吟 + 四系魔法 Crossgate 粒子層 */
export class CrossgateOverlay {
    constructor() {
        this.reset();
    }

    shiftCaster(dx, dy) {
        if (!dx && !dy) return;
        for (const p of this.prisms) {
            p.tx += dx;
            p.ty += dy;
        }
        for (const p of this.lineParticles) {
            p.x += dx;
            p.y += dy;
        }
    }

    shiftTarget(dx, dy) {
        if (!dx && !dy) return;
        for (const p of this.glowParticles) {
            p.x += dx;
            p.y += dy;
        }
        for (const b of this.bolts) {
            b.x += dx;
            b.y += dy;
            b.segments.forEach(s => {
                s.x += dx;
                s.y += dy;
            });
        }
    }

    reset() {
        this.prisms = [];
        this.lineParticles = [];
        this.glowParticles = [];
        this.bolts = [];
        this.matrixRotation = 0;
        this.waterMatrixRot = 0;
        this._gatherAcc = 0;
        this._chantAcc = 0;
        this._sub = { state: 'idle' };
        this._waterBurst = false;
        this._earthExploded = false;
        this._windPhase = 0;
        this._firePulse = 0;
        this._impactKeys = new Set();
        this.feedback = { shake: 0, flash: 0 };
    }

    _impactSlotKey(opts = {}) {
        const idx = Number.isInteger(opts.impactIndex) ? opts.impactIndex : 0;
        return String(idx);
    }

    isTechnique(id) {
        return id === 'ml_v2_combo' || id === 'ml_v2_power_slash' || id === 'ml_v2_armor_break'
            || id === 'ml_v2_counter_stance'
            || id === 'ml_v2_mercy_strike' || id === 'ml_v2_qi_bullet';
    }

    isRangedTechnique(id) {
        return id === 'ml_v2_qi_bullet';
    }

    isCounterStance(id) {
        return id === 'ml_v2_counter_stance' || id === 'ml_v2_mercy_strike';
    }

    isMagic(id) {
        return id === 'ml_heal_all' || id?.startsWith('ml_v2_magic_');
    }

    initMagic(id, targetX, targetY, lv) {
        this._waterBurst = false;
        this._earthExploded = false;
        this._windPhase = 0;
        this._firePulse = 0;
        this._impactKeys = new Set();
    }

    spawnGather(dt, casterX, casterGroundY, lv, fx = 1, effectId = null) {
        const tx = casterX;
        const ty = casterGroundY;
        const maxRadius = (32 + lv * 6) * fx;
        const interval = Math.max(1 / 90, (3 - Math.floor(lv / 4)) / 60);
        const theme = this.isCounterStance(effectId) ? 'red' : 'default';
        this._gatherAcc += dt;
        while (this._gatherAcc >= interval) {
            this._gatherAcc -= interval;
            const count = lv >= 5 ? 3 : 2;
            for (let i = 0; i < count; i++) {
                this.prisms.push(new True3DPrism(tx, ty, Math.random() * TAU, maxRadius + 12 * fx, lv, theme));
            }
        }
    }

    spawnChant(dt, casterX, casterGroundY, lv, element = null, fx = 1, battleDriven = false) {
        const tx = casterX;
        const tyGround = chantDrawY(casterGroundY, fx, battleDriven);
        const currentRadius = (18 + lv * 7) * fx;
        const spawnCount = Math.floor(lv / 3) + 2;
        this._chantAcc += dt;
        const step = 1 / 60;
        while (this._chantAcc >= step) {
            this._chantAcc -= step;
            this.matrixRotation += 0.018;
            for (let i = 0; i < spawnCount; i++) {
                let px = tx, py = tyGround;
                const randLine = Math.random();
                if (randLine < 0.35) {
                    const a = Math.random() * TAU + this.matrixRotation;
                    const r = Math.random() > 0.5 ? currentRadius : currentRadius - 4;
                    px = tx + Math.cos(a) * r;
                    py = tyGround + Math.sin(a) * r * 0.4;
                } else if (randLine < 0.65) {
                    const a = Math.random() > 0.5 ? this.matrixRotation : this.matrixRotation + Math.PI / 2;
                    const distOnLine = (Math.random() - 0.5) * currentRadius * 2;
                    px = tx + Math.cos(a) * distOnLine;
                    py = tyGround + Math.sin(a) * distOnLine * 0.4;
                } else {
                    const a = Math.random() * TAU + this.matrixRotation;
                    const r = currentRadius * 0.55;
                    px = tx + Math.cos(a) * r;
                    py = tyGround + Math.sin(a) * r * 0.4;
                }
                const tint = element === 'fire' ? 'fire' : element === 'water' ? 'water' : null;
                this.lineParticles.push(new LineGlowParticle(
                    px, py, (Math.random() - 0.5) * 0.15, -Math.random() * 2 - 1.1,
                    Math.random() * 3 + 2.5, tint
                ));
            }
        }
    }

    updateMagic(id, t, dt, tx, ty, groundY, lv, fx = 1, opts = {}) {
        this.feedback.shake = 0;
        this.feedback.flash = 0;
        const impactOnly = !!opts.impactOnly;
        const slotKey = this._impactSlotKey(opts);

        switch (id) {
            case 'ml_v2_magic_fire': {
                if (!impactOnly && t >= CG_MAGIC_CHARGE && t < CG_MAGIC_CHARGE + 0.62) {
                    const colors = glowColors('#fff', 'rgba(255,220,80,ALPHA)', 'rgba(255,60,0,ALPHA)', 'rgba(40,10,5,0)');
                    const n = 3 + Math.floor(lv / 2);
                    for (let i = 0; i < n; i++) {
                        spawnGlow(this, tx + rand(-32 - lv * 2, 32 + lv * 2) * fx, groundY,
                            rand(-3, 3) * fx, -rand(5, 8) * fx, colors, (rand(22, 32) + lv) * fx, 28, 0.95, -0.2);
                    }
                    if (Math.floor(t * 60) % 4 === 0) this.feedback.shake = 3 * fx;
                    this._firePulse = t;
                }
                const fireKey = `fire|${slotKey}`;
                if (t >= CG_MAGIC_CHARGE + 0.62 && !this._impactKeys.has(fireKey)) {
                    this._impactKeys.add(fireKey);
                    burstGlow(this, tx, groundY, glowColors('#fff', 'rgba(255,200,0,ALPHA)', 'rgba(255,30,0,ALPHA)'),
                        Math.round((28 + lv * 2.5) * fx), 16 * fx, 28 * fx, 3, 10 * fx, 30);
                    this.feedback.shake = 10 * fx;
                    this.feedback.flash = 0.2 + lv * 0.02;
                }
                break;
            }
            case 'ml_v2_magic_water': {
                const waterKey = `water|${slotKey}`;
                if (t >= CG_MAGIC_CHARGE + 0.52 && !this._impactKeys.has(waterKey)) {
                    this._impactKeys.add(waterKey);
                    const colors = glowColors('#fff', 'rgba(180,245,255,ALPHA)', 'rgba(30,120,255,ALPHA)', 'rgba(0,0,80,0)');
                    burstGlow(this, tx, groundY, colors, Math.round((32 + lv * 2.5) * fx), 14 * fx, 24 * fx, 3, 8 * fx, 32);
                    burstGlow(this, tx, groundY, glowColors('#fff', 'rgba(80,200,255,ALPHA)', 'rgba(0,80,200,ALPHA)'),
                        Math.round((12 + lv) * fx), 10 * fx, 18 * fx, 2, 6 * fx, 26);
                    this.feedback.shake = 12 * fx;
                    this.feedback.flash = 0.12 + lv * 0.015;
                }
                break;
            }
            case 'ml_v2_magic_earth': {
                const impact = CG_MAGIC_CHARGE + 0.72;
                const earthKey = `earth|${slotKey}`;
                if (t >= impact && !this._impactKeys.has(earthKey)) {
                    this._impactKeys.add(earthKey);
                    const ex = glowColors('#fff', 'rgba(140,255,160,ALPHA)', 'rgba(50,140,70,ALPHA)', 'rgba(0,0,0,0)');
                    burstGlow(this, tx, groundY, ex, Math.round((38 + lv * 4) * fx), 16 * fx, 28 * fx, 3, 10 * fx, 38, 0.18);
                    this.feedback.shake = 18 * fx;
                    this.feedback.flash = 0.16 + lv * 0.02;
                }
                break;
            }
            case 'ml_v2_magic_wind': {
                const strike = impactOnly ? CG_MAGIC_CHARGE : CG_MAGIC_CHARGE + 0.1;
                const windKey = `wind|${slotKey}`;
                if (t >= strike && !this._impactKeys.has(windKey)) {
                    this._impactKeys.add(windKey);
                    const h = (130 + lv * 10) * fx;
                    this.bolts.push(new LightningBolt(tx, groundY, h, 0.5));
                    if (lv >= 4) {
                        this.bolts.push(new LightningBolt(tx + rand(-14, 14) * fx, groundY, h * 0.88, 0.5));
                    }
                    if (lv >= 7) {
                        this.bolts.push(new LightningBolt(tx + rand(-18, 18) * fx, groundY, h * 0.75, 0.5));
                    }
                    const colors = glowColors('#fff', 'rgba(255,255,150,ALPHA)', 'rgba(200,220,0,ALPHA)', 'rgba(40,40,0,0)');
                    burstGlow(this, tx, groundY, colors, Math.round((18 + lv * 1.5) * fx), 14 * fx, 24 * fx, 4, 10 * fx, 22);
                    this.feedback.shake = 10 * fx;
                    this.feedback.flash = 0.3 + lv * 0.02;
                }
                if (!impactOnly && t >= strike && t < strike + 0.55) {
                    const colors = glowColors('#fff', 'rgba(255,255,100,ALPHA)', 'rgba(255,220,0,ALPHA)', 'rgba(0,0,0,0)');
                    if (Math.random() > 0.6) {
                        spawnGlow(this, tx + rand(-28, 28) * fx, groundY + rand(-6, 6) * fx,
                            rand(-3, 3) * fx, rand(-4, 2) * fx, colors, rand(8, 14) * fx, 14);
                    }
                }
                break;
            }
        }
    }

    tick(state, dt) {
        const { effectId, t, lv, casterX, casterY, targetX, targetY, groundY } = state;
        const fx = fxOf(state);
        const chantY = state.casterGroundY ?? casterY;

        if (this.isTechnique(effectId) && t < CG_TECH_CHARGE) {
            this.spawnGather(dt, casterX, chantY, lv, fx, effectId);
        }

        if (this.isMagic(effectId) && t < CG_MAGIC_CHARGE && !state?.suppressChant) {
            const el = effectId === 'ml_v2_magic_fire' ? 'fire'
                : effectId === 'ml_v2_magic_water' ? 'water' : null;
            this.spawnChant(dt, casterX, chantY, lv, el, fx, !!state.battleDriven);
        }

        if (this.isMagic(effectId) && t >= CG_MAGIC_CHARGE && !state.chantOnly) {
            const impactOnly = !!state.impactOnly || !!state.suppressChant;
            const splashTargets = state.splashImpactTargets;
            if (Array.isArray(splashTargets) && splashTargets.length > 0) {
                for (const tgt of splashTargets) {
                    this.updateMagic(effectId, t, dt, tgt.targetX, tgt.groundY, tgt.groundY, lv, fx, {
                        impactOnly,
                        impactIndex: tgt.impactIndex ?? 0,
                    });
                }
            } else {
                this.updateMagic(effectId, t, dt, targetX, groundY, groundY, lv, fx, {
                    impactOnly,
                    impactIndex: 0,
                });
            }
        }

        this.prisms.forEach(p => p.update());
        this.prisms = this.prisms.filter(p => p.life > 0 && p.radius > 2);
        this.lineParticles.forEach(p => p.update());
        this.lineParticles = this.lineParticles.filter(p => p.life > 0);
        this.glowParticles.forEach(p => p.update());
        this.glowParticles = this.glowParticles.filter(p => p.life > 0);
        this.bolts.forEach(b => b.update(dt));
        this.bolts = this.bolts.filter(b => b.life > 0);
    }

    hasParticles() {
        return this.prisms.length + this.lineParticles.length + this.glowParticles.length + this.bolts.length > 0;
    }

    drawChantMatrix(ctx, casterX, casterGroundY, lv, t, active, fx = 1, battleDriven = false) {
        if (!active) return;
        const currentRadius = (18 + lv * 7) * fx;
        const drawY = chantDrawY(casterGroundY, fx, battleDriven);
        ctx.save();
        ctx.filter = 'blur(1px)';
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(casterX, drawY);
        ctx.scale(1, 0.4);
        ctx.rotate(this.matrixRotation);
        const pulse = 0.55 + Math.sin(t * 60 * 0.07) * 0.22;
        ctx.strokeStyle = `rgba(255,255,255,${pulse})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, currentRadius, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, currentRadius - 4, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, currentRadius * 0.55, 0, TAU); ctx.stroke();
        ctx.moveTo(-currentRadius, 0); ctx.lineTo(currentRadius, 0); ctx.stroke();
        ctx.moveTo(0, -currentRadius); ctx.lineTo(0, currentRadius); ctx.stroke();
        const box = currentRadius * 0.4;
        ctx.strokeRect(-box, -box, box * 2, box * 2);
        ctx.restore();
    }

    drawWaterTargetCircle(ctx, tx, groundY, lv, t, active, fx = 1) {
        if (!active) return;
        const r = (26 + lv * 4) * fx;
        ctx.save();
        ctx.filter = 'blur(1px)';
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(tx, groundY);
        ctx.scale(1, 0.38);
        ctx.rotate(this.waterMatrixRot);
        const pulse = 0.35 + Math.sin(t * 8) * 0.12;
        ctx.strokeStyle = `rgba(100,220,255,${pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, TAU); ctx.stroke();
        ctx.restore();
    }

    drawGatherCore(ctx, casterX, casterGroundY, lv, active, fx = 1) {
        if (!active) return;
        const ty = casterGroundY;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.filter = 'blur(6px)';
        const r = (20 + lv * 3) * fx;
        const g = ctx.createRadialGradient(casterX, ty, 0, casterX, ty, r);
        g.addColorStop(0, 'rgba(255,255,255,0.72)');
        g.addColorStop(0.35, 'rgba(0,215,255,0.42)');
        g.addColorStop(0.7, 'rgba(0,255,120,0.22)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(casterX, ty, r, 0, TAU);
        ctx.fill();
        ctx.restore();
    }

    drawTechDash(_ctx, _state) {
        /* 鬥技改為角色行過去，唔用衝刺光炮 */
    }

    drawUnder(ctx, state) {
        this.drawTechDash(ctx, state);
        this.prisms.forEach(p => p.draw(ctx));
    }

    drawOver(ctx, state = null) {
        if (state) {
            const { effectId, t, lv, casterX, casterY, targetX, groundY } = state;
            const fx = fxOf(state);
            const chantY = state.casterGroundY ?? casterY;
            if (this.isTechnique(effectId) && t < CG_TECH_CHARGE) {
                this.drawGatherCore(ctx, casterX, chantY, lv, true, fx);
            }
            if (this.isMagic(effectId) && t < CG_MAGIC_CHARGE && !state.suppressChant) {
                this.drawChantMatrix(ctx, casterX, chantY, lv, t, true, fx, !!state.battleDriven);
            }
            if (effectId === 'ml_v2_magic_water' && t >= CG_MAGIC_CHARGE && t < CG_MAGIC_CHARGE + 0.55) {
                this.waterMatrixRot += 0.02;
                this.drawWaterTargetCircle(ctx, targetX, groundY, lv, t, true, fx);
            }
        }
        ctx.save();
        ctx.filter = 'blur(1px)';
        ctx.globalCompositeOperation = 'lighter';
        this.lineParticles.forEach(p => p.draw(ctx));
        ctx.restore();
        ctx.save();
        ctx.filter = 'blur(2px)';
        ctx.globalCompositeOperation = 'lighter';
        this.glowParticles.forEach(p => p.draw(ctx));
        ctx.restore();
        this.bolts.forEach(b => b.draw(ctx));
    }
}

export { CG_TECH_CHARGE as TECH_CHARGE, CG_TECH_DASH as TECH_DASH, CG_MAGIC_CHARGE as MAGIC_CHARGE, CG_COMBO_HIT_GAP as COMBO_HIT_GAP };
