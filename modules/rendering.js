import { CAMERA, HERO_SCALE, npcs, GRID_SIZE, WORLD_SIZE, MOVE_DURATION } from './config.js';
import { player } from './player.js';
import { allPlayers, myId } from './network.js';
import { processedSprites, map006Img } from './mode7.js';
import { heroConfig as cfg } from '../model/player_move.js';
import { PetRenderer } from '../pet/pet_renderer.js';

const canvas = document.getElementById('gCanvas');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const petRenderer = new PetRenderer();
let portalParticles = [];
const NUM_PORTAL_PARTICLES = 70;

export function forceFrame() {
    renderLoop(performance.now());
}

function initPortalParticles() {
    portalParticles = [];
    for (let i = 0; i < NUM_PORTAL_PARTICLES; i++) {
        portalParticles.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0 });
    }
}
initPortalParticles();

function drawMode7Map(camX, camY) {
    let skyGradient = ctx.createLinearGradient(0, 0, 0, CAMERA.horizon);
    skyGradient.addColorStop(0, "#1a2a3a");
    skyGradient.addColorStop(1, "#2c4438");
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, W, CAMERA.horizon);
    ctx.fillStyle = "#3e6643";
    ctx.fillRect(0, CAMERA.horizon, W, H - CAMERA.horizon);
    ctx.imageSmoothingEnabled = false;
    for (let screenY = CAMERA.horizon; screenY < H; screenY++) {
        let distance = (CAMERA.z * CAMERA.fov) / (screenY - CAMERA.horizon);
        let worldY = camY - distance;
        if (worldY < 0 || worldY >= WORLD_SIZE) continue;
        let scale = (CAMERA.fov / distance) * 2.0;
        ctx.save();
        ctx.setTransform(scale, 0, 0, 1, W / 2, screenY);
        if (map006Img.complete) {
            ctx.drawImage(map006Img, 0, worldY, WORLD_SIZE, 1, -camX, 0, WORLD_SIZE, 1);
        }
        ctx.restore();
    }
}

function drawP(targetCtx, face, view, lastMoveTime, name, moving, col, msg, mt, sId, dW, dH, alpha = 1.0) {
    let now = Date.now();
    let curV = moving ? view : ((now - lastMoveTime > 500) ? "idle" : view);
    if (!curV) curV = 'front';
    
    const img = (window.allSkinAssets[sId] || window.allSkinAssets[0])[curV];
    if (!img || !img.complete) return;

    let f = Math.floor(now / 150) % cfg.frameData.totalFrames;
    const r = cfg.getFrameRect(f);

    targetCtx.save();
    targetCtx.globalAlpha = alpha; // 應用透明度
    if ((curV === "side" || curV === "idle") && face === -1) targetCtx.scale(-1, 1);
    targetCtx.drawImage(img, r.x, r.y, r.width, r.height, -dW / 2, -dH, dW, dH);
    targetCtx.restore();

    if (name) {
        targetCtx.fillStyle = col;
        targetCtx.font = "bold 11px Arial";
        targetCtx.textAlign = "center";
        targetCtx.fillText(name, 0, -dH - 10);
    }

    if (msg && now - mt < 4000) {
        targetCtx.font = "bold 12px sans-serif";
        let tw = targetCtx.measureText(msg).width;
        let bw = tw + 16, bh = 22;
        let bx = -tw / 2 - 8, by = -dH - 22;
        targetCtx.fillStyle = "rgba(255,255,255,0.95)";
        targetCtx.strokeStyle = "#3e2723";
        targetCtx.lineWidth = 1;
        targetCtx.beginPath();
        targetCtx.roundRect(bx, by, bw, bh, 5);
        targetCtx.fill();
        targetCtx.stroke();
        targetCtx.beginPath();
        targetCtx.moveTo(-5, by + bh);
        targetCtx.lineTo(0, by + bh + 6);
        targetCtx.lineTo(5, by + bh);
        targetCtx.fill();
        targetCtx.stroke();
        targetCtx.fillStyle = "#3e2723";
        targetCtx.textAlign = "center";
        targetCtx.fillText(msg, 0, by + 15);
    }
}

