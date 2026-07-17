/**
 * 新手教學主狀態機
 */

import {
    TUTORIAL_SESSION_KEY,
    getStepDialogue,
    getNextStep,
} from './tutorial_steps.js';
import {
    showYesNoPrompt,
    showBanner,
    hideBanner,
    playLines,
    showConfirm,
    showChoice,
    clearSpotlight,
    spotlightElement,
    spotlightCanvasRect,
    spotlightFixedRect,
    showRewardPopup,
    destroyTutorialUI,
    showGestureHint,
    hideGestureHint,
    dismissTutorialDialog,
} from './tutorial_ui.js';
import {
    spawnGuideNearPlayer,
    despawnGuide,
    startMarchEast,
    getGuide,
    spawnGuideOnMap004,
    startGuideWalkSteps,
    startGuideEscort,
    isGuideEscorting,
    findEscortTargetNear,
    TUTORIAL_GUIDE_ID,
} from './tutorial_guide.js';
import { buildTutorialBattleTierInfo } from './tutorial_battle.js';
import { player, snapPlayerToGrid } from '../player.js';
import { onViewportChange } from '../viewport.js';
import {
    getMode7ZoomFactor,
    getMode7ZoomLimits,
    setMode7ZoomFactor,
    npcHitRectViewport,
    guideHitRectViewport,
    findNpcByAction,
} from '../rendering.js';
import { getTrailSlot } from '../party_trail.js';
import { addChatMessage } from '../chat.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const ZOOM_DELTA = 0.03;
const { min: MODE7_MIN_ZOOM, max: MODE7_MAX_ZOOM } = getMode7ZoomLimits();

let active = false;
let currentStep = null;
let classChoice = null;
let bpStartPoints = null;
let bpAddsThisStep = 0;
let tutorialMapSteps = 0;
let cameraBaseline = null;
let dungeonCamPending = false;
let zoomBaseline = null;
let zoomCompletePending = false;
let waterGoldGranted = false;
let sealBallGranted = false;
let stepUiBusy = false;
let pendingStepId = null;
let escortArrived = false;
let hospitalHpDone = false;
let hospitalPetDone = false;
let waterBuyCount = 0;
let weaponTutorialPhase = 'main';
let waterTutorialPhase = 'browse';
let skillTutorialPhase = 'main';
let questTutorialPhase = 'menu';

const ESCORT_RESET_STEPS = [
    'buy_water', 'guard_north', 'guard_east', 'guard_south',
    'learn_skill', 'adventure_quest',
];

const BATTLE_TUTORIAL_STEPS = ['battle_start', 'battle_attack', 'battle_item'];

let battleWinLevelReady = false;
let battleWonHandling = false;

const ESCORT_TARGETS = {
    hospital: { x: 6, y: 22 },
    sell_mark: { x: 14, y: 22 },
    buy_water: { x: 34, y: 22 },
    guard_north: { x: 26, y: 2 },
    guard_east: { x: 48, y: 24 },
    guard_south: { x: 1, y: 47 },
    learn_skill_warrior: { x: 14, y: 22 },
    learn_skill_mage: { x: 6, y: 31 },
    learn_skill_exit: { x: 40, y: 22 },
    adventure_quest: { x: 40, y: 22 },
    adventure_escort_exit: { x: 31, y: 13 },
};

const GUARD_STEP_KEYS = {
    guard_north: 'guard_north',
    guard_east: 'guard_east',
    guard_south: 'guard_south',
};

function spotlightNpc(npc) {
    if (!npc) return;
    spotlightFixedRect(() => npcHitRectViewport(npc));
}

function spotlightGuideNpc() {
    const g = getGuide();
    if (!g) return;
    spotlightFixedRect(() => guideHitRectViewport(g));
}

function spotlightWellNpc() {
    spotlightNpc(findNpcByAction('well_shop'));
}

function getCharId() {
    return player.char_id || JSON.parse(localStorage.getItem('game_user_data') || '{}').char_id;
}

function getUsername() {
    return player.username || JSON.parse(localStorage.getItem('game_user_data') || '{}').username;
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function isBattleUiGone() {
    const bcvs = document.getElementById('battleCanvas');
    const result = document.getElementById('battle-result-overlay');
    const menuZone = document.getElementById('battle-menu-zone');
    const bcvsHidden = !bcvs || bcvs.style.display === 'none';
    const noResult = !result;
    const menuHidden = !menuZone || menuZone.style.display === 'none';
    return bcvsHidden && noResult && menuHidden;
}

async function fetchPlayerLevelBp() {
    const charId = getCharId();
    if (!charId) {
        return {
            level: Number(window.player?.level ?? 1),
            bp_points: Number(window.player?.bp_points ?? 0),
        };
    }
    try {
        const res = await fetch(`${API_BASE}/get-ability/${charId}`);
        const data = await res.json();
        if (data.success && data.ability) {
            if (window.player) {
                if (data.ability.level != null) window.player.level = data.ability.level;
                if (data.ability.bp_points != null) window.player.bp_points = data.ability.bp_points;
            }
            return {
                level: Number(data.ability.level ?? 1),
                bp_points: Number(data.ability.bp_points ?? 0),
            };
        }
    } catch { /* ignore */ }
    return {
        level: Number(window.player?.level ?? 1),
        bp_points: Number(window.player?.bp_points ?? 0),
    };
}

async function waitForBattleTeardown() {
    const deadline = Date.now() + 8000;
    let passCount = 0;
    while (Date.now() < deadline) {
        if (!window.isBattling && !window.currentBattleController && isBattleUiGone()) {
            passCount += 1;
            if (passCount >= 2) {
                await sleep(400);
                if (!window.isBattling && isBattleUiGone()) return true;
            }
        } else {
            passCount = 0;
        }
        await sleep(100);
    }
    return !window.isBattling && isBattleUiGone();
}

async function waitForLevel2Ready() {
    if (Number(window.player?.level ?? 1) >= 2) return true;
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
        if (Number(window.player?.level ?? 1) >= 2) return true;
        const { level } = await fetchPlayerLevelBp();
        if (level >= 2) return true;
        await sleep(150);
    }
    return Number(window.player?.level ?? 1) >= 2;
}

function buildBattleWinDialogue() {
    if (!battleWinLevelReady) return null;
    const base = getStepDialogue('battle_win');
    if (!base) return null;
    const lines = [...(base.level2Lines || [])];
    if (!lines.length) return null;
    return { ...base, lines };
}

function applyBattleWonPayload(payload) {
    if (!payload || !window.player) return;
    if (payload.newLevel != null) window.player.level = payload.newLevel;
    if (payload.newBpPoints != null) window.player.bp_points = payload.newBpPoints;
}

async function handleBattleWonTutorial(payload) {
    if (battleWonHandling) return;
    battleWonHandling = true;
    try {
        dismissTutorialDialog();
        hideBanner();
        applyBattleWonPayload(payload);
        await waitForBattleTeardown();
        battleWinLevelReady = await waitForLevel2Ready();
        if (!battleWinLevelReady) return;
        await waitForBattleTeardown();
        await goToStep('battle_win');
    } finally {
        battleWonHandling = false;
    }
}

