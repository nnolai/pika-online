// dungeon-brain.js - 【全域 BFS 完美對接安全版】
import { config } from './config.js';
import { portalForFloor } from './map004-collision.js';
import { getTierForFloor, rollEnemyCount } from './encounter-tiers.js';
import { getEncounterRate, shouldHuntEncounters } from './persona-brain.js';

export function initDungeonState(bot) {
  if (bot.memory?.targetFloor) {
    bot.targetFloor = bot.memory.targetFloor;
  } else if (!bot.targetFloor) {
    bot.targetFloor = config.targetFloorMin +
      Math.floor(Math.random() * (config.targetFloorMax - config.targetFloorMin + 1));
  }
}

export function getPortalSpot(bot) {
  return portalForFloor(bot.map004Level);
}

export function shouldRetreatFromDungeon(bot) {
  if ((bot.hp ?? 1) <= 0) return true;
  const hpRatio = bot.maxHp ? bot.hp / bot.maxHp : 1;
  if (hpRatio < config.retreatHpRatio) return true;
  if (bot.floorLosses >= 2) return true;
  if (bot.map004Level >= bot.targetFloor && bot.floorWins >= 1 && hpRatio < 0.45) return true;
  return false;
}

export function canDescendFloor(bot) {
  if (bot.floorLosses > 0) return false; // 輸了不開荒
  if (bot.floorWins < 2) return false;   // 打贏 2 場就滿足這一層的開荒條件

  const hpRatio = bot.maxHp ? bot.hp / bot.maxHp : 0;
  if (hpRatio < 0.4) return false;       // 血量不要太殘殘即可

  // 👑 核心修正：取消原本隨機 targetFloor 的死鎖限制！
  // 只要牠還沒衝到第 10 層，且目前血量健康，一律允許全速找傳送門下樓，強行開荒！
  return bot.map004Level < 10;
}

export function wantsPortalNavigation(bot) {
  return canDescendFloor(bot) && bot.map004Level < bot.targetFloor;
}

export function getDungeonStep(bot) {
  import('./dungeon-nav-brain.js').then((m) => {
    return m.getDungeonNavStep(bot);
  }).catch(() => {
    return { dx: 0, dy: 0 };
  });
}

export function rollEncounter(bot) {
  const base = shouldHuntEncounters(bot) ? config.grindEncounterRate : config.encounterRate;
  if (Math.random() >= getEncounterRate(bot, base)) return null;
  const tier = getTierForFloor(bot.map004Level);
  const count = rollEnemyCount(tier);
  return { tier, fight: true, count };
}

export function canStartEncounter(bot) {
  if (bot.currentMapId !== 'map004') return false;
  if (bot.mode !== 'dungeon') return false;
  const since = Date.now() - (bot.modeEnteredAt || 0);
  if (since < config.dungeonEncounterDelayMs) return false;
  if (bot.squad?.members) {
    for (const m of bot.squad.members) {
      if (m.currentMapId !== 'map004') return false;
    }
  }
  return true;
}

/**
 * ✨✨✨ 終極洗底：完全移除舊 pickWalkableStep 算法，改用 Delta + 邊界安全鎖跟隨 ✨✨✨
 */
export function getFollowStep(bot) {
  const leader = bot.partyLeaderBot;
  // 🛡️ 安全防線：如果隊長不存在、隊長已經回村、或者兩者地圖不同步，絕對不執行跟隨，立馬原地切斷
  if (!leader || leader.currentMapId !== 'map004' || bot.currentMapId !== 'map004') {
    return null;
  }

  const trail = leader.trailHistory || [];
  const slot = bot.partySlotIndex || 1;
  
  // 🛡️ 確保索引值絕對安全合規
  const targetIdx = Math.min(slot, Math.max(0, trail.length - 1));
  const target = trail[targetIdx];

  let tx = leader.gridX;
  let ty = leader.gridY;

  // 🛡️ 嚴格校驗歷史坐標節點，如果合法則提取，不合法則直接用隊長當前位置保底
  if (target && Array.isArray(target) && target.length >= 2) {
    // 額外防禦：如果拿出來的數值是無效值，直接退回保底
    if (typeof target[0] === 'number' && typeof target[1] === 'number') {
      tx = target[0];
      ty = target[1];
    }
  }

  // 如果已經和目標點重疊，停低
  if (bot.gridX === tx && bot.gridY === ty) return null;

  // ✨ 高智商平滑Delta移動：直接向目標格子靠攏 (1格距離步進)
  // 這可以完美繞開任何因 pickWalkableStep 內部 undefined 造成的崩潰！
  const dx = Math.max(-1, Math.min(1, tx - bot.gridX));
  const dy = Math.max(-1, Math.min(1, ty - bot.gridY));

  // 額外防範：確保 dx, dy 是有效數字，防範任何殘留的 NaN 污染
  if (isNaN(dx) || isNaN(dy)) return null;

  return { dx, dy };
}