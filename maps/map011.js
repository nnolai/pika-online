// maps/map011.js — 神秘的女巫迷宮（5層）

import { GRID_SIZE } from '../modules/config.js';
import { updateLocationHud } from '../modules/hud.js';
import { allPlayers, myId, getRemotePlayersForRender } from '../modules/network.js';
import { getAdvTitleLabel } from '../modules/adventure_rank.js';
import { pickEncounterMonsterWithVariant } from '../battle/BattleEngine.js';
import { MonsterDB } from '../battle/MonsterDB.js';

const MAP011_W = 100;
const MAP011_H = 100;
const GRID = GRID_SIZE;

// 五層主題
const ELEMENT_THEMES = {
    1: { name: '水藍迷域', wall: '#00eeff', wallDark: '#02121c', floor: '#05111a', tint: '_02', element: 'water' },
    2: { name: '熔岩地窟', wall: '#ff3333', wallDark: '#1c0505', floor: '#140707', tint: '_03', element: 'fire' },
    3: { name: '疾風迴廊', wall: '#ffea00', wallDark: '#1a1a02', floor: '#141407', tint: '_04', element: 'wind' },
    4: { name: '地核深層', wall: '#39ff14', wallDark: '#091706', floor: '#0c140a', tint: '_01', element: 'earth' },
    5: { name: '女巫領域', wall: '#888888', wallDark: '#1a1a1a', floor: '#0a0a0a', tint: null, element: null },
};

// 底層 C 級怪（4 種）
const BASE_C_MONSTERS = [
    { npcId: 29, monsterKey: 'monster_029', name: '潛水龍蝨' },
    { npcId: 37, monsterKey: 'monster_037', name: '熔岩犬' },
    { npcId: 32, monsterKey: 'monster_032', name: '疾風之狼' },
    { npcId: 35, monsterKey: 'monster_035', name: '鋼鐵野豬' },
];

// 第 5 層池：全部 16 隻 C 級
const FLOOR5_MONSTER_POOL = [
    'monster_028', 'monster_029', 'monster_030', 'monster_031',
    'monster_032', 'monster_033', 'monster_034', 'monster_035',
    'monster_036', 'monster_037', 'monster_038', 'monster_039',
    'monster_040', 'monster_041', 'monster_042', 'monster_043',
];

function makeBorderedGrid() {
    const grid = Array(MAP011_H).fill(0).map(() => Array(MAP011_W).fill(0));
    for (let i = 0; i < MAP011_W; i++) {
        grid[0][i] = 1;
        grid[MAP011_H - 1][i] = 1;
        grid[i][0] = 1;
        grid[i][MAP011_W - 1] = 1;
    }
    // 簡單迷宮：用隨機種子在牆上挖通道
    const seed = 37 + (map011State.currentLevel || 1) * 7;
    let rng = seededRng(seed);
    for (let y = 2; y < MAP011_H - 2; y += 2) {
        for (let x = 2; x < MAP011_W - 2; x += 2) {
            if (rng() > 0.65) {
                grid[y][x] = 1;
                const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
                const d = dirs[Math.floor(rng() * dirs.length)];
                if (y + d[1] > 1 && y + d[1] < MAP011_H - 2) grid[y + d[1]][x] = 1;
                if (x + d[0] > 1 && x + d[0] < MAP011_W - 2) grid[y][x + d[0]] = 1;
            }
        }
    }
    // 確保 (5,5) 出生點暢通
    for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
            const nx = 5 + dx, ny = 5 + dy;
            if (nx > 0 && nx < MAP011_W - 1 && ny > 0 && ny < MAP011_H - 1) {
                grid[ny][nx] = 0;
            }
        }
    }
    // 確保 (50,50) Boss 區域暢通
    for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
            const nx = 50 + dx, ny = 50 + dy;
            if (nx > 0 && nx < MAP011_W - 1 && ny > 0 && ny < MAP011_H - 1) {
                grid[ny][nx] = 0;
            }
        }
    }
    return grid;
}