function saveSession() {
    try {
        sessionStorage.setItem(TUTORIAL_SESSION_KEY, JSON.stringify({
            active: true,
            step: currentStep,
            classChoice,
            bpStartPoints,
            bpAddsThisStep,
            tutorialMapSteps,
            waterGoldGranted,
            sealBallGranted,
            escortArrived,
            hospitalHpDone,
            hospitalPetDone,
            waterBuyCount,
            weaponTutorialPhase,
            waterTutorialPhase,
            skillTutorialPhase,
            questTutorialPhase,
        }));
    } catch (_) { /* ignore */ }
}

function loadSession() {
    try {
        const raw = sessionStorage.getItem(TUTORIAL_SESSION_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function clearSession() {
    sessionStorage.removeItem(TUTORIAL_SESSION_KEY);
}

function captureCameraBaseline() {
    const t = window.currentMapConfig?.three;
    if (!t) return null;
    return {
        angleX: t.cameraAngleX ?? 0,
        angleY: t.cameraAngleY ?? 0.8,
        distance: t.cameraDistance ?? 6.5,
    };
}

function patchDeployPetSpotlight() {
    const btn = document.querySelector('.pet-actions button:not([disabled])');
    if (btn) btn.classList.add('tutorial-pet-deploy-btn');
}

export function refreshDeployPetSpotlight() {
    if (currentStep !== 'deploy_pet') return;
    const overlay = document.getElementById('book-overlay');
    if (!overlay || overlay.style.display === 'none') {
        spotlightElement('#shortcut-book-btn');
        return;
    }
    if (document.getElementById('book-menu-pets')) {
        spotlightElement('#book-menu-pets');
        return;
    }
    patchDeployPetSpotlight();
    if (document.querySelector('.tutorial-pet-deploy-btn')) {
        spotlightElement('.tutorial-pet-deploy-btn');
    }
}

function captureZoomBaseline(stepId) {
    let z = getMode7ZoomFactor();
    if (stepId === 'zoom_in' && z <= MODE7_MIN_ZOOM + 0.05) {
        setMode7ZoomFactor(Math.min(MODE7_MAX_ZOOM, Math.max(1.0, z + ZOOM_DELTA + 0.1)));
        z = getMode7ZoomFactor();
    }
    zoomBaseline = z;
}

function setupStepHints(stepId) {
    if (stepId === 'zoom_out') {
        zoomCompletePending = false;
        captureZoomBaseline(stepId);
        showGestureHint('🔍 滾輪向下 / 雙指 pinch 合埋 ＝ 縮細畫面', '試下縮細少少就得');
        updateZoomTutorialBanner(getMode7ZoomFactor());
    } else if (stepId === 'zoom_in') {
        zoomCompletePending = false;
        captureZoomBaseline(stepId);
        showGestureHint('🔍 滾輪向上 / 雙指 pinch 分開 ＝ 放大畫面', '試下放大少少就得');
        updateZoomTutorialBanner(getMode7ZoomFactor());
    } else if (stepId === 'dungeon_rotate') {
        cameraBaseline = captureCameraBaseline();
        dungeonCamPending = false;
        const pcHint = '滑鼠左鍵按住拖曳 ＝ 轉鏡頭';
        const touchHint = '👆 單指按住拖曳 ＝ 轉鏡頭';
        showGestureHint(window.matchMedia('(pointer: fine)').matches ? pcHint : touchHint);
        setTimeout(() => {
            const cam = captureCameraBaseline();
            if (cam && currentStep === 'dungeon_rotate') onDungeonCameraChange(cam);
        }, 500);
    } else if (stepId === 'dungeon_zoom') {
        cameraBaseline = captureCameraBaseline();
        dungeonCamPending = false;
        showGestureHint('🔍 滾輪 或 雙指 pinch ＝ 放大／縮細');
        setTimeout(() => {
            const cam = captureCameraBaseline();
            if (cam && currentStep === 'dungeon_zoom') onDungeonCameraChange(cam);
        }, 500);
    } else if (['zoom_done', 'party_exp_talk', 'open_action', 'dungeon_tip'].includes(stepId)) {
        hideGestureHint();
    }
}

function updateZoomTutorialBanner(z) {
    if (zoomBaseline == null) return;
    if (currentStep === 'zoom_out') {
        if (isZoomOutComplete(z)) return;
        const delta = z - zoomBaseline;
        if (delta < 0.02) showBanner('⬇️ 滾輪向下 / pinch 合埋 → 縮細畫面');
        else showBanner('⬇️ 差少少！再縮細啲');
    } else if (currentStep === 'zoom_in') {
        if (isZoomInComplete(z)) return;
        const delta = z - zoomBaseline;
        if (delta > -0.02) showBanner('⬆️ 滾輪向上 / pinch 分開 → 放大畫面');
        else showBanner('⬆️ 差少少！再放大啲');
    }
}

function startWalkEncounterDemo() {
    window.myCurrentParty = null;
    player.disablePetStroll = true;
    spawnGuideOnMap004();
    startGuideWalkSteps(2, 0, 1, () => {
        despawnGuide();
        tutorialMapSteps = 0;
        saveSession();
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(buildTutorialBattleTierInfo());
        }
        goToStep('battle_start').then(() => advanceStep());
    });
}

function seedMemberTrailHistory() {
    const guide = getGuide();
    if (!guide) return;
    const slot = getTrailSlot(guide, 1);
    if (slot) snapPlayerToGrid(slot.x, slot.y);
}

function ensureEscortGuide() {
    if (!getGuide()) spawnGuideNearPlayer();
    setupTutorialParty();
    seedMemberTrailHistory();
}

function getLearnSkillEscortKey() {
    return classChoice === 'mage' ? 'learn_skill_mage' : 'learn_skill_warrior';
}

function getSkillTutorialTargetKey() {
    return classChoice === 'mage' ? 'ml_v2_magic_wind' : 'ml_v2_combo';
}

function startStepEscort(stepId, onArrive) {
    const raw = ESCORT_TARGETS[stepId];
    if (!raw || window.currentMapConfig?.mapId !== 'map003') {
        escortArrived = true;
        onArrive?.();
        return;
    }
    const target = findEscortTargetNear(raw.x, raw.y);
    escortArrived = false;
    ensureEscortGuide();
    let bannerDlg = getStepDialogue(stepId);
    if (!bannerDlg && stepId.startsWith('learn_skill_')) {
        bannerDlg = getStepDialogue(`learn_skill_${classChoice || 'warrior'}`);
    }
    showBanner(bannerDlg?.banner || '跟緊解說員');
    startGuideEscort(target.x, target.y, () => {
        escortArrived = true;
        saveSession();
        onArrive?.();
    });
}

export function refreshSpotlight() {
    if (!active || !currentStep) return;
    if (currentStep === 'click_chief') {
        spotlightNpc(findNpcByAction('village_chief_gift'));
        return;
    }
    if (currentStep === 'click_guide') {
        spotlightGuideNpc();
        return;
    }
    if (currentStep === 'battle_win') {
        spotlightElement('#shortcut-book-btn');
        return;
    }
    if (currentStep === 'logout_town') {
        ensureBookMainMenuForLogout();
        const overlay = document.getElementById('book-overlay');
        if (!overlay || overlay.style.display === 'none') {
            spotlightElement('#shortcut-book-btn');
            return;
        }
        spotlightElement('#book-menu-logout');
        return;
    }
    if (currentStep === 'add_bp') {
        const overlay = document.getElementById('book-overlay');
        if (!overlay || overlay.style.display === 'none') {
            spotlightElement('#shortcut-book-btn');
            return;
        }
        const bpPanel = document.getElementById('book-bp-add-panel');
        if (bpPanel) {
            spotlightElement('#book-bp-add-panel');
            return;
        }
        if (document.getElementById('book-menu-status')) {
            spotlightElement('#book-menu-status');
            return;
        }
    }
    if (currentStep === 'deploy_pet') {
        refreshDeployPetSpotlight();
        return;
    }
    if (currentStep === 'sell_mark' && window.isInWeaponShop) {
        refreshWeaponShopSpotlight();
        return;
    }
    if (currentStep === 'buy_water' && window.isInWellShop) {
        refreshWellShopSpotlight();
        return;
    }
    if (currentStep === 'learn_skill' && (window.isInWeaponShop || window.isInMagicShop)) {
        refreshSkillShopSpotlight();
        return;
    }
    if (currentStep === 'adventure_quest' && window.isInAdventureShop) {
        refreshAdventureShopSpotlight();
        return;
    }
    if (currentStep === 'buy_water' && escortArrived && !window.isInWellShop) {
        spotlightWellNpc();
        return;
    }
    const guardQuestKey = GUARD_STEP_KEYS[currentStep];
    if (guardQuestKey && escortArrived) {
        const confirm = document.getElementById('guardQuestYes');
        if (confirm && document.getElementById('guardQuestConfirm')?.style.display !== 'none') {
            spotlightElement('#guardQuestYes');
        } else {
            spotlightNpc(findNpcByAction('guard_water', guardQuestKey));
        }
        return;
    }
    if (currentStep === 'learn_skill' && !escortArrived) {
        return;
    }
    if (currentStep === 'adventure_quest' && !escortArrived) {
        return;
    }
    let dlg = getStepDialogue(currentStep);
    if (currentStep === 'learn_skill' && classChoice) {
        dlg = getStepDialogue(`learn_skill_${classChoice}`) || dlg;
    }
    if (dlg?.spotlight) spotlightElement(dlg.spotlight);
}

export function refreshWeaponShopSpotlight() {
    if (currentStep !== 'sell_mark') return;
    const canvas = document.getElementById('weaponShopCanvas');
    if (!canvas) return;
    if (weaponTutorialPhase === 'main') {
        const fn = window.__weaponShopTutorialSellBtnRect;
        if (typeof fn === 'function') {
            spotlightCanvasRect(canvas, () => fn());
        }
    } else if (weaponTutorialPhase === 'sell') {
        const fn = window.__weaponShopTutorialMarkRect;
        if (typeof fn === 'function') {
            spotlightCanvasRect(canvas, () => fn());
        }
    } else if (weaponTutorialPhase === 'detail') {
        const fn = window.__weaponShopTutorialSellDetailRect;
        if (typeof fn === 'function') {
            spotlightCanvasRect(canvas, () => fn());
        }
    } else if (weaponTutorialPhase === 'confirm') {
        const fn = window.__weaponShopTutorialConfirmRect;
        if (typeof fn === 'function') {
            spotlightCanvasRect(canvas, () => fn());
        }
    }
}

export function refreshWellShopSpotlight() {
    if (currentStep !== 'buy_water') return;
    const canvas = document.getElementById('wellShopCanvas');
    if (!canvas) return;
    if (waterTutorialPhase === 'browse') {
        const fn = window.__wellShopTutorialBuyRowRect;
        if (typeof fn === 'function') {
            const r = fn();
            if (r) spotlightCanvasRect(canvas, () => r);
        }
    } else if (waterTutorialPhase === 'detail') {
        const detailFn = window.__wellShopTutorialDetailPrimaryRect;
        if (typeof detailFn === 'function') {
            const dr = detailFn();
            if (dr) spotlightCanvasRect(canvas, () => dr);
        }
    } else if (waterTutorialPhase === 'qty') {
        const fn = window.__wellShopTutorialQtyRects;
        if (typeof fn === 'function') {
            const r = fn();
            if (r?.plus) spotlightCanvasRect(canvas, () => r.plus);
        }
    } else if (waterTutorialPhase === 'confirm') {
        const fn = window.__wellShopTutorialConfirmRect;
        if (typeof fn === 'function') {
            const r = fn();
            if (r) spotlightCanvasRect(canvas, () => r);
        }
    }
}

export function refreshSkillShopSpotlight() {
    if (currentStep !== 'learn_skill') return;
    const isMage = classChoice === 'mage';
    const canvasId = isMage ? 'magicShopCanvas' : 'weaponShopCanvas';
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const prefix = isMage ? '__magicShopTutorial' : '__weaponShopTutorial';
    if (skillTutorialPhase === 'main') {
        const fn = window[`${prefix}SkillMenuRect`];
        if (typeof fn === 'function') {
            spotlightCanvasRect(canvas, () => fn());
        }
    } else if (skillTutorialPhase === 'pick') {
        const fn = window[`${prefix}SkillRowRect`];
        if (typeof fn === 'function') {
            spotlightCanvasRect(canvas, () => fn(getSkillTutorialTargetKey()));
        }
    } else if (skillTutorialPhase === 'detail') {
        const fn = window[`${prefix}SkillDetailLearnRect`];
        if (typeof fn === 'function') {
            spotlightCanvasRect(canvas, () => fn());
        }
    } else if (skillTutorialPhase === 'learn1' || skillTutorialPhase === 'confirm') {
        const step = skillTutorialPhase === 'learn1' ? 1 : 2;
        const fn = window[`${prefix}LearnConfirmRect`];
        if (typeof fn === 'function') {
            spotlightCanvasRect(canvas, () => fn(step));
        }
    }
}

export function refreshAdventureShopSpotlight() {
    if (currentStep !== 'adventure_quest') return;
    if (questTutorialPhase === 'menu') {
        const canvas = document.getElementById('adventureShopCanvas');
        if (!canvas) return;
        const fn = window.__adventureShopTutorialQuestMenuRect;
        if (typeof fn === 'function') {
            const r = fn();
            if (r) spotlightCanvasRect(canvas, () => r);
        }
    } else if (questTutorialPhase === 'register') {
        const canvas = document.getElementById('adventureShopCanvas');
        if (!canvas) return;
        const fn = window.__adventureQuestRegisterYesRect;
        if (typeof fn === 'function') {
            const r = fn();
            if (r) spotlightCanvasRect(canvas, () => r);
        }
    }
}

export function onHospitalEnter() {
    if (!active || currentStep !== 'hospital') return;
    const canvas = document.getElementById('hospitalCanvas');
    if (!canvas) return;
    const fn = window.__hospitalTutorialHealRects;
    if (typeof fn !== 'function') return;
    const rects = fn();
    if (!rects?.hp) return;
    spotlightCanvasRect(canvas, () => rects.hp);
    setTimeout(() => {
        if (currentStep === 'hospital' && !hospitalHpDone) {
            spotlightCanvasRect(canvas, () => rects.hp);
        }
    }, 100);
}

function onEscortArrived(stepId) {
    if (stepId === 'hospital') {
        enterTutorialHospital();
    } else if (stepId === 'sell_mark') {
        enterTutorialWeaponShop();
    } else if (stepId === 'buy_water') {
        enterTutorialWellNpc();
    } else if (stepId === 'learn_skill_warrior' || stepId === 'learn_skill_mage') {
        enterTutorialSkillShop();
    } else if (stepId === 'adventure_quest') {
        enterTutorialAdventureShop();
    } else if (GUARD_STEP_KEYS[stepId]) {
        showBanner(getStepDialogue(stepId)?.banner || '點守衛送水');
        refreshSpotlight();
    }
}

async function waitShopExitAnimation() {
    await new Promise((r) => setTimeout(r, 900));
}

async function handleSkillLearnedTutorial() {
    skillTutorialPhase = 'main';
    saveSession();
    clearSpotlight();
    hideBanner();
    if (classChoice === 'mage') {
        window.exitMagicShop?.();
    } else {
        window.exitWeaponShop?.();
    }
    await waitShopExitAnimation();
    clearSpotlight();
    escortArrived = false;
    ensureEscortGuide();
    showBanner('跟解說員去冒險者旅館');
    startStepEscort('learn_skill_exit', () => advanceStep());
}

async function finishAdventureQuestTutorial() {
    questTutorialPhase = 'menu';
    saveSession();
    clearSpotlight();
    hideBanner();
    window.exitAdventureShop?.();
    await waitShopExitAnimation();
    clearSpotlight();
    escortArrived = false;
    ensureEscortGuide();
    showBanner('跟解說員去寵物店');
    startStepEscort('adventure_escort_exit', () => advanceStep());
}

function ensureBookMainMenuForTutorial() {
    const overlay = document.getElementById('book-overlay');
    if (!overlay || overlay.style.display === 'none') return;
    if (document.getElementById('book-menu-pets')) return;
    window.BookSystem?.renderMainMenu?.();
}

function ensureBookMainMenuForLogout() {
    const overlay = document.getElementById('book-overlay');
    if (!overlay || overlay.style.display === 'none') return;
    if (document.getElementById('book-menu-logout')) return;
    if (document.getElementById('book-bp-add-panel') || document.querySelector('#book-overlay .tab-box')) {
        window.BookSystem?.renderMainMenu?.();
    }
}

function enterTutorialHospital() {
    despawnGuide();
    window.myCurrentParty = null;
    snapPlayerToGrid(7, 22);
    if (!window.isInHospital && !window.hospitalEntryLock && typeof window.startHospitalEntry === 'function') {
        window.startHospitalEntry(7, 22);
    }
}

function enterTutorialWeaponShop() {
    despawnGuide();
    window.myCurrentParty = null;
    weaponTutorialPhase = 'main';
    saveSession();
    snapPlayerToGrid(14, 22);
    if (!window.isInWeaponShop && !window.weaponShopEntryLock && typeof window.startWeaponShopEntry === 'function') {
        window.startWeaponShopEntry(14, 22);
    }
}

function enterTutorialWellNpc() {
    despawnGuide();
    window.myCurrentParty = null;
    waterTutorialPhase = 'browse';
    saveSession();
    snapPlayerToGrid(33, 22);
    showBanner('💧 買 3 支井水 → 撳購買 → 選數量 3 → 確認');
    refreshSpotlight();
}

function enterTutorialSkillShop() {
    despawnGuide();
    window.myCurrentParty = null;
    skillTutorialPhase = 'main';
    saveSession();
    const dlg = getStepDialogue(`learn_skill_${classChoice || 'warrior'}`);
    if (dlg?.banner) showBanner(dlg.banner);
    if (classChoice === 'mage') {
        snapPlayerToGrid(6, 31);
        if (!window.isInMagicShop && !window.magicShopEntryLock && typeof window.startMagicShopEntry === 'function') {
            window.startMagicShopEntry(6, 31);
        }
    } else {
        snapPlayerToGrid(14, 22);
        if (!window.isInWeaponShop && !window.weaponShopEntryLock && typeof window.startWeaponShopEntry === 'function') {
            window.startWeaponShopEntry(14, 22);
        }
    }
}

function enterTutorialAdventureShop() {
    despawnGuide();
    window.myCurrentParty = null;
    questTutorialPhase = 'menu';
    saveSession();
    snapPlayerToGrid(40, 22);
    showBanner(getStepDialogue('adventure_quest')?.banner || '跟解說員去冒險者旅館 → 討伐任務');
    if (!window.isInAdventureShop && !window.adventureShopEntryLock && typeof window.startAdventureShopEntry === 'function') {
        window.startAdventureShopEntry(40, 22);
    }
}

async function initAddBpStep() {
    if (bpStartPoints == null) bpAddsThisStep = 0;
    const charId = getCharId();
    if (charId) {
        try {
            const res = await fetch(`${API_BASE}/get-ability/${charId}`);
            const data = await res.json();
            if (data.success) {
                bpStartPoints = data.ability?.bp_points ?? 0;
                saveSession();
                if (Number(data.ability?.bp_points) === 0 && bpAddsThisStep > 0) {
                    onTutorialEvent('bp_done');
                    return;
                }
            }
        } catch { /* ignore */ }
    }
    refreshSpotlight();
}

function tryCompleteAddBp(remainingAfter) {
    if (!active || currentStep !== 'add_bp') return;
    if (Number(remainingAfter) === 0) {
        onTutorialEvent('bp_done');
    }
}

export function noteBpPointAdded(remainingAfter) {
    if (!active || currentStep !== 'add_bp') return;
    bpAddsThisStep += 1;
    saveSession();
    tryCompleteAddBp(remainingAfter);
}

export function checkAddBpComplete(remainingPoints) {
    if (!active || currentStep !== 'add_bp') return;
    if (Number(remainingPoints) !== 0) return;
    if (bpAddsThisStep > 0 || (bpStartPoints ?? 0) > 0) {
        onTutorialEvent('bp_done');
    }
}

async function handleMarkSoldTutorial() {
    weaponTutorialPhase = 'main';
    saveSession();
    clearSpotlight();
    if (window.isInWeaponShop && typeof window.exitWeaponShop === 'function') {
        window.exitWeaponShop();
        await new Promise((r) => setTimeout(r, 900));
    }
    clearSpotlight();
    escortArrived = false;
    await goToStep('water_intro');
}

function migrateSessionStep(step) {
    if (step === 'dungeon_camera') return 'dungeon_rotate';
    if (step === 'battle_position') return 'battle_attack';
    return step;
}

function isAutoStep(stepId) {
    return ['after_chief', 'equip_tip', 'zoom_done', 'party_formed', 'enter_map004', 'dungeon_tip', 'battle_start', 'reward_ring'].includes(stepId);
}

async function runStepUI(stepId) {
    stepUiBusy = true;
    let dlg = getStepDialogue(stepId);
    if (stepId === 'learn_skill' && classChoice) {
        dlg = getStepDialogue(`learn_skill_${classChoice}`) || dlg;
    }
    clearSpotlight();
    try {
        if (stepId === 'zoom_done') {
            void goToStep('party_exp_talk');
            return;
        }
        if (stepId === 'open_pets') {
            ensureBookMainMenuForTutorial();
        }
        if (stepId === 'choose_class' && dlg) {
            classChoice = await showChoice(dlg);
            saveSession();
            await advanceStep();
            return;
        }
        const zoomHintEarly = stepId === 'zoom_out' || stepId === 'zoom_in';
        if (zoomHintEarly) setupStepHints(stepId);
        if (stepId === 'battle_win') {
            if (!await waitForBattleTeardown()) return;
            if (Number(window.player?.level ?? 1) < 2) {
                battleWinLevelReady = await waitForLevel2Ready();
            } else {
                battleWinLevelReady = true;
            }
            if (!battleWinLevelReady) return;
            dlg = buildBattleWinDialogue();
            if (!dlg?.lines?.length) return;
            if (dlg.confirmLabel) {
                await showConfirm({ lines: dlg.lines, confirmLabel: dlg.confirmLabel });
            } else {
                await playLines(dlg.lines);
            }
        } else if (dlg?.lines?.length) {
            if (dlg.confirmLabel) {
                await showConfirm({ lines: dlg.lines, confirmLabel: dlg.confirmLabel });
            } else {
                await playLines(dlg.lines);
            }
        }
        if (dlg?.tip) await playLines([dlg.tip], { lineDelay: 1800 });
        if (dlg?.banner) showBanner(dlg.banner);
        if (stepId === 'join_party_mode') {
            if (!document.getElementById('action-overlay')?.classList.contains('active')) {
                window.ActionSystem?.open?.();
            }
            if (dlg?.spotlight) spotlightElement(dlg.spotlight);
        }
        if (stepId === 'deploy_pet') {
            refreshDeployPetSpotlight();
        } else if (dlg?.spotlight && stepId !== 'join_party_mode'
            && !['battle_win', 'add_bp', 'logout_town', 'deploy_pet', 'click_chief', 'click_guide'].includes(stepId)) {
            spotlightElement(dlg.spotlight);
        }
        if (stepId === 'open_pets') refreshSpotlight();
        if (stepId === 'click_chief' || stepId === 'click_guide') refreshSpotlight();
        if (!zoomHintEarly) setupStepHints(stepId);

        if (stepId === 'spawn_guide') spawnGuideNearPlayer();
        if (stepId === 'party_formed') {
            setupTutorialParty();
            await grantTutorialSealBall();
        }
        if (stepId === 'follow_east') startFollowEast();
        if (stepId === 'walk_encounter') startWalkEncounterDemo();
        if (stepId === 'battle_item') {
            showBanner(getStepDialogue('battle_item')?.banner || '按「物品」→ 封印球 → 點敵人');
        }
        if (stepId === 'water_intro') {
            await grantTutorialGold();
            await advanceStep();
            return;
        }
        if (stepId === 'hospital') {
            if (!escortArrived) {
                hospitalHpDone = false;
                hospitalPetDone = false;
                startStepEscort('hospital', () => onEscortArrived('hospital'));
            } else {
                onEscortArrived('hospital');
            }
        }
        if (stepId === 'sell_mark') {
            if (!escortArrived) {
                weaponTutorialPhase = 'main';
                startStepEscort('sell_mark', () => onEscortArrived('sell_mark'));
            } else {
                onEscortArrived('sell_mark');
            }
        }
        if (stepId === 'buy_water') {
            if (!escortArrived) {
                startStepEscort('buy_water', () => onEscortArrived('buy_water'));
            } else {
                onEscortArrived('buy_water');
            }
        }
        if (stepId === 'guard_north' || stepId === 'guard_east' || stepId === 'guard_south') {
            if (!escortArrived) {
                startStepEscort(stepId, () => onEscortArrived(stepId));
            } else {
                onEscortArrived(stepId);
            }
        }
        if (stepId === 'learn_skill') {
            if (!escortArrived) {
                startStepEscort(getLearnSkillEscortKey(), () => onEscortArrived(getLearnSkillEscortKey()));
            } else {
                onEscortArrived(getLearnSkillEscortKey());
            }
        }
        if (stepId === 'adventure_quest') {
            if (!escortArrived) {
                startStepEscort('adventure_quest', () => onEscortArrived('adventure_quest'));
            } else {
                onEscortArrived('adventure_quest');
            }
        }
        if (stepId === 'logout_town') {
            ensureBookMainMenuForLogout();
            refreshSpotlight();
        }
        if (stepId === 'add_bp') {
            await initAddBpStep();
        }
        if (stepId === 'battle_win') {
            showBanner('📜 按左下角 Book 加 BP');
            spotlightElement('#shortcut-book-btn');
            return;
        }
        if (stepId === 'reward_ring') await completeTutorial();
        if (stepId === 'complete') {
            hideBanner();
            clearSpotlight();
            destroyTutorialUI();
        }

        if (['party_exp_talk', 'passive_intro', 'pet_shop_intro'].includes(stepId)) {
            await advanceStep();
        }

        if (isAutoStep(stepId)) {
            await advanceStep();
        }

        if (stepId === 'open_book') {
            const openDlg = getStepDialogue('open_book');
            if (openDlg?.banner) showBanner(openDlg.banner);
            if (openDlg?.spotlight) spotlightElement(openDlg.spotlight);
        }
    } finally {
        stepUiBusy = false;
        if (pendingStepId) {
            const next = pendingStepId;
            pendingStepId = null;
            await goToStep(next);
        }
    }
}

function setupTutorialParty() {
    window.myCurrentParty = {
        leader: TUTORIAL_GUIDE_ID,
        leaderName: '新手解說員',
        members: [window.myId || player.id],
        tutorial: true,
    };
    player.disablePetStroll = true;
}

function startFollowEast() {
    seedMemberTrailHistory();
    startMarchEast(async () => {
        if (currentStep !== 'follow_east') return;
        despawnGuide();
        if (typeof window.executeMapTransition === 'function') {
            await window.executeMapTransition('map004', 3, 3);
        }
        await goToStep('enter_map004');
    });
}

async function grantTutorialGold() {
    if (waterGoldGranted) {
        addChatMessage({ name: '系統' }, '💰 已獲得 15G（教學獎勵）');
        return;
    }
    const charId = getCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/tutorial-grant-gold`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, amount: 15 }),
        });
        const data = await res.json();
        if (data.success || data.alreadyGranted) {
            waterGoldGranted = true;
            if (data.gold != null) player.gold = data.gold;
            else player.gold = (player.gold || 0) + 15;
            addChatMessage({ name: '系統' }, '💰 獲得 15G！');
            saveSession();
        }
    } catch (e) {
        console.warn('[Tutorial] grant gold failed', e);
    }
}

async function grantTutorialSealBall() {
    if (sealBallGranted) {
        addChatMessage({ name: '系統' }, '🔮 已獲得 Lv1 封印球（教學獎勵）');
        return;
    }
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) return;
    try {
        const res = await fetch(`${API_BASE}/tutorial-grant-seal-ball`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, username }),
        });
        const data = await res.json();
        if (data.success || data.alreadyGranted) {
            sealBallGranted = true;
            addChatMessage({ name: '系統' }, '🔮 獲得 Lv1 封印球 ×1！');
            saveSession();
            try {
                await window.BookSystem?.loadPlayerInventoryFromServer?.();
            } catch (_) { /* ignore */ }
        }
    } catch (e) {
        console.warn('[Tutorial] grant seal ball failed', e);
    }
}

async function handleWaterBoughtDone() {
    showBanner('✅ 已買齊 3 支水！');
    clearSpotlight();
    if (window.isInWellShop && typeof window.exitWellShop === 'function') {
        window.exitWellShop();
        await new Promise((r) => setTimeout(r, 900));
    }
    clearSpotlight();
    escortArrived = false;
    await advanceStep();
}

async function completeTutorial() {
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) return;
    try {
        const res = await fetch(`${API_BASE}/tutorial-complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, username }),
        });
        const data = await res.json();
        if (data.success) {
            await showRewardPopup('新手戒指');
        } else if (data.message) {
            alert(data.message);
        }
    } catch (e) {
        console.warn('[Tutorial] complete failed', e);
    }
    clearSession();
}

