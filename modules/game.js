import { connectToServer, sendPlayerState, sendBattleStatus, onPlayersUpdated, onPlayerDisconnected, onConnectionLost, onChat, onChatVoice, onPartyEncounterStart, onPvpBattleStart, onPetLadderBattleStart, onPvpError, onPvpNotify, onBattleTimeline, onBattleDecisionOpen, myId, allPlayers, updateRemotePlayers, sendMove, getRemotePlayerInterpolation, getOnlineRosterForDisplay, setConnectionStatusUI } from './network.js';
import * as network from './network.js';
import { renderLoop, captureBattleBackground, isSnapshotMostlyBlank, onPlayerListUpdate, removePlayerSprite, setMap003CloudCanvasVisible } from './rendering.js';
import { initPlayer, player, setMapTransitionCallback, updatePlayerMovement, interpolatePlayerPosition, initInput, checkEncounter, joyInput } from './player.js';
import { initChat, addChatMessage, addVoiceChatMessage, applyChatBubble, applyVoiceChatBubble, resolveVoiceUrl } from './chat.js';
import { initUiFeedback } from './ui_feedback.js';
import { initParty, updatePartyFollow } from './party.js';
import { initGather, resolveBattleBubbleEmoji, setBattleBubbleEmoji, clearBattleBubbleEmoji } from './gather.js';
import { initCraftMode } from './craft_mode.js';
import { initFriends } from './friends.js';
import { initMode7Assets, map006Img } from './mode7.js';
import { map003Config } from '../maps/map003.js';
import { map004Config } from '../maps/map004.js';
import { map011Config } from '../maps/map011.js';
import { skinMap, GRID_SIZE, npcs } from './config.js';
import { heroConfig as cfg } from '../model/player_move.js';
import { GameController } from '../battle/main.js';
import { MonsterDB } from '../battle/MonsterDB.js';
import { resolveBeastKingDeployPets } from '../battle/BattleEngine.js';
import { BattleTransitionEffects } from '../battle/battle_transition_effects.js';
import { initHospital, startHospitalEntry, exitHospital, initWeaponShop, startWeaponShopEntry, exitWeaponShop, initMagicShop, startMagicShopEntry, exitMagicShop, initAdventureShop, startAdventureShopEntry, exitAdventureShop, initWellShop, openWellShop, exitWellShop, initItemShop, startItemShopEntry, exitItemShop, initPetShop, startPetShopEntry, exitPetShop, initArmorShop, startArmorShopEntry, exitArmorShop, initGroceryShop, startGroceryShopEntry, exitGroceryShop, initBankShop, startBankShopEntry, exitBankShop, initWindmillShop, startWindmillShopEntry, exitWindmillShop } from './shop_registry.js';
import { initGuardQuest } from './guard_quest.js';
import { getAdvTitleLabel } from './adventure_rank.js';
import { returnToGameplay, playReloginFadeIn } from './relogin.js';
import { tryStartTutorial } from './tutorial/tutorial_system.js';
import { registerBattleLauncher } from './battle_launcher.js';

function pushBattleChatBubble(playerData, text) {
    if (!window.isBattling || !text) return;
    if (typeof window.__battleChatBubble === 'function') {
        window.__battleChatBubble(playerData, text);
    }
}
import { performJumpto } from './jumpto.js';
import { updateLocationHud } from './hud.js';

window.isBattling = false;
window.isInTrade = false;
window.MonsterDB = MonsterDB;
window.currentMapConfig = map003Config;
window.heroConfig = cfg;
window.sendPlayerState = sendPlayerState;
window.sendBattleStatus = sendBattleStatus; 
window.sendMove = sendMove;

const mapConfigs = {
    "map003": map003Config,
    "map004": map004Config,
    "map011": map011Config,
};

let battleTransitionFx = null;

function cloneCanvas(src) {
    if (!src) return null;
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
}

function hideMapCanvases() {
    const gCanvas = document.getElementById('gCanvas');
    if (gCanvas) gCanvas.style.display = 'none';
    setMap003CloudCanvasVisible(false);
    const map004Renderer = mapConfigs['map004']?.three?.renderer;
    if (map004Renderer?.domElement) map004Renderer.domElement.style.display = 'none';
}

function showBattleTransitionBlack(container) {
    let el = document.getElementById('battle-transition-black');
    if (!el && container) {
        el = document.createElement('div');
        el.id = 'battle-transition-black';
        el.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;background:#07070c;z-index:140;pointer-events:none;';
        container.appendChild(el);
    }
    return el;
}

function removeBattleTransitionBlack() {
    const el = document.getElementById('battle-transition-black');
    if (el) el.remove();
}

export async function forceCleanupBattleUi() {
    const ctrl = window.currentBattleController;
    if (ctrl?.settleBattleSnapshot) {
        try {
            await Promise.race([
                ctrl.settleBattleSnapshot(),
                new Promise(r => setTimeout(r, 3000)),
            ]);
        } catch (e) {
            console.warn('[forceCleanupBattleUi] settle failed', e);
        }
    }

    if (battleTransitionFx) {
        battleTransitionFx.destroy();
        battleTransitionFx = null;
    }
    removeBattleTransitionBlack();

    if (ctrl) {
        ctrl.abortBattleUi?.();
        ctrl.shutdownBattleCanvas?.();
    } else {
        document.getElementById('battle-result-overlay')?.remove();
        const battleCanvas = document.getElementById('battleCanvas');
        if (battleCanvas) battleCanvas.style.display = 'none';
        const menuZone = document.getElementById('battle-menu-zone');
        if (menuZone) menuZone.style.display = 'none';
    }

    window.isBattling = false;
    clearBattleBubbleEmoji();
    sendBattleStatus(false);
    if (window.player) sendPlayerState({ ...window.player, isBattling: false });
    window.currentBattleController = null;
}
window.forceCleanupBattleUi = forceCleanupBattleUi;

