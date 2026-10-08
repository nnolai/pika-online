/**
 * map004 樓層可達性驗證（reachability audit）
 *
 * 直接抽取 maps/map004.js 入面真實嘅迷宮生成 + 通道開挖邏輯嚟跑，
 * 唔會因為「測試版自己重寫一次 pipeline」而測錯嘢。
 *
 * 對每層 1..MAP004_MAX_FLOOR 檢查：
 *   1. 入口 (3,3) 係咪空格
 *   2. 下一層傳送點係咪由入口行得到（boss 層 / 頂層應該冇傳送點）
 *   3. boss 樓層：守衛格係咪空格，而且玩家企得到守衛面前
 *      （pickFloorNpcFromPointer 只接受曼哈頓距離 <= MAP004_NPC_PICK_MAX_DIST）
 *
 * 用法： node test/map004-reachability.mjs
 * 有任何一層行唔到就 exit 1。
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { seedTrailHistory } from '../modules/party_trail.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MAP004_PATH = path.join(ROOT, 'maps', 'map004.js');
const SLICE_PATH = path.join(__dirname, '_map004_slice.mjs');

const src = fs.readFileSync(MAP004_PATH, 'utf8');

/** 由 `startMarker` 起 brace-match 到對應嘅 `}`（忽略字串／模板內嘅括號） */
function extractBalanced(startMarker, openToken, closeToken) {
    const start = src.indexOf(startMarker);
    if (start < 0) throw new Error(`marker not found: ${startMarker}`);
    const open = src.indexOf(openToken, start);
    if (open < 0) throw new Error(`open token not found after: ${startMarker}`);
    let depth = 0;
    for (let i = open; i < src.length; i++) {
        const ch = src[i];
        if (ch === openToken) depth++;
        else if (ch === closeToken) {
            depth--;
            if (depth === 0) return src.slice(start, i + 1);
        }
    }
    throw new Error(`unbalanced braces after: ${startMarker}`);
}

function sliceBetween(startMarker, endMarker) {
    const start = src.indexOf(startMarker);
    const end = src.indexOf(endMarker, start);
    if (start < 0 || end < 0) throw new Error(`cannot slice ${startMarker} -> ${endMarker}`);
    return src.slice(start, end);
}

const constants = sliceBetween('const MAP004_MAX_FLOOR = 56;', 'function getMap004StepDuration');
const core = sliceBetween('function generateAuthoritativeLayer1()', 'const FLOOR5_GUARD_ENEMIES');
const gatherHelpers = [
    extractBalanced('function getDailyDateKey()', '{', '}'),
    extractBalanced('function dailyGatherSeed(', '{', '}'),
    extractBalanced('function pickDailyGatherPosition(', '{', '}'),
].join('\n\n');

// generateLayer 係 object literal 入面嘅 method：抽完要剝走 `generateLayer: function(level) {` 前綴同收尾 `}`
const generateLayerSrc = extractBalanced('    generateLayer: function(level) {', '{', '}');
const bodyStart = generateLayerSrc.indexOf('{');
const generateLayerFn = `function generateLayer(level) ${generateLayerSrc.slice(bodyStart)}`;

fs.writeFileSync(SLICE_PATH, [
    `import { DEEP_ELEMENT_THEMES, DEEP_FLOOR_PORTAL_CANDIDATES, resolveDeepLayerGenerator } from '../maps/map004_deep.js';`,
    `import { seedTrailHistory } from '../modules/party_trail.js';`,
    `const PARTY_SPAWN_MAX_SLOTS = 5;`,
    `const PARTY_ENTRY_DX = 1;`,
    `const PARTY_ENTRY_DY = 0;`,
    constants,
    core,
    gatherHelpers,
    generateLayerFn,
    `export { generateLayer, resolveLayerGenerator, floodReachableCells, isOrthogonallyReachable, hasReachableCellNear, MAP004_MAX_FLOOR, MAP004_BOSS_FLOORS, MAP004_GUARD_KEY_BY_FLOOR, MAP004_NPC_PICK_MAX_DIST, DEEP_ELEMENT_THEMES };`,
    '',
].join('\n\n'), 'utf8');

