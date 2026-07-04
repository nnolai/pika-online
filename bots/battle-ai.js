import * as api from './api.js';
import { config } from './config.js';
import { smartSellMarks } from './quest-brain.js';
import { recordBattleMemory } from './memory-brain.js';
import { saveMemory } from './memory-brain.js';
import { speakEvent } from './chat-brain.js';
import { getFleeThreshold } from './persona-brain.js';
import { reflectOnEvent, checkLevelUp } from './agent-brain.js';

const HEAL_SKILLS = ['ml_recover', 'life_mp_recovery'];
const MELEE_ATTACK_SKILLS = ['ml_v2_power_slash', 'ml_v2_combo'];
const MAGIC_ATTACK_SKILLS = ['ml_v2_magic_wind', 'ml_v2_magic_fire', 'ml_v2_magic_water', 'ml_v2_magic_earth'];

export function pickAttackTarget(enemies) {
  const alive = (enemies || []).filter((e) => (e.curHp ?? e.hp ?? 1) > 0);
  if (!alive.length) return null;
  alive.sort((a, b) => (a.curHp ?? a.hp) - (b.curHp ?? b.hp));
  return alive[0].unitId || alive[0].id;
}

function resolveMyUnitId(bot, payload) {
  if (bot.socketId === payload.partyLeaderId) return 'player-main';
  const members = payload.partyMembers || [];
  const m = members.find((p) => p.socketId === bot.socketId);
  if (m?.unitId) return m.unitId;
  if (bot.socketId) return `player-${bot.socketId}`;
  return 'player-main';
}

function findSkill(bot, keys) {
  const skills = bot.learnedSkills || [];
  for (const key of keys) {
    const s = skills.find((sk) => sk.skillKey === key);
    if (s) return s;
  }
  return null;
}

function mpCost(skill) {
  return skill?.baseMp ?? skill?.base_mp ?? 10;
}

function canAffordSkill(bot, skill) {
  const mp = bot.mp ?? 999;
  return mp >= mpCost(skill);
}

function myHpFromUnits(bot, payload) {
  const units = payload.units || payload.unitState || [];
  const myId = resolveMyUnitId(bot, payload);
  const me = units.find((u) => u.unitId === myId);
  if (me) {
    const hp = me.hp ?? me.curHp;
    const maxHp = me.maxHp ?? bot.maxHp;
    if (maxHp) return { hp, maxHp, ratio: hp / maxHp };
  }
  const ratio = bot.maxHp ? (bot.hp ?? bot.maxHp) / bot.maxHp : 1;
  return { hp: bot.hp, maxHp: bot.maxHp, ratio };
}

export function buildBattleCommands(bot, payload) {
  const commands = [];
  const units = payload.units || payload.unitState || [];
  const enemies = payload.enemies || units.filter((u) => u.side === 'red');
  const enemyCount = enemies.filter((e) => (e.hp ?? e.curHp ?? 1) > 0 && e.alive !== false).length;
  const myUnitId = resolveMyUnitId(bot, payload);

  if (!myUnitId) return commands;

  const fleeAt = getFleeThreshold(bot);
  if (enemyCount >= fleeAt) {
    commands.push({ attackerId: myUnitId, type: 'flee' });
    return commands;
  }

  const { ratio: hpRatio } = myHpFromUnits(bot, { ...payload, units });
  const attackKeys = bot.preset === 'magic' ? MAGIC_ATTACK_SKILLS : MELEE_ATTACK_SKILLS;

  if (hpRatio < 0.35) {
    const heal = findSkill(bot, HEAL_SKILLS);
    if (heal && canAffordSkill(bot, heal)) {
      commands.push({
        attackerId: myUnitId,
        type: 'skill',
        skillKey: heal.skillKey,
        targetId: myUnitId,
      });
      return commands;
    }
    commands.push({ attackerId: myUnitId, type: 'defense' });
    return commands;
  }

  const targetId = pickAttackTarget(enemies);
  if (!targetId) {
    commands.push({ attackerId: myUnitId, type: 'defense' });
    return commands;
  }

  if (enemyCount >= 2) {
    const aoe = findSkill(bot, MAGIC_ATTACK_SKILLS);
    if (aoe && canAffordSkill(bot, aoe)) {
      commands.push({
        attackerId: myUnitId,
        type: 'skill',
        skillKey: aoe.skillKey,
        targetId,
      });
      return commands;
    }
  }

  const atkSkill = findSkill(bot, attackKeys);
  if (atkSkill && canAffordSkill(bot, atkSkill)) {
    commands.push({
      attackerId: myUnitId,
      type: 'skill',
      skillKey: atkSkill.skillKey,
      targetId,
    });
    return commands;
  }

  commands.push({ attackerId: myUnitId, type: 'attack', targetId });
  return commands;
}

