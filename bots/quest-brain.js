import * as api from './api.js';
import { ADVENTURER_INN } from './collision.js';

export async function refreshQuestState(bot) {
  try {
    const st = await api.adventureQuestStatus(bot.charId, bot.username);
    if (!st.success) return null;
    bot.isAdventurer = st.isAdventurer === true || st.isAdventurer === 1;
    bot.questList = st.quests || [];
    bot.advRank = st.advRank ?? 1;
    if (st.gold != null) bot.gold = st.gold;
    pickActiveQuest(bot);
    return st;
  } catch (err) {
    console.warn(`[${bot.username}] refreshQuestState:`, err.message);
    return null;
  }
}

export function pickActiveQuest(bot) {
  const quests = bot.questList || [];
  const turnIn = quests.filter((q) => q.canTurnIn);
  if (turnIn.length) {
    bot.activeQuest = turnIn[bot.index % turnIn.length];
    return;
  }

  const pool = quests.filter((q) => !q.locked && !q.completed);
  if (!pool.length) {
    bot.activeQuest = null;
    return;
  }
  const daily = pool.filter((q) => q.type === 'daily');
  const regular = pool.filter((q) => q.type === 'regular');
  const sorted = [...daily, ...regular].sort((a, b) => {
    const progA = (a.ownedQty || 0) / (a.qty || 10);
    const progB = (b.ownedQty || 0) / (b.qty || 10);
    return progB - progA;
  });
  bot.activeQuest = sorted[bot.index % sorted.length] || pool[0];
}

export function needsInnVisit(bot) {
  if (!bot.isAdventurer) return true;
  const quests = bot.questList || [];
  if (quests.some((q) => q.canTurnIn)) return true;
  return false;
}

/** itemId -> minimum qty to keep in bag */
export function computeReservedMarks(bot) {
  const reserved = new Map();
  const quests = bot.questList || [];

  for (const q of quests) {
    if (q.canTurnIn) {
      reserved.set(Number(q.itemId), Number(q.qty));
    }
  }

  const active = bot.activeQuest;
  if (active && !active.canTurnIn && !active.completed) {
    const id = Number(active.itemId);
    const owned = Number(active.ownedQty) || 0;
    if (owned > 0) {
      reserved.set(id, Math.max(reserved.get(id) || 0, owned));
    }
  }

  return reserved;
}

export async function smartSellMarks(bot, opts = {}) {
  await refreshQuestState(bot);
  const reserved = computeReservedMarks(bot);
  const inv = await api.getInventory(bot.username);
  const stacksByItem = new Map();

  for (const item of inv.items || []) {
    const id = Number(item.item_id);
    if (id >= 201 && id <= 260) {
      if (!stacksByItem.has(id)) stacksByItem.set(id, []);
      stacksByItem.get(id).push(item);
    }
  }

  for (const [itemId, stacks] of stacksByItem) {
    const keep = reserved.get(itemId) || 0;
    let totalQty = stacks.reduce((s, i) => s + (Number(i.quantity) || 1), 0);
    let sellable = totalQty - keep;
    if (opts.minExcess && sellable < opts.minExcess) continue;
    if (sellable <= 0) continue;

    for (const item of stacks) {
      if (sellable <= 0) break;
      const qty = Number(item.quantity) || 1;
      const sellQty = Math.min(qty, sellable);
      const r = await api.shopSell(bot.username, item.instance_id, sellQty);
      if (r.ok) {
        bot.gold = r.data.gold;
        sellable -= sellQty;
        console.log(`[${bot.username}] 賣印記 +${r.data.earned}G (留 ${keep} 個任務用)`);
      }
    }
  }
}

export async function visitAdventurerInn(bot) {
  try {
    if (!bot.isAdventurer) {
      const r = await api.adventurerRegister(bot.charId, bot.username);
      if (r.ok) bot.isAdventurer = true;
    }

    await refreshQuestState(bot);
    let turnedIn = 0;

    for (const q of bot.questList || []) {
      if (!q.canTurnIn) continue;
      const r = await api.adventureQuestTurnin(bot.charId, bot.username, q.questKey);
      if (r.ok) {
        turnedIn++;
        bot.gold = r.data.gold ?? bot.gold;
        console.log(`[${bot.username}] 交任務 ${q.itemName} +${r.data.reward}G`);
      }
    }

    await refreshQuestState(bot);
    await smartSellMarks(bot);

    if (turnedIn > 0) {
      const ability = await api.getAbility(bot.charId);
      if (ability.success) bot.gold = ability.ability.gold ?? bot.gold;
    }
  } catch (err) {
    console.warn(`[${bot.username}] adventurer inn:`, err.message);
  }
}

export function getInnSpot() {
  return ADVENTURER_INN;
}
