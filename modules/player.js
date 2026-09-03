import { MOVE_DURATION, PARTY_FOLLOW_DURATION, GRID_SIZE } from './config.js';
import { sendMove } from './network.js';
import { bumpMoveSeq } from './move_seq.js';

function shouldShowPetLocal() {
    const p = player;
    if (!p.active_pet?.monster_id) return false;
    if (Number(p.active_pet.hp) <= 0) return false;
    const party = window.myCurrentParty;
    if (!party || !party.members) return true;
    return party.members.length === 0;
}

function isPartyMember() {
    const party = window.myCurrentParty;
    return !!(party && party.leader && party.leader !== window.myId);
}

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
    // 亡靈系統欄位
    is_ghost: 0,
    ghost_floor: 0,
    ghost_expire_at: null,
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

let inputInitialized = false;

export function initInput() {
    if (inputInitialized) return;
    inputInitialized = true;
    window.addEventListener("keydown", e => { if (document.activeElement.tagName !== 'INPUT') keys[e.code] = true; });
    window.addEventListener("keyup", e => { keys[e.code] = false; });
    const ctrlZone = document.getElementById('ctrl-zone');
    const joyBox = document.getElementById('joyBox');
    const joyStick = document.getElementById('joyStick');
    function resetJoy() { joyInput.isTouching = false; joyInput.x = 0; joyInput.y = 0; joyStick.style.transform = "translate(0,0)"; joyBox.style.left = '50%'; joyBox.style.bottom = '15px'; joyBox.style.top = 'auto'; joyBox.style.transform = 'translateX(-50%)'; }
    function handleStart(e) { if (e.target.closest('#chat-area,#chat-input-wrap,#shortcut-book-btn,#shortcut-action-btn')) return; const t = e.touches ? e.touches[0] : e; const r = ctrlZone.getBoundingClientRect(); joyInput.isTouching = true; joyBox.style.top = (t.clientY - r.top - 40) + 'px'; joyBox.style.left = (t.clientX - r.left - 40) + 'px'; joyBox.style.bottom = 'auto'; joyBox.style.transform = 'none'; const nb = joyBox.getBoundingClientRect(); joyCenterX = nb.left + 40; joyCenterY = nb.top + 40; }
    function handleMove(e) { if (!joyInput.isTouching) return; const t = e.touches ? e.touches[0] : e; const dx = t.clientX - joyCenterX; const dy = t.clientY - joyCenterY; const dist = Math.sqrt(dx * dx + dy * dy); if (dist > 5) { joyInput.x = dx / dist; joyInput.y = dy / dist; const mx = dist > 25 ? dx / dist * 25 : dx; const my = dist > 25 ? dy / dist * 25 : dy; joyStick.style.transform = `translate(${mx}px,${my}px)`; } }
    ctrlZone.addEventListener('touchstart', handleStart);
    ctrlZone.addEventListener('touchmove', handleMove);
    window.addEventListener('mouseup', resetJoy);
    window.addEventListener('touchend', resetJoy);
}