async function goToStep(stepId) {
    if (stepUiBusy) {
        pendingStepId = stepId;
        return;
    }
    currentStep = stepId;
    if (stepId === 'zoom_out' || stepId === 'zoom_in' || stepId === 'party_exp_talk') {
        zoomCompletePending = false;
    }
    if (ESCORT_RESET_STEPS.includes(stepId)) {
        escortArrived = false;
    }
    if (stepId === 'buy_water') {
        waterTutorialPhase = 'browse';
    }
    if (stepId === 'learn_skill') {
        skillTutorialPhase = 'main';
    }
    if (stepId === 'adventure_quest') {
        questTutorialPhase = 'menu';
    }
    saveSession();
    if (stepId === 'complete') {
        active = false;
        window.myCurrentParty = null;
        player.disablePetStroll = false;
        despawnGuide();
    }
    await runStepUI(stepId);
}

async function reconcileTutorialProgress(step) {
    if (!['click_chief', 'after_chief'].includes(step)) return step;
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) return step;
    try {
        const qs = new URLSearchParams({ charId: String(charId), username });
        const res = await fetch(`${API_BASE}/village-chief-gift-status?${qs}`);
        if (!res.ok) return step;
        const data = await res.json();
        if (data.success && data.completed) return 'open_book';
    } catch {
        /* ignore */
    }
    return step;
}

