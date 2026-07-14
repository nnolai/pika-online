/**
 * 四種武器普通攻擊粒子示範（test_effect only）
 * 劍斜斬 / 斧跳砍 / 槍橫刺 / 弓射箭+中箭
 */

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export const WEAPON_ATTACK_LIST = [
    { id: 'sword', name: '劍 · 斜斬', desc: '對角斬擊軌跡 + 白芯衝擊' },
    { id: 'axe', name: '斧 · 跳砍', desc: '走近 → 跳起 → 由上往下重砍' },
    { id: 'spear', name: '槍 · 橫刺', desc: '水平刺穿光束 + 穿透火花' },
    { id: 'bow', name: '弓 · 射箭', desc: '畫箭飛行 → 中箭受傷特效' },
];

export class WeaponAttackFX {
    constructor(ctx, width, height) {
        this.ctx = ctx;
        this.width = width;
        this.height = height;
        this.groundY = height * 0.55;
        this.casterHomeX = width * 0.22;
        this.targetX = width * 0.55;
        this.casterX = this.casterHomeX;
        this.casterY = this.groundY;
        this.particles = [];
        this.damageTexts = [];
        this.arrows = [];
        this.actors = { casterJump: 0, casterScaleY: 1 };
        this.shake = 0;
        this.active = false;
        this.elapsed = 0;
        this.duration = 0;
        this.onComplete = null;
        this._raf = null;
        this._lastTime = 0;
        this._weaponId = null;
        this._phase = '';
        this._hitDone = false;
        this._axeLeapStart = 0;
        this._axeLeapEnd = 0;
        this._axeApproachEnd = 0;
        this._axeHitAt = 0;
        this._spearHitAt = 0;
        this._swordHitAt = 0;
        this._bowReleaseAt = 0;
        this._bowHitAt = 0;
        this._approachFromX = 0;
        this._approachToX = 0;
    }

    setTarget(x) {
        this.targetX = clamp(x, this.width * 0.35, this.width * 0.85);
    }

    stop() {
        this.active = false;
        if (this._raf) cancelAnimationFrame(this._raf);
        this._raf = null;
        this.particles = [];
        this.damageTexts = [];
        this.arrows = [];
        this.casterX = this.casterHomeX;
        this.casterY = this.groundY;
        this.actors.casterJump = 0;
        this.actors.casterScaleY = 1;
        this.shake = 0;
    }

    play(weaponId, onComplete) {
        this.stop();
        this._weaponId = weaponId;
        this.onComplete = typeof onComplete === 'function' ? onComplete : null;
        this.elapsed = 0;
        this._hitDone = false;
        this.particles = [];
        this.damageTexts = [];
        this.arrows = [];
        this.casterX = this.casterHomeX;
        this.casterY = this.groundY;
        this.actors.casterJump = 0;
        this.actors.casterScaleY = 1;

        const gap = Math.max(40, this.targetX - this.casterHomeX);

        switch (weaponId) {
            case 'sword':
                this._phase = 'approach';
                this._approachFromX = this.casterHomeX;
                this._approachToX = this.targetX - 52;
                this._swordHitAt = 0.38;
                this.duration = 1100;
                break;
            case 'axe':
                // 走到敵人前方剩少少距離 → 跳過去砍
                this._phase = 'approach';
                this._approachFromX = this.casterHomeX;
                this._approachToX = this.targetX - 70; // 剩少少距離
                this._axeApproachEnd = 0.42;
                this._axeLeapStart = 0.42;
                this._axeLeapEnd = 0.72;
                this._axeHitAt = 0.68;
                this.duration = 1450;
                break;
            case 'spear':
                this._phase = 'approach';
                this._approachFromX = this.casterHomeX;
                this._approachToX = this.targetX - 95; // 槍較遠刺
                this._spearHitAt = 0.45;
                this.duration = 1200;
                break;
            case 'bow':
                this._phase = 'draw';
                this._bowReleaseAt = 0.35;
                this._bowHitAt = 0.35 + gap / 780; // 飛行時間跟距離
                this.duration = Math.ceil((this._bowHitAt + 0.85) * 1000);
                break;
            default:
                return false;
        }

        this.active = true;
        this._lastTime = performance.now();
        this._tick();
        return true;
    }

