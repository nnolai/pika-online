
import { MOVE_DURATION, GRID_SIZE } from './config.js';
import { sendMove } from './network.js';
import { startBattle } from './game.js'; 

export let player = {
    name: "Hero",
    gridX: 25,
    gridY: 25,
    pixelX: 25 * GRID_SIZE + (GRID_SIZE / 2), 
    pixelY: 25 * GRID_SIZE + (GRID_SIZE / 2), 
    x: 25 * GRID_SIZE + (GRID_SIZE / 2),      
    y: 25 * GRID_SIZE + (GRID_SIZE / 2),      
    targetGridX: 25,
    targetGridY: 25,
    isMoving: false,
    moveStartTime: 0,
    face: 1,
    currentView: "front",
    lastMoveTime: Date.now(),
    skin_id: 0,
    msg: "",
    msgTime: 0,
    active_pet: null, // ✨ NEW: Add active_pet property for data consistency
    positionHistory: [], // 寵物跟隨的路徑
};

export const keys = {};
export let joyInput = { x: 0, y: 0, isTouching: false };

let joyCenterX = 0;
let joyCenterY = 0;
let mapTransitionCallback = null;

export function initPlayer(skinId, playerName) {
    player.skin_id = skinId;
    player.name = playerName || "Hero";
    // Initialize position history with the starting position
    player.positionHistory = Array(10).fill([player.gridX, player.gridY]);
}

export function setMapTransitionCallback(callback) {
    mapTransitionCallback = callback;
}

export function initInput() {
    window.addEventListener("keydown", e => { if (document.activeElement.tagName !== 'INPUT') keys[e.code] = true; });
    window.addEventListener("keyup", e => { keys[e.code] = false; });
    const ctrlZone = document.getElementById('ctrl-zone');
    const joyBox = document.getElementById('joyBox');
    const joyStick = document.getElementById('joyStick');
    function resetJoy() { joyInput.isTouching = false; joyInput.x = 0; joyInput.y = 0; joyStick.style.transform = "translate(0,0)"; joyBox.style.left = '50%'; joyBox.style.bottom = '15px'; joyBox.style.top = 'auto'; joyBox.style.transform = 'translateX(-50%)'; }
    function handleStart(e) { if (e.target.closest('#chat-area,#chat-input-wrap')) return; const t = e.touches ? e.touches[0] : e; const r = ctrlZone.getBoundingClientRect(); joyInput.isTouching = true; joyBox.style.top = (t.clientY - r.top - 40) + 'px'; joyBox.style.left = (t.clientX - r.left - 40) + 'px'; joyBox.style.bottom = 'auto'; joyBox.style.transform = 'none'; const nb = joyBox.getBoundingClientRect(); joyCenterX = nb.left + 40; joyCenterY = nb.top + 40; }
    function handleMove(e) { if (!joyInput.isTouching) return; const t = e.touches ? e.touches[0] : e; const dx = t.clientX - joyCenterX; const dy = t.clientY - joyCenterY; const dist = Math.sqrt(dx * dx + dy * dy); if (dist > 5) { joyInput.x = dx / dist; joyInput.y = dy / dist; const mx = dist > 25 ? dx / dist * 25 : dx; const my = dist > 25 ? dy / dist * 25 : dy; joyStick.style.transform = `translate(${mx}px,${my}px)`; } }
    ctrlZone.addEventListener('touchstart', handleStart);
    ctrlZone.addEventListener('touchmove', handleMove);
    window.addEventListener('mouseup', resetJoy);
    window.addEventListener('touchend', resetJoy);
}

function canMove(gx, gy) {
    if (window.isBattling) return false;
    let cfg = window.currentMapConfig;
    if (!cfg || !cfg.collisionMapData || cfg.collisionMapData.length === 0) return true;
    if (gx < 0 || gx >= cfg.width || gy < 0 || gy >= cfg.height) return false;
    if (cfg.collisionMapData[gy] && cfg.collisionMapData[gy][gx] === 1) return false;
    let dx = gx - player.gridX; let dy = gy - player.gridY;
    if (dx !== 0 && dy !== 0) {
        let sideBlock1_X = player.gridX + dx; let sideBlock1_Y = player.gridY;
        let sideBlock2_X = player.gridX; let sideBlock2_Y = player.gridY + dy;
        if (cfg.collisionMapData[sideBlock1_Y] && cfg.collisionMapData[sideBlock1_Y][sideBlock1_X] === 1) return false;
        if (cfg.collisionMapData[sideBlock2_Y] && cfg.collisionMapData[sideBlock2_Y][sideBlock2_X] === 1) return false;
    }
    return true;
}