function emitCommands(bot, battleId, commands) {
  for (const cmd of commands) {
    bot.socket.emit('battle_command', { battleId, command: cmd });
  }
}

export async function refreshLearnedSkills(bot) {
  try {
    const res = await api.getSkills(bot.charId);
    bot.learnedSkills = (res.skills || []).map((s) => ({
      skillKey: s.skill_key || s.skillKey,
      level: s.level ?? 1,
      baseMp: s.base_mp ?? s.baseMp ?? 10,
    }));
  } catch (err) {
    console.warn(`[${bot.username}] refresh skills:`, err.message);
  }
}

export function handlePartyBattleStart(bot, payload) {
  bot.isBattling = true;
  bot.currentBattleId = payload.battleId;
  bot._battlePayload = payload;
  bot._lastEnemyCount = payload.enemies?.length ?? 0;
  bot.emitBattleStatus(true);
  const cmds = buildBattleCommands(bot, payload);
  emitCommands(bot, payload.battleId, cmds);
}

export function handleBattleTimeline(bot, payload) {
  if (!bot.isBattling || !payload) return;
  if (payload.battleEnded) return;
  if (payload.battleId && bot.currentBattleId && payload.battleId !== bot.currentBattleId) return;

  const cmds = buildBattleCommands(bot, {
    ...bot._battlePayload,
    units: payload.unitState,
    unitState: payload.unitState,
  });
  if (cmds.length) {
    emitCommands(bot, payload.battleId || bot.currentBattleId, cmds);
  }
}

export async function handlePartyBattleEnd(bot, payload = {}) {
  bot.isBattling = false;
  bot._battlePayload = null;
  const battleId = bot.currentBattleId;
  bot.currentBattleId = null;
  bot.emitBattleStatus(false);

  const won = payload.win === true;
  const fled = payload.fled === true;
  bot.recordBattleOutcome(won);

  const enemyCount = bot._lastEnemyCount ?? 0;
  recordBattleMemory(bot, {
    floor: bot.map004Level,
    won,
    fled,
    enemyCount,
  });

  if (won) {
    reflectOnEvent(bot, 'battle_win', { floor: bot.map004Level });
  } else if (!fled) {
    reflectOnEvent(bot, 'battle_loss', { floor: bot.map004Level });
  }

  if (bot._newFloorRecord) {
    speakEvent(bot, 'newRecord');
    bot._newFloorRecord = null;
  } else if (!won && !fled) {
    speakEvent(bot, 'afterLoss');
  }

  bot.battlesSinceSell = (bot.battlesSinceSell || 0) + 1;
  try {
    const ability = await api.getAbility(bot.charId);
    if (ability.success) {
      const a = ability.ability;
      const prevLevel = bot.level;
      bot.level = a.level ?? bot.level;
      bot.gold = a.gold ?? bot.gold;
      bot.hp = a.hp;
      bot.mp = a.mp;
      bot.maxHp = a.max_hp;
      bot.maxMp = a.max_mp;
      checkLevelUp(bot, prevLevel);
    }
    if ((bot.hp ?? 1) <= 0 || (bot.maxHp && bot.hp / bot.maxHp < config.emergencyHealRatio)) {
      bot.pendingHeal = true;
    }
    if (bot.battlesSinceSell >= config.sellMarksEveryNBattles) {
      await smartSellMarks(bot);
      bot.battlesSinceSell = 0;
    } else {
      await smartSellMarks(bot, { minExcess: 5 });
    }
    saveMemory(bot);
  } catch (err) {
    console.warn(`[${bot.username}] post-battle:`, err.message);
  }
}
