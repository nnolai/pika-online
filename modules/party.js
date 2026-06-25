import {
    myId,
    allPlayers,
    sendPartyJoin,
    sendPartyLeave,
    sendPartyDisband,
    onPartyUpdate,
    onPartyError,
    onPartyMapSync
} from './network.js';
import { MOVE_DURATION, PARTY_FOLLOW_DURATION } from './config.js';
import { player, tryStepMove } from './player.js';
import { addChatMessage } from './chat.js';

let trainState = { frontId: null, lastFrontGrid: null };
let lastMapSyncKey = '';

function getPartySlotGrid(leaderGx, leaderGy, slotIndex, face, view) {
    let x = leaderGx;
    let y = leaderGy;
    for (let s = 0; s < slotIndex; s++) {
        if (view === 'back') y += 1;
        else if (view === 'front') y -= 1;
        else x -= face || 1;
    }
    return { x, y };
}

export async function applyPartyMapSync(payload) {
    if (!payload?.mapId || payload.leaderId === myId) return;
    const party = window.myCurrentParty;
    if (!party || party.leader !== payload.leaderId) return;

    const map004Level = payload.mapId === 'map004' ? (payload.map004Level ?? 1) : 0;
    const syncKey = `${payload.mapId}:${map004Level}:${payload.gridX}:${payload.gridY}`;
    if (lastMapSyncKey === syncKey && player.currentMapId === payload.mapId) return;
    lastMapSyncKey = syncKey;

    const chain = getPartyChain(party);
    const myIdx = Math.max(0, chain.indexOf(myId));
    const slot = getPartySlotGrid(
        payload.gridX,
        payload.gridY,
        myIdx,
        payload.face ?? 1,
        payload.view || 'front'
    );

    const transition = window.executeMapTransition;
    if (!transition) return;

    player.isMoving = false;
    await transition(payload.mapId, slot.x, slot.y, { map004Level });

    resetTrainState();
    trainState.frontId = party.leader;
    trainState.lastFrontGrid = [payload.gridX, payload.gridY];

    addChatMessage({ name: '系統' }, `已跟隨隊長進入 ${payload.mapId}`, false);
}

export function getPartyChain(party) {
    if (!party) return [];
    return [party.leader, ...(party.members || [])];
}

/** 隊伍火車中（隊長 + 至少 1 隊員）：寵物改由隊員站位 */
export function isPartyTrainActive(party = window.myCurrentParty) {
    return !!(party && party.members && party.members.length > 0);
}

export function isPlayerInPartyTrain(p) {
    if (!p) return false;
    const isLocal = p === player || p.id === window.myId;
    if (isLocal) {
        return isPartyTrainActive(window.myCurrentParty);
    }
    if (p.disablePetStroll === true) return true;
    if (Array.isArray(p.partyMembers) && p.partyMembers.length > 0) return true;
    if (Array.isArray(p.partyChain) && p.partyChain.length > 1) return true;
    return false;
}

/** 無隊伍或僅隊長一人時顯示寵物；火車隊伍中全員（含隊長）隱藏寵物 */
export function shouldShowPetForPlayer(p) {
    if (!p?.active_pet?.monster_id) return false;
    if (Number(p.active_pet.hp) <= 0) return false;
    return !isPlayerInPartyTrain(p);
}

export function shouldShowPetLocal() {
    if (!player.active_pet?.monster_id) return false;
    return !isPartyTrainActive();
}

/** 寵物跟隨位：前方玩家身後一格 */
function getBehindGrid(frontP) {
    if (!frontP) return null;
    if (frontP.positionHistory && frontP.positionHistory.length > 1) {
        const [gx, gy] = frontP.positionHistory[1];
        return { x: gx, y: gy };
    }
    const face = frontP.face || 1;
    const view = frontP.currentView || frontP.view || 'front';
    let x = frontP.gridX;
    let y = frontP.gridY;
    if (view === 'back') y += 1;
    else if (view === 'front') y -= 1;
    else x -= face;
    return { x, y };
}

