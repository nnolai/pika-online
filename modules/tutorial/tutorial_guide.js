/** 教學用假玩家「新手解說員」 */

import { GRID_SIZE, MOVE_DURATION } from '../config.js';
import { player } from '../player.js';
import { allPlayers } from '../network.js';

export const TUTORIAL_GUIDE_ID = 'tutorial_guide';
export const TUTORIAL_GUIDE_SKIN = 5;

const MAP004_STEP_MS = 420;

const EAST_PATH = [
    { x: 26, y: 25 }, { x: 27, y: 25 }, { x: 28, y: 25 }, { x: 29, y: 25 },
    { x: 30, y: 25 }, { x: 31, y: 25 }, { x: 32, y: 25 }, { x: 33, y: 25 },
    { x: 34, y: 25 }, { x: 35, y: 25 }, { x: 36, y: 25 }, { x: 37, y: 25 },
    { x: 38, y: 25 }, { x: 39, y: 25 }, { x: 40, y: 25 }, { x: 41, y: 25 },
    { x: 42, y: 25 }, { x: 43, y: 25 }, { x: 44, y: 25 }, { x: 45, y: 25 },
    { x: 46, y: 25 }, { x: 47, y: 25 }, { x: 48, y: 25 },
];

let guide = null;
let pathIdx = 0;
let marching = false;
let marchTimer = null;
let escortPath = null;
let escortPathIdx = 0;
let escorting = false;

function syncPixelFromGrid(g) {
    g.pixelX = g.gridX * GRID_SIZE + GRID_SIZE / 2;
    g.pixelY = g.gridY * GRID_SIZE + GRID_SIZE / 2;
}

function updateGuidePixelInterp(g, now) {
    if (!g?.isMoving || !g.moveStartTime) return;
    const t = Math.min(1, (now - g.moveStartTime) / MOVE_DURATION);
    const fx = g._fromGridX ?? g.gridX;
    const fy = g._fromGridY ?? g.gridY;
    const tx = g._toGridX ?? g.gridX;
    const ty = g._toGridY ?? g.gridY;
    g.pixelX = (fx + (tx - fx) * t) * GRID_SIZE + GRID_SIZE / 2;
    g.pixelY = (fy + (ty - fy) * t) * GRID_SIZE + GRID_SIZE / 2;
}

export function tickGuideMovement(now = performance.now()) {
    if (!guide?.isMoving) return;
    updateGuidePixelInterp(guide, now);
}

export function gridToScreenMap003(gx, gy) {
    const canvas = document.getElementById('gCanvas');
    if (!canvas) return null;
    const gs = GRID_SIZE;
    const wx = gx * gs + gs / 2;
    const wy = gy * gs + gs / 2;
    const camX = player.pixelX;
    const camY = player.pixelY + 540;
    const distFromCam = camY - wy;
    if (distFromCam <= 1) return null;
    const mode7Zoom = typeof window.getMode7ZoomFactor === 'function' ? window.getMode7ZoomFactor() : 1;
    const fov = 260 / mode7Zoom;
    const z = 440 * mode7Zoom;
    const scale = (fov / distFromCam) * 2.0;
    const W = canvas.width;
    const H = canvas.height;
    const horizon = 95;
    const screenX = W / 2 + (wx - camX) * scale;
    const screenY = horizon + (z * fov) / distFromCam;
    const rect = canvas.getBoundingClientRect();
    const size = Math.max(52, gs * scale * 0.9);
    return {
        left: rect.left + (screenX / W) * rect.width - size / 2,
        top: rect.top + (screenY / H) * rect.height - size / 2,
        width: size,
        height: size,
    };
}

export function isGuideEscorting() {
    return escorting;
}

export function spawnGuideNearPlayer() {
    const gx = player.gridX + 1;
    const gy = player.gridY;
    guide = {
        id: TUTORIAL_GUIDE_ID,
        name: '新手解說員',
        char_name: '新手解說員',
        skin_id: TUTORIAL_GUIDE_SKIN,
        gridX: gx,
        gridY: gy,
        targetGridX: gx,
        targetGridY: gy,
        pixelX: 0,
        pixelY: 0,
        isMoving: false,
        moveStartTime: 0,
        currentView: 'right',
        face: 1,
        currentMapId: 'map003',
        isBattling: false,
        active_pet: null,
        positionHistory: [[gx, gy]],
        lastMoveDx: 1,
        lastMoveDy: 0,
        localMoveStartTime: 0,
    };
    syncPixelFromGrid(guide);
    pathIdx = 0;
    marching = false;
    return guide;
}

