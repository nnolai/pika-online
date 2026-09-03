// rendering.js — BUILD:20260621i

import { CAMERA, HERO_SCALE, NPC_SPRITE_SCALE, npcs, GRID_SIZE, WORLD_SIZE, MOVE_DURATION } from './config.js';
import { drawNpcSprite } from '../npc/npc_icon.js';
import { player } from './player.js';
import {
    allPlayers,
    myId,
    getRemotePlayerInterpolation,
    isRemotePlayerVisuallyMoving,
    getRemotePlayersForRender,
    REMOTE_IDLE_DELAY_MS
} from './network.js';
import { processedSprites, map006Img, map003WindmillImg, initMode7Assets } from './mode7.js';
import { heroConfig as cfg } from '../model/player_move.js';
import { updateLocationHud } from './hud.js';
import { PetRenderer, resolvePetSkin } from '../pet/pet_renderer.js';
import { MonsterDB } from '../battle/MonsterDB.js';
import { shouldShowPetForPlayer, isPartyTrainActive } from './party.js';
import { getGuideRenderState, TUTORIAL_GUIDE_ID, pickGuideAtCanvas, tickGuideMovement } from './tutorial/tutorial_guide.js';
import {
    shouldUsePartyTrainVisual,
    getPartyLeaderRef,
    getPlayerSlotsBehindLeader,
    getChainVisualPos,
    tickPartyTrainVisual,
    clearPartyTrainVisualState,
    gridDeltaToView
} from './party_train_visual.js';
import { drawDynamicSky, drawMap003CloudsInSky, getMap003WindState } from './sky.js';
import { getAdvTitleLabel } from './adventure_rank.js';

const canvas = document.getElementById('gCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const CANVAS_W = (canvas && canvas.width > 0) ? canvas.width : 320;
const CANVAS_H = (canvas && canvas.height > 0) ? canvas.height : 320;
const W = CANVAS_W, H = CANVAS_H;

function getMainCtx() {
    return ctx || document.getElementById('gCanvas')?.getContext('2d') || null;
}

function drawMap003CloudsOnCtx(targetCtx, now) {
    if (!targetCtx) return 0;
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.globalAlpha = 1;
    targetCtx.globalCompositeOperation = 'source-over';
    const skyTop = CAMERA.skyExtent ?? CAMERA.horizon;
    const count = drawMap003CloudsInSky(targetCtx, CANVAS_W, skyTop, CAMERA.horizon, now);
    targetCtx.restore();
    return count;
}

// Mode 7 大地圖（map003）動態縮放 — 必須同一路徑 import rendering.js，唔加 ?v= 避免重複 module
let mode7ZoomFactor = 1.0;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 1.8;
let zoomAnimating = false;
let zoomAnimFrame = null;

export function getMode7ZoomFactor() {
    return mode7ZoomFactor;
}

export function getMode7ZoomLimits() {
    return { min: MIN_ZOOM, max: MAX_ZOOM };
}

export function setMode7ZoomFactor(value) {
    if (zoomAnimating) return;
    mode7ZoomFactor = clampMode7Zoom(value);
}

export function isMode7ZoomAnimating() {
    return zoomAnimating;
}

function clampMode7Zoom(value) {
    return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value));
}

export function animateMode7Zoom(from, to, durationMs, onComplete) {
    if (zoomAnimFrame) cancelAnimationFrame(zoomAnimFrame);
    const startTime = performance.now();
    zoomAnimating = true;
    mode7ZoomFactor = from;

    function tick(now) {
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        mode7ZoomFactor = from + (to - from) * eased;
        if (t < 1) {
            zoomAnimFrame = requestAnimationFrame(tick);
        } else {
            mode7ZoomFactor = to;
            zoomAnimating = false;
            zoomAnimFrame = null;
            onComplete?.();
        }
    }
    zoomAnimFrame = requestAnimationFrame(tick);
}

// ============================================================================
// 🧱 100% 同步 control.js 規範：10個新角色獨立 WebP Spritesheet 網頁預載快取
// ============================================================================
const modelUrls = [
    'character/player_model01.webp', 'character/player_model02.webp', 
    'character/player_model03.webp', 'character/player_model04.webp', 
    'character/player_model05.webp', 'character/player_model06.webp',
    'character/player_model07.webp', 'character/player_model08.webp',
    'character/player_model09.webp', 'character/player_model10.webp'
];
const idleUrls = [
    'character/player_idle01.webp', 'character/player_idle02.webp', 
    'character/player_idle03.webp', 'character/player_idle04.webp', 
    'character/player_idle05.webp', 'character/player_idle06.webp', 
    'character/player_idle07.webp', 'character/player_idle08.webp', 
    'character/player_idle09.webp', 'character/player_idle10.webp'
];

const playerMoveImages = [];
const playerIdleImages = [];

function preloadGlobalCharacterAssets() {
    for (let i = 0; i < 10; i++) {
        playerMoveImages[i] = new Image(); playerMoveImages[i].src = modelUrls[i];
        playerIdleImages[i] = new Image(); playerIdleImages[i].src = idleUrls[i];
    }
}
preloadGlobalCharacterAssets();

const directionRows = {
    "front":      { row: 2, flip: false }, 
    "down-right": { row: 1, flip: false }, 
    "right":      { row: 4, flip: false }, 
    "up-right":   { row: 3, flip: false }, 
    "up":         { row: 0, flip: false }, 
    "up-left":    { row: 3, flip: true  }, 
    "left":       { row: 4, flip: true  }, 
    "down-left":  { row: 1, flip: true  }  
};

// ============================================================================
// 🌌 Three.js 3D 核心變數注入 (map004 使用)
// ============================================================================
let scene3D, camera3D, renderer3D, controls3D;
let wallGroup3D = new THREE.Group();

export function initThreeJS() {
    const container = document.getElementById('gameCanvas-container');
    const gCanvas = document.getElementById('gCanvas');
    if (gCanvas) gCanvas.style.display = 'none';

    scene3D = new THREE.Scene();
    scene3D.background = new THREE.Color('#050a04');

    camera3D = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera3D.position.set(3 * 2, 5, 3 * 2 + 8);

    renderer3D = new THREE.WebGLRenderer({ antialias: true });
    renderer3D.setSize(320, 320);
    renderer3D.style.border = "2px solid #ccc";
    renderer3D.style.borderRadius = "4px";
    container.appendChild(renderer3D.domElement);

    controls3D = new THREE.OrbitControls(camera3D, renderer3D.domElement);
    controls3D.enableDamping = true;
    controls3D.dampingFactor = 0.05;
    controls3D.target.set(3 * 2, 1, 3 * 2);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene3D.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight.position.set(10, 20, 15);
    scene3D.add(dirLight);

    scene3D.add(wallGroup3D);
    build3DMapBlocks();
}

// ============================================================================
// 🌊 噴水池粒子系統核心（🛠️ 360° 四面八方完美均勻擴散 + 直上直落版）
// ============================================================================
let fountainParticles = [];
function updateFountainParticles() {
    // 保持約 90 顆粒子，讓四面八方散開時形成美麗的圓形水幕
    if (fountainParticles.length < 90) {
        for (let i = 0; i < 3; i++) {
            // 👑 萬能全方位擴散算法：利用三角函數隨機分配 0 到 360 度的發射角
            let angle = Math.random() * Math.PI * 2;
            let spreadSpeed = Math.random() * 0.6 + 0.3; // 控制向四周彈開嘅爆炸力

            fountainParticles.push({
                // 起始點微調，緊扣在出水口中央
                x: (Math.random() - 0.5) * 0.8,   
                y: -14,                          // 完美對齊 (33.2, 22.9) 水池盆面高度
                
                // 👑 橫向速度：利用 Cos 均勻分佈在東西方向
                vx: Math.cos(angle) * spreadSpeed, 
                
                // 👑 縱向速度與 Mode 7 補償：
                // 為了防止粒子在 3D 投影下拉扯向南，利用 Sin 控制南北，
                // 並且將面向南方的速度乘上 0.5 壓縮、面向北方的乘上 1.2 拉伸，抵消地圖斜角視差！
                vy_offset: Math.sin(angle) * spreadSpeed * (Math.sin(angle) > 0 ? 0.4 : 1.1),

                // 主水柱垂直向上衝的強大動力（直上直落核心）
                vy: -Math.random() * 2.5 - 4.5,  
                life: 1.0,
                size: Math.random() * 1.3 + 0.7
            });
        }
    }

    for (let i = fountainParticles.length - 1; i >= 0; i--) {
        let p = fountainParticles[i];
        p.x += p.vx;
        // 💡 粒子物理更新：同時套用垂直移動、水平四散、以及斜視角 Y 軸修正
        p.y += p.vy + p.vy_offset;
        
        p.vy += 0.24;    // 穩定的拋物線重力下墜
        p.life -= 0.022; // 漸進式消散率

        if (p.life <= 0) {
            fountainParticles.splice(i, 1);
        }
    }
}