function canMove(gx, gy) {
    if (window.isBattling || window.isInTrade) return false;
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

export function snapPlayerToGrid(gx, gy) {
    const gs = window.currentMapConfig?.mapId === 'map004' ? 32 : GRID_SIZE;
    player.isMoving = false;
    player._fromPartyFollow = false;
    player._moveDuration = MOVE_DURATION;
    player.gridX = gx;
    player.gridY = gy;
    player.targetGridX = gx;
    player.targetGridY = gy;
    player.pixelX = gx * gs + gs / 2;
    player.pixelY = gy * gs + gs / 2;
    player.x = player.pixelX;
    player.y = player.pixelY;
    sendMove({
        isMoving: false,
        gridX: gx,
        gridY: gy,
        face: player.face,
        currentView: player.currentView,
        view: player.currentView,
        lastMoveTime: Date.now(),
        moveSeq: bumpMoveSeq(),
    });
}

// player.js — 升級版 tryStepMove（精準捕捉八方向）

export function tryStepMove(dx, dy, timestamp, opts = {}) {
    if (window.isInTrade) return false;
    if (!opts.fromParty && window.TutorialSystem?.isMoveLocked?.()) return false;
    if (window.hospitalEntryLock || window.isInHospital) return false;
    if (window.weaponShopEntryLock || window.isInWeaponShop) return false;
    if (window.magicShopEntryLock || window.isInMagicShop) return false;
    if (window.adventureShopEntryLock || window.isInAdventureShop) return false;
    if (window.itemShopEntryLock || window.isInItemShop) return false;
    if (window.petShopEntryLock || window.isInPetShop) return false;
    if (window.armorShopEntryLock || window.isInArmorShop) return false;
    if (window.groceryShopEntryLock || window.isInGroceryShop) return false;
    if (window.bankShopEntryLock || window.isInBankShop) return false;
    if (window.isInWellShop) return false;
    if (player.isMoving || (dx === 0 && dy === 0)) return false;

    const newTargetX = player.gridX + dx;
    const newTargetY = player.gridY + dy;

    if (!canMove(newTargetX, newTargetY)) return false;

    player._fromPartyFollow = !!opts.fromParty;
    if (opts.fromParty && opts.syncStartTime != null) {
        const syncDur = opts.syncDuration || MOVE_DURATION;
        const elapsed = timestamp - opts.syncStartTime;
        player.moveStartTime = elapsed >= syncDur ? timestamp : opts.syncStartTime;
        player._moveDuration = syncDur;
    } else {
        player.moveStartTime = timestamp;
        player._moveDuration = opts.fromParty ? (opts.syncDuration || PARTY_FOLLOW_DURATION) : MOVE_DURATION;
    }
    player.isMoving = true;
    player.targetGridX = newTargetX;
    player.targetGridY = newTargetY;
    player.lastMoveTime = Date.now();
    if (typeof window.playSfx === 'function') window.playSfx('footstep');

    // 👑 萬能解算：根據 dx, dy 的組合，精準判定魔力寶貝正宗 8 個方向！
    if (dx === 0 && dy > 0)  player.currentView = "front";       // 正面向下
    if (dx > 0  && dy > 0)  player.currentView = "down-right";  // 斜向右下
    if (dx > 0  && dy === 0) player.currentView = "right";       // 正面向右
    if (dx > 0  && dy < 0)  player.currentView = "up-right";    // 斜向右上
    if (dx === 0 && dy < 0)  player.currentView = "up";          // 正面向上
    if (dx < 0  && dy < 0)  player.currentView = "up-left";     // 斜向左上
    if (dx < 0  && dy === 0) player.currentView = "left";       // 正面向左
    if (dx < 0  && dy > 0)  player.currentView = "down-left";   // 斜向左下

    // 💡 左右鏡像大鎖（因為我哋大圖用左鏡像工法，向左轉時自動控制畫布反轉）
    player.face = dx !== 0 ? (dx > 0 ? 1 : -1) : player.face;

    sendMove({
        isMoving: true,
        gridX: player.gridX,
        gridY: player.gridY,
        targetGridX: newTargetX,
        targetGridY: newTargetY,
        moveStartTime: timestamp,
        moveSeq: bumpMoveSeq(),
        face: player.face,
        currentView: player.currentView,
        view: player.currentView,
        lastMoveTime: player.lastMoveTime,
    });
    return true;
}

export function updatePlayerMovement(timestamp) {
    if (player.isMoving || isPartyMember()) return;

    if (window.hospitalEntryLock || window.weaponShopEntryLock || window.adventureShopEntryLock
        || window.itemShopEntryLock || window.petShopEntryLock || window.armorShopEntryLock
        || window.groceryShopEntryLock || window.bankShopEntryLock) return;

    if (window.isInWellShop) {
        const down = keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3);
        if (down && typeof window.exitWellShop === 'function') {
            window.exitWellShop();
        }
        return;
    }

    if (window.isInHospital) {
        const down = keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3);
        if (down && typeof window.exitHospital === 'function') {
            window.exitHospital();
        }
        return;
    }

    if (window.isInWeaponShop) {
        const down = keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3);
        if (down && typeof window.exitWeaponShop === 'function') {
            window.exitWeaponShop();
        }
        return;
    }

    if (window.isInMagicShop) {
        const down = keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3);
        if (down && typeof window.exitMagicShop === 'function') {
            window.exitMagicShop();
        }
        return;
    }

    if (window.isInAdventureShop) {
        const down = keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3);
        if (down && typeof window.exitAdventureShop === 'function') {
            window.exitAdventureShop();
        }
        return;
    }

    if (window.isInItemShop) {
        const down = keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3);
        if (down && typeof window.exitItemShop === 'function') {
            window.exitItemShop();
        }
        return;
    }

    if (window.isInPetShop) {
        const down = keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3);
        if (down && typeof window.exitPetShop === 'function') {
            window.exitPetShop();
        }
        return;
    }

    if (window.isInArmorShop) {
        const down = keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3);
        if (down && typeof window.exitArmorShop === 'function') {
            window.exitArmorShop();
        }
        return;
    }

    if (window.isInGroceryShop) {
        const down = keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3);
        if (down && typeof window.exitGroceryShop === 'function') {
            window.exitGroceryShop();
        }
        return;
    }

    if (window.isInBankShop) {
        const down = keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3);
        if (down && typeof window.exitBankShop === 'function') {
            window.exitBankShop();
        }
        return;
    }

    let dx = 0, dy = 0;
    if (keys['ArrowUp'] || keys['KeyW'] || (joyInput.isTouching && joyInput.y < -0.3)) dy = -1;
    else if (keys['ArrowDown'] || keys['KeyS'] || (joyInput.isTouching && joyInput.y > 0.3)) dy = 1;

    if (keys['ArrowLeft'] || keys['KeyA'] || (joyInput.isTouching && joyInput.x < -0.3)) dx = -1;
    else if (keys['ArrowRight'] || keys['KeyD'] || (joyInput.isTouching && joyInput.x > 0.3)) dx = 1;

    if (dx !== 0 || dy !== 0) {
        tryStepMove(dx, dy, timestamp);
    }
}