function getFrontMoveSync(front) {
    if (!front?.isMoving) return null;
    const isLocal = front === player || front.id === myId;
    if (isLocal) {
        if (player.moveStartTime > 0) {
            return { startTime: player.moveStartTime, duration: player._moveDuration || MOVE_DURATION };
        }
        return null;
    }
    if (front.localMoveStartTime > 0) {
        return { startTime: front.localMoveStartTime, duration: MOVE_DURATION };
    }
    return null;
}

function moveTowardTarget(target, timestamp, front) {
    if (!target || (player.gridX === target.x && player.gridY === target.y)) return false;

    const dx = target.x - player.gridX;
    const dy = target.y - player.gridY;
    let stepX = 0;
    let stepY = 0;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
        stepX = dx;
        stepY = dy;
    } else {
        stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
        stepY = stepX === 0 ? Math.sign(dy) : 0;
    }
    if (stepX === 0 && stepY === 0) return false;

    const sync = getFrontMoveSync(front);
    const dist = Math.abs(dx) + Math.abs(dy);
    const catchUpDuration = dist > 1 ? PARTY_FOLLOW_DURATION : MOVE_DURATION;
    return tryStepMove(stepX, stepY, timestamp, {
        fromParty: true,
        syncStartTime: sync ? sync.startTime : undefined,
        syncDuration: sync ? sync.duration : catchUpDuration,
    });
}

export function isPartyMember() {
    const party = window.myCurrentParty;
    return !!(party && party.leader && party.leader !== window.myId);
}

function resetTrainState() {
    trainState = { frontId: null, lastFrontGrid: null };
}

function getFrontPlayerId(party) {
    const chain = getPartyChain(party);
    const idx = chain.indexOf(myId);
    if (idx <= 0) return null;
    return chain[idx - 1];
}

function getFrontPlayer(frontId) {
    if (frontId === myId) return player;
    return allPlayers[frontId] || null;
}

export function initParty() {
    window.myCurrentParty = null;
    window.isJoinMode = false;
    window.isTradeMode = false;
    window.disbandParty = disbandParty;
    window.leaveParty = leaveParty;

    onPartyUpdate((party) => {
        window.myCurrentParty = party;
        resetTrainState();

        if (window.currentMapConfig?.mapId === 'map004') {
            if (typeof window.currentMapConfig.resetPartyTrainState === 'function') {
                window.currentMapConfig.resetPartyTrainState();
            }
            if (typeof window.currentMapConfig.syncLocalPlayerFromGrid === 'function') {
                window.currentMapConfig.syncLocalPlayerFromGrid(player.gridX, player.gridY);
            }
        }

        if (isPartyTrainActive(party)) {
            player.disablePetStroll = true;
            player.partyMembers = [...party.members];
            player.partyChain = getPartyChain(party);
        } else {
            player.disablePetStroll = false;
            delete player.partyMembers;
            delete player.partyChain;
        }

        if (party) {
            const leaderName = party.leaderName || '隊長';
            addChatMessage(
                { name: '系統' },
                party.leader === myId
                    ? `你已成為隊長（${party.members.length} 名隊員）`
                    : `已加入 ${leaderName} 的隊伍（火車跟隨）`,
                false
            );
        } else {
            addChatMessage({ name: '系統' }, '已離開隊伍', false);
        }
    });

    onPartyError((msg) => {
        alert(msg);
        window.isJoinMode = false;
    });

    onPartyMapSync((payload) => {
        applyPartyMapSync(payload);
    });

    const canvas = document.getElementById('gCanvas');
    if (canvas) {
        canvas.addEventListener('click', handleCanvasClick);
        let touchStart = null;
        canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                const t = e.touches[0];
                touchStart = { x: t.clientX, y: t.clientY, time: Date.now() };
            } else {
                touchStart = null;
            }
        }, { passive: true });
        canvas.addEventListener('touchend', (e) => {
            if (!touchStart || e.changedTouches.length !== 1) {
                touchStart = null;
                return;
            }
            const t = e.changedTouches[0];
            const dx = t.clientX - touchStart.x;
            const dy = t.clientY - touchStart.y;
            const elapsed = Date.now() - touchStart.time;
            touchStart = null;
            if (Math.hypot(dx, dy) > 14 || elapsed > 600) return;
            handleCanvasPointer(t.clientX, t.clientY);
        }, { passive: true });
        canvas.style.cursor = 'default';
    }

    window.onPartyFrontPlayerUpdate = (playerId) => {
        const party = window.myCurrentParty;
        if (!party || !isPartyTrainActive(party) || party.leader === myId) return;
        if (playerId === getFrontPlayerId(party)) {
            if (window.currentMapConfig?.mapId === 'map004') return;
            updatePartyFollow(performance.now());
        }
    };
}