function build3DMapBlocks() {
    const mapConfig = window.currentMapConfig;
    if (!mapConfig || mapConfig.mapId !== 'map004') return;

    while(wallGroup3D.children.length > 0) {
        let obj = wallGroup3D.children[0];
        obj.geometry.dispose(); obj.material.dispose();
        wallGroup3D.remove(obj);
    }

    const matrix = mapConfig.collisionMapData;
    const size = 2; const height = 3;

    const wallGeo = new THREE.BoxGeometry(size, height, size);
    const wallMat = new THREE.MeshStandardMaterial({ 
        color: new THREE.Color(mapConfig.theme.wall || "#39ff14"), roughness: 0.4
    });

    for (let r = 0; r < mapConfig.height; r++) {
        for (let c = 0; c < mapConfig.width; c++) {
            if (matrix[r] && matrix[r][c] === 1) {
                const block = new THREE.Mesh(wallGeo, wallMat);
                block.position.set(c * size, height / 2, r * size);
                wallGroup3D.add(block);
            }
        }
    }
}

// ============================================================================
// 🧱 2.5D 立體牆體緩衝與快取
// ============================================================================
const WALL_BODY_H = 18; 
var wallBodyTex = document.createElement('canvas'); wallBodyTex.width = 32; wallBodyTex.height = 32;
var bCtx = wallBodyTex.getContext('2d');

var wallTopTextures = [];
for (let i = 0; i < 5; i++) {
    let cvs = document.createElement('canvas'); cvs.width = 32; cvs.height = 32;
    wallTopTextures.push(cvs);
}

let lastThemeName = null;
function prepare25DTextures(theme) {
    if (!theme || lastThemeName === theme.name) return;
    lastThemeName = theme.name;

    let glowColor = theme.wall || "#39ff14";
    let darkBg = theme.wallDark || (theme.wallInner === '#1d5c0b' ? '#091706' : theme.wallInner) || "#091706";

    bCtx.fillStyle = darkBg; bCtx.fillRect(0, 0, 32, 32); 
    bCtx.strokeStyle = glowColor; bCtx.lineWidth = 1.2; 
    bCtx.beginPath();
    for (let h = 0; h <= 32; h += 8) { bCtx.moveTo(0, h); bCtx.lineTo(32, h); }
    bCtx.stroke();
    bCtx.beginPath();
    for (let h = 0; h < 32; h += 8) {
        if ((h / 8) % 2 === 1) {
            bCtx.moveTo(16, h); bCtx.lineTo(16, h + 8);
            bCtx.moveTo(0, h);  bCtx.lineTo(0, h + 8);
            bCtx.moveTo(32, h); bCtx.lineTo(32, h + 8);
        } else {
            bCtx.moveTo(8, h);  bCtx.lineTo(8, h + 8);
            bCtx.moveTo(24, h); bCtx.lineTo(24, h + 8);
        }
    }
    bCtx.stroke();

    wallTopTextures.forEach((canvas, index) => {
        let tCtx = canvas.getContext('2d');
        tCtx.fillStyle = darkBg; tCtx.fillRect(0, 0, 32, 32); 
        tCtx.fillStyle = glowColor + "33"; 
        let density = 25 + index * 12; 
        for (let p = 0; p < density; p++) {
            tCtx.fillRect(Math.floor(Math.random() * 28) + 2, Math.floor(Math.random() * 28) + 2, Math.random()*3 + 1, Math.random()*3 + 1); 
        }
        tCtx.strokeStyle = "rgba(0, 0, 0, 0.85)"; tCtx.lineWidth = 1.3;
        let crackCount = 2 + (index % 3); 
        for (let c = 0; c < crackCount; c++) {
            tCtx.beginPath();
            let sx = Math.random() * 32; let sy = Math.random() * 32;
            tCtx.moveTo(sx, sy);
            tCtx.lineTo(sx + (Math.random()*12 - 6), sy + (Math.random()*12 - 6)); 
            tCtx.lineTo(Math.random()*32, Math.random()*32);
            tCtx.stroke();
        }
    });
}

export function pickPlayerAtCanvas(clientX, clientY, now) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = (clientX - rect.left) * (canvas.width / rect.width);
    const sy = (clientY - rect.top) * (canvas.height / rect.height);
    const ts = now || performance.now();
    const mapConfig = window.currentMapConfig;
    if (!mapConfig) return null;

    const currentGridSize = mapConfig.mapId === 'map004' ? 32 : GRID_SIZE;
    const hitPx = currentGridSize * 1.2;
    let bestId = null;
    let bestDist = hitPx;

    if (mapConfig.mapId === 'map003' && window.isJoinMode && window.TutorialSystem?.getStep?.() === 'click_guide') {
        if (pickGuideAtCanvas(clientX, clientY)) return TUTORIAL_GUIDE_ID;
    }

    function consider(id, worldX, worldY) {
        if (id === myId) return;
        let screenX, screenY;
        if (mapConfig.mapId === 'map003') {
            const camX = player.pixelX;
            const camY = player.pixelY + 540;
            const distFromCam = camY - worldY;
            if (distFromCam <= 1) return;
            
            let currentFov = CAMERA.fov / mode7ZoomFactor;
            let currentZ = CAMERA.z * mode7ZoomFactor;
            
            const scale = (currentFov / distFromCam) * 2.0;
            screenX = W / 2 + (worldX - camX) * scale;
            screenY = CAMERA.horizon + (currentZ * currentFov) / distFromCam;
        } else {
            const camX = Math.floor(Math.max(0, Math.min(player.pixelX - W / 2, (mapConfig.width * currentGridSize) - W)));
            const camY = Math.floor(Math.max(0, Math.min(player.pixelY - H / 2, (mapConfig.height * currentGridSize) - H)));
            screenX = worldX - camX;
            screenY = worldY - camY;
        }
        const d = Math.hypot(sx - screenX, sy - screenY);
        if (d < bestDist) { bestDist = d; bestId = id; }
    }

    for (const id in allPlayers) {
        const p = allPlayers[id];
        if (!p || p.currentMapId !== mapConfig.mapId) continue;
        const pos = getPlayerRenderPosition(p, ts, currentGridSize, false);
        consider(id, pos.x, pos.y);
    }
    const guide = getGuideRenderState();
    if (guide && window.isJoinMode && pickGuideAtCanvas(clientX, clientY)) {
        return TUTORIAL_GUIDE_ID;
    }
    return bestId;
}

function map003WorldToScreen(worldX, worldY) {
    const camX = player.pixelX;
    const camY = player.pixelY + 540;
    const distFromCam = camY - worldY;
    if (distFromCam <= 1) return null;
    const currentFov = CAMERA.fov / mode7ZoomFactor;
    const currentZ = CAMERA.z * mode7ZoomFactor;
    const scale = (currentFov / distFromCam) * 2.0;
    const screenX = W / 2 + (worldX - camX) * scale;
    const screenY = CAMERA.horizon + (currentZ * currentFov) / distFromCam;
    return { screenX, screenY, scale };
}

export { map003WorldToScreen };

function drawInteractionPickHalo(drawCtx, pulseT = 0) {
    if (typeof window.isInteractionPickMode !== 'function' || !window.isInteractionPickMode()) return;
    if (window.isGatherTargetMode) return; // gather targets are NPCs, not players
    const colors = (typeof window.getInteractionHighlightColor === 'function'
        && window.getInteractionHighlightColor())
        || { stroke: 'rgba(255,210,70,0.95)', fill: 'rgba(255,210,70,0.22)' };
    const pulse = 0.85 + 0.15 * Math.sin((pulseT || performance.now()) / 180);
    drawCtx.save();
    drawCtx.beginPath();
    drawCtx.ellipse(0, -6, 28 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
    drawCtx.fillStyle = colors.fill;
    drawCtx.fill();
    drawCtx.strokeStyle = colors.stroke;
    drawCtx.lineWidth = 2.5;
    drawCtx.stroke();
    drawCtx.restore();
}

function getMap003PlayerSpriteH() {
    return 128 * HERO_SCALE * 2.1;
}

function npcCanvasHitMetrics(npc) {
    if (!npc) return null;
    const currentGridSize = GRID_SIZE;
    const worldX = npc.gx * currentGridSize + (currentGridSize / 2);
    const worldY = npc.gy * currentGridSize + (currentGridSize / 2);
    const pos = map003WorldToScreen(worldX, worldY);
    if (!pos) return null;
    const playerSpriteH = getMap003PlayerSpriteH();
    const spriteH = npc.icon_id ? playerSpriteH * (200 / 128) * NPC_SPRITE_SCALE : playerSpriteH;
    const hitX = pos.screenX;
    const hitY = pos.screenY - spriteH * pos.scale * 0.52;
    const hitRadius = Math.max(52, spriteH * pos.scale * 0.55);
    return { hitX, hitY, hitRadius };
}

function canvasHitToViewport(hitX, hitY, hitRadius, pad = 8) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / canvas.width;
    const scaleY = rect.height / canvas.height;
    const size = (hitRadius + pad) * 2;
    return {
        left: rect.left + (hitX - hitRadius - pad) * scaleX,
        top: rect.top + (hitY - hitRadius - pad) * scaleY,
        width: size * scaleX,
        height: size * scaleY,
    };
}