export async function advanceStep() {
    const next = getNextStep(currentStep);
    if (!next) return;
    await goToStep(next);
}

export function onTutorialEvent(event, payload) {
    if (!active || !currentStep) return;

    if (event === 'chief_claimed' && currentStep === 'click_chief') {
        void goToStep('after_chief');
        return;
    }
    if (event === 'book_opened' && currentStep === 'open_book') { advanceStep(); return; }
    if (event === 'book_opened' && currentStep === 'battle_win') { advanceStep(); return; }
    if (event === 'gear_equipped' && currentStep === 'equip_gear') {
        goToStep('equip_tip').then(() => advanceStep());
        return;
    }
    if (event === 'pet_deployed' && currentStep === 'deploy_pet') {
        window.BookSystem?.close?.();
        advanceStep();
        return;
    }
    if (event === 'pets_opened' && currentStep === 'open_pets') { advanceStep(); return; }
    if (event === 'zoom_min' && currentStep === 'zoom_out') {
        showBanner('✅ 已縮細畫面！');
        hideGestureHint();
        zoomCompletePending = true;
        setTimeout(() => advanceStep(), 800);
        return;
    }
    if (event === 'zoom_max' && currentStep === 'zoom_in') {
        showBanner('✅ 已放大畫面！');
        hideGestureHint();
        zoomCompletePending = true;
        setTimeout(() => goToStep('party_exp_talk'), 800);
        return;
    }
    if (event === 'action_opened' && currentStep === 'open_action') { advanceStep(); return; }
    if (event === 'join_mode' && currentStep === 'join_party_mode') { advanceStep(); return; }
    if (event === 'guide_joined' && currentStep === 'click_guide') {
        goToStep('party_formed');
        return;
    }
    if (event === 'map004_entered' && currentStep === 'enter_map004') { advanceStep(); return; }
    if (event === 'dungeon_rotate_done' && currentStep === 'dungeon_rotate') {
        showBanner('✅ 已會轉鏡頭！');
        hideGestureHint();
        setTimeout(() => advanceStep(), 800);
        return;
    }
    if (event === 'dungeon_zoom_done' && currentStep === 'dungeon_zoom') {
        showBanner('✅ 好！視角教學完成');
        hideGestureHint();
        setTimeout(() => goToStep('dungeon_tip'), 800);
        return;
    }
    if (event === 'battle_won' && BATTLE_TUTORIAL_STEPS.includes(currentStep)) {
        void handleBattleWonTutorial(payload);
        return;
    }
    if (event === 'battle_attack' && currentStep === 'battle_attack') {
        showBanner('👆 點選敵人');
        return;
    }
    if (event === 'battle_attack_rounds_done' && currentStep === 'battle_attack') {
        void goToStep('battle_item');
        return;
    }
    if (event === 'battle_item' && currentStep === 'battle_item') {
        showBanner('👆 揀封印球 → 點敵人');
        return;
    }
    if (event === 'bp_done' && currentStep === 'add_bp') { advanceStep(); return; }
    if (event === 'relogin_done' && currentStep === 'logout_town') { advanceStep(); return; }
    if (event === 'hospital_hp_done' && currentStep === 'hospital') {
        hospitalHpDone = true;
        saveSession();
        const canvas = document.getElementById('hospitalCanvas');
        const fn = window.__hospitalTutorialHealRects;
        if (canvas && fn && !hospitalPetDone) {
            const rects = fn();
            if (rects?.pet) spotlightCanvasRect(canvas, () => rects.pet);
        }
        if (hospitalHpDone && hospitalPetDone) onHospitalAllHealsDone();
        return;
    }
    if (event === 'hospital_pet_done' && currentStep === 'hospital') {
        hospitalPetDone = true;
        saveSession();
        if (hospitalHpDone && hospitalPetDone) onHospitalAllHealsDone();
        return;
    }
    if (event === 'hospital_exit' && currentStep === 'hospital') {
        hideGestureHint();
        clearSpotlight();
        advanceStep();
        return;
    }
    if (event === 'weapon_sell_opened' && currentStep === 'sell_mark') {
        weaponTutorialPhase = 'sell';
        saveSession();
        showBanner('👆 點選或拖拉妖草曼陀羅印記至賣出區');
        refreshWeaponShopSpotlight();
        return;
    }
    if (event === 'weapon_mark_detail_opened' && currentStep === 'sell_mark') {
        weaponTutorialPhase = 'detail';
        saveSession();
        showBanner('👆 按「賣出」');
        refreshWeaponShopSpotlight();
        requestAnimationFrame(() => {
            if (currentStep === 'sell_mark' && weaponTutorialPhase === 'detail') {
                refreshWeaponShopSpotlight();
            }
        });
        return;
    }
    if (event === 'weapon_mark_selected' && currentStep === 'sell_mark') {
        weaponTutorialPhase = 'confirm';
        saveSession();
        showBanner('👆 按右下角【確認賣出】');
        refreshWeaponShopSpotlight();
        return;
    }
    if (event === 'mark_sold' && currentStep === 'sell_mark') {
        void handleMarkSoldTutorial();
        return;
    }
    if (event === 'water_detail_opened' && currentStep === 'buy_water') {
        waterTutorialPhase = 'detail';
        saveSession();
        showBanner('👆 按右下角【購買】');
        refreshWellShopSpotlight();
        return;
    }
    if (event === 'water_buy_opened' && currentStep === 'buy_water') {
        const qty = Number(payload?.qty) || 1;
        if (qty >= 3) {
            waterTutorialPhase = 'confirm';
            showBanner('✅ 按【確認購買】');
        } else {
            waterTutorialPhase = 'qty';
            showBanner('⬆️ 將數量調到 3 支');
        }
        saveSession();
        refreshWellShopSpotlight();
        return;
    }
    if (event === 'water_qty_ready' && currentStep === 'buy_water') {
        waterTutorialPhase = 'confirm';
        saveSession();
        showBanner('✅ 按確認購買');
        refreshWellShopSpotlight();
        return;
    }
    if (event === 'water_bought' && currentStep === 'buy_water') {
        const qty = Number(payload?.quantity) || 1;
        waterBuyCount += qty;
        waterTutorialPhase = 'browse';
        saveSession();
        if (waterBuyCount >= 3) {
            void handleWaterBoughtDone();
        } else {
            showBanner(`💧 已買 ${waterBuyCount}/3 支，再買 ${3 - waterBuyCount} 支`);
            refreshWellShopSpotlight();
        }
        return;
    }
    if (event === 'guard_north' && currentStep === 'guard_north') { escortArrived = false; advanceStep(); return; }
    if (event === 'guard_east' && currentStep === 'guard_east') { escortArrived = false; advanceStep(); return; }
    if (event === 'guard_south' && currentStep === 'guard_south') { escortArrived = false; advanceStep(); return; }
    if (event === 'skill_menu_opened' && currentStep === 'learn_skill') {
        skillTutorialPhase = 'pick';
        saveSession();
        refreshSkillShopSpotlight();
        return;
    }
    if (event === 'skill_detail_opened' && currentStep === 'learn_skill') {
        skillTutorialPhase = 'detail';
        saveSession();
        showBanner('👆 按「學習」');
        refreshSkillShopSpotlight();
        requestAnimationFrame(() => {
            if (currentStep === 'learn_skill' && skillTutorialPhase === 'detail') {
                refreshSkillShopSpotlight();
            }
        });
        return;
    }
    if (event === 'skill_learn_opened' && currentStep === 'learn_skill') {
        skillTutorialPhase = 'learn1';
        saveSession();
        refreshSkillShopSpotlight();
        return;
    }
    if (event === 'skill_learn_step1' && currentStep === 'learn_skill') {
        skillTutorialPhase = 'confirm';
        saveSession();
        refreshSkillShopSpotlight();
        return;
    }
    if (event === 'skill_learned' && currentStep === 'learn_skill') {
        void handleSkillLearnedTutorial();
        return;
    }
    if (event === 'quest_menu_opened' && currentStep === 'adventure_quest') {
        if (payload?.alreadyAdventurer) {
            void finishAdventureQuestTutorial();
        } else {
            questTutorialPhase = 'register';
            saveSession();
            showBanner('👆 按「願意！」註冊冒險者');
            refreshAdventureShopSpotlight();
            setTimeout(() => {
                if (currentStep === 'adventure_quest' && questTutorialPhase === 'register') {
                    refreshAdventureShopSpotlight();
                }
            }, 50);
        }
        return;
    }
    if (event === 'quest_registered' && currentStep === 'adventure_quest') {
        void finishAdventureQuestTutorial();
        return;
    }
    if (event === 'passive_ack' && currentStep === 'passive_intro') { advanceStep(); return; }
    if (event === 'pet_shop_ack' && currentStep === 'pet_shop_intro') { advanceStep(); return; }
}

