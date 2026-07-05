import { config } from './config.js';
import { recentLossStreak } from './memory-brain.js';
import { needsEmergencyHeal, needsHealBeforeDungeon } from './heal-brain.js';
import { needsSkillLearning } from './skill-brain.js';
import { needsInnVisit } from './quest-brain.js';
import { isPoverty } from './growth-brain.js';
import { updateAmbition } from './agent-brain.js';
import { resolveAgendaOverride, noteGoalProgress } from './agenda-brain.js';
import { needsGrindExp, grindGoalLabel } from './xp-brain.js';
import { isScholarArchetype } from './persona-brain.js';

export function recomputeTargetFloor(bot) {
  const m = bot.memory;
  if (!m) {
    bot.targetFloor = bot.targetFloor || config.targetFloorMin;
    return bot.targetFloor;
  }

  const levelCap = Math.min(bot.level || 1, 10);
  let target = Math.min((m.deepestFloor || 1) + 1, levelCap);
  target = Math.min(target + Math.floor((m.dungeonRuns || 0) / 10), levelCap);

  const floor = bot.map004Level || m.deepestFloor || 1;
  if (recentLossStreak(m, floor) >= 2) {
    target = Math.max(1, target - 1);
  }

  target = Math.max(m.deepestFloor || 1, Math.min(target, levelCap));
  m.targetFloor = target;
  bot.targetFloor = target;
  return target;
}

/** @returns {{ type: string, label: string, skill?: object }} */
export function getCurrentGoal(bot) {
  recomputeTargetFloor(bot);
  updateAmbition(bot);

  // 💡 萬能優化：如果 Bot 目前在村莊模式，且處於狀態不健康或差事未完
  // 強制鎖定目標為村莊補給，絕對不允許 agendaOverride（卡住換計劃）來打亂牠們的步伐！
  if (bot.mode === 'village') {
    if (needsEmergencyHeal(bot)) {
      const g = { type: 'heal', label: '緊急補血' };
      noteGoalProgress(bot, g.type);
      return g;
    }
    if (!bot.errandsDone) {
      return { type: 'errand', label: '村莊差事' };
    }
    if (needsHealBeforeDungeon(bot)) {
      return { type: 'heal', label: '補血準備入迷宮' };
    }
    if (needsInnVisit(bot)) {
      return { type: 'inn', label: '冒險者旅館' };
    }
  }

  // 以下為原本的戰鬥、練級、與卡住換計劃的後備邏輯
  if (needsEmergencyHeal(bot)) {
    const g = { type: 'heal', label: '緊急補血' };
    noteGoalProgress(bot, g.type);
    return g;
  }

  if (!bot.errandsDone) {
    return { type: 'errand', label: '村莊差事' };
  }

  if (needsHealBeforeDungeon(bot)) {
    return { type: 'heal', label: '補血準備入迷宮' };
  }

  if (needsInnVisit(bot)) {
    return { type: 'inn', label: '冒險者旅館' };
  }

  const skillGoal = needsSkillLearning(bot);
  if (skillGoal) {
    return { type: 'learn_skill', label: `學技能 ${skillGoal.skillKey}`, skill: skillGoal };
  }

  if (isPoverty(bot) && bot.isPartyLeader) {
    return { type: 'earn_gold', label: '賺錢' };
  }

  if (bot.mode === 'dungeon') {
    if (needsGrindExp(bot)) {
      const g = { type: 'grind_exp', label: grindGoalLabel(bot) };
      noteGoalProgress(bot, g.type);
      return g;
    }
    if (bot.map004Level < bot.targetFloor) {
      const g = { type: 'descend', label: `落 L${bot.map004Level + 1}` };
      noteGoalProgress(bot, g.type);
      return g;
    }
    const g = { type: 'clear_floor', label: `清 L${bot.map004Level}` };
    noteGoalProgress(bot, g.type);
    return g;
  }

  const ambition = bot.memory?.self?.ambition;
  // 只有在非差事狀態下，才放行 agendaOverride
  const baseType = resolveAgendaOverride(bot, 'enter_dungeon');
  if (bot.isPartyLeader || !(typeof bot.inParty === 'function' && bot.inParty())) {
    const g = {
      type: baseType,
      label: baseType === 'earn_gold' ? '賺錢' : (ambition || `挑戰 L${bot.targetFloor}`),
    };
    noteGoalProgress(bot, g.type);
    return g;
  }

  const g = { type: 'follow', label: '跟隊長' };
  noteGoalProgress(bot, g.type);
  return g;
}

export function shouldLeaderEnterDungeon(bot) {
  if (!bot.isPartyLeader) return false;
  if (!bot.hasPet) return false;
  if (needsEmergencyHeal(bot)) return false;
  if (needsHealBeforeDungeon(bot)) return false;
  if (needsInnVisit(bot)) return false;
  if (needsSkillLearning(bot) && !isScholarArchetype(bot)) return false;
  if (isPoverty(bot)) return false;
  if (!bot.errandsDone) return false;
  if (Date.now() - (bot.modeEnteredAt || 0) > config.villageMaxIdleMs) return true;
  const total = bot.dungeonMs + bot.villageMs;
  if (total >= 60_000 && bot.dungeonMs / total < config.dungeonTimeRatio) return true;
  return true;
}