function beginBattleAfterTransition(fullTierInfo) {
    removeBattleTransitionBlack();
    hideMapCanvases();

    const battleCanvas = document.getElementById('battleCanvas');
    if (battleCanvas) battleCanvas.style.display = 'block';

    const battle = new GameController('battleCanvas', fullTierInfo);
    window.currentBattleController = battle;
    battle.init();
}

function resolveBattlePet(pet) {
    if (!pet?.monster_id) return null;
    if (Number(pet.hp) <= 0) return null;
    return pet;
}

export async function startBattle(tierInfo) {
    if (window.isBattling) await forceCleanupBattleUi();
    if (typeof window.playSfx === 'function') window.playSfx('encounter_glass');
    const encounter = tierInfo?.tierInfo || tierInfo || {};
    let battleSkills = Array.isArray(window.playerSkills) ? window.playerSkills : [];
    if (!battleSkills.length && player.char_id) {
        try {
            const res = await fetch(`https://molai.mycloudnas.com:3001/get-skills/${player.char_id}`);
            const data = await res.json();
            if (data.success) {
                battleSkills = data.skills || [];
                window.playerSkills = battleSkills;
            }
        } catch (e) { /* ignore */ }
    }
    const partyBattle = tierInfo.partyBattle || false;
    const hasServerUnits = partyBattle && Array.isArray(tierInfo.units) && tierInfo.units.length > 0;
    let deployPets = [];
    if (!partyBattle || !hasServerUnits) {
        const beastKingLevel = Number(battleSkills.find((s) => s.skillKey === 'life_beast_king')?.level || 0);
        if (beastKingLevel > 0 && player.char_id) {
            let formation = player.pet_formation;
            if (!formation) {
                try {
                    const res = await fetch(`https://molai.mycloudnas.com:3001/pet-formation/${player.char_id}`);
                    const data = await res.json();
                    if (data.success) {
                        formation = data.formation;
                        player.pet_formation = formation;
                    }
                } catch (e) { /* ignore */ }
            }
            let ownedPets = null;
            try {
                const res = await fetch(`https://molai.mycloudnas.com:3001/get-pets/${player.char_id}`);
                const data = await res.json();
                if (data.success) ownedPets = data.pets || data;
            } catch (e) { /* ignore */ }
            deployPets = resolveBeastKingDeployPets({
                beastKingLevel,
                formation: formation || {},
                activePet: resolveBattlePet(player.active_pet),
                ownedPets: ownedPets || [],
                inParty: !!partyBattle,
            });
        }
    }
    const fullTierInfo = {
        ...encounter,
        ...tierInfo,
        name: player.name,
        bp: player.bp,
        ele: player.ele || {},
        hp: player.hp,
        mp: player.mp,
        max_hp: player.max_hp,
        max_mp: player.max_mp,
        skin: player.skin_id,
        pet: resolveBattlePet(player.active_pet) || resolveBattlePet(tierInfo?.pet) || resolveBattlePet(encounter?.pet) || null,
        deployPets,
        battle_pos: player.battle_pos,
        skills: battleSkills,
        battleId: tierInfo.battleId || null,
        partyBattle,
        pvpBattle: tierInfo.pvpBattle || false,
        petLadder: tierInfo.petLadder || false,
        partyLeaderId: tierInfo.partyLeaderId || null,
        partyMembers: Array.isArray(tierInfo.partyMembers) ? tierInfo.partyMembers : [],
        monsters: tierInfo.monsters || encounter.monsters,
        quantity: tierInfo.quantity || encounter.quantity,
        level: tierInfo.level || encounter.level,
        rate: tierInfo.rate || encounter.rate,
        enemies: tierInfo.enemies || encounter.enemies,
        units: Array.isArray(tierInfo.units) ? tierInfo.units : [],
        floor5GuardBattle: !!(tierInfo.floor5GuardBattle || encounter.floor5GuardBattle),
        floor10GuardBattle: !!(tierInfo.floor10GuardBattle || encounter.floor10GuardBattle),
        floor15GuardBattle: !!(tierInfo.floor15GuardBattle || encounter.floor15GuardBattle),
        floor20GuardBattle: !!(tierInfo.floor20GuardBattle || encounter.floor20GuardBattle),
        floor25GuardBattle: !!(tierInfo.floor25GuardBattle || encounter.floor25GuardBattle),
        floor30GuardBattle: !!(tierInfo.floor30GuardBattle || encounter.floor30GuardBattle),
        floor35GuardBattle: !!(tierInfo.floor35GuardBattle || encounter.floor35GuardBattle),
        floor40GuardBattle: !!(tierInfo.floor40GuardBattle || encounter.floor40GuardBattle),
        floor45GuardBattle: !!(tierInfo.floor45GuardBattle || encounter.floor45GuardBattle),
        floor50GuardBattle: !!(tierInfo.floor50GuardBattle || encounter.floor50GuardBattle),
        floor55GuardBattle: !!(tierInfo.floor55GuardBattle || encounter.floor55GuardBattle),
        guaranteedPassItemId: tierInfo.guaranteedPassItemId || encounter.guaranteedPassItemId || null,
    };
    
    const snap = await captureBattleBackground();
    if (!snap || isSnapshotMostlyBlank(snap)) {
        console.warn('[battle] 使用空白快照，戰場地面可能無地圖');
    }
    window.battleSceneSnapshot = snap;
    window.battleGroundSnapshot = cloneCanvas(snap);
    const snapshot = cloneCanvas(snap);

    hideMapCanvases();

    setBattleBubbleEmoji(resolveBattleBubbleEmoji(fullTierInfo));
    window.isBattling = true;
    sendBattleStatus(true);
    sendPlayerState({ ...player, isBattling: true });
    if (typeof window.playBattleBGM === 'function') window.playBattleBGM();

    const container = document.getElementById('gameCanvas-container');
    showBattleTransitionBlack(container);

    if (battleTransitionFx) battleTransitionFx.destroy();
    battleTransitionFx = new BattleTransitionEffects(container, 320, 320);
    battleTransitionFx.play('glass', snapshot, () => {
        battleTransitionFx = null;
        beginBattleAfterTransition(fullTierInfo);
    });
}
window.startEncounterBattle = startBattle;
registerBattleLauncher(startBattle);
window.getRemotePlayerInterpolation = getRemotePlayerInterpolation;

