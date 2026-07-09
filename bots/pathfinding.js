// pathfinding.js - 高效 A* 尋路核心（防止死循環與內存爆炸）
import { canWalkOnMap } from './collision.js';

/**
 * A* 尋路演算法核心
 * @param {string} mapId - 'map003' 或 'map004'
 * @param {number} startX - 起點 X
 * @param {number} startY - 起點 Y
 * @param {number} endX - 終點 X
 * @param {number} endY - 終點 Y
 * @param {number} [floor=1] - 層數
 * @returns {Array<[number, number]>|null} 返回路徑座標陣列，找不到返回 null
 */
export function findPathAStar(mapId, startX, startY, endX, endY, floor = 1) {
  // 1. 安全邊界條件
  if (startX === endX && startY === endY) return [];
  if (!canWalkOnMap(mapId, endX, endY, floor)) {
    // 容錯：如果目標點本身撞牆（例如 NPC 企喺櫃枱後面），檢查隔壁 1 格係咪行得通
    const closeDirs = [[0,-1], [1,0], [0,1], [-1,0]];
    let fallbackFound = false;
    for (const [dx, dy] of closeDirs) {
      if (endX + dx === startX && endY + dy === startY) return []; // 已經喺隔壁，直接當到咗
    }
  }

  const openSet = [];
  const closedSet = new Set();

  const startNode = {
    x: startX,
    y: startY,
    g: 0,
    h: Math.abs(endX - startX) + Math.abs(endY - startY),
    f: 0,
    parent: null
  };
  startNode.f = startNode.g + startNode.h;
  openSet.push(startNode);

  // 支援 8 方向移動（直行成本 1，斜行成本 1.4）
  const directions = [
    { dx: 0, dy: -1, cost: 1 }, { dx: 0, dy: 1, cost: 1 },
    { dx: -1, dy: 0, cost: 1 }, { dx: 1, dy: 0, cost: 1 },
    { dx: 1, dy: -1, cost: 1.4 }, { dx: 1, dy: 1, cost: 1.4 },
    { dx: -1, dy: 1, cost: 1.4 }, { dx: -1, dy: -1, cost: 1.4 }
  ];

  // 🛑 核心防禦鎖：限制最大搜尋節點數，杜絕 Event Loop 卡死當機
  const MAX_SEARCH_NODES = 1200;
  let searchCount = 0;

  while (openSet.length > 0) {
    searchCount++;
    if (searchCount > MAX_SEARCH_NODES) {
      // 搜尋超時安全降級：直接走直線
      return null; 
    }

    openSet.sort((a, b) => a.f - b.f);
    const currentNode = openSet.shift();

    // 抵達目標點
    if (currentNode.x === endX && currentNode.y === endY) {
      return reconstructPath(currentNode);
    }

    closedSet.add(`${currentNode.x},${currentNode.y}`);

    for (const dir of directions) {
      const neighborX = currentNode.x + dir.dx;
      const neighborY = currentNode.y + dir.dy;
      const neighborKey = `${neighborX},${neighborY}`;

      if (closedSet.has(neighborKey)) continue;

      // 碰撞檢查
      if (!canWalkOnMap(mapId, neighborX, neighborY, floor)) {
        // 如果是最終目的地（例如 NPC 座標），能走到牠隔壁也算成功
        if (neighborX === endX && neighborY === endY) {
          const finalNode = { x: currentNode.x, y: currentNode.y, parent: currentNode };
          return reconstructPath(finalNode);
        }
        continue;
      }

      const tentativeG = currentNode.g + dir.cost;
      let neighborNode = openSet.find(n => n.x === neighborX && n.y === neighborY);

      if (!neighborNode) {
        neighborNode = {
          x: neighborX,
          y: neighborY,
          g: tentativeG,
          h: Math.abs(endX - neighborX) + Math.abs(endY - neighborY),
          f: 0,
          parent: currentNode
        };
        neighborNode.f = neighborNode.g + neighborNode.h;
        openSet.push(neighborNode);
      } else if (tentativeG < neighborNode.g) {
        neighborNode.g = tentativeG;
        neighborNode.f = neighborNode.g + neighborNode.h;
        neighborNode.parent = currentNode;
      }
    }
  }

  return null; // 找不到路徑
}

function reconstructPath(node) {
  const path = [];
  let current = node;
  while (current !== null) {
    path.unshift([current.x, current.y]);
    current = current.parent;
  }
  path.shift(); // 移除第一個起點座標
  return path;
}