async function handleCanvasClick(e) {
    await handleCanvasPointer(e.clientX, e.clientY);
}

async function handleCanvasPointer(clientX, clientY) {
    if (window.isBattling || window.isInTrade || window.isInHospital || window.hospitalEntryLock || window.isInWeaponShop || window.weaponShopEntryLock || window.isInMagicShop || window.magicShopEntryLock || window.isInAdventureShop || window.adventureShopEntryLock || window.isInWellShop || window.isInItemShop || window.itemShopEntryLock || window.isInPetShop || window.petShopEntryLock || window.isInArmorShop || window.armorShopEntryLock || window.isInGroceryShop || window.groceryShopEntryLock) return;

    if (window.isPvpMode) {
        const { pickPlayerAtCanvas } = await import('./rendering.js');
        const targetId = pickPlayerAtCanvas(clientX, clientY);
        if (!targetId) {
            alert('請點擊附近的其他玩家');
            return;
        }
        if (window.setPvpMode) window.setPvpMode(false);
        if (window.ActionSystem && typeof window.ActionSystem.startPvp === 'function') {
            window.ActionSystem.startPvp(targetId);
        }
        return;
    }

    if (window.isTradeMode) {
        const { pickPlayerAtCanvas } = await import('./rendering.js');
        const targetId = pickPlayerAtCanvas(clientX, clientY);
        if (!targetId) {
            alert('請點擊附近的其他玩家');
            return;
        }
        if (window.setTradeMode) window.setTradeMode(false);
        if (window.ActionSystem && typeof window.ActionSystem.startTrade === 'function') {
            window.ActionSystem.startTrade(targetId, allPlayers[targetId]?.char_id);
        }
        return;
    }

    if (window.isFriendMode) {
        const { pickPlayerAtCanvas } = await import('./rendering.js');
        const targetId = pickPlayerAtCanvas(clientX, clientY);
        if (!targetId) {
            alert('請點擊附近的其他玩家');
            return;
        }
        const { handleFriendModeClick } = await import('./friends.js');
        await handleFriendModeClick(targetId);
        return;
    }

    if (window.isJoinMode) {
        const { pickPlayerAtCanvas } = await import('./rendering.js');
        const targetId = pickPlayerAtCanvas(clientX, clientY);
        if (!targetId) {
            alert('請點擊附近的其他玩家');
            return;
        }
        window.isJoinMode = false;
        const canvas = document.getElementById('gCanvas');
        if (canvas) canvas.style.cursor = 'default';
        sendPartyJoin(targetId);
        return;
    }

    const { pickNpcAtCanvas, handleNpcClick } = await import('./rendering.js');
    const npc = pickNpcAtCanvas(clientX, clientY);
    if (npc) handleNpcClick(npc);
}

window.setJoinMode = setJoinMode;

export function setJoinMode(enabled) {
    window.isJoinMode = !!enabled;
    if (enabled && window.setFriendMode) window.setFriendMode(false);
    if (enabled && window.setTradeMode) window.setTradeMode(false);
    if (enabled && window.setPvpMode) window.setPvpMode(false);
    const canvas = document.getElementById('gCanvas');
    if (canvas) canvas.style.cursor = enabled ? 'crosshair' : 'default';
}