export function npcHitRectViewport(npc) {
    const m = npcCanvasHitMetrics(npc);
    if (!m) return null;
    return canvasHitToViewport(m.hitX, m.hitY, m.hitRadius);
}

export function guideHitRectViewport(guide) {
    if (!guide || !canvas) return null;
    const gs = GRID_SIZE;
    const wx = guide.gridX * gs + gs / 2;
    const wy = guide.gridY * gs + gs / 2;
    const pos = map003WorldToScreen(wx, wy);
    if (!pos) return null;
    const hitX = pos.screenX;
    const hitY = pos.screenY - getMap003PlayerSpriteH() * pos.scale * 0.52;
    const hitRadius = Math.max(52, gs * pos.scale * 0.8);
    return canvasHitToViewport(hitX, hitY, hitRadius);
}

export function isTutorialNpcClick(clientX, clientY, npc, opts = {}) {
    const expand = opts.expand ?? 1;
    const m = npcCanvasHitMetrics(npc);
    if (!m || !canvas) return false;
    const rect = canvas.getBoundingClientRect();
    const sx = (clientX - rect.left) * (canvas.width / rect.width);
    const sy = (clientY - rect.top) * (canvas.height / rect.height);
    return Math.hypot(sx - m.hitX, sy - m.hitY) <= m.hitRadius * expand;
}

export function findNpcByAction(action, questKey = null) {
    return npcs.find((n) => n.action === action && (questKey == null || n.questKey === questKey)) || null;
}

export function pickNpcAtCanvas(clientX, clientY) {
    if (!canvas) return null;
    const mapConfig = window.currentMapConfig;
    if (!mapConfig || mapConfig.mapId !== 'map003') return null;

    const rect = canvas.getBoundingClientRect();
    const sx = (clientX - rect.left) * (canvas.width / rect.width);
    const sy = (clientY - rect.top) * (canvas.height / rect.height);
    const currentGridSize = GRID_SIZE;
    const playerSpriteH = 128 * HERO_SCALE * 2.1;

    let bestNpc = null;
    let bestDist = Infinity;

    for (const n of npcs) {
        const worldX = n.gx * currentGridSize + (currentGridSize / 2);
        const worldY = n.gy * currentGridSize + (currentGridSize / 2);
        const pos = map003WorldToScreen(worldX, worldY);
        if (!pos) continue;

        const spriteH = n.icon_id ? playerSpriteH * (200 / 128) * NPC_SPRITE_SCALE : playerSpriteH;
        const hitX = pos.screenX;
        const hitY = pos.screenY - spriteH * pos.scale * 0.52;
        const hitRadius = Math.max(52, spriteH * pos.scale * 0.55);
        const d = Math.hypot(sx - hitX, sy - hitY);
        if (d <= hitRadius && d < bestDist) {
            bestDist = d;
            bestNpc = n;
        }
    }
    return bestNpc;
}

function showNpcBubble(npc, text) {
    npc.msg = text;
    npc.msgTime = Date.now();
}

export { showNpcBubble };

const NPC_LINE_DELAY = 2500;
const npcTalkTimers = new WeakMap();

export function isNpcBusy(npc) {
    return !!(npc && npc._npcBusy);
}

export function beginNpcTalk(npc) {
    if (!npc || npc._npcBusy) return false;
    npc._npcBusy = true;
    return true;
}

function clearNpcTalkTimers(npc) {
    const timers = npcTalkTimers.get(npc);
    if (!timers) return;
    timers.forEach(clearTimeout);
    npcTalkTimers.delete(npc);
}

export function endNpcTalk(npc) {
    if (!npc) return;
    clearNpcTalkTimers(npc);
    npc._npcBusy = false;
}

export function playNpcLines(npc, lines, { onComplete, lineDelay = NPC_LINE_DELAY } = {}) {
    if (!npc) return;
    clearNpcTalkTimers(npc);
    if (!lines?.length) {
        endNpcTalk(npc);
        if (onComplete) onComplete();
        return;
    }

    npc._npcBusy = true;

    const timers = [];
    lines.forEach((line, i) => {
        timers.push(setTimeout(() => showNpcBubble(npc, line), i * lineDelay));
    });

    const lastLineAt = (lines.length - 1) * lineDelay;
    timers.push(setTimeout(() => {
        endNpcTalk(npc);
        if (onComplete) onComplete();
    }, lastLineAt + lineDelay));

    npcTalkTimers.set(npc, timers);
}

export async function handleNpcClick(npc) {
    if (!npc) return;
    if (window.TutorialSystem?.isActive?.()) {
        const step = window.TutorialSystem.getStep?.();
        if (npc.action === 'village_chief_gift') {
            if (step !== 'click_chief' && !window.TutorialSystem.allowGameAction('click_chief')) {
                return;
            }
        } else if (npc.action === 'guard_water') {
            const guardSteps = { guard_north: 'guard_north', guard_east: 'guard_east', guard_south: 'guard_south' };
            if (step !== guardSteps[npc.questKey]) return;
        } else if (npc.action === 'well_shop') {
            if (!window.TutorialSystem.allowGameAction('well_shop')) return;
        } else if (!window.TutorialSystem.allowGameAction('click_npc')) {
            return;
        }
    }
    if (!beginNpcTalk(npc)) return;

    try {
        if (npc.action === 'well_shop') {
            if (typeof window.openWellShop === 'function') {
                await window.openWellShop();
            } else {
                const { openWellShop } = await import('./shop_registry.js');
                await openWellShop();
            }
            endNpcTalk(npc);
            return;
        }

        if (npc.action === 'guard_water') {
            const { handleGuardWaterClick } = await import('./guard_quest.js');
            await handleGuardWaterClick(npc);
            return;
        }

        if (npc.action === 'village_chief_gift') {
            const { handleVillageChiefClick } = await import('./village_chief_gift.js');
            await handleVillageChiefClick(npc);
            return;
        }

        if (npc.action === 'daily_lottery') {
            const { handleDailyLotteryClick } = await import('./daily_lottery.js');
            await handleDailyLotteryClick(npc);
            return;
        }

        if (npc.action === 'rebirth_sage') {
            const { handleRebirthSageClick } = await import('./rebirth_sage.js');
            await handleRebirthSageClick(npc);
            return;
        }

        const lines = npc.lines || [];
        playNpcLines(npc, lines);
    } catch {
        endNpcTalk(npc);
    }
}

const petRenderer = new PetRenderer();
const resolvePetScale = (pet) => {
    const n = Number(pet?.scale);
    const safe = Number.isFinite(n) ? n : 1;
    return Math.max(0.3, Math.min(2.5, safe));
};

// 🌀 map003 傳送陣 (48–49, 25–26) 藍色魔法陣粒子
const PORTAL_TILES = { minX: 48, maxX: 49, minY: 25, maxY: 26 };
const PORTAL_BASE_RADIUS = 42;
let portalParticles = [];

export function forceFrame() { renderLoop(performance.now()); }

export function isSnapshotMostlyBlank(canvas) {
    if (!canvas) return true;
    const ctx = canvas.getContext('2d');
    const points = [[80, 80], [160, 160], [240, 240], [40, 200], [280, 120]];
    let dark = 0;
    for (const [x, y] of points) {
        const p = ctx.getImageData(x, y, 1, 1).data;
        if (p[0] + p[1] + p[2] < 36) dark++;
    }
    return dark === points.length;
}

function waitFrame() {
    return new Promise(resolve => requestAnimationFrame(resolve));
}

function captureMap003Once() {
    forceFrame();
    forceFrame();
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    renderLoop(performance.now(), { targetCtx: off.getContext('2d'), skipPlayersAndPets: true });
    return off;
}

