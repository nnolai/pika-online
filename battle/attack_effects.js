
class AttackEffects {
    constructor(ctx, canvas) {
        this.ctx = ctx;
        this.canvas = canvas;
        this.particles = [];
        this.damageTexts = [];
        this.screenShake = 0;
        this.lootGlows = [];
        this.lootStars = [];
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

    // --- 閃避 / MISS 文字 ---
    _createMissText(x, y) {
        return {
            x, y,
            life: 1.0,
            vy: -4,
            type: 'missText'
        };
    }

    // --- 閃避殘影線 ---
    _createDodgeTrail(x, y) {
        return {
            x, y,
            life: 1.0,
            angle: (Math.random() - 0.5) * 0.6,
            offset: (Math.random() > 0.5 ? 1 : -1) * (40 + Math.random() * 30),
            type: 'dodgeTrail'
        };
    }

    // --- 狀態 / 標籤文字（Critical、Counter）---
    _createLabelText(x, y, text, color = '#FFB300', fontSize = 36) {
        return {
            x, y,
            text,
            color,
            fontSize,
            life: 1.0,
            vy: -4.5,
            type: 'labelText',
        };
    }

    handleLabelText(x, y, text, opts = {}) {
        const color = opts.color || '#FFB300';
        const fontSize = opts.fontSize || 36;
        this.damageTexts.push(this._createLabelText(x, y - 70, text, color, fontSize));
    }

    handleCritAttack(x, y, amount) {
        this.handleAttack(x, y, amount);
        this.screenShake = 22;
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2 + Math.random() * 0.2;
            const len = 50 + Math.random() * 40;
            this.particles.push({
                x, y,
                life: 1.0,
                angle,
                length: len,
                type: 'critRay',
            });
        }
        for (let i = 0; i < 12; i++) {
            const p = this._createSpark(x, y);
            p.color = Math.random() > 0.4 ? '#FFB300' : '#FF6600';
            p.vx *= 1.4;
            p.vy *= 1.4;
            this.particles.push(p);
        }
    }

    handleAttack(x, y, amount) {
        this.screenShake = 15;
        this.damageTexts.push(this._createDamageText(x, y - 50, amount));
        this.particles.push(this._createSlashLine(x, y));
        for (let i = 0; i < 20; i++) this.particles.push(this._createSpark(x, y));
    }

    handleHeal(x, y, amount) {
        this.damageTexts.push({
            x, y: y - 50,
            amount,
            life: 1.0,
            vy: -5,
            type: 'healText',
        });
        for (let i = 0; i < 8; i++) {
            const p = this._createSpark(x, y);
            p.color = Math.random() > 0.5 ? '#88ffaa' : '#ccffdd';
            p.vx *= 0.5;
            p.vy *= 0.5;
            this.particles.push(p);
        }
    }

    /** 技能爆點：只跳傷害數字，唔加斬擊／火花 */
    handleDamageNumber(x, y, amount) {
        this.screenShake = 4;
        this.damageTexts.push(this._createDamageText(x, y - 50, amount));
    }

    handleMiss(x, y) {
        this.screenShake = 4;
        this.damageTexts.push(this._createMissText(x, y - 50));
        for (let i = 0; i < 3; i++) this.particles.push(this._createDodgeTrail(x, y));
        for (let i = 0; i < 8; i++) {
            const p = this._createSpark(x, y);
            p.color = '#88ccff';
            p.vx *= 0.6;
            p.vy *= 0.6;
            this.particles.push(p);
        }
    }

    /** 閃擊姿態成功閃避：灰色人物形殘影 */
    handleDodgeGhost(x, y, opts = {}) {
        const w = opts.w || 28;
        const h = opts.h || 48;
        this.particles.push({
            x, y: y - h * 0.35,
            w, h,
            life: 1.0,
            type: 'dodgeGhost',
        });
        for (let i = 0; i < 2; i++) {
            const trail = this._createDodgeTrail(x + (Math.random() - 0.5) * 18, y - 10);
            trail.life = 0.85;
            this.particles.push(trail);
        }
    }

