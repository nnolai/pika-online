// battle/battle_transition_effects.js
// 進戰過場特效：glass / flash / radial / shard

const FX_DURATION_MS = 1200;
const BLACKOUT_COLOR = '#07070c';

export class BattleTransitionEffects {
    constructor(containerEl, width = 320, height = 320) {
        this.width = width;
        this.height = height;
        this.container = containerEl;
        this.canvas = document.createElement('canvas');
        this.canvas.width = width;
        this.canvas.height = height;
        this.canvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;z-index:150;pointer-events:none;';
        this.ctx = this.canvas.getContext('2d');
        this._raf = null;
        this._startTime = 0;
        this._onComplete = null;
        this._effectId = 'glass';
        this._source = null;
        this._shards = null;
        this._cracks = null;
    }

    mount() {
        if (this.container && !this.canvas.parentNode) {
            this.container.appendChild(this.canvas);
        }
    }

    destroy() {
        if (this._raf) cancelAnimationFrame(this._raf);
        this._raf = null;
        if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
    }

    play(effectId, sourceCanvas, onComplete) {
        this.destroy();
        this.mount();
        this._effectId = effectId || 'glass';
        this._onComplete = onComplete || null;
        this._source = sourceCanvas;
        this._startTime = performance.now();
        this._prepareEffectData();
        this._tick();
    }

