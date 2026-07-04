import { archetypeForIndex } from './persona-brain.js';
import { saveMemory } from './memory-brain.js';

const MAX_LOG = 40;

export function initSelf(bot) {
  if (!bot.memory) return;
  if (bot.memory.self) {
    bot.memory.self.name = bot.charName || bot.memory.self.name;
    return;
  }

  const arch = archetypeForIndex(bot.index ?? 0);
  bot.memory.self = {
    name: bot.charName,
    archetype: arch,
    ambition: `升到L${(bot.level || 1) + 1}`,
    confidence: 0.5,
    beliefs: {
      bestFarmFloor: 1,
      worstFloor: null,
      favoriteSkill: null,
    },
    lifeLog: [],
    growthStats: {
      levelsGained: 0,
      totalBattles: 0,
      wins: 0,
      winRate: 0,
      skillsMastered: 0,
      lastLevel: bot.level || 1,
      lastLevelUpAt: Date.now(),
    },
    strategy: {
      fleeBias: 0.25,
      grindAggression: 0.55,
      exploreUrge: 0.3,
    },
    strategyOverride: null,
  };
}

function pushLog(self, event, note) {
  self.lifeLog = self.lifeLog || [];
  self.lifeLog.push({ at: Date.now(), event, note });
  if (self.lifeLog.length > MAX_LOG) self.lifeLog.shift();
}

export function updateAmbition(bot) {
  const self = bot.memory?.self;
  if (!self) return;
  const level = bot.level || 1;
  const deep = bot.memory.deepestFloor || 1;
  const target = bot.targetFloor || 2;

  if (bot.activeQuest && !bot.activeQuest.canTurnIn && !bot.activeQuest.completed) {
    self.ambition = `完成討伐${bot.activeQuest.itemName || '任務'}`;
    return;
  }
  if (level < target) {
    self.ambition = `升到L${level + 1}再挑戰L${target}迷宮`;
    return;
  }
  if (deep < level) {
    self.ambition = `挑戰L${deep + 1}迷宮`;
    return;
  }
  self.ambition = `學技能變強，目標L${target + 1}`;
}

export function reflectOnEvent(bot, event, ctx = {}) {
  initSelf(bot);
  const self = bot.memory?.self;
  if (!self) return;

  const strat = self.strategy;

  switch (event) {
    case 'level_up': {
      const prev = self.growthStats.lastLevel || 1;
      const now = bot.level || prev;
      if (now > prev) {
        self.growthStats.levelsGained = (self.growthStats.levelsGained || 0) + (now - prev);
        self.growthStats.lastLevel = now;
        self.growthStats.lastLevelUpAt = Date.now();
        self.confidence = Math.min(1, (self.confidence || 0.5) + 0.1);
        strat.grindAggression = Math.min(0.95, (strat.grindAggression || 0.5) + 0.05);
        pushLog(self, 'level_up', `升到L${now}了`);
        bot._forceGrind = false;
      }
      break;
    }
    case 'battle_win': {
      self.growthStats.totalBattles = (self.growthStats.totalBattles || 0) + 1;
      self.growthStats.wins = (self.growthStats.wins || 0) + 1;
      self.growthStats.winRate = self.growthStats.wins / self.growthStats.totalBattles;
      self.confidence = Math.min(1, (self.confidence || 0.5) + 0.03);
      const floor = ctx.floor ?? bot.map004Level;
      if (floor >= (self.beliefs.bestFarmFloor || 1)) {
        self.beliefs.bestFarmFloor = floor;
      }
      break;
    }
    case 'battle_loss': {
      self.growthStats.totalBattles = (self.growthStats.totalBattles || 0) + 1;
      self.growthStats.winRate = (self.growthStats.wins || 0) / self.growthStats.totalBattles;
      self.confidence = Math.max(0.1, (self.confidence || 0.5) - 0.05);
      strat.fleeBias = Math.min(0.6, (strat.fleeBias || 0.25) + 0.05);
      const floor = ctx.floor ?? bot.map004Level;
      self.beliefs.worstFloor = floor;
      pushLog(self, 'defeat', `L${floor}輸咗，下次小心`);
      break;
    }
    case 'retreat': {
      self.confidence = Math.max(0.1, (self.confidence || 0.5) - 0.03);
      strat.grindAggression = Math.max(0.2, (strat.grindAggression || 0.5) - 0.05);
      pushLog(self, 'retreat', '返村補血，印記留袋');
      break;
    }
    case 'skill_learned': {
      self.growthStats.skillsMastered = (self.growthStats.skillsMastered || 0) + 1;
      self.beliefs.favoriteSkill = ctx.skillKey;
      pushLog(self, 'skill', `學識${ctx.skillKey}`);
      break;
    }
    case 'stuck': {
      pushLog(self, 'stuck', ctx.note || '卡住換目標');
      self.strategyOverride = 'grinder';
      bot._forceGrind = true;
      break;
    }
    case 'quest_turnin': {
      pushLog(self, 'quest', `交咗討伐任務`);
      break;
    }
    default:
      break;
  }

  updateAmbition(bot);
  saveMemory(bot);
}

export function checkLevelUp(bot, prevLevel) {
  if ((bot.level || 1) > (prevLevel || 1)) {
    reflectOnEvent(bot, 'level_up');
    return true;
  }
  return false;
}

export function checkStagnation(bot) {
  const self = bot.memory?.self;
  if (!self?.growthStats) return;
  const since = Date.now() - (self.growthStats.lastLevelUpAt || Date.now());
  if (since > 2 * 60 * 60 * 1000) {
    self.strategyOverride = 'grinder';
    bot._forceGrind = true;
    pushLog(self, 'stagnation', '好耐冇升級，改狂刷');
    updateAmbition(bot);
  }
}

export function getRecentLifeNote(bot) {
  const log = bot.memory?.self?.lifeLog;
  if (!log?.length) return null;
  return log[log.length - 1].note;
}
