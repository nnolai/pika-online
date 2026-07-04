import { config } from './config.js';
import { VILLAGE_HOSPITAL, atGrid } from './collision.js';
import { healIfNeeded } from './growth-brain.js';
import { speakEvent } from './chat-brain.js';

export function hpRatio(bot) {
  if (!bot.maxHp) return 1;
  return (bot.hp ?? 0) / bot.maxHp;
}

export function needsEmergencyHeal(bot) {
  if ((bot.hp ?? 1) <= 0) return true;
  return hpRatio(bot) < config.emergencyHealRatio;
}

export function needsHealBeforeDungeon(bot) {
  if ((bot.hp ?? 1) <= 0) return true;
  return hpRatio(bot) < config.minEnterDungeonHp;
}

export function isHpFull(bot) {
  return hpRatio(bot) >= 0.95;
}

export function shouldLeaveHospital(bot) {
  if (!bot.healDoneAt) return false;
  if (Date.now() - bot.healDoneAt > config.hospitalLeaveCooldownMs) {
    bot.healDoneAt = null;
    return false;
  }
  return isHpFull(bot);
}

export function isNearHospital(bot, tolerance = 3) {
  return atGrid(bot, VILLAGE_HOSPITAL, tolerance);
}

/** @returns {'retreat'|'healing'|'healed'|null} */
export async function tickEmergencyHeal(bot) {
  if (bot.pendingHeal) {
    bot.pendingHeal = false;
    if (bot.mode === 'dungeon') return 'retreat';
  }

  if (!needsEmergencyHeal(bot) && !needsHealBeforeDungeon(bot)) {
    if (shouldLeaveHospital(bot) && isNearHospital(bot, 2)) {
      bot.healDoneAt = null;
    }
    return null;
  }

  if (bot.mode === 'dungeon') {
    return 'retreat';
  }

  if (atGrid(bot, VILLAGE_HOSPITAL, 0)) {
    const result = await healIfNeeded(bot);
    if (result?.goldFail) {
      speakEvent(bot, 'noGoldHeal');
      return 'healing';
    }
    if (isHpFull(bot) || !needsEmergencyHeal(bot)) {
      bot.healDoneAt = Date.now();
      bot.dwellUntil = 0;
      speakEvent(bot, 'lowHp');
      return 'healed';
    }
    return 'healing';
  }

  return 'healing';
}

export function shouldSkipHospitalTarget(bot) {
  if (shouldLeaveHospital(bot)) return true;
  if (bot.healDoneAt && Date.now() - bot.healDoneAt < config.hospitalLeaveCooldownMs) {
    return isHpFull(bot);
  }
  return false;
}
