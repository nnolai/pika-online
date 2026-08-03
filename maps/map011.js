// maps/map011.js — 神秘的女巫迷宮（5 層，fork map004 機制）
import { map004Config } from './map004.js';
import {
    updateMap004Portal3DParticles,
    syncMap004Portal3DPoints,
    createMap004Portal3DParticleState,
} from './map004_portal.js';
import { ensureWitchSprites, drawWitchIdle } from '../character/witch_sprite.js';
import { openWitchSkillShop } from '../shop/witch_skill_shop.js';
import { MonsterDB } from '../battle/MonsterDB.js';

const FRAME_BASES = ['monster_029', 'monster_037', 'monster_032', 'monster_035'];
const C_RANK_POOL = [
    'monster_029', 'monster_023', 'monster_024', 'monster_035',
    'monster_018', 'monster_014', 'monster_030', 'monster_037',
    'monster_015', 'monster_031', 'monster_038', 'monster_022',
    'monster_032', 'monster_025', 'monster_033', 'monster_053',
];

const FLOOR_META = {
    1: { name: '水元素', wall: '#00eeff', wallDark: '#02121c', floor: '#05111a', suffix: '_02', element: 'water', magic: 'ml_v2_magic_water', group: 'ml_v2_group_magic_water' },
    2: { name: '火元素', wall: '#ff3333', wallDark: '#1c0505', floor: '#140707', suffix: '_03', element: 'fire', magic: 'ml_v2_magic_fire', group: 'ml_v2_group_magic_fire' },
    3: { name: '風元素', wall: '#ffea00', wallDark: '#1a1a02', floor: '#141407', suffix: '_04', element: 'wind', magic: 'ml_v2_magic_wind', group: 'ml_v2_group_magic_wind' },
    4: { name: '地元素', wall: '#39ff14', wallDark: '#091706', floor: '#0c140a', suffix: '_01', element: 'earth', magic: 'ml_v2_magic_earth', group: 'ml_v2_group_magic_earth' },
    5: { name: '冥影', wall: '#6b7280', wallDark: '#111827', floor: '#1f2937', suffix: '', element: null, magic: null, group: null },
};

const TECH_POOL = [
    'ml_v2_combo', 'ml_v2_power_slash', 'ml_v2_armor_break',
    'ml_v2_counter_stance', 'ml_v2_flash_strike', 'ml_v2_position_guard', 'ml_v2_mercy_strike',
];

function createFreshThree() {
    return {
        scene: null, camera: null, renderer: null, wallGroup: null, floorGroup: null,
        playerBillboard: null, playerSprite: null, bodyCanvas: null, bodyTexture: null,
        portalMesh: null, portalParticles: null, portalCanvas: null, portalTexture: null,
        portalState: null, portal3DParticleState: null, floorNpcSprites: [],
        chatBillboard: null, chatTexture: null, lastRenderedMsg: '', keys: {},
        remotePlayerSprites: {},
        cameraAngleX: 0, cameraAngleY: 0.8, cameraDistance: 6.5,
        isViewDragging: false, lastTouchX: 0, lastTouchY: 0, activeViewTouches: {},
        startTouchDist: 0, isPinchZooming: false,
        px: 5, py: 5, lastSentGridX: 5, lastSentGridY: 5,
        isMovingState: false, startX: 5, startY: 5, targetGridX: 5, targetGridY: 5,
        moveProgress: 0, moveStartTime: 0, moveDurationMs: 180, moveFromParty: false,
        visualX: 5.5, visualY: 5.5, safeStepsRemaining: 5, lastMoveActiveTime: 0,
        partyTrain: { frontId: null, lastFrontGrid: null },
    };
}

function buildFloorMonsters(floor) {
    const meta = FLOOR_META[floor];
    if (floor === 5) return [...C_RANK_POOL];
    return FRAME_BASES.map((b) => `${b}${meta.suffix}`);
}

function makeCombatTrait(kind, meta) {
    const refine = { type: 'defense', weight: 0.35 };
    const idle = { type: 'skip', weight: 0.15 };
    if (kind === 0) {
        return { actionWeights: [{ type: 'skill', skillKey: meta.magic, level: 2, weight: 0.5 }, refine, idle] };
    }
    if (kind === 1) {
        return { actionWeights: [{ type: 'skill', skillKey: meta.group, level: 2, weight: 0.5 }, refine, idle] };
    }
    if (kind === 2) {
        const tech = TECH_POOL[Math.floor(Math.random() * TECH_POOL.length)];
        return { actionWeights: [{ type: 'skill', skillKey: tech, level: 2, weight: 0.5 }, refine, idle] };
    }
    return { actionWeights: [{ type: 'skill', skillKey: meta.group, level: 1, weight: 1 }] };
}

