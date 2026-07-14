/**
 * 封印球捕捉演出 — 約 5 秒時間軸
 * 拋球 → 吸入粒子 → 敵方 sprite 縮放 → successful / fail
 */

import { V2SkillParticleEngine } from './skill_v2_effects.js';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - (1 - t) ** 3;
const easeIn = t => t ** 3;
const easeOutBack = t => {
    const c = 1.70158;
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

export const CAPTURE_TIMELINE = {
    THROW_END: 1000,
    SUCTION_START: 1000,
    SUCTION_END: 3500,
    SCALE_START: 1200,
    SCALE_END: 4200,
    RESULT_START: 4200,
    TOTAL: 5000
};

const PET_FW = 96;
const PET_FH = 96;
const PET_FRAMES = 8;

/** 只畫粒子、不畫背景/單位的 overlay 引擎 */
class CaptureParticleOverlay extends V2SkillParticleEngine {
    _draw() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);

        if (this.flashDecay > 0) {
            ctx.fillStyle = `rgba(255,255,255,${this.flashDecay * 0.45})`;
            ctx.fillRect(0, 0, this.width, this.height);
        }
        if (this.tintDecay > 0 && this.tintColor) {
            ctx.save();
            ctx.globalAlpha = this.tintDecay * 0.4;
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = this.tintColor;
            ctx.fillRect(0, 0, this.width, this.height);
            ctx.restore();
        }

        const ox = this.shake ? (Math.random() - 0.5) * this.shake : 0;
        const oy = this.shake ? (Math.random() - 0.5) * this.shake : 0;
        ctx.save();
        ctx.translate(ox, oy);
        for (const p of [...this.particles].sort((a, b) => (a.z ?? 0) - (b.z ?? 0))) {
            if (p.age < 0) continue;
            this._drawOne(ctx, p);
        }
        ctx.restore();
    }
}

export class CaptureEffectController {
    constructor(sceneCtx, fxCtx, width, height, options = {}) {
        this.sceneCtx = sceneCtx;
        this.width = width;
        this.height = height;
        this.groundY = options.groundY ?? height * 0.62;
        this.casterX = options.casterX ?? width * 0.22;
        this.casterY = this.groundY;
        this.targetX = options.targetX ?? width * 0.62;
        this.targetY = this.groundY;
        this.enemySkin = options.enemySkin ?? 5;

        this.fxEngine = new CaptureParticleOverlay(fxCtx, width, height);
        this.fxEngine.groundY = this.groundY;
        this.fxEngine.casterX = this.casterX;
        this.fxEngine.casterY = this.casterY;
        this.fxEngine.targetX = this.targetX;
        this.fxEngine.targetY = this.targetY;
        this.fxEngine.battleOverlay = true;

        this.petImg = new Image();
        this.petImg.src = new URL('../pet/pet_idle.webp', import.meta.url).href;
        this.playerImg = new Image();
        this.playerImg.src = new URL('../character/player_idle01.webp', import.meta.url).href;

        this.reset();
    }

    reset() {
        this.elapsed = 0;
        this.phase = 'idle';
        this.success = true;
        this.enemyScale = 1;
        this.enemyAlpha = 1;
        this.enemyVisible = true;
        this.ballVisible = false;
        this.ballX = this.casterX;
        this.ballY = this.casterY - 50;
        this.ballScale = 0.5;
        this.ballWobble = 0;
        this.resultText = '';
        this.resultAlpha = 0;
        this.resultY = 0;
        this._raf = null;
        this._lastTime = 0;
        this.onComplete = null;
        this.fxEngine.particles = [];
        this.fxEngine.active = false;
        if (this.fxEngine._raf) cancelAnimationFrame(this.fxEngine._raf);
    }

    play(success = true) {
        this.stop();
        this.reset();
        this.success = success;
        this.phase = 'playing';
        this._lastTime = performance.now();

        this.fxEngine.play('capture_sequence', this.targetX, this.targetY, null, {
            battleOverlay: true,
            groundY: this.groundY,
            casterX: this.casterX,
            casterY: this.casterY,
            level: 1
        });

        return new Promise(resolve => {
            this.onComplete = resolve;
            this._tick();
        });
    }

