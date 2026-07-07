import { config } from './config.js';
import {
  VILLAGE_ERRAND_ROUTE,
  DUNGEON_TELEPORT,
  atGrid,
} from './collision.js';
import { visitChiefForPet, ensurePetActive } from './pet-brain.js';
import { healIfNeeded } from './growth-brain.js';
import {
  visitAdventurerInn,
  refreshQuestState,
} from './quest-brain.js';
import {
  trackPosition,
  isOscillating,
} from './explore-brain.js';
import { shouldLeaderEnterDungeon } from './goal-brain.js';
import { tickSkillLearning, refreshSkillGoal } from './skill-brain.js';
import { shouldSkipHospitalTarget } from './heal-brain.js';
import { findPathAStar } from './pathfinding.js';

export function initVillageState(bot) {
  bot.errandIdx = 0;
  bot.dwellUntil = 0;
  bot.errandsDone = false;
  bot.questList = bot.questList || [];
  bot.activeQuest = bot.activeQuest || null;
  bot.lastMoveAt = Date.now();
  bot.lastPositions = [];
  bot._processingSpot = false;
  
  // ✨ 新增：用於儲存 A* 完整路徑的緩存陣列
  bot.currentPath = []; 
  // ✨ 新增：紀錄當前鎖定的村莊目標類型
  bot.currentVillageGoalKind = null; 
}

/**
 * ✨ 高級核心：動機權重評估系統 (Utility-Based AI)
 * 根據 Bot 當前狀態，計算出各個村莊目標的「渴望度分數」(0 ~ 100)
 */
export function evaluateVillageMotives(bot) {
  const motives = [];

  // 1. 醫療動機 (根據殘血/殘魔比例，越殘分越高)
  let hospitalScore = 0;
  if (bot.hp && bot.maxHp) {
    const hpRatio = bot.hp / bot.maxHp;
    if (hpRatio < 0.4) hospitalScore = 95; // 嚴重殘血，極高優先權
    else if (hpRatio < 0.8) hospitalScore = 40;
  }
  if (shouldSkipHospitalTarget(bot)) hospitalScore = 0; // 保險鎖定
  motives.push({ kind: 'heal', score: hospitalScore, label: '醫院' });

  // 2. 冒險者旅館動機 (根據身上有沒有「可以交」的印記任務)
  let innScore = 0;
  const canTurnInQuests = (bot.questList || []).filter(q => q.canTurnIn).length;
  if (canTurnInQuests > 0) {
    innScore = 90; // 有任務即刻要去交，優先度極高
  } else if (!bot.activeQuest || bot.questList.length < 3) {
    innScore = 50; // 任務欄空空地，去睇吓有乜任接
  }
  motives.push({ kind: 'inn', score: innScore, label: '冒險者旅館' });

  // 3. 學技能動機
  let skillScore = 0;
  if (bot.gold > 5000 && bot.learnedSkills && bot.learnedSkills.length < 5) {
    skillScore = 35; 
  }
  motives.push({ kind: 'learn_skill', score: skillScore, label: '技能導師' });

  // 4. 基礎常規巡邏巡禮 (當上面所有緊急事情都無發生，就跑常規 errand 流程)
  // 如果所有人都跑完常規差事，代表準備好入地下城
  let errandScore = bot.errandsDone ? 10 : 30;
  motives.push({ kind: 'errand', score: errandScore, label: '常規差事' });

  // 排序選出最高分的動機
  motives.sort((a, b) => b.score - a.score);
  return motives[0];
}

/**
 * 獲取或規劃村莊路徑目標
 */
export function getVillageMoveTarget(bot) {
  // 💡 如果緩存裡面仲有路徑未行完，直接沿用舊目標，唔做重複計算
  if (bot.currentPath && bot.currentPath.length > 0) {
    return { hasPath: true };
  }

  // 計算當前權重最高嘅事情
  const bestMotive = evaluateVillageMotives(bot);
  bot.currentVillageGoalKind = bestMotive.kind;

  // 根據標籤搵出該 NPC / 地點喺 VILLAGE_ERRAND_ROUTE 嘅座標
  let targetSpot = null;
  
  if (bestMotive.kind === 'errand') {
    // 跑常規巡邏路線
    targetSpot = VILLAGE_ERRAND_ROUTE[bot.errandIdx % VILLAGE_ERRAND_ROUTE.length];
  } else {
    // 根據功能標籤搵對應座標
    targetSpot = VILLAGE_ERRAND_ROUTE.find(spot => spot.label.includes(bestMotive.label));
  }

  // 如果找不到，預設去傳送點準備入地下城
  if (!targetSpot) {
    targetSpot = VILLAGE_ERRAND_ROUTE.find(spot => spot.label.includes('地下城入口')) || { gridX: 6, gridY: 22 };
  }

  // 🗺️ 呼叫 A* 演算法一口氣算出完整路徑
  const path = findPathAStar('map003', bot.gridX, bot.gridY, targetSpot.gridX, targetSpot.gridY, 1);
  if (path) {
    bot.currentPath = path;
  }

  return { spot: targetSpot, kind: bestMotive.kind };
}