    _parabolicPoint(fromX, fromY, toX, toY, t, arcHeight) {
        const ease = t * (2 - t);
        const cx = fromX + (toX - fromX) * 0.5;
        const cy = Math.min(fromY, toY) - arcHeight;
        const u = 1 - ease;
        return {
            x: u * u * fromX + 2 * u * ease * cx + ease * ease * toX,
            y: u * u * fromY + 2 * u * ease * cy + ease * ease * toY,
        };
    }

    _drawLootStar(ctx, x, y, size, rotation, life, hueShift) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);

        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 3.2);
        glow.addColorStop(0, `hsla(${48 + hueShift * 24}, 100%, 88%, ${0.95 * life})`);
        glow.addColorStop(0.35, `hsla(${44 + hueShift * 20}, 100%, 72%, ${0.55 * life})`);
        glow.addColorStop(1, 'rgba(255, 210, 80, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, size * 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `hsla(${50 + hueShift * 18}, 100%, 93%, ${life})`;
        ctx.beginPath();
        const spikes = 4;
        const outer = size;
        const inner = size * 0.32;
        for (let i = 0; i < spikes * 2; i++) {
            const r = i % 2 === 0 ? outer : inner;
            const a = (Math.PI / spikes) * i - Math.PI / 2;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * life})`;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    /** 敵人死亡掉落：3–5 粒發光細星沿拋物線飛向主人 */
    playLootDrop(fromX, fromY, toX, toY, _itemId) {
        return new Promise(resolve => {
            const count = 3 + Math.floor(Math.random() * 3);
            const spawnDelay = 90;
            const flyDuration = 500;
            const now = performance.now();

            for (let i = 0; i < count; i++) {
                const scatter = 10;
                this.lootStars.push({
                    fromX: fromX + (Math.random() - 0.5) * scatter,
                    fromY: fromY + (Math.random() - 0.5) * scatter,
                    toX: toX + (Math.random() - 0.5) * 6,
                    toY: toY + (Math.random() - 0.5) * 6,
                    spawnAt: now + spawnDelay + i * 42,
                    flyDuration: flyDuration + i * 28,
                    arcHeight: 48 + Math.random() * 38,
                    size: 3.2 + Math.random() * 2.2,
                    rotation: Math.random() * Math.PI * 2,
                    rotSpeed: (Math.random() - 0.5) * 0.18,
                    hueShift: Math.random(),
                });
            }

            const totalMs = spawnDelay + (count - 1) * 42 + flyDuration + (count - 1) * 28 + 60;
            setTimeout(resolve, totalMs);
        });
    }

    update() {
        const now = performance.now();

        // Update loot stars
        this.lootStars = this.lootStars.filter(s => {
            if (now < s.spawnAt) return true;
            s.rotation += s.rotSpeed;
            const t = (now - s.spawnAt) / s.flyDuration;
            return t < 1;
        });

        // Update loot glow
        this.lootGlows = this.lootGlows.filter(g => {
            g.x += g.vx;
            g.y += g.vy;
            g.vx *= 0.92;
            g.vy *= 0.92;
            g.life -= 0.06;
            return g.life > 0;
        });

        // Update particles
        this.particles = this.particles.filter(p => {
            if (p.type === 'spark') {
                p.x += p.vx; p.y += p.vy;
                p.vx *= 0.85; p.vy *= 0.85;
                p.life -= 0.04;
            } else if (p.type === 'slashLine') {
                p.life -= 0.15;
            } else if (p.type === 'dodgeTrail') {
                p.life -= 0.12;
            } else if (p.type === 'dodgeGhost') {
                p.life -= 0.055;
            } else if (p.type === 'critRay') {
                p.life -= 0.18;
            }
            return p.life > 0;
        });

        // Update damage texts
        this.damageTexts = this.damageTexts.filter(d => {
            d.y += d.vy;
            d.vy += (d.type === 'missText' || d.type === 'labelText') ? 0.15 : 0.4;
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

        // Draw loot stars (glowing parabolic particles)
        const starNow = performance.now();
        this.lootStars.forEach(s => {
            if (starNow < s.spawnAt) return;
            const tRaw = Math.min(1, (starNow - s.spawnAt) / s.flyDuration);
            const pos = this._parabolicPoint(s.fromX, s.fromY, s.toX, s.toY, tRaw, s.arcHeight);
            const life = 1 - tRaw * 0.4;
            const size = s.size * (1 - tRaw * 0.15);
            this._drawLootStar(ctx, pos.x, pos.y, size, s.rotation, life, s.hueShift);
        });

        // Draw loot glow
        this.lootGlows.forEach(g => {
            ctx.globalAlpha = g.life * 0.85;
            const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 18);
            grad.addColorStop(0, 'rgba(255, 230, 120, 0.95)');
            grad.addColorStop(0.5, 'rgba(255, 200, 60, 0.45)');
            grad.addColorStop(1, 'rgba(255, 180, 40, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(g.x, g.y, 18, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1.0;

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
            } else if (p.type === 'critRay') {
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                const grad = ctx.createLinearGradient(0, 0, p.length, 0);
                grad.addColorStop(0, 'rgba(255,180,0,0)');
                grad.addColorStop(0.4, `rgba(255,220,80,${p.life * 0.9})`);
                grad.addColorStop(1, 'rgba(255,100,0,0)');
                ctx.strokeStyle = grad;
                ctx.lineWidth = 4;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(p.length, 0);
                ctx.stroke();
                ctx.restore();
            } else if (p.type === 'dodgeTrail') {
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                ctx.strokeStyle = `rgba(160, 220, 255, ${p.life * 0.85})`;
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(-p.offset * p.life, 0);
                ctx.lineTo(p.offset * p.life, 0);
                ctx.stroke();
                ctx.restore();
            } else if (p.type === 'dodgeGhost') {
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.fillStyle = `rgba(120, 120, 128, ${p.life * 0.45})`;
                ctx.strokeStyle = `rgba(90, 90, 98, ${p.life * 0.55})`;
                ctx.lineWidth = 2;
                // 簡易人物輪廓：頭 + 身
                const hw = (p.w || 28) * 0.5;
                const hh = (p.h || 48) * 0.5;
                ctx.beginPath();
                ctx.ellipse(0, -hh * 0.55, hw * 0.38, hw * 0.42, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(-hw * 0.55, -hh * 0.15);
                ctx.quadraticCurveTo(0, -hh * 0.35, hw * 0.55, -hh * 0.15);
                ctx.lineTo(hw * 0.48, hh * 0.85);
                ctx.quadraticCurveTo(0, hh * 1.05, -hw * 0.48, hh * 0.85);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }
        });
        ctx.globalAlpha = 1.0;

        // Draw damage / heal / label texts
        // 傷害數字：斧砍同款字體 + 紅字描邊（+HP/+MP 維持原樣）
        const damageFont = 'bold 32px Segoe UI, Microsoft JhengHei, sans-serif';
        this.damageTexts.forEach(d => {
            if (d.type === 'missText') {
                ctx.fillStyle = `rgba(200, 230, 255, ${d.life})`;
                ctx.font = "bold 36px Arial";
                ctx.textAlign = "center";
                ctx.fillText("MISS", d.x, d.y);
            } else if (d.type === 'labelText') {
                const hex = d.color || '#FFB300';
                const r = parseInt(hex.slice(1, 3), 16);
                const g = parseInt(hex.slice(3, 5), 16);
                const b = parseInt(hex.slice(5, 7), 16);
                ctx.fillStyle = `rgba(${r},${g},${b},${d.life})`;
                ctx.font = `bold ${d.fontSize || 36}px Arial`;
                ctx.textAlign = "center";
                ctx.fillText(d.text, d.x, d.y);
            } else if (d.type === 'healText') {
                ctx.fillStyle = `rgba(68, 255, 136, ${d.life})`;
                ctx.font = "bold 40px Arial";
                ctx.textAlign = "center";
                ctx.fillText("+" + d.amount, d.x, d.y);
            } else {
                ctx.save();
                ctx.globalAlpha = Math.max(0, d.life);
                ctx.font = damageFont;
                ctx.textAlign = "center";
                ctx.fillStyle = '#ff3333';
                ctx.strokeStyle = 'rgba(0,0,0,0.55)';
                ctx.lineWidth = 4;
                const text = "-" + d.amount;
                ctx.strokeText(text, d.x, d.y);
                ctx.fillText(text, d.x, d.y);
                ctx.restore();
            }
        });

        ctx.restore();
    }
}

export { AttackEffects };
