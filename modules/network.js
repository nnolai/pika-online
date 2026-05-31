import { player } from './player.js'; 

// --- Socket.io Global Variables ---
let socket = null;

// --- Game State ---
export let myId = null; 
export let allPlayers = {}; 

// --- Callbacks ---
let onChatMessage = null;
let onPlayerUpdate = null;
let onDisconnect = null;
let onPlayerLeft = null;

// --- UI Update Functions ---
function updateOnlineCountUI(count) {
    const counterEl = document.getElementById('player-counter');
    if (counterEl) {
        counterEl.innerText = `線上玩家: (${count})`;
    }
}

// --- Socket.io Core Functionality ---

export function connectToServer() {
    if (socket && socket.connected) {
        console.log("[Socket.io] Already connected.");
        return;
    }

    socket = io(); 

    socket.on('connect', () => {
        myId = socket.id;
        console.log(`[Socket.io] Successfully connected to the game server! ID: ${myId}`);
        document.getElementById('st').innerText = "Connected";
    });

    socket.on('online_count', (data) => {
        updateOnlineCountUI(data.count);
    });

    socket.on('welcome', (data) => {
        myId = data.clientId;
        allPlayers = data.allPlayers || {};
        console.log(`[Socket.io] Server assigned ID: ${myId}`);
        console.log("[Socket.io] Current online players:", allPlayers);
        
        const currentCount = Object.keys(allPlayers).length + 1;
        updateOnlineCountUI(currentCount);

        if (onPlayerUpdate) onPlayerUpdate();
    });

    socket.on('player_update', (data) => {
        const incomingPlayer = data.player;
        const playerId = incomingPlayer.id;

        const oldP = allPlayers[playerId];
        
        // ✨ 平滑移動：記錄本地時間戳記
        if (playerId !== myId && incomingPlayer.isMoving) {
            const isNewMove = !oldP || !oldP.isMoving || 
                              oldP.targetGridX !== incomingPlayer.targetGridX || 
                              oldP.targetGridY !== incomingPlayer.targetGridY;
            
            if (isNewMove) {
                incomingPlayer.localMoveStartTime = performance.now(); // 記錄接收時間
            } else if (oldP && oldP.localMoveStartTime) {
                // 延用之前的本地時間，避免動畫中途跳轉
                incomingPlayer.localMoveStartTime = oldP.localMoveStartTime;
            }
        }

        if (oldP) {
            Object.assign(oldP, incomingPlayer);
        } else {
            allPlayers[playerId] = incomingPlayer;
        }
        
        if (playerId === myId) {
            if (player) { 
                if (incomingPlayer.active_pet !== undefined) player.active_pet = incomingPlayer.active_pet;
                if (incomingPlayer.char_name) player.name = incomingPlayer.char_name;
                if (incomingPlayer.level) player.level = incomingPlayer.level;
                if (incomingPlayer.hp) player.hp = incomingPlayer.hp;
                if (incomingPlayer.mp) player.mp = incomingPlayer.mp;
                if (incomingPlayer.skin_id !== undefined) player.skin_id = incomingPlayer.skin_id;
            }
        }
        
        if (onPlayerUpdate) onPlayerUpdate();
    });

    socket.on('player_left', (data) => {
        if (allPlayers[data.clientId]) {
            console.log(`[Socket.io] Player ${allPlayers[data.clientId].name || 'Unknown'} (${data.clientId}) left the game.`);
            delete allPlayers[data.clientId];
            if (onPlayerLeft) onPlayerLeft(data.clientId);
            if (onPlayerUpdate) onPlayerUpdate();
        }
    });

    socket.on('chat_message', (data) => {
        if (onChatMessage) onChatMessage(data.player, data.text);
    });

    socket.on('disconnect', (reason) => {
        console.warn(`[Socket.io] Disconnected from server. Reason: ${reason}`);
        myId = null;
        allPlayers = {};
        updateOnlineCountUI(0);
        if (onDisconnect) onDisconnect();
        document.getElementById('st').innerText = "Disconnected";
    });

    socket.on('error', (error) => { 
        console.error("[Socket.io] Connection error:", error);
        document.getElementById('st').innerText = "Connection Error";
    });
}

// --- Callback Registration ---
export function onChat(callback) { onChatMessage = callback; }
export function onPlayersUpdated(callback) { onPlayerUpdate = callback; }
export function onPlayerDisconnected(callback) { onPlayerLeft = callback; }
export function onConnectionLost(callback) { onDisconnect = callback; }

// --- Sending Messages to the Server ---

function injectCurrentState(state) {
    if (!state) state = {};
    
    if (window.currentMapConfig && window.currentMapConfig.mapId) {
        state.currentMapId = window.currentMapConfig.mapId;
    } else if (player.currentMapId) { // Fallback if map config not ready
        state.currentMapId = player.currentMapId;
    }

    if (state.active_pet === undefined && player && player.active_pet) {
        state.active_pet = player.active_pet;
    }
    if (!state.name && player.name) state.name = player.name;
    if (state.skin_id === undefined && player.skin_id !== undefined) state.skin_id = player.skin_id;
    
    return state;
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