function isZoomOutComplete(z) {
    return z > zoomBaseline + ZOOM_DELTA || z >= MODE7_MAX_ZOOM - 0.02;
}

function isZoomInComplete(z) {
    return z < zoomBaseline - ZOOM_DELTA || z <= MODE7_MIN_ZOOM + 0.02;
}

export function checkZoomProgress() {
    if (!active || zoomBaseline == null || zoomCompletePending) return;
    const z = getMode7ZoomFactor();
    if (currentStep === 'zoom_out' || currentStep === 'zoom_in') {
        updateZoomTutorialBanner(z);
    }
    if (currentStep === 'zoom_out' && isZoomOutComplete(z) && !zoomCompletePending) {
        zoomCompletePending = true;
        onTutorialEvent('zoom_min');
    }
    if (currentStep === 'zoom_in' && isZoomInComplete(z) && !zoomCompletePending) {
        zoomCompletePending = true;
        onTutorialEvent('zoom_max');
    }
}

export function onDungeonCameraChange(cam) {
    if (!active || !cameraBaseline) return;
    if (currentStep === 'dungeon_rotate' && !dungeonCamPending) {
        const rotated = Math.abs(cam.angleX - cameraBaseline.angleX) > 0.06
            || Math.abs(cam.angleY - cameraBaseline.angleY) > 0.06;
        if (rotated) {
            dungeonCamPending = true;
            onTutorialEvent('dungeon_rotate_done');
        }
    }
    if (currentStep === 'dungeon_zoom' && !dungeonCamPending) {
        const zoomed = Math.abs(cam.distance - cameraBaseline.distance) > 0.5;
        if (zoomed) {
            dungeonCamPending = true;
            onTutorialEvent('dungeon_zoom_done');
        }
    }
}