export function setPvpMode(enabled) {
    window.isPvpMode = !!enabled;
    if (enabled && window.setFriendMode) window.setFriendMode(false);
    if (enabled && window.setTradeMode) window.setTradeMode(false);
    if (enabled && window.setJoinMode) window.setJoinMode(false);
    const canvas = document.getElementById('gCanvas');
    if (canvas) canvas.style.cursor = enabled ? 'crosshair' : 'default';
}

export function setTradeMode(enabled) {
    window.isTradeMode = !!enabled;
    if (enabled && window.setFriendMode) window.setFriendMode(false);
    if (enabled && window.setJoinMode) window.setJoinMode(false);
    if (enabled && window.setPvpMode) window.setPvpMode(false);
    if (!enabled) {
        const hint = document.getElementById('trade-mode-hint');
        if (hint) hint.style.display = 'none';
    }
    const canvas = document.getElementById('gCanvas');
    if (canvas) canvas.style.cursor = enabled ? 'crosshair' : 'default';
}

window.setTradeMode = setTradeMode;
window.setPvpMode = setPvpMode;

export function disbandParty(opts = {}) {
    sendPartyDisband();
    window.myCurrentParty = null;
    resetTrainState();
    if (window.isBattling && !opts.fromBattleFlee) {
        window.currentBattleController?.forceFleeFromBattle?.();
    }
}

export function leaveParty(opts = {}) {
    sendPartyLeave();
    window.myCurrentParty = null;
    resetTrainState();
    if (window.isBattling && !opts.fromBattleFlee) {
        window.currentBattleController?.forceFleeFromBattle?.();
    }
}

function computeFollowTarget(front) {
    if (front.isMoving) {
        return { x: front.gridX, y: front.gridY };
    }

    const fg = front.gridX;
    const fy = front.gridY;
    const last = trainState.lastFrontGrid;

    if (!last) {
        trainState.lastFrontGrid = [fg, fy];
        return getBehindGrid(front);
    }

    const [lastGx, lastGy] = last;
    if (fg === lastGx && fy === lastGy) {
        return getBehindGrid(front);
    }

    trainState.lastFrontGrid = [fg, fy];
    return { x: lastGx, y: lastGy };
}

function runPartyFollowSteps(timestamp, front) {
    let attempts = 0;
    const maxAttempts = front.isMoving ? 1 : 8;

    while (!player.isMoving && attempts < maxAttempts) {
        const target = computeFollowTarget(front);
        if (!target) break;
        if (player.gridX === target.x && player.gridY === target.y) break;
        if (!moveTowardTarget(target, timestamp, front)) break;
        attempts++;
        if (front.isMoving) break;
    }
}

/**
 * 隊員跟隨：與前方移動動畫同步，落後多格時快速補位
 */
export function updatePartyFollow(timestamp) {
    if (window.currentMapConfig?.mapId === 'map004') return;

    const party = window.myCurrentParty;
    if (!party || !isPartyTrainActive(party) || party.leader === myId) return;
    if (window.isBattling) return;

    const frontId = getFrontPlayerId(party);
    if (!frontId) return;

    const leader = allPlayers[party.leader] || (party.leader === myId ? player : null);
    const leaderMapId = leader?.currentMapId;

    if (leaderMapId && player.currentMapId && leaderMapId !== player.currentMapId) {
        applyPartyMapSync({
            leaderId: party.leader,
            mapId: leaderMapId,
            gridX: leader.gridX,
            gridY: leader.gridY,
            face: leader.face,
            view: leader.currentView || leader.view,
        });
        return;
    }

    const front = getFrontPlayer(frontId);
    if (!front) return;
    if (front.currentMapId && player.currentMapId && front.currentMapId !== player.currentMapId) return;

    if (trainState.frontId !== frontId) {
        trainState.frontId = frontId;
        trainState.lastFrontGrid = [front.gridX, front.gridY];
    }

    if (front.isMoving) {
        runPartyFollowSteps(timestamp, front);
        return;
    }

    runPartyFollowSteps(timestamp, front);
}
