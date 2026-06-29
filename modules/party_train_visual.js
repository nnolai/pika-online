import { myId, allPlayers, getRemotePlayerInterpolation } from './network.js';
import { player } from './player.js';
import { MOVE_DURATION } from './config.js';
import { getTrailSlot } from './party_trail.js';

const TRAIN_VISUAL_CATCHUP_STEPS = 2;
const TRAIN_VISUAL_MIN_CATCHUP_MS = 130;

export function isPartyTrainMember(p) {
    if (!p?.partyChain || p.partyChain.length < 2) return false;
    const idx = p.partyChain.indexOf(p.id);
    return idx > 0;
}

/** 只有隊長自己嘅畫面先用火車視覺，避免覆蓋真實 network 位置 */
export function shouldUsePartyTrainVisual(p) {
    if (p?.isBattling) return false;
    if (!isPartyTrainMember(p)) return false;
    const party = window.myCurrentParty;
    if (!party || party.leader !== myId) return false;
    return p.partyChain?.[0] === party.leader;
}

export function getPlayerSlotsBehindLeader(p) {
    if (!isPartyTrainMember(p)) return 0;
    return p.partyChain.indexOf(p.id);
}

export function getPartyLeaderRef(p) {
    if (!p?.partyChain?.length) return null;
    const leaderId = p.partyChain[0];
    if (leaderId === myId) return player;
    return allPlayers[leaderId] || null;
}

export function isLeaderMoving(leader, now, is3DLeaderMoving = null) {
    if (!leader) return false;
    if (leader === player || leader.id === myId) {
        if (typeof is3DLeaderMoving === 'function') {
            return is3DLeaderMoving();
        }
        return !!leader.isMoving;
    }
    return !!(leader.isMoving || leader._visualMoving || getRemotePlayerInterpolation(leader, now));
}

function getLeaderMoveProgress(leader, now, is3DLeaderMoving = null) {
    if (!leader) return { prog: 0, moving: false };

    if (leader === player || leader.id === myId) {
        if (typeof is3DLeaderMoving === 'function' && is3DLeaderMoving()) {
            const t = window.currentMapConfig?.three;
            if (t?.isMovingState) {
                const prog = Math.min(Math.max(t.moveProgress ?? 0, 0), 1);
                return { prog, moving: prog < 1 };
            }
        }
        if (leader.isMoving && leader.moveStartTime > 0) {
            const dur = leader._moveDuration || MOVE_DURATION;
            const prog = Math.min((now - leader.moveStartTime) / dur, 1);
            return { prog, moving: prog < 1 };
        }
        return { prog: 0, moving: false };
    }

    const interp = getRemotePlayerInterpolation(leader, now);
    if (interp && (leader.isMoving || leader._visualMoving)) {
        return { prog: interp.prog, moving: interp.prog < 1 };
    }
    return { prog: 0, moving: false };
}

/**
 * 隊長視角：全隊用同一 move clock 插值（同寵物跟隨模型）
 * slotIndex = 隊伍鏈上位置（1 = 隊長後第一節）
 */
export function getChainVisualPos(leader, slotIndex, now, is3DLeaderMoving = null) {
    if (!leader || slotIndex <= 0) return null;

    const rawHist = Array.isArray(leader.positionHistory) ? leader.positionHistory : [];
    const gx = leader.gridX ?? rawHist[0]?.[0] ?? 0;
    const gy = leader.gridY ?? rawHist[0]?.[1] ?? 0;
    const hist = (rawHist.length > 0 && rawHist[0][0] === gx && rawHist[0][1] === gy)
        ? rawHist
        : [[gx, gy]];
    const { prog, moving } = getLeaderMoveProgress(leader, now, is3DLeaderMoving);

    if (hist.length > slotIndex) {
        const [ox, oy] = hist[slotIndex];
        const destIdx = slotIndex - 1;
        if (moving && hist.length > destIdx && destIdx >= 0) {
            const [dx, dy] = hist[destIdx];
            const visualX = ox + 0.5 + (dx - ox) * prog;
            const visualY = oy + 0.5 + (dy - oy) * prog;
            const stepDx = dx - ox;
            const stepDy = dy - oy;
            return {
                gx: ox,
                gy: oy,
                visualX,
                visualY,
                isMoving: prog < 1,
                dir: stepDx !== 0 || stepDy !== 0 ? { dx: stepDx, dy: stepDy } : null,
            };
        }
        return {
            gx: ox,
            gy: oy,
            visualX: ox + 0.5,
            visualY: oy + 0.5,
            isMoving: false,
            dir: null,
        };
    }

    const trail = getTrailSlot(leader, slotIndex);
    if (!trail) return null;
    return {
        gx: trail.x,
        gy: trail.y,
        visualX: trail.x + 0.5,
        visualY: trail.y + 0.5,
        isMoving: false,
        dir: null,
    };
}