function makeBossCombatTrait() {
    const elems = [
        { magic: 'ml_v2_magic_water', group: 'ml_v2_group_magic_water' },
        { magic: 'ml_v2_magic_fire', group: 'ml_v2_group_magic_fire' },
        { magic: 'ml_v2_magic_wind', group: 'ml_v2_group_magic_wind' },
        { magic: 'ml_v2_magic_earth', group: 'ml_v2_group_magic_earth' },
    ];
    const pick = elems[Math.floor(Math.random() * elems.length)];
    // 實際權重在 actionWeights；每回合隨機屬性用多條
    return {
        actionWeights: [
            { type: 'skill', skillKey: 'ml_v2_magic_water', level: 3, weight: 0.075 },
            { type: 'skill', skillKey: 'ml_v2_magic_fire', level: 3, weight: 0.075 },
            { type: 'skill', skillKey: 'ml_v2_magic_wind', level: 3, weight: 0.075 },
            { type: 'skill', skillKey: 'ml_v2_magic_earth', level: 3, weight: 0.075 },
            { type: 'skill', skillKey: 'ml_v2_group_magic_water', level: 3, weight: 0.075 },
            { type: 'skill', skillKey: 'ml_v2_group_magic_fire', level: 3, weight: 0.075 },
            { type: 'skill', skillKey: 'ml_v2_group_magic_wind', level: 3, weight: 0.075 },
            { type: 'skill', skillKey: 'ml_v2_group_magic_earth', level: 3, weight: 0.075 },
            { type: 'skill', skillKey: 'ml_recover', level: 3, weight: 0.2 },
            { type: 'skill', skillKey: 'ml_v2_group_heal', level: 3, weight: 0.2 },
        ],
    };
}

