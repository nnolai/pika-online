import { player } from './player.js';
import { MOVE_DURATION } from './config.js';

const MAP004_MOVE_STRAIGHT_MS = 500;
const MAP004_MOVE_DIAG_MS = 707;
export const REMOTE_IDLE_DELAY_MS = 300;

function getMap004MoveDuration(fromX, fromY, toX, toY) {
    const dx = Math.abs(toX - fromX);
    const dy = Math.abs(toY - fromY);
    return (dx && dy) ? MAP004_MOVE_DIAG_MS : MAP004_MOVE_STRAIGHT_MS;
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

// --- Game State ---
export let myId = null;
export let allPlayers = {};

// --- Callbacks ---
let onChatMessage = null;
let onChatVoiceCb = null;
let onPlayerUpdate = null;
let onDisconnect = null;
let onPlayerLeft = null;
let onPartyUpdateCb = null;
let onPartyErrorCb = null;
let onPartyMapSyncCb = null;
let onPartyEncounterStartCb = null;
let onBattleTimelineCb = null;
let onBattleDecisionOpenCb = null;
let onPartyBattleEndCb = null;
let onPvpBattleStartCb = null;
let onPetLadderBattleStartCb = null;
let onPvpErrorCb = null;
let onPvpNotifyCb = null;

let lastOnlineRoster = [];

export function setConnectionStatusUI(status) {
    const st = document.getElementById('st');
    if (!st) return;
    if (status === 'connected') {
        st.textContent = '●';
        st.style.color = '#4caf50';
        st.title = '已連線';
    } else if (status === 'connecting') {
        st.textContent = '連線中…';
        st.style.color = '';
        st.title = '';
    } else {
        st.textContent = '離線';
        st.style.color = '#f44336';
        st.title = '';
    }
}

// --- UI Update Functions ---
function getOnlinePlayersLabel(count) {
    if (window.PIKA_LANG === 'en') return `Online Players(${count})`;
    return `線上玩家(${count})`;
}

function updateOnlineCountUI(count) {
    const counterEl = document.getElementById('player-counter');
    if (counterEl) {
        counterEl.innerText = getOnlinePlayersLabel(count);
    }
}

// --- Socket.io Global Variables ---
let socket = null;
let socketConnecting = false;

const SOCKET_EVENTS = [
    'connect', 'online_count', 'welcome', 'player_update', 'player_left',
    'chat_message', 'chat_voice', 'party_update', 'party_error', 'party_map_sync',
    'party_encounter_start', 'battle_timeline', 'battle_decision_open', 'party_battle_end',
    'life_dark_ritual_ok',
    'pvp_battle_start', 'pet_ladder_battle_start', 'pvp_error', 'pvp_notify',
    'social_invite', 'social_invite_result', 'social_invite_expired',
    'trade_invite_accepted', 'pvp_invite_accepted',
    'friend_message', 'friend_added', 'disconnect', 'error',
    'ghost_status_changed',
];

function getRemoteMoveDuration(p, fromX, fromY, toX, toY) {
    if (p?.currentMapId === 'map004') {
        return p._moveDuration3D || getMap004MoveDuration(fromX, fromY, toX, toY);
    }
    return MOVE_DURATION;
}

function resolveLocalMoveStartTime(target, oldP, serverMoveStartTime) {
    if (serverMoveStartTime == null || !Number.isFinite(serverMoveStartTime)) {
        return performance.now();
    }
    let offset = oldP?._moveClockOffset;
    if (offset == null || !Number.isFinite(offset)) {
        offset = performance.now() - serverMoveStartTime;
    } else {
        const observed = performance.now() - serverMoveStartTime;
        offset = offset * 0.9 + observed * 0.1;
    }
    target._moveClockOffset = offset;
    return serverMoveStartTime + offset;
}

function clearRemoteInterpFields(p) {
    delete p._interpFromX;
    delete p._interpFromY;
    delete p._interpToX;
    delete p._interpToY;
    delete p._moveDuration3D;
}

function sameMap004Floor(a, b) {
    return Number(a ?? 1) === Number(b ?? 1);
}

/** jumpto / 換圖 / 換層：重置遠端插值同 trail，避免 sprite 卡喺舊位置 */
function resetRemoteTeleportState(incomingPlayer, oldP) {
    if (!oldP) return false;
    const mapChanged = oldP.currentMapId !== incomingPlayer.currentMapId;
    const floorChanged = !sameMap004Floor(oldP.map004Level, incomingPlayer.map004Level);
    const gx = Number(incomingPlayer.gridX);
    const gy = Number(incomingPlayer.gridY);
    const ogx = Number(oldP.gridX);
    const ogy = Number(oldP.gridY);
    const teleported = !incomingPlayer.isMoving
        && Number.isFinite(gx) && Number.isFinite(gy)
        && Number.isFinite(ogx) && Number.isFinite(ogy)
        && (Math.abs(gx - ogx) + Math.abs(gy - ogy)) > 1;
    if (!mapChanged && !floorChanged && !teleported) return false;
    incomingPlayer._visualMoving = false;
    incomingPlayer.localMoveStartTime = 0;
    clearRemoteInterpFields(incomingPlayer);
    delete incomingPlayer._trainVisualDir;
    delete incomingPlayer.trailHistory;
    if (Number.isFinite(gx) && Number.isFinite(gy)) {
        incomingPlayer.positionHistory = Array.from({ length: 10 }, () => [gx, gy]);
    }
    return true;
}

function remoteWasVisuallyActive(oldP, now) {
    if (!oldP) return false;
    if (oldP.isMoving || oldP._visualMoving) return true;
    const moveStart = oldP.localMoveStartTime || 0;
    if (moveStart <= 0) return false;
    const fromX = oldP._visualMoving ? oldP._interpFromX : oldP.gridX;
    const fromY = oldP._visualMoving ? oldP._interpFromY : oldP.gridY;
    const toX = oldP._visualMoving ? oldP._interpToX : oldP.targetGridX;
    const toY = oldP._visualMoving ? oldP._interpToY : oldP.targetGridY;
    if (toX == null || toY == null) return false;
    const duration = getRemoteMoveDuration(oldP, fromX, fromY, toX, toY);
    return (now - moveStart) / duration < 1;
}

export function getRemotePlayerVisualGrid(p, now = performance.now()) {
    if (!p) return { x: 0, y: 0 };
    const interp = getRemotePlayerInterpolation(p, now);
    if (interp) {
        return {
            x: interp.fromX + (interp.toX - interp.fromX) * interp.prog,
            y: interp.fromY + (interp.toY - interp.fromY) * interp.prog,
        };
    }
    return { x: p.gridX ?? 0, y: p.gridY ?? 0 };
}

function beginRemoteMoveInterpolation(incomingPlayer, oldP, fromX, fromY, toX, toY, serverMoveStartTime) {
    const sameCell = fromX === toX && fromY === toY;
    if (sameCell) {
        incomingPlayer._visualMoving = false;
        clearRemoteInterpFields(incomingPlayer);
    } else {
        incomingPlayer._visualMoving = true;
        incomingPlayer._interpFromX = fromX;
        incomingPlayer._interpFromY = fromY;
        incomingPlayer._interpToX = toX;
        incomingPlayer._interpToY = toY;
        if (incomingPlayer.currentMapId === 'map004') {
            incomingPlayer._moveDuration3D = getMap004MoveDuration(fromX, fromY, toX, toY);
        }
    }
    incomingPlayer.localMoveStartTime = resolveLocalMoveStartTime(incomingPlayer, oldP, serverMoveStartTime);
}

function setupNewRemoteMove(incomingPlayer, oldP) {
    const now = performance.now();
    const toX = incomingPlayer.targetGridX ?? incomingPlayer.gridX;
    const toY = incomingPlayer.targetGridY ?? incomingPlayer.gridY;
    let fromX = incomingPlayer.gridX;
    let fromY = incomingPlayer.gridY;

    if (remoteWasVisuallyActive(oldP, now)) {
        const visual = getRemotePlayerVisualGrid(oldP, now);
        fromX = visual.x;
        fromY = visual.y;
    }

    beginRemoteMoveInterpolation(
        incomingPlayer,
        oldP,
        fromX,
        fromY,
        toX,
        toY,
        incomingPlayer.moveStartTime
    );

    if (incomingPlayer.currentMapId === 'map004') {
        const mdx = toX - incomingPlayer.gridX;
        const mdy = toY - incomingPlayer.gridY;
        if (mdx !== 0 || mdy !== 0) {
            const stepView = viewFromGridDelta(mdx, mdy, incomingPlayer.face || oldP?.face || 1);
            incomingPlayer.currentView = stepView.currentView;
            incomingPlayer.face = stepView.face;
        }
    }
}

function setupRemoteStopSlide(incomingPlayer, oldP) {
    const now = performance.now();
    const finalX = incomingPlayer.gridX;
    const finalY = incomingPlayer.gridY;
    const visual = oldP ? getRemotePlayerVisualGrid(oldP, now) : { x: finalX, y: finalY };
    const dist = Math.abs(visual.x - finalX) + Math.abs(visual.y - finalY);

    if (dist < 0.05) {
        incomingPlayer._visualMoving = false;
        incomingPlayer.localMoveStartTime = 0;
        clearRemoteInterpFields(incomingPlayer);
        return;
    }

    beginRemoteMoveInterpolation(incomingPlayer, oldP, visual.x, visual.y, finalX, finalY, null);
}

function preserveMovementStateFromOld(incomingPlayer, oldP) {
    incomingPlayer.localMoveStartTime = oldP.localMoveStartTime;
    incomingPlayer._visualMoving = oldP._visualMoving;
    incomingPlayer._moveClockOffset = oldP._moveClockOffset;
    incomingPlayer._lastMoveSeq = oldP._lastMoveSeq;
    incomingPlayer.gridX = oldP.gridX;
    incomingPlayer.gridY = oldP.gridY;
    incomingPlayer.targetGridX = oldP.targetGridX;
    incomingPlayer.targetGridY = oldP.targetGridY;
    incomingPlayer.isMoving = oldP.isMoving;
    incomingPlayer.moveStartTime = oldP.moveStartTime;
    incomingPlayer._moveDuration3D = oldP._moveDuration3D;
    if (oldP._interpFromX !== undefined) incomingPlayer._interpFromX = oldP._interpFromX;
    if (oldP._interpFromY !== undefined) incomingPlayer._interpFromY = oldP._interpFromY;
    if (oldP._interpToX !== undefined) incomingPlayer._interpToX = oldP._interpToX;
    if (oldP._interpToY !== undefined) incomingPlayer._interpToY = oldP._interpToY;
}

function attachSocketHandlers(sock) {
    SOCKET_EVENTS.forEach((evt) => sock.off(evt));

    sock.on('connect', () => {
        socketConnecting = false;
        myId = sock.id;
        window.myId = myId;
        console.log(`[Socket.io] Successfully connected to the game server! ID: ${myId}`);
        setConnectionStatusUI('connected');
    });

    sock.on('online_count', (data) => {
        if (Array.isArray(data?.roster)) {
            lastOnlineRoster = data.roster;
            const rosterIds = new Set(data.roster.map((r) => r.id).filter(Boolean));
            for (const id of Object.keys(allPlayers)) {
                if (!rosterIds.has(id)) delete allPlayers[id];
            }
        }
        if (onPlayerUpdate) onPlayerUpdate();
    });

    sock.on('welcome', (data) => {
        if (data?.clientBuild) window.__PIKA_SERVER_BUILD__ = String(data.clientBuild);
        myId = data.clientId;
        window.myId = myId;
        allPlayers = data.allPlayers || {};
        for (const id in allPlayers) {
            const p = allPlayers[id];
            normalizePlayerView(p);
            if (!Array.isArray(p.positionHistory) || p.positionHistory.length === 0) {
                p.positionHistory = Array.from({ length: 10 }, () => [p.gridX, p.gridY]);
            }
        }
        console.log(`[Socket.io] Server assigned ID: ${myId}`);
        console.log("[Socket.io] Current online players:", allPlayers);
        
        if (onPlayerUpdate) onPlayerUpdate();
        // Pull offline friend mail unread from SQL after login / reconnect
        if (window.BookSystem && typeof window.BookSystem.refreshFriendUnreadTotal === 'function') {
            window.BookSystem.refreshFriendUnreadTotal({ notifyIfAny: true }).catch(() => {});
        }
    });

    sock.on('player_update', (data) => {
        const incomingPlayer = data.player;
        if (!incomingPlayer || !incomingPlayer.id) return;
        const playerId = incomingPlayer.id;

        const oldP = allPlayers[playerId];

        if (playerId !== myId) {
            normalizePlayerView(incomingPlayer);
            incomingPlayer._clientReceivedAt = Date.now();
            const teleported = resetRemoteTeleportState(incomingPlayer, oldP);
            if (!teleported) {
                ensurePlayerPositionHistory(incomingPlayer, oldP);
            } else if (!Array.isArray(incomingPlayer.positionHistory) || incomingPlayer.positionHistory.length === 0) {
                const gx = Number(incomingPlayer.gridX) || 0;
                const gy = Number(incomingPlayer.gridY) || 0;
                incomingPlayer.positionHistory = Array.from({ length: 10 }, () => [gx, gy]);
            }

            const incomingSeq = incomingPlayer.moveSeq;
            const lastSeq = oldP?._lastMoveSeq ?? 0;
            const isStaleMovePacket = incomingSeq != null && incomingSeq > 0 && incomingSeq <= lastSeq;

            if (isStaleMovePacket && oldP) {
                preserveMovementStateFromOld(incomingPlayer, oldP);
            } else {
                if (incomingSeq != null && incomingSeq > 0) {
                    incomingPlayer._lastMoveSeq = incomingSeq;
                } else if (oldP?._lastMoveSeq != null) {
                    incomingPlayer._lastMoveSeq = oldP._lastMoveSeq;
                }

                if (incomingPlayer.isMoving) {
                    const isNewMove = !oldP || !oldP.isMoving ||
                        oldP.targetGridX !== incomingPlayer.targetGridX ||
                        oldP.targetGridY !== incomingPlayer.targetGridY;

                    if (isNewMove) {
                        setupNewRemoteMove(incomingPlayer, oldP);
                    } else if (oldP?.localMoveStartTime) {
                        incomingPlayer.localMoveStartTime = oldP.localMoveStartTime;
                        incomingPlayer._moveClockOffset = oldP._moveClockOffset;
                        incomingPlayer._visualMoving = oldP._visualMoving;
                        if (oldP._interpFromX !== undefined) incomingPlayer._interpFromX = oldP._interpFromX;
                        if (oldP._interpFromY !== undefined) incomingPlayer._interpFromY = oldP._interpFromY;
                        if (oldP._interpToX !== undefined) incomingPlayer._interpToX = oldP._interpToX;
                        if (oldP._interpToY !== undefined) incomingPlayer._interpToY = oldP._interpToY;
                        if (incomingPlayer.currentMapId === 'map004' && oldP._moveDuration3D) {
                            incomingPlayer._moveDuration3D = oldP._moveDuration3D;
                        }
                    }
                    incomingPlayer.lastMoveTime = Date.now();
                } else if (!teleported && oldP && (oldP.isMoving || oldP._visualMoving || remoteWasVisuallyActive(oldP, performance.now()))) {
                    incomingPlayer.lastMoveTime = Date.now();
                    setupRemoteStopSlide(incomingPlayer, oldP);
                }
            }
        }

        if (playerId !== myId) {
            if (oldP) {
                Object.assign(oldP, incomingPlayer);
            } else {
                allPlayers[playerId] = incomingPlayer;
            }
        }

        if (playerId === myId) {
            if (player) { 
                if (incomingPlayer.active_pet !== undefined) player.active_pet = incomingPlayer.active_pet;
                if (incomingPlayer.pet_formation !== undefined) player.pet_formation = incomingPlayer.pet_formation;
                if (incomingPlayer.char_name) player.name = incomingPlayer.char_name;
                if (incomingPlayer.level) player.level = incomingPlayer.level;
                if (incomingPlayer.hp) player.hp = incomingPlayer.hp;
                if (incomingPlayer.mp) player.mp = incomingPlayer.mp;
                if (incomingPlayer.skin_id !== undefined) player.skin_id = incomingPlayer.skin_id;
                if (incomingPlayer.disablePetStroll !== undefined) player.disablePetStroll = incomingPlayer.disablePetStroll;
                if (incomingPlayer.partyMembers) player.partyMembers = incomingPlayer.partyMembers;
                if (incomingPlayer.partyChain) player.partyChain = incomingPlayer.partyChain;
                if (incomingPlayer.is_adventurer !== undefined) player.is_adventurer = incomingPlayer.is_adventurer;
                if (incomingPlayer.reputation !== undefined) player.reputation = incomingPlayer.reputation;
                if (incomingPlayer.show_adv_title !== undefined) player.show_adv_title = incomingPlayer.show_adv_title;
                if (incomingPlayer.adv_title !== undefined) player.adv_title = incomingPlayer.adv_title;
                else if (incomingPlayer.adv_title_label !== undefined) player.adv_title = incomingPlayer.adv_title_label;
            }
        }

        if (typeof window.onPartyFrontPlayerUpdate === 'function') {
            window.onPartyFrontPlayerUpdate(playerId);
        }
        
        if (onPlayerUpdate) onPlayerUpdate();
    });

    sock.on('player_left', (data) => {
        if (allPlayers[data.clientId]) {
            console.log(`[Socket.io] Player ${allPlayers[data.clientId].name || 'Unknown'} (${data.clientId}) left the game.`);
            delete allPlayers[data.clientId];
            if (onPlayerLeft) onPlayerLeft(data.clientId);
            if (onPlayerUpdate) onPlayerUpdate();
        }
    });

    sock.on('chat_message', (data) => {
        if (onChatMessage) onChatMessage(data.player, data.text);
    });

    sock.on('chat_voice', (data) => {
        if (onChatVoiceCb && data?.player && data?.audioUrl) {
            onChatVoiceCb(data.player, data.audioUrl, data.durationMs);
        }
    });

    sock.on('party_update', (data) => {
        if (onPartyUpdateCb) onPartyUpdateCb(data.party);
    });

    sock.on('party_error', (data) => {
        if (onPartyErrorCb) onPartyErrorCb(data.message || '隊伍操作失敗');
    });

    sock.on('party_map_sync', (data) => {
        if (onPartyMapSyncCb && data) onPartyMapSyncCb(data);
    });

    sock.on('party_encounter_start', (data) => {
        if (onPartyEncounterStartCb && data && data.payload) {
            onPartyEncounterStartCb(data.payload);
        }
    });

    sock.on('life_dark_ritual_ok', (data) => {
        if (data && window.player && data.mp != null) {
            window.player.mp = data.mp;
        }
        if (data?.solo && data.tierInfo && typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(data.tierInfo);
        }
    });

    sock.on('battle_timeline', (data) => {
        if (onBattleTimelineCb && data && data.payload) {
            onBattleTimelineCb(data.payload);
        }
    });

    sock.on('battle_decision_open', (data) => {
        if (onBattleDecisionOpenCb && data) {
            onBattleDecisionOpenCb(data);
        }
    });

    sock.on('party_battle_end', (data) => {
        if (onPartyBattleEndCb && data && data.payload) {
            onPartyBattleEndCb(data.payload);
        }
    });

    sock.on('ghost_status_changed', (data) => {
        if (!data) return;
        try {
            if (window.player) {
                if (data.is_ghost != null) window.player.is_ghost = data.is_ghost;
                if (data.ghost_floor != null) window.player.ghost_floor = data.ghost_floor;
                if (data.ghost_expire_at !== undefined) window.player.ghost_expire_at = data.ghost_expire_at;
            }
            if (typeof window.applyGhostStatus === 'function') {
                window.applyGhostStatus(data);
            }
            if (data.teleportTo === 'map003' && typeof window.gotoMap === 'function') {
                try { window.gotoMap('map003'); } catch (_) {}
            }
            if (typeof window.toast === 'function') {
                if (data.is_ghost === 1) {
                    window.toast(`你已成為亡靈, 將留在第 ${data.ghost_floor} 層等待 7 天。`, { tone: 'warn' });
                } else if (data.is_ghost === 0 && data.ghost_floor === 0) {
                    window.toast('亡靈狀態已解除', { tone: 'ok' });
                }
            }
        } catch (e) { /* ignore */ }
    });

    sock.on('pvp_battle_start', (data) => {
        if (onPvpBattleStartCb && data && data.payload) {
            onPvpBattleStartCb(data.payload);
        }
    });

    sock.on('pet_ladder_battle_start', (data) => {
        if (onPetLadderBattleStartCb && data && data.payload) {
            onPetLadderBattleStartCb(data.payload);
        }
    });

    sock.on('pvp_error', (data) => {
        if (onPvpErrorCb) onPvpErrorCb(data?.message || '切磋發起失敗');
    });

    sock.on('pvp_notify', (data) => {
        if (onPvpNotifyCb) onPvpNotifyCb(data);
    });

    sock.on('social_invite', (data) => {
        if (window.SocialInviteUI?.show) window.SocialInviteUI.show(data);
    });
    sock.on('social_invite_result', (data) => {
        if (window.SocialInviteUI?.onResult) window.SocialInviteUI.onResult(data);
    });
    sock.on('social_invite_expired', () => {
        if (window.SocialInviteUI?.hide) window.SocialInviteUI.hide();
    });
    sock.on('trade_invite_accepted', (data) => {
        if (socket && socket.connected) {
            socket.emit('trade_start', {
                targetId: data.targetId,
                targetCharId: data.targetCharId,
                skipInvite: true,
            });
        }
    });
    sock.on('pvp_invite_accepted', (data) => {
        if (socket && socket.connected && data?.targetId) {
            socket.emit('pvp_start', { targetId: data.targetId, skipInvite: true });
        }
    });

    sock.on('friend_message', async (data) => {
        const preview = (data.body || '').slice(0, 20);
        const suffix = (data.body || '').length > 20 ? '…' : '';
        const { addSystemChatMessage } = await import('./chat.js');
        addSystemChatMessage(`【${data.fromName || '好友'}】寄嚟一封信：${preview}${suffix}`);
        const { dispatchFriendMessage } = await import('./friends.js');
        dispatchFriendMessage(data);
    });

    sock.on('friend_added', async (data) => {
        const { addSystemChatMessage } = await import('./chat.js');
        addSystemChatMessage(`【${data.fromName || '玩家'}】已將你加為好友`);
        const { dispatchFriendAdded } = await import('./friends.js');
        dispatchFriendAdded(data);
    });

    sock.on('disconnect', (reason) => {
        socketConnecting = false;
        console.warn(`[Socket.io] Disconnected from server. Reason: ${reason}`);
        myId = null;
        window.myId = null;
        allPlayers = {};
        lastOnlineRoster = [];
        updateOnlineCountUI(0);
        if (onDisconnect) onDisconnect();
        setConnectionStatusUI('offline');
    });

    sock.on('error', (error) => {
        socketConnecting = false;
        console.error("[Socket.io] Connection error:", error);
        setConnectionStatusUI('offline');
    });
}

export function disconnectFromServer() {
    socketConnecting = false;
    if (socket) {
        socket.disconnect();
        socket = null;
    }
    myId = null;
    window.myId = null;
    allPlayers = {};
    lastOnlineRoster = [];
    updateOnlineCountUI(0);
}

export function connectToServer() {
    if (socket?.connected) {
        console.log("[Socket.io] Already connected.");
        return;
    }
    if (socketConnecting) {
        console.log("[Socket.io] Connection already in progress.");
        return;
    }

    if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
        socket = null;
    }

    socketConnecting = true;
    socket = io('https://molai.mycloudnas.com:3001');
    attachSocketHandlers(socket);
}

