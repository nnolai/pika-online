/**
 * 反擊蓄氣粒子 — 參考出鬥技但更克制
 */

const TAU = Math.PI * 2;

class MiniPrism {
    constructor(tx, ty, orbitAngle, startRadius) {
        this.tx = tx;
        this.ty = ty;
        this.orbitAngle = orbitAngle;
        this.radius = startRadius;
        this.selfRotAngle = Math.random() * TAU;
        this.life = 18;
        this.maxLife = 18;
        this.length = 28;
        this.pullSpeed = 2.4;
        this.orbitSpeed = 0.04;
        this.spinSpeed = 0.28;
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
        const cy = this.ty + Math.sin(this.orbitAngle) * (this.radius * 0.45);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, this.length * 0.6);
        g.addColorStop(0, `rgba(255,255,255,${alpha * 0.9})`);
        g.addColorStop(0.35, `rgba(0,220,255,${alpha * 0.75})`);
        g.addColorStop(0.7, `rgba(0,255,140,${alpha * 0.45})`);
        g.addColorStop(1, 'rgba(0,200,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, this.length * 0.35, this.length * 0.12, this.selfRotAngle, 0, TAU);
        ctx.fill();
        ctx.restore();
    }
}

export class CounterGatherFX {
    constructor(screenX, screenY, fxScale = 1) {
        this.x = screenX;
        this.y = screenY;
        this.fx = fxScale;
        this.elapsed = 0;
        this.duration = 250;
        this.prisms = [];
        for (let i = 0; i < 3; i++) {
            this.prisms.push(new MiniPrism(screenX, screenY, (i / 3) * TAU, 42 * fxScale));
        }
        this.ringLife = 1;
    }

    tick(dtMs) {
        this.elapsed += dtMs;
        this.ringLife = Math.max(0, 1 - this.elapsed / this.duration);
        this.prisms.forEach(p => p.update());
        this.prisms = this.prisms.filter(p => p.life > 0);
    }

    get done() {
        return this.elapsed >= this.duration && this.prisms.length === 0;
    }

    draw(ctx) {
        const alpha = this.ringLife;
        if (alpha > 0) {
            const r = 22 * this.fx * (1 + (1 - alpha) * 0.3);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
            g.addColorStop(0, `rgba(180,255,255,${alpha * 0.55})`);
            g.addColorStop(0.5, `rgba(0,220,255,${alpha * 0.28})`);
            g.addColorStop(1, 'rgba(0,180,255,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(this.x, this.y, r, 0, TAU);
            ctx.fill();
            ctx.restore();
        }
        this.prisms.forEach(p => p.draw(ctx));
    }
}