export function onTutorialMapStep() {
    if (!active || currentStep !== 'walk_encounter') return;
    tutorialMapSteps++;
    saveSession();
    if (tutorialMapSteps >= 2) {
        tutorialMapSteps = 0;
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(buildTutorialBattleTierInfo());
        }
        goToStep('battle_start').then(() => advanceStep());
    }
}

export function getTutorialStep() {
    return currentStep;
}

export function isTutorialActive() {
    return active;
}

function onHospitalAllHealsDone() {
    showBanner('✅ 治療完成！↓ 拉 joystick 向下離開');
    showGestureHint('↓ 按 joystick 下鍵離開醫院', '或按鍵盤 ↓ / S');
    spotlightElement('#joyBox');
}

export function isMoveLocked() {
    if (!active || !currentStep) return false;
    if (isGuideEscorting()) return true;
    const dlg = getStepDialogue(currentStep);
    if (dlg?.lockMove === false) return false;
    const unlocked = ['follow_east', 'walk_encounter', 'passive_intro', 'pet_shop_intro'];
    if (unlocked.includes(currentStep)) return false;
    if (escortArrived && ['hospital', 'sell_mark'].includes(currentStep)) {
        return false;
    }
    if (['dungeon_rotate', 'dungeon_zoom'].includes(currentStep)) return false;
    return true;
}