    _tick = () => {
        if (!this.active) return;
        const now = performance.now();
        const dt = Math.min(0.05, (now - this._lastTime) / 1000);
        this._lastTime = now;
        this.elapsed += dt * 1000;
        this._update(dt);
        this._draw();
        if (this.elapsed >= this.duration && this.particles.length === 0 && this.arrows.length === 0) {
            this.active = false;
            this.casterX = this.casterHomeX;
            this.casterY = this.groundY;
            this.actors.casterJump = 0;
            if (this.onComplete) {
                const cb = this.onComplete;
                this.onComplete = null;
                cb();
            }
            this.drawIdle();
            return;
        }
        this._raf = requestAnimationFrame(this._tick);
    };

    _update(dt) {
        const t = this.elapsed / 1000;
        const id = this._weaponId;

        if (id === 'sword') this._updateSword(t);
        else if (id === 'axe') this._updateAxe(t);
        else if (id === 'spear') this._updateSpear(t);
        else if (id === 'bow') this._updateBow(t);

        // particles
        this.particles = this.particles.filter((p) => {
            p.age = (p.age ?? 0) + dt;
            if (p.age < 0) return true;
            const lifeT = p.age / (p.maxLife || 0.5);
            p.life = 1 - lifeT;
            if (p.type === 'spark' || p.type === 'ember' || p.type === 'pierceSpark') {
                p.x += p.vx * dt * 60;
                p.y += p.vy * dt * 60;
                p.vx *= 0.92;
                p.vy *= 0.92;
                if (p.gravity) p.vy += p.gravity * dt;
            } else if (p.type === 'slashLine' || p.type === 'chopArc' || p.type === 'thrustBeam') {
                // fade only
            } else if (p.type === 'ring') {
                p.r = lerp(p.r0 || 4, p.r1 || 40, easeOutCubic(clamp(lifeT, 0, 1)));
            } else if (p.type === 'flash') {
                // fade
            } else if (p.type === 'afterimage') {
                p.x += (p.vx || 0) * dt * 60;
            }
            return p.life > 0;
        });

        this.damageTexts = this.damageTexts.filter((d) => {
            d.y += d.vy;
            d.vy += 0.35;
            d.life -= 0.025;
            return d.life > 0;
        });

        this.arrows = this.arrows.filter((a) => {
            a.age += dt;
            const u = clamp(a.age / a.flyLife, 0, 1);
            const ease = u * (2 - u);
            a.x = lerp(a.sx, a.tx, ease);
            a.y = lerp(a.sy, a.ty, ease) - Math.sin(u * Math.PI) * a.arc;
            a.angle = Math.atan2(a.ty - a.sy, a.tx - a.sx);
            if (u >= 1 && !a.hit) {
                a.hit = true;
                this._spawnBowImpact(a.tx, a.ty);
            }
            return u < 1 || a.age < a.flyLife + 0.05;
        });

        if (this.shake > 0.4) this.shake *= 0.82;
        else this.shake = 0;
    }

    _updateSword(t) {
        // walk in then diagonal slash
        if (t < this._swordHitAt) {
            const u = easeInOut(t / this._swordHitAt);
            this.casterX = lerp(this._approachFromX, this._approachToX, u);
            this.actors.casterJump = 0;
        } else {
            this.casterX = this._approachToX;
        }
        if (!this._hitDone && t >= this._swordHitAt) {
            this._hitDone = true;
            this._spawnSwordSlash(this.targetX, this.groundY - 18);
        }
        // return home late
        if (t > 0.85) {
            const u = easeInOut(clamp((t - 0.85) / 0.25, 0, 1));
            this.casterX = lerp(this._approachToX, this.casterHomeX, u);
        }
    }

