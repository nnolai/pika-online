import { updateLocationHud } from '../modules/hud.js';
import { allPlayers, myId, getRemotePlayerInterpolation, getRemotePlayersForRender, sendPartyJoin, sendPartyEncounter, isRemotePlayerVisuallyMoving } from '../modules/network.js';
import { bumpMoveSeq } from '../modules/move_seq.js';
import { getAdvTitleLabel } from '../modules/adventure_rank.js';
import { PetRenderer, resolvePetSkin } from '../pet/pet_renderer.js';
import { createMap004MiniPortalState, drawMap004MiniPortal, createMap004Portal3DParticleState, updateMap004Portal3DParticles, syncMap004Portal3DPoints } from './map004_portal.js';
import {
    isPartyTrainMember as isPartyTrainMemberShared,
    shouldUsePartyTrainVisual as shouldUsePartyTrainVisualShared,
    getPlayerSlotsBehindLeader as getPlayerSlotsBehindLeaderShared,
    getPartyLeaderRef as getPartyLeaderRefShared,
    getChainVisualPos as getChainVisualPosShared,
    tickPartyTrainVisual as tickPartyTrainVisualShared
} from '../modules/party_train_visual.js';
import {
    getTrailSlot,
    getChainSlot,
    resolveWalkableChainSlot,
    resolveWalkableFollowSlot,
    getFollowStepCandidates,
    seedMemberTrailHistory,
    seedTrailHistory,
    sanitizeTrailHistory,
    isBackwardWorldStep,
    getWorldTravelVector,
} from '../modules/party_trail.js';
import { shouldShowPetForPlayer } from '../modules/party.js';
import { setGatherTargetMode } from '../modules/gather.js';
import { getPetRenderPosition } from '../modules/rendering.js';
import { pickEncounterMonsterWithVariant } from '../battle/BattleEngine.js';
import { MonsterDB } from '../battle/MonsterDB.js';
import {
    DEEP_ELEMENT_THEMES,
    DEEP_FLOOR_PORTAL_CANDIDATES,
    resolveDeepLayerGenerator,
} from './map004_deep.js';

const map004PetRenderer = new PetRenderer();

const MAP004_MOVE_STRAIGHT_MS = 500;
const MAP004_MOVE_DIAG_MS = 707;
const PARTY_ENTRY_DX = 1;
const PARTY_ENTRY_DY = 0;
const PARTY_SPAWN_MAX_SLOTS = 5;
const MAP004_MIN_CATCHUP_MS = 130;
const MAP004_MAX_CATCHUP_FACTOR = 3;
const MAP004_IDLE_DELAY_MS = 300;
const MAP004_REMOTE_WALK_HOLD_MS = MAP004_MOVE_STRAIGHT_MS + 80;
const MAP004_NAME_COLOR_SELF = '#00FF00';
const MAP004_NAME_COLOR_OTHER = '#ffffff';
const MAP004_NAME_HEAD_OFFSET = 2.5;
const MAP004_NAME_BILLBOARD_SCALE = { x: 2, y: 0.75 };

function getMap004PlayerAdvTitle(p) {
    return getAdvTitleLabel(p) || p.adv_title || p.adv_title_label || '';
}

function applyMap004NameBillboardLayout(billboard) {
    if (billboard?.center) billboard.center.set(0.5, 1.0);
    billboard.scale.set(MAP004_NAME_BILLBOARD_SCALE.x, MAP004_NAME_BILLBOARD_SCALE.y, 1);
}
const MAP004_CHUNK_SIZE = 16;
const MAP004_LOAD_RADIUS = 2;
const MAP004_UNLOAD_RADIUS = 3;
const MAP004_CHUNKS_PER_FRAME = 2;
const MAP004_FLOOR_MAT_POOL_SIZE = 16;
const MAP004_PORTAL_SPRITE_SCALE = 6.4;

// ============================================================================
// map004 樓層 / boss 通道 單一真相來源
// 新增 boss 樓層只需要改呢幾個 constant，唔好再喺 generateLayer /
// assignNextLevelPortal / checkPortalTrigger 各自手寫一份樓層清單。
// ============================================================================
const MAP004_MAX_FLOOR = 56;

/** 有樓層守衛（boss）、冇下一層傳送點嘅樓層 */
const MAP004_BOSS_FLOORS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

/** 樓層 → 守衛設定 property 名 */
const MAP004_GUARD_KEY_BY_FLOOR = {
    5: 'floor5Guard',
    10: 'floor10Guard',
    15: 'floor15Guard',
    20: 'floor20Guard',
    25: 'floor25Guard',
    30: 'floor30Guard',
    35: 'floor35Guard',
    40: 'floor40Guard',
    45: 'floor45Guard',
    50: 'floor50Guard',
    55: 'floor55Guard',
};

/** 闊度 = CORRIDOR_HALF_WIDTH * 2 + 1，確保玩家唔使貼住牆行 */
const MAP004_CORRIDOR_HALF_WIDTH = 1;
/** boss 場地半徑：守衛周圍 fully 挖空，等玩家可以繞住 boss 郁 */
const MAP004_BOSS_ROOM_RADIUS = 4;
/** pickFloorNpcFromPointer() 只接受曼哈頓距離 <= 2 嘅點擊 */
const MAP004_NPC_PICK_MAX_DIST = 2;

function isMap004BossFloor(level) {
    return MAP004_BOSS_FLOORS.includes(Number(level));
}

function getMap004GuardKeyForFloor(level) {
    return MAP004_GUARD_KEY_BY_FLOOR[Number(level)] || null;
}

function getMap004StepDuration(fromX, fromY, toX, toY) {
    const dx = Math.abs(toX - fromX);
    const dy = Math.abs(toY - fromY);
    return (dx && dy) ? MAP004_MOVE_DIAG_MS : MAP004_MOVE_STRAIGHT_MS;
}

function computeMap004CatchUpDuration(fromX, fromY, toX, toY, lagSteps, frontRemainingMs = null) {
    const base = getMap004StepDuration(fromX, fromY, toX, toY);
    if (lagSteps > 1) {
        return Math.max(MAP004_MIN_CATCHUP_MS, base / Math.min(lagSteps, MAP004_MAX_CATCHUP_FACTOR));
    }
    if (frontRemainingMs != null && frontRemainingMs > 0) {
        return Math.max(MAP004_MIN_CATCHUP_MS, Math.min(base, frontRemainingMs));
    }
    return base;
}

function map004TrainStepDuration(fromX, fromY, toX, toY, lagSteps) {
    return computeMap004CatchUpDuration(fromX, fromY, toX, toY, lagSteps, null);
}

function smoothstep(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
}

function viewFromGridDelta(dx, dy, fallbackFace = 1) {
    const map = {
        "0,-1": "UP", "1,-1": "UP_RIGHT", "-1,-1": "UP_LEFT",
        "0,1": "DOWN", "1,1": "DOWN_RIGHT", "-1,1": "DOWN_LEFT",
        "1,0": "RIGHT", "-1,0": "LEFT"
    };
    const key = `${Math.sign(dx) || 0},${Math.sign(dy) || 0}`;
    const currentView = map[key] || "DOWN";
    const face = dx !== 0 ? (dx > 0 ? 1 : -1) : fallbackFace;
    return { currentView, face };
}

const MAP004_SCREEN_VIEWS = {
    "0,-1": "UP", "1,-1": "UP_RIGHT", "-1,-1": "UP_LEFT",
    "0,1": "DOWN", "1,1": "DOWN_RIGHT", "-1,1": "DOWN_LEFT",
    "1,0": "RIGHT", "-1,0": "LEFT"
};

/** 鏡頭輸入 → 世界格座標（同本地玩家移動邏輯） */
function screenInputToWorldGrid(rx, ry, cameraAngleX) {
    const ang = cameraAngleX;
    const cfX = Math.sin(ang), cfZ = Math.cos(ang);
    const crX = Math.sin(ang + Math.PI / 2), crZ = Math.cos(ang + Math.PI / 2);
    const wDX = cfX * ry + crX * rx;
    const wDZ = cfZ * ry + crZ * rx;
    let jX = 0, jY = 0;
    if (Math.abs(wDX) > 0.4) jX = wDX > 0 ? 1 : -1;
    if (Math.abs(wDZ) > 0.4) jY = wDZ > 0 ? 1 : -1;
    if (jX === 0 && jY === 0) {
        if (Math.abs(wDX) > Math.abs(wDZ)) jX = wDX > 0 ? 1 : -1;
        else jY = wDZ > 0 ? 1 : -1;
    }
    return { jX, jY };
}

/** 世界格加減 → 觀察者鏡頭下應播放嘅方向動畫 */
function worldGridDeltaToScreenView(worldDX, worldDY, cameraAngleX, fallbackFace = 1) {
    const targetX = Math.sign(worldDX) || 0;
    const targetY = Math.sign(worldDY) || 0;
    if (targetX === 0 && targetY === 0) {
        return { currentView: "DOWN", face: fallbackFace };
    }

    const screenDirs = [
        { rx: 0, ry: -1 }, { rx: 0, ry: 1 }, { rx: 1, ry: 0 }, { rx: -1, ry: 0 },
        { rx: 1, ry: -1 }, { rx: -1, ry: -1 }, { rx: 1, ry: 1 }, { rx: -1, ry: 1 },
    ];

    let bestView = "DOWN";
    let bestRx = 0;
    let bestScore = -999;
    for (const { rx, ry } of screenDirs) {
        const { jX, jY } = screenInputToWorldGrid(rx, ry, cameraAngleX);
        let score = 0;
        if (targetX !== 0) score += jX === targetX ? 3 : jX === -targetX ? -3 : 0;
        if (targetY !== 0) score += jY === targetY ? 3 : jY === -targetY ? -3 : 0;
        if (score > bestScore) {
            bestScore = score;
            bestView = MAP004_SCREEN_VIEWS[`${rx},${ry}`] || "DOWN";
            bestRx = rx;
        }
    }
    return {
        currentView: bestView,
        face: bestRx !== 0 ? (bestRx > 0 ? 1 : -1) : fallbackFace
    };
}

function screenInputToView(rx, ry, fallbackFace = 1) {
    return {
        currentView: MAP004_SCREEN_VIEWS[`${rx},${ry}`] || "DOWN",
        face: rx !== 0 ? (rx > 0 ? 1 : -1) : fallbackFace
    };
}

function createMap004LabelMaterial(texture) {
    return new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        alphaTest: 0.05
    });
}

function paintMap004ChatBubble(ctx, width, height, msg) {
    ctx.clearRect(0, 0, width, height);
    if (!msg) return;
    ctx.font = "bold 20px sans-serif";
    const tw = ctx.measureText(msg).width;
    const bw = Math.min(tw + 20, width - 16);
    const bx = (width - bw) / 2;
    ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
    ctx.strokeStyle = "#3e2723";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, 10, bw, 40, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(width / 2 - 6, 50);
    ctx.lineTo(width / 2, 56);
    ctx.lineTo(width / 2 + 6, 50);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#3e2723";
    ctx.textAlign = "center";
    ctx.fillText(msg, width / 2, 36);
}

function paintMap004BattleBubble(ctx, width, height, label = '⚔️') {
    ctx.clearRect(0, 0, width, height);
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(label).width;
    const bw = tw + 14;
    const bh = 38;
    const bx = (width - bw) / 2;
    const by = 6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.strokeStyle = '#8b0000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(width / 2 - 7, by + bh);
    ctx.lineTo(width / 2, by + bh + 8);
    ctx.lineTo(width / 2 + 7, by + bh);
    ctx.fill();
    ctx.stroke();
    ctx.fillText(label, width / 2, by + bh / 2);
}

const MAP004_CHAT_BUBBLE_SCALE = { x: 3.5, y: 0.85 };
const MAP004_BATTLE_BUBBLE_SCALE = { x: 3.8, y: 0.95 };

function paintMap004NameLabel(ctx, width, height, name, color = MAP004_NAME_COLOR_OTHER, advTitle = '') {
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.lineWidth = 3;
    ctx.font = advTitle ? 'bold 18px Arial' : 'bold 20px Arial';
    const nameY = height - 22;
    ctx.strokeText(name, width / 2, nameY);
    ctx.fillStyle = color;
    ctx.fillText(name, width / 2, nameY);
    if (advTitle) {
        ctx.font = 'bold 13px Arial';
        const titleY = height - 4;
        ctx.strokeText(advTitle, width / 2, titleY);
        ctx.fillStyle = color === MAP004_NAME_COLOR_SELF ? '#a8e6a8' : '#dddddd';
        ctx.fillText(advTitle, width / 2, titleY);
    }
}

// ============================================================================
// maps/map004.js - 魔力寶貝風：純 3D 優化完全體
// ============================================================================

function generateAuthoritativeLayer1() {
    const W = 100, H = 100;
    let grid = Array(H).fill(0).map(() => Array(W).fill(0));
    for (let i = 0; i < W; i++) { grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1; }
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (r % 4 === 0 && c % 6 !== 0 && c > 10 && c < 90) grid[r][c] = 1;
            if (c % 5 === 0 && r % 7 !== 0 && r > 15 && r < 85) grid[r][c] = 1;
            if ((r === 30 || r === 70) && (c > 20 && c < 80) && c % 3 !== 0) grid[r][c] = 1;
            if ((c === 40 || c === 75) && (r > 25 && r < 75) && r % 2 === 0) grid[r][c] = 1;
        }
    }
    return grid;
}

function generateAuthoritativeLayer2() {
    const W = 100, H = 100;
    let grid = Array(H).fill(0).map(() => Array(W).fill(0));
    for (let i = 0; i < W; i++) { grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1; }
    for (let i = 8; i <= 92; i += 8) {
        for (let j = 2; j < 98; j++) { grid[i][j] = 1; grid[j][i] = 1; }
    }
    for (let r = 8; r <= 92; r += 8) {
        for (let c = 8; c <= 92; c += 8) {
            if (c < 92) grid[r - 4][c] = 0;
            if (r < 92) grid[r][c - 4] = 0;
        }
    }
    return grid;
}

function generateAuthoritativeLayer3() {
    const W = 100, H = 100; let grid = Array(H).fill(0).map(() => Array(W).fill(0));
    for (let i = 0; i < W; i++) { grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1; }
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) { if (r % 5 === 0 && c % 5 === 0) { grid[r][c] = 1; grid[r+1][c] = 1; } }
    }
    return grid;
}
function generateAuthoritativeLayer4() {
    const W = 100, H = 100; let grid = Array(H).fill(0).map(() => Array(W).fill(0));
    for (let i = 0; i < W; i++) { grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1; }
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) { if (Math.abs(r - c) === 20 || r % 6 === 0) grid[r][c] = 1; }
    }
    return grid;
}

function generateAuthoritativeLayer5() {
    const W = 100, H = 100;
    let grid = generateAuthoritativeLayer1();
    for (let r = 44; r <= 52; r++) {
        for (let c = 44; c <= 52; c++) grid[r][c] = 0;
    }
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (Math.abs(r - c) === 15 && r > 20 && r < 80 && c > 20 && c < 80) grid[r][c] = 1;
            if ((r + c) % 11 === 0 && r % 3 !== 0 && c % 4 !== 0 && r > 10 && r < 90) grid[r][c] = 1;
        }
    }
    for (let r = 44; r <= 52; r++) {
        for (let c = 44; c <= 52; c++) grid[r][c] = 0;
    }
    return grid;
}

function resolveThemeIndex(level) {
    if (level === 5) return 5;
    if (level >= 6 && level <= 56) return level;
    return level;
}

function resolveLayerGenerator(level) {
    if (level === 5) return generateAuthoritativeLayer5;
    if (level >= 6 && level <= 56) {
        const deepGen = resolveDeepLayerGenerator(level);
        if (deepGen) return deepGen;
    }
    return [null, generateAuthoritativeLayer1, generateAuthoritativeLayer2,
        generateAuthoritativeLayer3, generateAuthoritativeLayer4][level];
}

const FLOOR_PORTAL_CANDIDATES = {
    1: [[91, 88], [86, 92], [78, 90]],
    2: [[12, 91], [91, 12], [84, 84]],
    3: [[28, 82], [82, 28], [45, 75], [75, 45]],
    4: [[10, 88], [88, 10], [92, 85]],
    ...DEEP_FLOOR_PORTAL_CANDIDATES,
};

function floodReachableCells(grid, width, height, startX, startY) {
    const out = [];
    const visited = new Set();
    const q = [[startX, startY]];
    visited.add(`${startX},${startY}`);
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    while (q.length) {
        const [x, y] = q.shift();
        out.push([x, y]);
        for (const [dx, dy] of dirs) {
            const nx = x + dx;
            const ny = y + dy;
            const key = `${nx},${ny}`;
            if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1) continue;
            if (visited.has(key) || grid[ny][nx] !== 0) continue;
            visited.add(key);
            q.push([nx, ny]);
        }
    }
    return out;
}

function isOrthogonallyReachable(grid, width, height, startX, startY, targetX, targetY) {
    const reachable = floodReachableCells(grid, width, height, startX, startY);
    return reachable.some(([x, y]) => x === targetX && y === targetY);
}

/** 挖闊 corridorHalfWidth*2+1 嘅 L 型通道（保底用） */
function carveWideManhattanCorridor(grid, width, height, x0, y0, x1, y1, corridorHalfWidth = 1) {
    let x = x0;
    let y = y0;
    for (;;) {
        for (let dy = -corridorHalfWidth; dy <= corridorHalfWidth; dy++) {
            for (let dx = -corridorHalfWidth; dx <= corridorHalfWidth; dx++) {
                const nx = x + dx;
                const ny = y + dy;
                if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1) continue;
                if (grid[ny]) grid[ny][nx] = 0;
            }
        }
        if (x === x1 && y === y1) break;
        if (x !== x1) x += x1 > x ? 1 : -1;
        else y += y1 > y ? 1 : -1;
    }
}

function carveWalkableRoom(grid, width, height, centerX, centerY, roomRadius = 2) {
    for (let r = centerY - roomRadius; r <= centerY + roomRadius; r++) {
        for (let c = centerX - roomRadius; c <= centerX + roomRadius; c++) {
            if (r < 1 || c < 1 || r >= height - 1 || c >= width - 1) continue;
            if (grid[r]) grid[r][c] = 0;
        }
    }
}

/**
 * 0-1 BFS：行經空格 cost 0、打穿牆 cost 1。
 * 永遠搵到一條路徑（worst case 全部打穿），但會盡量行現有空地，
 * 令開出嚟嘅通道自然啲，唔係硬直一條貼住牆嘅 L。
 */
function carvePreferredOpenPath(grid, width, height, startX, startY, targetX, targetY, corridorHalfWidth = 1) {
    const k = (x, y) => `${x},${y}`;
    const dist = new Map();
    const prev = new Map();
    const maxNodes = width * height;
    dist.set(k(startX, startY), 0);
    const deque = [[startX, startY]];
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    let processed = 0;

    while (deque.length && processed < maxNodes) {
        processed++;
        const [x, y] = deque.shift();
        const curDist = dist.get(k(x, y));
        if (x === targetX && y === targetY) break;
        for (const [dx, dy] of dirs) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1) continue;
            const nKey = k(nx, ny);
            const w = grid[ny][nx] === 0 ? 0 : 1;
            const nd = curDist + w;
            const known = dist.get(nKey);
            if (known !== undefined && known <= nd) continue;
            dist.set(nKey, nd);
            prev.set(nKey, k(x, y));
            if (w === 0) deque.unshift([nx, ny]);
            else deque.push([nx, ny]);
        }
    }

    if (!dist.has(k(targetX, targetY))) return null;

    const path = [];
    let cursor = k(targetX, targetY);
    while (cursor && path.length <= maxNodes) {
        const [x, y] = cursor.split(',').map(Number);
        path.push([x, y]);
        cursor = prev.get(cursor);
    }
    path.reverse();

    for (const [cx, cy] of path) {
        for (let dy = -corridorHalfWidth; dy <= corridorHalfWidth; dy++) {
            for (let dx = -corridorHalfWidth; dx <= corridorHalfWidth; dx++) {
                const nx = cx + dx;
                const ny = cy + dy;
                if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1) continue;
                if (grid[ny]) grid[ny][nx] = 0;
            }
        }
    }
    return path;
}

/**
 * 保證 start → target 真係行得到，並且預留闊通道 + 目標場地。
 * 唔再係「行得到就唔理」，而係每次都開通道，之後再驗證一次。
 * 回傳 true = 已保證暢通。
 */
function ensureOrthogonalReachability(grid, width, height, startX, startY, targetX, targetY, roomRadius = null) {
    const halfWidth = MAP004_CORRIDOR_HALF_WIDTH;
    const room = roomRadius == null ? MAP004_BOSS_ROOM_RADIUS : roomRadius;

    // 1) 目標場地先挖空（守衛周圍 + 玩家需要企嘅周邊格）
    carveWalkableRoom(grid, width, height, targetX, targetY, room);
    // 2) 挖闊通道，優先行現有空地
    carvePreferredOpenPath(grid, width, height, startX, startY, targetX, targetY, halfWidth);

    // 3) 仍然唔通就硬挖 L 通道（保底，理論上唔會行到呢度）
    if (!isOrthogonallyReachable(grid, width, height, startX, startY, targetX, targetY)) {
        carveWideManhattanCorridor(grid, width, height, startX, startY, targetX, targetY, halfWidth);
        carveWalkableRoom(grid, width, height, targetX, targetY, room);
    }
    return isOrthogonallyReachable(grid, width, height, startX, startY, targetX, targetY);
}

/** 玩家企唔企得到守衛嘅可點擊範圍內（<= MAP004_NPC_PICK_MAX_DIST） */
function hasReachableCellNear(grid, width, height, startX, startY, targetX, targetY, maxDist = MAP004_NPC_PICK_MAX_DIST) {
    const reachable = floodReachableCells(grid, width, height, startX, startY);
    return reachable.some(([x, y]) => Math.abs(x - targetX) + Math.abs(y - targetY) <= maxDist);
}

function assignNextLevelPortal(grid, level, width, height, originX = 3, originY = 3) {
    if (isMap004BossFloor(level) || Number(level) === MAP004_MAX_FLOOR) {
        return { gridX: -1, gridY: -1, active: false };
    }
    const reachable = floodReachableCells(grid, width, height, originX, originY);
    const reachableSet = new Set(reachable.map(([x, y]) => `${x},${y}`));

    const candidates = FLOOR_PORTAL_CANDIDATES[level] || [];
    for (const [gx, gy] of candidates) {
        if (reachableSet.has(`${gx},${gy}`)) return { gridX: gx, gridY: gy, active: true };
    }

    let best = null;
    let bestDist = -1;
    for (const [gx, gy] of reachable) {
        const d = Math.abs(gx - originX) + Math.abs(gy - originY);
        if (d > bestDist && d >= 12) {
            bestDist = d;
            best = [gx, gy];
        }
    }
    if (best) return { gridX: best[0], gridY: best[1], active: true };
    return { gridX: originX, gridY: originY, active: true };
}

