
import { connectToServer, sendPlayerState, onPlayersUpdated, onPlayerDisconnected, onChat, myId, allPlayers } from './network.js';
import { renderLoop, onPlayerListUpdate, removePlayerSprite, forceFrame } from './rendering.js';
import { initPlayer, player, setMapTransitionCallback, updatePlayerMovement, interpolatePlayerPosition, initInput } from './player.js';
import { initChat, addChatMessage } from './chat.js';
import { initMode7Assets, map006Img } from './mode7.js';
import { map003Config } from '../maps/map003.js';
import { map004Config } from '../maps/map004.js';
import { skinMap, GRID_SIZE } from './config.js';
import { heroConfig as cfg } from '../model/player_move.js';
import { GameController } from '../battle/main.js';

window.isBattling = false;
window.currentMapConfig = map003Config;
window.heroConfig = cfg;

const mapConfigs = {
    "map003": map003Config,
    "map004": map004Config,
};

export async function startBattle(tierInfo) {
    if (window.isBattling) return;
    
    const fullTierInfo = {
        ...tierInfo, 
        name: player.name,
        bp: player.bp, 
        hp: player.hp,
        skin: player.skin_id,
        pet: player.active_pet, 
        battle_pos: player.battle_pos
    };

    console.log(`%c⚔️ 戰鬥開始！最終作戰指令已生成:`, 'color: #ff4141; font-weight: bold;', fullTierInfo);
    
    window.isBattling = true;
    
    const gCanvas = document.getElementById('gCanvas');
    if (gCanvas) {
        gCanvas.style.transition = 'opacity 300ms ease-out';
        gCanvas.style.opacity = 0;
    }

    const battleCanvas = document.getElementById('battleCanvas');
    if (battleCanvas) {
        battleCanvas.style.display = 'block';
    }

    setTimeout(() => {
        const battle = new GameController('battleCanvas', fullTierInfo);
        battle.init(); 
    }, 300);
}

window.allSkinAssets = { 0: {}, 1: {}, 2: {}, 3: {} };
function loadAllSkinAssets() {
    if (cfg && cfg.sprites) {
        [0, 1, 2, 3].forEach(sid => {
            const folder = skinMap[sid] || "model/";
            Object.keys(cfg.sprites).forEach(key => {
                window.allSkinAssets[sid][key] = new Image();
                window.allSkinAssets[sid][key].src = folder + cfg.sprites[key];
            });
        });
    }
}

const bgm = document.getElementById('bgm');
const bgmSource = document.getElementById('bgm-source');

function playBGM(mapId) {
    if (window.isBattling) return; 
    if (!bgm || !bgmSource) return;

    let musicSrc = ''
    if (mapId === 'map003') {
        musicSrc = 'music/map003_bgm2.mp3';
    } else if (mapId === 'map004') {
        musicSrc = 'music/map004_bgm.mp3';
    }

    if (musicSrc && bgmSource.src !== window.location.origin + '/' + musicSrc) {
        bgmSource.src = musicSrc;
        bgm.load();
        bgm.play().catch(e => console.error("BGM play failed:", e));
    }
}

async function executeMapTransition(targetMapId, targetX, targetY) {
    console.log(`Transitioning to map: ${targetMapId} at ${targetX}, ${targetY}`);
    const newMapConfig = mapConfigs[targetMapId];
    if (!newMapConfig) {
        console.error(`Map ${targetMapId} not found!`);
        return;
    }

    playBGM(targetMapId);

    if (targetMapId === 'map004') {
        if (typeof newMapConfig.generateLayer === 'function') {
            newMapConfig.generateLayer(1);
            targetX = newMapConfig.origin_point.gridX;
            targetY = newMapConfig.origin_point.gridY;
        }
    }

    window.currentMapConfig = newMapConfig;

    const newGridSize = newMapConfig.mapId === 'map004' ? 32 : GRID_SIZE;
    player.gridX = targetX;
    player.gridY = targetY;
    player.targetGridX = targetX;
    player.targetGridY = targetY;
    player.pixelX = targetX * newGridSize + (newGridSize / 2);
    player.pixelY = targetY * newGridSize + (newGridSize / 2);
    player.x = player.pixelX;
    player.y = player.pixelY;
    player.isMoving = false;
    player.currentMapId = targetMapId;

    if (targetMapId === 'map003') {
        if (!map006Img.src) {
            await initMode7Assets();
        }
    } 
    
    sendPlayerState(player);
}


