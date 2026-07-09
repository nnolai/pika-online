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

  // ✨✨✨ 核心關鍵修正：將成功建立連線嘅 Bot 陣列，綁定去全域引用 global 變數 ✨✨✨
  global.allBotsRef = bots;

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


// =====================================================================
// 🏰 摩拉 AI 大軍 - 全域樓層與狀態監控雷達區塊 (一鍵追加)
// =====================================================================

// 🌟 【功能一】每 20 秒自動在 Log 刷屏匯報大局進度
setInterval(() => {
  const bots = global.allBotsRef || [];
  if (bots.length === 0) return;

  const total = bots.length;
  const activeInDungeon = bots.filter(b => b.currentMapId === 'map004' || b.mode === 'dungeon');
  
  // 算出目前全場衝到最高係第幾層
  const maxFloor = activeInDungeon.length > 0 
    ? Math.max(...activeInDungeon.map(b => b.map004Level || 1)) 
    : 1;

  // 算出目前有多少人在第 5 層（Boss層）及以上
  const highFloorCount = activeInDungeon.filter(b => (b.map004Level || 1) >= 5).length;
  // 算出有多少人在村莊待命補給
  const villageCount = bots.filter(b => b.currentMapId === 'map003' || b.mode === 'village').length;

  console.log(`\n[bots] 📊 在線狀態: ${total} 隻 | 村莊待命: ${villageCount} 隻 | 迷宮廝殺: ${activeInDungeon.length} 隻 | 前線最高已推進至: 🏰 L${maxFloor} (L5以上共: ${highFloorCount} 隻)`);
}, 20_000); // ⏱️ 每 20 秒自動報數一次


// 🌟 【功能二】隨時手動盤點！喺 Terminal 輸入 "f" 或者 "floor" 再按 Enter 觸發
process.stdin.setEncoding('utf8');
process.stdin.on('data', (text) => {
  const input = text.trim().toLowerCase();

  if (input === 'f' || input === 'floor') {
    console.log('\n=================== 🏰 摩拉 AI 大軍樓層詳細盤點報告 🏰 ===================');
    
    const allBots = global.allBotsRef || []; 
    let villageCount = 0;
    const floorStats = {}; 
    const squadLeaders = []; 

    if (allBots.length === 0) {
      console.log('❌ 暫時未有活躍中的 Bot 數據，請確保 global.allBotsRef 綁定正確。');
    } else {
      allBots.forEach((bot) => {
        if (bot.mode === 'village' || bot.currentMapId === 'map003') {
          villageCount++;
        } else if (bot.mode === 'dungeon' || bot.currentMapId === 'map004') {
          const f = bot.map004Level || 1;
          floorStats[f] = (floorStats[f] || 0) + 1;
          
          // 如果係隊長，順便抓出牠的戰隊進度同血量狀態
          if (bot.isPartyLeader) {
            const hpPct = bot.maxHp ? Math.round((bot.hp / bot.maxHp) * 100) : 100;
            squadLeaders.push(`👑 [${bot.username}] (當前:L${f} | 目標:L${bot.targetFloor} | 隊長血量:${hpPct}%)`);
          }
        }
      });

      console.log(`🏡 在線村莊補給/待命人數: ${villageCount} 隻`);
      console.log('⚔️ 副本各樓層實時分佈狀態:');
      for (let f = 1; f <= 10; f++) {
        if (floorStats[f]) {
          console.log(`   ├─ 🔴 地下城 第 [ ${f} ] 層: 共 ${floorStats[f]} 隻 Bot 正在狂刷`);
        }
      }
      
      if (squadLeaders.length > 0) {
        console.log('\n⚔️ 當前帶隊衝鋒的活躍隊長名單:');
        console.log('   ' + squadLeaders.join('\n   '));
      } else {
        console.log('\nℹ️ 當前迷宮內暂無活躍的 Bot 隊長（可能都在村莊準備或重組中）。');
      }
    }
    console.log('=====================================================================\n');
  }
});