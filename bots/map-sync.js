/** @typedef {import('./GameBot.js').GameBot} GameBot */

/**
 * Apply party map sync payload (server sends `mapId`, not `currentMapId`).
 * @param {GameBot} bot
 * @param {object} payload
 */
export function applyPartyMapSync(bot, payload) {
  if (!payload) return;
  const mapId = payload.mapId || payload.currentMapId;
  if (!mapId) return;

  bot.currentMapId = mapId;
  if (mapId === 'map004') {
    bot.mode = 'dungeon';
    bot._accumulateModeTime();
    bot.map004Level = payload.map004Level ?? bot.map004Level ?? 1;
  }
  if (payload.gridX != null) bot.gridX = payload.gridX;
  if (payload.gridY != null) bot.gridY = payload.gridY;
  if (payload.face != null) bot.face = payload.face;
  if (payload.view != null) bot.currentView = payload.view;
  if (payload.partySlotIndex != null) bot.partySlotIndex = payload.partySlotIndex;

  if (Array.isArray(payload.trailHistory) && payload.trailHistory.length > 0) {
    bot.trailHistory = payload.trailHistory.slice(0, 5).map((c) => [...c]);
  } else {
    bot.pushTrail(bot.gridX, bot.gridY);
  }
  bot.sendPlayerState();
}

/**
 * @param {GameBot} leader
 */
export function buildLeaderMapPayload(leader) {
  return {
    mapId: 'map004',
    gridX: leader.gridX,
    gridY: leader.gridY,
    map004Level: leader.map004Level,
    face: leader.face,
    view: leader.currentView,
    trailHistory: leader.trailHistory?.slice(0, 5).map((c) => [...c]),
  };
}

/**
 * Locally sync all squad member bots when leader enters dungeon.
 * @param {GameBot} leader
 */
export function syncSquadToLeaderDungeon(leader) {
  if (!leader.squad?.members) return;
  const base = buildLeaderMapPayload(leader);
  for (let j = 1; j < leader.squad.members.length; j++) {
    applyPartyMapSync(leader.squad.members[j], { ...base, partySlotIndex: j });
  }
}

/**
 * If member is still on map003 but leader is in map004, sync before battle.
 * @param {GameBot} bot
 */
export function syncFromLeaderIfNeeded(bot) {
  const leader = bot.partyLeaderBot;
  if (!leader || leader.currentMapId !== 'map004') return;
  if (bot.currentMapId === 'map004') return;
  const slot = bot.partySlotIndex ?? 1;
  applyPartyMapSync(bot, { ...buildLeaderMapPayload(leader), partySlotIndex: slot });
}