export function getGuide() {
    return guide;
}

export function despawnGuide() {
    guide = null;
    marching = false;
    escorting = false;
    escortPath = null;
    escortPathIdx = 0;
    if (marchTimer) {
        clearInterval(marchTimer);
        marchTimer = null;
    }
    if (allPlayers[TUTORIAL_GUIDE_ID]) {
        delete allPlayers[TUTORIAL_GUIDE_ID];
    }
}

export function getGuideRenderState() {
    if (!guide || guide.currentMapId !== window.currentMapConfig?.mapId) return null;
    return guide;
}

function canWalk(gx, gy) {
    const cfg = window.currentMapConfig;
    if (!cfg?.collisionMapData) return true;
    if (gx < 0 || gy < 0 || gx >= cfg.width || gy >= cfg.height) return false;
    return cfg.collisionMapData[gy]?.[gx] === 0;
}

function stepGuideTo(tx, ty, onDone) {
    if (!guide) return;
    const dx = Math.sign(tx - guide.gridX);
    const dy = Math.sign(ty - guide.gridY);
    if (dx === 0 && dy === 0) {
        onDone?.();
        return;
    }
    const nx = guide.gridX + dx;
    const ny = guide.gridY + dy;
    if (!canWalk(nx, ny)) {
        onDone?.();
        return;
    }
    if (!guide.positionHistory) guide.positionHistory = [[guide.gridX, guide.gridY]];
    guide.positionHistory.unshift([guide.gridX, guide.gridY]);
    if (guide.positionHistory.length > 10) guide.positionHistory.pop();
    guide.lastMoveDx = dx;
    guide.lastMoveDy = dy;
    guide._fromGridX = guide.gridX;
    guide._fromGridY = guide.gridY;
    guide._toGridX = nx;
    guide._toGridY = ny;
    guide.localMoveStartTime = performance.now();
    guide.isMoving = true;
    guide.moveStartTime = performance.now();
    guide.targetGridX = nx;
    guide.targetGridY = ny;
    if (dx > 0) guide.currentView = 'right';
    else if (dx < 0) guide.currentView = 'left';
    else if (dy > 0) guide.currentView = 'front';
    else if (dy < 0) guide.currentView = 'up';
    guide.face = dx !== 0 ? (dx > 0 ? 1 : -1) : guide.face;
    updateGuidePixelInterp(guide, guide.moveStartTime);
    setTimeout(() => {
        if (!guide) {
            onDone?.();
            return;
        }
        guide.gridX = nx;
        guide.gridY = ny;
        guide.isMoving = false;
        syncPixelFromGrid(guide);
        window.onPartyFrontPlayerUpdate?.(TUTORIAL_GUIDE_ID);
        onDone?.();
    }, MOVE_DURATION);
}

