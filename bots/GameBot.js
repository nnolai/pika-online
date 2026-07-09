import { io } from 'socket.io-client';
import https from 'https';
import { config } from './config.js';
import * as api from './api.js';
import {
  canWalkOnMap,
  randomWalkableNear,
  DUNGEON_TELEPORT,
  atGrid,
} from './collision.js';
import { ensurePet } from './pet-brain.js';
import { runGrowthTick, healIfNeeded } from './growth-brain.js';
import { smartSellMarks, refreshQuestState, visitAdventurerInn } from './quest-brain.js';
import {
  handlePartyBattleStart,
  handlePartyBattleEnd,
  handleBattleTimeline,
  refreshLearnedSkills,
} from './battle-ai.js';
import { joinSquad, leaveSquad } from './squad.js';
import {
  initVillageState,
  getVillageMoveTarget,
  onReachVillageSpot,
  tickVillageDwell,
  tickVillageQuestRefresh,
  getVillageFollowStep,
} from './village-brain.js';
import { trackPosition } from './explore-brain.js';
import {
  initDungeonState,
  shouldRetreatFromDungeon,
  canDescendFloor,
  rollEncounter,
  canStartEncounter,
  getFollowStep,
  getPortalSpot,
} from './dungeon-brain.js';
import { getDungeonNavStep } from './dungeon-nav-brain.js';
import { maybeSpeak, scheduleChat, speakEvent } from './chat-brain.js';
import { onPlayerUpdate, tryJoinHumanParty } from './social-brain.js';
import {
  applyPartyMapSync,
  syncSquadToLeaderDungeon,
  syncFromLeaderIfNeeded,
} from './map-sync.js';
import { loadMemory, saveMemory, tickMemoryTime, recordDungeonEnter } from './memory-brain.js';
import { tickEmergencyHeal } from './heal-brain.js';
import { needsHealBeforeDungeon } from './heal-brain.js';
import { recomputeTargetFloor, shouldLeaderEnterDungeon } from './goal-brain.js';
import { refreshSkillGoal } from './skill-brain.js';
import { checkLevelUp, checkStagnation, reflectOnEvent } from './agent-brain.js';
import { shouldMemberBreakFollow } from './agenda-brain.js';
import { maybeFlavorPause, wandererTimeLimit, socialMoveStep } from './flavor-brain.js';
import { pickBuildPreset, petMonsterForBot } from './build-presets.js';

export class GameBot {
  constructor(account, index) {
    this.username = account.username;
    this.password = account.password;
    this.charId = account.charId;
    this.charName = account.charName;
    this.preset = account.preset;
    this.preferredPetId = account.preferredPetId;
    this.index = index;
    this.skin_id = account.skin_id ?? 0;
    this.gridX = account.gridX ?? 25;
    this.gridY = account.gridY ?? 25;
    this.face = 1;
    this.currentView = 'DOWN';
    this.currentMapId = 'map003';
    this.map004Level = 1;
    this.socket = null;
    this.socketId = null;
    this.isPartyLeader = false;
    this.partyRole = 'solo';
    this.partyLeaderBot = null;
    this.partySlotIndex = 0;
    this.squad = null;
    this.squadJoined = false;
    this.humanPartyJoined = false;
    this.humanPartyLeaderId = null;
    this.nearbyPlayers = new Map();
    this.learnedSkills = [];
    this.isBattling = false;
    this.currentBattleId = null;
    this.mode = 'village';
    this.hotspotIdx = 0;
    this.floorWins = 0;
    this.floorLosses = 0;
    this.targetFloor = null;
    this.dungeonMs = 0;
    this.villageMs = 0;
    this.modeEnteredAt = Date.now();
    this.trailHistory = [[this.gridX, this.gridY]];
    this._pendingStep = false;
    this._moveTimer = null;
    this._chatTimer = null;
    this._growthTimer = null;
    this._running = false;
    this.hasPet = false;
    this.activePetId = null;
    this.needsChiefVisit = true;
    this.isAdventurer = false;
    this.level = 1;
    this.gold = 0;
    this.hp = 1;
    this.maxHp = 1;
    this.mp = 1;
    this.maxMp = 1;
    this.recentChats = [];
    this.battlesSinceSell = 0;
    this.questList = [];
    this.activeQuest = null;
    this.lastMoveAt = Date.now();
    this.humanPartyWaitStartedAt = null;
    this.idleWanderTarget = null;
    this.memory = null;
    this.pendingHeal = false;
    this.healDoneAt = null;
    this._memoryTimer = null;
    this._lastStatsRefresh = 0;
    this._statsCacheValid = false;
    this._pendingSquadRejoin = false;
    this._pendingEncounter = false;
    
    // 互斥鎖狀態
    this._processingSpot = false;

    const baseTick = config.moveDurationMs + (index % 7) * 25;
    this.moveTickMs = baseTick + Math.floor(Math.random() * 120);
    this.moveStepMs = 300 + (index % 5) * 30 + Math.floor(Math.random() * 80);
    
    initVillageState(this);
    initDungeonState(this);
  }

