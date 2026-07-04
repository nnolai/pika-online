import { skillWishlist } from './build-presets.js';
import { config } from './config.js';
import * as api from './api.js';
import {
  ADVENTURER_INN,
  VILLAGE_HOSPITAL,
} from './collision.js';
import { hasSpendingBudget, isPoverty } from './growth-brain.js';
import { recordSkillLearned, recordSkillAttempt } from './memory-brain.js';
import { reflectOnEvent } from './agent-brain.js';
import { refreshLearnedSkills } from './battle-ai.js';
import { speakEvent } from './chat-brain.js';
import { needsEmergencyHeal } from './heal-brain.js';

const SHOP_SPOTS = {
  weapon: { gridX: 14, gridY: 22, label: '武器店' },
  magic: { gridX: 6, gridY: 31, label: '魔術店' },
  adventure: ADVENTURER_INN,
};

export function getShopSpotForSkill(entry) {
  return SHOP_SPOTS[entry.shop] || ADVENTURER_INN;
}

export async function pickNextSkillToLearn(bot) {
  const wishlist = skillWishlist(bot.preset, bot.index);
  const learned = new Set(bot.memory?.skillsLearned || []);
  const skillsRes = await api.getSkills(bot.charId);
  for (const s of skillsRes.skills || []) {
    learned.add(s.skill_key || s.skillKey);
  }

  const personality = bot.memory?.personality || 'cautious';
  const ordered = [...wishlist];
  if (personality === 'cautious') {
    ordered.sort((a, b) => {
      const healA = /recover|mp_recovery/i.test(a.skillKey) ? -1 : 0;
      const healB = /recover|mp_recovery/i.test(b.skillKey) ? -1 : 0;
      return healA - healB;
    });
  } else if (personality === 'bold') {
    ordered.sort((a, b) => {
      const atkA = /slash|combo|magic_fire|magic_wind/i.test(a.skillKey) ? -1 : 0;
      const atkB = /slash|combo|magic_fire|magic_wind/i.test(b.skillKey) ? -1 : 0;
      return atkA - atkB;
    });
  }

  for (const entry of ordered) {
    if (learned.has(entry.skillKey)) continue;
    const catalog = await api.shopSkills(bot.charId, entry.shop);
    if (!catalog.success) continue;
    const item = (catalog.catalog || []).find((c) => c.skillKey === entry.skillKey);
    if (!item || item.learned) continue;
    return { ...entry, price: item.price ?? 200 };
  }
  return null;
}

export function needsSkillLearning(bot) {
  if (bot.mode === 'dungeon' || bot.isBattling) return null;
  if (needsEmergencyHeal(bot)) return null;
  if (isPoverty(bot)) return null;
  if (!bot.errandsDone) return null;

  const personality = bot.memory?.personality || 'cautious';
  if (personality === 'cautious' && !hasSpendingBudget(bot, 400)) return null;
  if (!hasSpendingBudget(bot)) return null;

  return bot._nextSkillToLearn || null;
}

export async function refreshSkillGoal(bot) {
  bot._nextSkillToLearn = await pickNextSkillToLearn(bot);
  return bot._nextSkillToLearn;
}

export async function tickSkillLearning(bot) {
  const entry = bot._nextSkillToLearn || (await pickNextSkillToLearn(bot));
  if (!entry) return false;

  const price = entry.price ?? 200;
  if ((bot.gold ?? 0) < price + config.reserveGoldBuffer) {
    recordSkillAttempt(bot, entry, false, 'gold');
    bot._nextSkillToLearn = null;
    return false;
  }

  const r = await api.learnSkill(bot.charId, entry.skillKey, entry.shop);
  if (r.ok) {
    bot.gold = r.data?.gold ?? bot.gold - price;
    recordSkillLearned(bot, entry.skillKey);
    reflectOnEvent(bot, 'skill_learned', { skillKey: entry.skillKey });
    recordSkillAttempt(bot, entry, true);
    await refreshLearnedSkills(bot);
    speakEvent(bot, 'learnedSkill', { skillKey: entry.skillKey });
    console.log(`[${bot.username}] 學會 ${entry.skillKey}`);
    bot._nextSkillToLearn = await pickNextSkillToLearn(bot);
    bot.dwellUntil = Date.now() + 3000;
    return true;
  }

  recordSkillAttempt(bot, entry, false, r.data?.message || 'fail');
  bot._nextSkillToLearn = null;
  return false;
}