function seededRng(seed) {
    let s = (seed ^ 0x9e3779b9) >>> 0;
    return function next() {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Session state（存在 module 級別，本 session 有效）
const map011State = {
    currentLevel: 1,
    collisionMapData: null,
    wallSeedData: null,
    witchCleared: false, // 本趟是否已擊敗女巫
};

// 初始化地圖數據
function initMap011State(level) {
    map011State.currentLevel = level;
    map011State.collisionMapData = makeBorderedGrid();
    // 牆 seed 數據（用於牆壁花紋）
    map011State.wallSeedData = map011State.collisionMapData.map(row => row.map(cell => cell === 1 ? Math.floor(Math.random() * 3) : 0));
}

initMap011State(1);

// Boss NPC 定義
const WITCH_NPC = {
    monsterKey: 'witch_mystery',
    petId: 0,
    spriteScale: 3,
    label: '神秘的女巫',
    action: 'map011_boss_battle',
    gridX: 50,
    gridY: 50,
    nameColor: '#4cc9f0',
};

// 下一層傳送門位置（F1-4）
const PORTAL_POSITIONS = {
    1: { gridX: 88, gridY: 12 },
    2: { gridX: 88, gridY: 12 },
    3: { gridX: 88, gridY: 12 },
    4: { gridX: 88, gridY: 12 },
};

// 取得遭遇 tier（對應 map004 的 encounterTiers 結構）
function getMap011EncounterTier(level) {
    const tier = {
        monsters: BASE_C_MONSTERS.map(m => ({
            monsterKey: m.monsterKey,
            variant: { tint: ELEMENT_THEMES[level]?.tint || null },
        })),
        rate: 100,
        level: 25,
    };
    return tier;
}

// 隨機取一隻底怪
function pickMap011Monster(level) {
    const tier = getMap011EncounterTier(level);
    return pickEncounterMonsterWithVariant(tier, MonsterDB);
}

// 取得 F5 Boss 敵人列表（1 女巫 + 9 隨機 C 級）
function buildWitchBossEnemies() {
    const enemies = [];
    // 女巫 Boss（槽位 38）
    enemies.push({
        battleData: {
            monsterKey: 'witch_mystery_boss',
            isBoss: true,
            forcedLevel: 30,
        },
        slotNumber: 38,
    });
    // 9 個 F5 池小怪
    const minionSlots = [31, 32, 33, 34, 35, 36, 37, 39, 40];
    for (const slot of minionSlots) {
        const mk = FLOOR5_MONSTER_POOL[Math.floor(Math.random() * FLOOR5_MONSTER_POOL.length)];
        enemies.push({
            battleData: { monsterKey: mk, forcedLevel: 25 },
            slotNumber: slot,
        });
    }
    return enemies;
}

// 渲染：使用 2D Canvas（不需 map004 的 3D Mode7）
let map011Canvas = null;
let map011Ctx = null;
let map011RenderLoopId = null;
let map011Players = [];

// 點擊回調（由外部提供）
let onMap011Click = null;
export function setMap011ClickHandler(fn) { onMap011Click = fn; }

// 點擊事件
function handleMap011Pointer(e) {
    if (typeof onMap011Click === 'function') {
        const rect = map011Canvas.getBoundingClientRect();
        onMap011Click(e.clientX - rect.left, e.clientY - rect.top);
    }
}

function getCanvas() {
    if (!map011Canvas) {
        map011Canvas = document.createElement('canvas');
        map011Canvas.width = window.innerWidth;
        map011Canvas.height = window.innerHeight;
        map011Canvas.style.cssText = 'position:absolute;top:0;left:0;z-index:50;';
        map011Canvas.addEventListener('pointerdown', handleMap011Pointer);
        document.body.appendChild(map011Canvas);
    }
    return map011Canvas;
}

function getCtx() {
    if (!map011Ctx) map011Ctx = getCanvas().getContext('2d');
    return map011Ctx;
}

function startMap011RenderLoop(playerX, playerY) {
    stopMap011RenderLoop();
    map011Players = [...allPlayers.values()].filter(p => p.mapId === 'map011' && p.charId !== myId);

    function loop() {
        renderMap011(playerX, playerY);
        map011RenderLoopId = requestAnimationFrame(loop);
    }
    loop();
}

function stopMap011RenderLoop() {
    if (map011RenderLoopId) {
        cancelAnimationFrame(map011RenderLoopId);
        map011RenderLoopId = null;
    }
}

function renderMap011(playerX, playerY) {
    const c = getCanvas();
    const ctx = getCtx();
    const W = c.width;
    const H = c.height;
    const theme = ELEMENT_THEMES[map011State.currentLevel] || ELEMENT_THEMES[1];
    const level = map011State.currentLevel;
    const grid = map011State.collisionMapData;

    ctx.fillStyle = theme.floor;
    ctx.fillRect(0, 0, W, H);

    // 計算視角偏移（玩家在畫面中心）
    const originX = W / 2 - playerX * GRID;
    const originY = H / 2 - playerY * GRID;

    // 繪製格子和牆
    const viewX1 = Math.max(0, Math.floor(-originX / GRID) - 1);
    const viewX2 = Math.min(MAP011_W, Math.ceil((W - originX) / GRID) + 1);
    const viewY1 = Math.max(0, Math.floor(-originY / GRID) - 1);
    const viewY2 = Math.min(MAP011_H, Math.ceil((H - originY) / GRID) + 1);

    for (let gy = viewY1; gy < viewY2; gy++) {
        for (let gx = viewX1; gx < viewX2; gx++) {
            const sx = originX + gx * GRID;
            const sy = originY + gy * GRID;
            if (gx < 0 || gx >= MAP011_W || gy < 0 || gy >= MAP011_H) continue;

            if (grid[gy][gx] === 1) {
                // 牆
                ctx.fillStyle = theme.wallDark;
                ctx.fillRect(sx, sy, GRID, GRID);
                ctx.fillStyle = theme.wall;
                ctx.fillRect(sx + 1, sy + 1, GRID - 2, GRID - 2);
                // 牆內花紋
                const seed = map011State.wallSeedData[gy]?.[gx] || 0;
                if (seed === 1) {
                    ctx.fillStyle = theme.wallDark;
                    ctx.fillRect(sx + 2, sy + 2, 2, 2);
                    ctx.fillRect(sx + GRID - 4, sy + GRID - 4, 2, 2);
                }
            } else {
                // 地板
                ctx.fillStyle = theme.floor;
                ctx.fillRect(sx, sy, GRID, GRID);
                // 地板點
                ctx.fillStyle = theme.wallDark;
                ctx.fillRect(sx + GRID / 2 - 1, sy + GRID / 2 - 1, 2, 2);
            }
        }
    }

    // 傳送門（F1-4）
    if (level < 5) {
        const portal = PORTAL_POSITIONS[level];
        if (portal) {
            const px = originX + portal.gridX * GRID;
            const py = originY + portal.gridY * GRID;
            const pulse = Math.sin(Date.now() / 300) * 0.3 + 0.7;
            ctx.save();
            ctx.globalAlpha = pulse;
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(px + GRID / 2, py + GRID / 2, GRID * 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#aaaaff';
            ctx.beginPath();
            ctx.arc(px + GRID / 2, py + GRID / 2, GRID * 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.restore();
        }
    }

    // Boss NPC（F5）
    if (level === 5) {
        const bx = originX + WITCH_NPC.gridX * GRID;
        const by = originY + WITCH_NPC.gridY * GRID;
        const pulse = Math.sin(Date.now() / 400) * 0.3 + 0.7;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#4cc9f0';
        ctx.beginPath();
        ctx.arc(bx + GRID / 2, by + GRID / 2, GRID * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e0aaff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${GRID * 0.35}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👑', bx + GRID / 2, by + GRID / 2);
        ctx.font = `${GRID * 0.3}px "Microsoft JhengHei"`;
        ctx.fillStyle = '#fff';
        ctx.fillText(WITCH_NPC.label, bx + GRID / 2, by - GRID * 0.2);
        ctx.globalAlpha = 1;
        ctx.restore();
    }

    // 其他玩家
    for (const p of map011Players) {
        if (typeof p.gridX !== 'number' || typeof p.gridY !== 'number') continue;
        const px = originX + p.gridX * GRID;
        const py = originY + p.gridY * GRID;
        ctx.fillStyle = '#ff0';
        ctx.beginPath();
        ctx.arc(px + GRID / 2, py + GRID / 2, GRID * 0.35, 0, Math.PI * 2);
        ctx.fill();
    }

    // HUD 疊加層
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, 30);
    ctx.fillStyle = '#fff';
    ctx.font = '12px "Microsoft JhengHei"';
    ctx.fillText(`第 ${level} 層  ${theme.name}`, 8, 20);

    // 遇敵提示
    if (level < 5) {
        ctx.fillText('點擊 N 鍵或走到怪遇敵', W - 200, 20);
    } else {
        ctx.fillStyle = '#4cc9f0';
        ctx.fillText('點擊女巫挑戰 Boss', W - 180, 20);
    }
}

// --- 導出 mapConfig ---

export const map011Config = {
    mapId: 'map011',
    width: MAP011_W,
    height: MAP011_H,
    currentLevel: 1,

    // 與 map004 兼容的欄位
    collisionMapData: null,
    wallSeedData: null,

    get collisionMap() { return map011State.collisionMapData; },
    get wallSeed() { return map011State.wallSeedData; },
    get theme() { return ELEMENT_THEMES[map011State.currentLevel] || ELEMENT_THEMES[1]; },

    // 初始化
    init(level = 1) {
        initMap011State(level);
        this.currentLevel = level;
    },

    // 進入地圖
    onEnter(level = 1) {
        this.init(level);
        // 顯示 canvas 渲染
        const c = getCanvas();
        c.style.display = 'block';
        updateLocationHud(`神秘的女巫迷宮 第${level}層`);
        return { spawnX: 5, spawnY: 5 };
    },

    // 離開地圖
    onExit() {
        stopMap011RenderLoop();
        this.resetSession();
        const c = getCanvas();
        if (c) c.style.display = 'none';
    },

    // 開始戰鬥
    startBattle(level = null) {
        const lvl = level ?? map011State.currentLevel;
        if (lvl < 5) {
            const tier = getMap011EncounterTier(lvl);
            const qty = 3 + Math.floor(Math.random() * 5); // 3-7
            const enemies = [];
            for (let i = 0; i < qty; i++) {
                enemies.push({
                    battleData: pickMap011Monster(lvl),
                    slotNumber: 31 + i,
                });
            }
            return {
                mapId: 'map011',
                level: lvl,
                enemies,
                noDrops: true,
            };
        } else {
            // F5 Boss 戰
            return {
                mapId: 'map011',
                level: 5,
                enemies: buildWitchBossEnemies(),
                noDrops: false,
                bossKey: 'witch_mystery_boss',
            };
        }
    },

    // Boss 是否已清除
    isBossCleared() {
        return map011State.witchCleared;
    },

    // 標記 Boss 已清除（戰鬥結算後 call）
    markBossCleared() {
        map011State.witchCleared = true;
    },

    // 嘗試與女巫戰鬥（按 N 或點擊 Boss NPC）
    tryWitchBattle() {
        if (map011State.witchCleared) return false;
        if (window.myCurrentParty?.leader && window.myCurrentParty.leader !== window.myId) return false;
        const battleData = this.startBattle(5);
        if (!battleData?.enemies?.length) return false;
        if (typeof window.startEncounterBattle === 'function') {
            window.startEncounterBattle(battleData, battleData);
        }
        return true;
    },

    // 重置本趟 session 狀態
    resetSession() {
        map011State.witchCleared = false;
    },

    // 傳送到下一層
    getNextFloorPortal() {
        const lvl = map011State.currentLevel;
        if (lvl >= 5) return null;
        return { ...PORTAL_POSITIONS[lvl], targetLevel: lvl + 1 };
    },

    // 渲染（外部 loop 驅動時 call）
    render(playerX, playerY) {
        startMap011RenderLoop(playerX, playerY);
    },

    // 渲染靜止
    renderStill(playerX, playerY) {
        stopMap011RenderLoop();
        renderMap011(playerX, playerY);
    },

    // 取得 HUD 顯示
    getLocationLabel() {
        return `神秘的女巫迷宮 第${map011State.currentLevel}層`;
    },
};