  _accumulateModeTime() {
    const now = Date.now();
    const elapsed = now - (this.modeEnteredAt || now);
    if (this.mode === 'dungeon') this.dungeonMs += elapsed;
    else this.villageMs += elapsed;
    this.modeEnteredAt = now;
  }

  inParty() {
    return this.squadJoined || this.humanPartyJoined;
  }

  async connect() {
    if (config.tlsInsecure) process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

    await new Promise((resolve, reject) => {
      const socketOpts = {
        transports: ['polling', 'websocket'],
        reconnection: true,
        reconnectionDelay: 2000,
      };
      if (config.tlsInsecure) {
        socketOpts.agent = new https.Agent({ rejectUnauthorized: false });
      }
      this.socket = io(config.serverUrl, socketOpts);

      this.socket.on('connect', () => {
        this.socketId = this.socket.id;
        resolve();
      });
      this.socket.on('connect_error', reject);

      this.socket.on('welcome', (data) => {
        this.sendPlayerState();
        if (data?.allPlayers) {
          for (const [sid, p] of Object.entries(data.allPlayers)) {
            onPlayerUpdate(this, { player: { ...p, id: p.id || sid } });
          }
        }
      });

      this.socket.on('player_update', (data) => onPlayerUpdate(this, data));

      this.socket.on('party_update', (data) => {
        this.partyLeaderId = data.party?.leaderId ?? null;
        if (this.partyLeaderId === this.socketId) {
          this.humanPartyJoined = false;
          this.humanPartyLeaderId = null;
        }
      });

      this.socket.on('party_map_sync', (data) => {
        if (!this.isPartyLeader && data) {
          applyPartyMapSync(this, data);
        }
      });

      this.socket.on('party_encounter_start', (data) => {
        this._pendingEncounter = false;
        // 進入戰鬥時，立刻暫停一切村莊/迷宮的尋路緩存，防止一邊打怪一邊在內存跑尋路！
        this.currentPath = [];
        this._dungeonPathCache = [];
        if (this.currentMapId === 'map003') syncFromLeaderIfNeeded(this);
        if (data?.payload) handlePartyBattleStart(this, data.payload);
      });
      this.socket.on('party_battle_end', (data) => {
        handlePartyBattleEnd(this, data?.payload).catch(console.error);
      });
      this.socket.on('battle_timeline', (data) => {
        if (!data?.payload) return;

        // ✨ 核心修正：Bot 唔需要每 100ms 睇住條 Timeline！
        // 只有當 Timeline 裡面包含「輪到自己回合(isMyTurn)」或者特定關鍵變動時才放行處理
        const payload = data.payload;
        const isImportantUpdate = payload.isMyTurn || payload.activeUnitId === this.charId || payload.actionExecuted;

        if (isImportantUpdate) {
          handleBattleTimeline(this, payload);
        } else {
          // 默默在內存更新基礎數值，不執行複雜的重繪或大腦思考邏輯，極大減輕 CPU 負擔
          if (payload.hp !== undefined) this.hp = payload.hp;
          if (payload.mp !== undefined) this.mp = payload.mp;
        }
      });
      this.socket.on('party_error', (data) => {
        console.warn(`[${this.username}] party_error: ${data?.message}`);
        if (data?.message?.includes('隊伍已滿')) {
          console.log(`[${this.username}] Party is full, re-evaluating party status.`);
          this._pendingSquadRejoin = true;
        } else if (data?.message?.includes('不在隊伍中')) {
          console.log(`[${this.username}] Not in party, resetting party status.`);
          this.squadJoined = false;
          this.humanPartyJoined = false;
          this.humanPartyLeaderId = null;
          this.partyLeaderId = null;
          this.partyRole = 'solo';
          this.partyLeaderBot = null;
          this._pendingSquadRejoin = true;
        }
      });
    });

    loadMemory(this);
    this.sendPlayerState();
    console.log(`[${this.username}] 連線 ${this.charName} (${this.socketId})`);
  }