export function renderLoop(timestamp) {
    const posElement = document.getElementById('pos');
    if (posElement) posElement.innerText = `${player.gridX}, ${player.gridY}`;

    ctx.clearRect(0, 0, W, H);
    const now = timestamp || performance.now();
    const currentMapId = window.currentMapConfig ? window.currentMapConfig.mapId : null;
    const currentGridSize = currentMapId === 'map004' ? 32 : GRID_SIZE;

    // ==========================================
    // 🌌 3D Mode 7 視角地圖渲染段落
    // ==========================================
    if (currentMapId === "map003") {
        const camX = player.pixelX;
        const camY = player.pixelY + 540;
        drawMode7Map(camX, camY);

        let renderEntities = [];
        processedSprites.forEach(s => renderEntities.push({ type: 'building', data: s, worldX: s.bx, worldY: s.by, alpha: 1.0 })); 
        npcs.forEach(n => renderEntities.push({ type: 'npc', data: n, worldX: n.gx * currentGridSize + (currentGridSize / 2), worldY: n.gy * currentGridSize + (currentGridSize / 2), alpha: 1.0 })); 

        for (let id in allPlayers) {
            if (id === myId) continue;
            const p = allPlayers[id];
            const isSameMap = !p.currentMapId || p.currentMapId === currentMapId;
            if (!p || !isSameMap) continue;

            let renderX, renderY;
            const moveDuration = MOVE_DURATION; 
            let prog = 0;
            let currentEntityAlpha = 1.0; 

            if (p.isMoving && p.targetGridX !== undefined && p.localMoveStartTime) {
                prog = Math.min((now - p.localMoveStartTime) / moveDuration, 1);
            }
            
            renderX = (p.gridX * currentGridSize + (currentGridSize / 2)) + (p.targetGridX - p.gridX) * currentGridSize * prog;
            renderY = (p.gridY * currentGridSize + (currentGridSize / 2)) + (p.targetGridY - p.gridY) * currentGridSize * prog;
            
            renderEntities.push({ type: 'player', p: p, isMe: false, worldX: renderX, worldY: renderY, alpha: currentEntityAlpha }); 

            if (p.active_pet && p.active_pet.monster_id) {
                let otherPetX = renderX - (p.face === -1 ? -12 : 12);
                let otherPetY = renderY + 8;
                renderEntities.push({ type: 'other_pet', p: p, worldX: otherPetX, worldY: otherPetY, alpha: currentEntityAlpha }); 
            }
        }

        renderEntities.push({ type: 'player', p: player, isMe: true, worldX: player.pixelX, worldY: player.pixelY, alpha: 1.0 }); 

        if (player.active_pet && player.positionHistory.length > 1) {
            let petWorldX, petWorldY;
            const halfGrid = currentGridSize / 2;
            const petOriginPos = player.positionHistory[1];
            const petDestPos = player.positionHistory[0];
            let petOriginX = petOriginPos[0] * currentGridSize + halfGrid;
            let petOriginY = petOriginPos[1] * currentGridSize + halfGrid;
            if (player.isMoving && player.moveStartTime > 0) {
                const prog = Math.min((now - player.moveStartTime) / MOVE_DURATION, 1);
                const petDestX = petDestPos[0] * currentGridSize + halfGrid;
                const petDestY = petDestPos[1] * currentGridSize + halfGrid;
                petWorldX = petOriginX + (petDestX - petOriginX) * prog;
                petWorldY = petOriginY + (petDestY - petOriginY) * prog;
            } else { petWorldX = petOriginX; petWorldY = petOriginY; }
            renderEntities.push({ type: 'pet', worldX: petWorldX, worldY: petWorldY, player: player, alpha: 1.0 }); 
        } else if (player.active_pet && player.positionHistory.length > 0) {
            const petPos = player.positionHistory[0];
            renderEntities.push({ type: 'pet', worldX: petPos[0] * currentGridSize + (currentGridSize / 2), worldY: petPos[1] * currentGridSize + (currentGridSize / 2), player: player, alpha: 1.0 });
        }
        
        renderEntities.push({ type: 'portal', worldX: (48 * currentGridSize) + (currentGridSize / 2), worldY: (25 * currentGridSize) + (currentGridSize / 2), timestamp: now, alpha: 1.0 });
        renderEntities.sort((a, b) => a.worldY - b.worldY);

        renderEntities.forEach(ent => {
            const dist_from_cam = camY - ent.worldY;
            if (dist_from_cam <= 1) return;
            let scale = (CAMERA.fov / dist_from_cam) * 2.0;
            let screenX = W / 2 + (ent.worldX - camX) * scale;
            let screenY_bottom = CAMERA.horizon + (CAMERA.z * CAMERA.fov) / dist_from_cam;

            ctx.save();
            ctx.translate(screenX, screenY_bottom);
            ctx.scale(scale, scale);
            const dW = cfg.frameData.fW * HERO_SCALE;
            const dH = cfg.frameData.fH * HERO_SCALE;

            let currentEntityAlpha = ent.alpha || 1.0; 

            if (ent.type === 'building') {
                const sprite = ent.data;
                // ✨ 建築物透明度判斷 (修正邏輯)
                // 玩家在建築物前面 (player.pixelY < sprite.by)
                if (player.pixelY < sprite.by && 
                    player.pixelX >= sprite.bx - sprite.sw / 2 && 
                    player.pixelX <= sprite.bx + sprite.sw / 2) {
                    
                    const distance = sprite.by - player.pixelY; // 建築物 Y - 玩家 Y
                    if (distance < GRID_SIZE * 5) { 
                         currentEntityAlpha = 0.4; // 半透明
                    } else {
                         currentEntityAlpha = 0.0; // 完全透明 (消失)
                    }
                } else {
                    currentEntityAlpha = 1.0; // 玩家不在建築物前面，不透明
                }
                ctx.globalAlpha = currentEntityAlpha; 
                if (ctx.globalAlpha > 0) ctx.drawImage(ent.data.canvas, -ent.data.sw / 2, -ent.data.sh, ent.data.sw, ent.data.sh);
            
            } else if (ent.type === 'player') {
                drawP(ctx, ent.p.face, ent.p.currentView || ent.p.view, ent.p.lastMoveTime, ent.p.name || ent.p.char_name, ent.p.isMoving, ent.isMe ? "#00FF00" : "#FFFFFF", ent.p.msg, ent.p.msgTime, ent.p.skin_id || 0, dW, dH, ent.alpha);
            
            } else if (ent.type === 'pet' || ent.type === 'other_pet') {
                try {
                    const targetP = (ent.type === 'pet') ? (window.player || player) : ent.p;
                    if (targetP && targetP.active_pet) {
                        let mIdStr = String(targetP.active_pet.monster_id);
                        const monsterIdNumber = mIdStr.includes('_') ? parseInt(mIdStr.split('_')[1]) : parseInt(mIdStr);
                        if (!isNaN(monsterIdNumber)) {
                            petRenderer.draw(ctx, monsterIdNumber, targetP.isMoving ? 'RUN' : 'IDLE', HERO_SCALE * 3.0, (targetP.face === -1)); 
                            const pName = targetP.active_pet.name || targetP.active_pet.pet_name;
                            if (pName) { ctx.fillStyle = "rgba(255, 255, 0, 0.9)"; ctx.font = "bold 9px Arial"; ctx.textAlign = "center"; ctx.fillText(pName, 0, -70); }
                        }
                    }
                } catch (e) {}
            } else if (ent.type === 'npc') { 
                 drawP(ctx, 1, "idle", 0, ent.data.id, false, ent.data.color, ent.data.msg, ent.data.msgTime, 0, dW, dH, ent.alpha); 
            } else if (ent.type === 'portal') {
                ctx.globalAlpha = 0.7; const pulseRadius = (Math.sin(ent.timestamp / 500) * 5) + 20;
                const outerGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, pulseRadius);
                outerGradient.addColorStop(0, 'rgba(148, 0, 211, 0)'); outerGradient.addColorStop(0.8, 'rgba(148, 0, 211, 0.5)'); outerGradient.addColorStop(1, 'rgba(200, 100, 255, 0)');
                ctx.fillStyle = outerGradient; ctx.beginPath(); ctx.arc(0, 0, pulseRadius, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        });

    // ==========================================
    // 🧱 平面 2D 視角地圖渲染段落
    // ==========================================
    } else {
        const mapConfig = window.currentMapConfig;
        if (!mapConfig) return;
        
        ctx.fillStyle = mapConfig.theme.floor;
        ctx.fillRect(0, 0, W, H);
        
        const camX = Math.max(0, Math.min(player.pixelX - W / 2, (mapConfig.width * currentGridSize) - W));
        const camY = Math.max(0, Math.min(player.pixelY - H / 2, (mapConfig.height * currentGridSize) - H));
        ctx.save();
        ctx.translate(-camX, -camY);

        let renderList2D = [];
        for (let id in allPlayers) {
            const p = allPlayers[id];
            const isSameMap = !p.currentMapId || p.currentMapId === mapConfig.mapId;
            if (p && isSameMap) {
                 let renderX, renderY;
                 const moveDuration = MOVE_DURATION; 
                 let prog = 0;
                 let currentEntityAlpha = 1.0; 

                 if (p.isMoving && p.targetGridX !== undefined && p.localMoveStartTime) {
                     prog = Math.min((now - p.localMoveStartTime) / moveDuration, 1);
                 }
                 renderX = ((p.gridX || 0) * currentGridSize + (currentGridSize / 2)) + (p.targetGridX - (p.gridX || 0)) * currentGridSize * prog;
                 renderY = ((p.gridY || 0) * currentGridSize + (currentGridSize / 2)) + (p.targetGridY - (p.gridY || 0)) * currentGridSize * prog;

                 renderList2D.push({ type: 'player', p: p, x: renderX, y: renderY, alpha: currentEntityAlpha }); 
                 if (p.active_pet && p.active_pet.monster_id) {
                     renderList2D.push({ type: 'other_pet', p: p, x: renderX - (p.face === -1 ? -14 : 14), y: renderY + 6, alpha: currentEntityAlpha }); 
                 }
            }
        }
        renderList2D.push({ type: 'player', p: player, isMe: true, x: player.pixelX, y: player.pixelY, alpha: 1.0 }); 
        
        if (player.active_pet && player.positionHistory.length > 0) {
            const petPos = player.positionHistory[0];
            renderList2D.push({ type: 'pet', player: player, x: petPos[0] * currentGridSize + (currentGridSize / 2), y: petPos[1] * currentGridSize + (currentGridSize / 2), alpha: 1.0 });
        }

        renderList2D.sort((a,b) => a.y - b.y);
        renderList2D.forEach(ent => {
             const dW = cfg.frameData.fW * HERO_SCALE; const dH = cfg.frameData.fH * HERO_SCALE;
             ctx.save(); ctx.translate(ent.x, ent.y);
             
             let currentEntityAlpha = ent.alpha || 1.0; 

             if (ent.type === 'building') {
                 const sprite = ent.data;
                 // ✨ 建築物透明度判斷 (修正邏輯)
                 // 玩家在建築物前面 (player.pixelY < sprite.by)
                 if (player.pixelY < sprite.by && 
                     player.pixelX >= sprite.bx - sprite.sw / 2 && 
                     player.pixelX <= sprite.bx + sprite.sw / 2) {
                     
                     const distance = sprite.by - player.pixelY; // 建築物 Y - 玩家 Y
                     if (distance < GRID_SIZE * 5) { 
                          currentEntityAlpha = 0.4; // 半透明
                     } else {
                          currentEntityAlpha = 0.0; // 完全透明 (消失)
                     }
                 } else {
                     currentEntityAlpha = 1.0; // 玩家不在建築物前面，不透明
                 }
                 ctx.globalAlpha = currentEntityAlpha; 
                 if (ctx.globalAlpha > 0) ctx.drawImage(ent.data.canvas, -ent.data.sw / 2, -ent.data.sh, ent.data.sw, ent.data.sh);
             
             } else if (ent.type === 'player') {
                 drawP(ctx, ent.p.face, ent.p.currentView || ent.p.view, ent.p.lastMoveTime, ent.p.name || ent.p.char_name, ent.p.isMoving, ent.isMe ? "#00FF00" : "#FFFFFF", ent.p.msg, ent.p.msgTime, ent.p.skin_id || 0, dW, dH, ent.alpha); 
             } else if (ent.type === 'pet' || ent.type === 'other_pet') {
                 try {
                    const targetP = (ent.type === 'pet') ? (window.player || player) : ent.p;
                    if (targetP && targetP.active_pet) {
                        let mIdStr = String(targetP.active_pet.monster_id);
                        const monsterIdNumber = mIdStr.includes('_') ? parseInt(mIdStr.split('_')[1]) : parseInt(mIdStr);
                        if (!isNaN(monsterIdNumber)) {
                            petRenderer.draw(ctx, monsterIdNumber, targetP.isMoving ? 'RUN' : 'IDLE', HERO_SCALE * 3.0, (targetP.face === -1)); 
                            const pName = targetP.active_pet.name || targetP.active_pet.pet_name;
                            if (pName) { ctx.fillStyle = "rgba(255, 255, 0, 0.9)"; ctx.font = "bold 10px Arial"; ctx.textAlign = "center"; ctx.fillText(pName, 0, -70); }
                        }
                    }
                } catch(e) {}
             } else if (ent.type === 'npc') { 
                 drawP(ctx, 1, "idle", 0, ent.data.id, false, ent.data.color, ent.data.msg, ent.data.msgTime, 0, dW, dH, ent.alpha); 
             }
             
             ctx.restore();
        });
    }
}

export function removePlayerSprite(clientId) {}
export function onPlayerListUpdate() {}
