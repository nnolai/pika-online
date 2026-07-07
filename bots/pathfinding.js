import { canWalkOnMap } from './collision.js';

/**
 * A* 尋路演算法核心
 * @param {string} mapId - 當前地圖 ID (例如 'map003')
 * @param {number} startX - 起點 X 座標
 * @param {number} startY - 起點 Y 座標
 * @param {number} endX - 終點 X 座標
 * @param {number} endY - 終點 Y 座標
 * @param {number} [floor=1] - 地下城層數 (村莊預設為 1)
 * @returns {Array<[number, number]>|null} 返回一條座標陣列 [[x1,y1], [x2,y2]...]，如果找不到路徑則返回 null
 */
export function findPathAStar(mapId, startX, startY, endX, endY, floor = 1) {
  // 如果起點等於終點，直接返回空路徑
  if (startX === endX && startY === endY) return [];

  // 如果終點本身就無法行走，直接返回 null
  if (!canWalkOnMap(mapId, endX, endY, floor)) return null;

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

  // 四個移動方向：上、下、左、右
  const directions = [
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 }
  ];

  // 為了防止極端情況下死循環，設定最大搜尋節點數 (村莊地圖一般 50x50，2000 步絕對足夠)
  const MAX_SEARCH_NODES = 2000;
  let searchCount = 0;

  while (openSet.length > 0) {
    searchCount++;
    if (searchCount > MAX_SEARCH_NODES) return null; // 搜尋超時安全機制

    // 取得目前 f 值最低的節點
    openSet.sort((a, b) => a.f - b.f);
    const currentNode = openSet.shift();

    // 抵達終點附近的判定 (因為有些 NPC 是站在障礙物上，走到隔壁格就當作到了)
    if (currentNode.x === endX && currentNode.y === endY) {
      return reconstructPath(currentNode);
    }

    closedSet.add(`${currentNode.x},${currentNode.y}`);

    // 檢查四周鄰居
    for (const dir of directions) {
      const neighborX = currentNode.x + dir.dx;
      const neighborY = currentNode.y + dir.dy;
      const neighborKey = `${neighborX},${neighborY}`;

      if (closedSet.has(neighborKey)) continue;

      // 呼叫你原本 collision.js 裡面的碰撞地圖檢查
      if (!canWalkOnMap(mapId, neighborX, neighborY, floor)) {
        // 如果是最終目標點，且我們已經在隔壁格，也算成功（適用於站在障礙物/櫃檯後面的 NPC）
        if (neighborX === endX && neighborY === endY) {
          const finalNode = { x: neighborX, y: neighborY, parent: currentNode };
          return reconstructPath(finalNode);
        }
        continue;
      }

      const tentativeG = currentNode.g + 1;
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
  // 移除第一個節點（因為第一個是 Bot 當前的起點，不需要對自己行一步）
  path.shift();
  return path;
}