/**
 * 當 Bot 經 A* 精準走到目標附近時觸發
 */
export async function onReachVillageSpot(bot, kind) {
  // 清空路徑緩存
  bot.currentPath = [];

  if (kind === 'heal') {
    await healIfNeeded(bot);
    bot.dwellUntil = Date.now() + 800;
    return null;
  }

  if (kind === 'learn_skill') {
    bot.dwellUntil = Date.now() + config.shopDwellMs;
    await tickSkillLearning(bot);
    return null;
  }

  if (kind === 'inn') {
    await visitAdventurerInn(bot);
    bot.dwellUntil = Date.now() + config.villagePurposeDwellMs;
    return null;
  }

  if (kind === 'errand') {
    const spot = VILLAGE_ERRAND_ROUTE[bot.errandIdx % VILLAGE_ERRAND_ROUTE.length];
    
    console.log(`[${bot.charName}] 執行常規巡邏: ${spot.label}`);
    
    if (spot.label === '村長') {
      await visitChiefForPet(bot);
      bot.hasPet = true;
    } else if (spot.label === '冒險者旅館' || spot.label === '旅館') {
      await visitAdventurerInn(bot);
    } else if (spot.label === '醫院' || spot.label === '醫館') {
      await healIfNeeded(bot);
      await ensurePetActive(bot);
    } else if (spot.label === '地下城入口' || spot.label === '傳送點') {
      bot.errandsDone = true;
      await refreshQuestState(bot);
      await refreshSkillGoal(bot);
      if (shouldLeaderEnterDungeon(bot)) {
        return 'enter_dungeon';
      }
    }
    
    bot.errandIdx++;
    if (bot.errandIdx >= VILLAGE_ERRAND_ROUTE.length) bot.errandsDone = true;
  }

  // 如果判定可以入地下城
  if (bot.isPartyLeader && (bot.errandsDone || kind === 'enter_dungeon')) {
    if (shouldLeaderEnterDungeon(bot)) return 'enter_dungeon';
  }

  return null;
}

export async function tickVillageDwell(bot) {
  if (bot.dwellUntil && Date.now() < bot.dwellUntil) return;
  bot.dwellUntil = 0;
}

export function tickVillageQuestRefresh(bot) {
  const staggerInterval = 60_000 + ((bot.index || 0) * 3000);
  if (!bot._lastQuestRefresh || Date.now() - bot._lastQuestRefresh > staggerInterval) {
    bot._lastQuestRefresh = Date.now();
    refreshQuestState(bot).catch((err) => {
      console.warn(`[${bot.username}] quest refresh:`, err.message);
    });
    refreshSkillGoal(bot).catch(() => {});
  }
}

// 💡 此函數依家由 A* 全權處理，交由主腳本直接消耗緩存路徑
export function pickVillageMoveStep(bot, targetX, targetY) {
  return { dx: 0, dy: 0 }; 
}

export function getVillageFollowStep(bot) {
  const leader = bot.partyLeaderBot;
  if (!leader || leader.mode !== 'village') return null;
  const trail = leader.trailHistory || [];
  const slot = bot.partySlotIndex || 1;
  const target = trail[Math.min(slot, trail.length - 1)] || [leader.gridX, leader.gridY];
  const [tx, ty] = target;
  if (bot.gridX === tx && bot.gridY === ty) return null;
  
  // 跟隨也使用基礎 A* 做鄰近尋路
  return findPathAStar('map003', bot.gridX, bot.gridY, tx, ty, 1)?.[0] 
    ? { dx: findPathAStar('map003', bot.gridX, bot.gridY, tx, ty, 1)[0][0] - bot.gridX, dy: findPathAStar('map003', bot.gridX, bot.gridY, tx, ty, 1)[0][1] - bot.gridY }
    : null;
}

export { isOscillating, trackPosition };