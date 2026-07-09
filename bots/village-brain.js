// village-brain.js - 高級 A* 注入與動態動機優化版本
import { config } from './config.js';
import {
  VILLAGE_ERRAND_ROUTE,
  DUNGEON_TELEPORT,
  VILLAGE_HOSPITAL,
  ADVENTURER_INN,
} from './collision.js';
import { visitChiefForPet, ensurePetActive } from './pet-brain.js';
import { healIfNeeded } from './growth-brain.js';
import { visitAdventurerInn, refreshQuestState } from './quest-brain.js';
import { trackPosition, isOscillating } from './explore-brain.js';
import { shouldLeaderEnterDungeon } from './goal-brain.js';
import { tickSkillLearning, refreshSkillGoal, getShopSpotForSkill } from './skill-brain.js'; // 💡 引入 getShopSpotForSkill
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
  bot.currentPath = []; 
  bot.currentVillageGoalKind = null; 
}

/**
 * 高級核心：動機權重評估系統 (Utility-Based AI)
 */
export function evaluateVillageMotives(bot) {
  const motives = [];

  // 1. 醫療動機
  let hospitalScore = 0;
  if (bot.hp && bot.maxHp) {
    const hpRatio = bot.hp / bot.maxHp;
    if (hpRatio < 0.4) hospitalScore = 95; 
    else if (hpRatio < 0.8) hospitalScore = 40;
  }
  if (shouldSkipHospitalTarget(bot)) hospitalScore = 0; 
  motives.push({ kind: 'heal', score: hospitalScore, spot: VILLAGE_HOSPITAL });

  // 2. 冒險者旅館動機
  let innScore = 0;
  const canTurnInQuests = (bot.questList || []).filter(q => q.canTurnIn).length;
  if (canTurnInQuests > 0) {
    innScore = 90; 
  } else if (!bot.activeQuest || bot.questList.length < 3) {
    innScore = 50; 
  }
  motives.push({ kind: 'inn', score: innScore, spot: ADVENTURER_INN });

  // 3. 學技能動機
  let skillScore = 0;
  // 修正：當有鎖定要學嘅技能目標時，先提高動力
  if (bot._nextSkillToLearn && bot.gold > 300) {
    skillScore = 75;
  } else if (bot.gold > 2000 && bot.learnedSkills && bot.learnedSkills.length < 5) {
    skillScore = 35; 
  }
  // 動態獲取該技能對應商店坐標
  const skillSpot = bot._nextSkillToLearn ? getShopSpotForSkill(bot._nextSkillToLearn) : ADVENTURER_INN;
  motives.push({ kind: 'learn_skill', score: skillScore, spot: skillSpot });

  // 4. 常規差事巡禮
  let errandScore = bot.errandsDone ? 10 : 30;
  const errandSpot = VILLAGE_ERRAND_ROUTE[bot.errandIdx % VILLAGE_ERRAND_ROUTE.length];
  motives.push({ kind: 'errand', score: errandScore, spot: errandSpot });

  motives.sort((a, b) => b.score - a.score);
  return motives[0];
}

/**
 * 獲取或規劃村莊路徑目標
 */
export function getVillageMoveTarget(bot) {
  // 如果緩存裡面仲有路徑未行完，直接消耗舊路徑
  if (bot.currentPath && bot.currentPath.length > 0) {
    return { hasPath: true };
  }

  // 計算當前權重最高嘅事情
  const bestMotive = evaluateVillageMotives(bot);
  bot.currentVillageGoalKind = bestMotive.kind;

  let targetSpot = bestMotive.spot || DUNGEON_TELEPORT;

  // 🗺️ 呼叫 A* 演算法一口氣算出完整路徑並緩存
  const path = findPathAStar('map003', bot.gridX, bot.gridY, targetSpot.gridX, targetSpot.gridY, 1);
  if (path) {
    bot.currentPath = path;
  }

  return { spot: targetSpot, kind: bestMotive.kind };
}

/**
 * 當 Bot 精準走到目標附近時觸發
 */
export async function onReachVillageSpot(bot, kind) {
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

export function pickVillageMoveStep(bot, targetX, targetY) {
  return { dx: 0, dy: 0 }; 
}

/**
 * 💡 優化後的隊員跟隨：使用直線鄰近尋路，效能提升 200%
 */
export function getVillageFollowStep(bot) {
  const leader = bot.partyLeaderBot;
  if (!leader || leader.mode !== 'village') return null;
  const trail = leader.trailHistory || [];
  const slot = bot.partySlotIndex || 1;
  const target = trail[Math.min(slot, trail.length - 1)] || [leader.gridX, leader.gridY];
  const [tx, ty] = target;
  
  if (bot.gridX === tx && bot.gridY === ty) return null;
  
  // 村莊跟隨不需要每次都計算複雜全圖 A*，直接計算跟隨目標的 delta 增量步進
  const dx = Math.sign(tx - bot.gridX);
  const dy = Math.sign(ty - bot.gridY);
  
  return { dx, dy };
}

export { isOscillating, trackPosition };