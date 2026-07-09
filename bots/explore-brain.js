// explore-brain.js - 記憶足跡追蹤與村莊 A* 目標路徑調配大腦
import { 
  DUNGEON_TELEPORT, 
  VILLAGE_HOSPITAL, 
  ADVENTURER_INN, 
  VILLAGE_ERRAND_ROUTE 
} from './collision.js';
import { getCurrentGoal } from './goal-brain.js';
import { needsEmergencyHeal, shouldSkipHospitalTarget } from './heal-brain.js';
import { getShopSpotForSkill } from './skill-brain.js';
import { needsInnVisit, getInnSpot } from './quest-brain.js';
import { findPathAStar } from './pathfinding.js'; // 💡 引入啱啱起好嘅 A* 核心

// === 1. 基礎足跡記憶與鬼打牆檢測 ===
export function trackPosition(bot) {
  bot.lastPositions = bot.lastPositions || [];
  bot.lastPositions.push([bot.gridX, bot.gridY]);
  if (bot.lastPositions.length > 8) bot.lastPositions.shift();
}

export function isOscillating(bot) {
  const p = bot.lastPositions || [];
  if (p.length < 4) return false;
  const a = p[p.length - 4];
  const b = p[p.length - 3];
  const c = p[p.length - 2];
  const d = p[p.length - 1];
  // 檢查係咪相鄰兩格來回抽搐 (A -> B -> A -> B)
  return a[0] === c[0] && a[1] === c[1] && b[0] === d[0] && b[1] === d[1];
}

// === 2. 【全新升級】村莊 A* 路徑生成與目標綁定 ===
export function getVillageMoveTarget(bot) {
  // 💡 如果緩存路徑入面仲有步數未消耗完，直接沿用舊目標，唔重複計算 A* 榨乾 CPU
  if (bot.currentPath && bot.currentPath.length > 0) {
    return { hasPath: true, kind: bot.currentVillageGoalKind };
  }

  const goal = getCurrentGoal(bot);
  let targetSpot = DUNGEON_TELEPORT;
  let currentKind = 'wander';

  // 根據內在動機決定去邊個 NPC 點
  if (needsEmergencyHeal(bot) && !shouldSkipHospitalTarget(bot)) {
    targetSpot = VILLAGE_HOSPITAL; 
    currentKind = 'emergency_heal';
  } else if (goal.type === 'heal' && !shouldSkipHospitalTarget(bot)) {
    targetSpot = VILLAGE_HOSPITAL; 
    currentKind = 'heal';
  } else if (goal.type === 'errand') {
    targetSpot = VILLAGE_ERRAND_ROUTE[bot.errandIdx % VILLAGE_ERRAND_ROUTE.length]; 
    currentKind = 'errand';
  } else if (goal.type === 'inn' || needsInnVisit(bot)) {
    targetSpot = getInnSpot(); 
    currentKind = 'inn_priority';
  } else if (goal.type === 'learn_skill' && goal.skill) {
    targetSpot = getShopSpotForSkill(goal.skill); 
    currentKind = 'learn_skill';
  } else if (goal.type === 'earn_gold') {
    targetSpot = ADVENTURER_INN; 
    currentKind = 'earn_gold';
  } else if (goal.type === 'enter_dungeon' || bot.errandsDone) {
    targetSpot = DUNGEON_TELEPORT; 
    currentKind = 'enter_dungeon';
  }

  // ✨ 如果目標轉變咗，或者目前無緩存路徑，立刻呼叫 A* 算出整條完整軌跡！
  if (bot.currentVillageGoalKind !== currentKind || !bot.currentPath || bot.currentPath.length === 0) {
    bot.currentVillageGoalKind = currentKind;
    // 一口氣算出由起點到 NPC 嘅所有中間格子座標
    const path = findPathAStar('map003', bot.gridX, bot.gridY, targetSpot.gridX, targetSpot.gridY, 1);
    bot.currentPath = path || [];
  }

  return { spot: targetSpot, kind: currentKind };
}

// === 3. 原本的隊員村莊跟隨機制（保持不變） ===
export function getVillageFollowStepSmart(bot) {
  const leader = bot.partyLeaderBot;
  if (!leader || leader.mode !== 'village') return null;

  if (needsEmergencyHeal(bot)) {
    const spot = VILLAGE_HOSPITAL;
    if (bot.gridX === spot.gridX && bot.gridY === spot.gridY) return null;
    return { dx: Math.sign(spot.gridX - bot.gridX), dy: Math.sign(spot.gridY - bot.gridY) };
  }

  const idleMs = Date.now() - (leader.lastMoveAt || 0);
  if (idleMs > 30_000) {
    const dx = leader.gridX - bot.gridX;
    const dy = leader.gridY - bot.gridY;
    if (Math.abs(dx) <= 2 && Math.abs(dy) <= 2) return null;
    return { dx: Math.sign(dx), dy: Math.sign(dy) };
  }

  return null;
}