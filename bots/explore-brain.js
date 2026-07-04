import {
  DUNGEON_TELEPORT,
  VILLAGE_HOSPITAL,
  ADVENTURER_INN,
  VILLAGE_ERRAND_ROUTE,
  pickVillageStep,
} from './collision.js';
import { getCurrentGoal } from './goal-brain.js';
import { needsEmergencyHeal, shouldSkipHospitalTarget } from './heal-brain.js';
import { getShopSpotForSkill } from './skill-brain.js';
import { needsInnVisit, getInnSpot } from './quest-brain.js';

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
  return a[0] === c[0] && a[1] === c[1] && b[0] === d[0] && b[1] === d[1];
}

export function getVillageGoalSpot(bot) {
  const goal = getCurrentGoal(bot);

  if (needsEmergencyHeal(bot) && !shouldSkipHospitalTarget(bot)) {
    return { spot: VILLAGE_HOSPITAL, kind: 'emergency_heal' };
  }

  if (goal.type === 'heal' && !shouldSkipHospitalTarget(bot)) {
    return { spot: VILLAGE_HOSPITAL, kind: 'heal' };
  }

  if (goal.type === 'errand') {
    const spot = VILLAGE_ERRAND_ROUTE[bot.errandIdx % VILLAGE_ERRAND_ROUTE.length];
    return { spot, kind: 'errand' };
  }

  if (goal.type === 'inn' || needsInnVisit(bot)) {
    return { spot: getInnSpot(), kind: 'inn_priority' };
  }

  if (goal.type === 'learn_skill' && goal.skill) {
    return { spot: getShopSpotForSkill(goal.skill), kind: 'learn_skill' };
  }

  if (goal.type === 'earn_gold') {
    return { spot: ADVENTURER_INN, kind: 'earn_gold' };
  }

  if (goal.type === 'enter_dungeon' || bot.errandsDone) {
    return { spot: DUNGEON_TELEPORT, kind: 'enter_dungeon' };
  }

  return { spot: DUNGEON_TELEPORT, kind: 'wander' };
}

export function getVillageFollowStepSmart(bot) {
  const leader = bot.partyLeaderBot;
  if (!leader || leader.mode !== 'village') return null;

  if (needsEmergencyHeal(bot)) {
    const spot = VILLAGE_HOSPITAL;
    if (bot.gridX === spot.gridX && bot.gridY === spot.gridY) return null;
    return pickVillageStep(bot.gridX, bot.gridY, spot.gridX, spot.gridY);
  }

  const idleMs = Date.now() - (leader.lastMoveAt || 0);
  if (idleMs > 30_000) {
    const dx = leader.gridX - bot.gridX;
    const dy = leader.gridY - bot.gridY;
    if (Math.abs(dx) <= 2 && Math.abs(dy) <= 2) return null;
    return pickVillageStep(bot.gridX, bot.gridY, leader.gridX, leader.gridY);
  }

  return null;
}
