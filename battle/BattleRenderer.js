// battle/BattleRenderer.js
// v43.1: 🐞【最終 Bug 修正】根據單位陣營 (side) 動態決定是否鏡像

import { PetRenderer, resolvePetSkin } from '../pet/pet_renderer.js';
import { MonsterDB } from './MonsterDB.js';
import { ensureWitchSprites, drawWitchAnim } from '../character/witch_sprite.js';

export class BattleRenderer {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.petRenderer = new PetRenderer();
        this.flashes = [];
        
        this.heroSprites = {};
        this.skinMap = { 0: "model/", 1: "model2/", 2: "model3/", 3: "model4/" };
        this.heroFrame = 0;
        this.lastIdleFrameTime = 0;
        this.lastRunFrameTime = 0;

        this.mapImg = window.mapImg;
        this.map004_bg = null;
    }

    drawHero(u, sx, animType = 'IDLE', flipX = false) {
        const animParams = {
            IDLE: {
                fW: 182, fH: 273, startX: 24, startY: 11, gap: 47,
                frameCount: 8, animSpeed: 130, file: 'player_idle.png'
            },
            RUN: {
                fW: 182, fH: 273, startX: 24, startY: 11, gap: 47,
                frameCount: 8, animSpeed: 25, file: 'player_move.png'
            }
        };

        const params = animParams[animType];
        if (!params) return;

        const basePath = this.skinMap[u.skin] || "model/";
        const spriteFile = params.file;
        const spriteSrc = `${basePath}${spriteFile}`;

        if (!this.heroSprites[spriteSrc]) {
            this.heroSprites[spriteSrc] = new Image();
            this.heroSprites[spriteSrc].src = spriteSrc;
        }

        const img = this.heroSprites[spriteSrc];
        if (img && img.complete && img.naturalWidth > 0) {
            const now = Date.now();
            const animTimer = animType === 'RUN' ? 'lastRunFrameTime' : 'lastIdleFrameTime';
            const frameCounter = animType === 'RUN' ? 'runFrame' : 'idleFrame';

            if (now - (this[animTimer] || 0) > params.animSpeed) {
                u[frameCounter] = ((u[frameCounter] || 0) + 1) % params.frameCount;
                this[animTimer] = now;
            }
            const currentFrame = u[frameCounter] || 0;

            const srcX = params.startX + (currentFrame * (params.fW + params.gap));
            const srcY = params.startY;
            
            const scale = 0.22;
            const dW = params.fW * scale;
            const dH = params.fH * scale;
            
            this.ctx.save();
            this.ctx.globalAlpha = 1.0;

            const centerX = u.x + sx;
            const drawY = u.y - dH + 5;

            this.ctx.translate(centerX, 0);
            if (flipX) {
                this.ctx.scale(-1, 1);
            }
            
            this.ctx.drawImage(img, srcX, srcY, params.fW, params.fH, -dW / 2, drawY, dW, dH);
            
            this.ctx.restore();
        }
    }

    render(units, gameState, attackEffects) {
        const { ctx, canvas } = this;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        this.drawDynamicBackground();
        
        ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        const isDecision = (gameState.phase === 'decision' || gameState.phase === 'select_target' || gameState.phase === 'select_position');
        if (isDecision) {
            this.drawCountdown(gameState.countdown);
        }

        units.forEach(u => {
            if (u.alive) this.drawUnit(u);
        });

        if (gameState.phase === 'select_position') {
            this.drawPositionGrid(gameState.availableSlots);
        }

        attackEffects.draw();
    }

    drawPositionGrid(availableSlots = []) {
        const { ctx } = this;
        const now = Date.now();
        const alpha = 0.5 + Math.sin(now / 200) * 0.25;
        const angle = (now / 400) % (Math.PI * 2);

        availableSlots.forEach(slot => {
            const { pos } = slot;
            ctx.save();
            ctx.translate(pos.x, pos.y);
            ctx.rotate(angle);

            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 220, 100, ${alpha * 0.7})`;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(0, 0, 14, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`;
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 235, 150, ${alpha * 0.3})`;
            ctx.lineWidth = 1;
            ctx.setLineDash([]);
            ctx.stroke();

            ctx.restore();
        });
    }

    drawDynamicBackground() {
        const { ctx, canvas } = this;
        const snap = window.battleSceneSnapshot;
        if (snap) {
            ctx.drawImage(snap, 0, 0, canvas.width, canvas.height);
            return;
        }

        const p = window.player;
        if (!p) {
             ctx.fillStyle = "#1a1a1a";
             ctx.fillRect(0, 0, canvas.width, canvas.height);
             return;
        }
        
        const mapCfg = window.currentMapConfig;

        if (mapCfg && mapCfg.mapId === "map004") {
            if (!this.map004_bg) {
                this.map004_bg = new Image();
                this.map004_bg.src = 'images/map004_bg.png';
            }

            if (this.map004_bg && this.map004_bg.complete && this.map004_bg.naturalWidth > 0) {
                const cw = canvas.width, ch = canvas.height;
                const realX = p.pixelX;
                const realY = p.pixelY;
                let sx = Math.max(0, Math.min(realX - (cw / 2), this.map004_bg.width - cw));
                let sy = Math.max(0, Math.min(realY - (ch / 2), this.map004_bg.height - ch));
                ctx.drawImage(this.map004_bg, sx, sy, cw, ch, 0, 0, cw, ch);
            } else {
                ctx.fillStyle = "#050c04";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
        } else {
            if (this.mapImg && this.mapImg.complete) {
                const cw = canvas.width, ch = canvas.height;
                const CURRENT_GRID = window.GRID_SIZE || (2048 / 50);
                const realX = p.gridX * CURRENT_GRID + (CURRENT_GRID / 2);
                const realY = p.gridY * CURRENT_GRID + (CURRENT_GRID / 2);
                let sx = Math.max(0, Math.min(realX - (cw / 2), 2048 - cw));
                let sy = Math.max(0, Math.min(realY - (ch / 2), 2048 - ch));
                ctx.drawImage(this.mapImg, sx, sy, cw, ch, 0, 0, cw, ch);
            } else {
                ctx.fillStyle = "#1a1a1a";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
        }
    }

    drawCountdown(countdown) {
        const { ctx, canvas } = this;
        const x = canvas.width / 2;
        const y = canvas.height / 2 - 20;

        ctx.save();
        
        let pulseScale = 1.0;
        if (countdown <= 5) {
            pulseScale = 1.0 + Math.sin(Date.now() / 100) * 0.08;
            ctx.translate(x, y);
            ctx.scale(pulseScale, pulseScale);
            ctx.translate(-x, -y);
        }

        ctx.font = "bold 82px 'Impact', Arial Black, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        ctx.fillText(countdown, x + 4, y + 4);

        ctx.lineWidth = 6;
        ctx.strokeStyle = countdown <= 5 ? "#5c0e0e" : "#4a3018";
        ctx.strokeText(countdown, x, y);

        ctx.lineWidth = 2;
        ctx.strokeStyle = countdown <= 5 ? "#ffa8a8" : "#cca93a";
        ctx.strokeText(countdown, x, y);

        ctx.fillStyle = countdown <= 5 ? "rgba(255, 78, 78, 0.95)" : "rgba(245, 222, 179, 0.85)";
        ctx.fillText(countdown, x, y);

        ctx.restore();
    }

    drawUnit(u) {
        const { ctx } = this;
        let sx = (u.shake > 0 ? (Math.random() * 6 - 3) : 0) + (u.knockback || 0);
        if (u.shake > 0) u.shake--;
        if (u.evadeShift > 0) {
            sx += (u.evadeDir || 1) * u.evadeShift;
            u.evadeShift -= 1.2;
            if (u.evadeShift < 0) u.evadeShift = 0;
        }

        ctx.fillStyle = u.isHero ? "rgba(33,150,243,0.35)" : "rgba(255,0,0,0.25)";
        ctx.beginPath();
        ctx.ellipse(u.x + sx, u.y, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (u.isHero) {
            const animType = (u.isFleeing || u.moving) ? 'RUN' : 'IDLE';
            const flip = u.isFleeing;
            this.drawHero(u, sx, animType, flip);
        } else if (u.usePlayerModel || u.monsterKey === 'witch_mystery') {
            ctx.save();
            ctx.translate(u.x + sx, u.y);
            const shouldFlip = (u.side === 'red');
            const animType = (u.isFleeing || u.moving) ? 'RUN' : (u.isAttacking ? 'ATTACK' : 'IDLE');
            const renderScale = Math.max(0.3, Math.min(2.5, Number(u.renderScale) || 1));
            ensureWitchSprites(u.playerModelTint || 'cyan');
            if (!drawWitchAnim(ctx, animType, 0.5 * renderScale, shouldFlip)) {
                ctx.fillStyle = '#485868';
                ctx.fillRect(-20, -50, 40, 50);
            }
            ctx.restore();
        } else {
            ctx.save();
            ctx.translate(u.x + sx, u.y);
            const shouldFlip = (u.side === 'red'); // ❤️【v43.1 鏡像修正】只有紅隊單位需要鏡像
            const petSkin = resolvePetSkin(u.monsterKey || (u.pet_id ? `monster_${String(u.pet_id).padStart(3, '0')}` : null), MonsterDB);
            const tintOpts = u.monsterKey ? { monsterKey: u.monsterKey, monsterDb: MonsterDB } : {};
            const renderScale = Math.max(0.3, Math.min(2.5, Number(u.renderScale) || 1));
            this.petRenderer.draw(this.ctx, petSkin, u.moving ? 'RUN' : 'IDLE', 0.5 * renderScale, shouldFlip, 1, tintOpts);
            ctx.restore();
        }

        if (u.isDefending) {
            this.drawDefenseShield(u, sx);
        }

        this.drawHPBar(u, sx);
    }

    drawDefenseShield(u, sx) {
        const { ctx } = this;
        const shieldX = u.x + sx + (u.side === 'blue' ? 18 : -18);
        const shieldY = u.y - 30;
        const scale = 1 + Math.sin(Date.now() / 250) * 0.08;

        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.translate(shieldX, shieldY);
        ctx.scale(scale, scale);

        const gradient = ctx.createLinearGradient(-10, -12, 10, 15);
        gradient.addColorStop(0, '#64b5f6');
        gradient.addColorStop(0.5, '#1e88e5');
        gradient.addColorStop(1, '#0d47a1');

        ctx.fillStyle = gradient;
        ctx.strokeStyle = '#e3f2fd';
        ctx.lineWidth = 1.5;

        ctx.shadowColor = 'rgba(33, 150, 243, 0.8)';
        ctx.shadowBlur = 8;

        ctx.beginPath();
        ctx.moveTo(0 - 9, 0 - 11);
        ctx.lineTo(0 + 9, 0 - 11);
        ctx.lineTo(0 + 9, 0 + 6);
        ctx.quadraticCurveTo(0, 0 + 13, 0 - 9, 0 + 6);
        ctx.closePath();
        
        ctx.fill();
        
        ctx.shadowBlur = 0;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0 - 5, 0 - 8);
        ctx.lineTo(0 + 5, 0 - 8);
        ctx.lineTo(0 + 5, 0 + 3);
        ctx.quadraticCurveTo(0, 0 + 8, 0 - 5, 0 + 3);
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
    }

    drawHPBar(u, sx) {
        const { ctx } = this;
        const bx = u.x - 15 + sx;
        const by = u.y - 60;
        const bw = 30;
        const bh = 6;

        ctx.fillStyle = "#111";
        ctx.fillRect(bx - 1.5, by - 0.5, bw + 3, bh + 2.5);

        ctx.strokeStyle = "#cca93a";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx - 0.5, by - 0.5, bw + 1, bh + 1);

        ctx.fillStyle = "#2d1f10"; 
        ctx.fillRect(bx, by, bw, bh);

        const hpPercent = Math.max(0, u.curHp / u.maxHp);
        
        if (hpPercent > 0) {
            let colorStart, colorEnd;
            if (hpPercent > 0.5) {
                colorStart = "#81c784";
                colorEnd = "#2e7d32";
            } else if (hpPercent > 0.2) {
                colorStart = "#fff176";
                colorEnd = "#f57f17";
            } else {
                colorStart = "#e57373";
                colorEnd = "#c62828";
            }

            const hpGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
            hpGrad.addColorStop(0, colorStart);
            hpGrad.addColorStop(1, colorEnd);

            ctx.fillStyle = hpGrad;
            ctx.fillRect(bx, by, bw * hpPercent, bh);

            ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
            ctx.fillRect(bx, by, bw * hpPercent, 1.5);
        }
    }
}