const FLOOR5_GUARD_ENEMIES = [
    { battleData: { monsterKey: 'monster_051' }, slotNumber: 36 },
    { battleData: { monsterKey: 'monster_003' }, slotNumber: 37 },
    { battleData: { monsterKey: 'boss_001' }, slotNumber: 38 },
    { battleData: { monsterKey: 'monster_017' }, slotNumber: 39 },
    { battleData: { monsterKey: 'monster_020' }, slotNumber: 40 },
];

const FLOOR10_GUARD_POOL = ['monster_001', 'monster_003', 'monster_019', 'monster_021'];
const FLOOR15_GUARD_POOL = ['monster_019', 'monster_021', 'monster_008', 'monster_012'];
const FLOOR20_GUARD_POOL = ['monster_008', 'monster_012', 'monster_039', 'monster_052'];
const FLOOR25_GUARD_POOL = ['monster_008', 'monster_012', 'monster_039', 'monster_052', 'monster_053'];
const FLOOR30_GUARD_POOL = ['monster_012', 'monster_039', 'monster_008', 'monster_052', 'monster_026', 'monster_048'];
const FLOOR35_GUARD_POOL = ['monster_012', 'monster_039', 'monster_008', 'monster_052', 'monster_026', 'monster_048'];
const FLOOR40_GUARD_POOL = ['monster_012', 'monster_048', 'monster_026', 'monster_039', 'monster_008', 'monster_034'];
const FLOOR45_GUARD_POOL = ['monster_048', 'monster_034', 'monster_047', 'monster_012', 'monster_026'];
const FLOOR50_GUARD_POOL = ['monster_026', 'monster_013', 'monster_036', 'monster_046',
    'monster_048', 'monster_034', 'monster_047', 'monster_053', 'monster_040'];
const FLOOR55_GUARD_POOL = ['monster_012', 'monster_039', 'monster_008', 'monster_052', 'monster_048', 'monster_034'];

function buildFloor10GuardEnemies(encounterTiers) {
    return buildFloorGuardEnemies(encounterTiers, '10', 'boss_002', 5, { monsterPool: FLOOR10_GUARD_POOL });
}

function buildFloorGuardEnemies(encounterTiers, floorKey, guardMonsterKey, minionCount = 4, options = {}) {
    const baseTier = encounterTiers[floorKey] || { monsters: [], rate: 0, level: Number(floorKey) || 1 };
    const tier = Array.isArray(options.monsterPool) && options.monsterPool.length
        ? { ...baseTier, monsters: options.monsterPool, featuredMonster: undefined, featuredRate: undefined }
        : baseTier;
    // 小怪槽位（避開 38 給 Boss）；最多 9 隻 → Boss+9
    const minionSlotPool = [31, 32, 33, 34, 35, 36, 37, 39, 40];
    const count = Math.max(0, Math.min(minionSlotPool.length, Number(minionCount) || 0));
    const minionSlots = minionSlotPool.slice(0, count);
    const spriteMonsterKey = options.spriteMonsterKey || null;
    const enemies = minionSlots.map((slotNumber) => {
        const battleData = { monsterKey: pickEncounterMonsterWithVariant(tier, MonsterDB) };
        if (spriteMonsterKey) battleData.spriteMonsterKey = spriteMonsterKey;
        return { battleData, slotNumber };
    });
    enemies.splice(Math.min(2, enemies.length), 0, {
        battleData: { monsterKey: guardMonsterKey },
        slotNumber: 38,
    });
    return enemies;
}

const GATHER_WOOD_NPC = {
    monsterKey: 'itemboss_301',
    petId: 12,
    spriteScale: 3,
    label: '枯枝原木樹妖',
    action: 'gather_wood_npc',
    nameColor: '#39ff14',
    lines: [
        '吾乃千年樹妖……',
        '曾令整座迷宮震顫。',
        '如今被古老封印，',
        '動彈不得。',
        '冒險者啊……',
        '千萬唔好用伐木！',
    ],
};

const GATHER_ORE_NPC = {
    monsterKey: 'itemboss_311',
    petId: 13,
    spriteScale: 3,
    label: '銅礦石食人花',
    action: 'gather_ore_npc',
    nameColor: '#ff3333',
    lines: [
        '哼……我乃食人花王，',
        '熔岩深處孕育而成。',
        '雖被符文封印，',
        '仍會吞噬靠近礦工。',
        '聽我一句勸——',
        '切勿用挖礦碰我！',
    ],
};

const GATHER_THREAD_NPC = {
    monsterKey: 'itemboss_331',
    petId: 10,
    spriteScale: 3,
    label: '粗麻線天風織者',
    action: 'gather_thread_npc',
    nameColor: '#00eeff',
    lines: [
        '我是迷宮裡的織者……',
        '曾以風為梭、以水為線。',
        '雖被水光封印在此，',
        '動彈不得。',
        '一齊看風景，聽海浪',
        '一齊用採線技能！',
        '若有耐性之人——',
        '就可以用風來織線。',
    ],
};

const GATHER_FUR_NPC = {
    monsterKey: 'itemboss_321',
    petId: 31,
    spriteScale: 3,
    label: '雜色獸皮掌熊',
    action: 'gather_fur_npc',
    nameColor: '#ffea00',
    lines: [
        '哼！我係這層最勁嘅熊！',
        '一掌拍落可以碎岩。',
        '雖被風刃困住，',
        '仍無人敢近身。',
        '我好勁……',
        '但……',
        '但唔好用獵皮技能！',
    ],
};

const GATHER_WOOD_LV2_NPC = {
    monsterKey: 'itemboss_302',
    petId: 12,
    spriteScale: 3,
    label: '青藤松脂木妖',
    action: 'gather_wood2_npc',
    nameColor: '#22c55e',
    lines: [
        '我係二級木靈……',
        '松脂滲流，木芯堅韌。',
        '要斬我，先練好伐木術。',
        '伐木 LV2 以下，',
        '就唔好勉強了。',
    ],
};

const GATHER_THREAD_LV2_NPC = {
    monsterKey: 'itemboss_332',
    petId: 10,
    spriteScale: 3,
    label: '潮音棉紗織者',
    action: 'gather_thread2_npc',
    nameColor: '#38bdf8',
    lines: [
        '水風交織成棉紗。',
        '線脈比一級更細密。',
        '要採我身上嘅線，',
        '採線技能至少 LV2。',
    ],
};

const GATHER_ORE_LV2_NPC = {
    monsterKey: 'itemboss_312',
    petId: 13,
    spriteScale: 3,
    label: '熔鐵礦脈花王',
    action: 'gather_ore2_npc',
    nameColor: '#f97316',
    lines: [
        '我係鐵脈之花。',
        '礦芯堅過銅礦幾倍。',
        '挖礦技能未到 LV2，',
        '工具都會碎裂。',
    ],
};

const GATHER_FUR_LV2_NPC = {
    monsterKey: 'itemboss_322',
    petId: 31,
    spriteScale: 3,
    label: '蒼影灰狼皮王',
    action: 'gather_fur2_npc',
    nameColor: '#facc15',
    lines: [
        '灰狼皮紋如鋼線。',
        '一級獵皮只會傷刃。',
        '獵皮技能到 LV2，',
        '先有資格取材。',
    ],
};

const GATHER_WOOD_LV3_NPC = {
    monsterKey: 'itemboss_303',
    petId: 12,
    spriteScale: 3,
    label: '橡紋古木妖',
    action: 'gather_wood3_npc',
    nameColor: '#16a34a',
    lines: [
        '我係三級木靈……',
        '橡紋盤錯，木心如鐵。',
        '伐木未到 LV3，',
        '斧刃都會崩缺。',
    ],
};

const GATHER_THREAD_LV3_NPC = {
    monsterKey: 'itemboss_333',
    petId: 10,
    spriteScale: 3,
    label: '亞麻紡線織者',
    action: 'gather_thread3_npc',
    nameColor: '#0ea5e9',
    lines: [
        '亞麻線脈細而堅。',
        '二級採線仍嫌生疏。',
        '採線技能至少 LV3，',
        '先可抽走我身的線。',
    ],
};

const GATHER_ORE_LV3_NPC = {
    monsterKey: 'itemboss_313',
    petId: 13,
    spriteScale: 3,
    label: '錫脈礦花王',
    action: 'gather_ore3_npc',
    nameColor: '#ea580c',
    lines: [
        '錫脈藏於更深岩層。',
        '挖礦 LV2 撬不開我。',
        '挖礦技能到 LV3，',
        '先有資格取礦。',
    ],
};

const GATHER_FUR_LV3_NPC = {
    monsterKey: 'itemboss_323',
    petId: 31,
    spriteScale: 3,
    label: '野豬硬皮王',
    action: 'gather_fur3_npc',
    nameColor: '#ca8a04',
    lines: [
        '野豬硬皮厚如甲。',
        '二級獵皮只會鈍刀。',
        '獵皮技能到 LV3，',
        '先有資格取材。',
    ],
};

const GATHER_WOOD_LV4_NPC = {
    monsterKey: 'itemboss_304',
    petId: 12,
    spriteScale: 3,
    label: '楓香木妖',
    action: 'gather_wood4_npc',
    nameColor: '#15803d',
    lines: ['楓香木質均勻。', '三級伐木仍嫌不足。', '伐木技能到 LV4，', '先可取走楓香。'],
};
const GATHER_THREAD_LV4_NPC = {
    monsterKey: 'itemboss_334',
    petId: 10,
    spriteScale: 3,
    label: '絹絲織者',
    action: 'gather_thread4_npc',
    nameColor: '#0284c7',
    lines: ['絹絲細而有光。', '三級採線抽不穩。', '採線技能到 LV4，', '先可抽走絹絲。'],
};
const GATHER_ORE_LV4_NPC = {
    monsterKey: 'itemboss_314',
    petId: 13,
    spriteScale: 3,
    label: '銀脈礦花王',
    action: 'gather_ore4_npc',
    nameColor: '#c2410c',
    lines: ['銀脈隱於岩層。', '三級挖礦撬不開。', '挖礦技能到 LV4，', '先有資格取銀。'],
};
const GATHER_FUR_LV4_NPC = {
    monsterKey: 'itemboss_324',
    petId: 31,
    spriteScale: 3,
    label: '棕熊厚皮王',
    action: 'gather_fur4_npc',
    nameColor: '#a16207',
    lines: ['棕熊厚皮保暖。', '三級獵皮只會鈍刀。', '獵皮技能到 LV4，', '先有資格取材。'],
};

const GATHER_WOOD_LV5_NPC = {
    monsterKey: 'itemboss_305',
    petId: 12,
    spriteScale: 3,
    label: '杉心木妖',
    action: 'gather_wood5_npc',
    nameColor: '#166534',
    lines: ['杉心抗腐堅韌。', '四級伐木仍不夠。', '伐木技能到 LV5，', '先可取走杉心。'],
};
const GATHER_THREAD_LV5_NPC = {
    monsterKey: 'itemboss_335',
    petId: 10,
    spriteScale: 3,
    label: '銀紋絲織者',
    action: 'gather_thread5_npc',
    nameColor: '#0369a1',
    lines: ['銀紋絲強韌亮澤。', '四級採線仍嫌生。', '採線技能到 LV5，', '先可抽走銀紋。'],
};
const GATHER_ORE_LV5_NPC = {
    monsterKey: 'itemboss_315',
    petId: 13,
    spriteScale: 3,
    label: '金脈礦花王',
    action: 'gather_ore5_npc',
    nameColor: '#9a3412',
    lines: ['金脈貴重難採。', '四級挖礦撬不開。', '挖礦技能到 LV5，', '先有資格取金。'],
};
const GATHER_FUR_LV5_NPC = {
    monsterKey: 'itemboss_325',
    petId: 31,
    spriteScale: 3,
    label: '雪狐柔皮王',
    action: 'gather_fur5_npc',
    nameColor: '#854d0e',
    lines: ['雪狐柔皮輕盈。', '四級獵皮只會鈍刀。', '獵皮技能到 LV5，', '先有資格取材。'],
};

const GATHER_WOOD_LV6_NPC = {
    monsterKey: 'itemboss_306',
    petId: 12,
    spriteScale: 3,
    label: '榆木厚板妖',
    action: 'gather_wood6_npc',
    nameColor: '#14532d',
    lines: ['榆木厚板承重。', '五級伐木仍不夠。', '伐木技能到 LV6，', '先可取走榆木。'],
};
const GATHER_THREAD_LV6_NPC = {
    monsterKey: 'itemboss_336',
    petId: 10,
    spriteScale: 3,
    label: '魔紋縫線織者',
    action: 'gather_thread6_npc',
    nameColor: '#075985',
    lines: ['魔紋縫線極韌。', '五級採線仍嫌生。', '採線技能到 LV6，', '先可抽走魔紋。'],
};
const GATHER_ORE_LV6_NPC = {
    monsterKey: 'itemboss_316',
    petId: 13,
    spriteScale: 3,
    label: '秘銀礦花王',
    action: 'gather_ore6_npc',
    nameColor: '#7c2d12',
    lines: ['秘銀輕盈堅固。', '五級挖礦撬不開。', '挖礦技能到 LV6，', '先有資格取秘銀。'],
};
const GATHER_FUR_LV6_NPC = {
    monsterKey: 'itemboss_326',
    petId: 31,
    spriteScale: 3,
    label: '豹紋獸皮王',
    action: 'gather_fur6_npc',
    nameColor: '#713f12',
    lines: ['豹紋獸皮珍稀。', '五級獵皮只會鈍刀。', '獵皮技能到 LV6，', '先有資格取材。'],
};

const GATHER_NPC_ACTIONS = new Set([
    'gather_wood_npc',
    'gather_ore_npc',
    'gather_thread_npc',
    'gather_fur_npc',
    'gather_wood2_npc',
    'gather_ore2_npc',
    'gather_thread2_npc',
    'gather_fur2_npc',
    'gather_wood3_npc',
    'gather_ore3_npc',
    'gather_thread3_npc',
    'gather_fur3_npc',
    'gather_wood4_npc',
    'gather_ore4_npc',
    'gather_thread4_npc',
    'gather_fur4_npc',
    'gather_wood5_npc',
    'gather_ore5_npc',
    'gather_thread5_npc',
    'gather_fur5_npc',
    'gather_wood6_npc',
    'gather_ore6_npc',
    'gather_thread6_npc',
    'gather_fur6_npc',
]);

const GATHER_SKILL_BY_ACTION = {
    gather_wood_npc: 'life_logging',
    gather_ore_npc: 'life_mining',
    gather_thread_npc: 'life_threading',
    gather_fur_npc: 'life_fur_hunting',
    gather_wood2_npc: 'life_logging',
    gather_ore2_npc: 'life_mining',
    gather_thread2_npc: 'life_threading',
    gather_fur2_npc: 'life_fur_hunting',
    gather_wood3_npc: 'life_logging',
    gather_ore3_npc: 'life_mining',
    gather_thread3_npc: 'life_threading',
    gather_fur3_npc: 'life_fur_hunting',
    gather_wood4_npc: 'life_logging',
    gather_ore4_npc: 'life_mining',
    gather_thread4_npc: 'life_threading',
    gather_fur4_npc: 'life_fur_hunting',
    gather_wood5_npc: 'life_logging',
    gather_ore5_npc: 'life_mining',
    gather_thread5_npc: 'life_threading',
    gather_fur5_npc: 'life_fur_hunting',
    gather_wood6_npc: 'life_logging',
    gather_ore6_npc: 'life_mining',
    gather_thread6_npc: 'life_threading',
    gather_fur6_npc: 'life_fur_hunting',
};

const GATHER_SKILL_MAP = {
    life_logging: {
        rewardsByAction: {
            gather_wood_npc: { itemId: 301, requiredLevel: 1 },
            gather_wood2_npc: { itemId: 302, requiredLevel: 2 },
            gather_wood3_npc: { itemId: 303, requiredLevel: 3 },
            gather_wood4_npc: { itemId: 304, requiredLevel: 4 },
            gather_wood5_npc: { itemId: 305, requiredLevel: 5 },
            gather_wood6_npc: { itemId: 306, requiredLevel: 6 },
        },
    },
    life_mining: {
        rewardsByAction: {
            gather_ore_npc: { itemId: 311, requiredLevel: 1 },
            gather_ore2_npc: { itemId: 312, requiredLevel: 2 },
            gather_ore3_npc: { itemId: 313, requiredLevel: 3 },
            gather_ore4_npc: { itemId: 314, requiredLevel: 4 },
            gather_ore5_npc: { itemId: 315, requiredLevel: 5 },
            gather_ore6_npc: { itemId: 316, requiredLevel: 6 },
        },
    },
    life_threading: {
        rewardsByAction: {
            gather_thread_npc: { itemId: 331, requiredLevel: 1 },
            gather_thread2_npc: { itemId: 332, requiredLevel: 2 },
            gather_thread3_npc: { itemId: 333, requiredLevel: 3 },
            gather_thread4_npc: { itemId: 334, requiredLevel: 4 },
            gather_thread5_npc: { itemId: 335, requiredLevel: 5 },
            gather_thread6_npc: { itemId: 336, requiredLevel: 6 },
        },
    },
    life_fur_hunting: {
        rewardsByAction: {
            gather_fur_npc: { itemId: 321, requiredLevel: 1 },
            gather_fur2_npc: { itemId: 322, requiredLevel: 2 },
            gather_fur3_npc: { itemId: 323, requiredLevel: 3 },
            gather_fur4_npc: { itemId: 324, requiredLevel: 4 },
            gather_fur5_npc: { itemId: 325, requiredLevel: 5 },
            gather_fur6_npc: { itemId: 326, requiredLevel: 6 },
        },
    },
};

const FLOOR_NPC_LINE_DELAY = 2800;

function dailyGatherSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

function getDailyDateKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}${m}${d}`;
}

function pickDailyGatherPosition(grid, width, height, originX, originY, resourceKey) {
    const dateKey = getDailyDateKey();
    const reachable = floodReachableCells(grid, width, height, originX, originY);
    const candidates = reachable.filter(([x, y]) => Math.abs(x - originX) + Math.abs(y - originY) >= 15);
    if (!candidates.length) return { gridX: originX, gridY: originY };
    const seed = dailyGatherSeed(`${dateKey}:${resourceKey}`);
    const idx = seed % candidates.length;
    return { gridX: candidates[idx][0], gridY: candidates[idx][1] };
};

export const map004Config = {
    mapId: "map004",
    width: 100,
    height: 100,
    currentLevel: 1,
    unitSize: 2,
    wallHeight: 2,
    pRadius: 0.35,
    theme: { wall: "#39ff14", wallInner: "#091706", floor: "#0c140a", dot: "#1f4012", border: "#39ff14" },
    elementThemes: {
        1: { name: "地元素", wall: "#39ff14", wallDark: "#091706", floor: "#0c140a" },
        2: { name: "水元素", wall: "#00eeff", wallDark: "#02121c", floor: "#05111a" },
        3: { name: "火元素", wall: "#ff3333", wallDark: "#1c0505", floor: "#140707" },
        4: { name: "風元素", wall: "#ffea00", wallDark: "#1a1a02", floor: "#141407" },
        5: { name: "冥元素", wall: "#bf5fff", wallDark: "#1a0a24", floor: "#120818" },
        6: DEEP_ELEMENT_THEMES[6],
        7: DEEP_ELEMENT_THEMES[7],
        8: DEEP_ELEMENT_THEMES[8],
        9: DEEP_ELEMENT_THEMES[9],
        10: DEEP_ELEMENT_THEMES[10],
        11: DEEP_ELEMENT_THEMES[11],
        12: DEEP_ELEMENT_THEMES[12],
        13: DEEP_ELEMENT_THEMES[13],
        14: DEEP_ELEMENT_THEMES[14],
        15: DEEP_ELEMENT_THEMES[15],
        16: DEEP_ELEMENT_THEMES[16],
        17: DEEP_ELEMENT_THEMES[17],
        18: DEEP_ELEMENT_THEMES[18],
        19: DEEP_ELEMENT_THEMES[19],
        20: DEEP_ELEMENT_THEMES[20],
        21: DEEP_ELEMENT_THEMES[21],
        22: DEEP_ELEMENT_THEMES[22],
        23: DEEP_ELEMENT_THEMES[23],
        24: DEEP_ELEMENT_THEMES[24],
        25: DEEP_ELEMENT_THEMES[25],
        26: DEEP_ELEMENT_THEMES[26],
        27: DEEP_ELEMENT_THEMES[27],
        28: DEEP_ELEMENT_THEMES[28],
        29: DEEP_ELEMENT_THEMES[29],
        30: DEEP_ELEMENT_THEMES[30],
        31: DEEP_ELEMENT_THEMES[31],
        32: DEEP_ELEMENT_THEMES[32],
        33: DEEP_ELEMENT_THEMES[33],
        34: DEEP_ELEMENT_THEMES[34],
        35: DEEP_ELEMENT_THEMES[35],
        36: DEEP_ELEMENT_THEMES[36],
        37: DEEP_ELEMENT_THEMES[37],
        38: DEEP_ELEMENT_THEMES[38],
        39: DEEP_ELEMENT_THEMES[39],
        40: DEEP_ELEMENT_THEMES[40],
        41: DEEP_ELEMENT_THEMES[41],
        42: DEEP_ELEMENT_THEMES[42],
        43: DEEP_ELEMENT_THEMES[43],
        44: DEEP_ELEMENT_THEMES[44],
        45: DEEP_ELEMENT_THEMES[45],
        46: DEEP_ELEMENT_THEMES[46],
        47: DEEP_ELEMENT_THEMES[47],
        48: DEEP_ELEMENT_THEMES[48],
        49: DEEP_ELEMENT_THEMES[49],
        50: DEEP_ELEMENT_THEMES[50],
        51: DEEP_ELEMENT_THEMES[51],
        52: DEEP_ELEMENT_THEMES[52],
        53: DEEP_ELEMENT_THEMES[53],
        54: DEEP_ELEMENT_THEMES[54],
        55: DEEP_ELEMENT_THEMES[55],
        56: DEEP_ELEMENT_THEMES[56],
    },
    collisionMapData: [],
    wallSeedData: [],
    treasureChest: { gridX: 50, gridY: 50 },
    nextLevelPortal: { gridX: 91, gridY: 88, active: true },
    floor5Guard: {
        gridX: 50,
        gridY: 46,
        monsterKey: 'boss_001',
        petId: 11,
        spriteScale: 3,
        label: '第五層地下城守衛',
        action: 'floor5_guard_battle',
    },
    floor5BossCleared: false,
    floor10Guard: {
        gridX: 50,
        gridY: 48,
        monsterKey: 'boss_002',
        petId: 3,
        spriteScale: 3,
        label: '第十層地下城守衛',
        action: 'floor10_guard_battle',
    },
    floor10BossCleared: false,
    floor15Guard: {
        gridX: 50,
        gridY: 48,
        monsterKey: 'boss_003',
        petId: 19,
        spriteScale: 3,
        label: '第十五層地下城守衛',
        action: 'floor15_guard_battle',
    },
    floor15BossCleared: false,
    floor20Guard: {
        gridX: 50,
        gridY: 48,
        monsterKey: 'boss_004',
        petId: 16,
        spriteScale: 3,
        label: '第二十層地下城守衛',
        action: 'floor20_guard_battle',
    },
    floor20BossCleared: false,
    floor25Guard: {
        gridX: 50,
        gridY: 48,
        monsterKey: 'boss_005',
        petId: 31,
        spriteScale: 3,
        label: '第二十五層地下城守衛',
        action: 'floor25_guard_battle',
    },
    floor25BossCleared: false,
    floor30Guard: {
        gridX: 50,
        gridY: 48,
        monsterKey: 'boss_006',
        petId: 25,
        spriteScale: 3,
        label: '第三十層地下城守衛',
        action: 'floor30_guard_battle',
    },
    floor30BossCleared: false,
    floor35Guard: {
        gridX: 50,
        gridY: 48,
        monsterKey: 'boss_007',
        petId: 8,
        spriteScale: 3,
        label: '第三十五層地下城守衛',
        action: 'floor35_guard_battle',
    },
    floor35BossCleared: false,
    floor40Guard: {
        gridX: 50,
        gridY: 48,
        monsterKey: 'boss_008',
        petId: 9,
        spriteScale: 3,
        label: '第四十層地下城守衛',
        action: 'floor40_guard_battle',
    },
    floor40BossCleared: false,
    floor45Guard: {
        gridX: 50,
        gridY: 48,
        monsterKey: 'boss_009',
        petId: 7,
        spriteScale: 3,
        label: '第四十五層地下城守衛',
        action: 'floor45_guard_battle',
    },
    floor45BossCleared: false,
    floor50Guard: {
        gridX: 50,
        gridY: 48,
        monsterKey: 'boss_010',
        petId: 6,
        spriteScale: 3,
        label: '第五十層地下城守衛',
        action: 'floor50_guard_battle',
    },
    floor50BossCleared: false,
    floor55Guard: {
        gridX: 50,
        gridY: 48,
        monsterKey: 'boss_011',
        petId: 10,
        spriteScale: 3,
        label: '第五十五層地下城守衛',
        action: 'floor55_guard_battle',
    },
    floor55BossCleared: false,
    dailyGatherWood: null,
    dailyGatherOre: null,
    dailyGatherThread: null,
    dailyGatherFur: null,
    deepGatherWoodLv2: null,
    deepGatherThreadLv2: null,
    deepGatherOreLv2: null,
    deepGatherFurLv2: null,
    deepGatherWoodLv3: null,
    deepGatherThreadLv3: null,
    deepGatherOreLv3: null,
    deepGatherFurLv3: null,
    deepGatherWoodLv4: null,
    deepGatherThreadLv4: null,
    deepGatherOreLv4: null,
    deepGatherFurLv4: null,
    deepGatherWoodLv5: null,
    deepGatherThreadLv5: null,
    deepGatherOreLv5: null,
    deepGatherFurLv5: null,
    deepGatherWoodLv6: null,
    deepGatherThreadLv6: null,
    deepGatherOreLv6: null,
    deepGatherFurLv6: null,
    origin_point: { gridX: 3, gridY: 3 },
    encounterTiers: {
        '1': { rate: 0.06, monsters: ['monster_051'], quantity: [1, 3], level: 1 },
        '2': {
            rate: 0.06,
            monsters: ['monster_051', 'monster_002'],
            featuredMonster: 'monster_002',
            featuredRate: 0.8,
            quantity: [1, 3],
            level: 2,
        },
        '3': {
            rate: 0.06,
            monsters: ['monster_051', 'monster_002', 'monster_017'],
            featuredMonster: 'monster_017',
            featuredRate: 0.8,
            quantity: [1, 4],
            level: 3,
        },
        '4': {
            rate: 0.06,
            monsters: ['monster_051', 'monster_002', 'monster_017', 'monster_020'],
            featuredMonster: 'monster_020',
            featuredRate: 0.8,
            quantity: [1, 4],
            level: 4,
        },
        '5': {
            rate: 0.06,
            monsters: ['monster_051', 'monster_002', 'monster_017', 'monster_020'],
            featuredMonster: 'monster_020',
            featuredRate: 0.8,
            quantity: [1, 4],
            level: 5,
        },
        '6': {
            rate: 0.06,
            monsters: ['monster_051', 'monster_001', 'monster_003'],
            quantity: [1, 4],
            level: 6,
        },
        '7': {
            rate: 0.06,
            monsters: ['monster_051', 'monster_002', 'monster_001', 'monster_003'],
            featuredMonster: 'monster_002',
            featuredRate: 0.8,
            quantity: [1, 4],
            level: 7,
        },
        '8': {
            rate: 0.06,
            monsters: ['monster_051', 'monster_002', 'monster_017', 'monster_001', 'monster_003'],
            featuredMonster: 'monster_017',
            featuredRate: 0.8,
            quantity: [1, 4],
            level: 8,
        },
        '9': {
            rate: 0.06,
            monsters: ['monster_051', 'monster_002', 'monster_017', 'monster_020', 'monster_001', 'monster_003'],
            featuredMonster: 'monster_020',
            featuredRate: 0.8,
            quantity: [1, 4],
            level: 9,
        },
        '10': {
            rate: 0.06,
            monsters: ['monster_051', 'monster_002', 'monster_017', 'monster_020', 'monster_001', 'monster_003'],
            featuredMonster: 'monster_020',
            featuredRate: 0.8,
            quantity: [1, 4],
            level: 10,
        },
        '11': {
            rate: 0.06,
            monsters: ['monster_001', 'monster_003', 'monster_021', 'monster_019'],
            featuredMonster: 'monster_001',
            featuredRate: 0.8,
            quantity: [2, 5],
            level: 11,
        },
        '12': {
            rate: 0.06,
            monsters: ['monster_003', 'monster_001', 'monster_021', 'monster_019'],
            featuredMonster: 'monster_003',
            featuredRate: 0.8,
            quantity: [2, 5],
            level: 12,
        },
        '13': {
            rate: 0.06,
            monsters: ['monster_021', 'monster_001', 'monster_003', 'monster_019'],
            featuredMonster: 'monster_021',
            featuredRate: 0.8,
            quantity: [2, 5],
            level: 13,
        },
        '14': {
            rate: 0.06,
            monsters: ['monster_019', 'monster_001', 'monster_003', 'monster_021'],
            featuredMonster: 'monster_019',
            featuredRate: 0.8,
            quantity: [2, 5],
            level: 14,
        },
        '15': {
            rate: 0.06,
            monsters: ['monster_019', 'monster_001', 'monster_003', 'monster_021'],
            quantity: [3, 5],
            level: 15,
        },
        '16': {
            rate: 0.06,
            monsters: ['monster_027', 'monster_028', 'monster_021', 'monster_019'],
            featuredMonster: 'monster_027',
            featuredRate: 0.8,
            quantity: [2, 6],
            level: 16,
        },
        '17': {
            rate: 0.06,
            monsters: ['monster_028', 'monster_027', 'monster_021', 'monster_019'],
            featuredMonster: 'monster_028',
            featuredRate: 0.8,
            quantity: [2, 6],
            level: 17,
        },
        '18': {
            rate: 0.06,
            monsters: ['monster_028', 'monster_027', 'monster_021', 'monster_019'],
            quantity: [2, 6],
            level: 18,
        },
        '19': {
            rate: 0.06,
            monsters: ['monster_016', 'monster_028', 'monster_027', 'monster_021', 'monster_019'],
            featuredMonster: 'monster_016',
            featuredRate: 0.8,
            quantity: [2, 6],
            level: 19,
        },
        '20': {
            rate: 0.06,
            monsters: ['monster_016', 'monster_028', 'monster_027', 'monster_021', 'monster_019'],
            quantity: [3, 6],
            level: 20,
        },
        '21': {
            rate: 0.06,
            monsters: ['monster_029', 'monster_023', 'monster_024', 'monster_035'],
            featuredMonster: 'monster_029',
            featuredRate: 0.8,
            quantity: [3, 10],
            level: 21,
        },
        '22': {
            rate: 0.06,
            monsters: ['monster_023', 'monster_029', 'monster_024', 'monster_035'],
            featuredMonster: 'monster_023',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 22,
        },
        '23': {
            rate: 0.06,
            monsters: ['monster_024', 'monster_029', 'monster_023', 'monster_035'],
            featuredMonster: 'monster_024',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 23,
        },
        '24': {
            rate: 0.06,
            monsters: ['monster_035', 'monster_029', 'monster_023', 'monster_024'],
            featuredMonster: 'monster_035',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 24,
        },
        '25': {
            rate: 0.06,
            monsters: ['monster_029', 'monster_023', 'monster_024', 'monster_035'],
            quantity: [3, 8],
            level: 25,
        },
        '26': {
            rate: 0.06,
            monsters: ['monster_018', 'monster_014', 'monster_030', 'monster_037'],
            featuredMonster: 'monster_018',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 26,
        },
        '27': {
            rate: 0.06,
            monsters: ['monster_014', 'monster_018', 'monster_030', 'monster_037'],
            featuredMonster: 'monster_014',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 27,
        },
        '28': {
            rate: 0.06,
            monsters: ['monster_030', 'monster_018', 'monster_014', 'monster_037'],
            featuredMonster: 'monster_030',
            featuredRate: 0.8,
            quantity: [3, 10],
            level: 28,
        },
        '29': {
            rate: 0.06,
            monsters: ['monster_037', 'monster_018', 'monster_014', 'monster_030'],
            featuredMonster: 'monster_037',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 29,
        },
        '30': {
            rate: 0.06,
            monsters: ['monster_018', 'monster_014', 'monster_030', 'monster_037'],
            quantity: [3, 8],
            level: 30,
        },
        '31': {
            rate: 0.06,
            monsters: ['monster_015', 'monster_031', 'monster_038', 'monster_022'],
            featuredMonster: 'monster_015',
            featuredRate: 0.8,
            quantity: [3, 10],
            level: 31,
        },
        '32': {
            rate: 0.06,
            monsters: ['monster_031', 'monster_015', 'monster_038', 'monster_022'],
            featuredMonster: 'monster_031',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 32,
        },
        '33': {
            rate: 0.06,
            monsters: ['monster_038', 'monster_015', 'monster_031', 'monster_022'],
            featuredMonster: 'monster_038',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 33,
        },
        '34': {
            rate: 0.06,
            monsters: ['monster_022', 'monster_015', 'monster_031', 'monster_038'],
            featuredMonster: 'monster_022',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 34,
        },
        '35': {
            rate: 0.06,
            monsters: ['monster_015', 'monster_031', 'monster_038', 'monster_022'],
            quantity: [3, 8],
            level: 35,
        },
        '36': {
            rate: 0.06,
            monsters: ['monster_032', 'monster_025', 'monster_033', 'monster_053'],
            featuredMonster: 'monster_032',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 36,
        },
        '37': {
            rate: 0.06,
            monsters: ['monster_025', 'monster_032', 'monster_033', 'monster_053'],
            featuredMonster: 'monster_025',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 37,
        },
        '38': {
            rate: 0.06,
            monsters: ['monster_033', 'monster_032', 'monster_025', 'monster_053'],
            featuredMonster: 'monster_033',
            featuredRate: 0.8,
            quantity: [3, 10],
            level: 38,
        },
        '39': {
            rate: 0.06,
            monsters: ['monster_053', 'monster_032', 'monster_025', 'monster_033'],
            featuredMonster: 'monster_053',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 39,
        },
        '40': {
            rate: 0.06,
            monsters: ['monster_032', 'monster_025', 'monster_033', 'monster_053'],
            quantity: [3, 8],
            level: 40,
        },
        '41': {
            rate: 0.06,
            monsters: ['monster_026', 'monster_013', 'monster_036', 'monster_046'],
            featuredMonster: 'monster_026',
            featuredRate: 0.8,
            quantity: [3, 10],
            level: 41,
        },
        '42': {
            rate: 0.06,
            monsters: ['monster_013', 'monster_026', 'monster_036', 'monster_046'],
            featuredMonster: 'monster_013',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 42,
        },
        '43': {
            rate: 0.06,
            monsters: ['monster_036', 'monster_026', 'monster_013', 'monster_046'],
            featuredMonster: 'monster_036',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 43,
        },
        '44': {
            rate: 0.06,
            monsters: ['monster_046', 'monster_026', 'monster_013', 'monster_036'],
            featuredMonster: 'monster_046',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 44,
        },
        '45': {
            rate: 0.06,
            monsters: ['monster_026', 'monster_013', 'monster_036', 'monster_046'],
            quantity: [3, 8],
            level: 45,
        },
        '46': {
            rate: 0.06,
            monsters: ['monster_048', 'monster_034', 'monster_047', 'monster_053', 'monster_040'],
            featuredMonster: 'monster_048',
            featuredRate: 0.8,
            quantity: [3, 10],
            level: 46,
        },
        '47': {
            rate: 0.06,
            monsters: ['monster_034', 'monster_048', 'monster_047', 'monster_053', 'monster_040'],
            featuredMonster: 'monster_034',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 47,
        },
        '48': {
            rate: 0.06,
            monsters: ['monster_047', 'monster_048', 'monster_034', 'monster_053', 'monster_040'],
            featuredMonster: 'monster_047',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 48,
        },
        '49': {
            rate: 0.06,
            monsters: ['monster_040', 'monster_048', 'monster_034', 'monster_047', 'monster_053'],
            featuredMonster: 'monster_040',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 49,
        },
        '50': {
            rate: 0.06,
            monsters: ['monster_048', 'monster_034', 'monster_047', 'monster_053', 'monster_040'],
            quantity: [3, 8],
            level: 50,
        },
        '51': {
            rate: 0.06,
            monsters: ['monster_012', 'monster_039', 'monster_008', 'monster_052'],
            featuredMonster: 'monster_012',
            featuredRate: 0.8,
            quantity: [3, 10],
            level: 51,
        },
        '52': {
            rate: 0.06,
            monsters: ['monster_039', 'monster_012', 'monster_008', 'monster_052'],
            featuredMonster: 'monster_039',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 52,
        },
        '53': {
            rate: 0.06,
            monsters: ['monster_008', 'monster_012', 'monster_039', 'monster_052'],
            featuredMonster: 'monster_008',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 53,
        },
        '54': {
            rate: 0.06,
            monsters: ['monster_052', 'monster_012', 'monster_039', 'monster_008'],
            featuredMonster: 'monster_052',
            featuredRate: 0.8,
            quantity: [3, 8],
            level: 54,
        },
        '55': {
            rate: 0.06,
            monsters: ['monster_012', 'monster_039', 'monster_008', 'monster_052'],
            quantity: [3, 8],
            level: 55,
        },
        '56': {
            rate: 0.06,
            monsters: ['monster_012', 'monster_039', 'monster_008', 'monster_052'],
            quantity: [3, 8],
            level: 56,
        },
    },
    loadedChunks: new Set(),
    chunkGroups: new Map(),
    floorMatPool: [],
    wallMats: null,
    sharedWallGeo: null,
    sharedFloorGeo: null,
    chunkLoadQueue: [],
    chunkLoadScheduled: false,
    three: {
        scene: null, camera: null, renderer: null, wallGroup: null, floorGroup: null, playerBillboard: null, playerSprite: null, bodyCanvas: null, bodyTexture: null, portalMesh: null, portalParticles: null, portalCanvas: null, portalTexture: null, portalState: null, portal3DParticleState: null, floorNpcSprites: [], chatBillboard: null, chatTexture: null, lastRenderedMsg: "", keys: {},
        remotePlayerSprites: {},
        cameraAngleX: 0, cameraAngleY: 0.8, cameraDistance: 6.5, isViewDragging: false, lastTouchX: 0, lastTouchY: 0, activeViewTouches: {}, startTouchDist: 0, isPinchZooming: false,
        px: 3, py: 3, lastSentGridX: 3, lastSentGridY: 3,
        isMovingState: false, startX: 3, startY: 3, targetGridX: 3, targetGridY: 3, moveProgress: 0, moveStartTime: 0, moveDurationMs: MAP004_MOVE_STRAIGHT_MS, moveFromParty: false, visualX: 3.5, visualY: 3.5,
        safeStepsRemaining: 5, lastMoveActiveTime: 0,
        partyTrain: { frontId: null, lastFrontGrid: null }
    },

    generateLayer: function(level) {
        this.currentLevel = level;
        const themeIndex = resolveThemeIndex(level);
        this.currentTheme = this.elementThemes[themeIndex];
        this.theme.wall = this.currentTheme.wall;
        this.theme.wallInner = this.currentTheme.wallDark;
        this.theme.floor = this.currentTheme.floor;
        this.theme.border = this.currentTheme.wall;
        this.wallSeedData = [];
        for (let r = 0; r < this.height; r++) {
            this.wallSeedData[r] = [];
            for (let c = 0; c < this.width; c++) {
                this.wallSeedData[r][c] = Math.floor(Math.random() * 5);
            }
        }

        const layerGen = resolveLayerGenerator(level);
        this.collisionMapData = layerGen();

        for (const lv of MAP004_BOSS_FLOORS) {
            this[`floor${lv}BossCleared`] = false;
        }

        // 起點安全區要先開，之後先計下一層傳送點，
        // 否則 flood 會當 (3,3) 本身係牆，揀出實際行唔到嘅傳送點。
        this.ensureNodeSafety(this.origin_point.gridX, this.origin_point.gridY);
        this.ensurePartySpawnCorridor(
            this.origin_point.gridX,
            this.origin_point.gridY,
            PARTY_SPAWN_MAX_SLOTS,
            PARTY_ENTRY_DX,
            PARTY_ENTRY_DY
        );

        this.nextLevelPortal = assignNextLevelPortal(
            this.collisionMapData,
            level,
            this.width,
            this.height,
            this.origin_point.gridX,
            this.origin_point.gridY
        );

        this.ensureNodeSafety(this.treasureChest.gridX, this.treasureChest.gridY);

        // Boss 樓層：無條件開闊通道 + 守衛場地，並驗證玩家真係企得到守衛面前。
        // 舊版只喺「行唔到」嗰陣先挖，而且只挖 1 格闊嘅 L 通道，
        // 造成啲樓層睇落 boss 被牆包住、通道又窄到行得過但好難行。
        const guardKey = getMap004GuardKeyForFloor(level);
        if (guardKey) {
            const guard = this[guardKey];
            this.ensureNodeSafety(guard.gridX, guard.gridY);
            const reachable = ensureOrthogonalReachability(
                this.collisionMapData,
                this.width,
                this.height,
                this.origin_point.gridX,
                this.origin_point.gridY,
                guard.gridX,
                guard.gridY
            );
            const clickable = hasReachableCellNear(
                this.collisionMapData,
                this.width,
                this.height,
                this.origin_point.gridX,
                this.origin_point.gridY,
                guard.gridX,
                guard.gridY
            );
            if (!reachable || !clickable) {
                console.warn(
                    `[map004] ${level}F 守衛 (${guard.gridX},${guard.gridY}) 通道異常`
                    + `reachable=${reachable} clickable=${clickable}`
                );
            }
        }

        const ox = this.origin_point.gridX;
        const oy = this.origin_point.gridY;
        if (level === 1) {
            this.dailyGatherWood = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'wood');
            this.ensureNodeSafety(this.dailyGatherWood.gridX, this.dailyGatherWood.gridY);
        } else {
            this.dailyGatherWood = null;
        }
        if (level === 2) {
            this.dailyGatherThread = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'thread');
            this.ensureNodeSafety(this.dailyGatherThread.gridX, this.dailyGatherThread.gridY);
        } else {
            this.dailyGatherThread = null;
        }
        if (level === 3) {
            this.dailyGatherOre = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'ore');
            this.ensureNodeSafety(this.dailyGatherOre.gridX, this.dailyGatherOre.gridY);
        } else {
            this.dailyGatherOre = null;
        }
        if (level === 4) {
            this.dailyGatherFur = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'fur');
            this.ensureNodeSafety(this.dailyGatherFur.gridX, this.dailyGatherFur.gridY);
        } else {
            this.dailyGatherFur = null;
        }
        if (level === 11) {
            this.deepGatherWoodLv2 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'wood_lv2_11');
            this.ensureNodeSafety(this.deepGatherWoodLv2.gridX, this.deepGatherWoodLv2.gridY);
        } else {
            this.deepGatherWoodLv2 = null;
        }
        if (level === 12) {
            this.deepGatherThreadLv2 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'thread_lv2_12');
            this.ensureNodeSafety(this.deepGatherThreadLv2.gridX, this.deepGatherThreadLv2.gridY);
        } else {
            this.deepGatherThreadLv2 = null;
        }
        if (level === 13) {
            this.deepGatherOreLv2 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'ore_lv2_13');
            this.ensureNodeSafety(this.deepGatherOreLv2.gridX, this.deepGatherOreLv2.gridY);
        } else {
            this.deepGatherOreLv2 = null;
        }
        if (level === 14) {
            this.deepGatherFurLv2 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'fur_lv2_14');
            this.ensureNodeSafety(this.deepGatherFurLv2.gridX, this.deepGatherFurLv2.gridY);
        } else {
            this.deepGatherFurLv2 = null;
        }
        if (level === 21) {
            this.deepGatherWoodLv3 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'wood_lv3_21');
            this.ensureNodeSafety(this.deepGatherWoodLv3.gridX, this.deepGatherWoodLv3.gridY);
        } else {
            this.deepGatherWoodLv3 = null;
        }
        if (level === 22) {
            this.deepGatherThreadLv3 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'thread_lv3_22');
            this.ensureNodeSafety(this.deepGatherThreadLv3.gridX, this.deepGatherThreadLv3.gridY);
        } else {
            this.deepGatherThreadLv3 = null;
        }
        if (level === 23) {
            this.deepGatherOreLv3 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'ore_lv3_23');
            this.ensureNodeSafety(this.deepGatherOreLv3.gridX, this.deepGatherOreLv3.gridY);
        } else {
            this.deepGatherOreLv3 = null;
        }
        if (level === 24) {
            this.deepGatherFurLv3 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'fur_lv3_24');
            this.ensureNodeSafety(this.deepGatherFurLv3.gridX, this.deepGatherFurLv3.gridY);
        } else {
            this.deepGatherFurLv3 = null;
        }
        if (level === 31) {
            this.deepGatherWoodLv4 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'wood_lv4_31');
            this.ensureNodeSafety(this.deepGatherWoodLv4.gridX, this.deepGatherWoodLv4.gridY);
        } else {
            this.deepGatherWoodLv4 = null;
        }
        if (level === 32) {
            this.deepGatherThreadLv4 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'thread_lv4_32');
            this.ensureNodeSafety(this.deepGatherThreadLv4.gridX, this.deepGatherThreadLv4.gridY);
        } else {
            this.deepGatherThreadLv4 = null;
        }
        if (level === 33) {
            this.deepGatherOreLv4 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'ore_lv4_33');
            this.ensureNodeSafety(this.deepGatherOreLv4.gridX, this.deepGatherOreLv4.gridY);
        } else {
            this.deepGatherOreLv4 = null;
        }
        if (level === 34) {
            this.deepGatherFurLv4 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'fur_lv4_34');
            this.ensureNodeSafety(this.deepGatherFurLv4.gridX, this.deepGatherFurLv4.gridY);
        } else {
            this.deepGatherFurLv4 = null;
        }
        if (level === 41) {
            this.deepGatherWoodLv5 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'wood_lv5_41');
            this.ensureNodeSafety(this.deepGatherWoodLv5.gridX, this.deepGatherWoodLv5.gridY);
        } else {
            this.deepGatherWoodLv5 = null;
        }
        if (level === 42) {
            this.deepGatherThreadLv5 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'thread_lv5_42');
            this.ensureNodeSafety(this.deepGatherThreadLv5.gridX, this.deepGatherThreadLv5.gridY);
        } else {
            this.deepGatherThreadLv5 = null;
        }
        if (level === 43) {
            this.deepGatherOreLv5 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'ore_lv5_43');
            this.ensureNodeSafety(this.deepGatherOreLv5.gridX, this.deepGatherOreLv5.gridY);
        } else {
            this.deepGatherOreLv5 = null;
        }
        if (level === 44) {
            this.deepGatherFurLv5 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'fur_lv5_44');
            this.ensureNodeSafety(this.deepGatherFurLv5.gridX, this.deepGatherFurLv5.gridY);
        } else {
            this.deepGatherFurLv5 = null;
        }
        if (level === 51) {
            this.deepGatherWoodLv6 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'wood_lv6_51');
            this.ensureNodeSafety(this.deepGatherWoodLv6.gridX, this.deepGatherWoodLv6.gridY);
        } else {
            this.deepGatherWoodLv6 = null;
        }
        if (level === 52) {
            this.deepGatherThreadLv6 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'thread_lv6_52');
            this.ensureNodeSafety(this.deepGatherThreadLv6.gridX, this.deepGatherThreadLv6.gridY);
        } else {
            this.deepGatherThreadLv6 = null;
        }
        if (level === 53) {
            this.deepGatherOreLv6 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'ore_lv6_53');
            this.ensureNodeSafety(this.deepGatherOreLv6.gridX, this.deepGatherOreLv6.gridY);
        } else {
            this.deepGatherOreLv6 = null;
        }
        if (level === 54) {
            this.deepGatherFurLv6 = pickDailyGatherPosition(this.collisionMapData, this.width, this.height, ox, oy, 'fur_lv6_54');
            this.ensureNodeSafety(this.deepGatherFurLv6.gridX, this.deepGatherFurLv6.gridY);
        } else {
            this.deepGatherFurLv6 = null;
        }
        if (this.nextLevelPortal.active) {
            this.ensureNodeSafety(this.nextLevelPortal.gridX, this.nextLevelPortal.gridY);
        }

        if (this.three.scene) {
            this.three.scene.background = new THREE.Color(this.theme.floor);
            this.three.scene.fog = new THREE.FogExp2(this.theme.floor, 0.04);
            this.disposeFloorNpcs();
            this.disposePortalSprite();
            this.disposeAllChunks();
            this.disposeChunkMaterials();
            this.initFloorMatPool();
            this.wallMats = this.createWallMaterials3D();
            this.ensureSharedChunkGeometries();
            const px = this.three.px ?? this.origin_point.gridX;
            const py = this.three.py ?? this.origin_point.gridY;
            this.updateVisibleChunks(px, py);
            this.spawnPortalSprite();
            this.spawnFloorNpcs();
        }
    },

    ascendToFloor: function(level, options = {}) {
        const silent = !!options.silent;
        this.generateLayer(level);
        this.syncLocalPlayerFromGrid(this.origin_point.gridX, this.origin_point.gridY);
        if (window.player) {
            window.player.gridX = this.origin_point.gridX;
            window.player.gridY = this.origin_point.gridY;
            this.seedLeaderEntryTrail(this.origin_point.gridX, this.origin_point.gridY, PARTY_ENTRY_DX, PARTY_ENTRY_DY);
        }
        if (typeof window.sendPlayerState === 'function' && window.player) {
            window.sendPlayerState(window.player);
        }
        if (!silent) {
            if (typeof window.toast === 'function') {
                window.toast(`成功進入【${this.currentTheme.name}】第 ${this.currentLevel} 層！`, { tone: 'ok' });
            }
        }
    },

    createWallMaterials3D: function() {
        let glowColor = this.theme.wall, darkBg = this.theme.wallInner, wallMaterialsMap = {};
        let sideCanvas = document.createElement('canvas');
        sideCanvas.width = 64; sideCanvas.height = 64;
        let sCtx = sideCanvas.getContext('2d');
        sCtx.fillStyle = darkBg; sCtx.fillRect(0, 0, 64, 64);
        sCtx.strokeStyle = glowColor; sCtx.lineWidth = 1.5;
        sCtx.beginPath();
        for (let h = 0; h <= 64; h += 16) { sCtx.moveTo(0, h); sCtx.lineTo(64, h); }
        sCtx.stroke();
        sCtx.beginPath();
        for (let h = 0; h < 64; h += 16) {
            if ((h / 16) % 2 === 1) {
                sCtx.moveTo(32, h); sCtx.lineTo(32, h + 16);
                sCtx.moveTo(0, h); sCtx.lineTo(0, h + 16);
                sCtx.moveTo(64, h); sCtx.lineTo(64, h + 16);
            } else {
                sCtx.moveTo(16, h); sCtx.lineTo(16, h + 16);
                sCtx.moveTo(48, h); sCtx.lineTo(48, h + 16);
            }
        }
        sCtx.stroke();
        let sideTex = new THREE.CanvasTexture(sideCanvas);
        const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.5, emissive: new THREE.Color(glowColor), emissiveIntensity: 0.25 });
        for (let i = 0; i < 5; i++) {
            let topCanvas = document.createElement('canvas');
            topCanvas.width = 32; topCanvas.height = 32;
            let tCtx = topCanvas.getContext('2d');
            tCtx.fillStyle = darkBg; tCtx.fillRect(0, 0, 32, 32);
            tCtx.fillStyle = glowColor + "33";
            let density = 25 + i * 12;
            for (let p = 0; p < density; p++) tCtx.fillRect(Math.floor(Math.random() * 28) + 2, Math.floor(Math.random() * 28) + 2, Math.random() * 3 + 1, Math.random() * 3 + 1);
            tCtx.strokeStyle = "rgba(0, 0, 0, 0.85)"; tCtx.lineWidth = 1.3;
            for (let c = 0; c < 3; c++) {
                tCtx.beginPath();
                let sx = Math.random() * 32, sy = Math.random() * 32;
                tCtx.moveTo(sx, sy);
                tCtx.lineTo(sx + (Math.random() * 12 - 6), sy + (Math.random() * 12 - 6));
                tCtx.stroke();
            }
            let topTex = new THREE.CanvasTexture(topCanvas);
            const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.6 });
            wallMaterialsMap[i] = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
        }
        return wallMaterialsMap;
    },

    generateSingleRandomFloorMaterial: function() {
        let canvas = document.createElement('canvas');
        canvas.width = 64; canvas.height = 64;
        let fCtx = canvas.getContext('2d');
        fCtx.fillStyle = this.theme.floor; fCtx.fillRect(0, 0, 64, 64);
        let brownTones = ["#4a3319", "#5c401f", "#3d2510", "#8b5a2b"];
        for (let i = 0; i < 4; i++) {
            fCtx.fillStyle = brownTones[Math.floor(Math.random() * brownTones.length)] + "66";
            fCtx.fillRect(Math.random() * 64, Math.random() * 64, Math.random() * 24 + 6, Math.random() * 24 + 6);
        }
        fCtx.strokeStyle = "rgba(0, 0, 0, 0.9)"; fCtx.lineWidth = 2.5;
        fCtx.strokeRect(0, 0, 64, 64);
        fCtx.beginPath(); fCtx.moveTo(0, 32); fCtx.lineTo(64, 32); fCtx.moveTo(32, 0); fCtx.lineTo(32, 64); fCtx.stroke();
        let floorTex = new THREE.CanvasTexture(canvas);
        return new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7 });
    },

    initThreeJS: function() {
        const container = document.getElementById('gameCanvas-container');
        if (!container) return;
        // 重建 scene 前先清走舊遠端 sprite（可能掛喺舊 scene）
        if (this.three?.remotePlayerSprites) {
            for (const id of Object.keys(this.three.remotePlayerSprites)) {
                this.removeRemotePlayer3D(id);
            }
            this.three.remotePlayerSprites = {};
        }
        if (this.three.renderer) this.three.renderer.domElement.remove();

        this.loadedChunks.clear();
        this.chunkGroups.clear();
        this.chunkLoadQueue = [];
        this.chunkLoadScheduled = false;
        this.three.portalMesh = null;
        this.three.portalParticles = null;
        this.three.portalCanvas = null;
        this.three.portalTexture = null;
        this.three.portalState = null;
        this.three.portal3DParticleState = null;
        this.three.floorNpcSprites = [];
        this.sharedWallGeo = null;
        this.sharedFloorGeo = null;

        this.three.scene = new THREE.Scene();
        this.three.scene.background = new THREE.Color(this.theme.floor);
        this.three.scene.fog = new THREE.FogExp2(this.theme.floor, 0.04);

        this.three.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
        this.three.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        this.three.renderer.setSize(320, 320);
        this.three.renderer.domElement.style.cssText = `border: 2px solid ${this.theme.wall}; border-radius: 4px; position: absolute; top: 0; left: 0; z-index: 1`;
        container.appendChild(this.three.renderer.domElement);

        this.setupMap3D2TouchAndMouseControls(this.three.renderer.domElement);
        this.three.scene.add(new THREE.AmbientLight(0xaaaaaa));
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.4);
        dirLight.position.set(10, 20, 10);
        this.three.scene.add(dirLight);

        this.three.wallGroup = new THREE.Group();
        this.three.floorGroup = new THREE.Group();
        this.three.scene.add(this.three.wallGroup);
        this.three.scene.add(this.three.floorGroup);
        this.initFloorMatPool();
        this.wallMats = this.createWallMaterials3D();
        this.ensureSharedChunkGeometries();
        const initPx = window.player ? Math.floor(window.player.gridX) : this.origin_point.gridX;
        const initPy = window.player ? Math.floor(window.player.gridY) : this.origin_point.gridY;
        this.updateVisibleChunks(initPx, initPy);
        this.spawnPortalSprite();
        this.spawnFloorNpcs();

        this.three.bodyCanvas = document.createElement('canvas');
        this.three.bodyCanvas.width = 128; this.three.bodyCanvas.height = 128;
        this.three.bodyTexture = new THREE.CanvasTexture(this.three.bodyCanvas);
        this.three.bodyTexture.magFilter = THREE.NearestFilter; this.three.bodyTexture.minFilter = THREE.NearestFilter;

        this.three.playerSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.three.bodyTexture, transparent: true, depthTest: true }));
        this.three.playerSprite.scale.set(1.8, 1.8, 1);
        this.three.playerSprite.renderOrder = 999;
        if (this.three.playerSprite.center) this.three.playerSprite.center.set(0.5, 0);
        this.three.scene.add(this.three.playerSprite);

        const nameCanvas = document.createElement('canvas');
        nameCanvas.width = 128; nameCanvas.height = 48;
        const nCtx = nameCanvas.getContext('2d');
        const initAdvTitle = getMap004PlayerAdvTitle(window.player);
        paintMap004NameLabel(nCtx, nameCanvas.width, nameCanvas.height, window.player ? window.player.name : "Hero", MAP004_NAME_COLOR_SELF, initAdvTitle);
        const txtTexture = new THREE.CanvasTexture(nameCanvas);
        txtTexture.magFilter = THREE.NearestFilter;
        txtTexture.minFilter = THREE.NearestFilter;
        this.three.nameCanvas = nameCanvas;
        this.three.nameTexture = txtTexture;
        this.three.lastLocalNameKey = (window.player ? window.player.name : "Hero") + '|' + initAdvTitle;
        this.three.playerBillboard = new THREE.Sprite(createMap004LabelMaterial(txtTexture));
        applyMap004NameBillboardLayout(this.three.playerBillboard);
        this.three.playerBillboard.renderOrder = 1100;
        this.three.scene.add(this.three.playerBillboard);

        const cCanvas = document.createElement('canvas');
        cCanvas.width = 256; cCanvas.height = 64;
        this.three.chatTexture = new THREE.CanvasTexture(cCanvas);
        this.three.chatBillboard = new THREE.Sprite(createMap004LabelMaterial(this.three.chatTexture));
        this.three.chatBillboard.scale.set(3.5, 0.85, 1);
        this.three.chatBillboard.visible = false;
        this.three.chatBillboard.renderOrder = 1200;
        this.three.scene.add(this.three.chatBillboard);

        this.setupKeyboardOverride();
        this.setupPartyJoinControls(this.three.renderer.domElement);

        if (!window.playerImages || window.playerImages.length === 0) {
            const modelNames = ['character/player_model01.webp','character/player_model02.webp','character/player_model03.webp','character/player_model04.webp','character/player_model05.webp','character/player_model06.webp','character/player_model07.webp','character/player_model08.webp','character/player_model09.webp','character/player_model10.webp'];
            const idleNames = ['character/player_idle01.webp','character/player_idle02.webp','character/player_idle03.webp','character/player_idle04.webp','character/player_idle05.webp','character/player_idle06.webp','character/player_idle07.webp','character/player_idle08.webp','character/player_idle09.webp','character/player_idle10.webp'];
            const loadImg = src => new Promise(res => { const img = new Image(); img.src = src; img.onload = () => res(img); });
            Promise.all(modelNames.map(loadImg)).then(res => { window.playerImages = res; });
            Promise.all(idleNames.map(loadImg)).then(res => { window.idleImages = res; });
        }

        if (window.player) {
            this.three.px = Math.floor(window.player.gridX); this.three.py = Math.floor(window.player.gridY);
            this.three.startX = this.three.px; this.three.startY = this.three.py;
            this.three.targetGridX = this.three.px; this.three.targetGridY = this.three.py;
            this.three.lastSentGridX = this.three.px; this.three.lastSentGridY = this.three.py;
            this.three.visualX = this.three.px + 0.5; this.three.visualY = this.three.py + 0.5;
        }

        const self = this;
        function renderLoop3D() {
            if (window.currentMapConfig && window.currentMapConfig.mapId === 'map004') {
                requestAnimationFrame(renderLoop3D);
                self.update3DPlayerMovementTick();
                if (window.player && self.three.playerSprite) {
                    const battling = !!window.isBattling;
                    if (self.three.playerSprite) self.three.playerSprite.visible = !battling;
                    if (self.three.playerBillboard) self.three.playerBillboard.visible = !battling;
                    if (self.three.portalMesh) self.three.portalMesh.visible = !battling;
                    if (self.three.portalParticles) self.three.portalParticles.visible = !battling;
                    for (const npc of self.three.floorNpcSprites || []) {
                        if (npc.sprite) npc.sprite.visible = !battling;
                        if (npc.billboard) npc.billboard.visible = !battling;
                    }
                    if (self.three.chatBillboard && battling) self.three.chatBillboard.visible = false;

                    if (!battling) {
                        const tx = self.three.visualX * self.unitSize, tz = self.three.visualY * self.unitSize;
                        self.three.playerSprite.position.set(tx, 0.02, tz);
                        self.three.camera.position.x = tx + self.three.cameraDistance * Math.sin(self.three.cameraAngleX) * Math.cos(self.three.cameraAngleY);
                        self.three.camera.position.z = tz + self.three.cameraDistance * Math.cos(self.three.cameraAngleX) * Math.cos(self.three.cameraAngleY);
                        self.three.camera.position.y = self.three.cameraDistance * Math.sin(self.three.cameraAngleY);
                        self.three.camera.lookAt(tx, 0.3, tz);
                        const vOffset = new THREE.Vector3(0, MAP004_NAME_HEAD_OFFSET, 0);
                        vOffset.applyQuaternion(self.three.camera.quaternion);
                        const headPos = (new THREE.Vector3(tx, 0, tz)).add(vOffset);
                        if (self.three.playerBillboard) {
                            self.updateLocalPlayerNameLabel();
                            self.three.playerBillboard.position.copy(headPos);
                        }
                        self.update3DChatBubbleTick(headPos);
                        self.updatePlayerSpriteTexture();
                        self.updateFloorNpcSprites();
                        self.updateMiniPortalSprite(performance.now());
                        self.updateRemotePlayers3D();
                        updateLocationHud();
                    } else {
                        self.updateRemotePlayers3D();
                    }
                }
                self.three.renderer.render(self.three.scene, self.three.camera);
            }
        }
        renderLoop3D();
    },

    refreshRemotePlayersAfterBattle: function() {
        if (!this.three?.remotePlayerSprites) return;
        for (const id of Object.keys(this.three.remotePlayerSprites)) {
            this.removeRemotePlayer3D(id);
        }
        if (window.currentMapConfig?.mapId === 'map004') {
            this.updateRemotePlayers3D();
        }
    },

    _remoteSpriteInScene: function(remote) {
        return !!(remote?.sprite && this.three?.scene?.children?.includes(remote.sprite));
    },

    updateRemotePlayers3D: function() {
        if (!allPlayers || !this.three.scene) return;
        const now = performance.now();
        const remotes = getRemotePlayersForRender('map004');
        const activeIds = new Set();

        for (const p of remotes) {
            const id = p?.id;
            if (!id || id === myId) continue;

            if (p.currentMapId !== 'map004') {
                this.removeRemotePlayer3D(id);
                continue;
            }

            if (Number(p.map004Level ?? 1) !== Number(this.currentLevel ?? 1)) {
                this.removeRemotePlayer3D(id);
                continue;
            }

            activeIds.add(id);

            let remote = this.three.remotePlayerSprites[id];
            if (!remote || !this._remoteSpriteInScene(remote)) {
                if (remote) this.removeRemotePlayer3D(id);
                remote = this.createRemotePlayer3D(p);
                this.three.remotePlayerSprites[id] = remote;
            }

            let tx, tz;
            let useTrainVisual = false;

            if (p.isBattling) {
                delete remote.trainVisual;
                delete p._trainVisualDir;
                tx = (p.gridX + 0.5) * this.unitSize;
                tz = (p.gridY + 0.5) * this.unitSize;
                p._isActuallyMoving3D = false;
            } else if (this.shouldUsePartyTrainVisual(p)) {
                const leader = this.getPartyLeaderRef(p);
                const slotsBack = this.getPlayerSlotsBehindLeader(p);
                const chainPos = leader ? this.getChainVisualPos(leader, slotsBack, now) : null;
                if (chainPos) {
                    const lagSteps = Math.abs(chainPos.gx - (remote.trainVisual?.gx ?? chainPos.gx))
                        + Math.abs(chainPos.gy - (remote.trainVisual?.gy ?? chainPos.gy));
                    if (lagSteps > 2) {
                        remote.trainVisual = this.tickPartyTrainVisual(
                            remote.trainVisual,
                            chainPos.gx,
                            chainPos.gy,
                            now
                        );
                        const v = remote.trainVisual;
                        tx = v.visualX * this.unitSize;
                        tz = v.visualY * this.unitSize;
                        p._isActuallyMoving3D = !!v.isMoving || chainPos.isMoving;
                        p._trainVisualDir = v.isMoving
                            ? { dx: v.toX - v.fromX, dy: v.toY - v.fromY }
                            : chainPos.dir;
                    } else {
                        tx = chainPos.visualX * this.unitSize;
                        tz = chainPos.visualY * this.unitSize;
                        p._isActuallyMoving3D = chainPos.isMoving;
                        p._trainVisualDir = chainPos.dir;
                    }
                    useTrainVisual = true;
                }
            }

            if (!useTrainVisual && !p.isBattling) {
                delete remote.trainVisual;
                delete p._trainVisualDir;
                const interp = getRemotePlayerInterpolation(p, now);
                if (interp) {
                    tx = (interp.fromX + (interp.toX - interp.fromX) * interp.prog + 0.5) * this.unitSize;
                    tz = (interp.fromY + (interp.toY - interp.fromY) * interp.prog + 0.5) * this.unitSize;
                    const sliding = interp.prog < 1 && (interp.fromX !== interp.toX || interp.fromY !== interp.toY);
                    p._isActuallyMoving3D = sliding || !!p.isMoving || !!p._visualMoving
                        || isRemotePlayerVisuallyMoving(p, now);
                } else {
                    const gx = (p.isMoving && p.targetGridX != null) ? p.targetGridX : p.gridX;
                    const gy = (p.isMoving && p.targetGridY != null) ? p.targetGridY : p.gridY;
                    tx = (gx + 0.5) * this.unitSize;
                    tz = (gy + 0.5) * this.unitSize;
                    p._isActuallyMoving3D = !!p.isMoving || !!p._visualMoving
                        || isRemotePlayerVisuallyMoving(p, now);
                }
            }
            remote.sprite.position.set(tx, 0.02, tz);
            if (remote.pickRing) {
                remote.pickRing.position.set(tx, 0.04, tz);
                const pickMode = !!(window.isJoinMode || window.isFriendMode || window.isTradeMode || window.isPvpMode);
                remote.pickRing.visible = pickMode && !p.isBattling;
                if (pickMode && remote.pickRing.material) {
                    const col = (typeof window.getInteractionHighlightColor === 'function'
                        && window.getInteractionHighlightColor()?.hex) || 0xffd246;
                    remote.pickRing.material.color.setHex(col);
                    const pulse = 0.65 + 0.2 * Math.sin(now / 180);
                    remote.pickRing.material.opacity = pulse;
                    const s = 0.95 + 0.08 * Math.sin(now / 180);
                    remote.pickRing.scale.set(s, 1, s);
                }
            }
            const vOffset = new THREE.Vector3(0, MAP004_NAME_HEAD_OFFSET, 0);
            vOffset.applyQuaternion(this.three.camera.quaternion);
            const headPos = (new THREE.Vector3(tx, 0, tz)).add(vOffset);
            remote.billboard.position.copy(headPos);
            this.updateRemotePlayerNameLabel(remote, p);
            this.updateRemotePlayerChatBubble(remote, p, headPos);
            this.updateOtherPlayerSpriteTexture(id, p);
            this.updateRemotePlayerPet3D(remote, p, now);
        }
        for (const id in this.three.remotePlayerSprites) {
            if (!activeIds.has(id)) this.removeRemotePlayer3D(id);
        }
    },

    createRemotePlayer3D: function(p) {
        const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
        const texture = new THREE.CanvasTexture(canvas); texture.magFilter = THREE.NearestFilter; texture.minFilter = THREE.NearestFilter;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
        sprite.scale.set(1.8, 1.8, 1);
        sprite.renderOrder = 1000;
        if (sprite.center) sprite.center.set(0.5, 0);
        this.three.scene.add(sprite);

        const nameCanvas = document.createElement('canvas'); nameCanvas.width = 128; nameCanvas.height = 48;
        const nCtx = nameCanvas.getContext('2d');
        const remoteAdvTitle = getMap004PlayerAdvTitle(p);
        paintMap004NameLabel(nCtx, nameCanvas.width, nameCanvas.height, p.name || p.char_name || "Player", MAP004_NAME_COLOR_OTHER, remoteAdvTitle);
        const nameTexture = new THREE.CanvasTexture(nameCanvas);
        nameTexture.magFilter = THREE.NearestFilter;
        nameTexture.minFilter = THREE.NearestFilter;
        const billboard = new THREE.Sprite(createMap004LabelMaterial(nameTexture));
        applyMap004NameBillboardLayout(billboard);
        billboard.renderOrder = 1100;
        this.three.scene.add(billboard);

        const chatCanvas = document.createElement('canvas');
        chatCanvas.width = 256;
        chatCanvas.height = 64;
        const chatTexture = new THREE.CanvasTexture(chatCanvas);
        const chatBillboard = new THREE.Sprite(createMap004LabelMaterial(chatTexture));
        chatBillboard.scale.set(3.5, 0.85, 1);
        chatBillboard.visible = false;
        chatBillboard.renderOrder = 1200;
        this.three.scene.add(chatBillboard);

        sprite.userData.playerId = p.id || null;
        billboard.userData.playerId = p.id || null;

        const ringGeo = new THREE.RingGeometry(0.55, 0.85, 32);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0xffd246,
            transparent: true,
            opacity: 0.75,
            depthWrite: false,
            side: THREE.DoubleSide,
        });
        const pickRing = new THREE.Mesh(ringGeo, ringMat);
        pickRing.position.y = 0.04;
        pickRing.visible = false;
        pickRing.renderOrder = 900;
        pickRing.userData.playerId = p.id || null;
        this.three.scene.add(pickRing);

        return {
            sprite,
            billboard,
            pickRing,
            texture,
            canvas,
            nameCanvas,
            nameTexture,
            chatCanvas,
            chatTexture,
            chatBillboard,
            petSprite: null,
            petCanvas: null,
            petTexture: null,
            lastPetMonsterId: null,
            lastPetAnim: null,
            lastPetScale: null,
            lastName: p.name || p.char_name || "Player",
            lastNameKey: (p.name || p.char_name || "Player") + '|' + remoteAdvTitle,
            lastRenderedMsg: "",
            lastBubbleMode: null
        };
    },

    updateRemotePlayerPet3D: function(remote, p, now) {
        if (!remote?.petSprite) return;
        if (!shouldShowPetForPlayer(p) || !p.active_pet?.monster_id || p.isBattling) {
            remote.petSprite.visible = false;
            return;
        }
        const petPos = getPetRenderPosition(p, now, 1, false);
        if (!petPos) {
            remote.petSprite.visible = false;
            return;
        }
        const px = petPos.x * this.unitSize;
        const pz = petPos.y * this.unitSize;
        remote.petSprite.position.set(px, 0.01, pz);
        remote.petSprite.visible = true;
        const rawScale = Number(p.active_pet?.scale);
        const petScale = Math.max(0.3, Math.min(2.5, Number.isFinite(rawScale) ? rawScale : 1));
        remote.petSprite.scale.set(1.4 * petScale, 1.4 * petScale, 1);

        let mIdStr = String(p.active_pet.monster_id);
        const petSkin = resolvePetSkin(mIdStr);
        const anim = petPos.moving ? 'RUN' : 'IDLE';
        if (!Number.isFinite(petSkin)) return;
        if (remote.lastPetMonsterId === petSkin && remote.lastPetAnim === anim && remote.lastPetScale === petScale) return;
        remote.lastPetMonsterId = petSkin;
        remote.lastPetAnim = anim;
        remote.lastPetScale = petScale;
        const ctx = remote.petCanvas.getContext('2d');
        ctx.clearRect(0, 0, 128, 128);
        ctx.save();
        ctx.translate(64, 124);
        map004PetRenderer.draw(ctx, petSkin, anim, 1.2 * petScale, p.face === -1);
        ctx.restore();
        remote.petTexture.needsUpdate = true;
    },

    removeRemotePlayer3D: function(id) {
        const remote = this.three.remotePlayerSprites[id];
        if (remote) {
            this.three.scene.remove(remote.sprite);
            this.three.scene.remove(remote.billboard);
            if (remote.pickRing) {
                this.three.scene.remove(remote.pickRing);
                remote.pickRing.geometry?.dispose();
                remote.pickRing.material?.dispose();
            }
            if (remote.chatBillboard) this.three.scene.remove(remote.chatBillboard);
            if (remote.petSprite) this.three.scene.remove(remote.petSprite);
            remote.texture?.dispose();
            remote.nameTexture?.dispose();
            remote.chatTexture?.dispose();
            remote.petTexture?.dispose();
            remote.billboard?.material?.dispose();
            remote.chatBillboard?.material?.dispose();
            remote.petSprite?.material?.dispose();
            delete this.three.remotePlayerSprites[id];
        }
    },

    updateOtherPlayerSpriteTexture: function(id, p) {
        const remote = this.three.remotePlayerSprites[id];
        if (!remote) return;
        const bCtx = remote.canvas.getContext('2d');
        bCtx.clearRect(0, 0, 128, 128);
        const now = performance.now();
        const interp = getRemotePlayerInterpolation(p, now);
        const cameraAngleX = this.three.cameraAngleX || 0;

        let worldDX = 0;
        let worldDY = 0;
        if (p._trainVisualDir) {
            worldDX = p._trainVisualDir.dx;
            worldDY = p._trainVisualDir.dy;
        } else if (interp) {
            worldDX = interp.toX - interp.fromX;
            worldDY = interp.toY - interp.fromY;
        }

        let curV = p.currentView || p.view || "DOWN";
        let drawFace = p.face || 1;
        if (worldDX !== 0 || worldDY !== 0) {
            const screenView = worldGridDeltaToScreenView(worldDX, worldDY, cameraAngleX, p.face || 1);
            curV = screenView.currentView;
            drawFace = screenView.face;
            remote.lastScreenView = curV;
            remote.lastDrawFace = drawFace;
        } else if (remote.lastScreenView) {
            curV = remote.lastScreenView;
            drawFace = remote.lastDrawFace ?? drawFace;
        }

        const interpSliding = !!(interp && interp.prog < 1 && (interp.toX !== interp.fromX || interp.toY !== interp.fromY));
        const trainSliding = !!(remote.trainVisual && remote.trainVisual.isMoving);
        const networkWalking = !!(p.isMoving || p._visualMoving || p._isActuallyMoving3D
            || isRemotePlayerVisuallyMoving(p, now));
        const activelyMoving = interpSliding || trainSliding || networkWalking;

        if (activelyMoving) {
            remote.lastMoveActiveTime = now;
        }

        const useWalkAnim = activelyMoving ||
            (remote.lastMoveActiveTime != null && (now - remote.lastMoveActiveTime) < MAP004_REMOTE_WALK_HOLD_MS);

        const modelIdx = Math.min(Math.max(parseInt(p.skin_id) || 0, 0), 9);
        let img = window.playerImages && window.playerImages[modelIdx]?.complete && window.idleImages && window.idleImages[modelIdx]?.complete ? (useWalkAnim ? window.playerImages[modelIdx] : window.idleImages[modelIdx]) : null;
        if (!img) {
            bCtx.fillStyle = "#ff0000"; bCtx.fillRect(48, 48, 32, 32);
            remote.texture.needsUpdate = true;
            return;
        }
        const directionRows3D = { UP: { row: 0, flip: false }, back: { row: 0, flip: false }, DOWN_RIGHT: { row: 1, flip: false }, "down-right": { row: 1, flip: false }, DOWN_LEFT: { row: 1, flip: true }, "down-left": { row: 1, flip: true }, DOWN: { row: 2, flip: false }, front: { row: 2, flip: false }, UP_RIGHT: { row: 3, flip: false }, "up-right": { row: 3, flip: false }, UP_LEFT: { row: 3, flip: true }, "up-left": { row: 3, flip: true }, RIGHT: { row: 4, flip: false }, side: { row: 4, flip: drawFace === -1 }, LEFT: { row: 4, flip: true } };
        let dirConfig = directionRows3D[curV] || directionRows3D.DOWN;
        let f = Math.floor(Date.now() / (useWalkAnim ? 150 : 333)) % 6;
        const isRemoteGhost = Number(p.is_ghost) === 1 && Number(p.ghost_floor) > 0;
        bCtx.save();
        if (isRemoteGhost) bCtx.globalAlpha = 0.55;
        if (dirConfig.flip) {
            bCtx.translate(64, 64);
            bCtx.scale(-1, 1);
            bCtx.drawImage(img, f * 128, useWalkAnim ? dirConfig.row * 128 : 0, 128, 128, -64, -64, 128, 128);
        } else {
            bCtx.drawImage(img, f * 128, useWalkAnim ? dirConfig.row * 128 : 0, 128, 128, 0, 0, 128, 128);
        }
        if (isRemoteGhost) {
            // 金色光環
            bCtx.globalAlpha = 0.7;
            const grad = bCtx.createRadialGradient(64, 32, 4, 64, 32, 28);
            grad.addColorStop(0, 'rgba(255, 215, 0, 0.9)');
            grad.addColorStop(0.6, 'rgba(255, 215, 0, 0.3)');
            grad.addColorStop(1, 'rgba(255, 215, 0, 0)');
            bCtx.fillStyle = grad;
            bCtx.beginPath();
            bCtx.arc(64, 32, 28, 0, Math.PI * 2);
            bCtx.fill();
        }
        bCtx.restore();
        remote.texture.needsUpdate = true;
    },

    updateLocalPlayerNameLabel: function() {
        if (!this.three.nameCanvas || !this.three.nameTexture || !window.player) return;
        const displayName = window.player.name || window.player.char_name || 'Hero';
        const advTitle = getMap004PlayerAdvTitle(window.player);
        const labelKey = displayName + '|' + advTitle;
        if (this.three.lastLocalNameKey === labelKey) return;
        this.three.lastLocalNameKey = labelKey;
        const ctx = this.three.nameCanvas.getContext('2d');
        paintMap004NameLabel(ctx, this.three.nameCanvas.width, this.three.nameCanvas.height, displayName, MAP004_NAME_COLOR_SELF, advTitle);
        this.three.nameTexture.needsUpdate = true;
    },

    updateRemotePlayerNameLabel: function(remote, p) {
        const displayName = p.name || p.char_name || 'Player';
        const advTitle = getMap004PlayerAdvTitle(p);
        const labelKey = displayName + '|' + advTitle;
        if (remote.lastNameKey === labelKey) return;
        remote.lastNameKey = labelKey;
        remote.lastName = displayName;
        const ctx = remote.nameCanvas.getContext('2d');
        paintMap004NameLabel(ctx, remote.nameCanvas.width, remote.nameCanvas.height, displayName, MAP004_NAME_COLOR_OTHER, advTitle);
        remote.nameTexture.needsUpdate = true;
    },

    updateRemotePlayerChatBubble: function(remote, p, headPos) {
        if (!remote.chatBillboard || !remote.chatCanvas) return;
        const msg = p.msg || "";
        const mt = p.msgTime || 0;
        const now = Date.now();
        const chatActive = !!(msg && mt && now - mt <= 4000);
        const battleActive = !!p.isBattling;

        remote.billboard.visible = !chatActive && !battleActive;

        if (battleActive) {
            const battleEmoji = p.battleBubbleEmoji || '⚔️';
            remote.chatBillboard.scale.set(MAP004_BATTLE_BUBBLE_SCALE.x, MAP004_BATTLE_BUBBLE_SCALE.y, 1);
            remote.chatBillboard.position.copy(headPos);
            remote.chatBillboard.visible = true;
            if (remote.lastBubbleMode !== 'battle' || remote.lastBattleEmoji !== battleEmoji) {
                remote.lastBubbleMode = 'battle';
                remote.lastBattleEmoji = battleEmoji;
                remote.lastRenderedMsg = '';
                const ctx = remote.chatCanvas.getContext('2d');
                paintMap004BattleBubble(ctx, remote.chatCanvas.width, remote.chatCanvas.height, battleEmoji);
                remote.chatTexture.needsUpdate = true;
            }
            return;
        }

        remote.chatBillboard.scale.set(MAP004_CHAT_BUBBLE_SCALE.x, MAP004_CHAT_BUBBLE_SCALE.y, 1);

        if (!chatActive) {
            remote.chatBillboard.visible = false;
            remote.lastBubbleMode = null;
            return;
        }

        remote.lastBubbleMode = 'chat';
        remote.chatBillboard.position.copy(headPos);
        remote.chatBillboard.visible = true;
        if (remote.lastRenderedMsg === msg) return;
        remote.lastRenderedMsg = msg;
        const ctx = remote.chatCanvas.getContext('2d');
        paintMap004ChatBubble(ctx, remote.chatCanvas.width, remote.chatCanvas.height, msg);
        remote.chatTexture.needsUpdate = true;
    },

    update3DChatBubbleTick: function(headPos) {
        if (!window.player || !this.three.chatBillboard) return;
        const msg = window.player.msg || "";
        const mt = window.player.msgTime || 0;
        const now = Date.now();
        const chatActive = !!(msg && mt && now - mt <= 4000);
        if (this.three.playerBillboard) {
            this.three.playerBillboard.visible = !chatActive;
        }
        if (!chatActive) {
            this.three.chatBillboard.visible = false;
            return;
        }
        this.three.chatBillboard.position.copy(headPos);
        this.three.chatBillboard.visible = true;
        if (this.three.lastRenderedMsg === msg) return;
        this.three.lastRenderedMsg = msg;
        const ctx = this.three.chatTexture.image.getContext('2d');
        paintMap004ChatBubble(ctx, 256, 64, msg);
        this.three.chatTexture.needsUpdate = true;
    },

    setupMap3D2TouchAndMouseControls: function(element) {
        const self = this;
        const notifyTutorialCam = () => {
            if (typeof window.TutorialSystem?.onDungeonCameraChange !== 'function') return;
            const t = self.three;
            window.TutorialSystem.onDungeonCameraChange({
                angleX: t.cameraAngleX,
                angleY: t.cameraAngleY,
                distance: t.cameraDistance,
            });
        };
        element.addEventListener('mousedown', e => { self.three.isViewDragging = true; self.three.lastTouchX = e.clientX; self.three.lastTouchY = e.clientY; });
        window.addEventListener('mousemove', e => {
            if (self.three.isViewDragging) {
                let dx = e.clientX - self.three.lastTouchX, dy = e.clientY - self.three.lastTouchY;
                self.three.cameraAngleX -= dx * 0.007;
                self.three.cameraAngleY += dy * 0.007;
                self.three.cameraAngleY = Math.max(0.2, Math.min(1.4, self.three.cameraAngleY));
                self.three.lastTouchX = e.clientX; self.three.lastTouchY = e.clientY;
                notifyTutorialCam();
            }
        });
        window.addEventListener('mouseup', () => self.three.isViewDragging = false);
        element.addEventListener('wheel', e => {
            e.preventDefault();
            self.three.cameraDistance = Math.max(2.5, Math.min(15, self.three.cameraDistance + e.deltaY * 0.005));
            notifyTutorialCam();
        }, { passive: false });
        element.addEventListener('touchstart', e => {
            e.preventDefault();
            for (let i = 0; i < e.changedTouches.length; i++) {
                let t = e.changedTouches[i];
                self.three.activeViewTouches[t.identifier] = { x: t.clientX, y: t.clientY };
            }
            let keys = Object.keys(self.three.activeViewTouches);
            if (keys.length === 1) {
                self.three.isViewDragging = true;
                let t = self.three.activeViewTouches[keys[0]];
                self.three.lastTouchX = t.x; self.three.lastTouchY = t.y;
            } else if (keys.length >= 2) {
                self.three.isViewDragging = false;
                let t1 = self.three.activeViewTouches[keys[0]], t2 = self.three.activeViewTouches[keys[1]];
                self.three.startTouchDist = Math.sqrt((t1.x - t2.x) ** 2 + (t1.y - t2.y) ** 2);
            }
        }, { passive: false });
        window.addEventListener('touchmove', e => {
            for (let i = 0; i < e.touches.length; i++) {
                let t = e.touches[i];
                if (self.three.activeViewTouches[t.identifier]) {
                    self.three.activeViewTouches[t.identifier].x = t.clientX;
                    self.three.activeViewTouches[t.identifier].y = t.clientY;
                }
            }
            let keys = Object.keys(self.three.activeViewTouches);
            if (self.three.isViewDragging && keys.length === 1) {
                let t = self.three.activeViewTouches[keys[0]], dx = t.x - self.three.lastTouchX, dy = t.y - self.three.lastTouchY;
                self.three.cameraAngleX -= dx * 0.01;
                self.three.cameraAngleY += dy * 0.01;
                self.three.cameraAngleY = Math.max(0.2, Math.min(1.4, self.three.cameraAngleY));
                self.three.lastTouchX = t.x; self.three.lastTouchY = t.y;
                notifyTutorialCam();
            } else if (keys.length >= 2) {
                let t1 = self.three.activeViewTouches[keys[0]], t2 = self.three.activeViewTouches[keys[1]], d = Math.sqrt((t1.x - t2.x) ** 2 + (t1.y - t2.y) ** 2);
                self.three.cameraDistance = Math.max(2.5, Math.min(15, self.three.cameraDistance + (self.three.startTouchDist - d) * 0.015));
                self.three.startTouchDist = d;
                notifyTutorialCam();
            }
        }, { passive: false });
        window.addEventListener('touchend', e => {
            for (let i = 0; i < e.changedTouches.length; i++) delete self.three.activeViewTouches[e.changedTouches[i].identifier];
            if (Object.keys(self.three.activeViewTouches).length === 0) self.three.isViewDragging = false;
        });
    },

    setupKeyboardOverride: function() {
        this.three.keys = {};
        const moveKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
        window.addEventListener('keydown', e => {
            if (window.currentMapConfig?.mapId !== 'map004') return;
            if (moveKeys.includes(e.code)) {
                this.three.keys[e.code] = true;
                e.preventDefault();
            }
        });
        window.addEventListener('keyup', e => {
            if (moveKeys.includes(e.code)) this.three.keys[e.code] = false;
        });
    },

    setupPartyJoinControls: function(element) {
        if (this._partyJoinAbort) {
            this._partyJoinAbort.abort();
        }
        this._partyJoinAbort = new AbortController();
        const { signal } = this._partyJoinAbort;
        let lastPickTime = 0;
        let pickBusy = false;

        const handlePick = async (clientX, clientY) => {
            if (pickBusy) return;
            if (Date.now() - lastPickTime < 400) return;
            lastPickTime = Date.now();
            pickBusy = true;
            try {
            if (!window.isBattling && !window.isTradeMode && !window.isFriendMode && !window.isJoinMode && !window.isPvpMode && !window.isGatherTargetMode) {
                const npcHit = this.pickFloorNpcFromPointer(clientX, clientY);
                if (npcHit?.action === 'floor5_guard_battle') {
                    this.startFloor5GuardBattle();
                    return;
                }
                if (npcHit?.action === 'floor10_guard_battle') {
                    this.startFloor10GuardBattle();
                    return;
                }
                if (npcHit?.action === 'floor15_guard_battle') {
                    this.startFloor15GuardBattle();
                    return;
                }
                if (npcHit?.action === 'floor20_guard_battle') {
                    this.startFloor20GuardBattle();
                    return;
                }
                if (npcHit?.action === 'floor25_guard_battle') {
                    this.startFloor25GuardBattle();
                    return;
                }
                if (npcHit?.action === 'floor30_guard_battle') {
                    this.startFloor30GuardBattle();
                    return;
                }
                if (npcHit?.action === 'floor35_guard_battle') {
                    this.startFloor35GuardBattle();
                    return;
                }
                if (npcHit?.action === 'floor40_guard_battle') {
                    this.startFloor40GuardBattle();
                    return;
                }
                if (npcHit?.action === 'floor45_guard_battle') {
                    this.startFloor45GuardBattle();
                    return;
                }
                if (npcHit?.action === 'floor50_guard_battle') {
                    this.startFloor50GuardBattle();
                    return;
                }
                if (npcHit?.action === 'floor55_guard_battle') {
                    this.startFloor55GuardBattle();
                    return;
                }
                if (npcHit?.action && GATHER_NPC_ACTIONS.has(npcHit.action)) {
                    this.playFloorNpcDialogue(npcHit);
                    return;
                }
            }
            if (window.isGatherTargetMode && !window.isBattling) {
                const npcHit = this.pickFloorNpcFromPointer(clientX, clientY);
                if (!npcHit) {
                    if (typeof window.toast === 'function') window.toast('請點擊附近的採集目標');
                    return;
                }
                const expectedSkill = GATHER_SKILL_BY_ACTION[npcHit.action];
                if (window.gatherSkillKey === expectedSkill) {
                    setGatherTargetMode(false);
                    this.startGatherBattle(expectedSkill, npcHit);
                    return;
                }
                if (typeof window.toast === 'function') window.toast('請點擊正確的採集目標', { tone: 'error' });
                return;
            }
            if (window.isPvpMode && !window.isBattling && !window.isInTrade) {
                const targetId = this.pickPartyTargetFromPointer(clientX, clientY);
                if (!targetId) {
                    if (typeof window.toast === 'function') window.toast('請點擊附近的其他玩家');
                    return;
                }
                if (typeof window.setPvpMode === 'function') window.setPvpMode(false);
                if (window.ActionSystem && typeof window.ActionSystem.startPvp === 'function') {
                    window.ActionSystem.startPvp(targetId);
                }
                return;
            }
            if (window.isTradeMode && !window.isBattling && !window.isInTrade) {
                const targetId = this.pickPartyTargetFromPointer(clientX, clientY);
                if (!targetId) {
                    if (typeof window.toast === 'function') window.toast('請點擊附近的其他玩家');
                    return;
                }
                if (typeof window.setTradeMode === 'function') window.setTradeMode(false);
                if (window.ActionSystem && typeof window.ActionSystem.startTrade === 'function') {
                    window.ActionSystem.startTrade(targetId, allPlayers[targetId]?.char_id);
                }
                return;
            }
            if (window.isFriendMode && !window.isBattling) {
                const targetId = this.pickPartyTargetFromPointer(clientX, clientY);
                if (!targetId) {
                    if (typeof window.toast === 'function') window.toast('請點擊附近的其他玩家');
                    return;
                }
                const { handleFriendModeClick } = await import('../modules/friends.js');
                await handleFriendModeClick(targetId);
                return;
            }
            if (!window.isJoinMode || window.isBattling) return;
            const targetId = this.pickPartyTargetFromPointer(clientX, clientY);
            if (!targetId) {
                if (typeof window.toast === 'function') window.toast('請點擊附近的其他玩家');
                return;
            }
            if (typeof window.setJoinMode === 'function') window.setJoinMode(false);
            else window.isJoinMode = false;
            sendPartyJoin(targetId);
            } finally {
                pickBusy = false;
            }
        };

        element.addEventListener('pointerup', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            handlePick(e.clientX, e.clientY);
        }, { signal });
        element.style.touchAction = 'manipulation';
    },

    pickPartyTargetFromPointer: function(clientX, clientY) {
        if (!this.three.camera || !this.three.renderer) return null;

        const rect = this.three.renderer.domElement.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;

        const mouse = new THREE.Vector2(
            ((clientX - rect.left) / rect.width) * 2 - 1,
            -(((clientY - rect.top) / rect.height) * 2 - 1)
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, this.three.camera);

        const pickables = [];
        for (const id in this.three.remotePlayerSprites) {
            if (!allPlayers[id] || allPlayers[id].currentMapId !== 'map004') continue;
            const remote = this.three.remotePlayerSprites[id];
            if (remote?.sprite) {
                remote.sprite.userData.playerId = id;
                pickables.push(remote.sprite);
            }
            if (remote?.billboard) {
                remote.billboard.userData.playerId = id;
                pickables.push(remote.billboard);
            }
        }

        const hits = raycaster.intersectObjects(pickables, true);
        if (!hits.length) return null;
        return hits[0].object?.userData?.playerId || null;
    },

    pickFloorNpcFromPointer: function(clientX, clientY) {
        if (!this.three.camera || !this.three.renderer) return null;
        const rect = this.three.renderer.domElement.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        const mouse = new THREE.Vector2(
            ((clientX - rect.left) / rect.width) * 2 - 1,
            -(((clientY - rect.top) / rect.height) * 2 - 1)
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, this.three.camera);
        const pickables = (this.three.floorNpcSprites || [])
            .flatMap((npc) => [npc.sprite, npc.billboard, npc.bubble].filter(Boolean));
        const hits = raycaster.intersectObjects(pickables, true);
        if (!hits.length) return null;
        let hitObj = hits[0].object;
        const npcEntry = (this.three.floorNpcSprites || []).find(
            (n) => n.sprite === hitObj || n.billboard === hitObj || n.bubble === hitObj
        );
        if (!npcEntry?.cfg) return null;
        const px = this.three.px ?? window.player?.gridX ?? 0;
        const py = this.three.py ?? window.player?.gridY ?? 0;
        const dist = Math.abs(px - npcEntry.cfg.gridX) + Math.abs(py - npcEntry.cfg.gridY);
        if (dist > MAP004_NPC_PICK_MAX_DIST) return null;
        return npcEntry.cfg;
    },

    getGatherTierInfo: function(skillKey, npcCfg) {
        const gatherCfg = GATHER_SKILL_MAP[skillKey];
        if (!gatherCfg) return null;
        const rewardCfg = gatherCfg.rewardsByAction?.[npcCfg.action];
        if (!rewardCfg) return null;
        return {
            rate: 0,
            level: 1,
            gatherBattle: true,
            fleeOnly: true,
            gatherSkillKey: skillKey,
            gatherRewardItemId: rewardCfg.itemId,
            gatherRequiredSkillLevel: rewardCfg.requiredLevel || 1,
            gatherMpCost: 5,
            gatherSkillExp: 5,
            enemies: [{
                battleData: { monsterKey: npcCfg.monsterKey },
                slotNumber: 38,
            }],
        };
    },

    getPlayerSkillLevel: function(skillKey) {
        const list = Array.isArray(window.playerSkills) ? window.playerSkills : [];
        const row = list.find((s) => s?.skillKey === skillKey);
        return Math.max(0, Number(row?.level || 0));
    },

    startGatherBattle: function(skillKey, npcCfg) {
        if (window.isBattling) return;
        const toast = (msg, tone) => {
            if (typeof window.toast === 'function') window.toast(msg, tone ? { tone } : undefined);
            else alert(msg);
        };
        if (window.myCurrentParty) {
            toast('採集只能單人進行', 'error');
            return;
        }
        if ((window.player?.mp ?? 0) < 5) {
            toast('MP 不足，需要 5', 'error');
            return;
        }
        const tierInfo = this.getGatherTierInfo(skillKey, npcCfg);
        if (!tierInfo) {
            toast('採集配置錯誤', 'error');
            return;
        }
        const currentSkillLv = this.getPlayerSkillLevel(skillKey);
        const requiredLevel = tierInfo.gatherRequiredSkillLevel || 1;
        if (currentSkillLv < requiredLevel) {
            toast(`技能等級不足，需要 ${requiredLevel} 級`, 'error');
            return;
        }
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(tierInfo);
        }
    },

    playFloorNpcDialogue: function(npcCfg) {
        const entry = (this.three.floorNpcSprites || []).find((n) => n.cfg?.action === npcCfg.action);
        if (!entry || !npcCfg.lines?.length) return;
        if (entry._dialogueTimers) entry._dialogueTimers.forEach((t) => clearTimeout(t));
        entry._dialogueTimers = [];
        npcCfg.lines.forEach((line, i) => {
            entry._dialogueTimers.push(setTimeout(() => {
                entry.bubbleMsg = line;
                entry.bubbleMsgTime = Date.now();
                if (entry.bubbleCanvas && entry.bubbleTexture) {
                    const ctx = entry.bubbleCanvas.getContext('2d');
                    paintMap004ChatBubble(ctx, entry.bubbleCanvas.width, entry.bubbleCanvas.height, line);
                    entry.bubbleTexture.needsUpdate = true;
                }
                if (entry.bubble) entry.bubble.visible = true;
            }, i * FLOOR_NPC_LINE_DELAY));
        });
    },

    getFloor5GuardTierInfo: function() {
        return {
            level: 5,
            rate: 0,
            floor5GuardBattle: true,
            enemies: FLOOR5_GUARD_ENEMIES.map(e => ({ ...e })),
        };
    },

    startFloor5GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 5 || this.floor5BossCleared) return;
        const tierInfo = this.getFloor5GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(tierInfo);
        }
    },

    onFloor5GuardVictory: function() {
        if (this.floor5BossCleared) return;
        this.floor5BossCleared = true;
        this.disposeFloorNpcs();
        this.ascendToFloor(6);
    },

    getFloor10GuardTierInfo: function() {
        return {
            level: 10,
            rate: 0,
            floor10GuardBattle: true,
            enemies: buildFloor10GuardEnemies(this.encounterTiers).map(e => ({ ...e })),
        };
    },

    startFloor10GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 10 || this.floor10BossCleared) return;
        const tierInfo = this.getFloor10GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(tierInfo);
        }
    },

    onFloor10GuardVictory: function() {
        if (this.floor10BossCleared) return;
        this.floor10BossCleared = true;
        this.disposeFloorNpcs();
        if (typeof window.toast === 'function') window.toast('🎉 恭喜征服第十層地下城！進入第 11 層！', { tone: 'ok' });
        this.ascendToFloor(11, { silent: true });
    },

    getFloor15GuardTierInfo: function() {
        return {
            level: 15,
            rate: 0,
            floor15GuardBattle: true,
            guaranteedPassItemId: 10,
            enemies: buildFloorGuardEnemies(this.encounterTiers, '15', 'boss_003', 5, { monsterPool: FLOOR15_GUARD_POOL }).map(e => ({ ...e })),
        };
    },

    startFloor15GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 15 || this.floor15BossCleared) return;
        const tierInfo = this.getFloor15GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(tierInfo);
        }
    },

    onFloor15GuardVictory: function() {
        if (this.floor15BossCleared) return;
        this.floor15BossCleared = true;
        this.disposeFloorNpcs();
        if (typeof window.toast === 'function') window.toast('🎉 恭喜征服第十五層地下城！進入第 16 層！', { tone: 'ok' });
        this.ascendToFloor(16, { silent: true });
    },

    getFloor20GuardTierInfo: function() {
        return {
            level: 20,
            rate: 0,
            floor20GuardBattle: true,
            guaranteedPassItemId: 11,
            enemies: buildFloorGuardEnemies(this.encounterTiers, '20', 'boss_004', 5, { monsterPool: FLOOR20_GUARD_POOL }).map(e => ({ ...e })),
        };
    },

    startFloor20GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 20 || this.floor20BossCleared) return;
        const tierInfo = this.getFloor20GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(tierInfo);
        }
    },

    onFloor20GuardVictory: function() {
        if (this.floor20BossCleared) return;
        this.floor20BossCleared = true;
        this.disposeFloorNpcs();
        if (typeof window.toast === 'function') window.toast('🎉 恭喜征服第二十層地下城！進入第 21 層！', { tone: 'ok' });
        this.ascendToFloor(21, { silent: true });
    },

    getFloor25GuardTierInfo: function() {
        return {
            level: 25,
            rate: 0,
            floor25GuardBattle: true,
            guaranteedPassItemId: 12,
            enemies: buildFloorGuardEnemies(this.encounterTiers, '25', 'boss_005', 7, { monsterPool: FLOOR25_GUARD_POOL }).map(e => ({ ...e })),
        };
    },

    startFloor25GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 25 || this.floor25BossCleared) return;
        const tierInfo = this.getFloor25GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(tierInfo);
        }
    },

    onFloor25GuardVictory: function() {
        if (this.floor25BossCleared) return;
        this.floor25BossCleared = true;
        this.disposeFloorNpcs();
        if (typeof window.toast === 'function') window.toast('🎉 恭喜征服第二十五層地下城！進入第 26 層！', { tone: 'ok' });
        this.ascendToFloor(26, { silent: true });
    },

    getFloor30GuardTierInfo: function() {
        return {
            level: 30,
            rate: 0,
            floor30GuardBattle: true,
            guaranteedPassItemId: 13,
            enemies: buildFloorGuardEnemies(this.encounterTiers, '30', 'boss_006', 8, { monsterPool: FLOOR30_GUARD_POOL }).map(e => ({ ...e })),
        };
    },

    startFloor30GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 30 || this.floor30BossCleared) return;
        const tierInfo = this.getFloor30GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(tierInfo);
        }
    },

    onFloor30GuardVictory: function() {
        if (this.floor30BossCleared) return;
        this.floor30BossCleared = true;
        this.disposeFloorNpcs();
        if (typeof window.toast === 'function') window.toast('🎉 恭喜征服第三十層地下城！進入第 31 層！', { tone: 'ok' });
        this.ascendToFloor(31, { silent: true });
    },

    getFloor35GuardTierInfo: function() {
        return {
            level: 35,
            rate: 0,
            floor35GuardBattle: true,
            guaranteedPassItemId: 14,
            enemies: buildFloorGuardEnemies(this.encounterTiers, '35', 'boss_007', 8, { monsterPool: FLOOR35_GUARD_POOL }).map(e => ({ ...e })),
        };
    },
    startFloor35GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 35 || this.floor35BossCleared) return;
        const tierInfo = this.getFloor35GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') window.startEncounterBattle(tierInfo);
    },
    onFloor35GuardVictory: function() {
        if (this.floor35BossCleared) return;
        this.floor35BossCleared = true;
        this.disposeFloorNpcs();
        if (typeof window.toast === 'function') window.toast('🎉 恭喜征服第三十五層地下城！進入第 36 層！', { tone: 'ok' });
        this.ascendToFloor(36, { silent: true });
    },

    getFloor40GuardTierInfo: function() {
        return {
            level: 40,
            rate: 0,
            floor40GuardBattle: true,
            guaranteedPassItemId: 15,
            enemies: buildFloorGuardEnemies(this.encounterTiers, '40', 'boss_008', 8, { monsterPool: FLOOR40_GUARD_POOL }).map(e => ({ ...e })),
        };
    },
    startFloor40GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 40 || this.floor40BossCleared) return;
        const tierInfo = this.getFloor40GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') window.startEncounterBattle(tierInfo);
    },
    onFloor40GuardVictory: function() {
        if (this.floor40BossCleared) return;
        this.floor40BossCleared = true;
        this.disposeFloorNpcs();
        if (typeof window.toast === 'function') window.toast('🎉 恭喜征服第四十層地下城！進入第 41 層！', { tone: 'ok' });
        this.ascendToFloor(41, { silent: true });
    },

    getFloor45GuardTierInfo: function() {
        return {
            level: 45,
            rate: 0,
            floor45GuardBattle: true,
            guaranteedPassItemId: 16,
            enemies: buildFloorGuardEnemies(this.encounterTiers, '45', 'boss_009', 9, {
                monsterPool: FLOOR45_GUARD_POOL,
            }).map(e => ({ ...e })),
        };
    },
    startFloor45GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 45 || this.floor45BossCleared) return;
        const tierInfo = this.getFloor45GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') window.startEncounterBattle(tierInfo);
    },
    onFloor45GuardVictory: function() {
        if (this.floor45BossCleared) return;
        this.floor45BossCleared = true;
        this.disposeFloorNpcs();
        if (typeof window.toast === 'function') window.toast('🎉 恭喜征服第四十五層地下城！進入第 46 層！', { tone: 'ok' });
        this.ascendToFloor(46, { silent: true });
    },

    getFloor50GuardTierInfo: function() {
        return {
            level: 50,
            rate: 0,
            floor50GuardBattle: true,
            guaranteedPassItemId: 17,
            enemies: buildFloorGuardEnemies(this.encounterTiers, '50', 'boss_010', 9, {
                monsterPool: FLOOR50_GUARD_POOL,
                spriteMonsterKey: 'monster_004',
            }).map(e => ({ ...e })),
        };
    },
    startFloor50GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 50 || this.floor50BossCleared) return;
        const tierInfo = this.getFloor50GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') window.startEncounterBattle(tierInfo);
    },
    onFloor50GuardVictory: function() {
        if (this.floor50BossCleared) return;
        this.floor50BossCleared = true;
        this.disposeFloorNpcs();
        if (typeof window.toast === 'function') window.toast('🎉 恭喜征服第五十層地下城！進入第 51 層！', { tone: 'ok' });
        this.ascendToFloor(51, { silent: true });
    },

    getFloor55GuardTierInfo: function() {
        return {
            level: 55,
            rate: 0,
            floor55GuardBattle: true,
            guaranteedPassItemId: 18,
            enemies: buildFloorGuardEnemies(this.encounterTiers, '55', 'boss_011', 9, {
                monsterPool: FLOOR55_GUARD_POOL,
            }).map(e => ({ ...e })),
        };
    },
    startFloor55GuardBattle: function() {
        if (window.isBattling) return;
        if (this.currentLevel !== 55 || this.floor55BossCleared) return;
        const tierInfo = this.getFloor55GuardTierInfo();
        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;
        this.three.isMovingState = false;
        if (window.player) window.player.isMoving = false;
        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') window.startEncounterBattle(tierInfo);
    },
    onFloor55GuardVictory: function() {
        if (this.floor55BossCleared) return;
        this.floor55BossCleared = true;
        this.disposeFloorNpcs();
        if (typeof window.toast === 'function') window.toast('🎉 恭喜征服第五十五層地下城！進入第 56 層！', { tone: 'ok' });
        this.ascendToFloor(56, { silent: true });
    },

    disposePortalSprite: function() {
        if (this.three.portalParticles) {
            this.three.scene?.remove(this.three.portalParticles);
            this.three.portalParticles.geometry?.dispose();
            this.three.portalParticles.material?.dispose();
            this.three.portalParticles = null;
        }
        if (this.three.portalMesh) {
            this.three.scene?.remove(this.three.portalMesh);
            this.three.portalMesh.geometry?.dispose();
            this.three.portalMesh.material?.map?.dispose();
            this.three.portalMesh.material?.dispose();
            this.three.portalMesh = null;
        }
        this.three.portalCanvas = null;
        this.three.portalTexture = null;
        this.three.portalState = null;
        this.three.portal3DParticleState = null;
    },

    spawnPortalSprite: function() {
        this.disposePortalSprite();
        if (!this.three.scene || !this.nextLevelPortal.active) return;
        const gx = this.nextLevelPortal.gridX;
        const gy = this.nextLevelPortal.gridY;
        const x = (gx + 0.5) * this.unitSize;
        const z = (gy + 0.5) * this.unitSize;

        this.three.portalCanvas = document.createElement('canvas');
        this.three.portalCanvas.width = 256;
        this.three.portalCanvas.height = 256;
        this.three.portalTexture = new THREE.CanvasTexture(this.three.portalCanvas);
        this.three.portalTexture.magFilter = THREE.NearestFilter;
        this.three.portalTexture.minFilter = THREE.NearestFilter;
        this.three.portalState = createMap004MiniPortalState();
        this.three.portal3DParticleState = createMap004Portal3DParticleState();

        const portalSize = MAP004_PORTAL_SPRITE_SCALE;
        const portalGeo = new THREE.PlaneGeometry(portalSize, portalSize);
        const portalMat = new THREE.MeshBasicMaterial({
            map: this.three.portalTexture,
            transparent: true,
            depthTest: true,
            depthWrite: false,
            side: THREE.DoubleSide,
        });
        this.three.portalMesh = new THREE.Mesh(portalGeo, portalMat);
        this.three.portalMesh.rotation.x = -Math.PI / 2;
        this.three.portalMesh.position.set(x, 0.04, z);
        this.three.portalMesh.renderOrder = 10;
        this.three.scene.add(this.three.portalMesh);

        const particleGeo = new THREE.BufferGeometry();
        const positions = new Float32Array(45 * 3);
        particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const particleMat = new THREE.PointsMaterial({
            color: 0xaaddff,
            size: 0.22,
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            sizeAttenuation: true,
        });
        this.three.portalParticles = new THREE.Points(particleGeo, particleMat);
        this.three.portalParticles.renderOrder = 11;
        this.three.portalParticles.userData.portalOrigin = { x, z, radius: portalSize * 0.42 };
        this.three.scene.add(this.three.portalParticles);
    },

    updateMiniPortalSprite: function(timestamp) {
        if (!this.three.portalMesh || !this.three.portalCanvas || !this.nextLevelPortal.active) return;
        const ctx = this.three.portalCanvas.getContext('2d');
        const pw = this.three.portalCanvas.width;
        const ph = this.three.portalCanvas.height;
        ctx.clearRect(0, 0, pw, ph);
        drawMap004MiniPortal(ctx, pw, ph, timestamp, this.three.portalState);
        this.three.portalTexture.needsUpdate = true;

        if (this.three.portalParticles && this.three.portal3DParticleState) {
            const origin = this.three.portalParticles.userData.portalOrigin;
            updateMap004Portal3DParticles(
                this.three.portal3DParticleState,
                origin.x,
                origin.z,
                origin.radius,
                timestamp
            );
            syncMap004Portal3DPoints(this.three.portalParticles, this.three.portal3DParticleState);
        }
    },

    disposeFloorNpcs: function() {
        if (!this.three.floorNpcSprites) this.three.floorNpcSprites = [];
        for (const npc of this.three.floorNpcSprites) {
            if (npc.sprite) {
                this.three.scene?.remove(npc.sprite);
                npc.sprite.material?.map?.dispose();
                npc.sprite.material?.dispose();
            }
            if (npc.billboard) {
                this.three.scene?.remove(npc.billboard);
                npc.billboard.material?.map?.dispose();
                npc.billboard.material?.dispose();
            }
            if (npc.bubble) {
                this.three.scene?.remove(npc.bubble);
                npc.bubble.material?.map?.dispose();
                npc.bubble.material?.dispose();
            }
            if (npc.pickRing) {
                this.three.scene?.remove(npc.pickRing);
                npc.pickRing.geometry?.dispose();
                npc.pickRing.material?.dispose();
            }
            if (npc._dialogueTimers) npc._dialogueTimers.forEach((t) => clearTimeout(t));
        }
        this.three.floorNpcSprites = [];
    },

    spawnFloorNpcs: function() {
        this.disposeFloorNpcs();
        if (!this.three.scene) return;
        const list = [];
        if (this.currentLevel === 5 && !this.floor5BossCleared) {
            list.push({ ...this.floor5Guard, gridX: this.floor5Guard.gridX, gridY: this.floor5Guard.gridY, nameColor: '#bf5fff' });
        }
        if (this.currentLevel === 10 && !this.floor10BossCleared) {
            list.push({ ...this.floor10Guard, gridX: this.floor10Guard.gridX, gridY: this.floor10Guard.gridY, nameColor: '#ff3333' });
        }
        if (this.currentLevel === 15 && !this.floor15BossCleared) {
            list.push({ ...this.floor15Guard, gridX: this.floor15Guard.gridX, gridY: this.floor15Guard.gridY, nameColor: '#c26bff' });
        }
        if (this.currentLevel === 20 && !this.floor20BossCleared) {
            list.push({ ...this.floor20Guard, gridX: this.floor20Guard.gridX, gridY: this.floor20Guard.gridY, nameColor: '#ff3bd1' });
        }
        if (this.currentLevel === 25 && !this.floor25BossCleared) {
            list.push({ ...this.floor25Guard, gridX: this.floor25Guard.gridX, gridY: this.floor25Guard.gridY, nameColor: '#c8a06a' });
        }
        if (this.currentLevel === 30 && !this.floor30BossCleared) {
            list.push({ ...this.floor30Guard, gridX: this.floor30Guard.gridX, gridY: this.floor30Guard.gridY, nameColor: '#ff4433' });
        }
        if (this.currentLevel === 35 && !this.floor35BossCleared) {
            list.push({ ...this.floor35Guard, gridX: this.floor35Guard.gridX, gridY: this.floor35Guard.gridY, nameColor: '#c084fc' });
        }
        if (this.currentLevel === 40 && !this.floor40BossCleared) {
            list.push({ ...this.floor40Guard, gridX: this.floor40Guard.gridX, gridY: this.floor40Guard.gridY, nameColor: '#f97316' });
        }
        if (this.currentLevel === 45 && !this.floor45BossCleared) {
            list.push({ ...this.floor45Guard, gridX: this.floor45Guard.gridX, gridY: this.floor45Guard.gridY, nameColor: '#64748b' });
        }
        if (this.currentLevel === 50 && !this.floor50BossCleared) {
            list.push({ ...this.floor50Guard, gridX: this.floor50Guard.gridX, gridY: this.floor50Guard.gridY, nameColor: '#94a3b8' });
        }
        if (this.currentLevel === 55 && !this.floor55BossCleared) {
            list.push({ ...this.floor55Guard, gridX: this.floor55Guard.gridX, gridY: this.floor55Guard.gridY, nameColor: '#38bdf8' });
        }
        if (this.currentLevel === 1 && this.dailyGatherWood) {
            list.push({ ...GATHER_WOOD_NPC, gridX: this.dailyGatherWood.gridX, gridY: this.dailyGatherWood.gridY });
        }
        if (this.currentLevel === 2 && this.dailyGatherThread) {
            list.push({ ...GATHER_THREAD_NPC, gridX: this.dailyGatherThread.gridX, gridY: this.dailyGatherThread.gridY });
        }
        if (this.currentLevel === 3 && this.dailyGatherOre) {
            list.push({ ...GATHER_ORE_NPC, gridX: this.dailyGatherOre.gridX, gridY: this.dailyGatherOre.gridY });
        }
        if (this.currentLevel === 4 && this.dailyGatherFur) {
            list.push({ ...GATHER_FUR_NPC, gridX: this.dailyGatherFur.gridX, gridY: this.dailyGatherFur.gridY });
        }
        if (this.currentLevel === 11 && this.deepGatherWoodLv2) {
            list.push({ ...GATHER_WOOD_LV2_NPC, gridX: this.deepGatherWoodLv2.gridX, gridY: this.deepGatherWoodLv2.gridY });
        }
        if (this.currentLevel === 12 && this.deepGatherThreadLv2) {
            list.push({ ...GATHER_THREAD_LV2_NPC, gridX: this.deepGatherThreadLv2.gridX, gridY: this.deepGatherThreadLv2.gridY });
        }
        if (this.currentLevel === 13 && this.deepGatherOreLv2) {
            list.push({ ...GATHER_ORE_LV2_NPC, gridX: this.deepGatherOreLv2.gridX, gridY: this.deepGatherOreLv2.gridY });
        }
        if (this.currentLevel === 14 && this.deepGatherFurLv2) {
            list.push({ ...GATHER_FUR_LV2_NPC, gridX: this.deepGatherFurLv2.gridX, gridY: this.deepGatherFurLv2.gridY });
        }
        if (this.currentLevel === 21 && this.deepGatherWoodLv3) {
            list.push({ ...GATHER_WOOD_LV3_NPC, gridX: this.deepGatherWoodLv3.gridX, gridY: this.deepGatherWoodLv3.gridY });
        }
        if (this.currentLevel === 22 && this.deepGatherThreadLv3) {
            list.push({ ...GATHER_THREAD_LV3_NPC, gridX: this.deepGatherThreadLv3.gridX, gridY: this.deepGatherThreadLv3.gridY });
        }
        if (this.currentLevel === 23 && this.deepGatherOreLv3) {
            list.push({ ...GATHER_ORE_LV3_NPC, gridX: this.deepGatherOreLv3.gridX, gridY: this.deepGatherOreLv3.gridY });
        }
        if (this.currentLevel === 24 && this.deepGatherFurLv3) {
            list.push({ ...GATHER_FUR_LV3_NPC, gridX: this.deepGatherFurLv3.gridX, gridY: this.deepGatherFurLv3.gridY });
        }
        if (this.currentLevel === 31 && this.deepGatherWoodLv4) {
            list.push({ ...GATHER_WOOD_LV4_NPC, gridX: this.deepGatherWoodLv4.gridX, gridY: this.deepGatherWoodLv4.gridY });
        }
        if (this.currentLevel === 32 && this.deepGatherThreadLv4) {
            list.push({ ...GATHER_THREAD_LV4_NPC, gridX: this.deepGatherThreadLv4.gridX, gridY: this.deepGatherThreadLv4.gridY });
        }
        if (this.currentLevel === 33 && this.deepGatherOreLv4) {
            list.push({ ...GATHER_ORE_LV4_NPC, gridX: this.deepGatherOreLv4.gridX, gridY: this.deepGatherOreLv4.gridY });
        }
        if (this.currentLevel === 34 && this.deepGatherFurLv4) {
            list.push({ ...GATHER_FUR_LV4_NPC, gridX: this.deepGatherFurLv4.gridX, gridY: this.deepGatherFurLv4.gridY });
        }
        if (this.currentLevel === 41 && this.deepGatherWoodLv5) {
            list.push({ ...GATHER_WOOD_LV5_NPC, gridX: this.deepGatherWoodLv5.gridX, gridY: this.deepGatherWoodLv5.gridY });
        }
        if (this.currentLevel === 42 && this.deepGatherThreadLv5) {
            list.push({ ...GATHER_THREAD_LV5_NPC, gridX: this.deepGatherThreadLv5.gridX, gridY: this.deepGatherThreadLv5.gridY });
        }
        if (this.currentLevel === 43 && this.deepGatherOreLv5) {
            list.push({ ...GATHER_ORE_LV5_NPC, gridX: this.deepGatherOreLv5.gridX, gridY: this.deepGatherOreLv5.gridY });
        }
        if (this.currentLevel === 44 && this.deepGatherFurLv5) {
            list.push({ ...GATHER_FUR_LV5_NPC, gridX: this.deepGatherFurLv5.gridX, gridY: this.deepGatherFurLv5.gridY });
        }
        if (this.currentLevel === 51 && this.deepGatherWoodLv6) {
            list.push({ ...GATHER_WOOD_LV6_NPC, gridX: this.deepGatherWoodLv6.gridX, gridY: this.deepGatherWoodLv6.gridY });
        }
        if (this.currentLevel === 52 && this.deepGatherThreadLv6) {
            list.push({ ...GATHER_THREAD_LV6_NPC, gridX: this.deepGatherThreadLv6.gridX, gridY: this.deepGatherThreadLv6.gridY });
        }
        if (this.currentLevel === 53 && this.deepGatherOreLv6) {
            list.push({ ...GATHER_ORE_LV6_NPC, gridX: this.deepGatherOreLv6.gridX, gridY: this.deepGatherOreLv6.gridY });
        }
        if (this.currentLevel === 54 && this.deepGatherFurLv6) {
            list.push({ ...GATHER_FUR_LV6_NPC, gridX: this.deepGatherFurLv6.gridX, gridY: this.deepGatherFurLv6.gridY });
        }
        for (const cfg of list) {
            this.spawnSingleFloorNpc(cfg);
        }
    },

    spawnSingleFloorNpc: function(cfg) {
        if (!this.three.scene || !cfg) return;
        const bodyCanvas = document.createElement('canvas');
        bodyCanvas.width = 128;
        bodyCanvas.height = 128;
        const bodyTexture = new THREE.CanvasTexture(bodyCanvas);
        bodyTexture.magFilter = THREE.NearestFilter;
        bodyTexture.minFilter = THREE.NearestFilter;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: bodyTexture,
            transparent: true,
            depthTest: true,
            depthWrite: false,
            alphaTest: 0.12,
        }));
        const scale = 1.8 * (cfg.spriteScale ?? 1);
        sprite.scale.set(scale, scale, 1);
        if (sprite.center) sprite.center.set(0.5, 0);
        const x = (cfg.gridX + 0.5) * this.unitSize;
        const z = (cfg.gridY + 0.5) * this.unitSize;
        sprite.position.set(x, 0.01, z);
        sprite.renderOrder = 50;
        sprite.userData.npcData = { action: cfg.action };

        const nameCanvas = document.createElement('canvas');
        nameCanvas.width = 256;
        nameCanvas.height = 64;
        paintMap004NameLabel(nameCanvas.getContext('2d'), 256, 64, cfg.label, cfg.nameColor || '#bf5fff');
        const nameTexture = new THREE.CanvasTexture(nameCanvas);
        const billboard = new THREE.Sprite(createMap004LabelMaterial(nameTexture));
        billboard.scale.set(3.2, 0.8, 1);
        billboard.position.set(x, scale * 0.42 + 0.25, z);
        billboard.renderOrder = 51;
        billboard.userData.npcData = { action: cfg.action };

        const bubbleCanvas = document.createElement('canvas');
        bubbleCanvas.width = 256;
        bubbleCanvas.height = 64;
        const bubbleTexture = new THREE.CanvasTexture(bubbleCanvas);
        bubbleTexture.magFilter = THREE.NearestFilter;
        bubbleTexture.minFilter = THREE.NearestFilter;
        const bubble = new THREE.Sprite(createMap004LabelMaterial(bubbleTexture));
        bubble.scale.set(3.6, 0.9, 1);
        bubble.position.set(x, scale * 0.42 + 1.15, z);
        bubble.renderOrder = 52;
        bubble.visible = false;

        this.three.scene.add(sprite);
        this.three.scene.add(billboard);
        this.three.scene.add(bubble);

        const ringGeo = new THREE.RingGeometry(0.7, 1.05, 32);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0x50b45a,
            transparent: true,
            opacity: 0.8,
            depthWrite: false,
            side: THREE.DoubleSide,
        });
        const pickRing = new THREE.Mesh(ringGeo, ringMat);
        pickRing.position.set(x, 0.05, z);
        pickRing.visible = false;
        pickRing.renderOrder = 45;
        this.three.scene.add(pickRing);

        this.three.floorNpcSprites.push({
            cfg,
            sprite,
            billboard,
            bubble,
            pickRing,
            bodyCanvas,
            bodyTexture,
            bubbleCanvas,
            bubbleTexture,
            bubbleMsg: '',
            bubbleMsgTime: 0,
            _dialogueTimers: [],
        });
    },

    updateFloorNpcSprites: function() {
        if (!this.three.floorNpcSprites?.length) return;
        const now = Date.now();
        for (const npc of this.three.floorNpcSprites) {
            const ctx = npc.bodyCanvas.getContext('2d');
            ctx.clearRect(0, 0, 128, 128);
            ctx.save();
            ctx.translate(64, 124);
            const drawScale = 0.72 + (npc.cfg.spriteScale ?? 1) * 0.08;
            map004PetRenderer.draw(ctx, npc.cfg.petId, 'IDLE', drawScale, false);
            ctx.restore();
            npc.bodyTexture.needsUpdate = true;

            if (npc.pickRing) {
                const expected = GATHER_SKILL_BY_ACTION[npc.cfg?.action];
                const show = !!(window.isGatherTargetMode && expected && window.gatherSkillKey === expected);
                npc.pickRing.visible = show;
                if (show) {
                    const pulse = 0.65 + 0.2 * Math.sin(now / 180);
                    npc.pickRing.material.opacity = pulse;
                    const s = 0.95 + 0.1 * Math.sin(now / 180);
                    npc.pickRing.scale.set(s, 1, s);
                }
            }

            const bubbleActive = !!(npc.bubbleMsg && npc.bubbleMsgTime && now - npc.bubbleMsgTime <= 4000);
            if (npc.bubble) {
                npc.bubble.visible = bubbleActive;
                if (!bubbleActive && npc.bubbleMsg) {
                    npc.bubbleMsg = '';
                    npc.bubbleMsgTime = 0;
                    if (npc.bubbleCanvas) {
                        const bctx = npc.bubbleCanvas.getContext('2d');
                        bctx.clearRect(0, 0, npc.bubbleCanvas.width, npc.bubbleCanvas.height);
                        npc.bubbleTexture.needsUpdate = true;
                    }
                }
            }
        }
    },

    getPartySlotGrid: function(leaderGx, leaderGy, slotIndex, face, view) {
        let x = leaderGx;
        let y = leaderGy;
        for (let s = 0; s < slotIndex; s++) {
            if (view === 'back' || view === 'DOWN') y += 1;
            else if (view === 'front' || view === 'UP') y -= 1;
            else x -= face || 1;
        }
        return { x, y };
    },

    syncPartyMapWithLeader: function(party, leader, payload = null) {
        if (!party || !leader?.currentMapId) return;
        const leaderGx = Number(leader.gridX);
        const leaderGy = Number(leader.gridY);
        if (leader.currentMapId === 'map004' && this.origin_point) {
            const ox = this.origin_point.gridX;
            const oy = this.origin_point.gridY;
            const localNearSpawn = Math.abs((this.three?.px ?? window.player?.gridX ?? ox) - ox)
                + Math.abs((this.three?.py ?? window.player?.gridY ?? oy) - oy) <= 10;
            const leaderFarFromSpawn = Math.abs(leaderGx - ox) + Math.abs(leaderGy - oy) > 20;
            if (localNearSpawn && leaderFarFromSpawn) return;
        }
        const chain = [party.leader, ...(party.members || [])];
        const myIdx = Math.max(0, chain.indexOf(myId));
        const rawTrail = payload?.trailHistory
            ?? leader.trailHistory
            ?? leader.positionHistory?.slice(0, 5);
        const safeTrail = sanitizeTrailHistory(leaderGx, leaderGy, rawTrail);
        const syncPayload = payload || {
            gridX: leaderGx,
            gridY: leaderGy,
            trailHistory: safeTrail ?? undefined,
            lastMoveDx: leader.lastMoveDx,
            lastMoveDy: leader.lastMoveDy,
        };
        if (!payload && safeTrail) syncPayload.trailHistory = safeTrail;
        const targetLevel = leader.map004Level ?? 1;
        if (leader.currentMapId === 'map004' && this.currentLevel !== targetLevel) {
            this.generateLayer(targetLevel);
        }
        const slot = leader.currentMapId === 'map004'
            ? resolveWalkableChainSlot(this, leader, myIdx, syncPayload)
            : getChainSlot(leader, myIdx, syncPayload);
        this.resetPartyTrainState();
        const frontId = this.getPartyFrontPlayerId() || party.leader;
        this.three.partyTrain.frontId = frontId;
        this.three.partyTrain.lastFrontGrid = [leader.gridX, leader.gridY];
        if (typeof window.executeMapTransition === 'function') {
            const opts = leader.currentMapId === 'map004'
                ? { map004Level: leader.map004Level ?? 1, partyMapSync: syncPayload }
                : {};
            window.executeMapTransition(leader.currentMapId, slot.x, slot.y, opts);
        }
    },

    resetPartyTrainState: function() {
        this.three.partyTrain = { frontId: null, lastFrontGrid: null };
    },

    syncLocalPlayerFromGrid: function(gx, gy, history = null) {
        this.three.px = gx;
        this.three.py = gy;
        this.three.startX = gx;
        this.three.startY = gy;
        this.three.targetGridX = gx;
        this.three.targetGridY = gy;
        this.three.lastSentGridX = gx;
        this.three.lastSentGridY = gy;
        this.three.visualX = gx + 0.5;
        this.three.visualY = gy + 0.5;
        this.three.isMovingState = false;
        this.three.moveProgress = 0;
        this.three.moveStartTime = 0;
        if (window.player) {
            window.player.gridX = gx;
            window.player.gridY = gy;
            window.player.targetGridX = gx;
            window.player.targetGridY = gy;
            window.player.isMoving = false;
            window.player.positionHistory = history
                ? history.map((c) => [c[0], c[1]])
                : Array.from({ length: 10 }, () => [gx, gy]);
        }
    },

    seedLeaderEntryTrail: function(gx, gy, entryDx, entryDy) {
        if (!window.player) return;
        window.player.positionHistory = seedTrailHistory(gx, gy, entryDx, entryDy, 10);
    },

    isLocalPartyMember: function() {
        const party = window.myCurrentParty;
        return !!(party && party.leader && party.leader !== myId && party.members && party.members.length > 0);
    },

    getPartyFrontPlayerId: function() {
        const party = window.myCurrentParty;
        if (!party) return null;
        const chain = [party.leader, ...(party.members || [])];
        const idx = chain.indexOf(myId);
        if (idx <= 0) return null;
        return chain[idx - 1];
    },

    getPartyFrontPlayer: function(frontId) {
        if (frontId === myId) return window.player;
        return allPlayers[frontId] || null;
    },

    getPartyBehindGrid: function(frontP) {
        return getTrailSlot(frontP, 1);
    },

    isPartyTrainMember: function(p) {
        return isPartyTrainMemberShared(p);
    },

    shouldUsePartyTrainVisual: function(p) {
        return shouldUsePartyTrainVisualShared(p);
    },

    getPlayerSlotsBehindLeader: function(p) {
        return getPlayerSlotsBehindLeaderShared(p);
    },

    getPartyLeaderRef: function(p) {
        return getPartyLeaderRefShared(p);
    },

    isLeaderMoving3D: function(leader, now) {
        if (!leader) return false;
        if (leader === window.player || leader.id === myId) {
            return !!this.three.isMovingState;
        }
        return !!(leader.isMoving || leader._visualMoving || getRemotePlayerInterpolation(leader, now));
    },

    getLeaderTrailSlot: function(leader, slotsBack, now) {
        return getChainVisualPosShared(leader, slotsBack, now, () => !!this.three.isMovingState);
    },

    getChainVisualPos: function(leader, slotsBack, now) {
        return getChainVisualPosShared(leader, slotsBack, now, () => !!this.three.isMovingState);
    },

    tickPartyTrainVisual: function(visual, idealGx, idealGy, now) {
        return tickPartyTrainVisualShared(visual, idealGx, idealGy, now, map004TrainStepDuration);
    },

    computePartyFollowTarget: function(front) {
        // 隊長身後嘅格可能係牆（隊長貼牆企／trail 退化成單格時按方向推算），
        // 目標係牆就等於隊員 forever 撞同一格，所以先 resolve 去最近可走格。
        return resolveWalkableFollowSlot(
            { collisionMapData: this.collisionMapData, width: this.width, height: this.height },
            getTrailSlot(front, 1),
            front.gridX,
            front.gridY,
            this.three.px,
            this.three.py
        );
    },

    snapThreeToGrid: function(gx, gy, notify = true) {
        this.syncLocalPlayerFromGrid(gx, gy);
        if (notify && typeof window.sendPlayerState === 'function') {
            window.sendPlayerState(window.player);
        }
    },

    begin3DMoveTo: function(nGX, nGY, durationMs, opts = {}) {
        if (this.three.isMovingState) return false;
        if (!this.collisionMapData[nGY] || this.collisionMapData[nGY][nGX] !== 0) return false;

        const dx = nGX - this.three.px;
        const dy = nGY - this.three.py;
        const stepView = opts.currentView
            ? { currentView: opts.currentView, face: opts.face ?? window.player?.face ?? 1 }
            : worldGridDeltaToScreenView(dx, dy, this.three.cameraAngleX || 0, window.player?.face ?? 1);

        this.three.startX = this.three.px;
        this.three.startY = this.three.py;
        this.three.targetGridX = nGX;
        this.three.targetGridY = nGY;
        this.three.moveView = stepView.currentView;
        this.three.moveFace = stepView.face;
        this.three.isMovingState = true;
        this.three.moveProgress = 0;
        this.three.moveStartTime = performance.now();
        this.three.moveDurationMs = durationMs || getMap004StepDuration(this.three.px, this.three.py, nGX, nGY);
        this.three.moveFromParty = !!opts.fromParty;

        if (typeof window.playSfx === 'function') window.playSfx('footstep');

        if (window.player) {
            if (!opts.fromParty && (!window.player.positionHistory || window.player.positionHistory.length === 0)) {
                window.player.positionHistory = [[this.three.px, this.three.py], [this.three.px, this.three.py]];
            }
            window.player.currentView = stepView.currentView;
            window.player.face = stepView.face;
            window.player.isMoving = true;
            window.player.gridX = this.three.startX;
            window.player.gridY = this.three.startY;
            window.player.targetGridX = nGX;
            window.player.targetGridY = nGY;
            window.player.moveStartTime = this.three.moveStartTime;
            window.player.moveSeq = bumpMoveSeq();
            if (typeof window.sendMove === 'function') {
                window.sendMove(window.player);
            }
        }
        return true;
    },

    advance3DMove: function() {
        const now = performance.now();
        const moveDuration = this.three.moveDurationMs || MAP004_MOVE_STRAIGHT_MS;
        const startTime = this.three.moveStartTime || now;
        const rawProg = Math.min((now - startTime) / moveDuration, 1);
        this.three.moveProgress = rawProg;

        if (rawProg >= 1) {
            this.three.px = this.three.targetGridX;
            this.three.py = this.three.targetGridY;
            this.three.visualX = this.three.px + 0.5;
            this.three.visualY = this.three.py + 0.5;
            this.three.isMovingState = false;
            this.three.moveProgress = 0;
            this.three.moveStartTime = 0;
            const fromParty = this.three.moveFromParty;
            this.three.moveFromParty = false;
            window.player.isMoving = false;
            window.player.gridX = this.three.px;
            window.player.gridY = this.three.py;

            if (!window.player.positionHistory) window.player.positionHistory = [];
            window.player.positionHistory.unshift([this.three.px, this.three.py]);
            if (window.player.positionHistory.length > 10) window.player.positionHistory.pop();

            if (this.three.lastSentGridX !== this.three.px || this.three.lastSentGridY !== this.three.py) {
                this.three.lastSentGridX = this.three.px;
                this.three.lastSentGridY = this.three.py;
                if (typeof window.sendPlayerState === 'function') {
                    window.sendPlayerState(window.player);
                }
                if (!fromParty) {
                    this.checkPortalTrigger(this.three.px, this.three.py);
                    if (window.TutorialSystem?.getStep?.() === 'walk_encounter') {
                        window.TutorialSystem.onTutorialMapStep();
                    } else {
                        this.checkRandomEncounter();
                    }
                } else if (this.isLocalPartyMember()) {
                    this.update3DPartyFollowTick();
                }
            }
        } else {
            this.three.visualX = (this.three.startX + 0.5) + (this.three.targetGridX - this.three.startX) * this.three.moveProgress;
            this.three.visualY = (this.three.startY + 0.5) + (this.three.targetGridY - this.three.startY) * this.three.moveProgress;
            window.player.isMoving = true;
        }
    },

    update3DPartyFollowTick: function() {
        if (this.three.isMovingState) return;
        if (window.__mapTransitionInFlight || window.__partyMapSyncPending) return;

        const now = performance.now();
        const party = window.myCurrentParty;
        if (!party || !this.isLocalPartyMember()) return;

        const frontId = this.getPartyFrontPlayerId();
        if (!frontId) return;

        const leader = allPlayers[party.leader] || (party.leader === myId ? window.player : null);
        const leaderMapId = leader?.currentMapId;
        const localMapId = window.player?.currentMapId;
        const leaderLevel = leaderMapId === 'map004' ? Number(leader.map004Level ?? 1) : null;

        // 本地已入 map004，但 allPlayers 隊長仍係舊圖：等 player_update，唔反向拉返
        if (localMapId === 'map004' && leaderMapId && leaderMapId !== 'map004') {
            return;
        }

        if (leaderMapId && localMapId && leaderMapId !== localMapId) {
            // 只允許跟住隊長去新圖，唔好喺入場中途反向 sync
            this.syncPartyMapWithLeader(party, leader);
            return;
        }
        if (leaderMapId === 'map004' && localMapId === 'map004') {
            const ox = this.origin_point?.gridX ?? 3;
            const oy = this.origin_point?.gridY ?? 3;
            const localNearSpawn = Math.abs(this.three.px - ox) + Math.abs(this.three.py - oy) <= 10;
            const lg = Number(leader.gridX ?? ox);
            const ly = Number(leader.gridY ?? oy);
            const leaderFarFromSpawn = Math.abs(lg - ox) + Math.abs(ly - oy) > 20;
            if (localNearSpawn && leaderFarFromSpawn) return;
        }
        if (leaderLevel != null && Number(leaderLevel) !== Number(this.currentLevel ?? 1)) {
            this.syncPartyMapWithLeader(party, leader);
            return;
        }

        const front = this.getPartyFrontPlayer(frontId);
        if (!front) return;
        if (front.currentMapId && localMapId && front.currentMapId !== localMapId) return;

        const train = this.three.partyTrain;
        if (train.frontId !== frontId) {
            train.frontId = frontId;
            train.lastFrontGrid = [front.gridX, front.gridY];
        }

        const target = this.computePartyFollowTarget(front);
        if (!target) return;
        if (this.three.px === target.x && this.three.py === target.y) return;

        const lagSteps = Math.abs(target.x - this.three.px) + Math.abs(target.y - this.three.py);

        const dx = target.x - this.three.px;
        const dy = target.y - this.three.py;

        const travel = getWorldTravelVector(front);
        const frontSync = front.isMoving ? this.getMap004FrontMoveSync(front, now) : null;

        // 目標喺斜角：主軸撞牆／被判 backward 就退返試另一軸，
        // 否則一面牆可以令隊員永久企喺原地唔跟隊長（對齊 Godot party_follow.gd）。
        for (const [stepX, stepY] of getFollowStepCandidates(dx, dy)) {
            if (isBackwardWorldStep(stepX, stepY, travel)) continue;

            const nGX = this.three.px + stepX;
            const nGY = this.three.py + stepY;
            let duration = frontSync
                ? computeMap004CatchUpDuration(this.three.px, this.three.py, nGX, nGY, lagSteps, frontSync.frontRemaining)
                : computeMap004CatchUpDuration(this.three.px, this.three.py, nGX, nGY, lagSteps, null);
            let viewOpts = frontSync?.moveDir
                ? worldGridDeltaToScreenView(frontSync.moveDir.dx, frontSync.moveDir.dy, this.three.cameraAngleX || 0, front.face || 1)
                : worldGridDeltaToScreenView(stepX, stepY, this.three.cameraAngleX || 0, front.face || 1);
            if (frontSync?.view) viewOpts = frontSync.view;

            if (this.begin3DMoveTo(nGX, nGY, duration, {
                fromParty: true,
                currentView: viewOpts.currentView,
                face: viewOpts.face
            })) return;
        }
    },

    /** 隊長呢一步嘅 duration 餘量／方向，令隊員 animation 對齊隊長 */
    getMap004FrontMoveSync: function(front, now) {
        const frontFromX = front.gridX;
        const frontFromY = front.gridY;
        const frontToX = front.targetGridX ?? front.gridX;
        const frontToY = front.targetGridY ?? front.gridY;
        const isLocalFront = front === window.player || front.id === myId;
        const frontDur = isLocalFront
            ? (this.three.moveDurationMs || getMap004StepDuration(frontFromX, frontFromY, frontToX, frontToY))
            : (front._moveDuration3D || getMap004StepDuration(frontFromX, frontFromY, frontToX, frontToY));
        const frontStart = isLocalFront
            ? (this.three.moveStartTime || now)
            : (front.localMoveStartTime || now);
        const fdx = frontToX - frontFromX;
        const fdy = frontToY - frontFromY;
        return {
            frontRemaining: frontDur * (1 - Math.min((now - frontStart) / frontDur, 1)),
            moveDir: (fdx !== 0 || fdy !== 0) ? { dx: fdx, dy: fdy } : null,
            view: (fdx === 0 && fdy === 0 && (front.currentView || front.view))
                ? { currentView: front.currentView || front.view, face: front.face || 1 }
                : null,
        };
    },

    resolveEncounterTier: function() {
        const level = this.currentLevel;
        for (const key in this.encounterTiers) {
            if (key.includes('-')) {
                const [min, max] = key.split('-').map(Number);
                if (level >= min && level <= max) return this.encounterTiers[key];
            } else if (key.includes('+')) {
                const min = Number(key.replace('+', ''));
                if (level >= min) return this.encounterTiers[key];
            } else if (Number(key) === level) {
                return this.encounterTiers[key];
            }
        }
        return null;
    },

    update3DPlayerMovementTick: function() {
        if (!window.player || window.isBattling || window.isInTrade) return;

        this.updateVisibleChunks(this.three.px, this.three.py);

        if (this.three.isMovingState) {
            this.advance3DMove();
            return;
        }

        if (this.isLocalPartyMember()) {
            window.player.isMoving = false;
            this.update3DPartyFollowTick();
            return;
        }

        let rx = 0, ry = 0;
        if (window.joyStickInputActive === true && (Math.abs(window.joyInputX) > 0.3 || Math.abs(window.joyInputY) > 0.3)) {
            if (window.joyInputX > 0.3) rx = 1; else if (window.joyInputX < -0.3) rx = -1;
            if (window.joyInputY > 0.3) ry = 1; else if (window.joyInputY < -0.3) ry = -1;
        } else {
            const k = this.three.keys || {};
            if (k.ArrowUp) ry = -1;
            if (k.ArrowDown) ry = 1;
            if (k.ArrowLeft) rx = -1;
            if (k.ArrowRight) rx = 1;
        }

        if (rx !== 0 || ry !== 0) {
            window.player.face = rx !== 0 ? (rx > 0 ? 1 : -1) : window.player.face;

            let ang = this.three.cameraAngleX, cfX = Math.sin(ang), cfZ = Math.cos(ang), crX = Math.sin(ang + Math.PI / 2), crZ = Math.cos(ang + Math.PI / 2);
            let wDX = cfX * ry + crX * rx, wDZ = cfZ * ry + crZ * rx, jX = 0, jY = 0;
            if (Math.abs(wDX) > 0.4) jX = wDX > 0 ? 1 : -1;
            if (Math.abs(wDZ) > 0.4) jY = wDZ > 0 ? 1 : -1;
            if (jX === 0 && jY === 0) {
                if (Math.abs(wDX) > Math.abs(wDZ)) jX = wDX > 0 ? 1 : -1;
                else jY = wDZ > 0 ? 1 : -1;
            }

            let nGX = this.three.px + jX, nGY = this.three.py + jY;
            const stepView = screenInputToView(rx, ry, window.player.face);
            this.begin3DMoveTo(nGX, nGY, getMap004StepDuration(this.three.px, this.three.py, nGX, nGY), {
                currentView: stepView.currentView,
                face: stepView.face
            });
        } else {
            window.player.isMoving = false;
        }
    },
    
    checkRandomEncounter: function() {
        if (this.three.safeStepsRemaining > 0) {
            this.three.safeStepsRemaining--;
            return;
        }

        const tierInfo = this.resolveEncounterTier();
        if (!tierInfo || Math.random() >= tierInfo.rate) return;

        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;

        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            this.three.isMovingState = false;
            window.player.isMoving = false;
            sendPartyEncounter(tierInfo);
            return;
        }

        if (typeof window.startEncounterBattle === 'function') {
            this.three.isMovingState = false;
            window.player.isMoving = false;
            window.startEncounterBattle(tierInfo);
        }
    },

    updatePlayerSpriteTexture: function() {
        const bCtx = this.three.bodyCanvas.getContext('2d');
        bCtx.clearRect(0, 0, 128, 128);
        const now = Date.now();
        const isMovingNow = !!this.three.isMovingState;
        if (isMovingNow) {
            this.three.lastMoveActiveTime = now;
        }
        const isWalking = isMovingNow ||
            (this.three.lastMoveActiveTime > 0 && (now - this.three.lastMoveActiveTime) < MAP004_IDLE_DELAY_MS);

        let modelIdx = Math.min(Math.max(parseInt(window.player.skin_id) || 0, 0), 9);
        let img = window.playerImages && window.playerImages[modelIdx]?.complete && window.idleImages && window.idleImages[modelIdx]?.complete ? (isWalking ? window.playerImages[modelIdx] : window.idleImages[modelIdx]) : null;

        if (!img) {
            bCtx.fillStyle = this.theme.wall;
            bCtx.fillRect(32, 32, 64, 64);
            this.three.bodyTexture.needsUpdate = true;
            return;
        }

        const drawFace = isMovingNow
            ? (this.three.moveFace ?? window.player.face ?? 1)
            : (window.player.face ?? 1);
        const directionRows3D = { UP: { row: 0, flip: false }, back: { row: 0, flip: false }, DOWN_RIGHT: { row: 1, flip: false }, "down-right": { row: 1, flip: false }, DOWN_LEFT: { row: 1, flip: true }, "down-left": { row: 1, flip: true }, DOWN: { row: 2, flip: false }, front: { row: 2, flip: false }, UP_RIGHT: { row: 3, flip: false }, "up-right": { row: 3, flip: false }, UP_LEFT: { row: 3, flip: true }, "up-left": { row: 3, flip: true }, RIGHT: { row: 4, flip: false }, side: { row: 4, flip: drawFace === -1 }, LEFT: { row: 4, flip: true } };
        const curV = isMovingNow && this.three.moveView
            ? this.three.moveView
            : (window.player.currentView || "DOWN");
        let dir = directionRows3D[curV] || directionRows3D.DOWN;
        let f = Math.floor(now / (isWalking ? 150 : 333)) % 6;

        const isLocalGhost = Number(window.player?.is_ghost) === 1 && Number(window.player?.ghost_floor) > 0;
        bCtx.save();
        if (isLocalGhost) bCtx.globalAlpha = 0.55;
        if (dir.flip) {
            bCtx.translate(64, 64);
            bCtx.scale(-1, 1);
            bCtx.drawImage(img, f * 128, isWalking ? dir.row * 128 : 0, 128, 128, -64, -64, 128, 128);
        } else {
            bCtx.drawImage(img, f * 128, isWalking ? dir.row * 128 : 0, 128, 128, 0, 0, 128, 128);
        }
        if (isLocalGhost) {
            bCtx.globalAlpha = 0.7;
            const grad = bCtx.createRadialGradient(64, 32, 4, 64, 32, 28);
            grad.addColorStop(0, 'rgba(255, 215, 0, 0.9)');
            grad.addColorStop(0.6, 'rgba(255, 215, 0, 0.3)');
            grad.addColorStop(1, 'rgba(255, 215, 0, 0)');
            bCtx.fillStyle = grad;
            bCtx.beginPath();
            bCtx.arc(64, 32, 28, 0, Math.PI * 2);
            bCtx.fill();
        }
        bCtx.restore();
        this.three.bodyTexture.needsUpdate = true;
    },

    initFloorMatPool: function() {
        if (this.floorMatPool?.length) {
            for (const m of this.floorMatPool) {
                m.map?.dispose();
                m.dispose();
            }
        }
        this.floorMatPool = [];
        for (let i = 0; i < MAP004_FLOOR_MAT_POOL_SIZE; i++) {
            this.floorMatPool.push(this.generateSingleRandomFloorMaterial());
        }
    },

    getFloorMat: function(r, c) {
        return this.floorMatPool[(r * this.width + c) % this.floorMatPool.length];
    },

    ensureSharedChunkGeometries: function() {
        if (!this.sharedWallGeo) {
            this.sharedWallGeo = new THREE.BoxGeometry(this.unitSize, this.wallHeight, this.unitSize);
        }
        if (!this.sharedFloorGeo) {
            this.sharedFloorGeo = new THREE.PlaneGeometry(this.unitSize, this.unitSize);
        }
    },

    getChunkCoords: function(c, r) {
        return {
            cx: Math.floor(c / MAP004_CHUNK_SIZE),
            cy: Math.floor(r / MAP004_CHUNK_SIZE)
        };
    },

    getMaxChunkIndex: function() {
        return {
            maxCx: Math.ceil(this.width / MAP004_CHUNK_SIZE) - 1,
            maxCy: Math.ceil(this.height / MAP004_CHUNK_SIZE) - 1
        };
    },

    chunkKey: function(cx, cy) {
        return `${cx},${cy}`;
    },

    disposeChunkMaterials: function() {
        if (this.wallMats) {
            for (const mats of Object.values(this.wallMats)) {
                for (const m of mats) {
                    m.map?.dispose();
                    m.dispose();
                }
            }
            this.wallMats = null;
        }
        if (this.floorMatPool?.length) {
            for (const m of this.floorMatPool) {
                m.map?.dispose();
                m.dispose();
            }
            this.floorMatPool = [];
        }
    },

    unloadChunk: function(cx, cy) {
        const key = this.chunkKey(cx, cy);
        const groups = this.chunkGroups.get(key);
        if (!groups) return;

        const disposeGroup = (group) => {
            while (group.children.length > 0) {
                const child = group.children[0];
                group.remove(child);
                if (child.material && !Array.isArray(child.material)) {
                    // materials are shared/pooled — do not dispose
                }
            }
        };
        disposeGroup(groups.wallGroup);
        disposeGroup(groups.floorGroup);
        this.three.wallGroup.remove(groups.wallGroup);
        this.three.floorGroup.remove(groups.floorGroup);
        this.chunkGroups.delete(key);
        this.loadedChunks.delete(key);
    },

    disposeAllChunks: function() {
        for (const key of [...this.loadedChunks]) {
            const [cx, cy] = key.split(',').map(Number);
            this.unloadChunk(cx, cy);
        }
        this.chunkLoadQueue = [];
        this.chunkLoadScheduled = false;
        if (this.sharedWallGeo) {
            this.sharedWallGeo.dispose();
            this.sharedWallGeo = null;
        }
        if (this.sharedFloorGeo) {
            this.sharedFloorGeo.dispose();
            this.sharedFloorGeo = null;
        }
    },

    buildChunk: function(cx, cy) {
        const key = this.chunkKey(cx, cy);
        if (this.loadedChunks.has(key)) return;

        this.ensureSharedChunkGeometries();
        if (!this.wallMats) this.wallMats = this.createWallMaterials3D();
        if (!this.floorMatPool.length) this.initFloorMatPool();

        const wallChunkGroup = new THREE.Group();
        const floorChunkGroup = new THREE.Group();
        const startC = cx * MAP004_CHUNK_SIZE;
        const startR = cy * MAP004_CHUNK_SIZE;
        const endC = Math.min(startC + MAP004_CHUNK_SIZE, this.width);
        const endR = Math.min(startR + MAP004_CHUNK_SIZE, this.height);

        for (let r = startR; r < endR; r++) {
            for (let c = startC; c < endC; c++) {
                const x = (c + 0.5) * this.unitSize;
                const z = (r + 0.5) * this.unitSize;
                if (this.collisionMapData[r]?.[c] === 1) {
                    const b = new THREE.Mesh(this.sharedWallGeo, this.wallMats[this.wallSeedData[r][c] % 5]);
                    b.position.set(x, this.wallHeight / 2, z);
                    wallChunkGroup.add(b);
                } else {
                    const t = new THREE.Mesh(this.sharedFloorGeo, this.getFloorMat(r, c));
                    t.rotation.x = -Math.PI / 2;
                    t.position.set(x, 0, z);
                    floorChunkGroup.add(t);
                }
            }
        }

        this.three.wallGroup.add(wallChunkGroup);
        this.three.floorGroup.add(floorChunkGroup);
        this.chunkGroups.set(key, { wallGroup: wallChunkGroup, floorGroup: floorChunkGroup });
        this.loadedChunks.add(key);
    },

    scheduleChunkLoads: function() {
        if (this.chunkLoadScheduled) return;
        this.chunkLoadScheduled = true;
        const self = this;
        requestAnimationFrame(function processFrame() {
            if (window.currentMapConfig?.mapId !== 'map004') {
                self.chunkLoadScheduled = false;
                return;
            }
            let built = 0;
            while (built < MAP004_CHUNKS_PER_FRAME && self.chunkLoadQueue.length > 0) {
                const next = self.chunkLoadQueue.shift();
                self.buildChunk(next.cx, next.cy);
                built++;
            }
            if (self.chunkLoadQueue.length > 0) {
                requestAnimationFrame(processFrame);
            } else {
                self.chunkLoadScheduled = false;
            }
        });
    },

    updateVisibleChunks: function(px, py) {
        if (!this.three.scene) return;
        const centerCx = Math.floor(px / MAP004_CHUNK_SIZE);
        const centerCy = Math.floor(py / MAP004_CHUNK_SIZE);
        const { maxCx, maxCy } = this.getMaxChunkIndex();

        for (const key of [...this.loadedChunks]) {
            const [cx, cy] = key.split(',').map(Number);
            const dist = Math.max(Math.abs(cx - centerCx), Math.abs(cy - centerCy));
            if (dist > MAP004_UNLOAD_RADIUS) {
                this.unloadChunk(cx, cy);
            }
        }

        const needed = [];
        for (let dy = -MAP004_LOAD_RADIUS; dy <= MAP004_LOAD_RADIUS; dy++) {
            for (let dx = -MAP004_LOAD_RADIUS; dx <= MAP004_LOAD_RADIUS; dx++) {
                const cx = centerCx + dx;
                const cy = centerCy + dy;
                if (cx < 0 || cy < 0 || cx > maxCx || cy > maxCy) continue;
                const key = this.chunkKey(cx, cy);
                if (!this.loadedChunks.has(key)) {
                    needed.push({ cx, cy, dist: Math.max(Math.abs(dx), Math.abs(dy)) });
                }
            }
        }
        needed.sort((a, b) => a.dist - b.dist);

        const queueKeys = new Set(this.chunkLoadQueue.map(n => this.chunkKey(n.cx, n.cy)));
        const immediate = [];
        const deferred = [];
        for (const item of needed) {
            const key = this.chunkKey(item.cx, item.cy);
            if (queueKeys.has(key)) continue;
            if (item.dist === 0) immediate.push(item);
            else deferred.push(item);
        }

        for (const item of immediate) {
            this.buildChunk(item.cx, item.cy);
        }
        if (deferred.length > 0) {
            this.chunkLoadQueue.push(...deferred);
            this.scheduleChunkLoads();
        }
    },

    build3DBlocks: function() {
        this.disposeAllChunks();
        this.disposeChunkMaterials();
        this.initFloorMatPool();
        this.wallMats = this.createWallMaterials3D();
        this.ensureSharedChunkGeometries();
        const px = this.three.px ?? this.origin_point.gridX;
        const py = this.three.py ?? this.origin_point.gridY;
        this.updateVisibleChunks(px, py);
    },

    checkPortalTrigger: function(x, y) {
        if (isMap004BossFloor(this.currentLevel)
            || this.currentLevel === MAP004_MAX_FLOOR
            || !this.nextLevelPortal.active) return;
        if (x !== this.nextLevelPortal.gridX || y !== this.nextLevelPortal.gridY) return;
        if (this.currentLevel < MAP004_MAX_FLOOR) {
            this.ascendToFloor(this.currentLevel + 1);
        }
    },

    ensureNodeSafety: function(gx, gy) {
        if (this.collisionMapData[gy]) this.collisionMapData[gy][gx] = 0;
    },

    ensurePartySpawnCorridor: function(originGx, originGy, maxSlots, entryDx, entryDy) {
        const hist = seedTrailHistory(originGx, originGy, entryDx, entryDy, maxSlots);
        for (const [gx, gy] of hist) {
            if (gy >= 0 && gy < this.height && gx >= 0 && gx < this.width) {
                this.ensureNodeSafety(gx, gy);
            }
        }
    },

    _isSnapshotMostlyBlank: function(canvas) {
        const ctx = canvas.getContext('2d');
        const points = [[80, 80], [160, 160], [240, 240], [40, 200], [280, 120]];
        let dark = 0;
        for (const [x, y] of points) {
            const p = ctx.getImageData(x, y, 1, 1).data;
            if (p[0] + p[1] + p[2] < 36) dark++;
        }
        return dark === points.length;
    },

    _captureSceneToCanvas: function(renderer, scene, camera) {
        const size = 320;
        renderer.render(scene, camera);

        const off = document.createElement('canvas');
        off.width = size;
        off.height = size;
        const ctx = off.getContext('2d');
        ctx.drawImage(renderer.domElement, 0, 0, size, size);
        if (!this._isSnapshotMostlyBlank(off)) return off;

        const rt = new THREE.WebGLRenderTarget(size, size);
        const prevTarget = renderer.getRenderTarget();
        renderer.setRenderTarget(rt);
        renderer.render(scene, camera);
        renderer.setRenderTarget(prevTarget);

        const pixels = new Uint8Array(size * size * 4);
        renderer.readRenderTargetPixels(rt, 0, 0, size, size, pixels);
        rt.dispose();

        const imageData = ctx.createImageData(size, size);
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const srcIdx = ((size - 1 - y) * size + x) * 4;
                const dstIdx = (y * size + x) * 4;
                imageData.data[dstIdx] = pixels[srcIdx];
                imageData.data[dstIdx + 1] = pixels[srcIdx + 1];
                imageData.data[dstIdx + 2] = pixels[srcIdx + 2];
                imageData.data[dstIdx + 3] = pixels[srcIdx + 3];
            }
        }
        ctx.putImageData(imageData, 0, 0);
        return off;
    },

    captureBackgroundWithoutUnits: function() {
        const t = this.three;
        if (!t.renderer || !t.scene || !t.camera) return null;

        if (typeof this.update3DPlayerMovementTick === 'function') {
            this.update3DPlayerMovementTick();
        }
        if (window.player) {
            const tx = (t.visualX ?? window.player.gridX + 0.5) * this.unitSize;
            const tz = (t.visualY ?? window.player.gridY + 0.5) * this.unitSize;
            t.camera.position.x = tx + t.cameraDistance * Math.sin(t.cameraAngleX) * Math.cos(t.cameraAngleY);
            t.camera.position.z = tz + t.cameraDistance * Math.cos(t.cameraAngleX) * Math.cos(t.cameraAngleY);
            t.camera.position.y = t.cameraDistance * Math.sin(t.cameraAngleY);
            t.camera.lookAt(tx, 0.3, tz);
        }

        const visStates = [];
        const hide = (obj) => {
            if (!obj) return;
            visStates.push({ obj, was: obj.visible });
            obj.visible = false;
        };

        hide(t.playerSprite);
        hide(t.playerBillboard);
        hide(t.chatBillboard);
        for (const id in t.remotePlayerSprites) {
            const r = t.remotePlayerSprites[id];
            hide(r.sprite);
            hide(r.billboard);
            hide(r.chatBillboard);
        }

        const off = this._captureSceneToCanvas(t.renderer, t.scene, t.camera);

        visStates.forEach(({ obj, was }) => { obj.visible = was; });

        if (this._isSnapshotMostlyBlank(off)) {
            console.warn('[map004] 戰鬥背景快照擷取失敗：畫面過暗');
            return null;
        }
        return off;
    }
};

window.resetMap004SafeSteps = () => {
    if (window.currentMapConfig?.mapId === 'map004') window.currentMapConfig.three.safeStepsRemaining = 5;
};
