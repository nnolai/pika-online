/**
 * Export map004 authoritative floor collision (mirrors maps/map004.js / bots/map004-collision.js)
 * Usage: node scripts/export-map004-floor.js [level]
 */
const fs = require('fs');
const path = require('path');

const LEVEL = Math.max(1, Math.min(4, parseInt(process.argv[2] || '1', 10)));
const W = 100;
const H = 100;

const FLOOR_PORTAL_CANDIDATES = {
  1: [[91, 88], [86, 92], [78, 90]],
  2: [[12, 91], [91, 12], [84, 84]],
  3: [[28, 82], [82, 28], [45, 75], [75, 45]],
  4: [[10, 88], [88, 10], [92, 85]],
};

const THEMES = {
  1: { name: '地元素', wall: '#39ff14', wallDark: '#091706', floor: '#0c140a' },
  2: { name: '水元素', wall: '#00eeff', wallDark: '#02121c', floor: '#05111a' },
  3: { name: '火元素', wall: '#ff3333', wallDark: '#1c0505', floor: '#140707' },
  4: { name: '風元素', wall: '#ffea00', wallDark: '#1a1a02', floor: '#141407' },
};

function generateAuthoritativeLayer1() {
  const grid = Array(H).fill(0).map(() => Array(W).fill(0));
  for (let i = 0; i < W; i++) {
    grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1;
  }
  for (let r = 2; r < H - 2; r++) {
    for (let c = 2; c < W - 2; c++) {
      if (r % 4 === 0 && c % 6 !== 0 && c > 10 && c < 90) grid[r][c] = 1;
      if (c % 5 === 0 && r % 7 !== 0 && r > 15 && r < 85) grid[r][c] = 1;
      if ((r === 30 || r === 70) && (c > 20 && c < 80) && c % 3 !== 0) grid[r][c] = 1;
      if ((c === 40 || c === 75) && (r > 25 && r < 75) && r % 2 === 0) grid[r][c] = 1;
    }
  }
  return grid;
}

function generateAuthoritativeLayer2() {
  const grid = Array(H).fill(0).map(() => Array(W).fill(0));
  for (let i = 0; i < W; i++) {
    grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1;
  }
  for (let i = 8; i <= 92; i += 8) {
    for (let j = 2; j < 98; j++) { grid[i][j] = 1; grid[j][i] = 1; }
  }
  for (let r = 8; r <= 92; r += 8) {
    for (let c = 8; c <= 92; c += 8) {
      if (c < 92) grid[r - 4][c] = 0;
      if (r < 92) grid[r][c - 4] = 0;
    }
  }
  return grid;
}

function generateAuthoritativeLayer3() {
  const grid = Array(H).fill(0).map(() => Array(W).fill(0));
  for (let i = 0; i < W; i++) {
    grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1;
  }
  for (let r = 2; r < H - 2; r++) {
    for (let c = 2; c < W - 2; c++) {
      if (r % 5 === 0 && c % 5 === 0) { grid[r][c] = 1; grid[r + 1][c] = 1; }
    }
  }
  return grid;
}

function generateAuthoritativeLayer4() {
  const grid = Array(H).fill(0).map(() => Array(W).fill(0));
  for (let i = 0; i < W; i++) {
    grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1;
  }
  for (let r = 2; r < H - 2; r++) {
    for (let c = 2; c < W - 2; c++) {
      if (Math.abs(r - c) === 20 || r % 6 === 0) grid[r][c] = 1;
    }
  }
  return grid;
}

const GENS = [null, generateAuthoritativeLayer1, generateAuthoritativeLayer2, generateAuthoritativeLayer3, generateAuthoritativeLayer4];

function ensure(g, x, y) {
  if (g[y]) g[y][x] = 0;
}

const grid = GENS[LEVEL]();
ensure(grid, 3, 3);
for (let i = 0; i <= 5; i++) ensure(grid, 3 + i, 3);
const portals = FLOOR_PORTAL_CANDIDATES[LEVEL] || FLOOR_PORTAL_CANDIDATES[1];
for (const [px, py] of portals) ensure(grid, px, py);

const out = {
  mapId: 'map004',
  level: LEVEL,
  width: W,
  height: H,
  unitSize: 2,
  wallHeight: 2,
  origin: { gridX: 3, gridY: 3 },
  nextPortals: portals,
  theme: THEMES[LEVEL],
  collision: grid,
};

const fileName = `map004_floor${String(LEVEL).padStart(2, '0')}.json`;
const localDir = path.join(__dirname, '..', 'export_map004');
const godotDir = path.join('C:/Users/mo/OneDrive/文件/molai-online-3d/data');
fs.mkdirSync(localDir, { recursive: true });
fs.mkdirSync(godotDir, { recursive: true });
const json = JSON.stringify(out);
fs.writeFileSync(path.join(localDir, fileName), json);
fs.writeFileSync(path.join(godotDir, fileName), json);
console.log('Wrote', fileName, 'walls≈', grid.flat().filter((v) => v === 1).length);
