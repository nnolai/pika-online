
class AttackEffects {
    constructor(ctx, canvas) {
        this.ctx = ctx;
        this.canvas = canvas;
        this.particles = [];
        this.damageTexts = [];
        this.screenShake = 0;
    }

    // --- 粒子類別 (擊中火花) ---
    _createSpark(x, y) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 12 + 4;
        return {
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1.0,
            color: Math.random() > 0.5 ? '#FFD700' : '#FFFFFF',
            type: 'spark'
        };
    }

    // --- 傷害數字類別 ---
    _createDamageText(x, y, amount) {
        return {
            x, y,
            amount,
            life: 1.0,
            vy: -5,
            type: 'damageText'
        };
    }

    // --- 升級版斬擊效果 ---
    _createSlashLine(x, y) {
        return {
            x, y,
            life: 1.0,
            angle: Math.random() * Math.PI * 2,
            length: Math.random() * 80 + 60,
            type: 'slashLine'
        };
    }

    handleAttack(x, y, amount) {
        this.screenShake = 15;
        this.damageTexts.push(this._createDamageText(x, y - 50, amount));
        this.particles.push(this._createSlashLine(x, y));
        for (let i = 0; i < 20; i++) this.particles.push(this._createSpark(x, y));
    }

    update() {
        // Update particles
        this.particles = this.particles.filter(p => {
            if (p.type === 'spark') {
                p.x += p.vx; p.y += p.vy;
                p.vx *= 0.85; p.vy *= 0.85;
                p.life -= 0.04;
            } else if (p.type === 'slashLine') {
                p.life -= 0.15;
            }
            return p.life > 0;
        });

        // Update damage texts
        this.damageTexts = this.damageTexts.filter(d => {
            d.y += d.vy;
            d.vy += 0.4;
            d.life -= 0.02;
            return d.life > 0;
        });

        if (this.screenShake > 0) {
            this.screenShake *= 0.8;
        }
    }

    draw() {
        const ctx = this.ctx;
        
        let ox = (Math.random() - 0.5) * this.screenShake;
        let oy = (Math.random() - 0.5) * this.screenShake;

        ctx.save();
        ctx.translate(ox, oy);

        // Draw particles
        this.particles.forEach(p => {
            ctx.globalAlpha = p.life;
            if (p.type === 'spark') {
                ctx.strokeStyle = p.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x + p.vx, p.y + p.vy);
                ctx.stroke();
            } else if (p.type === 'slashLine') {
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                
                const gradient = ctx.createLinearGradient(-p.length/2, 0, p.length/2, 0);
                gradient.addColorStop(0, `rgba(200, 230, 255, 0)`);
                gradient.addColorStop(0.5, `rgba(255, 255, 255, ${p.life})`);
                gradient.addColorStop(1, `rgba(200, 230, 255, 0)`);
                
                ctx.strokeStyle = gradient;
                ctx.lineWidth = 6;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(-p.length/2, 0);
                ctx.lineTo(p.length/2, 0);
                ctx.stroke();
                
                ctx.strokeStyle = `rgba(255, 255, 255, ${p.life * 0.8})`;
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            }
        });
        ctx.globalAlpha = 1.0;

        // Draw damage texts
        this.damageTexts.forEach(d => {
            ctx.fillStyle = `rgba(255, 50, 50, ${d.life})`;
            ctx.font = "bold 40px Arial";
            ctx.textAlign = "center";
            ctx.fillText("-" + d.amount, d.x, d.y);
        });

        ctx.restore();
    }
}

export { AttackEffects };