function normalizePlayerView(p) {
    if (p.view && !p.currentView) p.currentView = p.view;
    if (!p.currentView) p.currentView = 'front';
}

function buildPathSteps(fromPos, toPos) {
    const steps = [];
    let fx = fromPos[0];
    let fy = fromPos[1];
    const tx = toPos[0];
    const ty = toPos[1];
    while (fx !== tx || fy !== ty) {
        const dx = tx - fx;
        const dy = ty - fy;
        let stepX = 0;
        let stepY = 0;
        if (Math.abs(dx) + Math.abs(dy) === 1) {
            stepX = dx;
            stepY = dy;
        } else {
            stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
            stepY = stepX === 0 ? Math.sign(dy) : 0;
        }
        fx += stepX;
        fy += stepY;
        steps.push([fx, fy]);
    }
    return steps;
}

function ensurePlayerPositionHistory(incomingPlayer, oldP) {
    const currentPos = [incomingPlayer.gridX, incomingPlayer.gridY];
    const oldPos = oldP ? [oldP.gridX, oldP.gridY] : currentPos;
    const historyFromOld = Array.isArray(oldP?.positionHistory) ? oldP.positionHistory.slice(0, 9) : [oldPos];
    let history = historyFromOld.length > 0 ? historyFromOld.slice() : [oldPos];

    const isNewMove = incomingPlayer.isMoving && (
        !oldP || !oldP.isMoving
        || oldP.targetGridX !== incomingPlayer.targetGridX
        || oldP.targetGridY !== incomingPlayer.targetGridY
    );

    if (isNewMove && oldP) {
        const departPos = [oldP.gridX, oldP.gridY];
        if (!history[0] || history[0][0] !== departPos[0] || history[0][1] !== departPos[1]) {
            history.unshift(departPos);
        }
    }

    const lastPos = history[0] || oldPos;
    if (lastPos[0] !== currentPos[0] || lastPos[1] !== currentPos[1]) {
        if (!isNewMove || !incomingPlayer.isMoving) {
            const dist = Math.abs(currentPos[0] - lastPos[0]) + Math.abs(currentPos[1] - lastPos[1]);
            if (dist > 1 && oldP) {
                const path = buildPathSteps(lastPos, currentPos);
                const maxInsert = 1;
                for (let i = Math.max(0, path.length - maxInsert); i < path.length; i++) {
                    history.unshift(path[i]);
                }
            } else {
                history.unshift(currentPos);
            }
        }
    }

    if (history.length === 1 && oldP) {
        history.push(oldPos);
    }

    incomingPlayer.positionHistory = history.slice(0, 10);
}