const M = await import(pathToFileURL(SLICE_PATH).href);

const GUARD_POS = {
    5: [50, 46], 10: [50, 48], 15: [50, 48], 20: [50, 48], 25: [50, 48], 30: [50, 48],
    35: [50, 48], 40: [50, 48], 45: [50, 48], 50: [50, 48], 55: [50, 48],
};

/** 真實 map004Config 嘅純邏輯部分（generateLayer 用到嘅 field） */
function makeStub() {
    const themes = { 1: null, 2: null, 3: null, 4: null, 5: null };
    const stub = {
        width: 100,
        height: 100,
        unitSize: 2,
        wallHeight: 2,
        theme: {},
        elementThemes: themes,
        collisionMapData: [],
        wallSeedData: [],
        nextLevelPortal: { gridX: -1, gridY: -1, active: false },
        treasureChest: { gridX: 50, gridY: 50 },
        origin_point: { gridX: 3, gridY: 3 },
        three: {},                       // 冇 scene → generateLayer 唔會掂 DOM
        ensureNodeSafety(gx, gy) { if (this.collisionMapData[gy]) this.collisionMapData[gy][gx] = 0; },
        ensurePartySpawnCorridor(originGx, originGy, maxSlots, entryDx, entryDy) {
            for (const [gx, gy] of seedTrailHistory(originGx, originGy, entryDx, entryDy, maxSlots)) {
                if (gy >= 0 && gy < this.height && gx >= 0 && gx < this.width) this.ensureNodeSafety(gx, gy);
            }
        },
    };
    for (const key of Object.values(M.MAP004_GUARD_KEY_BY_FLOOR)) stub[key] = null;
    for (const lv of M.MAP004_BOSS_FLOORS) stub[`floor${lv}BossCleared`] = false;
    for (const f of ['dailyGatherWood', 'dailyGatherOre', 'dailyGatherThread', 'dailyGatherFur',
        'deepGatherWoodLv2', 'deepGatherThreadLv2', 'deepGatherOreLv2', 'deepGatherFurLv2',
        'deepGatherWoodLv3', 'deepGatherThreadLv3', 'deepGatherOreLv3', 'deepGatherFurLv3',
        'deepGatherWoodLv4', 'deepGatherThreadLv4', 'deepGatherOreLv4', 'deepGatherFurLv4',
        'deepGatherWoodLv5', 'deepGatherThreadLv5', 'deepGatherOreLv5', 'deepGatherFurLv5',
        'deepGatherWoodLv6', 'deepGatherThreadLv6', 'deepGatherOreLv6', 'deepGatherFurLv6']) {
        stub[f] = null;
    }
    return stub;
}

// resolveThemeIndex(1..5) -> 1..5；6..56 -> level。build 一個夠用嘅 theme table
const ELEMENT_THEME_FALLBACK = { name: 'x', wall: '#fff', wallDark: '#000', floor: '#111' };
function installThemes(stub) {
    for (let lv = 1; lv <= 5; lv++) {
        stub.elementThemes[lv] = { ...ELEMENT_THEME_FALLBACK, name: `L${lv}` };
    }
    for (let lv = 6; lv <= M.MAP004_MAX_FLOOR; lv++) {
        stub.elementThemes[lv] = M.DEEP_ELEMENT_THEMES[lv] || { ...ELEMENT_THEME_FALLBACK, name: `L${lv}` };
    }
}

function reachableFromOrigin(grid, width, height, sx, sy) {
    const seen = new Set([`${sx},${sy}`]);
    const q = [[sx, sy]];
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    while (q.length) {
        const [x, y] = q.shift();
        for (const [dx, dy] of dirs) {
            const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
            if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1) continue;
            if (seen.has(k) || grid[ny][nx] !== 0) continue;
            seen.add(k); q.push([nx, ny]);
        }
    }
    return seen;
}

