import { config } from './config.js';
import { DUNGEON_TELEPORT } from './collision.js';

const BOT_NAME_RE = /^bot\d{3}$/i;

function dist(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function onPlayerUpdate(bot, data) {
  const player = data?.player;
  if (!player || player.username === bot.username) return;
  if (BOT_NAME_RE.test(player.username || '')) return;
  if (player.currentMapId !== 'map003') return;

  if (!bot.nearbyPlayers) bot.nearbyPlayers = new Map();

  const nearEntry = dist(
    player.gridX ?? 0, player.gridY ?? 0,
    DUNGEON_TELEPORT.gridX, DUNGEON_TELEPORT.gridY,
  ) <= config.humanPartyRadius;

  const nearBot = dist(
    player.gridX ?? 0, player.gridY ?? 0,
    bot.gridX, bot.gridY,
  ) <= config.humanPartyRadius;

  if (nearEntry || nearBot) {
    const sid = player.id || player.socketId;
    bot.nearbyPlayers.set(sid || player.username, {
      socketId: sid,
      username: player.username,
      name: player.name || player.char_name,
      gridX: player.gridX,
      gridY: player.gridY,
      updatedAt: Date.now(),
    });
  } else {
    const key = player.id || player.socketId || player.username;
    bot.nearbyPlayers.delete(key);
  }

  const stale = Date.now() - 120_000;
  for (const [k, v] of bot.nearbyPlayers) {
    if ((v.updatedAt || 0) < stale) bot.nearbyPlayers.delete(k);
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Leader tries to join a nearby human party before bot squad. */
export async function tryJoinHumanParty(bot) {
  if (!bot.isPartyLeader || bot.squadJoined || bot.humanPartyJoined) return false;
  if (!bot.nearbyPlayers?.size) return false;

  const candidates = [...bot.nearbyPlayers.values()]
    .filter((p) => p.socketId)
    .sort((a, b) => {
      const da = dist(a.gridX, a.gridY, DUNGEON_TELEPORT.gridX, DUNGEON_TELEPORT.gridY);
      const db = dist(b.gridX, b.gridY, DUNGEON_TELEPORT.gridX, DUNGEON_TELEPORT.gridY);
      return da - db;
    });

  for (const human of candidates) {
    bot.socket.emit('party_join', { targetId: human.socketId });
    await sleep(800);
    if (bot.partyLeaderId && bot.partyLeaderId !== bot.socketId) {
      bot.humanPartyJoined = true;
      bot.humanPartyLeaderId = bot.partyLeaderId;
      console.log(`[${bot.username}] 加入真人隊 ${human.name || human.username}`);
      return true;
    }
  }
  return false;
}