  pushTrail(gx, gy) {
    this.trailHistory.unshift([gx, gy]);
    if (this.trailHistory.length > 10) this.trailHistory.pop();
  }

  buildState(extra = {}) {
    return {
      char_id: this.charId,
      name: this.charName,
      username: this.username,
      skin_id: this.skin_id,
      gridX: this.gridX,
      gridY: this.gridY,
      face: this.face,
      currentView: this.currentView,
      currentMapId: this.currentMapId,
      map004Level: this.currentMapId === 'map004' ? this.map004Level : undefined,
      isBattling: this.isBattling,
      trailHistory: this.trailHistory.slice(0, 5).map((c) => [...c]),
      ...extra,
    };
  }

  sendPlayerState() {
    if (!this.socket?.connected) return;
    this.socket.emit('player_state', { state: this.buildState() });
  }

  sendMove(extra = {}) {
    if (!this.socket?.connected) return;
    this.socket.emit('move', { state: this.buildState(extra) });
  }

  emitBattleStatus(isBattling) {
    if (!this.socket?.connected) return;
    this.socket.emit('battle_status', {
      isBattling: !!isBattling,
      battleBubbleEmoji: isBattling ? '⚔️' : null,
    });
  }

  async joinParty(leaderSocketId) {
    if (!this.socket?.connected || !leaderSocketId) return;
    this.socket.emit('party_join', { targetId: leaderSocketId });
  }

  recordBattleOutcome(won) {
    if (won) this.floorWins++;
    else this.floorLosses++;
  }

  async start() {
    if (this._running) return;
    this._running = true;
    this.modeEnteredAt = Date.now();
    await ensurePet(this);
    await refreshQuestState(this).catch(() => null);
    await refreshLearnedSkills(this).catch(() => null);
    await runGrowthTick(this).catch(() => null);
    await refreshSkillGoal(this).catch(() => null);
    this.scheduleLoops();
  }

  scheduleLoops() {
    this._scheduleMoveTick();
    this._chatTimer = scheduleChat(this, () => maybeSpeak(this));
    
    // ✨ 核心修正：拔除定時定點轟炸的 setInterval，改用 AI 動態時間分流交錯鎖
    this._scheduleGrowthAndStatsTick();

    this._memoryTimer = setInterval(() => {
      tickMemoryTime(this);
      saveMemory(this);
    }, config.memorySaveIntervalMs);
  }

