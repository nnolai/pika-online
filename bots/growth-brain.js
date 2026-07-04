import * as api from './api.js';
import { config } from './config.js';
import {
  skillWishlist,
  statForAddPoint,
  ITEM_AXE,
  ITEM_WATER,
  WATER_PRICE,
  petCommandBooksForPreset,
} from './build-presets.js';
import { smartSellMarks } from './quest-brain.js';

export function hasSpendingBudget(bot, extraCost = 0) {
  return (bot.gold ?? 0) >= config.minGoldForSpending + extraCost;
}

export function isPoverty(bot) {
  return (bot.gold ?? 0) < config.povertyGoldThreshold;
}

export async function runGrowthTick(bot) {
  try {
    const ability = await api.getAbility(bot.charId);
    if (!ability.success) return;
    const a = ability.ability;
    bot.level = a.level;
    bot.gold = a.gold ?? 0;
    bot.hp = a.hp;
    bot.maxHp = a.max_hp;
    bot.mp = a.mp;
    bot.maxMp = a.max_mp;
    bot.bpPoints = a.bp_points ?? 0;
    bot.isAdventurer = a.is_adventurer === 1 || a.is_adventurer === true;

    await spendBpPoints(bot);
    if (!isPoverty(bot)) {
      await tryLearnNextSkill(bot);
      await tryBuyAxe(bot);
      await tryWaterQuest(bot);
      await tryEnhancePet(bot);
    }
  } catch (err) {
    console.warn(`[${bot.username}] growth tick:`, err.message);
  }
}

async function spendBpPoints(bot) {
  const attr = statForAddPoint(bot.preset);
  let guard = 20;
  while (bot.bpPoints > 0 && guard-- > 0) {
    const r = await api.addPoint(bot.charId, attr);
    if (!r.ok) break;
    bot.bpPoints = r.data.new_points ?? 0;
  }
}

async function tryLearnNextSkill(bot) {
  if (!hasSpendingBudget(bot)) return;
  const wishlist = skillWishlist(bot.preset, bot.index);
  const learned = new Set();
  const skillsRes = await api.getSkills(bot.charId);
  for (const s of skillsRes.skills || []) learned.add(s.skill_key || s.skillKey);

  const reserve = config.reserveGoldBuffer;
  for (const entry of wishlist) {
    if (learned.has(entry.skillKey)) continue;
    const catalog = await api.shopSkills(bot.charId, entry.shop);
    if (!catalog.success || !catalog.canLearnMore) return;
    const item = (catalog.catalog || []).find((c) => c.skillKey === entry.skillKey);
    if (!item || item.learned) continue;
    const price = item.price ?? 200;
    if ((bot.gold ?? 0) < price + reserve) return;
    const r = await api.learnSkill(bot.charId, entry.skillKey, entry.shop);
    if (r.ok) {
      bot.gold = r.data.gold ?? bot.gold - price;
      console.log(`[${bot.username}] 學會 ${entry.skillKey}`);
      return;
    }
  }
}

async function tryBuyAxe(bot) {
  if (bot.preset !== 'melee') return;
  if (!hasSpendingBudget(bot, 100)) return;
  const inv = await api.getInventory(bot.username);
  const hasAxe = (inv.items || []).some((i) => Number(i.item_id) === ITEM_AXE);
  if (hasAxe) return;
  const r = await api.shopBuy(bot.charId, bot.username, ITEM_AXE, 100, 1);
  if (r.ok) console.log(`[${bot.username}] 買咗新手斧`);
}

async function tryWaterQuest(bot) {
  if (!hasSpendingBudget(bot, 200)) return;
  const st = await api.guardWaterStatus(bot.charId, bot.username);
  if (!st.success) return;
  const pending = Object.entries(st.guards || {}).filter(([, v]) => !v.completed);
  if (pending.length === 0) return;

  let waterQty = st.waterQty || 0;
  while (waterQty < pending.length && hasSpendingBudget(bot, WATER_PRICE + 200)) {
    const r = await api.shopBuy(bot.charId, bot.username, ITEM_WATER, WATER_PRICE, 1);
    if (!r.ok) break;
    waterQty++;
    bot.gold = r.data.gold;
  }

  for (const [questKey] of pending) {
    if (waterQty <= 0) break;
    const r = await api.guardWaterDeliver(bot.charId, bot.username, questKey);
    if (r.ok) {
      waterQty--;
      bot.gold = r.data.gold;
      console.log(`[${bot.username}] 送水 ${questKey}`);
    }
  }
}

async function tryEnhancePet(bot) {
  if (!hasSpendingBudget(bot, config.petEnhanceMinGold)) return;

  const petsRes = await api.getPets(bot.charId);
  const pet = (petsRes.pets || []).find((p) => p.is_active) || petsRes.pets?.[0];
  if (!pet) return;

  const inv = await api.getInventory(bot.username);
  let cmdItem = (inv.items || []).find((i) => {
    const id = Number(i.item_id);
    return id >= 101 && id <= 110;
  });

  if (!cmdItem) {
    const books = petCommandBooksForPreset(bot.preset);
    const itemId = books[bot.index % books.length];
    const r = await api.shopBuy(bot.charId, bot.username, itemId, 100, 1);
    if (!r.ok) return;
    bot.gold = r.data.gold ?? bot.gold - 100;
    const inv2 = await api.getInventory(bot.username);
    cmdItem = (inv2.items || []).find((i) => Number(i.item_id) === itemId);
    if (!cmdItem) return;
  }

  const cmds = pet.ai_commands || [];
  let slotIndex = cmds.findIndex((c) => c === 'standby' || c?.kind === 'standby');
  if (slotIndex < 0) slotIndex = 0;

  const r = await api.usePetCommandItem(
    bot.charId, bot.username, cmdItem.instance_id, pet.pet_id, slotIndex,
  );
  if (r.ok) {
    console.log(`[${bot.username}] 強化寵物指令 slot ${slotIndex}`);
  }
}

/** @deprecated use smartSellMarks from quest-brain */
export async function sellMarkTokens(bot) {
  return smartSellMarks(bot);
}

export async function healIfNeeded(bot) {
  try {
    const ability = await api.getAbility(bot.charId);
    if (!ability.success) return { ok: false };
    const a = ability.ability;
    bot.hp = a.hp;
    bot.maxHp = a.max_hp;
    bot.mp = a.mp;
    bot.maxMp = a.max_mp;
    bot.gold = a.gold ?? bot.gold;

    const hpRatio = bot.maxHp ? bot.hp / bot.maxHp : 1;
    let goldFail = false;

    if (hpRatio < 0.95) {
      const r = await api.hospitalHeal(bot.charId, 'hp');
      if (r.ok && r.data?.success) {
        bot.hp = r.data.hp ?? bot.maxHp;
        bot.gold = r.data.gold ?? bot.gold;
      } else if (r.data?.message?.includes('金幣')) {
        goldFail = true;
      }
    }
    const mpRatio = bot.maxMp ? bot.mp / bot.maxMp : 1;
    if (mpRatio < 0.5 && (bot.gold ?? 0) > 0) {
      const r = await api.hospitalHeal(bot.charId, 'mp_hp', { partialMp: true });
      if (r.ok && r.data?.success) {
        bot.hp = r.data.hp ?? bot.hp;
        bot.mp = r.data.mp ?? bot.mp;
        bot.gold = r.data.gold ?? bot.gold;
      }
    }
    await api.hospitalHeal(bot.charId, 'pet');
    return { ok: true, goldFail };
  } catch (err) {
    console.warn(`[${bot.username}] heal:`, err.message);
    return { ok: false };
  }
}
