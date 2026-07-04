import { config } from './config.js';
import { portalForFloor, pickWalkableStep } from './map004-collision.js';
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
  if (bot.floorLosses > 0) return false;
  if (bot.floorWins < 2) return false;
  const hpRatio = bot.maxHp ? bot.hp / bot.maxHp : 0;
  if (hpRatio < 0.5) return false;
  if (bot.level < bot.map004Level) return false;
  if (bot.map004Level >= bot.targetFloor) return false;
  return bot.map004Level < 10;
}

export function wantsPortalNavigation(bot) {
  return canDescendFloor(bot) && bot.map004Level < bot.targetFloor;
}

export function getDungeonStep(bot) {
  const floor = bot.map004Level;
  if (wantsPortalNavigation(bot)) {
    const portal = getPortalSpot(bot);
    return pickWalkableStep(floor, bot.gridX, bot.gridY, portal.gridX, portal.gridY);
  }
  const wps = [
    { gridX: 15, gridY: 15 },
    { gridX: 45, gridY: 20 },
    { gridX: 50, gridY: 50 },
    { gridX: 20, gridY: 55 },
  ];
  const idx = (bot.waypointIdx ?? 0) % wps.length;
  const wp = wps[idx];
  const step = pickWalkableStep(floor, bot.gridX, bot.gridY, wp.gridX, wp.gridY);
  if (bot.gridX === wp.gridX && bot.gridY === wp.gridY) {
    bot.waypointIdx = (idx + 1) % wps.length;
  }
  return step;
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

export function getFollowStep(bot) {
  const leader = bot.partyLeaderBot;
  if (!leader) return null;
  const trail = leader.trailHistory || [];
  const slot = bot.partySlotIndex || 1;
  const target = trail[Math.min(slot, trail.length - 1)] || [leader.gridX, leader.gridY];
  const [tx, ty] = target;
  if (bot.gridX === tx && bot.gridY === ty) return null;
  return pickWalkableStep(bot.map004Level, bot.gridX, bot.gridY, tx, ty);
}