function remoteActivityScore(p) {
    const moveTime = p.lastMoveTime || 0;
    const recvTime = p._clientReceivedAt || 0;
    return moveTime * 1e6 + recvTime;
}

function bucketPlayerByCharId(buckets, socketId, p) {
    const key = p.char_id != null ? String(p.char_id) : socketId;
    const existing = buckets.get(key);
    if (!existing || remoteActivityScore(p) >= remoteActivityScore(existing)) {
        buckets.set(key, p);
    }
}

/** 線上玩家列表：每個 char_id 只保留最近活動嘅 socket（避免重複人名） */
export function getUniqueOnlinePlayers() {
    const buckets = new Map();
    for (const id in allPlayers) {
        if (id === myId) continue;
        const p = allPlayers[id];
        if (!p) continue;
        if (p.char_id && player.char_id && String(p.char_id) === String(player.char_id)) continue;
        bucketPlayerByCharId(buckets, id, p);
    }
    return Array.from(buckets.values());
}

export function getPlayerDisplayName(p) {
    return p?.char_name || p?.name || '玩家';
}

function mergeRosterWithAllPlayers(entry) {
    const id = entry?.id;
    const fromAll = id && allPlayers[id] ? allPlayers[id] : null;
    return {
        id,
        char_id: entry?.char_id ?? fromAll?.char_id ?? null,
        char_name: entry?.char_name || fromAll?.char_name || fromAll?.name || entry?.name || null,
        name: entry?.name || fromAll?.name || fromAll?.char_name || entry?.char_name || null,
    };
}

