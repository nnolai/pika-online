#!/usr/bin/env node
import { config, botUsername } from './config.js';
import { provisionAll } from './provision.js';
import { GameBot } from './GameBot.js';
import { formSquads, assignSquads } from './squad.js';
import * as api from './api.js';
import { pickBuildPreset, petMonsterForBot } from './build-presets.js';
import { randomWalkableNear } from './collision.js';
import { saveMemory } from './memory-brain.js';

function parseArgs(argv) {
  const args = { provision: false, count: config.botCount, offset: config.botOffset };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--provision') args.provision = true;
    else if (argv[i] === '--count' && argv[i + 1]) args.count = parseInt(argv[++i], 10);
    else if (argv[i] === '--offset' && argv[i + 1]) args.offset = parseInt(argv[++i], 10);
  }
  return args;
}

async function loadAccount(index) {
  const username = botUsername(index);
  const login = await api.login(username, config.botPassword);
  if (!login.ok) return null;
  const charId = login.userData.char_id;
  const ability = await api.getAbility(charId);
  const spawn = randomWalkableNear(25, 25, 10);
  return {
    username,
    password: config.botPassword,
    charId,
    charName: ability.ability?.char_name || username,
    preset: pickBuildPreset(index),
    preferredPetId: petMonsterForBot(index),
    skin_id: ability.ability?.skin_id ?? index % 8,
    gridX: spawn.gridX,
    gridY: spawn.gridY,
  };
}

async function main() {
  const args = parseArgs(process.argv);
  console.log(`[bots] server=${config.serverUrl} count=${args.count} offset=${args.offset}`);

  if (args.provision) {
    await provisionAll(args.count, args.offset);
  }

  const accounts = [];
  for (let i = 0; i < args.count; i++) {
    const index = args.offset + i;
    const acc = await loadAccount(index);
    if (!acc) {
      console.error(`[bots] 無法登入 ${botUsername(index)}，請先 --provision`);
      process.exitCode = 1;
      return;
    }
    accounts.push({ acc, index });
  }

  const bots = [];
  for (let i = 0; i < accounts.length; i++) {
    const { acc, index } = accounts[i];
    const bot = new GameBot(acc, index);
    try {
      await bot.connect();
      bots.push(bot);
      if (i < accounts.length - 1) {
        const stagger = config.connectStaggerMs + Math.floor(Math.random() * 150);
        await new Promise((r) => setTimeout(r, stagger));
      }
    } catch (err) {
      console.error(`[${acc.username}] 連線失敗:`, err.message);
    }
  }

  if (bots.length === 0) {
    console.error('[bots] 無 bot 連線成功');
    process.exitCode = 1;
    return;
  }

  const squads = formSquads(bots);
  assignSquads(bots, squads);

  for (const bot of bots) {
    await bot.start();
  }

  console.log(`[bots] ${bots.length} 個 bot 運行中（${squads.length} 隊，迷宮內組隊）`);

  const shutdown = () => {
    console.log('[bots] 關閉中…');
    for (const b of bots) {
      saveMemory(b);
      b.stop();
    }
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[bots] fatal:', err);
  process.exit(1);
});
