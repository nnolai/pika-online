// modules/party_trail.js — 組隊火車 trail 共用（世界格，唔依賴 2D view）

const MAX_TRAIL = 10;

/** trail 頭格必須同隊長當前格；其後只保留連續正交一步（截斷跨圖跳格殘留） */
export function sanitizeTrailHistory(leaderGx, leaderGy, trailHistory) {
    if (!Array.isArray(trailHistory) || trailHistory.length === 0) return null;
    const gx = Number(leaderGx);
    const gy = Number(leaderGy);
    if (!Number.isFinite(gx) || !Number.isFinite(gy)) return null;
    const head = trailHistory[0];
    if (!head || Number(head[0]) !== gx || Number(head[1]) !== gy) return null;
    const out = [[gx, gy]];
    for (let i = 1; i < trailHistory.length; i++) {
        const x = Number(trailHistory[i][0]);
        const y = Number(trailHistory[i][1]);
        const [px, py] = out[out.length - 1];
        if (!Number.isFinite(x) || !Number.isFinite(y)) break;
        if (Math.abs(x - px) + Math.abs(y - py) !== 1) break;
        out.push([x, y]);
    }
    return out;
}

function alignHistoryToGrid(hist, gx, gy) {
    if (!Array.isArray(hist) || hist.length === 0) return [[gx, gy]];
    if (hist[0][0] === gx && hist[0][1] === gy) return hist;
    return [[gx, gy]];
}

function getHistory(p) {
    if (!p) return [];
    const gx = Number(p.gridX);
    const gy = Number(p.gridY);
    const raw = Array.isArray(p.trailHistory) && p.trailHistory.length > 0
        ? p.trailHistory
        : (Array.isArray(p.positionHistory) && p.positionHistory.length > 0
            ? p.positionHistory
            : null);
    if (raw && Number.isFinite(gx) && Number.isFinite(gy)) {
        const safe = sanitizeTrailHistory(gx, gy, raw);
        if (safe?.length) return safe;
        return [[gx, gy]];
    }
    if (Number.isFinite(gx) && Number.isFinite(gy)) {
        return [[gx, gy]];
    }
    return [];
}

function getTravelVectorFromHistory(hist) {
    if (hist.length < 2) return null;
    const [cx, cy] = hist[0];
    const [px, py] = hist[1];
    const dx = cx - px;
    const dy = cy - py;
    if (dx === 0 && dy === 0) return null;
    return { dx, dy };
}

function getTravelVector(p) {
    const hist = getHistory(p);
    const fromHist = getTravelVectorFromHistory(hist);
    if (fromHist) return fromHist;

    if (p?.lastMoveDx != null || p?.lastMoveDy != null) {
        const dx = Number(p.lastMoveDx) || 0;
        const dy = Number(p.lastMoveDy) || 0;
        if (dx !== 0 || dy !== 0) return { dx, dy };
    }

    if (p?.isMoving && p.targetGridX != null && p.targetGridY != null) {
        const dx = p.targetGridX - p.gridX;
        const dy = p.targetGridY - p.gridY;
        if (dx !== 0 || dy !== 0) return { dx, dy };
    }

    const face = p?.face || 1;
    const view = p?.currentView || p?.view || 'front';
    if (view === 'back' || view === 'DOWN') return { dx: 0, dy: 1 };
    if (view === 'front' || view === 'UP') return { dx: 0, dy: -1 };
    return { dx: -face, dy: 0 };
}

function walkBackFrom(gx, gy, backDx, backDy, steps) {
    let x = gx;
    let y = gy;
    const bdx = backDx === 0 && backDy === 0 ? 0 : -Math.sign(backDx);
    const bdy = backDx === 0 && backDy === 0 ? -1 : (backDx === 0 ? -Math.sign(backDy) : 0);
    for (let s = 0; s < steps; s++) {
        if (bdx !== 0) x += bdx;
        else y += bdy;
    }
    return { x, y };
}

/** 從玩家 trail 上落後 slotsBack 格 */
export function getTrailSlot(p, slotsBack = 1) {
    if (!p || slotsBack <= 0) return null;
    const rawHist = getHistory(p);
    const gx = p.gridX ?? rawHist[0]?.[0] ?? 0;
    const gy = p.gridY ?? rawHist[0]?.[1] ?? 0;
    const hist = alignHistoryToGrid(rawHist, gx, gy);

    if (hist.length > slotsBack) {
        const [hx, hy] = hist[slotsBack];
        return { x: hx, y: hy };
    }

    const travel = getTravelVector(p);
    if (!travel) {
        const face = p.face || 1;
        const view = p.currentView || p.view || 'front';
        let x = gx;
        let y = gy;
        for (let s = 0; s < slotsBack; s++) {
            if (view === 'back' || view === 'DOWN') y += 1;
            else if (view === 'front' || view === 'UP') y -= 1;
            else x -= face;
        }
        return { x, y };
    }

    const need = slotsBack - (hist.length - 1);
    const start = hist.length > 0 ? hist[hist.length - 1] : [gx, gy];
    return walkBackFrom(start[0], start[1], travel.dx, travel.dy, Math.max(need, slotsBack));
}

