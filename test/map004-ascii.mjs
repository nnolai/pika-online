/**
 * 印出 map004 某層嘅 ASCII 地圖，順便畫出由入口行去 boss 嘅實際最短路徑，
 * 方便肉眼確認「通道真係開到 boss 度」。
 *
 * 用法： node test/map004-ascii.mjs [floor]      (預設 20)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { seedTrailHistory } from '../modules/party_trail.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAP004_PATH = path.join(__dirname, '..', 'maps', 'map004.js');
const SLICE_PATH = path.join(__dirname, '_map004_ascii_slice.mjs');

const src = fs.readFileSync(MAP004_PATH, 'utf8');

function sliceBetween(a, b) {
    const s = src.indexOf(a);
    const e = src.indexOf(b, s);
    if (s < 0 || e < 0) throw new Error(`cannot slice ${a} -> ${b}`);
    return src.slice(s, e);
}
function extractBalanced(marker, open, close) {
    const s = src.indexOf(marker);
    const o = src.indexOf(open, s);
    let depth = 0;
    for (let i = o; i < src.length; i++) {
        if (src[i] === open) depth++;
        else if (src[i] === close) { depth--; if (depth === 0) return src.slice(s, i + 1); }
    }
    throw new Error(`unbalanced: ${marker}`);
}

const gl = extractBalanced('    generateLayer: function(level) {', '{', '}');
fs.writeFileSync(SLICE_PATH, [
    `import { DEEP_ELEMENT_THEMES, DEEP_FLOOR_PORTAL_CANDIDATES, resolveDeepLayerGenerator } from '../maps/map004_deep.js';`,
    `const PARTY_SPAWN_MAX_SLOTS = 5, PARTY_ENTRY_DX = 1, PARTY_ENTRY_DY = 0;`,
    sliceBetween('const MAP004_MAX_FLOOR = 56;', 'function getMap004StepDuration'),
    sliceBetween('function generateAuthoritativeLayer1()', 'const FLOOR5_GUARD_ENEMIES'),
    extractBalanced('function getDailyDateKey()', '{', '}'),
    extractBalanced('function dailyGatherSeed(', '{', '}'),
    extractBalanced('function pickDailyGatherPosition(', '{', '}'),
    `function generateLayer(level) ${gl.slice(gl.indexOf('{'))}`,
    `export { generateLayer, MAP004_MAX_FLOOR, MAP004_BOSS_FLOORS, MAP004_GUARD_KEY_BY_FLOOR, DEEP_ELEMENT_THEMES };`,
    '',
].join('\n\n'), 'utf8');

const M = await import(pathToFileURL(SLICE_PATH).href);
const GUARD_POS = {
    5: [50, 46], 10: [50, 48], 15: [50, 48], 20: [50, 48], 25: [50, 48], 30: [50, 48],
    35: [50, 48], 40: [50, 48], 45: [50, 48], 50: [50, 48], 55: [50, 48],
};

const level = Number(process.argv[2] || 20);
const fallback = { name: 'x', wall: '#fff', wallDark: '#000', floor: '#111' };
const stub = {
    width: 100, height: 100, theme: {}, elementThemes: {}, collisionMapData: [], wallSeedData: [],
    nextLevelPortal: { gridX: -1, gridY: -1, active: false },
    treasureChest: { gridX: 50, gridY: 50 },
    origin_point: { gridX: 3, gridY: 3 },
    three: {},
    ensureNodeSafety(gx, gy) { if (this.collisionMapData[gy]) this.collisionMapData[gy][gx] = 0; },
    ensurePartySpawnCorridor(ox, oy, n, dx, dy) {
        for (const [gx, gy] of seedTrailHistory(ox, oy, dx, dy, n)) this.ensureNodeSafety(gx, gy);
    },
};
for (let lv = 1; lv <= 5; lv++) stub.elementThemes[lv] = { ...fallback, name: `L${lv}` };
for (let lv = 6; lv <= M.MAP004_MAX_FLOOR; lv++) stub.elementThemes[lv] = M.DEEP_ELEMENT_THEMES[lv] || { ...fallback, name: `L${lv}` };
for (const key of Object.values(M.MAP004_GUARD_KEY_BY_FLOOR)) stub[key] = null;
for (const [lv, pos] of Object.entries(GUARD_POS)) {
    stub[M.MAP004_GUARD_KEY_BY_FLOOR[lv]] = { gridX: pos[0], gridY: pos[1] };
}
for (const lv of M.MAP004_BOSS_FLOORS) stub[`floor${lv}BossCleared`] = false;

M.generateLayer.call(stub, level);

const grid = stub.collisionMapData;
const W = stub.width;
const H = stub.height;
const start = [stub.origin_point.gridX, stub.origin_point.gridY];
const gpos = GUARD_POS[level] || null;

const prev = new Map();
const q = [start];
const seen = new Set([`${start[0]},${start[1]}`]);
while (q.length) {
    const [x, y] = q.shift();
    if (gpos && x === gpos[0] && y === gpos[1]) break;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nx = x + dx;
        const ny = y + dy;
        const k = `${nx},${ny}`;
        if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue;
        if (seen.has(k) || grid[ny][nx] !== 0) continue;
        seen.add(k);
        prev.set(k, [x, y]);
        q.push([nx, ny]);
    }
}

const onPath = new Set();
if (gpos) {
    let cur = `${gpos[0]},${gpos[1]}`;
    if (seen.has(cur)) {
        while (cur) {
            onPath.add(cur);
            const p = prev.get(cur);
            cur = p ? `${p[0]},${p[1]}` : null;
        }
    }
}

console.log(`map004 ${level}F   #=wall  .=floor  ~=path  S=entry  B=boss  T=next-floor portal  $=chest\n`);
let out = '';
for (let r = 0; r < H; r++) {
    let line = '';
    for (let c = 0; c < W; c++) {
        const k = `${c},${r}`;
        if (r === start[1] && c === start[0]) line += 'S';
        else if (gpos && r === gpos[1] && c === gpos[0]) line += 'B';
        else if (stub.nextLevelPortal.active && r === stub.nextLevelPortal.gridY && c === stub.nextLevelPortal.gridX) line += 'T';
        else if (r === stub.treasureChest.gridY && c === stub.treasureChest.gridX) line += '$';
        else if (onPath.has(k)) line += '~';
        else line += grid[r][c] === 1 ? '#' : '.';
    }
    out += line + '\n';
}
process.stdout.write(out);
console.log(`\nentry -> boss shortest path: ${onPath.size} cells ${gpos ? `to (${gpos[0]},${gpos[1]})` : '(no boss on this floor)'}`);
console.log(`entry -> next-floor portal: ${stub.nextLevelPortal.active ? `(${stub.nextLevelPortal.gridX},${stub.nextLevelPortal.gridY})` : 'none (boss/top floor)'}`);
