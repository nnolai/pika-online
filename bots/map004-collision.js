/** Deterministic map004 wall grids (mirrors maps/map004.js authoritative layers). */

const FLOOR_PORTAL_CANDIDATES = {
  1: [[91, 88], [86, 92], [78, 90]],
  2: [[12, 91], [91, 12], [84, 84]],
  3: [[28, 82], [82, 28], [45, 75], [75, 45]],
  4: [[10, 88], [88, 10], [92, 85]],
};

const layerCache = new Map();

function generateAuthoritativeLayer1() {
  const W = 100, H = 100;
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
  const W = 100, H = 100;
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
  const W = 100, H = 100;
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
  const W = 100, H = 100;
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

const LAYER_GENS = [
  null,
  generateAuthoritativeLayer1,
  generateAuthoritativeLayer2,
  generateAuthoritativeLayer3,
  generateAuthoritativeLayer4,
];

function ensureNodeSafety(grid, gx, gy) {
  if (grid[gy]) grid[gy][gx] = 0;
}

function getLayerGrid(floor) {
  const lvl = Math.max(1, Math.min(4, floor));
  if (!layerCache.has(lvl)) {
    const gen = LAYER_GENS[lvl];
    const grid = gen();
    ensureNodeSafety(grid, 3, 3);
    const portals = FLOOR_PORTAL_CANDIDATES[lvl] || FLOOR_PORTAL_CANDIDATES[1];
    for (const [px, py] of portals) ensureNodeSafety(grid, px, py);
    layerCache.set(lvl, grid);
  }
  return layerCache.get(lvl);
}

export function portalForFloor(floor) {
  const lvl = Math.max(1, Math.min(4, floor));
  const candidates = FLOOR_PORTAL_CANDIDATES[lvl] || FLOOR_PORTAL_CANDIDATES[1];
  const [gx, gy] = candidates[0];
  return { gridX: gx, gridY: gy };
}

export function canWalkMap004(floor, gx, gy) {
  const grid = getLayerGrid(floor);
  if (gy < 0 || gy >= grid.length || gx < 0 || gx >= grid[0].length) return false;
  return grid[gy][gx] === 0;
}

export function randomWalkableMap004(floor, originX, originY, radius = 8) {
  for (let i = 0; i < 40; i++) {
    const gx = originX + Math.floor(Math.random() * radius * 2) - radius;
    const gy = originY + Math.floor(Math.random() * radius * 2) - radius;
    if (canWalkMap004(floor, gx, gy)) return { gridX: gx, gridY: gy };
  }
  return { gridX: originX, gridY: originY };
}

const DIRS = [
  [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1],
];

/** Pick a walkable step; prefers toward target when given. */
export function pickWalkableStep(floor, fromX, fromY, towardX, towardY) {
  const scored = DIRS.map(([dx, dy]) => {
    const nx = fromX + dx;
    const ny = fromY + dy;
    const walkable = canWalkMap004(floor, nx, ny);
    const dist = Math.abs(towardX - nx) + Math.abs(towardY - ny);
    return { dx, dy, walkable, dist };
  });

  const toward = scored.filter((s) => s.walkable).sort((a, b) => a.dist - b.dist);
  if (toward.length && (towardX !== fromX || towardY !== fromY)) {
    const best = toward[0].dist;
    const ties = toward.filter((s) => s.dist === best);
    const pick = ties[Math.floor(Math.random() * ties.length)];
    return { dx: pick.dx, dy: pick.dy };
  }

  const walkable = scored.filter((s) => s.walkable);
  if (!walkable.length) return { dx: 0, dy: 0 };
  const pick = walkable[Math.floor(Math.random() * walkable.length)];
  return { dx: pick.dx, dy: pick.dy };
}