// 🚀【第二階段】升級「觸發器」：一個能讀懂設計文檔的「情報官」
export function checkEncounter() {
    const mapConfig = window.currentMapConfig;
    if (!mapConfig) return;

    // map011：直接使用 map011Config.startBattle
    if (mapConfig.mapId === 'map011' && typeof mapConfig.startBattle === 'function') {
        const battleData = mapConfig.startBattle();
        if (battleData?.enemies?.length) {
            if (window.myCurrentParty?.leader && window.myCurrentParty.leader !== window.myId) return;
            if (typeof window.startEncounterBattle === 'function') {
                // startEncounterBattle(encounter, tierInfo) — 兩者都傳同樣結構
                window.startEncounterBattle(battleData, battleData);
            }
        }
        return;
    }

    if (mapConfig.mapId !== 'map004' || !mapConfig.encounterTiers) return;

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
        // 3. 遭遇戰：如果是隊長隊伍模式則由後台統一發起，否則直接本地進入戰鬥。
        console.log(`%c✨ 遭遇戰！觸發了 ${tierInfo.rate * 100}% 的機率。`, 'color: #00ffea');
        if (window.myCurrentParty && window.myCurrentParty.leader && window.myCurrentParty.leader !== window.myId) {
            return;
        }
        if (window.myCurrentParty && window.myCurrentParty.leader === window.myId && typeof window.sendPartyEncounter === 'function') {
            window.sendPartyEncounter(tierInfo);
            return;
        }
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(tierInfo);
        }
    }
}

