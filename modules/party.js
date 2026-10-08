import {
    myId,
    allPlayers,
    sendPartyJoin,
    sendPartyLeave,
    sendPartyDisband,
    onPartyUpdate,
    onPartyError,
    onPartyMapSync,
} from './network.js';
import { MOVE_DURATION, PARTY_FOLLOW_DURATION } from './config.js';
import { player, tryStepMove } from './player.js';
import { addChatMessage } from './chat.js';
import { map004Config } from '../maps/map004.js';
import {
    getTrailSlot,
    getChainSlot,
    resolveWalkableChainSlot,
    resolveWalkableFollowSlot,
    getFollowStepCandidates,
    seedMemberTrailHistory,
    isBackwardWorldStep,
    getWorldTravelVector,
    sanitizeTrailHistory,
} from './party_trail.js';
import { TUTORIAL_GUIDE_ID, getGuide } from './tutorial/tutorial_guide.js';

let trainState = { frontId: null, lastFrontGrid: null };
let lastMapSyncKey = '';
let partyControlsInitialized = false;
let lastCanvasPickTime = 0;
let canvasPickBusy = false;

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

    const map004Level = payload.mapId === 'map004' ? Number(payload.map004Level ?? 1) : 0;
    const localFloor = payload.mapId === 'map004'
        ? Number(window.currentMapConfig?.currentLevel ?? 1)
        : null;
    const floorMismatch = payload.mapId === 'map004' && localFloor !== map004Level;
    const syncKey = `${payload.mapId}:${map004Level}:${payload.gridX}:${payload.gridY}:${payload.trailHistory?.length || 0}`;
    if (!floorMismatch && lastMapSyncKey === syncKey && player.currentMapId === payload.mapId) return;
    lastMapSyncKey = syncKey;

    window.__partyMapSyncPending = payload;
    try {
        const chain = getPartyChain(party);
        const myIdx = Math.max(0, chain.indexOf(myId));

        const safeTrail = sanitizeTrailHistory(payload.gridX, payload.gridY, payload.trailHistory);

        const leaderRef = {
            gridX: payload.gridX,
            gridY: payload.gridY,
            face: payload.face,
            currentView: payload.view,
            positionHistory: safeTrail || [[payload.gridX, payload.gridY]],
            lastMoveDx: payload.lastMoveDx,
            lastMoveDy: payload.lastMoveDy,
        };

        // generateLayer 只由 executeMapTransition 負責，避免雙重 regenerate
        const slot = payload.mapId === 'map004'
            ? resolveWalkableChainSlot(map004Config, leaderRef, myIdx, payload)
            : getPartySlotGrid(payload.gridX, payload.gridY, myIdx, payload.face ?? 1, payload.view || 'front');

        const transition = window.executeMapTransition;
        if (!transition) return;

        player.isMoving = false;
        await transition(payload.mapId, slot.x, slot.y, { map004Level, partyMapSync: payload });

        player.positionHistory = seedMemberTrailHistory(slot.x, slot.y, leaderRef, payload);

        if (payload.mapId === 'map004' && window.currentMapConfig?.syncLocalPlayerFromGrid) {
            window.currentMapConfig.syncLocalPlayerFromGrid(slot.x, slot.y, player.positionHistory);
            if (window.player) {
                window.player.positionHistory = player.positionHistory.slice();
            }
        }

        resetTrainState();
        trainState.frontId = getFrontPlayerId(party) || party.leader;
        trainState.lastFrontGrid = [payload.gridX, payload.gridY];

        addChatMessage({ name: '系統' }, `已跟隨隊長進入 ${payload.mapId}`, false);
    } finally {
        window.__partyMapSyncPending = null;
    }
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

/** 無隊伍或僅隊長一人時顯示寵物；火車隊伍中全員（含隊長）隱藏寵物；map004 唔顯示跟隨寵物 */
export function shouldShowPetForPlayer(p) {
    if (!p?.active_pet?.monster_id) return false;
    if (Number(p.active_pet.hp) <= 0) return false;
    if (p.currentMapId === 'map004') return false;
    return !isPlayerInPartyTrain(p);
}

export function shouldShowPetLocal() {
    if (!player.active_pet?.monster_id) return false;
    if (window.currentMapConfig?.mapId === 'map004') return false;
    return !isPartyTrainActive();
}

/** 寵物跟隨位：前方玩家身後一格 */
function getBehindGrid(frontP) {
    return getTrailSlot(frontP, 1);
}

const PARTY_MIN_CATCHUP_MS = 100;

function getFrontTravelVector(front) {
    return getWorldTravelVector(front);
}

function isBackwardStep(stepX, stepY, travel) {
    return isBackwardWorldStep(stepX, stepY, travel);
}