function buildEncounterEnemies(floor, count) {
    const monsters = buildFloorMonsters(floor);
    const meta = FLOOR_META[floor] || FLOOR_META[5];
    const enemies = [];
    const slots = [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35];
    for (let i = slots.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    for (let i = 0; i < count; i++) {
        const mk = monsters[Math.floor(Math.random() * monsters.length)];
        const kind = floor === 5 ? Math.floor(Math.random() * 4) : (i % 4);
        const combatTrait = floor === 5
            ? makeCombatTrait(kind, FLOOR_META[1 + (kind % 4)])
            : makeCombatTrait(kind, meta);
        enemies.push({
            battleData: { monsterKey: mk, combatTrait },
            slotNumber: slots[i] ?? (21 + i),
            name: MonsterDB[mk]?.name || mk,
        });
    }
    return enemies;
}

function cloneMap011From004() {
    const cfg = {};
    for (const key of Object.keys(map004Config)) {
        const v = map004Config[key];
        if (typeof v === 'function') cfg[key] = v;
        else if (key === 'three') cfg[key] = createFreshThree();
        else if (key === 'loadedChunks') cfg[key] = new Set();
        else if (key === 'chunkGroups') cfg[key] = new Map();
        else if (key === 'floorMatPool') cfg[key] = [];
        else if (key === 'chunkLoadQueue') cfg[key] = [];
        else if (key === 'collisionMapData' || key === 'wallSeedData') cfg[key] = [];
        else if (key === 'encounterTiers') cfg[key] = {};
        else if (key === 'elementThemes') cfg[key] = { ...v };
        else if (typeof v === 'object' && v !== null && !Array.isArray(v)) cfg[key] = { ...v };
        else cfg[key] = v;
    }
    return cfg;
}

export const map011Config = cloneMap011From004();

map011Config.mapId = 'map011';
map011Config.witchClearedThisRun = false;
map011Config.origin_point = { gridX: 5, gridY: 5 };
map011Config.treasureChest = { gridX: 50, gridY: 50 };
map011Config.floor5Guard = {
    gridX: 50,
    gridY: 50,
    monsterKey: 'witch_mystery',
    petId: 4,
    spriteScale: 2.2,
    label: '神秘的女巫',
    action: 'floor5_guard_battle',
    usePlayerModel: true,
    playerModelTint: 'cyan',
    nameColor: '#7ec8e8',
};
map011Config.floor5BossCleared = false;

// 主題 1–5
for (let f = 1; f <= 5; f++) {
    const m = FLOOR_META[f];
    map011Config.elementThemes[f] = { name: m.name, wall: m.wall, wallDark: m.wallDark, floor: m.floor };
}

// 遇敵表
for (let f = 1; f <= 5; f++) {
    map011Config.encounterTiers[String(f)] = {
        rate: 0.12,
        monsters: buildFloorMonsters(f),
        quantity: [3, 7],
        level: f === 5 ? 25 : 25,
        map011Dungeon: true,
        noDrops: true,
    };
}

const _origGenerateLayer = map004Config.generateLayer;
map011Config.generateLayer = function(level) {
    const lv = Math.max(1, Math.min(5, Number(level) || 1));
    if (lv === 1) this.witchClearedThisRun = false;
    // 重用 map004 生成，但限制主題與 portal
    _origGenerateLayer.call(this, lv);
    this.currentLevel = lv;
    const theme = this.elementThemes[lv] || FLOOR_META[lv];
    this.currentTheme = theme;
    this.theme.wall = theme.wall;
    this.theme.wallInner = theme.wallDark;
    this.theme.floor = theme.floor;
    this.theme.border = theme.wall;

    // 1–4 有下一層門；5 無門、放女巫
    if (lv >= 5) {
        this.nextLevelPortal = { gridX: 91, gridY: 88, active: false };
        this.floor5BossCleared = !!this.witchClearedThisRun;
        this.ensureNodeSafety(50, 50);
    } else {
        if (this.nextLevelPortal) this.nextLevelPortal.active = true;
    }
    if (this.three?.scene) {
        this.spawnFloorNpcs();
        ensureWitchSprites('cyan');
    }
};

const _origSpawnFloorNpcs = map004Config.spawnFloorNpcs;
map011Config.spawnFloorNpcs = function() {
    this.disposeFloorNpcs();
    if (!this.three.scene) return;
    // 只生成女巫（第 5 層）；唔生成 map004 採集／其他 boss
    if (this.currentLevel === 5) {
        this.spawnSingleFloorNpc({
            ...this.floor5Guard,
            gridX: 50,
            gridY: 50,
            nameColor: '#7ec8e8',
        });
    }
};

const _origUpdateFloorNpc = map004Config.updateFloorNpcSprites;
map011Config.updateFloorNpcSprites = function() {
    if (!this.three.floorNpcSprites?.length) return;
    const now = Date.now();
    for (const npc of this.three.floorNpcSprites) {
        const ctx = npc.bodyCanvas.getContext('2d');
        ctx.clearRect(0, 0, 128, 128);
        ctx.save();
        ctx.translate(64, 124);
        if (npc.cfg?.usePlayerModel) {
            ensureWitchSprites('cyan');
            if (!drawWitchIdle(ctx, 0.95, false)) {
                ctx.fillStyle = '#485868';
                ctx.fillRect(-40, -100, 80, 100);
            }
        } else {
            _origUpdateFloorNpc.call(this);
            return;
        }
        ctx.restore();
        npc.bodyTexture.needsUpdate = true;
        const bubbleActive = !!(npc.bubbleMsg && npc.bubbleMsgTime && now - npc.bubbleMsgTime <= 4000);
        if (npc.bubble) npc.bubble.visible = bubbleActive;
    }
};

// 低高度傳送粒子
map011Config.updateMiniPortalSprite = function(timestamp) {
    if (!this.three.portalMesh || !this.nextLevelPortal?.active) return;
    if (!this.three.portal3DParticleState) {
        this.three.portal3DParticleState = createMap004Portal3DParticleState();
    }
    const ox = (this.nextLevelPortal.gridX + 0.5) * this.unitSize;
    const oz = (this.nextLevelPortal.gridY + 0.5) * this.unitSize;
    const state = this.three.portal3DParticleState;
    // 自訂低高度粒子
    const dt = state.lastTime ? Math.min(50, timestamp - state.lastTime) : 16;
    state.lastTime = timestamp;
    const dtSec = dt / 1000;
    const CAP = 45;
    while (state.particles.length < CAP) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 1.2;
        state.particles.push({
            x: ox + Math.cos(angle) * dist,
            y: 0.04 + Math.random() * 0.08,
            z: oz + Math.sin(angle) * dist,
            vy: 0.35 + Math.random() * 0.45,
            vx: (Math.random() - 0.5) * 0.15,
            vz: (Math.random() - 0.5) * 0.15,
            life: 1,
            maxLife: 0.5 + Math.random() * 0.35,
            size: 0.06 + Math.random() * 0.08,
        });
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.z += p.vz * dtSec;
        p.life -= dtSec / p.maxLife;
        if (p.life <= 0 || p.y > 1.35) state.particles.splice(i, 1);
    }
    if (this.three.portalParticles) {
        syncMap004Portal3DPoints(this.three.portalParticles, state);
    }
};

map011Config.checkRandomEncounter = function() {
    if (this.three.safeStepsRemaining > 0) {
        this.three.safeStepsRemaining--;
        return;
    }
    const tierInfo = this.resolveEncounterTier();
    if (!tierInfo || Math.random() >= tierInfo.rate) return;

    const qtyMin = tierInfo.quantity?.[0] ?? 3;
    const qtyMax = tierInfo.quantity?.[1] ?? 7;
    const count = qtyMin + Math.floor(Math.random() * (qtyMax - qtyMin + 1));
    const enemies = buildEncounterEnemies(this.currentLevel, count);
    const fullTier = {
        ...tierInfo,
        level: 25,
        map011Dungeon: true,
        noDrops: true,
        enemies,
        quantity: [count, count],
    };

    if (window.myCurrentParty && window.myId === window.myCurrentParty.leader) {
        if (typeof window.sendPartyEncounter === 'function') {
            window.sendPartyEncounter(fullTier);
            return;
        }
    }
    if (typeof window.startEncounterBattle === 'function') {
        window.startEncounterBattle(fullTier);
    }
};