    _updateAxe(t) {
        if (t < this._axeApproachEnd) {
            const u = easeInOut(t / this._axeApproachEnd);
            this.casterX = lerp(this._approachFromX, this._approachToX, u);
            this.actors.casterJump = 0;
            this.actors.casterScaleY = 1;
            this._phase = 'approach';
        } else if (t < this._axeLeapEnd) {
            this._phase = 'leap';
            const u = (t - this._axeLeapStart) / (this._axeLeapEnd - this._axeLeapStart);
            // jump arc toward enemy (close the remaining gap)
            const leapFrom = this._approachToX;
            const leapTo = this.targetX - 28;
            this.casterX = lerp(leapFrom, leapTo, easeOutCubic(u));
            this.actors.casterJump = Math.sin(u * Math.PI) * 56;
            this.actors.casterScaleY = u < 0.55 ? 1.08 : 0.92;
            // motion afterimages mid-air
            if (Math.random() < 0.45) {
                this.particles.push({
                    type: 'afterimage',
                    x: this.casterX,
                    y: this.groundY - this.actors.casterJump - 20,
                    vx: -2,
                    age: 0,
                    maxLife: 0.22,
                    life: 1,
                    color: 'rgba(255,180,80,0.45)',
                });
            }
        } else {
            this.casterX = this.targetX - 28;
            this.actors.casterJump = 0;
            this.actors.casterScaleY = 1;
            this._phase = 'recover';
        }

        if (!this._hitDone && t >= this._axeHitAt) {
            this._hitDone = true;
            this._spawnAxeChop(this.targetX, this.groundY - 10);
        }

        if (t > 1.05) {
            const u = easeInOut(clamp((t - 1.05) / 0.35, 0, 1));
            this.casterX = lerp(this.targetX - 28, this.casterHomeX, u);
        }
    }

    _updateSpear(t) {
        if (t < this._spearHitAt) {
            const u = easeInOut(t / this._spearHitAt);
            this.casterX = lerp(this._approachFromX, this._approachToX, u);
        } else if (t < this._spearHitAt + 0.12) {
            // lunge forward on thrust
            const u = (t - this._spearHitAt) / 0.12;
            this.casterX = lerp(this._approachToX, this._approachToX + 28, easeOutCubic(u));
        } else {
            this.casterX = this._approachToX + 18;
        }

        if (!this._hitDone && t >= this._spearHitAt) {
            this._hitDone = true;
            this._spawnSpearThrust(this._approachToX + 20, this.groundY - 22, this.targetX + 36, this.groundY - 22);
        }

        if (t > 0.9) {
            const u = easeInOut(clamp((t - 0.9) / 0.28, 0, 1));
            this.casterX = lerp(this._approachToX + 18, this.casterHomeX, u);
        }
    }

    _updateBow(t) {
        this.casterX = this.casterHomeX;
        this.actors.casterJump = 0;

        // draw charge sparks near bow
        if (t < this._bowReleaseAt && Math.random() < 0.35) {
            const bx = this.casterHomeX + 18;
            const by = this.groundY - 36;
            this.particles.push({
                type: 'spark',
                x: bx + rand(-6, 6),
                y: by + rand(-8, 8),
                vx: rand(-1, 3),
                vy: rand(-3, 1),
                age: 0,
                maxLife: 0.35,
                life: 1,
                color: pick(['#ffeeaa', '#ffffff', '#88ccff']),
            });
        }

        if (!this._hitDone && t >= this._bowReleaseAt) {
            this._hitDone = true;
            this._phase = 'fly';
            const sx = this.casterHomeX + 22;
            const sy = this.groundY - 38;
            const tx = this.targetX;
            const ty = this.groundY - 24;
            const flyLife = Math.max(0.22, this._bowHitAt - this._bowReleaseAt);
            this.arrows.push({
                sx, sy, tx, ty,
                x: sx, y: sy,
                age: 0,
                flyLife,
                arc: 18 + rand(0, 10),
                angle: Math.atan2(ty - sy, tx - sx),
                hit: false,
            });
            // release puff
            for (let i = 0; i < 8; i++) {
                this.particles.push({
                    type: 'spark',
                    x: sx, y: sy,
                    vx: rand(2, 8),
                    vy: rand(-3, 3),
                    age: 0,
                    maxLife: 0.4,
                    life: 1,
                    color: pick(['#ffffff', '#ffdd88']),
                });
            }
        }
    }

    // ─── spawn hit FX ───────────────────────────────────────────