function getFrontMoveSync(front, now) {
    if (!front?.isMoving) return null;
    const isLocal = front === player || front.id === myId;
    let startTime;
    let duration;
    if (isLocal) {
        if (player.moveStartTime <= 0) return null;
        startTime = player.moveStartTime;
        duration = player._moveDuration || MOVE_DURATION;
    } else {
        const startField = front.id === TUTORIAL_GUIDE_ID ? 'moveStartTime' : 'localMoveStartTime';
        if (front[startField] <= 0) return null;
        startTime = front[startField];
        duration = MOVE_DURATION;
    }
    const prog = Math.min((now - startTime) / duration, 1);
    const frontRemaining = duration * (1 - prog);
    return { startTime, duration, frontRemaining };
}

function computeCatchUpDuration(dist, sync) {
    if (dist > 1) return PARTY_FOLLOW_DURATION;
    if (sync && sync.frontRemaining > 0) {
        return Math.max(PARTY_MIN_CATCHUP_MS, Math.min(PARTY_FOLLOW_DURATION, sync.frontRemaining));
    }
    return MOVE_DURATION;
}

function moveTowardTarget(target, timestamp, front) {
    if (!target || (player.gridX === target.x && player.gridY === target.y)) return false;

    const dx = target.x - player.gridX;
    const dy = target.y - player.gridY;

    const travel = getFrontTravelVector(front);
    const sync = getFrontMoveSync(front, timestamp);
    const dist = Math.abs(dx) + Math.abs(dy);
    const catchUpDuration = computeCatchUpDuration(dist, sync);

    // 目標喺斜角：主軸撞牆／被判 backward 就退返試另一軸。
    // tryStepMove 撞牆時喺任何 side effect 之前就 return false，所以試多過一步係安全嘅。
    for (const [stepX, stepY] of getFollowStepCandidates(dx, dy)) {
        if (isBackwardStep(stepX, stepY, travel)) continue;
        if (tryStepMove(stepX, stepY, timestamp, {
            fromParty: true,
            syncStartTime: sync ? sync.startTime : undefined,
            syncDuration: catchUpDuration,
        })) return true;
    }
    return false;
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
    if (frontId === TUTORIAL_GUIDE_ID) return getGuide();
    return allPlayers[frontId] || null;
}

export function initParty() {
    window.myCurrentParty = null;
    window.isJoinMode = false;
    window.isTradeMode = false;
    window.disbandParty = disbandParty;
    window.leaveParty = leaveParty;

    if (!partyControlsInitialized) {
        partyControlsInitialized = true;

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
            if (typeof window.toast === 'function') window.toast(msg, { tone: 'error' });
            else alert(msg);
            if (typeof window.setJoinMode === 'function') window.setJoinMode(false);
            else window.isJoinMode = false;
        });

        onPartyMapSync((payload) => {
            applyPartyMapSync(payload);
        });

        const canvas = document.getElementById('gCanvas');
        if (canvas) {
            canvas.addEventListener('pointerup', onCanvasPointerUp);
            canvas.style.cursor = 'default';
            canvas.style.touchAction = 'manipulation';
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
}

function onCanvasPointerUp(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (Date.now() - lastCanvasPickTime < 400) return;
    lastCanvasPickTime = Date.now();
    handleCanvasPointer(e.clientX, e.clientY);
}

async function handleCanvasPointer(clientX, clientY) {
    if (canvasPickBusy) return;
    canvasPickBusy = true;
    try {
    if (window.isBattling || window.isInTrade || window.isInHospital || window.hospitalEntryLock || window.isInWeaponShop || window.weaponShopEntryLock || window.isInMagicShop || window.magicShopEntryLock || window.isInAdventureShop || window.adventureShopEntryLock || window.isInWellShop || window.isInItemShop || window.itemShopEntryLock || window.isInPetShop || window.petShopEntryLock || window.isInArmorShop || window.armorShopEntryLock || window.isInGroceryShop || window.groceryShopEntryLock || window.isInBankShop || window.bankShopEntryLock) return;

    if (window.isPvpMode) {
        const { pickPlayerAtCanvas } = await import('./rendering.js');
        const targetId = pickPlayerAtCanvas(clientX, clientY);
        if (!targetId) {
            if (typeof window.toast === 'function') window.toast('請點擊附近的其他玩家');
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
            if (typeof window.toast === 'function') window.toast('請點擊附近的其他玩家');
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
            if (typeof window.toast === 'function') window.toast('請點擊附近的其他玩家');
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
            if (typeof window.toast === 'function') window.toast('請點擊附近的其他玩家');
            return;
        }
        if (typeof window.setJoinMode === 'function') window.setJoinMode(false);
        else {
            window.isJoinMode = false;
            const canvas = document.getElementById('gCanvas');
            if (canvas) canvas.style.cursor = 'default';
        }
        if (targetId === TUTORIAL_GUIDE_ID && window.TutorialSystem?.getStep?.() === 'click_guide') {
            window.myCurrentParty = {
                leader: TUTORIAL_GUIDE_ID,
                leaderName: '新手解說員',
                members: [myId],
                tutorial: true,
            };
            player.disablePetStroll = true;
            window.TutorialSystem?.onEvent?.('guide_joined');
            return;
        }
        sendPartyJoin(targetId);
        return;
    }

    const { pickNpcAtCanvas, handleNpcClick, findNpcByAction, isTutorialNpcClick } = await import('./rendering.js');
    if (window.TutorialSystem?.getStep?.() === 'click_chief') {
        const chief = findNpcByAction('village_chief_gift');
        if (chief && isTutorialNpcClick(clientX, clientY, chief, { expand: 1.4 })) {
            handleNpcClick(chief);
            return;
        }
    }
    const npc = pickNpcAtCanvas(clientX, clientY);
    if (npc) handleNpcClick(npc);
    } finally {
        canvasPickBusy = false;
    }
}