export async function captureBattleBackground() {
    const mapConfig = window.currentMapConfig;

    if (mapConfig?.mapId === 'map004' && typeof mapConfig.captureBackgroundWithoutUnits === 'function') {
        for (let i = 0; i < 3; i++) {
            const snap = mapConfig.captureBackgroundWithoutUnits();
            if (snap && !isSnapshotMostlyBlank(snap)) {
                window.battleSceneSnapshot = snap;
                return snap;
            }
            if (i < 2) await waitFrame();
        }
        console.warn('[battle] map004 snapshot capture failed');
        window.battleSceneSnapshot = null;
        return null;
    }

    if (!map006Img.complete) {
        await initMode7Assets();
    }

    for (let i = 0; i < 3; i++) {
        const off = captureMap003Once();
        if (!isSnapshotMostlyBlank(off)) {
            window.battleSceneSnapshot = off;
            return off;
        }
        if (i < 2) await waitFrame();
    }

    console.warn('[battle] snapshot capture failed');
    const last = captureMap003Once();
    window.battleSceneSnapshot = last;
    return last;
}

function portalWorldCenter(gridSize) {
    const cx = ((PORTAL_TILES.minX + PORTAL_TILES.maxX + 1) / 2) * gridSize;
    const cy = ((PORTAL_TILES.minY + PORTAL_TILES.maxY + 1) / 2) * gridSize;
    return { cx, cy };
}

function updatePortalParticles() {
    const maxParticles = 110;
    while (portalParticles.length < maxParticles) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * PORTAL_BASE_RADIUS * 0.92;
        portalParticles.push({
            x: Math.cos(angle) * dist,
            y: Math.sin(angle) * dist * 0.38,
            vx: (Math.random() - 0.5) * 0.35 + Math.cos(angle + Math.PI / 2) * 0.15,
            vy: -Math.random() * 2.2 - 1.2,
            life: Math.random() * 0.45 + 0.55,
            size: Math.random() * 1.4 + 0.6,
            color: Math.random() > 0.35 ? '#66ccff' : '#aaddff'
        });
    }
    for (let i = portalParticles.length - 1; i >= 0; i--) {
        const p = portalParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy -= 0.04;
        p.life -= 0.018;
        if (p.life <= 0) portalParticles.splice(i, 1);
    }
}

function drawMagicPortal(drawCtx, timestamp) {
    const t = timestamp / 1000;
    const pulse = Math.sin(timestamp / 380) * 4;
    const r = PORTAL_BASE_RADIUS + pulse;

    drawCtx.save();
    drawCtx.globalCompositeOperation = 'lighter';

    const glow = drawCtx.createRadialGradient(0, 0, 0, 0, 0, r * 1.15);
    glow.addColorStop(0, 'rgba(100, 200, 255, 0.45)');
    glow.addColorStop(0.45, 'rgba(30, 120, 255, 0.25)');
    glow.addColorStop(1, 'rgba(0, 60, 180, 0)');
    drawCtx.fillStyle = glow;
    drawCtx.beginPath();
    drawCtx.ellipse(0, 0, r * 1.05, r * 0.4, 0, 0, Math.PI * 2);
    drawCtx.fill();

    const ringColors = ['#88ddff', '#4488ff', '#cceeff'];
    for (let ring = 0; ring < 3; ring++) {
        const ringR = r * (0.52 + ring * 0.17);
        const rot = t * (0.65 + ring * 0.25) * (ring % 2 === 0 ? 1 : -1);
        drawCtx.save();
        drawCtx.rotate(rot);
        drawCtx.scale(1, 0.38);
        drawCtx.strokeStyle = ringColors[ring];
        drawCtx.globalAlpha = 0.85 - ring * 0.18;
        drawCtx.lineWidth = ring === 0 ? 2.8 : 1.6;
        drawCtx.shadowColor = '#44bbff';
        drawCtx.shadowBlur = 10;
        drawCtx.beginPath();
        drawCtx.arc(0, 0, ringR, 0, Math.PI * 2);
        drawCtx.stroke();
        if (ring === 0) {
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                drawCtx.beginPath();
                drawCtx.moveTo(Math.cos(a) * ringR * 0.58, Math.sin(a) * ringR * 0.58);
                drawCtx.lineTo(Math.cos(a) * ringR, Math.sin(a) * ringR);
                drawCtx.stroke();
            }
            for (let i = 0; i < 12; i++) {
                const a = (i / 12) * Math.PI * 2 + rot * 0.5;
                drawCtx.fillStyle = 'rgba(170, 220, 255, 0.9)';
                drawCtx.beginPath();
                drawCtx.arc(Math.cos(a) * ringR * 0.78, Math.sin(a) * ringR * 0.78, 1.8, 0, Math.PI * 2);
                drawCtx.fill();
            }
        }
        drawCtx.restore();
    }

    drawCtx.shadowBlur = 6;
    portalParticles.forEach(p => {
        drawCtx.globalAlpha = Math.min(1, p.life * 1.1);
        drawCtx.fillStyle = p.color;
        drawCtx.shadowColor = '#44bbff';
        drawCtx.beginPath();
        drawCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        drawCtx.fill();
    });

    drawCtx.restore();
}

// --- map003 天空雲：主畫布（同太陽同一條 drawDynamicSky 路徑 + 每 frame 最後補畫）---
export function setMap003CloudCanvasVisible(_visible) {
    const el = document.getElementById('gCloudCanvas');
    if (el) el.style.display = 'none';
}

function clearMap003CloudLayer() {
    setMap003CloudCanvasVisible(false);
}

function paintMap003SkyClouds(_targetCtx, now) {
    const mainCtx = getMainCtx();
    if (!mainCtx) {
        window.__M003_CLOUD_DRAWN = false;
        return { ok: false, skip: 'no-ctx' };
    }

    const puffs = drawMap003CloudsOnCtx(mainCtx, now);

    let probe = null;
    try {
        const d = mainCtx.getImageData(160, 40, 1, 1).data;
        probe = { x: 160, y: 40, rgba: [d[0], d[1], d[2], d[3]], layer: 'gCanvas' };
    } catch (e) {
        probe = { error: String(e) };
    }

    window.__M003_CLOUD_VER = '20260621g';
    window.__M003_CLOUD_DRAWN = true;
    window.__M003_CLOUD_PUFFS = puffs;
    window.__M003_CLOUD_PROBE = probe;

    return { ok: true, ver: '20260621g', puffs, probe };
}

window.paintMap003SkyClouds = paintMap003SkyClouds;

function drawMap003CloudLayer(ctx, skyH, now) {
    paintMap003SkyClouds(ctx, now);
}

function drawMode7Map(targetCtx, camX, camY, now = performance.now()) {
    const skyTop = CAMERA.skyExtent ?? CAMERA.horizon;
    drawDynamicSky(targetCtx, W, skyTop, now);
    targetCtx.fillStyle = "#3e6643";
    targetCtx.fillRect(0, skyTop, W, H - skyTop);
    targetCtx.imageSmoothingEnabled = false;

    const mode7Start = CAMERA.horizon;
    for (let screenY = mode7Start; screenY < H; screenY++) {
        let currentZ = CAMERA.z * mode7ZoomFactor;
        let currentFov = CAMERA.fov / mode7ZoomFactor;

        let distance = (currentZ * currentFov) / (screenY - CAMERA.horizon);
        let worldY = camY - distance;
        if (worldY < 0 || worldY >= WORLD_SIZE) continue;
        
        let scale = (currentFov / distance) * 2.0;
        targetCtx.save();
        targetCtx.setTransform(scale, 0, 0, 1, W / 2, screenY);
        if (map006Img.complete) {
            targetCtx.drawImage(map006Img, 0, worldY, WORLD_SIZE, 1, -camX, 0, WORLD_SIZE, 1);
        }
        targetCtx.restore();
    }

    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.globalAlpha = 1;
    targetCtx.imageSmoothingEnabled = false;
}

const REMOTE_WALK_IDLE_HOLD_MS = 150;
const remoteWalkAnimState = new Map();

function resolveRemoteWalkAnim(p, visuallyMoving) {
    if (!p?.id) return !!visuallyMoving;
    const now = Date.now();
    let state = remoteWalkAnimState.get(p.id);
    if (!state) {
        state = { active: false, holdUntil: 0 };
        remoteWalkAnimState.set(p.id, state);
    }
    if (visuallyMoving) {
        state.active = true;
        state.holdUntil = 0;
        return true;
    }
    if (state.active) {
        if (!state.holdUntil) state.holdUntil = now + REMOTE_WALK_IDLE_HOLD_MS;
        if (now < state.holdUntil) return true;
        state.active = false;
    }
    return false;
}