  /**
   * ✨ 全新新增：AI 流量削峰填谷遞歸計時器（API Jittering）
   * 讓 50 隻 Bot 的數據刷新時間徹底錯開，完美解決 NAS 網絡超時與 fetch failed 瓶頸
   */
  _scheduleGrowthAndStatsTick() {
    if (!this._running) return;

    // 根據 Bot 的 index 算得一個基礎交錯延遲，再加入 5-15 秒的隨機擾動（Jitter）
    const baseDelay = 60_000 + (this.index % 10) * 2500;
    const jitter = Math.floor(Math.random() * 10_000);
    const totalDelay = baseDelay + jitter;

    this._growthTimer = setTimeout(async () => {
      if (!this._running) return;

      try {
        // 分批執行異步請求，降低瞬間並發壓力
        await runGrowthTick(this).catch(() => null);
        await refreshLearnedSkills(this).catch(() => null);
        await refreshQuestState(this).catch(() => null);
        await refreshSkillGoal(this).catch(() => null);
        
        checkStagnation(this);
        await this.refreshStats(true).catch(() => null);
      } catch (err) {
        // 靜默容錯，不干擾主線
      }

      // 遞歸呼叫下一次刷新，重新計算隨機擾動時間線
      this._scheduleGrowthAndStatsTick();
    }, totalDelay);
  }

  _scheduleMoveTick() {
    if (!this._running) return;
    const jitter = 1 + (Math.random() * 2 - 1) * config.moveTickJitterRatio;
    const delay = Math.max(200, Math.round(this.moveTickMs * jitter));
    this._moveTimer = setTimeout(() => {
      // 💡 修正：因為 tickMove 內部已經自帶異步 catch 防禦，這裡不需要也不應該再調用 .catch()
      this.tickMove(); 
      this._scheduleMoveTick();
    }, delay);
  }

  stop() {
    this._running = false;
    clearTimeout(this._moveTimer);
    clearInterval(this._chatTimer);
    
    // 💡 確保這裡同時相容清除 setTimeout / setInterval
    clearTimeout(this._growthTimer); 
    clearInterval(this._growthTimer);

    clearInterval(this._memoryTimer);
    saveMemory(this);
    this.socket?.disconnect();
  }

  tickMove() {
    if (!this._running || this.isBattling) return;

    const now = Date.now();

    // ✨✨✨ 核心修正：看門狗改用「真實座標與地圖變更」來監控定格 ✨✨✨
    this._lastRealGridX = this._lastRealGridX ?? this.gridX;
    this._lastRealGridY = this._lastRealGridY ?? this.gridY;
    this._lastRealMapId = this._lastRealMapId ?? this.currentMapId;
    this._watchdogTimer = this._watchdogTimer || now;

    // 如果位置或地圖有變動，刷新看門狗計時器與歷史紀錄
    if (this.gridX !== this._lastRealGridX || this.gridY !== this._lastRealGridY || this.currentMapId !== this._lastRealMapId) {
      this._lastRealGridX = this.gridX;
      this._lastRealGridY = this.gridY;
      this._lastRealMapId = this.currentMapId;
      this._watchdogTimer = now; // 真正有郁，刷新時間
    }

    // 檢查發呆冷卻。如果在正常交互（Dwell）中，看門狗不應該誤判
    const isDwelling = this.dwellUntil && now < this.dwellUntil;

    // 如果一隻 Bot 超過 7 秒「座標完全沒變過」，且不在正常交互發呆、也沒在戰鬥，強制啟動震盪喚醒機制！
    if (now - this._watchdogTimer > 7000 && !isDwelling && !this.isBattling) {
      console.log(`[${this.username}] 🚨 看門狗精準捕獲定格假死！目前座標 (${this.gridX}, ${this.gridY}) ${this.currentMapId}。正在強制沖刷所有異步鎖自救...`);
      
      this._pendingStep = false;
      this._processingSpot = false;
      this._pendingEncounter = false;
      this.currentPath = [];
      this._dungeonPathCache = [];
      this.dwellUntil = 0;
      this._watchdogTimer = now; // 重設看門狗，給牠下一個 7 秒重新規劃

      // 隨機往身邊跨出一步，物理性打破伺服器與客戶端之間的 Socket 非同步死鎖
      const rx = Math.floor(Math.random() * 3) - 1;
      const ry = Math.floor(Math.random() * 3) - 1;
      if (rx !== 0 || ry !== 0) {
        this.step(rx, ry, this.currentMapId || 'map003');
        return;
      }
    }

    // 發呆冷卻正常放行
    if (isDwelling) return;
    this.dwellUntil = 0;

    // 執行異步決策，並加上未捕獲崩潰安全防線
    if (this.mode === 'dungeon' || this.currentMapId === 'map004') {
      void this.tickDungeon().catch((err) => {
        console.error(`[${this.username}] tickDungeon 異步掛起防禦:`, err.message);
        this._pendingStep = false; // 強制解鎖移動
      });
    } else {
      void this.tickVillage().catch((err) => {
        console.error(`[${this.username}] tickVillage 異步掛起防禦:`, err.message);
        this._pendingStep = false; // 強制解鎖移動
      });
    }
  }