export function allowGameAction(action) {
    if (!active) return true;
    const step = currentStep;
    const allowMap = {
        open_book: ['open_book', 'equip_gear', 'open_pets', 'deploy_pet', 'battle_win', 'add_bp', 'logout_town', 'reward_ring'],
        open_action: ['open_action', 'join_party_mode', 'click_guide'],
        join_party: ['click_guide'],
        click_chief: ['click_chief'],
        click_npc: ['click_chief', 'guard_north', 'guard_east', 'guard_south'],
        hospital: ['hospital'],
        weapon_shop: ['sell_mark', 'learn_skill'],
        magic_shop: ['learn_skill'],
        well_shop: ['buy_water'],
        adventure_quest: ['adventure_quest'],
        pet_shop: ['pet_shop_intro'],
        armor_shop: ['passive_intro'],
        battle_menu: ['battle_attack', 'battle_item'],
        book_equip: ['equip_gear'],
        book_pet: ['open_pets', 'deploy_pet'],
        book_bp: ['add_bp'],
        book_logout: ['logout_town'],
    };
    const allowed = allowMap[action];
    if (!allowed) return false;
    return allowed.includes(step);
}

export async function tryStartTutorial() {
    const sess = loadSession();
    if (sess?.active && sess.step) {
        active = true;
        classChoice = sess.classChoice;
        bpStartPoints = sess.bpStartPoints;
        bpAddsThisStep = sess.bpAddsThisStep || 0;
        tutorialMapSteps = sess.tutorialMapSteps || 0;
        waterGoldGranted = sess.waterGoldGranted || false;
        sealBallGranted = sess.sealBallGranted || false;
        escortArrived = sess.escortArrived || false;
        hospitalHpDone = sess.hospitalHpDone || false;
        hospitalPetDone = sess.hospitalPetDone || false;
        waterBuyCount = sess.waterBuyCount || 0;
        weaponTutorialPhase = sess.weaponTutorialPhase || 'main';
        waterTutorialPhase = sess.waterTutorialPhase || 'browse';
        skillTutorialPhase = sess.skillTutorialPhase || 'main';
        questTutorialPhase = sess.questTutorialPhase || 'menu';
        currentStep = migrateSessionStep(await reconcileTutorialProgress(sess.step));
        if (['party_formed', 'follow_east', 'hospital', 'sell_mark', 'buy_water', 'guard_north', 'guard_east', 'guard_south', 'learn_skill', 'adventure_quest'].includes(currentStep)) {
            setupTutorialParty();
        }
        if (currentStep !== 'complete' && currentStep !== 'follow_east' && currentStep !== 'walk_encounter') spawnGuideNearPlayer();
        await goToStep(currentStep);
        return;
    }

    const charId = getCharId();
    if (!charId) return;
    try {
        const res = await fetch(`${API_BASE}/tutorial-status?charId=${charId}`);
        const data = await res.json();
        if (!data.success || !data.eligible) return;
    } catch {
        return;
    }

    const dlg = getStepDialogue('prompt');
    const yes = await showYesNoPrompt(dlg);
    if (!yes) return;

    active = true;
    bpStartPoints = null;
    tutorialMapSteps = 0;
    await goToStep('spawn_guide');
    await advanceStep();
}