function getPlayerRenderPosition(p, now, gridSize, isMe) {
    const half = gridSize / 2;
    if (isMe) return { x: p.pixelX, y: p.pixelY, moving: !!p.isMoving };

    if (shouldUsePartyTrainVisual(p)) {
        const leader = getPartyLeaderRef(p);
        const slotsBack = getPlayerSlotsBehindLeader(p);
        if (leader && slotsBack > 0) {
            const chainPos = getChainVisualPos(leader, slotsBack, now);
            if (chainPos) {
                const lagSteps = Math.abs(chainPos.gx - (p._trainVisual?.gx ?? chainPos.gx))
                    + Math.abs(chainPos.gy - (p._trainVisual?.gy ?? chainPos.gy));
                if (lagSteps > 4) {
                    p._trainVisual = tickPartyTrainVisual(
                        p._trainVisual,
                        chainPos.gx,
                        chainPos.gy,
                        now
                    );
                    const v = p._trainVisual;
                    p._trainVisualDir = v.isMoving
                        ? { dx: v.toX - v.fromX, dy: v.toY - v.fromY }
                        : chainPos.dir;
                    return {
                        x: v.visualX * gridSize,
                        y: v.visualY * gridSize,
                        moving: !!v.isMoving || chainPos.isMoving,
                    };
                }
                p._trainVisualDir = chainPos.dir;
                return {
                    x: chainPos.visualX * gridSize,
                    y: chainPos.visualY * gridSize,
                    moving: chainPos.isMoving,
                };
            }
        }
    } else {
        clearPartyTrainVisualState(p);
    }

    const interp = getRemotePlayerInterpolation(p, now);
    if (interp) {
        const { fromX, fromY, toX, toY, prog } = interp;
        const x = (fromX * gridSize + half) + (toX - fromX) * gridSize * prog;
        const y = (fromY * gridSize + half) + (toY - fromY) * gridSize * prog;
        p._lastVisualX = x;
        p._lastVisualY = y;
        return {
            x,
            y,
            moving: isRemotePlayerVisuallyMoving(p, now)
        };
    }
    if (p._lastVisualX != null && p._lastVisualY != null) {
        return {
            x: p._lastVisualX,
            y: p._lastVisualY,
            moving: isRemotePlayerVisuallyMoving(p, now)
        };
    }
    const x = p.gridX * gridSize + half;
    const y = p.gridY * gridSize + half;
    p._lastVisualX = x;
    p._lastVisualY = y;
    return { x, y, moving: isRemotePlayerVisuallyMoving(p, now) };
}

function getPetRenderPosition(p, now, gridSize, isMe) {
    if (!p || !p.active_pet || !p.active_pet.monster_id) return null;
    const half = gridSize / 2;
    const history = Array.isArray(p.positionHistory) ? p.positionHistory : [];
    if (history.length > 1) {
        const petOriginPos = history[1];
        const petDestPos = history[0];
        const petOriginX = petOriginPos[0] * gridSize + half;
        const petOriginY = petOriginPos[1] * gridSize + half;
        const petDestX = petDestPos[0] * gridSize + half;
        const petDestY = petDestPos[1] * gridSize + half;

        if (isMe) {
            if (p.isMoving && p.moveStartTime > 0) {
                const moveDur = p._moveDuration || MOVE_DURATION;
                const prog = Math.min((now - p.moveStartTime) / moveDur, 1);
                return {
                    x: petOriginX + (petDestX - petOriginX) * prog,
                    y: petOriginY + (petDestY - petOriginY) * prog,
                    moving: true,
                };
            }
            return { x: petOriginX, y: petOriginY, moving: false };
        }

        const interp = getRemotePlayerInterpolation(p, now);
        const visuallyMoving = isRemotePlayerVisuallyMoving(p, now);
        if (interp && (p.isMoving || p._visualMoving || visuallyMoving)) {
            const prog = interp.prog;
            return {
                x: petOriginX + (petDestX - petOriginX) * prog,
                y: petOriginY + (petDestY - petOriginY) * prog,
                moving: visuallyMoving,
            };
        }
        if (visuallyMoving) {
            return { x: petDestX, y: petDestY, moving: true };
        }
        return { x: petOriginX, y: petOriginY, moving: false };
    }
    if (history.length === 1) {
        return {
            x: history[0][0] * gridSize + half,
            y: history[0][1] * gridSize + half,
            moving: false,
        };
    }
    return null;
}

export { getPetRenderPosition };

function getTrainVisualDrawView(p) {
    if (p._trainVisualDir) {
        const { dx, dy } = p._trainVisualDir;
        if (dx !== 0 || dy !== 0) {
            return gridDeltaToView(dx, dy, p.face || 1);
        }
    }
    return { currentView: p.currentView || p.view || 'front', face: p.face || 1 };
}

function drawBattleStatusBubble(targetCtx, dH, advTitle = '', label = '⚔️') {
    targetCtx.font = 'bold 18px sans-serif';
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    const tw = targetCtx.measureText(label).width;
    const msgLift = advTitle ? -11 : 0;
    const bw = tw + 14;
    const bh = 22;
    const bx = -bw / 2;
    const by = -dH - 22 + msgLift;
    targetCtx.fillStyle = 'rgba(255,255,255,0.96)';
    targetCtx.strokeStyle = '#8b0000';
    targetCtx.lineWidth = 1.5;
    targetCtx.beginPath();
    targetCtx.roundRect(bx, by, bw, bh, 5);
    targetCtx.fill();
    targetCtx.stroke();
    targetCtx.fillText(label, 0, by + bh / 2);
}

function drawP(targetCtx, face, view, lastMoveTime, name, moving, col, msg, mt, sId, dW, dH, isOtherPlayer = false, advTitle = '', isBattling = false, battleBubbleEmoji = '⚔️', isCraftMode = false, craftBubbleEmoji = '🔨', playerRef = null) {
    let now = Date.now();

    // 亡靈視覺: 半透明 + 金色光環
    const isGhost = isOtherPlayer && playerRef && Number(playerRef.is_ghost) === 1 && Number(playerRef.ghost_floor) > 0;
    const myIsGhost = !isOtherPlayer && typeof window !== 'undefined' && window.player && Number(window.player.is_ghost) === 1 && Number(window.player.ghost_floor) > 0;
    const showGhost = isGhost || myIsGhost;

    let isWalking;
    if (isOtherPlayer && playerRef) {
        isWalking = resolveRemoteWalkAnim(playerRef, moving);
    } else if (isOtherPlayer) {
        isWalking = moving;
    } else {
        const idleGrace = 200;
        isWalking = moving || (now - lastMoveTime < idleGrace);
    }

    let curV = directionRows[view] ? view : "down-right";
    let dirConfig = directionRows[curV];

    let modelIdx = Math.min(Math.max(parseInt(sId) || 0, 0), 9);

    const img = isWalking ? playerMoveImages[modelIdx] : playerIdleImages[modelIdx];
    if (!img || !img.complete) return;

    let frameDuration = isWalking ? 150 : 333;
    let f = Math.floor(now / frameDuration) % 6;

    let sx = f * 128;
    let sy = isWalking ? (dirConfig.row * 128) : 0;

    targetCtx.save();

    let isFlip = dirConfig.flip;
    if (face === -1 && !dirConfig.flip) isFlip = true;
    else if (face === 1 && dirConfig.flip) isFlip = false;

    if (showGhost) {
        targetCtx.globalAlpha = 0.55;
    }
    if (isFlip) {
        targetCtx.scale(-1, 1);
        targetCtx.drawImage(img, sx, sy, 128, 128, -dW / 2, -dH, dW, dH);
    } else {
        targetCtx.drawImage(img, sx, sy, 128, 128, -dW / 2, -dH, dW, dH);
    }
    targetCtx.restore();

    if (showGhost) {
        // 金色光環
        targetCtx.save();
        targetCtx.globalAlpha = 0.7;
        const haloY = -dH / 2;
        const grad = targetCtx.createRadialGradient(0, haloY, 4, 0, haloY, 26);
        grad.addColorStop(0, 'rgba(255, 215, 0, 0.9)');
        grad.addColorStop(0.6, 'rgba(255, 215, 0, 0.3)');
        grad.addColorStop(1, 'rgba(255, 215, 0, 0)');
        targetCtx.fillStyle = grad;
        targetCtx.beginPath();
        targetCtx.arc(0, haloY, 26, 0, Math.PI * 2);
        targetCtx.fill();
        targetCtx.restore();
    }

    if (name) {
        const nameY = -dH - 10;
        targetCtx.fillStyle = col;
        targetCtx.font = "bold 11px Arial";
        targetCtx.textAlign = "center";
        targetCtx.fillText(name, 0, nameY);
        if (advTitle) {
            targetCtx.fillStyle = isOtherPlayer ? "rgba(255, 255, 255, 0.75)" : "rgba(180, 255, 180, 0.9)";
            targetCtx.font = "9px Arial";
            targetCtx.fillText(advTitle, 0, nameY + 11);
        }
    }

    if (isBattling) {
        drawBattleStatusBubble(targetCtx, dH, advTitle, battleBubbleEmoji || '⚔️');
    } else if (isCraftMode) {
        drawBattleStatusBubble(targetCtx, dH, advTitle, craftBubbleEmoji || '🔨');
    } else if (msg && mt > 0 && now - mt < 4000) {
        targetCtx.font = "bold 12px sans-serif";
        let tw = targetCtx.measureText(msg).width;
        let bw = tw + 16, bh = 22;
        const msgLift = advTitle ? -11 : 0;
        let bx = -tw / 2 - 8, by = -dH - 22 + msgLift;
        targetCtx.fillStyle = "rgba(255,255,255,0.95)";
        targetCtx.strokeStyle = "#3e2723";
        targetCtx.lineWidth = 1;
        targetCtx.beginPath(); targetCtx.roundRect(bx, by, bw, bh, 5); targetCtx.fill(); targetCtx.stroke();
        targetCtx.fillStyle = "#3e2723"; targetCtx.textAlign = "center"; targetCtx.fillText(msg, 0, by + 15);
    }
}