const failures = [];
const rows = [];

for (let level = 1; level <= M.MAP004_MAX_FLOOR; level++) {
    const stub = makeStub();
    installThemes(stub);
    // 守衛座標由 map004.js 真實設定（全部係 50,46 / 50,48）
    for (const [lv, [gx, gy]] of Object.entries(GUARD_POS)) {
        stub[M.MAP004_GUARD_KEY_BY_FLOOR[lv]] = { gridX: gx, gridY: gy };
    }

    M.generateLayer.call(stub, level);

    const grid = stub.collisionMapData;
    const reach = reachableFromOrigin(grid, stub.width, stub.height, stub.origin_point.gridX, stub.origin_point.gridY);
    const originOpen = grid[stub.origin_point.gridY][stub.origin_point.gridX] === 0;
    if (!originOpen) failures.push(`floor ${level}: entry cell (3,3) is a wall`);

    const isBoss = M.MAP004_BOSS_FLOORS.includes(level);
    const isTop = level === M.MAP004_MAX_FLOOR;
    const portal = stub.nextLevelPortal;

    let portalState;
    if (isBoss || isTop) {
        portalState = portal.active ? 'SHOULD BE OFF <<<' : 'none (ok)';
        if (portal.active) failures.push(`floor ${level}: boss/top floor must not have a next-level portal`);
    } else if (!portal.active) {
        portalState = 'MISSING <<<';
        failures.push(`floor ${level}: no next-level portal assigned`);
    } else {
        const ok = reach.has(`${portal.gridX},${portal.gridY}`);
        portalState = `${portal.gridX},${portal.gridY} ${ok ? 'ok' : 'UNREACHABLE <<<'}`;
        if (!ok) failures.push(`floor ${level}: next-level portal (${portal.gridX},${portal.gridY}) unreachable from entry`);
    }

    let guardState = '-';
    if (isBoss) {
        const [gx, gy] = GUARD_POS[level];
        const cellOpen = grid[gy][gx] === 0;
        const clickable = M.hasReachableCellNear(grid, stub.width, stub.height,
            stub.origin_point.gridX, stub.origin_point.gridY, gx, gy);
        guardState = `${gx},${gy} cell=${cellOpen ? 'ok' : 'WALL <<<'} click=${clickable ? 'ok' : 'UNREACHABLE <<<'}`;
        if (!cellOpen) failures.push(`floor ${level}: guard cell (${gx},${gy}) is a wall`);
        if (!clickable) failures.push(`floor ${level}: cannot stand within ${M.MAP004_NPC_PICK_MAX_DIST} of guard (${gx},${gy}) -> boss not clickable`);
    }

    rows.push({
        floor: level,
        reachable: reach.size,
        portal: portalState,
        guard: guardState,
    });
}

console.log('map004 floor reachability audit  (entry = 3,3)\n');
console.log('floor  walkable  next-level portal                guard');
console.log('-----  --------  -------------------------------  --------------------------------');
for (const r of rows) {
    console.log(
        `${String(r.floor).padStart(5)}  ${String(r.reachable).padStart(8)}  ${r.portal.padEnd(31)}  ${r.guard}`
    );
}

console.log(`\nchecked floors 1..${M.MAP004_MAX_FLOOR}, boss floors: ${M.MAP004_BOSS_FLOORS.join(', ')}`);
if (failures.length === 0) {
    console.log('\nPASS - every floor is walkable: entry -> next-level portal, and entry -> boss guard.');
} else {
    console.log(`\nFAIL - ${failures.length} problem(s):`);
    for (const f of failures) console.log(`  - ${f}`);
}
process.exit(failures.length === 0 ? 0 : 1);
