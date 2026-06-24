/**
 * Crossgate 特效層 — 3D 錐體集氣 + 魔法唱吟 + 四層漸變元素魔法
 * 供 V2SkillParticleEngine（Luxe）疊加使用
 */

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

export const CG_TECH_CHARGE = 0.3;
export const CG_TECH_DASH = 0.2;
export const CG_MAGIC_CHARGE = 0.55;
export const CG_COMBO_HIT_GAP = 0.34;

function glowColors(c1, c2, c3, c4 = 'rgba(0,0,0,0)') {
    return { c1, c2, c3, c4 };
}

class True3DPrism {
    constructor(tx, ty, orbitAngle, startRadius, lv) {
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
        gradient.addColorStop(0, `rgba(255,255,255,${alpha})`);
        gradient.addColorStop(0.2, `rgba(0,215,255,${alpha * 0.95})`);
        gradient.addColorStop(0.55, `rgba(0,255,120,${alpha * 0.8})`);
        gradient.addColorStop(0.85, `rgba(255,200,0,${alpha * 0.55})`);
        gradient.addColorStop(1, 'rgba(255,150,0,0)');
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
        this.feedback = { shake: 0, flash: 0 };
    }

    isTechnique(id) {
        return id === 'ml_v2_combo' || id === 'ml_v2_power_slash';
    }

    isMagic(id) {
        return id?.startsWith('ml_v2_magic_');
    }

    initMagic(id, targetX, targetY, lv) {
        this._waterBurst = false;
        this._earthExploded = false;
        this._windPhase = 0;
        this._firePulse = 0;
    }

    spawnGather(dt, casterX, casterY, lv) {
        const tx = casterX;
        const ty = casterY - 20;
        const maxRadius = 40 + lv * 8;
        const interval = Math.max(1 / 90, (3 - Math.floor(lv / 4)) / 60);
        this._gatherAcc += dt;
        while (this._gatherAcc >= interval) {
            this._gatherAcc -= interval;
            const count = lv >= 5 ? 3 : 2;
            for (let i = 0; i < count; i++) {
                this.prisms.push(new True3DPrism(tx, ty, Math.random() * TAU, maxRadius + 15, lv));
            }
        }
    }