function drawNpcEntity(targetCtx, npcData, dW, dH) {
    const now = Date.now();
    const { id: name, color: col, msg, msgTime: mt, icon_id, flipX } = npcData;

    if (icon_id) {
        const npcH = dH * (200 / 128) * NPC_SPRITE_SCALE;
        const npcW = npcH * (135 / 200);
        if (!drawNpcSprite(targetCtx, icon_id, npcW, npcH, !!flipX)) {
            drawP(targetCtx, 1, "idle", 0, name, false, col, msg, mt, 0, dW, dH);
            return;
        }
        dH = npcH;
    } else {
        drawP(targetCtx, 1, "idle", 0, name, false, col, msg, mt, 0, dW, dH);
        return;
    }

    if (name) {
        targetCtx.fillStyle = col;
        targetCtx.font = "bold 11px Arial";
        targetCtx.textAlign = "center";
        targetCtx.fillText(name, 0, -dH - 10);
    }

    if (msg && mt > 0 && now - mt < 4000) {
        targetCtx.font = "bold 12px sans-serif";
        let tw = targetCtx.measureText(msg).width;
        let bw = tw + 16, bh = 22;
        let bx = -tw / 2 - 8, by = -dH - 22;
        targetCtx.fillStyle = "rgba(255,255,255,0.95)";
        targetCtx.strokeStyle = "#3e2723";
        targetCtx.lineWidth = 1;
        targetCtx.beginPath(); targetCtx.roundRect(bx, by, bw, bh, 5); targetCtx.fill(); targetCtx.stroke();
        targetCtx.fillStyle = "#3e2723"; targetCtx.textAlign = "center"; targetCtx.fillText(msg, 0, by + 15);
    }
}

