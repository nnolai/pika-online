import { speakEvent } from './chat-brain.js';
import { getPersona } from './persona-brain.js';
import { PLAZA } from './agenda-brain.js';
import { pickVillageStep } from './collision.js';

export function maybeFlavorPause(bot) {
  const phase = (bot.index ?? 0) % 7;
  const tick = Date.now() / 1000;
  if (Math.sin(tick / 30 + phase) < 0.92) return false;
  if (Math.random() > 0.05) return false;
  bot.dwellUntil = Date.now() + 2000 + Math.random() * 4000;
  speakEvent(bot, 'idle');
  return true;
}

export function wandererTimeLimit(bot) {
  const { effective } = getPersona(bot);
  if (effective !== 'wanderer') return false;
  if (bot.mode !== 'village') return false;
  const since = Date.now() - (bot.modeEnteredAt || 0);
  if (since < 60_000) return false;
  bot._agendaOverride = 'enter_dungeon';
  return true;
}

export function socialMoveStep(bot) {
  const { effective } = getPersona(bot);
  if (effective !== 'social') return null;
  for (const [, p] of bot.nearbyPlayers || []) {
    if (p.isBot) continue;
    const dx = Math.abs(p.gridX - bot.gridX);
    const dy = Math.abs(p.gridY - bot.gridY);
    if (dx <= 12 && dy <= 12 && dx > 2) {
      return pickVillageStep(bot.gridX, bot.gridY, p.gridX, p.gridY);
    }
  }
  if (Math.random() < 0.1) {
    return pickVillageStep(bot.gridX, bot.gridY, PLAZA.gridX, PLAZA.gridY);
  }
  return null;
}