/** 線上玩家名單（server roster + allPlayers 合併，char_id 去重） */
export function getOnlineRosterForDisplay() {
    const myCharId = player?.char_id != null ? String(player.char_id) : null;
    const mySocketId = myId;
    const buckets = new Map();

    const sources = lastOnlineRoster.length > 0
        ? lastOnlineRoster.map(mergeRosterWithAllPlayers)
        : Object.keys(allPlayers).map((id) => mergeRosterWithAllPlayers({ id, ...allPlayers[id] }));

    for (const entry of sources) {
        const isSelf = entry.id === mySocketId
            || (myCharId && entry.char_id != null && String(entry.char_id) === myCharId);
        const hasIdentity = entry.char_id != null || entry.char_name || entry.name;
        if (!isSelf && !hasIdentity) continue;

        const key = entry.char_id != null ? String(entry.char_id) : (entry.id || 'unknown');
        const displayName = entry.char_name || entry.name || (isSelf ? getPlayerDisplayName(player) : '玩家');
        const existing = buckets.get(key);
        if (!existing) {
            buckets.set(key, { isSelf, displayName });
            continue;
        }
        if (existing.displayName === '玩家' && displayName !== '玩家') {
            buckets.set(key, { isSelf: existing.isSelf || isSelf, displayName });
        } else if (isSelf && !existing.isSelf) {
            buckets.set(key, { isSelf: true, displayName: existing.displayName !== '玩家' ? existing.displayName : displayName });
        }
    }

    if (!Array.from(buckets.values()).some((b) => b.isSelf)) {
        const selfKey = myCharId || mySocketId || 'self';
        buckets.set(selfKey, { isSelf: true, displayName: getPlayerDisplayName(player) });
    }

    let myName = getPlayerDisplayName(player);
    const others = [];
    for (const { isSelf, displayName } of buckets.values()) {
        if (isSelf) {
            if (displayName && displayName !== '玩家') myName = displayName;
        } else {
            others.push(displayName);
        }
    }
    others.sort((a, b) => a.localeCompare(b, 'zh-Hant'));

    return {
        totalCount: buckets.size,
        myName,
        others,
    };
}