window.setJoinMode = setJoinMode;

function syncModeUi() {
    if (typeof window.syncInteractionModeBanner === 'function') {
        window.syncInteractionModeBanner();
    }
}

export function setJoinMode(enabled) {
    window.isJoinMode = !!enabled;
    if (enabled && window.TutorialSystem?.onEvent) {
        window.TutorialSystem.onEvent('join_mode');
    }
    if (enabled) {
        if (window.setGatherTargetMode) window.setGatherTargetMode(false);
        if (window.setFriendMode) window.setFriendMode(false);
        if (window.setTradeMode) window.setTradeMode(false);
        if (window.setPvpMode) window.setPvpMode(false);
    }
    const canvas = document.getElementById('gCanvas');
    if (canvas) canvas.style.cursor = (enabled || window.isFriendMode || window.isTradeMode || window.isPvpMode || window.isGatherTargetMode) ? 'crosshair' : 'default';
    syncModeUi();
}

export function setPvpMode(enabled) {
    window.isPvpMode = !!enabled;
    if (enabled) {
        if (window.setFriendMode) window.setFriendMode(false);
        if (window.setTradeMode) window.setTradeMode(false);
        if (window.setJoinMode) window.setJoinMode(false);
        if (window.setGatherTargetMode) window.setGatherTargetMode(false);
    }
    const canvas = document.getElementById('gCanvas');
    if (canvas) canvas.style.cursor = (enabled || window.isJoinMode || window.isFriendMode || window.isTradeMode || window.isGatherTargetMode) ? 'crosshair' : 'default';
    syncModeUi();
}

export function setTradeMode(enabled) {
    window.isTradeMode = !!enabled;
    if (enabled) {
        if (window.setFriendMode) window.setFriendMode(false);
        if (window.setJoinMode) window.setJoinMode(false);
        if (window.setPvpMode) window.setPvpMode(false);
        if (window.setGatherTargetMode) window.setGatherTargetMode(false);
    }
    if (!enabled) {
        const hint = document.getElementById('trade-mode-hint');
        if (hint) hint.style.display = 'none';
    }
    const canvas = document.getElementById('gCanvas');
    if (canvas) canvas.style.cursor = (enabled || window.isJoinMode || window.isFriendMode || window.isPvpMode || window.isGatherTargetMode) ? 'crosshair' : 'default';
    syncModeUi();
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
    // 隊長身後嘅格可能係牆（隊長貼牆企／trail 退化成單格時按方向推算）。
    // 目標係牆就等於隊員 forever 撞同一格，所以先 resolve 去隊長附近嘅可走格。
    return resolveWalkableFollowSlot(
        window.currentMapConfig,
        getTrailSlot(front, 1),
        front.gridX,
        front.gridY,
        player.gridX,
        player.gridY
    );
}

function runPartyFollowSteps(timestamp, front) {
    // 一幀入面 player.gridX／front 位置都唔會變，所以目標可以喺 loop 外面計一次。
    const target = computeFollowTarget(front);
    if (!target) return;
    if (player.gridX === target.x && player.gridY === target.y) return;

    // lag 要對住跟隨目標計，唔係隊長本身（隊員正常企喺隊長後一格）。
    const lagSteps = Math.abs(player.gridX - target.x) + Math.abs(player.gridY - target.y);
    const maxAttempts = front.isMoving ? 1 : Math.min(8, Math.max(1, lagSteps));

    let attempts = 0;
    while (!player.isMoving && attempts < maxAttempts) {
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
            trailHistory: leader.trailHistory || leader.positionHistory?.slice(0, 5),
            lastMoveDx: leader.lastMoveDx,
            lastMoveDy: leader.lastMoveDy,
            map004Level: leader.map004Level,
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