export function interpolatePlayerPosition(timestamp) {
    if (!player.isMoving) return;
    const currentGridSize = window.currentMapConfig.mapId === 'map004' ? 32 : GRID_SIZE;

    const moveDur = player._moveDuration || MOVE_DURATION;
    let prog = Math.min((timestamp - player.moveStartTime) / moveDur, 1);
    
    const newPixelX = (player.gridX * currentGridSize + (currentGridSize / 2)) + (player.targetGridX - player.gridX) * currentGridSize * prog;
    const newPixelY = (player.gridY * currentGridSize + (currentGridSize / 2)) + (player.targetGridY - player.gridY) * currentGridSize * prog;
    player.pixelX = newPixelX;
    player.pixelY = newPixelY;
    player.x = newPixelX;
    player.y = newPixelY;

    if (prog === 1) {
        player.isMoving = false;
        player.lastMoveTime = Date.now(); // 💡 關鍵：移動結束的一瞬間立刻更新時間戳
        player.gridX = player.targetGridX;
        player.gridY = player.targetGridY;
        
        player.positionHistory.unshift([player.gridX, player.gridY]);
        if (player.positionHistory.length > 10) {
            player.positionHistory.pop();
        }

        sendMove({
            isMoving: false,
            gridX: player.gridX,
            gridY: player.gridY,
            face: player.face,
            currentView: player.currentView,
            view: player.currentView,
            lastMoveTime: player.lastMoveTime,
            moveSeq: bumpMoveSeq(),
        });

        const fromParty = player._fromPartyFollow;
        player._fromPartyFollow = false;
        player._moveDuration = MOVE_DURATION;

        if (!fromParty) {
            if (window.TutorialSystem?.isActive?.() && window.TutorialSystem.getStep?.() === 'walk_encounter') {
                window.TutorialSystem.onTutorialMapStep();
            } else {
                checkEncounter();
            }
        }

        if (!fromParty && mapTransitionCallback && window.currentMapConfig && window.currentMapConfig.triggers) {
            const triggers = window.currentMapConfig.triggers;
            for (const trigger of triggers) {
                if (trigger.type === 'teleport' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    mapTransitionCallback(trigger.targetMap, trigger.targetX, trigger.targetY);
                    break;
                }
                if (trigger.type === 'hospital' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    if (!window.isInHospital && !window.hospitalEntryLock && typeof window.startHospitalEntry === 'function') {
                        window.startHospitalEntry(player.gridX, player.gridY);
                    }
                    break;
                }
                if (trigger.type === 'pet_shop' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    if (!window.isInPetShop && !window.petShopEntryLock && typeof window.startPetShopEntry === 'function') {
                        window.startPetShopEntry(player.gridX, player.gridY);
                    }
                    break;
                }
                if (trigger.type === 'armor_shop' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    if (!window.isInArmorShop && !window.armorShopEntryLock && typeof window.startArmorShopEntry === 'function') {
                        window.startArmorShopEntry(player.gridX, player.gridY);
                    }
                    break;
                }
                if (trigger.type === 'weapon_shop' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    if (!window.isInWeaponShop && !window.weaponShopEntryLock && typeof window.startWeaponShopEntry === 'function') {
                        window.startWeaponShopEntry(player.gridX, player.gridY);
                    }
                    break;
                }
                if (trigger.type === 'magic_shop' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    if (!window.isInMagicShop && !window.magicShopEntryLock && typeof window.startMagicShopEntry === 'function') {
                        window.startMagicShopEntry(player.gridX, player.gridY);
                    }
                    break;
                }
                if (trigger.type === 'adventure_shop' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    if (!window.isInAdventureShop && !window.adventureShopEntryLock && typeof window.startAdventureShopEntry === 'function') {
                        window.startAdventureShopEntry(player.gridX, player.gridY);
                    }
                    break;
                }
                if (trigger.type === 'item_shop' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    if (!window.isInItemShop && !window.itemShopEntryLock && typeof window.startItemShopEntry === 'function') {
                        window.startItemShopEntry(player.gridX, player.gridY);
                    }
                    break;
                }
                if (trigger.type === 'grocery_shop' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    if (!window.isInGroceryShop && !window.groceryShopEntryLock && typeof window.startGroceryShopEntry === 'function') {
                        window.startGroceryShopEntry(player.gridX, player.gridY);
                    }
                    break;
                }
                if (trigger.type === 'bank_shop' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    if (!window.isInBankShop && !window.bankShopEntryLock && typeof window.startBankShopEntry === 'function') {
                        window.startBankShopEntry(player.gridX, player.gridY);
                    }
                    break;
                }
                if (trigger.type === 'windmill_shop' && player.gridX === trigger.x && player.gridY === trigger.y) {
                    if (!window.isInWindmillShop && !window.windmillShopEntryLock && typeof window.startWindmillShopEntry === 'function') {
                        window.startWindmillShopEntry(player.gridX, player.gridY);
                    }
                    break;
                }
            }
        }
    }
}