    stop() {
        this.phase = 'idle';
        if (this._raf) cancelAnimationFrame(this._raf);
        this._raf = null;
        this.fxEngine.particles = [];
        this.fxEngine.active = false;
        if (this.fxEngine._raf) cancelAnimationFrame(this.fxEngine._raf);
        this.fxEngine._raf = null;
        this.fxEngine.ctx.clearRect(0, 0, this.width, this.height);
    }

    _update(dt) {
        this.elapsed += dt;
        const t = this.elapsed;
        const { THROW_END, SCALE_START, SCALE_END, RESULT_START, TOTAL } = CAPTURE_TIMELINE;

        if (t < THROW_END) {
            const p = easeOut(t / THROW_END);
            this.ballVisible = true;
            this.ballX = lerp(this.casterX + 10, this.targetX, p);
            const arc = Math.sin(p * Math.PI) * 90;
            this.ballY = lerp(this.casterY - 55, this.targetY - 14, p) - arc;
            this.ballScale = 0.55 + p * 0.45;
        } else if (t < TOTAL) {
            this.ballVisible = true;
            this.ballX = this.targetX;
            this.ballY = this.targetY - 14;
            this.ballScale = 1;
            if (t >= CAPTURE_TIMELINE.SUCTION_START) {
                const suctionT = (t - CAPTURE_TIMELINE.SUCTION_START) / (CAPTURE_TIMELINE.SUCTION_END - CAPTURE_TIMELINE.SUCTION_START);
                this.ballWobble = Math.sin(t * 0.018) * (1 - Math.min(suctionT, 1)) * 5;
            }
        }

        if (t >= SCALE_START && t < SCALE_END) {
            const st = (t - SCALE_START) / (SCALE_END - SCALE_START);
            if (this.success) {
                const e = easeIn(Math.min(st * 1.15, 1));
                this.enemyScale = 1 - e;
                this.enemyAlpha = 1 - easeIn(Math.min(st * 1.3, 1));
                if (st > 0.82) this.enemyVisible = false;
            } else {
                if (st < 0.42) {
                    const p = st / 0.42;
                    this.enemyScale = 1 - easeIn(p) * 0.88;
                    this.enemyAlpha = 1;
                } else if (st < 0.68) {
                    const p = (st - 0.42) / 0.26;
                    this.enemyScale = 0.12 + easeOutBack(p) * 0.28;
                    this.enemyAlpha = 1;
                } else {
                    const p = (st - 0.68) / 0.32;
                    this.enemyScale = lerp(1.25, 1, easeOut(p));
                    this.enemyAlpha = 1;
                }
                this.enemyVisible = true;
            }
        }

        if (t >= RESULT_START) {
            this.resultText = this.success ? 'successful' : 'fail';
            const p = Math.min((t - RESULT_START) / 400, 1);
            this.resultAlpha = easeOut(p);
            this.resultY = lerp(0, -28, easeOut(Math.min((t - RESULT_START) / 600, 1)));
        }

        if (t >= TOTAL) this.phase = 'done';
    }

    _drawGround(ctx) {
        const gy = this.groundY;
        const vx = this.width / 2;
        const vy = gy - 100;
        ctx.strokeStyle = 'rgba(80,60,120,0.25)';
        ctx.lineWidth = 1;
        for (let i = -4; i <= 4; i++) {
            ctx.beginPath();
            ctx.moveTo(vx, vy);
            ctx.lineTo(this.width / 2 + i * 58 + i * 6, gy + 38);
            ctx.stroke();
        }
        const g = ctx.createLinearGradient(0, gy, 0, this.height);
        g.addColorStop(0, 'rgba(35,25,55,0.55)');
        g.addColorStop(1, 'rgba(12,8,22,0.95)');
        ctx.fillStyle = g;
        ctx.fillRect(0, gy + 2, this.width, this.height - gy);
        ctx.strokeStyle = 'rgba(120,90,180,0.35)';
        ctx.beginPath();
        ctx.moveTo(0, gy + 2);
        ctx.lineTo(this.width, gy + 2);
        ctx.stroke();
    }