export async function resumeAfterRelogin() {
    const sess = loadSession();
    if (sess?.active && sess.step === 'logout_town') {
        active = true;
        currentStep = 'logout_town';
        onTutorialEvent('relogin_done');
    }
}

export function getClassChoice() {
    return classChoice;
}

export function getBpStartPoints() {
    return bpStartPoints;
}

function onTutorialViewportChange() {
    if (!active || !currentStep) return;
    if (currentStep === 'sell_mark' && window.isInWeaponShop) {
        refreshWeaponShopSpotlight();
    }
    if (currentStep === 'learn_skill' && (window.isInWeaponShop || window.isInMagicShop)) {
        refreshSkillShopSpotlight();
    }
}

export function initTutorialSystem() {
    onViewportChange(onTutorialViewportChange);
    window.TutorialSystem = {
        tryStart: tryStartTutorial,
        isActive: isTutorialActive,
        isMoveLocked,
        allowGameAction,
        onEvent: onTutorialEvent,
        getStep: getTutorialStep,
        getClassChoice,
        getSkillTutorialPhase: () => skillTutorialPhase,
        getWaterTutorialPhase: () => waterTutorialPhase,
        getQuestTutorialPhase: () => questTutorialPhase,
        getSkillTutorialTargetKey,
        getBpStartPoints,
        noteBpPointAdded,
        checkAddBpComplete,
        advanceStep,
        checkZoomProgress,
        onDungeonCameraChange,
        onTutorialMapStep,
        resumeAfterRelogin,
        refreshSpotlight,
        refreshDeployPetSpotlight,
        clearSpotlight,
        onHospitalEnter,
        refreshWeaponShopSpotlight,
        refreshWellShopSpotlight,
        refreshSkillShopSpotlight,
        refreshAdventureShopSpotlight,
    };
    resumeAfterRelogin();
}

initTutorialSystem();