window.allSkinAssets = { 0: {}, 1: {}, 2: {}, 3: {} };
function loadAllSkinAssets() {
    if (cfg && cfg.sprites) {
        [0, 1, 2, 3].forEach(sid => {
            const folder = skinMap[sid] || "model/";
            Object.keys(cfg.sprites).forEach(key => { window.allSkinAssets[sid][key] = new Image(); window.allSkinAssets[sid][key].src = folder + cfg.sprites[key]; });
        });
    }
}

const bgm = document.getElementById('bgm');
const bgmSource = document.getElementById('bgm-source');
let previousBgmSrc = null;
let bgmPlayGen = 0;
let bgmDesiredSrc = null;
/** iOS: play() often rejects until a real user gesture; retry on next unlock. */
let bgmNeedsResume = false;
if (bgm) {
    try {
        bgm.setAttribute('playsinline', 'true');
        bgm.setAttribute('webkit-playsinline', 'true');
        bgm.playsInline = true;
    } catch (_) { /* ignore */ }
}

function applyBgmVolumeToElement() {
    if (!bgm) return;
    const vol = typeof window.getBgmVolume === 'function'
        ? window.getBgmVolume()
        : (window.PlayerSettings?.bgm_volume ?? 5);
    const level = Math.max(0, Math.min(10, Number(vol)));
    const safe = Number.isFinite(level) ? level : 5;
    bgm.volume = safe / 10;
}

function getBgmTrackAttr() {
    if (!bgmSource) return '';
    return bgmSource.getAttribute('src') || '';
}

function setBgmSource(musicSrc) {
    if (!bgm || !bgmSource || !musicSrc) return;

    const gen = ++bgmPlayGen;
    bgmDesiredSrc = musicSrc;
    applyBgmVolumeToElement();

    const currentAttr = getBgmTrackAttr();
    const normalizedSrc = new URL(musicSrc, window.location.href).href;
    const sameTrack = currentAttr === musicSrc;
    const isBattleTrack = musicSrc.includes('battle_bgm');
    // Map BGM must not start during battle; battle BGM must still play
    const blockedByBattle = !!window.isBattling && !isBattleTrack;

    const playNow = () => {
        if (gen !== bgmPlayGen) return;
        if (blockedByBattle) return;
        applyBgmVolumeToElement();
        const p = bgm.play();
        if (p && typeof p.then === 'function') {
            p.then(() => { bgmNeedsResume = false; }).catch(() => { bgmNeedsResume = true; });
        } else {
            bgmNeedsResume = !!bgm.paused;
        }
    };

    const waitThenPlay = () => {
        if (gen !== bgmPlayGen) return;
        if (bgm.readyState >= 2) {
            playNow();
            return;
        }
        const onReady = () => {
            if (gen !== bgmPlayGen) return;
            bgm.removeEventListener('canplay', onReady);
            playNow();
        };
        bgm.addEventListener('canplay', onReady);
    };

    if (sameTrack) {
        // Already loading / loaded this track — never call play() while readyState<2
        if (!bgm.paused && bgm.readyState >= 2) return;
        waitThenPlay();
        return;
    }

    // Different track: set src once (setting bgm.src loads; avoid double load()/pause race)
    const onReady = () => {
        if (gen !== bgmPlayGen) return;
        bgm.removeEventListener('canplay', onReady);
        playNow();
    };
    bgm.addEventListener('canplay', onReady);
    bgmSource.setAttribute('src', musicSrc);
    try {
        bgm.src = normalizedSrc;
    } catch (_) {
        bgmSource.src = musicSrc;
        bgm.load();
    }
}

function playBGM(mapId) {
    if (window.isBattling) return;
    let musicSrc = '';
    if (mapId === 'map003') musicSrc = 'music/map003_bgm2.mp3';
    else if (mapId === 'map004') musicSrc = 'music/map004_bgm.mp3';
    if (musicSrc) setBgmSource(musicSrc);
}

