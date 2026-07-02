/**
 * 戰鬥頭頂對話泡泡（2D overlay）
 */

const TAU = Math.PI * 2;

export class SpeechBubbleFX {
    constructor(screenX, screenY, text, durationMs = 800, options = {}) {
        this.x = screenX;
        this.y = screenY;
        this.text = String(text || '');
        this.durationMs = Math.max(200, durationMs);
        this.elapsed = 0;
        this.resolvePos = typeof options.resolvePos === 'function' ? options.resolvePos : null;
    }

    tick(dtMs) {
        this.elapsed += dtMs;
        if (this.resolvePos) {
            const p = this.resolvePos();
            if (p) {
                this.x = p.x;
                this.y = p.y;
            }
        }
    }

    get done() {
        return this.elapsed >= this.durationMs;
    }

    get alpha() {
        const t = this.elapsed / this.durationMs;
        if (t < 0.08) return t / 0.08;
        if (t > 0.82) return Math.max(0, (1 - t) / 0.18);
        return 1;
    }

    draw(ctx) {
        const a = this.alpha;
        if (a <= 0) return;

        const fontSize = 15;
        ctx.save();
        ctx.font = `bold ${fontSize}px "Microsoft JhengHei", sans-serif`;
        const padX = 12;
        const padY = 8;
        const textW = ctx.measureText(this.text).width;
        const boxW = textW + padX * 2;
        const boxH = fontSize + padY * 2;
        const bx = this.x - boxW / 2;
        const by = this.y - boxH - 10;
        const r = 8;

        ctx.globalAlpha = a * 0.96;
        ctx.fillStyle = 'rgba(255,252,248,0.94)';
        ctx.strokeStyle = 'rgba(80,40,30,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bx + r, by);
        ctx.lineTo(bx + boxW - r, by);
        ctx.quadraticCurveTo(bx + boxW, by, bx + boxW, by + r);
        ctx.lineTo(bx + boxW, by + boxH - r);
        ctx.quadraticCurveTo(bx + boxW, by + boxH, bx + boxW - r, by + boxH);
        ctx.lineTo(bx + r, by + boxH);
        ctx.quadraticCurveTo(bx, by + boxH, bx, by + boxH - r);
        ctx.lineTo(bx, by + r);
        ctx.quadraticCurveTo(bx, by, bx + r, by);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const tailY = by + boxH;
        ctx.beginPath();
        ctx.moveTo(this.x - 7, tailY - 1);
        ctx.lineTo(this.x, tailY + 10);
        ctx.lineTo(this.x + 7, tailY - 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#4a2018';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.text, this.x, by + boxH / 2);
        ctx.restore();
    }
}