/** 隊長路徑上落後 N 格的理想格子（隊長視覺火車位） */
export function getLeaderTrailSlot(leader, slotsBack, now, is3DLeaderMoving = null) {
    const pos = getChainVisualPos(leader, slotsBack, now, is3DLeaderMoving);
    if (!pos) return null;
    return { gx: pos.gx, gy: pos.gy };
}

export function default2DStepDuration(_fromX, _fromY, _toX, _toY, lagSteps) {
    if (lagSteps > 1) {
        return Math.max(TRAIN_VISUAL_MIN_CATCHUP_MS, MOVE_DURATION / Math.min(lagSteps, 3));
    }
    return MOVE_DURATION;
}

/** lag 超過 2 格時漸進追趕；平時由 getChainVisualPos 直接插值 */
export function tickPartyTrainVisual(visual, idealGx, idealGy, now, stepDurationFn = default2DStepDuration) {
    if (!visual) {
        return {
            gx: idealGx,
            gy: idealGy,
            visualX: idealGx + 0.5,
            visualY: idealGy + 0.5,
            isMoving: false,
        };
    }

    const lagSteps = Math.abs(idealGx - visual.gx) + Math.abs(idealGy - visual.gy);
    if (lagSteps <= TRAIN_VISUAL_CATCHUP_STEPS) {
        visual.gx = idealGx;
        visual.gy = idealGy;
        visual.visualX = idealGx + 0.5;
        visual.visualY = idealGy + 0.5;
        visual.isMoving = false;
        return visual;
    }

    if (visual.gx === idealGx && visual.gy === idealGy) {
        visual.isMoving = false;
        visual.visualX = idealGx + 0.5;
        visual.visualY = idealGy + 0.5;
        return visual;
    }

    if (!visual.isMoving) {
        const dx = idealGx - visual.gx;
        const dy = idealGy - visual.gy;
        let stepX = 0;
        let stepY = 0;
        if (Math.abs(dx) + Math.abs(dy) === 1) {
            stepX = dx;
            stepY = dy;
        } else {
            stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
            stepY = stepX === 0 ? Math.sign(dy) : 0;
        }
        visual.fromX = visual.gx;
        visual.fromY = visual.gy;
        visual.toX = visual.gx + stepX;
        visual.toY = visual.gy + stepY;
        visual.moveStartTime = now;
        visual.moveDurationMs = stepDurationFn(
            visual.gx, visual.gy, visual.toX, visual.toY, lagSteps
        );
        visual.isMoving = true;
    }

    if (visual.isMoving) {
        const rawProg = Math.min((now - visual.moveStartTime) / visual.moveDurationMs, 1);
        visual.visualX = visual.fromX + 0.5 + (visual.toX - visual.fromX) * rawProg;
        visual.visualY = visual.fromY + 0.5 + (visual.toY - visual.fromY) * rawProg;
        if (rawProg >= 1) {
            visual.gx = visual.toX;
            visual.gy = visual.toY;
            visual.isMoving = false;
        }
    }

    return visual;
}

/** 2D 畫面：由格子步進向量推算八方向 view / face */
export function gridDeltaToView(dx, dy, fallbackFace = 1) {
    if (dx === 0 && dy > 0) return { currentView: 'front', face: fallbackFace };
    if (dx > 0 && dy > 0) return { currentView: 'down-right', face: 1 };
    if (dx > 0 && dy === 0) return { currentView: 'right', face: 1 };
    if (dx > 0 && dy < 0) return { currentView: 'up-right', face: 1 };
    if (dx === 0 && dy < 0) return { currentView: 'up', face: fallbackFace };
    if (dx < 0 && dy < 0) return { currentView: 'up-left', face: -1 };
    if (dx < 0 && dy === 0) return { currentView: 'left', face: -1 };
    if (dx < 0 && dy > 0) return { currentView: 'down-left', face: -1 };
    return { currentView: 'front', face: fallbackFace };
}

export function clearPartyTrainVisualState(p) {
    if (!p) return;
    delete p._trainVisual;
    delete p._trainVisualDir;
}