  async retreatToVillage() {
    const hadQuest = this.activeQuest && !this.activeQuest.completed;
    const squadRef = this.squad;
    
    if (this.squadJoined && this.squad) {
      await leaveSquad(this.squad);
    }
    
    if (this.humanPartyJoined && this.socket?.connected) {
      this.socket.emit('party_leave');
      this.humanPartyJoined = false;
      this.humanPartyLeaderId = null;
      this.humanPartyWaitStartedAt = null;
    }

    this._accumulateModeTime();
    this.mode = 'village';
    this.modeEnteredAt = Date.now();
    this.currentMapId = 'map003';
    this.map004Level = 1;
    
    initVillageState(this);
    
    const spawn = randomWalkableNear(6, 22, 2);
    this.gridX = spawn.gridX;
    this.gridY = spawn.gridY;
    this.pushTrail(this.gridX, this.gridY);
    
    await healIfNeeded(this).catch(() => null);
    
    this.hp = this.maxHp || this.hp;
    this.mp = this.maxMp || this.mp;
    this.pendingHeal = false;
    this.healDoneAt = Date.now();
    this.dwellUntil = Date.now() + 1500;
    
    await refreshQuestState(this).catch(() => null);
    const turnInsBefore = (this.questList || []).filter((q) => q.canTurnIn).length;
    await visitAdventurerInn(this).catch(() => null);
    
    if (hadQuest) speakEvent(this, 'questRetreat');
    
    const turnInsAfter = (this.questList || []).filter((q) => q.canTurnIn).length;
    if (turnInsBefore > turnInsAfter) reflectOnEvent(this, 'quest_turnin');
    reflectOnEvent(this, 'retreat');
    
    await refreshLearnedSkills(this).catch(() => null);
    await runGrowthTick(this).catch(() => null);
    
    if (squadRef && this.isPartyLeader) {
      this._pendingSquadRejoin = true;
    }
    
    saveMemory(this);
    this.sendPlayerState();
    console.log(`[${this.username}] 醫院補給完成，繼續村莊行程`);
  }

  async tickVillage() {
    if (maybeFlavorPause(this)) return;
    wandererTimeLimit(this);
    
    // 🛡️ 互斥防禦鎖
    if (this._processingSpot) return;

    if (this.isPartyLeader && this.humanPartyJoined) {
      if (!this.humanPartyWaitStartedAt) this.humanPartyWaitStartedAt = Date.now();
      if (Date.now() - this.humanPartyWaitStartedAt > config.humanPartyWaitMs) {
        console.log(`[${this.username}] 等真人超時，改組 bot 隊入迷宮`);
        await this.enterDungeon(true);
      }
      return;
    }

    // 隊員跟隨隊長
    if (!this.isPartyLeader && this.partyLeaderBot?.mode === 'village') {
      if (!shouldMemberBreakFollow(this)) {
        const follow = getVillageFollowStep(this);
        if (follow && (follow.dx !== 0 || follow.dy !== 0)) {
          this.step(follow.dx, follow.dy, 'map003');
          return;
        }
      }
    }

    const social = socialMoveStep(this);
    if (social && (social.dx !== 0 || social.dy !== 0)) {
      this.step(social.dx, social.dy, 'map003');
      return;
    }

    // === ✨✨✨ A* 路徑執行器核心對接區塊 ✨✨✨ ===
    
    // 1. 取得或生成路徑目標 (內部會自動做動機評估並生成整條路徑緩存到 this.currentPath)
    const targetInfo = getVillageMoveTarget(this);

    // 2. 核心修正：如果緩存有 A* 路徑，拿出下一步並【立刻執行 step 前進】，消耗路徑！
    if (this.currentPath && this.currentPath.length > 0) {
      const nextStep = this.currentPath.shift(); // 攞出路徑下一步 [nextX, nextY]
      const dx = nextStep[0] - this.gridX;
      const dy = nextStep[1] - this.gridY;
      
      // 安全防護：只有當步長合法（在身邊 1 格內）才行進，否則清空緩存重新規劃，防止瞬移拉回
      if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
        if (dx !== 0 || dy !== 0) {
          this.step(dx, dy, 'map003');
          return; // 💡 成功行出一步，立刻退出本次 Tick，等待下一次 Move Duration
        }
      } else {
        this.currentPath = []; // 步長異常，清空緩存安全降級
      }
    }