function playBattleBGM() {
    const attr = getBgmTrackAttr();
    if (!previousBgmSrc && attr) previousBgmSrc = attr;
    else if (!previousBgmSrc && bgm?.currentSrc) previousBgmSrc = bgm.currentSrc;
    setBgmSource('music/battle_bgm.mp3');
}
function restoreMapBGM() {
    if (previousBgmSrc) {
        const src = previousBgmSrc;
        previousBgmSrc = null;
        if (src.includes('map003') || src.includes('map003_bgm')) setBgmSource('music/map003_bgm2.mp3');
        else if (src.includes('map004') || src.includes('map004_bgm')) setBgmSource('music/map004_bgm.mp3');
        else if (src.includes('battle_bgm')) {
            if (window.currentMapConfig?.mapId) playBGM(window.currentMapConfig.mapId);
        } else if (src.startsWith('music/')) {
            setBgmSource(src);
        } else if (window.currentMapConfig?.mapId) {
            playBGM(window.currentMapConfig.mapId);
        }
    } else if (window.currentMapConfig?.mapId) {
        playBGM(window.currentMapConfig.mapId);
    }
}

function handleMap011Click(px, py) {
    if (!window.currentMapConfig || window.currentMapConfig.mapId !== 'map011') return;
    if (window.isBattling) return;
    const lvl = window.currentMapConfig.currentLevel ?? 1;
    if (lvl < 5) {
        checkEncounter();
    } else {
        const GRID = 32;
        const W = window.innerWidth;
        const H = window.innerHeight;
        const gx = window.player?.gridX ?? 5;
        const gy = window.player?.gridY ?? 5;
        const ox = W / 2 - gx * GRID;
        const oy = H / 2 - gy * GRID;
        const witchX = ox + 50 * GRID;
        const witchY = oy + 50 * GRID;
        const dist = Math.sqrt((px - witchX) ** 2 + (py - witchY) ** 2);
        if (dist < GRID * 1.5) {
            window.currentMapConfig.tryWitchBattle?.();
        }
    }
}

window.playBGM = playBGM;
window.playBattleBGM = playBattleBGM;
window.restoreMapBGM = restoreMapBGM;
window.applyBgmVolumeToElement = applyBgmVolumeToElement;

let mapTransitionInFlight = false;
export function isMapTransitionInFlight() {
    return mapTransitionInFlight;
}

export async function executeMapTransition(targetMapId, targetX, targetY, options = {}) {
    if (mapTransitionInFlight) return;
    const newMapConfig = mapConfigs[targetMapId];
    if (!newMapConfig) return;
    mapTransitionInFlight = true;
    window.__mapTransitionInFlight = true;
    try {
        const fromMapId = player.currentMapId;
        const fromOtherMap = fromMapId !== targetMapId;
        playBGM(targetMapId);
        const gCanvas = document.getElementById('gCanvas');

        if (targetMapId === 'map004') {
            if (gCanvas) {
                gCanvas.style.display = 'none';
                gCanvas.style.pointerEvents = 'none';
            }
        } else {
            if (mapConfigs['map004'].three?.renderer) {
                if (typeof mapConfigs['map004'].refreshRemotePlayersAfterBattle === 'function') {
                    mapConfigs['map004'].refreshRemotePlayersAfterBattle();
                }
                mapConfigs['map004'].three.renderer.domElement.remove();
                mapConfigs['map004'].three.renderer = null;
            }
            if (gCanvas) {
                gCanvas.style.display = 'block';
                gCanvas.style.pointerEvents = 'auto';
            }
        }

        window.currentMapConfig = newMapConfig;
        player.gridX = targetX;
        player.gridY = targetY;
        player.targetGridX = targetX;
        player.targetGridY = targetY;
        const newGridSize = newMapConfig.mapId === 'map004' ? 32 : GRID_SIZE;
        player.pixelX = targetX * newGridSize + (newGridSize / 2);
        player.pixelY = targetY * newGridSize + (newGridSize / 2);
        player.x = player.pixelX;
        player.y = player.pixelY;
        player.isMoving = false;
        player.currentMapId = targetMapId;

        if (targetMapId === 'map004' && window.TutorialSystem?.onEvent) {
            window.TutorialSystem.onEvent('map004_entered');
        }

        if (targetMapId === 'map011') {
            const targetLevel = Number(options.map011Level ?? 1);
            if (gCanvas) {
                gCanvas.style.display = 'none';
                gCanvas.style.pointerEvents = 'none';
            }
            if (typeof newMapConfig.init === 'function') {
                newMapConfig.init(targetLevel);
            }
            if (typeof newMapConfig.onEnter === 'function') {
                const spawn = newMapConfig.onEnter(targetLevel);
                if (spawn) {
                    player.gridX = spawn.spawnX ?? targetX;
                    player.gridY = spawn.spawnY ?? targetY;
                    player.targetGridX = player.gridX;
                    player.targetGridY = player.gridY;
                    player.pixelX = player.gridX * GRID_SIZE + GRID_SIZE / 2;
                    player.pixelY = player.gridY * GRID_SIZE + GRID_SIZE / 2;
                    player.x = player.pixelX;
                    player.y = player.pixelY;
                }
            }
            player.isMoving = false;
            player.currentMapId = 'map011';
            // 設置 map011 點擊處理
            const { setMap011ClickHandler } = await import('../maps/map011.js');
            setMap011ClickHandler((px, py) => handleMap011Click(px, py));
        }

        if (targetMapId === 'map004') {
            const targetLevel = Number(options.map004Level ?? 1);
            const needsLayer = fromOtherMap || Number(newMapConfig.currentLevel ?? 1) !== targetLevel;
            if (needsLayer && typeof newMapConfig.generateLayer === 'function') {
                newMapConfig.generateLayer(targetLevel);
            }
            const needsInit = fromOtherMap || !newMapConfig.three?.renderer;
            if (needsInit && typeof newMapConfig.initThreeJS === 'function') {
                newMapConfig.initThreeJS();
            }

            let seededHistory = null;
            const partySync = options.partyMapSync;
            if (partySync) {
                const { seedMemberTrailHistory } = await import('./party_trail.js');
                seededHistory = seedMemberTrailHistory(targetX, targetY, {
                    gridX: partySync.gridX ?? targetX,
                    gridY: partySync.gridY ?? targetY,
                    positionHistory: partySync.trailHistory?.map((c) => [c[0], c[1]]),
                    lastMoveDx: partySync.lastMoveDx,
                    lastMoveDy: partySync.lastMoveDy,
                }, partySync);
                player.positionHistory = seededHistory;
            } else if (fromOtherMap && typeof newMapConfig.seedLeaderEntryTrail === 'function') {
                const entryDx = options.entryDx ?? (fromMapId === 'map003' ? 1 : 0);
                const entryDy = options.entryDy ?? (fromMapId === 'map003' ? 0 : 1);
                newMapConfig.seedLeaderEntryTrail(targetX, targetY, entryDx, entryDy);
                seededHistory = player.positionHistory;
                delete player.lastMoveDx;
                delete player.lastMoveDy;
            }
            if (typeof newMapConfig.syncLocalPlayerFromGrid === 'function') {
                newMapConfig.syncLocalPlayerFromGrid(targetX, targetY, seededHistory);
            }
            if (typeof newMapConfig.updateVisibleChunks === 'function') {
                newMapConfig.updateVisibleChunks(targetX, targetY);
            }
            // 入圖／jumpto 後即刻重建遠端玩家（唔等下一幀）
            if (typeof newMapConfig.updateRemotePlayers3D === 'function') {
                newMapConfig.updateRemotePlayers3D();
            }
            const map004Renderer = newMapConfig.three?.renderer;
            if (map004Renderer?.domElement) {
                map004Renderer.domElement.style.display = 'block';
            }
        } else if (targetMapId === 'map003') {
            if (!map006Img.src) await initMode7Assets();
        }

        sendPlayerState(player);
        updateLocationHud();
    } finally {
        mapTransitionInFlight = false;
        window.__mapTransitionInFlight = false;
    }
}