export function renderLoop(timestamp, renderOptions = {}) {
    const isMap004 = (window.currentMapConfig && window.currentMapConfig.mapId === 'map004');
    if (isMap004) {
        if (!renderOptions.targetCtx) updateLocationHud();
        return; 
    }

    const drawCtx = renderOptions.targetCtx || ctx;
    const skipUnits = !!renderOptions.skipPlayersAndPets;

    if (!drawCtx) return;

    tickGuideMovement(timestamp);

    if (!renderOptions.targetCtx) updateLocationHud();

    drawCtx.imageSmoothingEnabled = false;
    drawCtx.clearRect(0, 0, W, H);

    const now = timestamp || performance.now();
    const mapConfig = window.currentMapConfig;
    if (!mapConfig) return;

    const currentGridSize = mapConfig.mapId === 'map004' ? 32 : GRID_SIZE;

    const standardWidth = 128 * HERO_SCALE * 2.1;
    const standardHeight = 128 * HERO_SCALE * 2.1;

    // 🧱 在繪製前更新粒子物理（新版保證有水）
    updateFountainParticles();
    updatePortalParticles();

    // ==========================================
    // 🌌 3D Mode 7 視角地圖渲染段落
    // ==========================================
    if (mapConfig.mapId === "map003") {
        const camX = player.pixelX;
        const camY = player.pixelY + 540;
        drawMode7Map(drawCtx, camX, camY, now);

        let renderEntities = [];
        processedSprites.forEach(s => renderEntities.push({ type: 'building', data: s, worldX: s.bx, worldY: s.by }));
        npcs.forEach(n => renderEntities.push({ type: 'npc', data: n, worldX: n.gx * currentGridSize + (currentGridSize / 2), worldY: n.gy * currentGridSize + (currentGridSize / 2) }));

        if (!skipUnits) {
            for (const p of getRemotePlayersForRender(mapConfig.mapId)) {
                const pos = getPlayerRenderPosition(p, now, currentGridSize, false);
                renderEntities.push({ type: 'player', p: p, isMe: false, worldX: pos.x, worldY: pos.y, visualMoving: pos.moving });

                if (shouldShowPetForPlayer(p) && p.active_pet && p.active_pet.monster_id && !p.isBattling) {
                    const petPos = getPetRenderPosition(p, now, currentGridSize, false);
                    if (petPos) {
                        renderEntities.push({
                            type: 'other_pet',
                            p: p,
                            worldX: petPos.x,
                            worldY: petPos.y,
                            visualMoving: petPos.moving,
                        });
                    }
                }
            }

            renderEntities.push({ type: 'player', p: player, isMe: true, worldX: player.pixelX, worldY: player.pixelY, visualMoving: player.isMoving });

            const guideState = getGuideRenderState();
            if (guideState) {
                renderEntities.push({
                    type: 'player',
                    p: guideState,
                    isMe: false,
                    worldX: guideState.pixelX,
                    worldY: guideState.pixelY,
                    visualMoving: guideState.isMoving,
                });
            }

            if (!isPartyTrainActive() && shouldShowPetForPlayer(player) && player.active_pet) {
                const petPos = getPetRenderPosition(player, now, currentGridSize, true);
                if (petPos) {
                    renderEntities.push({
                        type: 'pet',
                        worldX: petPos.x,
                        worldY: petPos.y,
                        player: player,
                        visualMoving: petPos.moving,
                    });
                }
            }
        }
        
        // 🧱 👑 噴水池精準定位：鎖死在 (33.2, 22.9) 起點！
        renderEntities.push({
            type: 'fountain', 
            worldX: (33.2 * currentGridSize), 
            worldY: (22.9 * currentGridSize), 
            timestamp: now
        });

        const { cx: portalCx, cy: portalCy } = portalWorldCenter(currentGridSize);
        renderEntities.push({
            type: 'portal',
            worldX: portalCx,
            worldY: portalCy,
            timestamp: now
        });

        // 風車扇葉：同塔身底錨投影 (536, 618)，本地偏移到樞紐 (536, 416) 再自轉
        renderEntities.push({
            type: 'windmill_blades',
            worldX: 536,
            worldY: 618.5,
            hubOffsetY: 416 - 618,
            timestamp: now
        });

        renderEntities.sort((a, b) => a.worldY - b.worldY);

        renderEntities.forEach(ent => {
            const dist_from_cam = camY - ent.worldY;
            if (dist_from_cam <= 1) return;
            
            let currentFov = CAMERA.fov / mode7ZoomFactor;
            let currentZ = CAMERA.z * mode7ZoomFactor;

            let scale = (currentFov / dist_from_cam) * 2.0;
            let screenX = W / 2 + (ent.worldX - camX) * scale;
            let screenY_bottom = CAMERA.horizon + (currentZ * currentFov) / dist_from_cam;

            drawCtx.save();
            drawCtx.translate(screenX, screenY_bottom);
            drawCtx.scale(scale, scale);

            const dW = standardWidth; const dH = standardHeight;

            if (ent.type === 'building' || ent.type === 'windmill_blades') {
                const distY = ent.worldY - player.pixelY;
                const distX = Math.abs(ent.worldX - player.pixelX);
                const objectWidth = ent.type === 'building' ? ent.data.sw : (map003WindmillImg.naturalWidth || 180);
                const isOccludedHorizontally = distX < objectWidth / 1.5;
                const isInFront = distY > 0;
                if (isInFront && isOccludedHorizontally) {
                    if (distY > 5 * currentGridSize) { drawCtx.globalAlpha = 0; }
                    else { drawCtx.globalAlpha = 0.4; }
                }
            }

            if (ent.type === 'player') {
                const moving = ent.isMe ? ent.p.isMoving : (ent.visualMoving ?? isRemotePlayerVisuallyMoving(ent.p, now));
                const trainView = !ent.isMe ? getTrainVisualDrawView(ent.p) : null;
                const advTitle = getAdvTitleLabel(ent.p) || ent.p.adv_title || ent.p.adv_title_label || '';
                const craftMode = ent.isMe ? !!window.isCraftMode : !!ent.p.isCraftMode;
                const craftEmoji = ent.isMe ? (window.craftBubbleEmoji || '🔨') : (ent.p.craftBubbleEmoji || '🔨');
                if (!ent.isMe) drawInteractionPickHalo(drawCtx, now);
                drawP(
                    drawCtx,
                    trainView ? trainView.face : ent.p.face,
                    trainView ? trainView.currentView : ent.p.currentView,
                    ent.p.lastMoveTime,
                    ent.p.name,
                    moving,
                    ent.isMe ? "#00FF00" : "#FFFFFF",
                    ent.p.msg,
                    ent.p.msgTime,
                    ent.p.skin_id || 0,
                    dW,
                    dH,
                    !ent.isMe,
                    advTitle,
                    !!ent.p.isBattling,
                    ent.p.battleBubbleEmoji || '⚔️',
                    craftMode,
                    craftEmoji,
                    ent.isMe ? null : ent.p
                );
            } else if (ent.type === 'pet' || ent.type === 'other_pet') {
                try {
                    const targetPlayer = ent.type === 'pet' ? (window.player || player) : ent.p;
                    if (shouldShowPetForPlayer(targetPlayer) && targetPlayer && targetPlayer.active_pet) {
                        const mIdStr = String(targetPlayer.active_pet.monster_id);
                        const skinRow = resolvePetSkin(mIdStr, MonsterDB);
                        if (!isNaN(skinRow)) {
                            const animType = (ent.visualMoving ?? ent.p?.isMoving) ? 'RUN' : 'IDLE';
                            const flipX = (targetPlayer.face === -1);
                            const petScale = resolvePetScale(targetPlayer.active_pet);
                            petRenderer.draw(drawCtx, skinRow, animType, HERO_SCALE * 3.0 * petScale, flipX, 1, { monsterKey: mIdStr, monsterDb: MonsterDB });

                            const pName = targetPlayer.active_pet.name || targetPlayer.active_pet.pet_name;
                            if (pName) {
                                drawCtx.fillStyle = "rgba(255, 255, 0, 0.9)"; drawCtx.font = "bold 9px Arial"; drawCtx.textAlign = "center"; drawCtx.fillText(pName, 0, -70);
                            }
                        }
                    }
                } catch (e) {}
            } else if (ent.type === 'building') {
                 if (drawCtx.globalAlpha > 0) { drawCtx.drawImage(ent.data.canvas, -ent.data.sw / 2, -ent.data.sh, ent.data.sw, ent.data.sh); }
            } else if (ent.type === 'npc') {
                 drawNpcEntity(drawCtx, ent.data, dW, dH);
            } else if (ent.type === 'fountain') {
                 // 👑 萬能全方位擴散渲染核心：
                 drawCtx.save();
                 drawCtx.fillStyle = "rgba(0, 240, 255, 0.95)"; 
                 drawCtx.shadowColor = "#00eaff";
                 drawCtx.shadowBlur = 5; // 增強魔法霓虹光感

                 fountainParticles.forEach(p => {
                     drawCtx.beginPath();
                     // 直接使用 p.x 和 p.y。
                     // 因為 vy 動力充足，粒子會筆直衝上 (33, 26) 的視覺高度，隨後向四面八方平均散開！
                     drawCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                     drawCtx.fill();
                 });
                 drawCtx.restore();
            } else if (ent.type === 'portal') {
                drawMagicPortal(drawCtx, ent.timestamp);
            } else if (ent.type === 'windmill_blades') {
                if (drawCtx.globalAlpha > 0 && map003WindmillImg.complete && map003WindmillImg.naturalWidth > 0) {
                    const wind = getMap003WindState(W);
                    // 東(dirX+1)順時針、西(dirX-1)逆時針；轉速跟雲 basePxPerSec
                    const RAD_PER_PX = 0.014;
                    const angle = wind.dirX * wind.basePxPerSec * RAD_PER_PX * (ent.timestamp / 1000);
                    const bw = map003WindmillImg.naturalWidth;
                    const bh = map003WindmillImg.naturalHeight;
                    drawCtx.translate(0, ent.hubOffsetY);
                    drawCtx.rotate(angle);
                    drawCtx.drawImage(map003WindmillImg, -bw / 2, -bh / 2, bw, bh);
                }
            }
            drawCtx.restore();
        });

    // ============================================================================
    // 🧱 2.5D 立體交錯深度層
    // ============================================================================
    } else {
        const skipMapDraw = mapConfig.mapId === 'map004';
        if (!skipMapDraw) {
            if(mapConfig.currentTheme) prepare25DTextures(mapConfig.currentTheme);
            else prepare25DTextures({ name: "Default", wall: mapConfig.theme.wall, wallInner: mapConfig.wallInner });

            drawCtx.fillStyle = mapConfig.theme.floor; drawCtx.fillRect(0, 0, W, H);
        }
        
        const camX = Math.floor(Math.max(0, Math.min(player.pixelX - W / 2, (mapConfig.width * currentGridSize) - W)));
        const camY = Math.floor(Math.max(0, Math.min(player.pixelY - H / 2, (mapConfig.height * currentGridSize) - H)));
        
        drawCtx.save(); 
        drawCtx.translate(-camX, -camY);

        const startCol = Math.max(0, Math.floor(camX / currentGridSize));
        const endCol = Math.min(mapConfig.width, startCol + Math.ceil(W / currentGridSize) + 1);
        const startRow = Math.max(0, Math.floor(camY / currentGridSize));
        const endRow = Math.min(mapConfig.height, startRow + Math.ceil(H / currentGridSize) + 1);

        let renderList2D = [];

        if (!skipMapDraw && mapConfig.collisionMapData) {
            for (let y = startRow; y < endRow; y++) {
                for (let x = startCol; x < endCol; x++) {
                    if (mapConfig.collisionMapData[y] && mapConfig.collisionMapData[y][x] === 1) {
                        renderList2D.push({ type: 'wall25d', gridX: x, gridY: y, sortY: (y * currentGridSize) + currentGridSize });
                    }
                }
            }
        }

        if (!skipMapDraw && mapConfig.nextLevelPortal && mapConfig.nextLevelPortal.active) {
            let pX = mapConfig.nextLevelPortal.gridX; let pY = mapConfig.nextLevelPortal.gridY;
            if (pX >= startCol && pX <= endCol && pY >= startRow && pY <= endRow) {
                renderList2D.push({ type: 'portal25d', x: pX * currentGridSize + (currentGridSize / 2), y: pY * currentGridSize + (currentGridSize / 2), sortY: (pY * currentGridSize) + 1 });
            }
        }

        if (!skipUnits) {
            for (const p of getRemotePlayersForRender(mapConfig.mapId)) {
                const pos = getPlayerRenderPosition(p, now, currentGridSize, false);
                renderList2D.push({ type: 'player', p: p, isMe: false, x: pos.x, y: pos.y, sortY: pos.y, visualMoving: pos.moving });

                if (shouldShowPetForPlayer(p) && p.active_pet && p.active_pet.monster_id && !p.isBattling) {
                    const petPos = getPetRenderPosition(p, now, currentGridSize, false);
                    if (petPos) {
                        renderList2D.push({
                            type: 'other_pet',
                            p: p,
                            x: petPos.x,
                            y: petPos.y,
                            sortY: petPos.y,
                            visualMoving: petPos.moving,
                        });
                    }
                }
            }

            renderList2D.push({ type: 'player', p: player, isMe: true, x: player.pixelX, y: player.pixelY, sortY: player.pixelY });

            if (!isPartyTrainActive() && shouldShowPetForPlayer(player) && player.active_pet) {
                const petPos = getPetRenderPosition(player, now, currentGridSize, true);
                if (petPos) {
                    renderList2D.push({
                        type: 'pet',
                        player: player,
                        x: petPos.x,
                        y: petPos.y,
                        sortY: petPos.y,
                        visualMoving: petPos.moving,
                    });
                }
            }
        }

        renderList2D.sort((a, b) => a.sortY - b.sortY);
        
        renderList2D.forEach(ent => {
             if (ent.type === 'wall25d') {
                 let screenX = ent.gridX * currentGridSize; let screenY = ent.gridY * currentGridSize; let topY = screenY - WALL_BODY_H;
                 let textureSeed = 0;
                 if (mapConfig.wallSeedData && mapConfig.wallSeedData[ent.gridY] && mapConfig.wallSeedData[ent.gridY][ent.gridX] >= 0) {
                     textureSeed = mapConfig.wallSeedData[ent.gridY][ent.gridX];
                 }
                 drawCtx.save(); drawCtx.beginPath(); drawCtx.rect(screenX, topY + currentGridSize, currentGridSize, WALL_BODY_H); drawCtx.clip();
                 drawCtx.drawImage(wallBodyTex, screenX, topY + currentGridSize - (currentGridSize - WALL_BODY_H));
                 drawCtx.fillStyle = (mapConfig.theme.wall || "#39ff14") + "22"; drawCtx.fillRect(screenX, topY + currentGridSize, currentGridSize, WALL_BODY_H); drawCtx.restore();
                 drawCtx.drawImage(wallTopTextures[textureSeed], screenX, topY, currentGridSize, currentGridSize);
                 drawCtx.save(); drawCtx.strokeStyle = mapConfig.theme.wall || "#39ff14"; drawCtx.lineWidth = 1.5; drawCtx.strokeRect(screenX + 1, topY + 1, currentGridSize - 2, currentGridSize - 2); drawCtx.restore();
                 if (ent.gridX + 1 < mapConfig.width && mapConfig.collisionMapData[ent.gridY][ent.gridX + 1] === 0) {
                     drawCtx.fillStyle = "rgba(0, 0, 0, 0.45)"; drawCtx.fillRect(screenX + currentGridSize - 3, topY, 3, currentGridSize + WALL_BODY_H);
                 }
             } else if (ent.type === 'portal25d') {
                 drawCtx.save(); let portalColor = "#00eeff"; drawCtx.fillStyle = portalColor; drawCtx.shadowColor = portalColor; drawCtx.shadowBlur = 10; drawCtx.beginPath(); drawCtx.arc(ent.x, ent.y, 8, 0, Math.PI * 2); drawCtx.fill(); drawCtx.restore();
             } else {
                 drawCtx.save(); drawCtx.translate(ent.x, ent.y);
                 if (ent.type === 'player') {
                    const moving = ent.isMe ? ent.p.isMoving : (ent.visualMoving ?? isRemotePlayerVisuallyMoving(ent.p, now));
                    const trainView = !ent.isMe ? getTrainVisualDrawView(ent.p) : null;
                    const craftMode = ent.isMe ? !!window.isCraftMode : !!ent.p.isCraftMode;
                    const craftEmoji = ent.isMe ? (window.craftBubbleEmoji || '🔨') : (ent.p.craftBubbleEmoji || '🔨');
                    if (!ent.isMe) drawInteractionPickHalo(drawCtx, now);
                    drawP(
                        drawCtx,
                        trainView ? trainView.face : ent.p.face,
                        trainView ? trainView.currentView : ent.p.currentView,
                        ent.p.lastMoveTime,
                        ent.p.name,
                        moving,
                        ent.isMe ? "#00FF00" : "#FFFFFF",
                        ent.p.msg,
                        ent.p.msgTime,
                        ent.p.skin_id || 0,
                        standardWidth,
                        standardHeight,
                        !ent.isMe,
                        '',
                        !!ent.p.isBattling,
                        ent.p.battleBubbleEmoji || '⚔️',
                        craftMode,
                        craftEmoji,
                        ent.isMe ? null : ent.p
                    );
                 } else if (ent.type === 'pet' || ent.type === 'other_pet') {
                     try {
                        const tgt = ent.type === 'pet' ? (window.player || player) : ent.p;
                        if (!shouldShowPetForPlayer(tgt)) return;
                        if (tgt && tgt.active_pet) {
                            const mIdStr = String(tgt.active_pet.monster_id);
                            const skinRow = resolvePetSkin(mIdStr, MonsterDB);
                            if (!isNaN(skinRow)) {
                                const anim = (ent.visualMoving ?? tgt.isMoving) ? 'RUN' : 'IDLE';
                                const petScale = resolvePetScale(tgt.active_pet);
                                petRenderer.draw(drawCtx, skinRow, anim, HERO_SCALE * 3.0 * petScale, (tgt.face === -1), 1, { monsterKey: mIdStr, monsterDb: MonsterDB });
                                const pName = tgt.active_pet.name || tgt.active_pet.pet_name;
                                if (pName) { drawCtx.fillStyle = "rgba(255, 255, 0, 0.9)"; drawCtx.font = "bold 10px Arial"; drawCtx.textAlign = "center"; drawCtx.fillText(pName, 0, -70); }
                            }
                        }
                     } catch(e) {}
                 }
                 drawCtx.restore();
             }
        });
        drawCtx.restore();
    }

    // 雲已在 drawDynamicSky 內繪製；唔再喺 frame 尾 reset canvas（會導致綠畫面）
}