    spawnChant(dt, casterX, casterY, lv, element = null) {
        const tx = casterX;
        const tyGround = casterY + 5;
        const currentRadius = 22 + lv * 9;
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

    updateMagic(id, t, dt, tx, ty, groundY, lv) {
        this.feedback.shake = 0;
        this.feedback.flash = 0;

        switch (id) {
            case 'ml_v2_magic_fire': {
                if (t >= CG_MAGIC_CHARGE && t < CG_MAGIC_CHARGE + 0.62) {
                    const colors = glowColors('#fff', 'rgba(255,220,80,ALPHA)', 'rgba(255,60,0,ALPHA)', 'rgba(40,10,5,0)');
                    const n = 3 + Math.floor(lv / 2);
                    for (let i = 0; i < n; i++) {
                        spawnGlow(this, tx + rand(-40 - lv * 2, 40 + lv * 2), groundY + 12,
                            rand(-3, 3), -rand(6, 10), colors, rand(30, 42) + lv * 1.5, 28, 0.95, -0.2);
                    }
                    if (Math.floor(t * 60) % 4 === 0) this.feedback.shake = 4;
                    this._firePulse = t;
                }
                if (t >= CG_MAGIC_CHARGE + 0.62 && t < CG_MAGIC_CHARGE + 0.65) {
                    burstGlow(this, tx, ty, glowColors('#fff', 'rgba(255,200,0,ALPHA)', 'rgba(255,30,0,ALPHA)'),
                        35 + lv * 3, 22, 40, 4, 12, 30);
                    this.feedback.shake = 12;
                    this.feedback.flash = 0.2 + lv * 0.02;
                }
                break;
            }
            case 'ml_v2_magic_water': {
                if (t >= CG_MAGIC_CHARGE + 0.52 && !this._waterBurst) {
                    this._waterBurst = true;
                    const colors = glowColors('#fff', 'rgba(180,245,255,ALPHA)', 'rgba(30,120,255,ALPHA)', 'rgba(0,0,80,0)');
                    burstGlow(this, tx, ty, colors, 40 + lv * 3, 18, 32, 3, 10, 32);
                    burstGlow(this, tx, groundY, glowColors('#fff', 'rgba(80,200,255,ALPHA)', 'rgba(0,80,200,ALPHA)'),
                        16 + lv, 12, 24, 2, 7, 26);
                    this.feedback.shake = 14;
                    this.feedback.flash = 0.12 + lv * 0.015;
                }
                break;
            }
            case 'ml_v2_magic_earth': {
                const impact = CG_MAGIC_CHARGE + 0.72;
                if (t >= impact && !this._earthExploded) {
                    this._earthExploded = true;
                    const ex = glowColors('#fff', 'rgba(140,255,160,ALPHA)', 'rgba(50,140,70,ALPHA)', 'rgba(0,0,0,0)');
                    burstGlow(this, tx, ty, ex, 50 + lv * 5, 20, 36, 3, 12, 38, 0.18);
                    this.feedback.shake = 22;
                    this.feedback.flash = 0.16 + lv * 0.02;
                }
                break;
            }
            case 'ml_v2_magic_wind': {
                const strike = CG_MAGIC_CHARGE + 0.1;
                if (t >= strike && this._windPhase === 0) {
                    this._windPhase = 1;
                    const h = 165 + lv * 12;
                    this.bolts.push(new LightningBolt(tx, groundY, h, 0.5));
                    if (lv >= 4) {
                        this.bolts.push(new LightningBolt(tx + rand(-18, 18), groundY, h * 0.88, 0.5));
                    }
                    if (lv >= 7) {
                        this.bolts.push(new LightningBolt(tx + rand(-24, 24), groundY, h * 0.75, 0.5));
                    }
                    const colors = glowColors('#fff', 'rgba(255,255,150,ALPHA)', 'rgba(200,220,0,ALPHA)', 'rgba(40,40,0,0)');
                    burstGlow(this, tx, ty, colors, 24 + lv * 2, 18, 32, 5, 13, 22);
                    this.feedback.shake = 12;
                    this.feedback.flash = 0.3 + lv * 0.02;
                }
                if (t >= strike && t < strike + 0.55) {
                    const colors = glowColors('#fff', 'rgba(255,255,100,ALPHA)', 'rgba(255,220,0,ALPHA)', 'rgba(0,0,0,0)');
                    if (Math.random() > 0.6) {
                        spawnGlow(this, tx + rand(-35, 35), groundY + rand(-8, 8),
                            rand(-4, 4), rand(-5, 2), colors, rand(10, 18), 14);
                    }
                }
                break;
            }
        }
    }

    tick(state, dt) {
        const { effectId, t, lv, casterX, casterY, targetX, targetY, groundY } = state;

        if (this.isTechnique(effectId) && t < CG_TECH_CHARGE) {
            this.spawnGather(dt, casterX, casterY, lv);
        }

        if (this.isMagic(effectId) && t < CG_MAGIC_CHARGE) {
            const el = effectId === 'ml_v2_magic_fire' ? 'fire'
                : effectId === 'ml_v2_magic_water' ? 'water' : null;
            this.spawnChant(dt, casterX, casterY, lv, el);
        }

        if (this.isMagic(effectId) && t >= CG_MAGIC_CHARGE) {
            this.updateMagic(effectId, t, dt, targetX, targetY - 20, groundY, lv);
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

    drawChantMatrix(ctx, casterX, casterY, lv, t, active) {
        if (!active) return;
        const currentRadius = 22 + lv * 9;
        ctx.save();
        ctx.filter = 'blur(1px)';
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(casterX, casterY + 5);
        ctx.scale(1, 0.4);
        ctx.rotate(this.matrixRotation);
        const pulse = 0.45 + Math.sin(t * 60 * 0.07) * 0.18;
        ctx.strokeStyle = `rgba(255,255,255,${pulse})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 0, currentRadius, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, currentRadius - 4, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, currentRadius * 0.55, 0, TAU); ctx.stroke();
        ctx.moveTo(-currentRadius, 0); ctx.lineTo(currentRadius, 0); ctx.stroke();
        ctx.moveTo(0, -currentRadius); ctx.lineTo(0, currentRadius); ctx.stroke();
        const box = currentRadius * 0.4;
        ctx.strokeRect(-box, -box, box * 2, box * 2);
        ctx.restore();
    }

    drawWaterTargetCircle(ctx, tx, groundY, lv, t, active) {
        if (!active) return;
        const r = 32 + lv * 5;
        ctx.save();
        ctx.filter = 'blur(1px)';
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(tx, groundY + 4);
        ctx.scale(1, 0.38);
        ctx.rotate(this.waterMatrixRot);
        const pulse = 0.35 + Math.sin(t * 8) * 0.12;
        ctx.strokeStyle = `rgba(100,220,255,${pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, TAU); ctx.stroke();
        ctx.restore();
    }

    drawGatherCore(ctx, casterX, casterY, lv, active) {
        if (!active) return;
        const ty = casterY - 20;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.filter = 'blur(10px)';
        const g = ctx.createRadialGradient(casterX, ty, 0, casterX, ty, 20 + lv * 2.5);
        g.addColorStop(0, 'rgba(255,255,255,0.5)');
        g.addColorStop(0.4, 'rgba(0,215,255,0.25)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(casterX, ty, 20 + lv * 2.5, 0, TAU);
        ctx.fill();
        ctx.restore();
    }

    drawTechDash(_ctx, _state) {
        /* 鬥技改為角色行過去，唔用衝刺光炮 */
    }

    drawUnder(ctx, state) {
        const { effectId, t, lv, casterX, casterY, targetX, groundY } = state;
        if (this.isMagic(effectId) && t < CG_MAGIC_CHARGE) {
            this.drawChantMatrix(ctx, casterX, casterY, lv, t, true);
        }
        if (effectId === 'ml_v2_magic_water' && t >= CG_MAGIC_CHARGE && t < CG_MAGIC_CHARGE + 0.55) {
            this.waterMatrixRot += 0.02;
            this.drawWaterTargetCircle(ctx, targetX, groundY, lv, t, true);
        }
        if (this.isTechnique(effectId) && t < CG_TECH_CHARGE) {
            this.drawGatherCore(ctx, casterX, casterY, lv, true);
        }
        this.drawTechDash(ctx, state);
        this.prisms.forEach(p => p.draw(ctx));
    }

    drawOver(ctx) {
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