window.executeMapTransition = executeMapTransition;
window.performJumpto = performJumpto;
window.updateLocationHud = updateLocationHud;
window.checkEncounter = checkEncounter;

function sendBattleSettleBeacon() {
    if (!window.isBattling) return;
    const ctrl = window.currentBattleController;
    if (!ctrl?.buildSettleSnapshotData || ctrl._battleSnapshotSaved) return;
    const snapshot = ctrl.buildSettleSnapshotData();
    if (!snapshot) return;
    ctrl._battleSnapshotSaved = true;
    const apiBase = 'https://molai.mycloudnas.com:3001';
    try {
        navigator.sendBeacon(
            `${apiBase}/update-battle-result`,
            new Blob([JSON.stringify(snapshot.hero)], { type: 'application/json' }),
        );
        if (snapshot.pet) {
            navigator.sendBeacon(
                `${apiBase}/update-pet-battle-result`,
                new Blob([JSON.stringify(snapshot.pet)], { type: 'application/json' }),
            );
        }
        if (window.player) {
            window.player.hp = snapshot.hero.currentHp;
            window.player.mp = snapshot.hero.currentMp;
            if (snapshot.pet && window.player.active_pet) {
                window.player.active_pet.hp = snapshot.pet.currentHp;
                window.player.active_pet.mp = snapshot.pet.currentMp;
            }
        }
    } catch (e) {
        console.warn('[sendBattleSettleBeacon]', e);
    }
}

let gameInitialized = false;