async function initGame() {
    try {
        const userData = JSON.parse(localStorage.getItem('game_user_data')) || {};
        const skinId = (userData.skin_id !== undefined) ? Number(userData.skin_id) : 0;
        const playerName = userData.char_name || "Hero";
        const charId = userData.char_id;

        initPlayer(skinId, playerName);

        if (charId) {
            try {
                const abilityRes = await fetch(`/get-ability/${charId}`);
                const abilityData = await abilityRes.json();
                if (abilityData.success) {
                    player.bp = abilityData.ability.bp;
                    player.battle_pos = abilityData.ability.battle_pos;
                    console.log(`[Init] Player ability and battle_pos (${player.battle_pos}) loaded.`);
                }

                const petsRes = await fetch(`/get-pets/${charId}`);
                const petsData = await petsRes.json();
                if (petsData.success && petsData.pets) {
                    const activePet = petsData.pets.find(p => p.is_active);
                    if (activePet) {
                        // ❤️【寵物AI系統】確保將 ai_commands 也讀入 player 物件
                        player.active_pet = {
                            pet_id: activePet.pet_id,
                            monster_id: activePet.monster_id,
                            name: activePet.pet_name,
                            level: activePet.level,
                            bp: activePet.bp,
                            hp: activePet.hp,
                            mp: activePet.mp,
                            ai_commands: activePet.ai_commands // ✨ 關鍵：儲存 AI 指令集
                        };
                         console.log(`[Init] Active pet loaded with AI commands:`, player.active_pet);
                    }
                } 
            } catch (error) {
                console.error('[Init] Failed to fetch initial player data:', error);
            }
        } else {
            console.log('[Init] No charId found. Cannot fetch data.');
        }

        initInput();
        initChat(); 
        loadAllSkinAssets();
        await initMode7Assets(); 
        setMapTransitionCallback(executeMapTransition);

        initPlayerCounter();

        let hasSentInitialState = false;

        onPlayersUpdated(() => {
            if (!hasSentInitialState && myId) {
                player.currentMapId = window.currentMapConfig.mapId;
                sendPlayerState(player);
                hasSentInitialState = true;
                playBGM(window.currentMapConfig.mapId);
            }
            onPlayerListUpdate(); 
            updatePlayerListDOM();
        });

        onPlayerDisconnected((clientId) => {
            removePlayerSprite(clientId); 
            updatePlayerListDOM(); 
        });

        onChat((playerData, messageText) => {
            if (playerData && playerData.id === myId) return;
            addChatMessage(playerData, messageText);
        });

        connectToServer();

        document.getElementById('st').innerText = "Connecting...";
        if (bgm) {
            bgm.volume = 0.5; 
        }

        requestAnimationFrame(gameLoop);

    } catch (error) {
        console.error("Game initialization failed:", error);
        document.getElementById('st').innerText = "Offline Mode";
        requestAnimationFrame(gameLoop);
    }
}

function initPlayerCounter() {
    const playerCounter = document.getElementById('player-counter');
    const playerListPopup = document.getElementById('player-list-popup');
    const playerInfo = document.getElementById('player-info');

    if (playerCounter && playerListPopup && playerInfo) {
        playerCounter.addEventListener('click', (event) => {
            event.stopPropagation();
            playerListPopup.classList.toggle('visible');
        });
        window.addEventListener('click', (event) => {
            if (!playerInfo.contains(event.target)) {
                playerListPopup.classList.remove('visible');
            }
        });
    }
}

function updatePlayerListDOM() {
    const playerList = document.getElementById('player-list');
    const playerCounter = document.getElementById('player-counter');
    if (!playerList || !playerCounter) return;

    const players = allPlayers;
    const playerCount = Object.keys(players).length;
    playerCounter.textContent = `線上玩家: (${playerCount})`;

    playerList.innerHTML = ''; 
    if (playerCount === 0) {
        const li = document.createElement('li');
        li.textContent = '只有你一個人';
        playerList.appendChild(li);
    } else {
        for (const id in players) {
            if (players[id] && players[id].name) {
                const li = document.createElement('li');
                li.textContent = players[id].name + (id === myId ? ' (You)' : '');
                playerList.appendChild(li);
            }
        }
    }
}

function gameLoop(timestamp) {
    if (window.isBattling) {
    } else {
        updatePlayerMovement(timestamp);
        interpolatePlayerPosition(timestamp);
        renderLoop();
    }
    
    requestAnimationFrame(gameLoop);
}

function unlockAudio() {
    if (bgm && bgm.paused) {
        bgm.play().catch(e => {});
        window.removeEventListener('click', unlockAudio);
        window.removeEventListener('touchstart', unlockAudio);
        window.removeEventListener('keydown', unlockAudio);
    }
}
window.addEventListener('click', unlockAudio);
window.addEventListener('touchstart', unlockAudio);
window.addEventListener('keydown', unlockAudio);

window.updateMyPlayerPet = (petInfo) => {
    if (player) {
        player.active_pet = petInfo;
        console.log("🎨 [Bridge] 遊戲核心已收到寵物更新指令", player.active_pet);
        
        if (typeof forceFrame === 'function') {
            forceFrame();
            console.log("🎨 [Bridge] 已強制渲染引擎更新畫面");
        }

        sendPlayerState(player);
        console.log("📡 [Bridge] 已廣播狀態至伺服器");

    } else {
        console.error("[Bridge] 找不到核心 player 物件");
    }
};

initGame();
