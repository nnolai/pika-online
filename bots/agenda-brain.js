import { isOscillating } from './explore-brain.js';
import { reflectOnEvent } from './agent-brain.js';
import { VILLAGE_HOSPITAL, pickVillageStep } from './collision.js';

const PLAZA = { gridX: 25, gridY: 30, label: '廣場' };

export function noteGoalProgress(bot, goalType) {
  if (bot._currentGoalType !== goalType) {
    bot._currentGoalType = goalType;
    bot._goalStartedAt = Date.now();
    bot._goalStartGrid = [bot.gridX, bot.gridY];
    return;
  }
}

export function isGoalStuck(bot) {
  const started = bot._goalStartedAt;
  if (!started || Date.now() - started < 180_000) return false;

  const [sx, sy] = bot._goalStartGrid || [bot.gridX, bot.gridY];
  const dist = Math.abs(bot.gridX - sx) + Math.abs(bot.gridY - sy);
  if (dist < 5 && isOscillating(bot)) return true;
  if (Date.now() - started > 300_000 && dist < 8) return true;
  return false;
}

export function forceNextAgenda(bot) {
  reflectOnEvent(bot, 'stuck', { note: '目標卡住，強行切換計劃進地下城' });
  
  // 💡 修正：不再盲目來回切換。
  // 如果已經是進地下城但半路卡住，或者是其他任務卡住，一律強行蓋成進地下城打怪爆印記！
  bot._agendaOverride = 'enter_dungeon';
  
  // 如果是隊長，可以直接在這裡清空 errandsDone 讓牠別再做村莊差事，立刻視為可以進副本地圖
  bot.errandsDone = true; 
  
  bot._goalStartedAt = Date.now();
  bot._goalStartGrid = [bot.gridX, bot.gridY];
  bot.dwellUntil = 0;
}

export function shouldMemberBreakFollow(bot) {
  if (bot.isPartyLeader) return false;
  const leader = bot.partyLeaderBot;
  if (!leader || leader.mode !== 'village') return false;
  const idle = Date.now() - (leader.lastMoveAt || 0);
  return idle > 90_000;
}

export function pickVillageRouteStep(bot, targetX, targetY) {
  const tx = targetX;
  const ty = targetY;
  const onShopRow = bot.gridY === 22 && Math.abs(tx - bot.gridX) > 15;
  if (onShopRow) {
    const viaY = bot.gridY < 25 ? 28 : 25;
    if (bot.gridY !== viaY) {
      return pickVillageStep(bot.gridX, bot.gridY, bot.gridX, viaY);
    }
    return pickVillageStep(bot.gridX, bot.gridY, tx, ty);
  }
  return pickVillageStep(bot.gridX, bot.gridY, tx, ty);
}

export function resolveAgendaOverride(bot, goalType) {
  if (isGoalStuck(bot)) {
    forceNextAgenda(bot);
    return bot._agendaOverride || goalType;
  }
  return bot._agendaOverride || goalType;
}

export function clearAgendaOverride(bot) {
  bot._agendaOverride = null;
}

export { PLAZA, VILLAGE_HOSPITAL };