async function initGame() {
    if (gameInitialized) return;
    gameInitialized = true;
    window.__PIKA_NPCS__ = npcs;
    if (window.PIKA_LANG === 'en' && typeof window.applyEnglishPatch === 'function') {
        window.applyEnglishPatch();
    }
    playReloginFadeIn();
    try {
        const userData = JSON.parse(localStorage.getItem('game_user_data')) || {};
        initPlayer(userData.skin_id ?? 0, userData.char_name || "Hero"); window.player = player;
        if (userData.username) player.username = userData.username;
        const bootCharId = userData.char_id || userData.id;
        if (bootCharId) player.char_id = bootCharId;
        if (bootCharId) {
            try {
                const [abilityData, petsData, skillsData] = await Promise.all([
                    fetch(`https://molai.mycloudnas.com:3001/get-ability/${bootCharId}`).then(res => res.json()),
                    fetch(`https://molai.mycloudnas.com:3001/get-pets/${bootCharId}`).then(res => res.json()),
                    fetch(`https://molai.mycloudnas.com:3001/get-skills/${bootCharId}`).then(res => res.json()).catch(() => ({ success: false })),
                ]);
                if (abilityData.success) {
                    const a = abilityData.ability;
                    player.bp = a.bp;
                    player.ele = a.ele || {};
                    player.battle_pos = a.battle_pos;
                    if (a.level != null) player.level = Number(a.level) || 1;
                    if (a.exp != null) player.exp = Number(a.exp) || 0;
                    if (a.bp_points != null) player.bp_points = Number(a.bp_points) || 0;
                    if (a.rebirth_bp != null) player.rebirth_bp = Math.max(0, Number(a.rebirth_bp) || 0);
                    player.is_adventurer = a.is_adventurer;
                    player.reputation = a.reputation ?? 0;
                    player.show_adv_title = a.show_adv_title;
                    player.adv_rank = a.adv_rank;
                    player.adv_title = getAdvTitleLabel(a);
                }
                if (skillsData.success) window.playerSkills = skillsData.skills || [];
                if (petsData.success && petsData.pets) {
                    const activePet = petsData.pets.find(p => p.is_active);
                    if (activePet) {
                        if (Number(activePet.hp) > 0) {
                            player.active_pet = { ...activePet };
                        } else {
                            player.active_pet = null;
                            const cid = bootCharId;
                            fetch(`https://molai.mycloudnas.com:3001/update-pet-status`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ charId: cid, petId: activePet.pet_id, isActive: false }),
                            }).catch(() => {});
                        }
                    }
                }
            } catch (error) { console.error('Failed to fetch player data:', error); }
        }
        initUiFeedback(); initInput(); initChat(); initParty(); initGather(); initCraftMode(); initFriends(); loadAllSkinAssets(); await initMode7Assets();
        // 亡靈系統: 初始化 HUD 和事件處理
        try { const { initGhostClient } = await import('./ghost_client.js'); initGhostClient(); } catch (e) { console.error('initGhostClient', e); }
        initHospital();
        window.startHospitalEntry = startHospitalEntry;
        window.exitHospital = exitHospital;
        initWeaponShop();
        window.startWeaponShopEntry = startWeaponShopEntry;
        window.exitWeaponShop = exitWeaponShop;
        initMagicShop();
        window.startMagicShopEntry = startMagicShopEntry;
        window.exitMagicShop = exitMagicShop;
        initAdventureShop();
        window.startAdventureShopEntry = startAdventureShopEntry;
        window.exitAdventureShop = exitAdventureShop;
        initWellShop();
        window.openWellShop = openWellShop;
        window.exitWellShop = exitWellShop;
        initItemShop();
        window.startItemShopEntry = startItemShopEntry;
        window.exitItemShop = exitItemShop;
        initPetShop();
        window.startPetShopEntry = startPetShopEntry;
        window.exitPetShop = exitPetShop;
        initArmorShop();
        window.startArmorShopEntry = startArmorShopEntry;
        window.exitArmorShop = exitArmorShop;
        initGroceryShop();
        window.startGroceryShopEntry = startGroceryShopEntry;
        window.exitGroceryShop = exitGroceryShop;
        initBankShop();
        window.startBankShopEntry = startBankShopEntry;
        window.exitBankShop = exitBankShop;
        initWindmillShop();
        window.startWindmillShopEntry = startWindmillShopEntry;
        window.exitWindmillShop = exitWindmillShop;
        initGuardQuest();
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
            onPlayerListUpdate(); updatePlayerListDOM();
            if (window.currentMapConfig?.mapId === 'map004'
                && typeof mapConfigs['map004']?.updateRemotePlayers3D === 'function') {
                mapConfigs['map004'].updateRemotePlayers3D();
            }
        });
        onPlayerDisconnected((clientId) => {
            removePlayerSprite(clientId);
            updatePlayerListDOM();
            if (!window.isBattling) return;
            const party = window.myCurrentParty;
            const ctrl = window.currentBattleController;
            if (ctrl?.pvpBattle) return;
            if (!ctrl?.partyBattle || !party) return;
            if (party.leader === clientId && party.leader !== myId) {
                ctrl.forceFleeFromBattle?.();
            }
        });
        onConnectionLost(() => {
            if (window.isBattling) window.currentBattleController?.forceFleeFromBattle?.();
        });
        onPartyEncounterStart(startBattle);
        onPvpBattleStart((payload) => {
            if (window.ActionSystem) window.ActionSystem._pvpStarting = false;
            window.isBattling = true;
            if (typeof window.setBattleBubbleEmoji === 'function') window.setBattleBubbleEmoji('⚔️');
            sendBattleStatus(true);
            if (window.player) sendPlayerState({ ...window.player, isBattling: true });
            startBattle({ ...payload, pvpBattle: true, partyBattle: true });
        });
        onPetLadderBattleStart((payload) => {
            window.isBattling = true;
            window._petLadderBattleActive = true;
            if (typeof window.setBattleBubbleEmoji === 'function') window.setBattleBubbleEmoji('🗼');
            sendBattleStatus(true);
            if (window.player) sendPlayerState({ ...window.player, isBattling: true });
            startBattle({
                ...payload,
                pvpBattle: true,
                partyBattle: true,
                petLadder: true,
            });
        });
        onPvpError((message) => window.ActionSystem?.onPvpError?.(message));
        onPvpNotify(async (data) => {
            const name = data?.fromName || '玩家';
            const { addSystemChatMessage } = await import('./chat.js');
            const msg = data?.teamPvp
                ? `${name} 向你發起隊伍切磋！`
                : `${name} 向你發起切磋！`;
            addSystemChatMessage(msg);
        });
        onBattleTimeline((payload) => window.currentBattleController?.receiveBattleTimeline(payload));
        onBattleDecisionOpen((payload) => window.currentBattleController?.onBattleDecisionOpen?.(payload));
        if (typeof network.onPartyBattleEnd === 'function') {
            network.onPartyBattleEnd((payload) => window.currentBattleController?.applyBattleEnd(payload));
        } else {
            console.warn('[game] network.onPartyBattleEnd 未匯出，請更新 modules/network.js');
        }
        onChat((playerData, messageText) => {
            if (!playerData || !messageText) return;
            if (playerData.name === '系統' || !playerData.id) {
                if (window._npcGiftPending && messageText.includes('你已成功獲得一隻新的寵物')) {
                    window._npcGiftPending = null;
                    return;
                }
                if (window._npcGiftPending && messageText.includes('無法獲得寵物')) {
                    window._npcGiftPending = null;
                    return;
                }
                addChatMessage(playerData, messageText);
                return;
            }
            applyChatBubble(playerData, messageText);
            pushBattleChatBubble(playerData, messageText);
            if (playerData.id !== myId) addChatMessage(playerData, messageText);
        });
        onChatVoice(async (playerData, audioUrl, durationMs) => {
            if (!playerData || !audioUrl) return;
            if (playerData.id === myId) return;
            const durationSec = durationMs ? durationMs / 1000 : null;
            const resolvedUrl = resolveVoiceUrl(audioUrl);
            applyVoiceChatBubble(playerData, durationSec);
            if (window.isBattling && typeof window.__battleChatBubble === 'function') {
                const label = durationSec ? `🔊 ${durationSec.toFixed(1)} Sec` : '🔊';
                window.__battleChatBubble(playerData, label);
            }
            // Network: show 🔊 only — download+play on tap (no autoplay / no preload).
            addVoiceChatMessage(playerData, resolvedUrl, durationSec, false);
        });
        connectToServer();
        window.addEventListener('pagehide', sendBattleSettleBeacon);
        window.addEventListener('beforeunload', sendBattleSettleBeacon);
        if (typeof network.bindTradeHandlers === 'function') {
            network.bindTradeHandlers({
                onOpen: (data) => window.ActionSystem?.onTradeOpen?.(data),
                onState: (data) => window.ActionSystem?.onTradeState?.(data),
                onComplete: (data) => window.ActionSystem?.onTradeComplete?.(data),
                onCancel: (data) => window.ActionSystem?.onTradeCancel?.(data),
                onError: (data) => window.ActionSystem?.onTradeError?.(data),
            });
        }
        setConnectionStatusUI('connecting');
        applyBgmVolumeToElement();
        if (player.char_id) {
            fetch(`https://molai.mycloudnas.com:3001/player-settings/${player.char_id}`)
                .then((res) => res.json())
                .then((data) => {
                    if (!data?.success || !data.settings) return;
                    window.PlayerSettings = data.settings;
                    if (typeof window.applyAudioVolumesFromSettings === 'function') {
                        window.applyAudioVolumesFromSettings(data.settings);
                    }
                    applyBgmVolumeToElement();
                    if (!window.isBattling && window.currentMapConfig?.mapId) {
                        playBGM(window.currentMapConfig.mapId);
                    }
                })
                .catch((e) => console.warn('[player-settings]', e));
        }
        tryStartTutorial().catch((e) => console.warn('[Tutorial]', e));
        requestAnimationFrame(gameLoop);
    } catch (error) { console.error("Game init failed:", error); setConnectionStatusUI('offline'); requestAnimationFrame(gameLoop); }
}