/** 每個 char_id 只返回一個遠端玩家（揀最近活動嗰個 socket，避免重影同凍結） */
export function getRemotePlayersForRender(mapId) {
    const buckets = new Map();
    const localLevel = mapId === 'map004'
        ? Number(window.currentMapConfig?.currentLevel ?? 1)
        : null;

    for (const id in allPlayers) {
        if (id === myId) continue;
        const p = allPlayers[id];
        if (!p || p.currentMapId !== mapId) continue;
        if (localLevel != null && Number(p.map004Level ?? 1) !== localLevel) continue;
        if (p.char_id && player.char_id && String(p.char_id) === String(player.char_id)) continue;

        bucketPlayerByCharId(buckets, id, p);
    }

    return Array.from(buckets.values());
}

/** 其他玩家：依本地時間戳完成插值 */
export function updateRemotePlayers(timestamp) {
    const now = timestamp || performance.now();
    for (const id in allPlayers) {
        if (id === myId) continue;
        const p = allPlayers[id];
        if (!p._visualMoving || !p.localMoveStartTime) continue;
        const fromX = p._interpFromX ?? p.gridX;
        const fromY = p._interpFromY ?? p.gridY;
        const toX = p._interpToX ?? p.gridX;
        const toY = p._interpToY ?? p.gridY;
        const duration = getRemoteMoveDuration(p, fromX, fromY, toX, toY);
        const prog = Math.min((now - p.localMoveStartTime) / duration, 1);
        if (prog >= 1 && !p.isMoving) {
            p._visualMoving = false;
            p.localMoveStartTime = 0;
            clearRemoteInterpFields(p);
        }
    }
}

