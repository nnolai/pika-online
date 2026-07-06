import { config } from './config.js'; //[cite: 1]
import {
  VILLAGE_ERRAND_ROUTE, //[cite: 1]
  DUNGEON_TELEPORT, //[cite: 1]
  atGrid, //[cite: 1]
  pickVillageStep, //[cite: 1]
} from './collision.js'; //[cite: 1]
import { visitChiefForPet, ensurePetActive } from './pet-brain.js'; //[cite: 1]
import { healIfNeeded } from './growth-brain.js'; //[cite: 1]
import {
  needsInnVisit, //[cite: 1]
  visitAdventurerInn, //[cite: 1]
  refreshQuestState, //[cite: 1]
  smartSellMarks, //[cite: 1]
} from './quest-brain.js'; //[cite: 1]
import {
  getVillageGoalSpot, //[cite: 1]
  getVillageFollowStepSmart, //[cite: 1]
  trackPosition, //[cite: 1]
  isOscillating, //[cite: 1]
} from './explore-brain.js'; //[cite: 1]
import { shouldLeaderEnterDungeon } from './goal-brain.js'; //[cite: 1]
import { tickSkillLearning, refreshSkillGoal } from './skill-brain.js'; //[cite: 1]
import { shouldSkipHospitalTarget } from './heal-brain.js'; //[cite: 1]
import { pickVillageRouteStep } from './agenda-brain.js'; //[cite: 1]
import { getVillageDwellMs } from './persona-brain.js'; //[cite: 1]

function dwellMsForKind(bot, kind) {
  if (kind === 'wander' || kind === 'idle_wander') return config.villageWanderDwellMs; //[cite: 1]
  if (kind === 'learn_skill') return config.shopDwellMs; //[cite: 1]
  if (kind === 'emergency_heal' || kind === 'heal') return config.villagePurposeDwellMs; //[cite: 1]
  return getVillageDwellMs(bot, config.villageDwellMs); //[cite: 1]
}

export function initVillageState(bot) {
  bot.errandIdx = 0; //[cite: 1]
  bot.dwellUntil = 0; //[cite: 1]
  bot.errandsDone = false; //[cite: 1]
  bot.wanderIdx = 0; //[cite: 1]
  bot.questList = bot.questList || []; //[cite: 1]
  bot.activeQuest = bot.activeQuest || null; //[cite: 1]
  bot.idleWanderTarget = null; //[cite: 1]
  bot.lastMoveAt = Date.now(); //[cite: 1]
  bot.lastPositions = []; //[cite: 1]
}

export function dungeonTimeShare(bot) {
  const total = bot.dungeonMs + bot.villageMs; //[cite: 1]
  if (total < 60_000) return 0; //[cite: 1]
  return bot.dungeonMs / total; //[cite: 1]
}

export function isIdleTooLong(bot) {
  return Date.now() - (bot.lastMoveAt || 0) > config.idleWanderMs; //[cite: 1]
}

export function getVillageFollowStep(bot) {
  const smart = getVillageFollowStepSmart(bot); //[cite: 1]
  if (smart) return smart; //[cite: 1]

  const leader = bot.partyLeaderBot; //[cite: 1]
  if (!leader || leader.mode !== 'village') return null; //[cite: 1]
  const trail = leader.trailHistory || []; //[cite: 1]
  const slot = bot.partySlotIndex || 1; //[cite: 1]
  const target = trail[Math.min(slot, trail.length - 1)] || [leader.gridX, leader.gridY]; //[cite: 1]
  const [tx, ty] = target; //[cite: 1]
  if (bot.gridX === tx && bot.gridY === ty) return null; //[cite: 1]
  return pickVillageStep(bot.gridX, bot.gridY, tx, ty); //[cite: 1]
}

export function getVillageMoveTarget(bot) {
  return getVillageGoalSpot(bot); //[cite: 1]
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

  // 💰 處理賺錢與旅館鬼打牆
  if (kind === 'earn_gold') {
    await visitAdventurerInn(bot);
    await smartSellMarks(bot);
    bot.dwellUntil = Date.now() + config.villagePurposeDwellMs;
    
    if (typeof bot.battlesSinceSell !== 'undefined') bot.battlesSinceSell = 0;
    if (bot.errandsDone) bot.errandIdx++;

    // 防鬼打牆破局：如果交完任務還是窮，強制寫入 Override 並帶隊入迷宮
    const goldThreshold = config.povertyGoldThreshold || 100;
    if ((bot.gold ?? 0) < goldThreshold) {
      console.log(`[${bot.username}] 去完旅館依然貧窮，強行進地下城破局`);
      bot._agendaOverride = 'enter_dungeon';
      bot.errandsDone = true;
      return 'enter_dungeon';
    }
    return null;
  }

  bot.dwellUntil = Date.now() + dwellMsForKind(bot, kind);

  if (kind === 'inn_priority') {
    await visitAdventurerInn(bot);
    if (typeof bot.battlesSinceSell !== 'undefined') bot.battlesSinceSell = 0;
    return null;
  }

  if (kind === 'errand') {
    const spot = VILLAGE_ERRAND_ROUTE[bot.errandIdx % VILLAGE_ERRAND_ROUTE.length];
    if (!spot) return null;

    if (spot.label === '村長') {
      await visitChiefForPet(bot);
      bot.hasPet = true;
    } else if (spot.label === '冒險者旅館' || spot.label === '旅館') {
      await visitAdventurerInn(bot);
    } else if (spot.label === '醫院' || spot.label === '醫館') {
      await healIfNeeded(bot);
      await ensurePetActive(bot);
    } else if (spot.label === '雜貨店' || spot.label === '商店') {
      await smartSellMarks(bot);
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
  if (bot.dwellUntil && Date.now() < bot.dwellUntil) return; //[cite: 1]
  bot.dwellUntil = 0; //[cite: 1]
}

export function tickVillageQuestRefresh(bot) {
  if (!bot._lastQuestRefresh || Date.now() - bot._lastQuestRefresh > 90_000) { //[cite: 1]
    bot._lastQuestRefresh = Date.now(); //[cite: 1]
    refreshQuestState(bot).catch((err) => { //[cite: 1]
      console.warn(`[${bot.username}] quest refresh:`, err.message); //[cite: 1]
    });
    refreshSkillGoal(bot).catch(() => {}); //[cite: 1]
  }
}

export function pickVillageMoveStep(bot, targetX, targetY) {
  return pickVillageRouteStep(bot, targetX, targetY); //[cite: 1]
}

export { isOscillating, trackPosition }; //[cite: 1]