/** 隊伍第 chainIndex 人（0=隊長）應站邊格 */
export function getChainSlot(leader, chainIndex, payload = null) {
    if (!leader || chainIndex <= 0) {
        const gx = leader?.gridX ?? payload?.gridX ?? 0;
        const gy = leader?.gridY ?? payload?.gridY ?? 0;
        return { x: gx, y: gy };
    }

    const leaderGx = leader?.gridX ?? payload?.gridX ?? 0;
    const leaderGy = leader?.gridY ?? payload?.gridY ?? 0;
    const safeTrail = sanitizeTrailHistory(
        leaderGx,
        leaderGy,
        payload?.trailHistory
    ) ?? sanitizeTrailHistory(leaderGx, leaderGy, getHistory(leader));

    if (safeTrail && safeTrail.length > chainIndex) {
        const [hx, hy] = safeTrail[chainIndex];
        return { x: hx, y: hy };
    }

    const hist = safeTrail ?? alignHistoryToGrid(getHistory(leader), leaderGx, leaderGy);

    if (hist.length > chainIndex) {
        const [hx, hy] = hist[chainIndex];
        return { x: hx, y: hy };
    }

    const gx = leaderGx;
    const gy = leaderGy;

    let backDx = payload?.lastMoveDx;
    let backDy = payload?.lastMoveDy;
    if ((backDx == null && backDy == null) || (backDx === 0 && backDy === 0)) {
        const travel = getTravelVectorFromHistory(hist) || getTravelVector(leader);
        backDx = travel?.dx ?? 0;
        backDy = travel?.dy ?? -1;
    }

    return walkBackFrom(gx, gy, Number(backDx) || 0, Number(backDy) || 0, chainIndex);
}

function isWalkableCell(mapConfig, gx, gy) {
    if (!mapConfig?.collisionMapData) return true;
    const row = mapConfig.collisionMapData[gy];
    if (!row) return false;
    return row[gx] === 0;
}

/** 隊伍傳送落點：先 getChainSlot，牆格則沿 trail 或 BFS 找最近可走格 */
export function resolveWalkableChainSlot(mapConfig, leader, chainIndex, payload = null) {
    const slot = getChainSlot(leader, chainIndex, payload);
    if (!mapConfig?.collisionMapData || isWalkableCell(mapConfig, slot.x, slot.y)) {
        return slot;
    }

    const leaderGx = leader?.gridX ?? payload?.gridX ?? slot.x;
    const leaderGy = leader?.gridY ?? payload?.gridY ?? slot.y;
    const safeTrail = sanitizeTrailHistory(leaderGx, leaderGy, payload?.trailHistory)
        ?? sanitizeTrailHistory(leaderGx, leaderGy, getHistory(leader));
    if (safeTrail) {
        for (let i = 1; i < safeTrail.length; i++) {
            const [tx, ty] = safeTrail[i];
            if (isWalkableCell(mapConfig, tx, ty)) return { x: tx, y: ty };
        }
    }

    const width = mapConfig.width ?? 64;
    const height = mapConfig.height ?? 64;
    const visited = new Set([`${slot.x},${slot.y}`]);
    const queue = [[slot.x, slot.y]];

    while (queue.length > 0) {
        const [x, y] = queue.shift();
        if (isWalkableCell(mapConfig, x, y)) return { x, y };
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            const key = `${nx},${ny}`;
            if (visited.has(key)) continue;
            visited.add(key);
            queue.push([nx, ny]);
        }
    }

    return slot;
}

/** 入場時初始化 positionHistory 鏈 */
export function seedTrailHistory(gx, gy, backDx, backDy, length = MAX_TRAIL) {
    const hist = [[gx, gy]];
    let x = gx;
    let y = gy;
    const bdx = backDx === 0 && backDy === 0 ? 0 : -Math.sign(backDx);
    const bdy = backDx === 0 && backDy === 0 ? -1 : (backDx === 0 ? -Math.sign(backDy) : 0);
    for (let i = 1; i < length; i++) {
        if (bdx !== 0) x += bdx;
        else y += bdy;
        hist.push([x, y]);
    }
    return hist;
}

/** 為隊員建立落後隊長/前方節點嘅 history */
export function seedMemberTrailHistory(slotGx, slotGy, leaderOrFront, payload = null) {
    const leaderGx = leaderOrFront?.gridX ?? payload?.gridX ?? slotGx;
    const leaderGy = leaderOrFront?.gridY ?? payload?.gridY ?? slotGy;
    const leaderHist = sanitizeTrailHistory(leaderGx, leaderGy, payload?.trailHistory)
        ?? sanitizeTrailHistory(leaderGx, leaderGy, getHistory(leaderOrFront))
        ?? alignHistoryToGrid(getHistory(leaderOrFront), leaderGx, leaderGy);

    if (leaderHist.length > 1) {
        const idx = leaderHist.findIndex(([hx, hy]) => hx === slotGx && hy === slotGy);
        if (idx >= 0) {
            return leaderHist.slice(idx).concat(
                seedTrailHistory(
                    leaderHist[leaderHist.length - 1][0],
                    leaderHist[leaderHist.length - 1][1],
                    leaderHist[0][0] - leaderHist[1][0],
                    leaderHist[0][1] - leaderHist[1][1],
                    MAX_TRAIL - leaderHist.length + idx
                ).slice(1)
            ).slice(0, MAX_TRAIL);
        }
    }

    const travel = getTravelVector(leaderOrFront);
    const backDx = payload?.lastMoveDx ?? travel?.dx ?? 0;
    const backDy = payload?.lastMoveDy ?? travel?.dy ?? -1;
    return seedTrailHistory(slotGx, slotGy, Number(backDx) || 0, Number(backDy) || 0, MAX_TRAIL);
}

export function isBackwardWorldStep(stepX, stepY, travel) {
    if (!travel || (travel.dx === 0 && travel.dy === 0)) return false;
    return stepX * travel.dx + stepY * travel.dy < 0;
}

export function getWorldTravelVector(p) {
    return getTravelVector(p);
}