function map004RemoteIdleHoldMs() {
    return MAP004_MOVE_STRAIGHT_MS + 80;
}

function remoteIdleHoldMs(p) {
    return p?.currentMapId === 'map004' ? map004RemoteIdleHoldMs() : REMOTE_IDLE_DELAY_MS;
}

export function isRemotePlayerVisuallyMoving(p, now) {
    if (!p || p.id === myId) return false;
    if (p.isMoving) return true;
    const moveStart = p.localMoveStartTime || 0;
    const idleHold = remoteIdleHoldMs(p);
    if (moveStart <= 0) {
        return !!(p.lastMoveTime && (Date.now() - p.lastMoveTime) < idleHold);
    }
    const duration = p.currentMapId === 'map004'
        ? (p._moveDuration3D || MAP004_MOVE_STRAIGHT_MS)
        : MOVE_DURATION;
    const prog = Math.min((now - moveStart) / duration, 1);
    if (p._visualMoving) {
        if (prog < 1) return true;
    }
    return !!(p.lastMoveTime && (Date.now() - p.lastMoveTime) < idleHold);
}

// 👑 終極修復 2：重寫動畫計算，為 2D/3D 各設其道
export function getRemotePlayerInterpolation(p, now) {
    const moveStart = p.localMoveStartTime || 0;
    if (moveStart <= 0) return null;

    if (p.currentMapId === 'map004') {
        if (p._visualMoving && p._interpFromX !== undefined) {
            const fromX = p._interpFromX;
            const fromY = p._interpFromY;
            const toX = p._interpToX;
            const toY = p._interpToY;
            const duration = getRemoteMoveDuration(p, fromX, fromY, toX, toY);
            const prog = Math.min((now - moveStart) / duration, 1);
            return {
                fromX,
                fromY,
                toX,
                toY,
                prog: prog >= 1 ? 1 : smoothstep(prog)
            };
        }

        if (p.isMoving && p.targetGridX !== undefined && p.targetGridY !== undefined) {
            const duration = getRemoteMoveDuration(p, p.gridX, p.gridY, p.targetGridX, p.targetGridY);
            const prog = Math.min((now - moveStart) / duration, 1);
            return {
                fromX: p.gridX,
                fromY: p.gridY,
                toX: p.targetGridX,
                toY: p.targetGridY,
                prog: prog >= 1 ? 1 : smoothstep(prog)
            };
        }

        return null;
    }

    if (p._visualMoving && p._interpFromX !== undefined) {
        const fromX = p._interpFromX;
        const fromY = p._interpFromY;
        const toX = p._interpToX;
        const toY = p._interpToY;
        const duration = getRemoteMoveDuration(p, fromX, fromY, toX, toY);
        const prog = Math.min((now - moveStart) / duration, 1);
        return {
            fromX,
            fromY,
            toX,
            toY,
            prog: prog >= 1 ? 1 : smoothstep(prog)
        };
    }

    if (p.isMoving && p.targetGridX !== undefined && p.targetGridY !== undefined) {
        const duration = getRemoteMoveDuration(p, p.gridX, p.gridY, p.targetGridX, p.targetGridY);
        const prog = Math.min((now - moveStart) / duration, 1);
        return {
            fromX: p.gridX,
            fromY: p.gridY,
            toX: p.targetGridX,
            toY: p.targetGridY,
            prog: prog >= 1 ? 1 : smoothstep(prog)
        };
    }

    return null;
}