function initMap003ZoomControls() {
    const gCanvas = document.getElementById('gCanvas');
    if (!gCanvas) return;

    gCanvas.addEventListener('wheel', (e) => {
        const mapConfig = window.currentMapConfig;
        if (!mapConfig || mapConfig.mapId !== 'map003') return;
        if (zoomAnimating || window.isInTrade || window.hospitalEntryLock || window.isInHospital || window.weaponShopEntryLock || window.isInWeaponShop || window.magicShopEntryLock || window.isInMagicShop || window.adventureShopEntryLock || window.isInAdventureShop || window.isInWellShop || window.itemShopEntryLock || window.isInItemShop || window.petShopEntryLock || window.isInPetShop || window.armorShopEntryLock || window.isInArmorShop || window.groceryShopEntryLock || window.isInGroceryShop || window.bankShopEntryLock || window.isInBankShop) return;
        e.preventDefault();
        mode7ZoomFactor = clampMode7Zoom(mode7ZoomFactor + e.deltaY * 0.002);
        window.TutorialSystem?.checkZoomProgress?.();
    }, { passive: false });

    let startTouchDist = 0;
    let baseZoom = 1.0;

    gCanvas.addEventListener('touchstart', (e) => {
        const mapConfig = window.currentMapConfig;
        if (!mapConfig || mapConfig.mapId !== 'map003') return;
        if (e.touches.length === 2) {
            let dx = e.touches[0].clientX - e.touches[1].clientX;
            let dy = e.touches[0].clientY - e.touches[1].clientY;
            startTouchDist = Math.sqrt(dx * dx + dy * dy);
            baseZoom = mode7ZoomFactor;
        }
    }, { passive: false });

    gCanvas.addEventListener('touchmove', (e) => {
        const mapConfig = window.currentMapConfig;
        if (!mapConfig || mapConfig.mapId !== 'map003') return;
        if (zoomAnimating || window.isInTrade || window.hospitalEntryLock || window.isInHospital || window.weaponShopEntryLock || window.isInWeaponShop || window.magicShopEntryLock || window.isInMagicShop || window.adventureShopEntryLock || window.isInAdventureShop || window.isInWellShop || window.itemShopEntryLock || window.isInItemShop || window.petShopEntryLock || window.isInPetShop || window.armorShopEntryLock || window.isInArmorShop || window.groceryShopEntryLock || window.isInGroceryShop || window.bankShopEntryLock || window.isInBankShop) return;
        if (e.touches.length === 2) {
            let dx = e.touches[0].clientX - e.touches[1].clientX;
            let dy = e.touches[0].clientY - e.touches[1].clientY;
            let thisDist = Math.sqrt(dx * dx + dy * dy);
            if (startTouchDist <= 0) {
                startTouchDist = thisDist;
                baseZoom = mode7ZoomFactor;
                return;
            }
            e.preventDefault();
            let factor = startTouchDist / thisDist;
            mode7ZoomFactor = clampMode7Zoom(baseZoom * factor);
            window.TutorialSystem?.checkZoomProgress?.();
        }
    }, { passive: false });

    gCanvas.addEventListener('touchend', () => {
        startTouchDist = 0;
        const mapConfig = window.currentMapConfig;
        if (mapConfig?.mapId === 'map003') {
            window.TutorialSystem?.checkZoomProgress?.();
        }
    });
}
initMap003ZoomControls();

export function removePlayerSprite(clientId) {
    const cfg = window.currentMapConfig;
    if (cfg?.mapId === 'map004' && typeof cfg.removeRemotePlayer3D === 'function') {
        cfg.removeRemotePlayer3D(clientId);
    }
}
export function onPlayerListUpdate() {}