function initPlayerCounter() {
    const playerCounter = document.getElementById('player-counter');
    const playerListPopup = document.getElementById('player-list-popup');
    const playerListBackdrop = document.getElementById('player-list-backdrop');
    const playerInfo = document.getElementById('player-info');
    if (!playerCounter || !playerListPopup) return;

    let ignoreOutsideCloseUntil = 0;

    const setPopupOpen = (open) => {
        playerListPopup.classList.toggle('visible', open);
        if (playerListBackdrop) playerListBackdrop.classList.toggle('visible', open);
    };

    const togglePopup = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const opening = !playerListPopup.classList.contains('visible');
        if (opening) {
            updatePlayerListDOM();
            ignoreOutsideCloseUntil = Date.now() + 500;
        }
        setPopupOpen(opening);
    };

    playerCounter.addEventListener('pointerup', togglePopup);
    playerListPopup.addEventListener('pointerup', (e) => e.stopPropagation());
    if (playerListBackdrop) {
        playerListBackdrop.addEventListener('pointerup', (e) => {
            e.stopPropagation();
            setPopupOpen(false);
        });
    }

    if (playerInfo) {
        playerInfo.style.touchAction = 'manipulation';
    }

    document.addEventListener('pointerup', (e) => {
        if (Date.now() < ignoreOutsideCloseUntil) return;
        if (playerInfo?.contains(e.target)) return;
        if (playerListBackdrop?.contains(e.target)) return;
        setPopupOpen(false);
    });
}