// --- Callback Registration ---
export function onChat(callback) { onChatMessage = callback; }
export function onChatVoice(callback) { onChatVoiceCb = callback; }
export function onPlayersUpdated(callback) { onPlayerUpdate = callback; }
export function onPlayerDisconnected(callback) { onPlayerLeft = callback; }
export function onConnectionLost(callback) { onDisconnect = callback; }
export function onPartyUpdate(callback) { onPartyUpdateCb = callback; }
export function onPartyError(callback) { onPartyErrorCb = callback; }
export function onPartyMapSync(callback) { onPartyMapSyncCb = callback; }
export function onPartyEncounterStart(callback) { onPartyEncounterStartCb = callback; }
export function onBattleTimeline(callback) { onBattleTimelineCb = callback; }
export function onBattleDecisionOpen(callback) { onBattleDecisionOpenCb = callback; }
export function onPartyBattleEnd(callback) { onPartyBattleEndCb = callback; }
export function onPvpBattleStart(callback) { onPvpBattleStartCb = callback; }
export function onPetLadderBattleStart(callback) { onPetLadderBattleStartCb = callback; }
export function onPvpError(callback) { onPvpErrorCb = callback; }
export function onPvpNotify(callback) { onPvpNotifyCb = callback; }

// --- Sending Messages to the Server ---

function injectCurrentState(state) {
    if (!state) state = {};
    
    if (window.currentMapConfig && window.currentMapConfig.mapId) {
        state.currentMapId = window.currentMapConfig.mapId;
    } else if (player.currentMapId) { // Fallback if map config not ready
        state.currentMapId = player.currentMapId;
    }

    if (window.currentMapConfig?.mapId === 'map004') {
        state.map004Level = Number(window.currentMapConfig.currentLevel ?? 1);
        if (state.isMoving && window.currentMapConfig.three) {
            const three = window.currentMapConfig.three;
            if (three.moveStartTime) state.moveStartTime = three.moveStartTime;
            if (three.moveDurationMs) state._moveDuration3D = three.moveDurationMs;
        }
    } else {
        state.map004Level = null;
    }

    if (state.active_pet === undefined && player && player.active_pet) {
        state.active_pet = player.active_pet;
    }
    if (!state.name && player.name) state.name = player.name;
    if (state.skin_id === undefined && player.skin_id !== undefined) state.skin_id = player.skin_id;
    if (!state.char_id && player.char_id) state.char_id = player.char_id;
    if (!state.char_id) {
        try {
            const ud = JSON.parse(localStorage.getItem('game_user_data') || '{}');
            if (ud.char_id) state.char_id = ud.char_id;
        } catch (_) {}
    }
    state.isBattling = !!window.isBattling;
    if (window.isBattling && window.battleBubbleEmoji) {
        state.battleBubbleEmoji = window.battleBubbleEmoji;
    } else {
        state.battleBubbleEmoji = null;
    }
    state.isCraftMode = !!window.isCraftMode;
    if (window.isCraftMode) {
        state.craftBubbleEmoji = window.craftBubbleEmoji || '🔨';
    } else {
        state.craftBubbleEmoji = null;
    }

    if (player?.positionHistory?.length && window.myCurrentParty?.leader === myId) {
        const gx = player.gridX;
        const gy = player.gridY;
        const head = player.positionHistory[0];
        if (head && head[0] === gx && head[1] === gy) {
            state.trailHistory = player.positionHistory.slice(0, 5).map((c) => [c[0], c[1]]);
        }
    }
    if (player?.isMoving && player.targetGridX != null && player.targetGridY != null) {
        state.lastMoveDx = player.targetGridX - player.gridX;
        state.lastMoveDy = player.targetGridY - player.gridY;
    } else if (player?.positionHistory?.length > 1) {
        const [cx, cy] = player.positionHistory[0];
        const [px, py] = player.positionHistory[1];
        state.lastMoveDx = cx - px;
        state.lastMoveDy = cy - py;
    }

    return state;
}

export function sendBattleStatus(isBattling) {
    if (socket && socket.connected) {
        socket.emit('battle_status', {
            isBattling: !!isBattling,
            battleBubbleEmoji: isBattling ? (window.battleBubbleEmoji || '⚔️') : null,
        });
    }
}

