/**
 * 反擊蓄氣粒子 — 參考出鬥技但更克制；支援 cyan / red 主題
 */

const TAU = Math.PI * 2;

const THEMES = {
    cyan: {
        prism: ['rgba(255,255,255,', 'rgba(0,220,255,', 'rgba(0,255,140,', 'rgba(0,200,255,0)'],
        ring: ['rgba(180,255,255,', 'rgba(0,220,255,', 'rgba(0,180,255,0)'],
    },
    red: {
        prism: ['rgba(255,255,255,', 'rgba(255,80,60,', 'rgba(255,30,30,', 'rgba(255,60,0,0)'],
        ring: ['rgba(255,200,180,', 'rgba(255,60,40,', 'rgba(255,30,0,0)'],
    },
};

class MiniPrism {
    constructor(tx, ty, orbitAngle, startRadius, theme = 'cyan', fxScale = 1) {
        this.tx = tx;
        this.ty = ty;
        this.orbitAngle = orbitAngle;
        this.radius = startRadius;
        this.selfRotAngle = Math.random() * TAU;
        this.life = 18;
        this.maxLife = 18;
        this.length = 28 * fxScale;
        this.pullSpeed = 2.4;
        this.orbitSpeed = 0.04;
        this.spinSpeed = 0.28;
        this.theme = THEMES[theme] || THEMES.cyan;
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
        const t = this.theme.prism;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, this.length * 0.6);
        g.addColorStop(0, `${t[0]}${alpha * 0.9})`);
        g.addColorStop(0.35, `${t[1]}${alpha * 0.75})`);
        g.addColorStop(0.7, `${t[2]}${alpha * 0.45})`);
        g.addColorStop(1, t[3]);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, this.length * 0.35, this.length * 0.12, this.selfRotAngle, 0, TAU);
        ctx.fill();
        ctx.restore();
    }
}

export class CounterGatherFX {
    constructor(screenX, screenY, fxScale = 1, options = {}) {
        this.x = screenX;
        this.y = screenY;
        const lv = Math.max(1, options.level ?? 1);
        const theme = options.theme === 'red' ? 'red' : 'cyan';
        this.fx = fxScale * (1 + (lv - 1) * 0.12);
        this.theme = theme;
        this.elapsed = 0;
        const durMult = options.durationMult ?? 1;
        this.duration = Math.ceil((250 + Math.min(lv, 10) * 15) * durMult);
        this.prisms = [];
        const prismCount = 3 + Math.floor(lv / 2);
        for (let i = 0; i < prismCount; i++) {
            this.prisms.push(new MiniPrism(
                screenX, screenY, (i / prismCount) * TAU, 42 * this.fx, theme, this.fx
            ));
        }
        this.ringLife = 1;
        this.ringColors = THEMES[theme]?.ring || THEMES.cyan.ring;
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
            const rc = this.ringColors;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
            g.addColorStop(0, `${rc[0]}${alpha * 0.55})`);
            g.addColorStop(0.5, `${rc[1]}${alpha * 0.28})`);
            g.addColorStop(1, rc[2]);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(this.x, this.y, r, 0, TAU);
            ctx.fill();
            ctx.restore();
        }
        this.prisms.forEach(p => p.draw(ctx));
    }
}
