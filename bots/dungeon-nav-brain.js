// dungeon-nav-brain.js - 【終極超穩固安全版】迷宮尋路、動態路徑緩存與高智商開圖大腦
import { portalForFloor, canWalkMap004 } from './map004-collision.js';
import { canDescendFloor } from './dungeon-brain.js';
import { shouldHuntEncounters } from './persona-brain.js';
import { trackPosition, isOscillating } from './explore-brain.js';

// 獲取或初始化 AI 迷宮當前層數的記憶
function getAiMazeMemory(bot, floor) {
  if (!bot.memory) bot.memory = {};
  if (!bot.memory.mazeDiscovery) bot.memory.mazeDiscovery = {};
  if (!bot.memory.mazeDiscovery[floor]) {
    bot.memory.mazeDiscovery[floor] = {
      visited: {},       
      deadEnds: {},      
      stuckCounts: {},   
    };
  }
  return bot.memory.mazeDiscovery[floor];
}

/**
 * 核心迷宮 BFS 尋路：計算由起點到終點的完整格子路徑 (回傳 Array)
 */
function aiFindDungeonFullPath(bot, floor, targetX, targetY) {
  const mem = getAiMazeMemory(bot, floor);
  const startX = bot.gridX;
  const startY = bot.gridY;

  if (startX === targetX && startY === targetY) return [];

  const DIRS = [
    [0, -1], [1, 0], [0, 1], [-1, 0],
    [1, -1], [1, 1], [-1, 1], [-1, -1]
  ];

  let queue = [[startX, startY, []]];
  let visitedNodes = new Set([`${startX},${startY}`]);

  while (queue.length > 0) {
    const [cx, cy, path] = queue.shift();

    if (path.length > 35) continue;

    if (cx === targetX && cy === targetY) {
      return path; 
    }

    for (const [dx, dy] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      const nKey = `${nx},${ny}`;

      if (visitedNodes.has(nKey)) continue;
      if (!canWalkMap004(floor, nx, ny)) continue;
      if (mem.deadEnds[nKey]) continue; 

      visitedNodes.add(nKey);
      queue.push([nx, ny, [...path, [nx, ny]]]); 
    }
  }

  return null; 
}

function backupGreedyStep(bot, floor, targetX, targetY, mem) {
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  let bestStep = { dx: 0, dy: 0 };
  let minScore = Infinity;

  for (const [dx, dy] of DIRS) {
    const nx = bot.gridX + dx;
    const ny = bot.gridY + dy;
    const nKey = `${nx},${ny}`;

    if (!canWalkMap004(floor, nx, ny)) continue;
    if (mem.deadEnds[nKey]) continue;

    const visits = mem.visited[nKey] || 0;
    const dist = Math.abs(targetX - nx) + Math.abs(targetY - ny);
    
    const score = dist + (visits * 5); 
    if (score < minScore) {
      minScore = score;
      bestStep = { dx, dy };
    }
  }
  return bestStep;
}

function findBestExplorationTarget(bot, floor) {
  const mem = getAiMazeMemory(bot, floor);
  
  const portal = portalForFloor(floor);
  const candidates = [
    portal, 
    { gridX: Math.max(2, bot.gridX - 25), gridY: Math.max(2, bot.gridY - 25) },
    { gridX: Math.min(98, bot.gridX + 25), gridY: Math.max(2, bot.gridY - 25) },
    { gridX: Math.max(2, bot.gridX - 25), gridY: Math.min(98, bot.gridY + 25) },
    { gridX: Math.min(98, bot.gridX + 25), gridY: Math.min(98, bot.gridY + 25) },
  ];

  let bestTarget = candidates[0];
  let minVisits = Infinity;

  for (const cand of candidates) {
    if (!canWalkMap004(floor, cand.gridX, cand.gridY)) continue;
    const key = `${cand.gridX},${cand.gridY}`;
    const vCount = mem.visited[key] || 0;
    
    if (vCount < minVisits) {
      minVisits = vCount;
      bestTarget = cand;
    }
  }
  return bestTarget;
}

/**
 * 【對外核心接口】GameBot 喺地下城移動時，每步都會調用此處
 */
export function getDungeonNavStep(bot) {
  trackPosition(bot); 
  const floor = bot.map004Level;
  const mem = getAiMazeMemory(bot, floor);

  bot._dungeonPathCache = bot._dungeonPathCache || [];

  const currentKey = `${bot.gridX},${bot.gridY}`;
  mem.visited[currentKey] = (mem.visited[currentKey] || 0) + 1;

  if (isOscillating(bot)) {
    mem.stuckCounts[currentKey] = (mem.stuckCounts[currentKey] || 0) + 1;
    bot._dungeonPathCache = []; // 清空緩存

    if (mem.stuckCounts[currentKey] >= 3) {
      mem.deadEnds[currentKey] = true;
    }
  } else {
    if (mem.stuckCounts[currentKey] > 0) mem.stuckCounts[currentKey]--;
  }

  let targetX, targetY;
  const descending = canDescendFloor(bot) && floor < bot.targetFloor;

  if (descending) {
    const portal = portalForFloor(floor);
    targetX = portal.gridX;
    targetY = portal.gridY;

    if (Math.abs(bot.gridX - targetX) <= 1 && Math.abs(bot.gridY - targetY) <= 1) {
      bot._dungeonPathCache = []; 
      return { dx: targetX - bot.gridX, dy: targetY - bot.gridY };
    }
  } else {
    const exploreGoal = findBestExplorationTarget(bot, floor);
    targetX = exploreGoal.gridX;
    targetY = exploreGoal.gridY;
  }

  // ✨✨✨ 終極修正區塊：全方位加入非空安全鎖 (Null Guards) ✨✨✨
  if (bot._lastDungeonTargetKey === `${targetX},${targetY}` && bot._dungeonPathCache.length > 0) {
    const nextNode = bot._dungeonPathCache.shift();
    
    // 🛡️ 143 行安全防線：嚴格校驗節點存在，且結構合法才執行解構
    if (nextNode && Array.isArray(nextNode) && nextNode.length >= 2) {
      const dx = nextNode[0] - bot.gridX;
      const dy = nextNode[1] - bot.gridY;

      if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
        return { dx, dy };
      }
    }
    bot._dungeonPathCache = []; // 只要有任何一絲異常，直接安全作廢緩存
  }

  bot._lastDungeonTargetKey = `${targetX},${targetY}`;
  const fullPath = aiFindDungeonFullPath(bot, floor, targetX, targetY);

  if (fullPath && Array.isArray(fullPath) && fullPath.length > 0) {
    bot._dungeonPathCache = fullPath;
    const nextNode = bot._dungeonPathCache.shift();
    
    // 🛡️ 153 行安全防線：雙重確保新生成路徑的第一步合法
    if (nextNode && Array.isArray(nextNode) && nextNode.length >= 2) {
      return { dx: nextNode[0] - bot.gridX, dy: nextNode[1] - bot.gridY };
    }
  }

  return backupGreedyStep(bot, floor, targetX, targetY, mem);
}