    // 3. 當 currentPath 為空，代表成功精準抵達 NPC 目標點！觸發異步交互事件
    if (targetInfo && targetInfo.kind && targetInfo.kind !== 'wander') {
      this._processingSpot = true;
      try {
        const action = await onReachVillageSpot(this, targetInfo.kind);
        
        // 交互完成後，給予一個發呆冷卻時間，顯得更似 AI 思考
        const jitterDwell = 1000 + Math.floor(Math.random() * 1000);
        this.dwellUntil = Date.now() + jitterDwell;

        if (action === 'enter_dungeon') {
          void this.enterDungeon(false).catch(console.error);
        }
      } catch (err) {
        console.error(`[${this.username}] 村莊目標交互錯誤:`, err.message);
      } finally {
        this._processingSpot = false;
        this.currentVillageGoalKind = null;
      }
    }
  }

  async tickFollowLeader() {
    // 🛡️ 安全鎖一：如果隊員本身正在行緊上一步（_pendingStep === true），直接略過，防止高頻 Tick 造成動作重疊卡死
    if (this._pendingStep) return;

    try {
      const step = getFollowStep(this);
      
      // 🛡️ 安全鎖二：如果拿到的 step 結構不合法或者原地不動，立刻安全退出
      if (!step || typeof step.dx !== 'number' || typeof step.dy !== 'number') {
        return;
      }

      // 只有當真正需要跨出格子時才執行步進
      if (step.dx !== 0 || step.dy !== 0) {
        // 🛡️ 安全鎖三：強制確保跟隨地圖是當前所在的 map004 迷宮
        this.step(step.dx, step.dy, this.currentMapId || 'map004');
      }
    } catch (err) {
      console.error(`[${this.username}] 跟隨隊長時發生異步時序異當:`, err.message);
      this._pendingStep = false; // 萬一爆錯，強制解鎖移動鎖，防止隊員變木頭人
    }
  }

  async enterDungeon(forceBotSquad = false) {
    if (needsHealBeforeDungeon(this)) return; //

    if (!forceBotSquad) { //
      const joinedHuman = await tryJoinHumanParty(this).catch(() => false); //
      if (joinedHuman) { //
        this.humanPartyWaitStartedAt = Date.now(); //
        console.log(`[${this.username}] 等真人隊長帶隊入迷宮`); //
        return; //
      }
    } else if (this.socket?.connected) { //
      this.socket.emit('party_leave'); //
      this.humanPartyJoined = false; //
      this.humanPartyWaitStartedAt = null; //
    }

    if (this.squad && !this.squadJoined) { //
      await joinSquad(this.squad).catch(() => null); //
      if (this.squad?.members) { //
        for (let j = 0; j < this.squad.members.length; j++) { //
          this.squad.members[j].partySlotIndex = j; //
        }
      }
    }

    // 1. 先跑原本的目標計算 (取得基礎目標層數)
    recomputeTargetFloor(this); //

    // 👑 2. 【核心開荒修正】：動態重定向目標層數，拒絕在 L1 原地踏步
    // 如果 Bot 已經不是剛註冊的新手 (Level >= 2)，或者錢包裡已經有存到錢
    if (this.level >= 2 || (this.gold && this.gold > 300)) {
      // 強制將目標層數推高至至少第 5 層（Boss 層），如果原本算出來更高（例如 L8）就保持高層
      this.targetFloor = Math.max(this.targetFloor || 5, 5);
    } else {
      // 就算是剛出世的新手，也至少要把目標定在第 2 層，迫使全隊開荒
      this.targetFloor = Math.max(this.targetFloor || 2, 2);
    }

    // 👑 3. 【Boss 刷新鎖】：每次重新進入迷宮時，洗掉舊的 Boss 擊殺歷史紀錄
    // 確保這次進去第 5 層時，尋路雷達能重新鎖定並重新獵殺 Boss 刷裝備
    if (this.memory && this.memory.isL5BossKilled) {
      this.memory.isL5BossKilled = false;
    }

    recordDungeonEnter(this); //
    this._accumulateModeTime(); //
    this.mode = 'dungeon'; //
    this.modeEnteredAt = Date.now(); //
    this.currentMapId = 'map004'; //
    this.map004Level = 1; //
    this.gridX = 3; //
    this.gridY = 3; //
    this.floorWins = 0; //
    this.floorLosses = 0; //
    this.pushTrail(this.gridX, this.gridY); //
    this.sendPlayerState(); //
    syncSquadToLeaderDungeon(this); //
    speakEvent(this, 'enterDungeon'); //
    saveMemory(this); //
    
    console.log(`[${this.username}] 入迷宮 L1 (開荒目標強推至 🏰 L${this.targetFloor})`);
  }

  async refreshStats(force = false) {
    const now = Date.now();
    const interval = (config.statsRefreshMs || 10_000) + ((this.index % 10) * 800);
    
    if (!force && this._lastStatsRefresh && (now - this._lastStatsRefresh < interval)) {
      return;
    }
    
    const prevLevel = this.level;
    try {
      const ability = await api.getAbility(this.charId);
      if (!ability || !ability.success) return;
      
      const a = ability.ability;
      this.level = a.level;
      this.gold = a.gold ?? 0;
      this.hp = a.hp;
      this.maxHp = a.max_hp;
      this.mp = a.mp;
      this.maxMp = a.max_mp;
      this._lastStatsRefresh = now;
      this._statsCacheValid = true;
      
      if (checkLevelUp(this, prevLevel)) {
        speakEvent(this, 'levelUp');
      }
    } catch (err) {
      if (this._statsCacheValid) return; 
      console.warn(`[${this.username}] refreshStats:`, err.message);
    }
  }

  async tickDungeon() {
    // 🛡️ 1. 絕對安全鎖：如果自己不是隊長，且身處隊伍中，絕對不執行自主決定，乖乖跟隨
    if (!this.isPartyLeader && this.inParty()) {
      if (this.partyLeaderBot) {
        await this.tickFollowLeader();
      }
      return;
    }

    // 🛡️ 2. 【全新新增】孤立退隊自救冷卻鎖
    // 防止 100 隻 Bot 同時連線時，因時序不同步引致瘋狂發送 party_leave/party_join 轟炸 Socket 
    if (!this.isPartyLeader && !this.inParty()) {
      if (!this._lastPartyRejoinAt || Date.now() - this._lastPartyRejoinAt > 8000) {
        this._lastPartyRejoinAt = Date.now();
        console.log(`[${this.username}] 偵測到孤立無隊狀態，正在平滑自救返回村莊重組`);
        
        this._dungeonPathCache = []; // 清空緩存
        await this.retreatToVillage();
      }
      return;
    }

    if (shouldRetreatFromDungeon(this)) {
      speakEvent(this, 'retreat');
      await this.retreatToVillage();
      return;
    }

    const portal = getPortalSpot(this);
    if (this.gridX === portal.gridX && this.gridY === portal.gridY) {
      if (canDescendFloor(this)) {
        this.map004Level++;
        this.gridX = 3;
        this.gridY = 3;
        this.floorWins = 0;
        this.floorLosses = 0;
        this.pushTrail(this.gridX, this.gridY);
        
        this._dungeonPathCache = []; 
        
        this.sendPlayerState();
        speakEvent(this, 'newRecord');
        console.log(`[${this.username}] 落 L${this.map004Level}`);
        return;
      }
    }

    if (this.isBattling || this._pendingEncounter) return;

    if (this.isPartyLeader) {
      const enc = rollEncounter(this);
      if (enc?.fight && canStartEncounter(this)) {
        this._pendingEncounter = true;
        this.socket.emit('party_encounter', { tierInfo: { ...enc.tier } });
        setTimeout(() => { this._pendingEncounter = false; }, 4000);
        return;
      }
    }

    const { dx, dy } = getDungeonNavStep(this);
    if (dx !== 0 || dy !== 0) this.step(dx, dy, 'map004');
  }

  step(dx, dy, mapId) {
    if (this._pendingStep) return;
    const nx = this.gridX + dx;
    const ny = this.gridY + dy;
    const floor = mapId === 'map004' ? this.map004Level : 1;
    if (!canWalkOnMap(mapId, nx, ny, floor)) return;

    if (mapId === 'map003') {
      const distToDungeon = Math.abs(DUNGEON_TELEPORT.gridX - nx) + Math.abs(DUNGEON_TELEPORT.gridY - ny);
      if (distToDungeon <= 2) {
        void this.enterDungeon().catch(console.error);
        return;
      }
    }

    if (mapId === 'map003' && nx === DUNGEON_TELEPORT.gridX && ny === DUNGEON_TELEPORT.gridY) {
      void this.enterDungeon().catch(console.error);
      return;
    }

    const fromX = this.gridX;
    const fromY = this.gridY;
    this.face = dx !== 0 ? (dx > 0 ? 1 : -1) : this.face;
    this.currentView = viewFromDelta(dx, dy);
    this.currentMapId = mapId;

    const stepMs = Math.max(
      250,
      Math.round(this.moveStepMs * (1 + (Math.random() * 2 - 1) * 0.12))
    );

    const now = Date.now();
    this._pendingStep = true;

    // 🛑 核心優化：取消原本在這裡發送的第一個 isMoving: true 冗餘封包，實施封包減負！
    // 讓 Bot 默默喺內存裡面倒數行進時間，不轟炸 Socket 網絡

    setTimeout(() => {
      this.gridX = nx;
      this.gridY = ny;
      this.pushTrail(nx, ny);
      trackPosition(this);
      this.lastMoveAt = Date.now();
      this._pendingStep = false;

      // ✨ 整合為單一位置更新封包：走到新格子時，才一次性通知伺服器新座標
      // 這樣 50 隻 Bot 的並發網絡流量會直接斬半，徹底消除「卡頓蓄力 ➔ 瞬移快播」的 desync 現象！
      this.sendMove({
        isMoving: this.currentPath && this.currentPath.length > 0, // 如果緩存還有路，就告訴伺服器我還在走
        gridX: nx,
        gridY: ny,
        lastMoveTime: Date.now(),
      });
    }, stepMs);
  }
}

function viewFromDelta(dx, dy) {
  const key = `${Math.sign(dx) || 0},${Math.sign(dy) || 0}`;
  const map = {
    '0,-1': 'UP', '1,-1': 'UP_RIGHT', '-1,-1': 'UP_LEFT',
    '0,1': 'DOWN', '1,1': 'DOWN_RIGHT', '-1,1': 'DOWN_LEFT',
    '1,0': 'RIGHT', '-1,0': 'LEFT',
  };
  return map[key] || 'DOWN';
}