    _spawnSwordSlash(x, y) {
        this.shake = 12;
        // diagonal slash ~ -40° (screen: down-right to up-left feel as 斜斬)
        const angle = -Math.PI * 0.28 + rand(-0.06, 0.06);
        this.particles.push({
            type: 'slashLine',
            x, y,
            angle,
            length: 130,
            lineWidth: 7,
            age: 0,
            maxLife: 0.38,
            life: 1,
            color: '#ffffff',
            color2: '#aaddff',
        });
        // ghost trailing slash
        this.particles.push({
            type: 'slashLine',
            x: x - 6,
            y: y + 4,
            angle: angle + 0.12,
            length: 105,
            lineWidth: 3.5,
            age: -0.03,
            maxLife: 0.32,
            life: 1,
            color: '#88bbff',
            color2: '#ffffff',
        });
        this.particles.push({
            type: 'flash',
            x, y,
            r: 28,
            age: 0,
            maxLife: 0.22,
            life: 1,
        });
        this.particles.push({
            type: 'ring',
            x, y,
            r0: 6, r1: 42, r: 6,
            age: 0,
            maxLife: 0.35,
            life: 1,
            color: '#cceeff',
        });
        for (let i = 0; i < 22; i++) {
            const a = angle + rand(-0.9, 0.9);
            const spd = rand(4, 12);
            this.particles.push({
                type: 'spark',
                x, y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                age: rand(0, 0.04),
                maxLife: rand(0.45, 0.75),
                life: 1,
                color: pick(['#ffffff', '#FFD700', '#aaddff']),
            });
        }
        this._pushDamage(x, y - 40, Math.floor(rand(38, 72)));
    }

    _spawnAxeChop(x, y) {
        this.shake = 18;
        // vertical overhead chop (上砍 → 由上往下)
        const angle = Math.PI * 0.5 + rand(-0.08, 0.08); // nearly vertical
        this.particles.push({
            type: 'chopArc',
            x,
            y: y - 20,
            angle,
            length: 150,
            lineWidth: 10,
            age: 0,
            maxLife: 0.42,
            life: 1,
        });
        this.particles.push({
            type: 'slashLine',
            x,
            y: y - 8,
            angle: Math.PI * 0.5,
            length: 120,
            lineWidth: 5,
            age: -0.02,
            maxLife: 0.3,
            life: 1,
            color: '#ffeeaa',
            color2: '#ffffff',
        });
        this.particles.push({
            type: 'flash',
            x, y,
            r: 36,
            age: 0,
            maxLife: 0.25,
            life: 1,
        });
        this.particles.push({
            type: 'ring',
            x, y: this.groundY,
            r0: 8, r1: 55, r: 8,
            age: 0,
            maxLife: 0.4,
            life: 1,
            color: '#ffaa44',
        });
        // ground impact dust / sparks
        for (let i = 0; i < 28; i++) {
            const a = rand(-Math.PI * 0.15, Math.PI + Math.PI * 0.15);
            const spd = rand(5, 14);
            this.particles.push({
                type: 'spark',
                x, y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd - rand(2, 6),
                age: rand(0, 0.05),
                maxLife: rand(0.5, 0.85),
                life: 1,
                gravity: 0.35,
                color: pick(['#ffffff', '#FFD700', '#ff8844', '#ffcc66']),
            });
        }
        this._pushDamage(x, y - 48, Math.floor(rand(55, 95)));
    }