    _drawPlayer(ctx) {
        const x = this.casterX;
        const y = this.casterY;
        ctx.save();
        ctx.translate(x, y);
        if (this.playerImg.complete && this.playerImg.naturalWidth > 0) {
            const scale = 0.55;
            const fw = 128;
            const fh = 128;
            const frame = Math.floor(Date.now() / 333) % 6;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this.playerImg, frame * fw, 0, fw, fh, -fw * scale / 2, -fh * scale, fw * scale, fh * scale);
        } else {
            ctx.fillStyle = 'rgba(55,90,180,0.9)';
            ctx.fillRect(-14, -48, 28, 48);
            ctx.fillStyle = 'rgba(100,140,220,0.6)';
            ctx.fillRect(-10, -58, 20, 12);
        }
        ctx.restore();
    }

    _drawEnemy(ctx) {
        if (!this.enemyVisible) return;
        const x = this.targetX;
        const y = this.targetY;
        const scale = this.enemyScale * 1.15;
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = this.enemyAlpha;

        if (this.petImg.complete && this.petImg.naturalWidth > 0) {
            const frame = Math.floor(Date.now() / 250) % PET_FRAMES;
            const row = Math.max(0, this.enemySkin - 1);
            const dw = PET_FW * scale;
            const dh = PET_FH * scale;
            ctx.imageSmoothingEnabled = false;
            ctx.scale(-1, 1);
            ctx.drawImage(
                this.petImg,
                frame * PET_FW, row * PET_FH, PET_FW, PET_FH,
                -dw / 2, -dh + 6, dw, dh
            );
        } else {
            ctx.fillStyle = 'rgba(180,55,55,0.9)';
            ctx.fillRect(-18, -52, 36, 52);
        }
        ctx.restore();
    }

    _drawSealBall(ctx) {
        if (!this.ballVisible) return;
        const x = this.ballX + this.ballWobble;
        const y = this.ballY;
        const r = 14 * this.ballScale;
        ctx.save();
        ctx.translate(x, y);

        ctx.shadowColor = '#aa66ff';
        ctx.shadowBlur = 16;
        const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 0, 0, 0, r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, '#cc88ff');
        g.addColorStop(0.7, '#7733cc');
        g.addColorStop(1, '#331155');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.32, 0, 0, TAU);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.arc(-r * 0.28, -r * 0.32, r * 0.22, 0, TAU);
        ctx.fill();
        ctx.restore();
    }

    _drawResultText(ctx) {
        if (!this.resultText || this.resultAlpha <= 0) return;
        const x = this.targetX;
        const y = this.targetY - 90 + this.resultY;
        const color = this.success ? '#7CFF7C' : '#FF6B6B';
        const shadow = this.success ? '#2a8a2a' : '#aa3333';

        ctx.save();
        ctx.globalAlpha = this.resultAlpha;
        ctx.font = 'bold 36px "Segoe UI", "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = shadow;
        ctx.shadowBlur = 12;
        ctx.fillStyle = color;
        ctx.fillText(this.resultText, x, y);
        ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.lineWidth = 3;
        ctx.strokeText(this.resultText, x, y);
        ctx.restore();
    }

    _drawScene() {
        const ctx = this.sceneCtx;
        ctx.fillStyle = '#06050a';
        ctx.fillRect(0, 0, this.width, this.height);
        this._drawGround(ctx);
        this._drawPlayer(ctx);
        this._drawEnemy(ctx);
        this._drawSealBall(ctx);
        this._drawResultText(ctx);
    }

    _tick() {
        const now = performance.now();
        const dt = Math.min(now - this._lastTime, 50);
        this._lastTime = now;

        if (this.phase === 'playing') {
            this._update(dt);
            this._drawScene();
            if (this.elapsed < CAPTURE_TIMELINE.TOTAL) {
                this._raf = requestAnimationFrame(() => this._tick());
            } else {
                this._drawScene();
                this.phase = 'done';
                if (this.onComplete) this.onComplete();
            }
        }
    }

    /** 靜態預覽（未播放時） */
    drawIdle() {
        this.reset();
        this.phase = 'idle';
        this.ballVisible = false;
        this._drawScene();
        this.fxEngine.ctx.clearRect(0, 0, this.width, this.height);
    }
}
