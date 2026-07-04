import { pickWalkableStep, portalForFloor } from './map004-collision.js';
import { canDescendFloor } from './dungeon-brain.js';
import { shouldHuntEncounters } from './persona-brain.js';
import { isOscillating, trackPosition } from './explore-brain.js';

function waypointsForFloor(floor) {
  const base = [
    { gridX: 15, gridY: 15 },
    { gridX: 45, gridY: 20 },
    { gridX: 50, gridY: 50 },
    { gridX: 20, gridY: 55 },
  ];
  const offset = (floor - 1) % 3;
  return base.map((p) => ({
    gridX: Math.min(90, p.gridX + offset * 2),
    gridY: Math.min(90, p.gridY + offset),
  }));
}

export function initNavState(bot) {
  bot.waypointIdx = bot.waypointIdx ?? 0;
  bot.navMode = bot.navMode ?? 'hunt';
  bot.lastNavChangeAt = bot.lastNavChangeAt ?? Date.now();
}

export function getDungeonNavStep(bot) {
  initNavState(bot);
  trackPosition(bot);

  if (isOscillating(bot)) {
    bot.waypointIdx = (bot.waypointIdx + 1) % 4;
    bot.lastNavChangeAt = Date.now();
  }

  const floor = bot.map004Level;

  if (canDescendFloor(bot) && bot.map004Level < bot.targetFloor) {
    const portal = portalForFloor(floor);
    return pickWalkableStep(floor, bot.gridX, bot.gridY, portal.gridX, portal.gridY);
  }

  if (shouldHuntEncounters(bot) || bot.floorWins < 2) {
    const wps = waypointsForFloor(floor);
    const wp = wps[bot.waypointIdx % wps.length];
    const step = pickWalkableStep(floor, bot.gridX, bot.gridY, wp.gridX, wp.gridY);
    if (bot.gridX === wp.gridX && bot.gridY === wp.gridY) {
      bot.waypointIdx = (bot.waypointIdx + 1) % wps.length;
    }
    return step;
  }

  const wps = waypointsForFloor(floor);
  const wp = wps[bot.waypointIdx % wps.length];
  return pickWalkableStep(floor, bot.gridX, bot.gridY, wp.gridX, wp.gridY);
}