export function updatePlayerMovement(timestamp) {
    if (player.isMoving) return;

    let dx = 0, dy = 0;
    if (keys['ArrowUp'] || keys['KeyW'] || (joyInput.isTouching && joyInput.y < -0.3)) dy = -1;
    else if (keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3)) dy = 1;

    if (keys['ArrowLeft'] || keys['KeyA'] || (joyInput.isTouching && joyInput.x < -0.3)) dx = -1;
    else if (keys['ArrowRight'] || keys['KeyD'] || (joyInput.isTouching && joyInput.x > 0.3)) dx = 1;

    if (dx !== 0 || dy !== 0) {
        const newTargetX = player.gridX + dx;
        const newTargetY = player.gridY + dy;

        if (canMove(newTargetX, newTargetY)) {
            player.isMoving = true;
            player.targetGridX = newTargetX;
            player.targetGridY = newTargetY;
            player.moveStartTime = timestamp;
            player.lastMoveTime = Date.now();
            player.currentView = dx !== 0 ? "side" : (dy < 0 ? "back" : "front");
            player.face = dx !== 0 ? (dx > 0 ? 1 : -1) : player.face;

            sendMove({
                isMoving: true,
                gridX: player.gridX,
                gridY: player.gridY,
                targetGridX: newTargetX,
                targetGridY: newTargetY,
                moveStartTime: timestamp, 
                face: player.face,
                view: player.currentView,
            });
        }
    }
}

// 🚀【第二階段】升級「觸發器」：一個能讀懂設計文檔的「情報官」
function checkEncounter() {
    const mapConfig = window.currentMapConfig;
    if (!mapConfig || mapConfig.mapId !== 'map004' || !mapConfig.encounterTiers) return;

    const level = mapConfig.currentLevel;
    let tierInfo = null;

    // 1. 偵測層數，查閱對應的「遇敵情報」
    for (const key in mapConfig.encounterTiers) {
        if (key.includes('-')) {
            const [min, max] = key.split('-').map(Number);
            if (level >= min && level <= max) {
                tierInfo = mapConfig.encounterTiers[key];
                break;
            }
        } else if (key.includes('+')) {
            const min = Number(key.replace('+', ''));
            if (level >= min) {
                tierInfo = mapConfig.encounterTiers[key];
                break;
            }
        } else if (Number(key) === level) {
            tierInfo = mapConfig.encounterTiers[key];
            break;
        }
    }

    if (!tierInfo) return; // 如果該層沒有設定遇敵，則直接跳過

    // 2. 根據情報中的「遇敵率」，擲出命運的骰子
    if (Math.random() < tierInfo.rate) {
        // 3. 觸發戰鬥！打包「作戰指令」，傳送給戰鬥執行者
        console.log(`%c✨ 遭遇戰！觸發了 ${tierInfo.rate * 100}% 的機率，作戰指令已發送。`, 'color: #00ffea');
        startBattle(tierInfo);
    }
}

export function interpolatePlayerPosition(timestamp) {
    if (!player.isMoving) return;
    const currentGridSize = window.currentMapConfig.mapId === 'map004' ? 32 : GRID_SIZE;

    let prog = Math.min((timestamp - player.moveStartTime) / MOVE_DURATION, 1);
    
    const newPixelX = (player.gridX * currentGridSize + (currentGridSize / 2)) + (player.targetGridX - player.gridX) * currentGridSize * prog;
    const newPixelY = (player.gridY * currentGridSize + (currentGridSize / 2)) + (player.targetGridY - player.gridY) * currentGridSize * prog;
    player.pixelX = newPixelX;
    player.pixelY = newPixelY;
    player.x = newPixelX;
    player.y = newPixelY;

    if (prog === 1) {
        player.isMoving = false;
        player.gridX = player.targetGridX;
        player.gridY = player.targetGridY;
        
        // Push the new position to the history for the pet
        player.positionHistory.unshift([player.gridX, player.gridY]);
        if (player.positionHistory.length > 10) {
            player.positionHistory.pop();
        }

        sendMove({
            isMoving: false,
            gridX: player.gridX,
            gridY: player.gridY,
            face: player.face,
            view: player.currentView,
        });

        // 呼叫全新的「情報官」
        checkEncounter();

        // Data-driven trigger check
        if (mapTransitionCallback && window.currentMapConfig && window.currentMapConfig.triggers) {
            const triggers = window.currentMapConfig.triggers;
            for (const trigger of triggers) {
                if (trigger.type === 'teleport' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    mapTransitionCallback(trigger.targetMap, trigger.targetX, trigger.targetY);
                    break; 
                }
            }
        }
    }
}