    _spawnSpearThrust(sx, sy, ex, ey) {
        this.shake = 14;
        const angle = Math.atan2(ey - sy, ex - sx);
        const midX = (sx + ex) / 2;
        const midY = (sy + ey) / 2;
        const len = Math.hypot(ex - sx, ey - sy);

        this.particles.push({
            type: 'thrustBeam',
            x: midX,
            y: midY,
            angle,
            length: len + 40,
            lineWidth: 6,
            age: 0,
            maxLife: 0.32,
            life: 1,
        });
        // tip pierce flash at target
        this.particles.push({
            type: 'flash',
            x: ex - 10,
            y: ey,
            r: 22,
            age: 0,
            maxLife: 0.2,
            life: 1,
        });
        this.particles.push({
            type: 'ring',
            x: this.targetX,
            y: ey,
            r0: 4, r1: 36, r: 4,
            age: 0,
            maxLife: 0.35,
            life: 1,
            color: '#ddeeff',
        });
        // pierce-through sparks (mostly horizontal)
        for (let i = 0; i < 24; i++) {
            const spd = rand(6, 16);
            const spread = rand(-0.35, 0.35);
            this.particles.push({
                type: 'pierceSpark',
                x: this.targetX,
                y: ey + rand(-8, 8),
                vx: Math.cos(angle + spread) * spd,
                vy: Math.sin(angle + spread) * spd * 0.35,
                age: rand(0, 0.04),
                maxLife: rand(0.4, 0.7),
                life: 1,
                color: pick(['#ffffff', '#cceeff', '#FFD700', '#88aaff']),
            });
        }
        // tip afterimage dashes
        for (let i = 0; i < 5; i++) {
            const u = i / 5;
            this.particles.push({
                type: 'slashLine',
                x: lerp(sx, ex, 0.3 + u * 0.55),
                y: ey,
                angle,
                length: 28,
                lineWidth: 2,
                age: -i * 0.02,
                maxLife: 0.2,
                life: 1,
                color: '#ffffff',
                color2: '#aaccff',
            });
        }
        this._pushDamage(this.targetX, ey - 36, Math.floor(rand(42, 78)));
    }