function updatePlayerListDOM() {
    const playerList = document.getElementById('player-list');
    const playerCounter = document.getElementById('player-counter');
    if (!playerList || !playerCounter) return;

    const { totalCount, myName, others } = getOnlineRosterForDisplay();
    const selfTag = window.PIKA_LANG === 'en' ? 'You' : '我';

    playerCounter.textContent = window.PIKA_LANG === 'en'
        ? `Online Players(${totalCount})`
        : `線上玩家(${totalCount})`;
    playerList.innerHTML = '';

    playerList.innerHTML += `<li>${myName} (${selfTag})</li>`;
    for (const name of others) {
        playerList.innerHTML += `<li>${name}</li>`;
    }
}

let wasBattling = false;
function gameLoop(timestamp) {
    if (window.isBattling) {
        wasBattling = true;
        requestAnimationFrame(gameLoop);
        return;
    }

    if (wasBattling) {
        wasBattling = false;
        const battleCanvas = document.getElementById('battleCanvas');
        if (battleCanvas) battleCanvas.style.display = 'none';

        if (window.currentMapConfig.mapId === 'map004') {
            const map004Renderer = mapConfigs['map004']?.three?.renderer;
            if (map004Renderer?.domElement) map004Renderer.domElement.style.display = 'block';
        } else {
            const gCanvas = document.getElementById('gCanvas');
            if (gCanvas) gCanvas.style.display = 'block';
        }
        
        if(typeof window.restoreMapBGM === 'function') window.restoreMapBGM();
        if (typeof window.resetMap004SafeSteps === 'function') window.resetMap004SafeSteps();
    }

    window.joyStickInputActive = joyInput.isTouching; window.joyInputX = joyInput.x; window.joyInputY = joyInput.y;

    // 👑 最終撥亂反正：請返「數據總管」返嚟，各司其職！
    if (window.currentMapConfig?.mapId === 'map011') {
        updatePlayerMovement(timestamp);
        interpolatePlayerPosition(timestamp);
        updatePartyFollow(timestamp);
        updateRemotePlayers(timestamp);
        // N 鍵：F1-4 遇敵 / F5 與女巫戰鬥
        if (keys['KeyN'] && !window.isBattling) {
            keys['KeyN'] = false;
            const lvl = window.currentMapConfig?.currentLevel ?? 1;
            if (lvl < 5) {
                checkEncounter();
            } else {
                window.currentMapConfig?.tryWitchBattle?.();
            }
        }
        if (typeof window.currentMapConfig.render === 'function') {
            window.currentMapConfig.render(player.gridX, player.gridY);
        }
    } else if (window.currentMapConfig?.mapId !== 'map004') {
        // 2D 地圖及 map011：由主循環全權負責
        updatePlayerMovement(timestamp);
        interpolatePlayerPosition(timestamp);
        updatePartyFollow(timestamp);
        updateRemotePlayers(timestamp);
        renderLoop(timestamp);
        const zoomStep = window.TutorialSystem?.getStep?.();
        if (zoomStep === 'zoom_out' || zoomStep === 'zoom_in') {
            window.TutorialSystem?.checkZoomProgress?.();
        }
    } else {
        // 3D 地圖：主循環負責數據處理，渲染交俾 3D 引擎
        updatePartyFollow(timestamp);
        updateRemotePlayers(timestamp);
    }

    requestAnimationFrame(gameLoop);
}

function unlockAudio() {
    window.__pikaAudioUnlocked = true;
    applyBgmVolumeToElement();
    // Kick SFX unlock first (silent HTML clip) — still inside the gesture stack.
    if (typeof window.unlockSfxAudio === 'function') {
        try { window.unlockSfxAudio(); } catch (_) {}
    }
    // BGM must start synchronously in the gesture call stack (iOS Safari).
    // Do not defer behind AudioContext.resume() promises.
    if (window.isBattling) {
        if (typeof window.playBattleBGM === 'function') window.playBattleBGM();
    } else if (window.currentMapConfig?.mapId) {
        playBGM(window.currentMapConfig.mapId);
    } else if (bgmDesiredSrc) {
        setBgmSource(bgmDesiredSrc);
    } else if (bgmNeedsResume && bgm?.paused && bgm.readyState >= 2) {
        applyBgmVolumeToElement();
        const p = bgm.play();
        if (p && typeof p.then === 'function') {
            p.then(() => { bgmNeedsResume = false; }).catch(() => { bgmNeedsResume = true; });
        }
    }
    // Keep gesture listeners: first unlock often races autoplay / map not ready.
}
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('click', unlockAudio);
window.addEventListener('touchstart', unlockAudio, { passive: true });

window.updateMyPlayerPet = (petInfo) => { if (player) { player.active_pet = petInfo; sendPlayerState(player); } };

window.returnToGameplay = returnToGameplay;
window.returnToLogin = returnToGameplay;
window.logout = returnToGameplay;

export async function bootstrap() {
    if (!window.__PIKA_BUILD_GATE_DONE__) return;
    const cacheV = window.__PIKA_MODULE_CACHE_V__ || window.__PIKA_BUILD__;
    const { preloadShopModules } = await import(`./shop_preload.js?v=${encodeURIComponent(cacheV)}`);
    if (!(await preloadShopModules())) return;
    initGame();
    if (typeof window.__PIKA_startVersionPolling === 'function') {
        window.__PIKA_startVersionPolling();
    }
}