export function findEscortTargetNear(gx, gy) {
    if (canWalk(gx, gy)) return { x: gx, y: gy };
    const key = (x, y) => `${x},${y}`;
    const queue = [{ x: gx, y: gy }];
    const seen = new Set([key(gx, gy)]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (queue.length) {
        const cur = queue.shift();
        for (const [dx, dy] of dirs) {
            const nx = cur.x + dx;
            const ny = cur.y + dy;
            const k = key(nx, ny);
            if (seen.has(k)) continue;
            seen.add(k);
            if (canWalk(nx, ny)) return { x: nx, y: ny };
            queue.push({ x: nx, y: ny });
        }
    }
    return { x: gx, y: gy };
}

export function findPathMap003(fromX, fromY, toX, toY) {
    if (fromX === toX && fromY === toY) return [];
    const key = (x, y) => `${x},${y}`;
    const queue = [{ x: fromX, y: fromY, path: [] }];
    const seen = new Set([key(fromX, fromY)]);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (queue.length) {
        const cur = queue.shift();
        for (const [dx, dy] of dirs) {
            const nx = cur.x + dx;
            const ny = cur.y + dy;
            const k = key(nx, ny);
            if (seen.has(k)) continue;
            if (!canWalk(nx, ny)) continue;
            seen.add(k);
            const nextPath = cur.path.concat([{ x: nx, y: ny }]);
            if (nx === toX && ny === toY) return nextPath;
            queue.push({ x: nx, y: ny, path: nextPath });
        }
    }
    return null;
}

export function startGuideEscort(targetGx, targetGy, onArrive) {
    if (!guide) return;
    escorting = true;
    const path = findPathMap003(guide.gridX, guide.gridY, targetGx, targetGy);
    if (!path?.length) {
        escorting = false;
        onArrive?.();
        return;
    }
    escortPath = path;
    escortPathIdx = 0;
    const walkNext = () => {
        if (!guide || !escortPath || escortPathIdx >= escortPath.length) {
            escorting = false;
            escortPath = null;
            escortPathIdx = 0;
            onArrive?.();
            return;
        }
        if (guide.isMoving) return;
        const wp = escortPath[escortPathIdx];
        stepGuideTo(wp.x, wp.y, () => {
            escortPathIdx++;
            if (escortPathIdx >= escortPath.length) {
                escorting = false;
                escortPath = null;
                escortPathIdx = 0;
                onArrive?.();
            } else {
                setTimeout(walkNext, 80);
            }
        });
    };
    walkNext();
}

export function startMarchEast(onReachTeleport) {
    if (!guide || marching) return;
    marching = true;
    const march = () => {
        if (!guide || pathIdx >= EAST_PATH.length) {
            marching = false;
            if (marchTimer) clearInterval(marchTimer);
            marchTimer = null;
            onReachTeleport?.();
            return;
        }
        if (guide.isMoving) return;
        const wp = EAST_PATH[pathIdx];
        stepGuideTo(wp.x, wp.y, () => {
            pathIdx++;
            if (pathIdx >= EAST_PATH.length) {
                marching = false;
                if (marchTimer) clearInterval(marchTimer);
                marchTimer = null;
                onReachTeleport?.();
            }
        });
    };
    marchTimer = setInterval(march, MOVE_DURATION + 80);
    march();
}

export function pickGuideAtCanvas(clientX, clientY) {
    if (!guide || window.currentMapConfig?.mapId !== 'map003') return false;
    const canvas = document.getElementById('gCanvas');
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    const sx = (clientX - rect.left) * (canvas.width / rect.width);
    const sy = (clientY - rect.top) * (canvas.height / rect.height);
    const gs = GRID_SIZE;
    const wx = guide.gridX * gs + gs / 2;
    const wy = guide.gridY * gs + gs / 2;
    const camX = player.pixelX;
    const camY = player.pixelY + 540;
    const distFromCam = camY - wy;
    if (distFromCam <= 1) return false;
    const mode7Zoom = typeof window.getMode7ZoomFactor === 'function' ? window.getMode7ZoomFactor() : 1;
    const fov = 260 / mode7Zoom;
    const z = 440 * mode7Zoom;
    const scale = (fov / distFromCam) * 2.0;
    const W = canvas.width;
    const horizon = 95;
    const screenX = W / 2 + (wx - camX) * scale;
    const screenY = horizon + (z * fov) / distFromCam;
    return Math.hypot(sx - screenX, sy - screenY) < Math.max(52, gs * scale * 0.8);
}

export function getGuideAsPartyLeader() {
    if (!guide) return null;
    return {
        id: TUTORIAL_GUIDE_ID,
        gridX: guide.gridX,
        gridY: guide.gridY,
        pixelX: guide.pixelX,
        pixelY: guide.pixelY,
        face: guide.face,
        currentView: guide.currentView,
        isMoving: guide.isMoving,
        positionHistory: [[guide.gridX, guide.gridY]],
        lastMoveDx: 1,
        lastMoveDy: 0,
    };
}

function canWalkMap004(gx, gy) {
    const cfg = window.currentMapConfig;
    if (cfg?.mapId !== 'map004' || !cfg.collisionMapData) return false;
    if (gx < 0 || gy < 0 || gx >= cfg.width || gy >= cfg.height) return false;
    return cfg.collisionMapData[gy]?.[gx] === 0;
}

function syncGuideToAllPlayersMap004(fromX, fromY, toX, toY, isMoving) {
    if (!guide) return;
    const now = performance.now();
    allPlayers[TUTORIAL_GUIDE_ID] = {
        id: TUTORIAL_GUIDE_ID,
        name: '新手解說員',
        char_name: '新手解說員',
        skin_id: TUTORIAL_GUIDE_SKIN,
        gridX: toX,
        gridY: toY,
        targetGridX: toX,
        targetGridY: toY,
        currentMapId: 'map004',
        map004Level: window.currentMapConfig?.currentLevel ?? 1,
        isMoving: !!isMoving,
        localMoveStartTime: isMoving ? now : 0,
        _visualMoving: !!isMoving,
        _interpFromX: fromX,
        _interpFromY: fromY,
        _interpToX: toX,
        _interpToY: toY,
        _moveDuration3D: MAP004_STEP_MS,
        face: guide.face,
        currentView: guide.currentView,
        lastMoveTime: Date.now(),
    };
}

export function spawnGuideOnMap004() {
    const cfg = window.currentMapConfig;
    const px = cfg?.three?.px ?? player.gridX ?? 3;
    const py = cfg?.three?.py ?? player.gridY ?? 3;
    let gx = px;
    let gy = py + 1;
    if (!canWalkMap004(gx, gy)) {
        gx = px + 1;
        gy = py;
    }
    if (!canWalkMap004(gx, gy)) {
        gx = px;
        gy = py;
    }
    guide = {
        id: TUTORIAL_GUIDE_ID,
        name: '新手解說員',
        char_name: '新手解說員',
        skin_id: TUTORIAL_GUIDE_SKIN,
        gridX: gx,
        gridY: gy,
        targetGridX: gx,
        targetGridY: gy,
        pixelX: 0,
        pixelY: 0,
        isMoving: false,
        moveStartTime: 0,
        currentView: 'front',
        face: 1,
        currentMapId: 'map004',
        map004Level: cfg?.currentLevel ?? 1,
        isBattling: false,
        active_pet: null,
        positionHistory: [[gx, gy]],
        lastMoveDx: 0,
        lastMoveDy: 1,
        localMoveStartTime: 0,
    };
    syncGuideToAllPlayersMap004(gx, gy, gx, gy, false);
    return guide;
}

function stepGuideMap004(dx, dy, onDone) {
    if (!guide) {
        onDone?.();
        return;
    }
    const nx = guide.gridX + dx;
    const ny = guide.gridY + dy;
    if (!canWalkMap004(nx, ny)) {
        onDone?.();
        return;
    }
    const fromX = guide.gridX;
    const fromY = guide.gridY;
    guide.isMoving = true;
    guide.moveStartTime = performance.now();
    guide.localMoveStartTime = performance.now();
    guide.lastMoveDx = dx;
    guide.lastMoveDy = dy;
    guide.targetGridX = nx;
    guide.targetGridY = ny;
    if (dx > 0) guide.currentView = 'right';
    else if (dx < 0) guide.currentView = 'left';
    else if (dy > 0) guide.currentView = 'front';
    else if (dy < 0) guide.currentView = 'up';
    guide.face = dx !== 0 ? (dx > 0 ? 1 : -1) : guide.face;
    syncGuideToAllPlayersMap004(fromX, fromY, nx, ny, true);
    setTimeout(() => {
        if (!guide) {
            onDone?.();
            return;
        }
        guide.gridX = nx;
        guide.gridY = ny;
        guide.isMoving = false;
        guide.positionHistory.unshift([nx, ny]);
        if (guide.positionHistory.length > 10) guide.positionHistory.pop();
        syncGuideToAllPlayersMap004(nx, ny, nx, ny, false);
        onDone?.();
    }, MAP004_STEP_MS);
}

export function startGuideWalkSteps(steps, dx, dy, onComplete) {
    let remaining = steps;
    const walk = () => {
        if (remaining <= 0) {
            onComplete?.();
            return;
        }
        stepGuideMap004(dx, dy, () => {
            remaining -= 1;
            if (remaining > 0) {
                setTimeout(walk, 80);
            } else {
                onComplete?.();
            }
        });
    };
    walk();
}
