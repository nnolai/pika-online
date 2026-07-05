import { config } from './config.js';
import {
  VILLAGE_ERRAND_ROUTE,
  DUNGEON_TELEPORT,
  atGrid,
  pickVillageStep,
} from './collision.js';
import { visitChiefForPet, ensurePetActive } from './pet-brain.js';
import { healIfNeeded } from './growth-brain.js';
import {
  needsInnVisit,
  visitAdventurerInn,
  refreshQuestState,
  smartSellMarks,
} from './quest-brain.js';
import {
  getVillageGoalSpot,
  getVillageFollowStepSmart,
  trackPosition,
  isOscillating,
} from './explore-brain.js';
import { shouldLeaderEnterDungeon } from './goal-brain.js';
import { tickSkillLearning, refreshSkillGoal } from './skill-brain.js';
import { shouldSkipHospitalTarget } from './heal-brain.js';
import { pickVillageRouteStep } from './agenda-brain.js';
import { getVillageDwellMs } from './persona-brain.js';

function dwellMsForKind(bot, kind) {
  if (kind === 'wander' || kind === 'idle_wander') return config.villageWanderDwellMs;
  if (kind === 'learn_skill') return config.shopDwellMs;
  if (kind === 'emergency_heal' || kind === 'heal') return config.villagePurposeDwellMs;
  return getVillageDwellMs(bot, config.villageDwellMs);
}

export function initVillageState(bot) {
  // 💡 拍檔萬能修復：如果原本已經有差事進度，回村補血時不要將其清空，保留進度
  bot.errandIdx = bot.errandIdx ?? 0;
  bot.errandsDone = bot.errandsDone ?? false;
  
  bot.dwellUntil = 0;
  bot.wanderIdx = 0;
  bot.questList = bot.questList || [];
  bot.activeQuest = bot.activeQuest || null;
  bot.idleWanderTarget = null;
  bot.lastMoveAt = Date.now();
  bot.lastPositions = [];
}

export function dungeonTimeShare(bot) {
  const total = bot.dungeonMs + bot.villageMs;
  if (total < 60_000) return 0;
  return bot.dungeonMs / total;
}

export function isIdleTooLong(bot) {
  return Date.now() - (bot.lastMoveAt || 0) > config.idleWanderMs;
}

export function getVillageFollowStep(bot) {
  const smart = getVillageFollowStepSmart(bot);
  if (smart) return smart;

  const leader = bot.partyLeaderBot;
  if (!leader || leader.mode !== 'village') return null;
  const trail = leader.trailHistory || [];
  const slot = bot.partySlotIndex || 1;
  const target = trail[Math.min(slot, trail.length - 1)] || [leader.gridX, leader.gridY];
  const [tx, ty] = target;
  if (bot.gridX === tx && bot.gridY === ty) return null;
  return pickVillageStep(bot.gridX, bot.gridY, tx, ty);
}

export function getVillageMoveTarget(bot) {
  return getVillageGoalSpot(bot);
}

export async function onReachVillageSpot(bot, kind) {
  if (kind === 'emergency_heal' || kind === 'heal') {
    if (shouldSkipHospitalTarget(bot)) {
      bot.dwellUntil = 0;
      return null;
    }
    await healIfNeeded(bot);
    bot.dwellUntil = Date.now() + 500;
    return null;
  }

  if (kind === 'learn_skill') {
    bot.dwellUntil = Date.now() + dwellMsForKind(bot, kind);
    await tickSkillLearning(bot);
    return null;
  }

  if (kind === 'earn_gold') {
    await visitAdventurerInn(bot);
    await smartSellMarks(bot);
    bot.dwellUntil = Date.now() + config.villagePurposeDwellMs;
    return null;
  }

  bot.dwellUntil = Date.now() + dwellMsForKind(bot, kind);

  if (kind === 'inn_priority') {
    await visitAdventurerInn(bot);
    return null;
  }

  if (kind === 'errand') {
    const spot = VILLAGE_ERRAND_ROUTE[bot.errandIdx % VILLAGE_ERRAND_ROUTE.length];
    if (spot.label === '村長') {
      await visitChiefForPet(bot);
      bot.hasPet = true;
    } else if (spot.label === '冒險者旅館') {
      await visitAdventurerInn(bot);
    } else if (spot.label === '醫院') {
      await healIfNeeded(bot);
      await ensurePetActive(bot);
    } else if (spot.label === '地下城入口') {
      bot.errandsDone = true;
      await refreshQuestState(bot);
      await refreshSkillGoal(bot);
      if (shouldLeaderEnterDungeon(bot)) {
        return 'enter_dungeon';
      }
    }
    bot.errandIdx++;
    if (bot.errandIdx >= VILLAGE_ERRAND_ROUTE.length) bot.errandsDone = true;
  } else if (kind === 'enter_dungeon') {
    await refreshSkillGoal(bot);
    if (shouldLeaderEnterDungeon(bot)) return 'enter_dungeon';
  }

  if (bot.isPartyLeader && bot.errandsDone && atGrid(bot, DUNGEON_TELEPORT, 1)) {
    if (shouldLeaderEnterDungeon(bot)) return 'enter_dungeon';
  }
  return null;
}

export async function tickVillageDwell(bot) {
  if (bot.dwellUntil && Date.now() < bot.dwellUntil) return;
  bot.dwellUntil = 0;
}

export function tickVillageQuestRefresh(bot) {
  if (!bot._lastQuestRefresh || Date.now() - bot._lastQuestRefresh > 45_000) {
    bot._lastQuestRefresh = Date.now();
    refreshQuestState(bot).catch((err) => {
      console.warn(`[${bot.username}] quest refresh:`, err.message);
    });
    refreshSkillGoal(bot).catch(() => {});
  }
}

export function pickVillageMoveStep(bot, targetX, targetY) {
  return pickVillageRouteStep(bot, targetX, targetY);
}

export { isOscillating, trackPosition };



