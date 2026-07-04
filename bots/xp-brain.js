import { shouldHuntEncounters } from './persona-brain.js';

export function optimalFarmFloor(bot) {
  const level = bot.level || 1;
  const deep = bot.memory?.deepestFloor || 1;
  return Math.max(1, Math.min(level, deep, bot.map004Level || 1));
}

export function needsGrindExp(bot) {
  if (bot.mode !== 'dungeon') return false;
  const level = bot.level || 1;
  if (level < bot.map004Level) return true;
  if (bot.floorWins < 2 && shouldHuntEncounters(bot)) return true;
  if (bot._forceGrind) return true;
  return false;
}

export function canDescendForXp(bot) {
  const level = bot.level || 1;
  return level >= bot.map004Level + 1;
}

export function grindGoalLabel(bot) {
  const floor = optimalFarmFloor(bot);
  return `L${floor}練級 (${bot.floorWins}/2勝)`;
}