    _prepareEffectData() {
        const cx = this.width / 2;
        const cy = this.height / 2;
        const maxDist = Math.hypot(cx, cy);

        this._cracks = [];
        const crackCount = 18;
        for (let i = 0; i < crackCount; i++) {
            const angle = (i / crackCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
            const len = 90 + Math.random() * 110;
            this._cracks.push({
                x1: cx, y1: cy,
                x2: cx + Math.cos(angle) * len,
                y2: cy + Math.sin(angle) * len,
                branches: this._makeBranches(cx, cy, angle, len)
            });
        }

        this._shards = [];
        const cols = 7;
        const rows = 7;
        const cellW = this.width / cols;
        const cellH = this.height / rows;
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const x = col * cellW;
                const y = row * cellH;
                const scx = x + cellW / 2;
                const scy = y + cellH / 2;
                const angle = Math.atan2(scy - cy, scx - cx);
                const distFromCenter = Math.hypot(scx - cx, scy - cy);
                const depth = Math.min(distFromCenter / maxDist, 1);
                const speedMul = 0.55 + depth * 0.75;
                const dist = (50 + Math.random() * 140) * speedMul;
                this._shards.push({
                    x, y, w: cellW + 1, h: cellH + 1,
                    scx, scy,
                    depth,
                    vx: Math.cos(angle) * dist,
                    vy: Math.sin(angle) * dist,
                    vz: 20 + depth * 80,
                    rot: (Math.random() - 0.5) * 1.4,
                    spin: (Math.random() - 0.5) * 8
                });
            }
        }
    }

    _makeBranches(x1, y1, angle, len) {
        const branches = [];
        const n = 1 + Math.floor(Math.random() * 2);
        for (let i = 0; i < n; i++) {
            const t = 0.35 + Math.random() * 0.45;
            const bx = x1 + Math.cos(angle) * len * t;
            const by = y1 + Math.sin(angle) * len * t;
            const bAngle = angle + (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.5);
            const bLen = len * (0.2 + Math.random() * 0.25);
            branches.push({
                x1: bx, y1: by,
                x2: bx + Math.cos(bAngle) * bLen,
                y2: by + Math.sin(bAngle) * bLen
            });
        }
        return branches;
    }

    _drawBlackout(blackout) {
        if (blackout <= 0) return;
        this.ctx.fillStyle = BLACKOUT_COLOR;
        this.ctx.globalAlpha = blackout;
        this.ctx.fillRect(0, 0, this.width, this.height);
        this.ctx.globalAlpha = 1;
    }

    _tick() {
        const elapsed = performance.now() - this._startTime;
        const t = Math.min(elapsed / FX_DURATION_MS, 1);
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);

        switch (this._effectId) {
            case 'flash': this._drawFlash(t); break;
            case 'radial': this._drawRadial(t); break;
            case 'shard': this._drawShard(t); break;
            default: this._drawGlass(t); break;
        }

        if (t < 1) {
            this._raf = requestAnimationFrame(() => this._tick());
        } else {
            this._raf = null;
            ctx.fillStyle = BLACKOUT_COLOR;
            ctx.fillRect(0, 0, this.width, this.height);
            const cb = this._onComplete;
            this.destroy();
            if (cb) cb();
        }
    }

    _drawSource(alpha = 1) {
        if (!this._source) {
            this.ctx.fillStyle = '#1a2a3a';
            this.ctx.fillRect(0, 0, this.width, this.height);
            return;
        }
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        this.ctx.drawImage(this._source, 0, 0, this.width, this.height);
        this.ctx.restore();
    }

    _drawGlass(t) {
        const cx = this.width / 2;
        const cy = this.height / 2;
        const shake = t < 0.4 ? (Math.random() - 0.5) * 12 * (1 - t / 0.4) : 0;
        const blackout = Math.max(0, (t - 0.72) / 0.28);

        this.ctx.save();
        this.ctx.translate(shake, shake);

        const vignette = this.ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.hypot(cx, cy));
        vignette.addColorStop(0, 'rgba(255,255,255,0.08)');
        vignette.addColorStop(0.6, 'rgba(0,0,0,0)');
        vignette.addColorStop(1, 'rgba(0,0,0,0.35)');

        if (blackout < 0.5) {
            this._drawSource(Math.max(0, 1 - t * 0.9));
            this.ctx.fillStyle = vignette;
            this.ctx.fillRect(0, 0, this.width, this.height);
        }

        const crackT = Math.min(t / 0.4, 1);
        const shardT = Math.max(0, (t - 0.32) / 0.68);

        if (crackT > 0 && blackout < 0.85) {
            this.ctx.strokeStyle = `rgba(80,100,120,${0.35 * crackT})`;
            this.ctx.lineWidth = 3;
            for (const c of this._cracks) {
                const x2 = c.x1 + (c.x2 - c.x1) * crackT;
                const y2 = c.y1 + (c.y2 - c.y1) * crackT;
                this.ctx.beginPath();
                this.ctx.moveTo(c.x1, c.y1);
                this.ctx.lineTo(x2, y2);
                this.ctx.stroke();
            }

            this.ctx.strokeStyle = `rgba(255,255,255,${0.55 + crackT * 0.45})`;
            this.ctx.lineWidth = 1.2;
            this.ctx.shadowColor = 'rgba(180,220,255,0.9)';
            this.ctx.shadowBlur = 6;
            for (const c of this._cracks) {
                const x2 = c.x1 + (c.x2 - c.x1) * crackT;
                const y2 = c.y1 + (c.y2 - c.y1) * crackT;
                this.ctx.beginPath();
                this.ctx.moveTo(c.x1, c.y1);
                this.ctx.lineTo(x2, y2);
                this.ctx.stroke();
                for (const b of c.branches) {
                    const bx2 = b.x1 + (b.x2 - b.x1) * crackT;
                    const by2 = b.y1 + (b.y2 - b.y1) * crackT;
                    this.ctx.beginPath();
                    this.ctx.moveTo(b.x1, b.y1);
                    this.ctx.lineTo(bx2, by2);
                    this.ctx.stroke();
                }
            }
            this.ctx.shadowBlur = 0;
        }

        if (shardT > 0 && this._source && blackout < 1) {
            const ease = shardT * shardT;
            const sorted = [...this._shards].sort((a, b) => a.depth - b.depth);

            for (const s of sorted) {
                const zEase = ease * (1 + s.depth * 0.5);
                const px = s.vx * zEase;
                const py = s.vy * zEase + zEase * zEase * (35 + s.vz * 0.3);
                const rot = s.rot + s.spin * zEase;
                const persp = 1 + s.depth * 0.55 - zEase * 0.15;
                const alpha = Math.max(0, (1 - shardT * 1.1) * (1 - s.depth * 0.25));
                if (alpha <= 0.02) continue;

                const drawW = s.w * persp;
                const drawH = s.h * persp;
                const shadowOff = 3 + s.depth * 6;

                this.ctx.save();
                this.ctx.globalAlpha = alpha * 0.45;
                this.ctx.translate(s.scx + px + shadowOff, s.scy + py + shadowOff);
                this.ctx.rotate(rot);
                this.ctx.scale(persp, persp);
                this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
                this.ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
                this.ctx.restore();

                this.ctx.save();
                this.ctx.globalAlpha = alpha;
                this.ctx.translate(s.scx + px, s.scy + py);
                this.ctx.rotate(rot);
                this.ctx.scale(persp, persp);
                this.ctx.drawImage(this._source, s.x, s.y, s.w, s.h, -s.w / 2, -s.h / 2, s.w, s.h);
                this.ctx.strokeStyle = `rgba(255,255,255,${0.25 + s.depth * 0.35})`;
                this.ctx.lineWidth = 1.2;
                this.ctx.strokeRect(-s.w / 2, -s.h / 2, s.w, s.h);
                this.ctx.restore();
            }
        }

        this.ctx.restore();
        this._drawBlackout(blackout);
    }

    _drawFlash(t) {
        this._drawSource(1);
        let flashAlpha = 0;
        if (t < 0.15) flashAlpha = t / 0.15;
        else if (t < 0.45) flashAlpha = 1;
        else flashAlpha = 1 - (t - 0.45) / 0.55;

        this.ctx.fillStyle = `rgba(255,255,255,${flashAlpha * 0.92})`;
        this.ctx.fillRect(0, 0, this.width, this.height);

        if (t > 0.5) {
            this._drawBlackout((t - 0.5) / 0.5);
        }
    }

    _drawRadial(t) {
        this._drawSource(1 - t * 0.7);
        const cx = this.width / 2;
        const cy = this.height / 2;
        const maxR = Math.hypot(cx, cy);

        const ringCount = 5;
        for (let i = 0; i < ringCount; i++) {
            const ringT = Math.min(Math.max((t - i * 0.08) / 0.5, 0), 1);
            const r = maxR * 0.15 + (maxR * 0.85) * ringT;
            this.ctx.beginPath();
            this.ctx.arc(cx, cy, r, 0, Math.PI * 2);
            this.ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - ringT * 0.7)})`;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }

        const crackT = Math.min(t / 0.6, 1);
        this.ctx.strokeStyle = `rgba(220,235,255,${0.7 * crackT})`;
        this.ctx.lineWidth = 1.2;
        for (const c of this._cracks) {
            const x2 = c.x1 + (c.x2 - c.x1) * crackT;
            const y2 = c.y1 + (c.y2 - c.y1) * crackT;
            this.ctx.beginPath();
            this.ctx.moveTo(c.x1, c.y1);
            this.ctx.lineTo(x2, y2);
            this.ctx.stroke();
        }

        this._drawBlackout(t * 0.85);
    }

    _drawShard(t) {
        const ease = t < 0.5 ? t * 2 : 1;
        const fade = t > 0.55 ? (t - 0.55) / 0.45 : 0;

        for (const s of this._shards) {
            const px = s.vx * ease;
            const py = s.vy * ease + ease * ease * 20;
            const rot = s.rot + s.spin * ease;
            const persp = 1 + (s.depth || 0) * 0.4;
            this.ctx.save();
            this.ctx.globalAlpha = 1 - fade;
            this.ctx.translate(s.scx + px, s.scy + py);
            this.ctx.rotate(rot);
            this.ctx.scale(persp, persp);
            if (this._source) {
                this.ctx.drawImage(this._source, s.x, s.y, s.w, s.h, -s.w / 2, -s.h / 2, s.w, s.h);
            } else {
                this.ctx.fillStyle = '#2c4438';
                this.ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
            }
            this.ctx.strokeStyle = 'rgba(255,255,255,0.25)';
            this.ctx.strokeRect(-s.w / 2, -s.h / 2, s.w, s.h);
            this.ctx.restore();
        }

        this._drawBlackout(fade);
    }
}

export const BATTLE_TRANSITION_EFFECT_IDS = ['glass', 'flash', 'radial', 'shard'];
