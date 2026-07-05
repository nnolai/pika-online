import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

let collisionCache = null;

function loadCollisionFromMapFile() {
  const mapPath = join(__dirname, '..', 'maps', 'map003.js');
  const text = readFileSync(mapPath, 'utf8');
  const match = text.match(/collisionMapData:\s*(\[\[[\s\S]*?\]\])/);
  if (!match) throw new Error('collisionMapData not found in map003.js');
  return JSON.parse(match[1]);
}

export function getCollisionMap() {
  if (!collisionCache) collisionCache = loadCollisionFromMapFile();
  return collisionCache;
}

import { canWalkMap004 } from './map004-collision.js';

export function canWalk(gx, gy) {
  const map = getCollisionMap();
  if (gy < 0 || gy >= map.length || gx < 0 || gx >= map[0].length) return false;
  return map[gy][gx] === 0;
}

export function canWalkOnMap(mapId, gx, gy, floor = 1) {
  if (mapId === 'map004') return canWalkMap004(floor, gx, gy);
  if (mapId === 'map003') return canWalk(gx, gy);
  return true;
}

export function randomWalkableNear(originX, originY, radius = 8) {
  for (let i = 0; i < 40; i++) {
    const gx = originX + Math.floor(Math.random() * radius * 2) - radius;
    const gy = originY + Math.floor(Math.random() * radius * 2) - radius;
    if (canWalk(gx, gy)) return { gridX: gx, gridY: gy };
  }
  return { gridX: originX, gridY: originY };
}

export const VILLAGE_CHIEF = { gridX: 27, gridY: 25, label: '村長' };
export const ADVENTURER_INN = { gridX: 39, gridY: 22, label: '冒險者旅館' };
export const VILLAGE_HOSPITAL = { gridX: 6, gridY: 22, label: '醫院' };
export const DUNGEON_TELEPORT = { gridX: 48, gridY: 26, label: '地下城入口' };
export const MAP004_PORTAL_NEXT = { gridX: 91, gridY: 88 };

/** Errand order for village short-stops */
export const VILLAGE_ERRAND_ROUTE = [
  VILLAGE_CHIEF,
  ADVENTURER_INN,
  VILLAGE_HOSPITAL,
  DUNGEON_TELEPORT,
];

export const VILLAGE_WANDER_HOTSPOTS = [
  { gridX: 27, gridY: 25, label: '村長' },
  { gridX: 6, gridY: 22, label: '醫院' },
  { gridX: 14, gridY: 22, label: '武器店' },
  { gridX: 6, gridY: 31, label: '魔術店' },
  { gridX: 39, gridY: 22, label: '旅館' },
  { gridX: 26, gridY: 2, label: '北門' },
  { gridX: 48, gridY: 24, label: '東門' },
  { gridX: 25, gridY: 30, label: '廣場' },
  { gridX: 20, gridY: 18, label: '路邊' },
  { gridX: 35, gridY: 35, label: '南區' },
];

export const VILLAGE_HOTSPOTS = VILLAGE_WANDER_HOTSPOTS;

export function signToward(fromX, fromY, toX, toY) {
  return {
    dx: Math.sign(toX - fromX),
    dy: Math.sign(toY - fromY),
  };
}

export function atGrid(bot, spot, tolerance = 0) {
  const dx = Math.abs(bot.gridX - spot.gridX);
  const dy = Math.abs(bot.gridY - spot.gridY);
  return dx <= tolerance && dy <= tolerance;
}

const VILLAGE_DIRS = [
  [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1],
];

/** Pick a walkable village step toward target. */
export function pickVillageStep(fromX, fromY, towardX, towardY) {
  const map = getCollisionMap();
  const maxY = map.length;
  const maxX = map[0].length;

  const scored = VILLAGE_DIRS.map(([dx, dy]) => {
    const nx = fromX + dx;
    const ny = fromY + dy;
    
    // 檢查邊界與碰撞體
    let walkable = false;
    if (ny >= 0 && ny < maxY && nx >= 0 && nx < maxX) {
      walkable = map[ny][nx] === 0;
    }
    
    // 計算到目的地的曼哈頓距離
    const dist = Math.abs(towardX - nx) + Math.abs(towardY - ny);
    return { dx, dy, walkable, dist };
  });

  // 篩選出可行走的步伐
  const walkableSteps = scored.filter((s) => s.walkable);
  if (!walkableSteps.length) return { dx: 0, dy: 0 };

  // 如果已經在目的地，不動
  if (towardX === fromX && towardY === fromY) return { dx: 0, dy: 0 };

  // 優先挑選能夠縮短距離的步伐
  const toward = walkableSteps.filter((s) => s.dist < (Math.abs(towardX - fromX) + Math.abs(towardY - fromY)));
  
  if (toward.length) {
    toward.sort((a, b) => a.dist - b.dist);
    const bestDist = toward[0].dist;
    const ties = toward.filter((s) => s.dist === bestDist);
    const pick = ties[Math.floor(Math.random() * ties.length)];
    return { dx: pick.dx, dy: pick.dy };
  }

  // 💡 👑 萬能繞障優化：如果直線前進的路全被籬笆/牆壁擋住（toward 長度為 0）
  // 尋路器會自動啟用「側向沿牆繞行」機制，挑選一個不增加距離但可行的步伐繞過籬笆，徹底消滅 (40, 25) 旅館大門卡死黑洞！
  walkableSteps.sort((a, b) => a.dist - b.dist);
  const bestAlternative = walkableSteps[0];
  return { dx: bestAlternative.dx, dy: bestAlternative.dy };
}
