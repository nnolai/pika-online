import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { initSelf } from './agent-brain.js';
import { archetypeForIndex } from './persona-brain.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, 'data');

function memoryPath(charId) {
  return join(DATA_DIR, `${charId}.json`);
}

function defaultMemory(index = 0) {
  const arch = archetypeForIndex(index);
  return {
    personality: arch === 'bold' || arch === 'grinder' ? 'bold' : arch === 'cautious' ? 'cautious' : 'curious',
    archetype: arch,
    createdAt: Date.now(),
    totalPlayMs: 0,
    dungeonRuns: 0,
    deepestFloor: 1,
    targetFloor: config.targetFloorMin,
    levelAtLastSave: 1,
    battleLog: [],
    floorStats: {},
    skillsLearned: [],
    skillsAttempted: [],
    lessons: { fleeAtEnemyCount: 3 },
    milestones: [],
    lastGoal: null,
    lastSpokenEvent: null,
    _lastSaveAt: Date.now(),
  };
}

export function loadMemory(bot) {
  mkdirSync(DATA_DIR, { recursive: true });
  const path = memoryPath(bot.charId);
  if (!existsSync(path)) {
    bot.memory = defaultMemory(bot.index ?? 0);
    initSelf(bot);
    saveMemory(bot);
    return bot.memory;
  }
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8'));
    bot.memory = { ...defaultMemory(bot.index ?? 0), ...raw };
    if (!bot.memory.lessons) bot.memory.lessons = { fleeAtEnemyCount: 3 };
    bot.targetFloor = bot.memory.targetFloor;
    initSelf(bot);
    return bot.memory;
  } catch {
    bot.memory = defaultMemory(bot.index ?? 0);
    initSelf(bot);
    return bot.memory;
  }
}

export function saveMemory(bot) {
  if (!bot.memory || !bot.charId) return;
  mkdirSync(DATA_DIR, { recursive: true });
  const now = Date.now();
  const elapsed = now - (bot.memory._lastSaveAt || bot._memoryTickAt || now);
  bot.memory.totalPlayMs = (bot.memory.totalPlayMs || 0) + Math.max(0, elapsed);
  bot.memory._lastSaveAt = now;
  bot.memory.levelAtLastSave = bot.level ?? 1;
  bot.memory.targetFloor = bot.targetFloor ?? bot.memory.targetFloor;
  bot.memory.deepestFloor = Math.max(bot.memory.deepestFloor || 1, bot.map004Level || 1);
  try {
    writeFileSync(memoryPath(bot.charId), JSON.stringify(bot.memory, null, 2), 'utf8');
  } catch (err) {
    console.warn(`[${bot.username}] saveMemory:`, err.message);
  }
}

export function tickMemoryTime(bot) {
  if (!bot.memory) return;
  const now = Date.now();
  if (!bot._memoryTickAt) bot._memoryTickAt = now;
  const elapsed = now - bot._memoryTickAt;
  bot.memory.totalPlayMs = (bot.memory.totalPlayMs || 0) + elapsed;
  bot._memoryTickAt = now;
}

function floorKey(floor) {
  return String(floor);
}

function ensureFloorStats(memory, floor) {
  const k = floorKey(floor);
  if (!memory.floorStats[k]) memory.floorStats[k] = { wins: 0, losses: 0, flees: 0 };
  return memory.floorStats[k];
}

export function recordDungeonEnter(bot) {
  if (!bot.memory) return;
  bot.memory.dungeonRuns = (bot.memory.dungeonRuns || 0) + 1;
}

export function recordBattleMemory(bot, { floor, won, fled, enemyCount }) {
  if (!bot.memory) return;
  const m = bot.memory;
  const stats = ensureFloorStats(m, floor);
  if (fled) stats.flees++;
  else if (won) stats.wins++;
  else stats.losses++;

  m.battleLog = m.battleLog || [];
  m.battleLog.push({
    floor,
    enemies: enemyCount ?? 0,
    win: !!won,
    fled: !!fled,
    at: Date.now(),
  });
  if (m.battleLog.length > 50) m.battleLog.shift();

  if (won && floor >= (m.deepestFloor || 1)) {
    const prev = m.deepestFloor || 1;
    m.deepestFloor = floor;
    if (floor > prev && !m.milestones.includes(`first_l${floor}`)) {
      m.milestones.push(`first_l${floor}`);
      bot._newFloorRecord = floor;
    }
  }

  if (!won && !fled && (enemyCount ?? 0) >= 3) {
    m.lessons.fleeAtEnemyCount = Math.max(2, (m.lessons.fleeAtEnemyCount || 3) - 1);
  }

  if (stats.losses >= 2 && stats.wins === 0) {
    m.targetFloor = Math.max(1, (m.targetFloor || 2) - 1);
    bot.targetFloor = m.targetFloor;
  }
}

export function recordSkillLearned(bot, skillKey) {
  if (!bot.memory) return;
  if (!bot.memory.skillsLearned.includes(skillKey)) {
    bot.memory.skillsLearned.push(skillKey);
    bot._justLearnedSkill = skillKey;
  }
}

export function recordSkillAttempt(bot, entry, success, reason) {
  if (!bot.memory) return;
  bot.memory.skillsAttempted.push({
    skillKey: entry.skillKey,
    shop: entry.shop,
    success,
    reason: reason || null,
    at: Date.now(),
  });
  if (bot.memory.skillsAttempted.length > 30) {
    bot.memory.skillsAttempted.shift();
  }
}

export function recentLossStreak(memory, floor) {
  const log = memory.battleLog || [];
  let streak = 0;
  for (let i = log.length - 1; i >= 0; i--) {
    const e = log[i];
    if (e.floor !== floor) break;
    if (e.win || e.fled) break;
    streak++;
  }
  return streak;
}

export function getFleeAtEnemyCount(bot) {
  return bot.memory?.lessons?.fleeAtEnemyCount ?? 3;
}
