import { config } from './config.js';
import { renderTemplate } from './chat-templates.js';
import { getCurrentGoal } from './goal-brain.js';

const squadLastChat = new Map();

export function speakEvent(bot, event, ctx = {}) {
  if (!bot.socket?.connected || bot.isBattling) return;

  const squadId = bot.squad?.leader?.socketId || bot.socketId;
  const last = squadLastChat.get(squadId) || 0;
  if (Date.now() - last < 15_000) return;

  const line = renderTemplate(event, bot, ctx);
  if (!line) return;

  bot.socket.emit('chat', { text: line.slice(0, 30) });
  squadLastChat.set(squadId, Date.now());
  if (bot.memory) bot.memory.lastSpokenEvent = event;
}

function pickContextEvent(bot) {
  const goal = getCurrentGoal(bot);
  if (goal.type === 'learn_skill') return 'goal';
  if (goal.type === 'enter_dungeon') return 'goal';
  if (bot.mode === 'dungeon') return 'clearFloor';
  return 'goal';
}

export function maybeSpeak(bot) {
  if (!bot.socket?.connected || bot.isBattling) return;
  if (Math.random() > config.chatSpeakChance) return;

  const squadId = bot.squad?.leader?.socketId || bot.socketId;
  const last = squadLastChat.get(squadId) || 0;
  if (Date.now() - last < 30_000) return;

  const event = pickContextEvent(bot);
  speakEvent(bot, event);
}

export function scheduleChat(bot, onTick) {
  const delay = config.chatIntervalMinMs +
    Math.random() * (config.chatIntervalMaxMs - config.chatIntervalMinMs);
  return setInterval(onTick, delay);
}