map011Config.getWitchBossTierInfo = function() {
    const minions = buildEncounterEnemies(5, 9);
    const boss = {
        battleData: {
            monsterKey: 'witch_mystery',
            combatTrait: makeBossCombatTrait(),
            usePlayerModel: 4,
            playerModelTint: 'cyan',
        },
        slotNumber: 38,
        name: '神秘的女巫',
    };
    return {
        rate: 0,
        level: 30,
        map011Dungeon: true,
        noDrops: true,
        witchBossBattle: true,
        enemies: [boss, ...minions.map((e) => ({ ...e, battleData: { ...e.battleData } }))],
    };
};

map011Config.startWitchBossBattle = function() {
    if (window.isBattling) return;
    if (this.witchClearedThisRun) {
        openWitchSkillShop();
        return;
    }
    const tierInfo = this.getWitchBossTierInfo();
    // Boss 用 level 30；小怪要 25 — 在 enemies 上標記，server 用 tier level
    // 簡化：整場 tier level 30，小怪略強可接受；或拆 level 在 battleData
    tierInfo.enemies = tierInfo.enemies.map((e, idx) => {
        if (idx === 0) return e;
        return {
            ...e,
            battleData: { ...e.battleData, forceLevel: 25 },
        };
    });
    if (window.myCurrentParty && window.myId !== window.myCurrentParty.leader) {
        alert('只有隊長可以挑戰神秘的女巫');
        return;
    }
    if (window.myCurrentParty && typeof window.sendPartyEncounter === 'function') {
        window.sendPartyEncounter(tierInfo);
        return;
    }
    if (typeof window.startEncounterBattle === 'function') {
        window.startEncounterBattle(tierInfo);
    }
};

map011Config.onWitchBossVictory = function() {
    this.witchClearedThisRun = true;
    this.floor5BossCleared = true;
    // 唔 dispose NPC — 留下俾玩家再開技能面板
    if (typeof window.showGameToast === 'function') {
        window.showGameToast('戰勝神秘的女巫！可再次點擊她學習技能');
    }
};

// 點擊 NPC：沿用 map004 floor5_guard_battle → startFloor5GuardBattle → 女巫戰／技能面板
map011Config.setupPartyJoinControls = map004Config.setupPartyJoinControls;

map011Config.setupKeyboardOverride = function() {
    this.three.keys = {};
    const moveKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    window.addEventListener('keydown', (e) => {
        if (window.currentMapConfig?.mapId !== 'map011') return;
        if (moveKeys.includes(e.code)) {
            this.three.keys[e.code] = true;
            e.preventDefault();
        }
    });
    window.addEventListener('keyup', (e) => {
        if (moveKeys.includes(e.code)) this.three.keys[e.code] = false;
    });
};

map011Config.ascendToFloor = function(level, options = {}) {
    const silent = !!options.silent;
    const next = Math.max(1, Math.min(5, Number(level) || 1));
    this.generateLayer(next);
    this.syncLocalPlayerFromGrid(this.origin_point.gridX, this.origin_point.gridY);
    if (window.player) {
        window.player.gridX = this.origin_point.gridX;
        window.player.gridY = this.origin_point.gridY;
        if (typeof this.seedLeaderEntryTrail === 'function') {
            this.seedLeaderEntryTrail(this.origin_point.gridX, this.origin_point.gridY, 1, 0);
        }
    }
    if (typeof window.sendPlayerState === 'function' && window.player) {
        window.sendPlayerState(window.player);
    }
    if (!silent) {
        const themeName = this.currentTheme?.name || `第 ${this.currentLevel} 層`;
        alert(`成功進入【${themeName}】第 ${this.currentLevel} 層！`);
    }
};

map011Config.checkPortalTrigger = function(x, y) {
    if (this.currentLevel >= 5 || !this.nextLevelPortal?.active) return;
    if (x !== this.nextLevelPortal.gridX || y !== this.nextLevelPortal.gridY) return;
    this.ascendToFloor(this.currentLevel + 1);
};

// 第 5 層勝利唔再升樓（覆蓋 map004 floor5）
map011Config.onFloor5GuardVictory = function() {
    this.onWitchBossVictory();
};

map011Config.getFloor5GuardTierInfo = function() {
    return this.getWitchBossTierInfo();
};

map011Config.startFloor5GuardBattle = function() {
    this.startWitchBossBattle();
};

ensureWitchSprites('cyan');