export function sendPlayerState(state) { 
    if (socket && socket.connected) { 
        const enrichedState = injectCurrentState(state);
        socket.emit('player_state', { state: enrichedState }); 
    }
}

export function sendMove(state) { 
    if (socket && socket.connected) { 
        const enrichedState = injectCurrentState(state);
        socket.emit('move', { state: enrichedState }); 
    }
}

export function sendChat(text) { 
    if (socket && socket.connected) { 
        socket.emit('chat', { text: text }); 
    }
}

const VOICE_API_BASE = 'https://molai.mycloudnas.com:3001';

export async function uploadVoiceChat(blob, charId, durationMs = 5000) {
    if (!socket?.connected || !myId || !charId) {
        return { success: false, message: '未連線' };
    }
    try {
        const res = await fetch(`${VOICE_API_BASE}/chat/voice`, {
            method: 'POST',
            headers: {
                'Content-Type': blob.type || 'audio/webm',
                'X-Socket-Id': myId,
                'X-Char-Id': String(charId),
                'X-Voice-Duration-Ms': String(Math.round(durationMs)),
            },
            body: blob,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            return { success: false, message: data.message || '語音上傳失敗' };
        }
        return data;
    } catch (_err) {
        return { success: false, message: '語音上傳失敗' };
    }
}

export function sendPartyJoin(targetId) {
    if (socket && socket.connected) {
        socket.emit('party_join', { targetId });
    }
}

export function sendPartyLeave() {
    if (socket && socket.connected) {
        socket.emit('party_leave');
    }
}

export function sendPartyDisband() {
    if (socket && socket.connected) {
        socket.emit('party_disband');
    }
}

export function sendPartyEncounter(tierInfo) {
    if (socket && socket.connected) {
        socket.emit('party_encounter', { tierInfo });
    }
}

export function sendLifeDarkRitual(tierInfo) {
    if (socket && socket.connected) {
        socket.emit('life_dark_ritual', { tierInfo });
    }
}

export function sendRegisterGhost(charId) {
    if (socket && socket.connected) {
        socket.emit('register_ghost', { char_id: charId });
    }
}

export function sendBattleCommand(battleId, command) {
    if (socket && socket.connected && battleId && command) {
        socket.emit('battle_command', { battleId, command });
    }
}

export function sendBattleAnimationDone(battleId, round) {
    if (socket && socket.connected && battleId) {
        socket.emit('battle_animation_done', { battleId, round });
    }
}

export function sendPetLadderSkipToEnd(battleId) {
    if (socket && socket.connected && battleId) {
        socket.emit('pet_ladder_skip_to_end', { battleId });
    }
}

export function sendPvpStart(targetId, opts = {}) {
    if (socket && socket.connected && targetId) {
        socket.emit('pvp_start', { targetId, skipInvite: !!opts.skipInvite });
    }
}

export function sendTradeStart(targetId, targetCharId, opts = {}) {
    if (socket && socket.connected && (targetId || targetCharId)) {
        socket.emit('trade_start', { targetId, targetCharId, skipInvite: !!opts.skipInvite });
    }
}

export function sendSocialInviteResponse(inviteId, accept) {
    if (socket && socket.connected && inviteId) {
        socket.emit('social_invite_response', { inviteId, accept: !!accept });
    }
}

export function sendTradeUpdate(payload) {
    if (socket && socket.connected) {
        socket.emit('trade_update', payload);
    }
}

export function sendTradeLock() {
    if (socket && socket.connected) socket.emit('trade_lock');
}

export function sendTradeUnlock() {
    if (socket && socket.connected) socket.emit('trade_unlock');
}

export function sendTradeConfirm() {
    if (socket && socket.connected) socket.emit('trade_confirm');
}

export function sendTradeCancel() {
    if (socket && socket.connected) socket.emit('trade_cancel');
}

export function onTradeOpen(cb) {
    if (socket) socket.on('trade_open', cb);
}

export function onTradeState(cb) {
    if (socket) socket.on('trade_state', cb);
}

export function onTradeComplete(cb) {
    if (socket) socket.on('trade_complete', cb);
}

export function onTradeCancel(cb) {
    if (socket) socket.on('trade_cancel', cb);
}

export function onTradeError(cb) {
    if (socket) socket.on('trade_error', cb);
}

export function bindTradeHandlers(handlers) {
    if (!socket) return;
    socket.off('trade_open');
    socket.off('trade_state');
    socket.off('trade_complete');
    socket.off('trade_cancel');
    socket.off('trade_error');
    if (handlers.onOpen) socket.on('trade_open', handlers.onOpen);
    if (handlers.onState) socket.on('trade_state', handlers.onState);
    if (handlers.onComplete) socket.on('trade_complete', handlers.onComplete);
    if (handlers.onCancel) socket.on('trade_cancel', handlers.onCancel);
    if (handlers.onError) socket.on('trade_error', handlers.onError);
}

if (typeof window !== 'undefined') {
    window.sendPartyEncounter = sendPartyEncounter;
    window.sendLifeDarkRitual = sendLifeDarkRitual;
    window.sendBattleCommand = sendBattleCommand;
    window.sendBattleAnimationDone = sendBattleAnimationDone;
    window.sendPetLadderSkipToEnd = sendPetLadderSkipToEnd;
    window.sendPvpStart = sendPvpStart;
    window.sendTradeStart = sendTradeStart;
    window.sendSocialInviteResponse = sendSocialInviteResponse;
    window.sendTradeUpdate = sendTradeUpdate;
    window.sendTradeLock = sendTradeLock;
    window.sendTradeUnlock = sendTradeUnlock;
    window.sendTradeConfirm = sendTradeConfirm;
    window.sendTradeCancel = sendTradeCancel;
}