    _spawnBowImpact(x, y) {
        this.shake = 10;
        this._phase = 'impact';
        // stuck arrow remnant briefly
        this.particles.push({
            type: 'stuckArrow',
            x: x - 4,
            y,
            angle: rand(-0.15, 0.1),
            age: 0,
            maxLife: 0.55,
            life: 1,
        });
        this.particles.push({
            type: 'flash',
            x, y,
            r: 20,
            age: 0,
            maxLife: 0.18,
            life: 1,
        });
        this.particles.push({
            type: 'ring',
            x, y,
            r0: 3, r1: 30, r: 3,
            age: 0,
            maxLife: 0.32,
            life: 1,
            color: '#ff8866',
        });
        // hurt burst — reddish + gold
        for (let i = 0; i < 20; i++) {
            const a = rand(0, TAU);
            const spd = rand(3, 11);
            this.particles.push({
                type: 'spark',
                x, y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd - rand(0, 3),
                age: rand(0, 0.05),
                maxLife: rand(0.45, 0.8),
                life: 1,
                color: pick(['#ffffff', '#ff6644', '#FFD700', '#ffaa88']),
            });
        }
        // blood-ish droplets (stylized, not gore)
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                type: 'ember',
                x: x + rand(-4, 4),
                y: y + rand(-4, 4),
                vx: rand(-2, 5),
                vy: rand(-5, -1),
                age: 0,
                maxLife: rand(0.5, 0.85),
                life: 1,
                gravity: 0.45,
                color: pick(['#cc3344', '#ff5566', '#aa2233']),
            });
        }
        this._pushDamage(x, y - 42, Math.floor(rand(30, 64)), true);
    }

    _pushDamage(x, y, amount, arrowHit = false) {
        this.damageTexts.push({
            x: x + rand(-8, 8),
            y,
            amount,
            life: 1,
            vy: -4.5,
            arrowHit,
        });
    }

    // ─── drawing ────────────────────────────────────────────────

    drawIdle() {
        this._draw(true);
    }

    _draw(idle = false) {
        const ctx = this.ctx;
        const w = this.width;
        const h = this.height;
        ctx.clearRect(0, 0, w, h);

        // stage
        const bg = ctx.createRadialGradient(w * 0.55, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.7);
        bg.addColorStop(0, '#151528');
        bg.addColorStop(1, '#080810');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // ground line
        ctx.strokeStyle = 'rgba(100,120,180,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(40, this.groundY + 28);
        ctx.lineTo(w - 40, this.groundY + 28);
        ctx.stroke();

        const ox = idle ? 0 : (Math.random() - 0.5) * this.shake;
        const oy = idle ? 0 : (Math.random() - 0.5) * this.shake;
        ctx.save();
        ctx.translate(ox, oy);

        this._drawActor(this.targetX, this.groundY, '#aa4455', '敵');
        this._drawActor(
            this.casterX,
            this.groundY - this.actors.casterJump,
            '#4488cc',
            '我',
            this.actors.casterScaleY
        );

        // particles under / with actors
        for (const p of this.particles) {
            if ((p.age ?? 0) < 0) continue;
            this._drawParticle(p);
        }
        for (const a of this.arrows) this._drawArrow(a);

        for (const d of this.damageTexts) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, d.life);
            ctx.font = `bold ${d.arrowHit ? 28 : 32}px Segoe UI, Microsoft JhengHei, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillStyle = d.arrowHit ? '#ff8866' : '#ffffff';
            ctx.strokeStyle = 'rgba(0,0,0,0.55)';
            ctx.lineWidth = 4;
            const text = `-${d.amount}`;
            ctx.strokeText(text, d.x, d.y);
            ctx.fillText(text, d.x, d.y);
            ctx.restore();
        }

        ctx.restore();
    }

    _drawActor(x, y, color, label, scaleY = 1) {
        const ctx = this.ctx;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, scaleY);
        // shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 28 / scaleY, 22, 8, 0, 0, TAU);
        ctx.fill();
        // body block
        const g = ctx.createLinearGradient(0, -40, 0, 24);
        g.addColorStop(0, color);
        g.addColorStop(1, '#1a1a28');
        ctx.fillStyle = g;
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(-16, -40, 32, 64, 6);
        } else {
            ctx.rect(-16, -40, 32, 64);
        }
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = '12px Segoe UI, Microsoft JhengHei, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, 0, -10);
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
            ctx.strokeStyle = `rgba(255,255,255,${life * 0.9})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        } else if (p.type === 'chopArc') {
            // thick vertical chop with slight curve feel
            ctx.rotate(p.angle || Math.PI / 2);
            const len = p.length || 140;
            const grad = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
            grad.addColorStop(0, 'rgba(255,140,40,0)');
            grad.addColorStop(0.35, `rgba(255,220,120,${life * 0.85})`);
            grad.addColorStop(0.5, `rgba(255,255,255,${life})`);
            grad.addColorStop(0.65, `rgba(255,160,60,${life * 0.85})`);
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
            grad.addColorStop(0.25, `rgba(200,230,255,${life * 0.5})`);
            grad.addColorStop(0.7, `rgba(255,255,255,${life})`);
            grad.addColorStop(1, `rgba(255,255,255,${life * 0.2})`);
            ctx.strokeStyle = grad;
            ctx.lineWidth = (p.lineWidth || 5) * (0.6 + 0.4 * life);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-len / 2, 0);
            ctx.lineTo(len / 2, 0);
            ctx.stroke();
            // tip glow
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
        } else if (p.type === 'afterimage') {
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = life * 0.5;
            ctx.fillStyle = p.color || 'rgba(255,180,80,0.4)';
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') ctx.roundRect(-10, -16, 20, 32, 4);
            else ctx.rect(-10, -16, 20, 32);
            ctx.fill();
        } else if (p.type === 'stuckArrow') {
            ctx.globalCompositeOperation = 'source-over';
            ctx.rotate(p.angle || 0);
            ctx.globalAlpha = life;
            this._strokeArrowShape(ctx, 0, 0, 1);
        }

        ctx.restore();
    }

    _drawArrow(a) {
        const ctx = this.ctx;
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.angle || 0);
        ctx.globalCompositeOperation = 'lighter';
        // glow trail
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 18);
        g.addColorStop(0, 'rgba(255,240,180,0.55)');
        g.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(-6, 0, 14, 0, TAU);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        this._strokeArrowShape(ctx, 0, 0, 1);
        ctx.restore();
    }

    _strokeArrowShape(ctx, x, y, scale = 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        // shaft
        ctx.strokeStyle = '#c4a574';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
        // arrowhead
        ctx.fillStyle = '#e8e8f0';
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(10, -5);
        ctx.lineTo(10, 5);
        ctx.closePath();
        ctx.fill();
        // fletching
        ctx.strokeStyle = '#6688cc';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.lineTo(-16, -5);
        ctx.moveTo(-22, 0);
        ctx.lineTo(-16, 5);
        ctx.moveTo(-18, 0);
        ctx.lineTo(-12, -4);
        ctx.moveTo(-18, 0);
        ctx.lineTo(-12, 4);
        ctx.stroke();
        ctx.restore();
    }
}
