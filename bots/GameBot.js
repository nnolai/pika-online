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
  pickVillageMoveStep,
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
    
    // 互斥鎖狀態，防止網路 API 密集轟炸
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
        if (this.currentMapId === 'map003') syncFromLeaderIfNeeded(this);
        if (data?.payload) handlePartyBattleStart(this, data.payload);
      });
      this.socket.on('party_battle_end', (data) => {
        handlePartyBattleEnd(this, data?.payload).catch(console.error);
      });
      this.socket.on('battle_timeline', (data) => {
        if (data?.payload) handleBattleTimeline(this, data.payload);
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
    this._growthTimer = setInterval(() => {
      runGrowthTick(this).catch(console.error);
      refreshLearnedSkills(this).catch(console.error);
      refreshQuestState(this).catch(console.error);
      refreshSkillGoal(this).catch(console.error);
      checkStagnation(this);
      this.refreshStats(true).catch(() => {});
    }, 60_000 + (this.index % 10) * 3000); // 💡 高併發優化：將背景定時器時間錯開，防 Server 同秒炸裂
    this._memoryTimer = setInterval(() => {
      tickMemoryTime(this);
      saveMemory(this);
    }, config.memorySaveIntervalMs);
  }

  _scheduleMoveTick() {
    if (!this._running) return;
    const jitter = 1 + (Math.random() * 2 - 1) * config.moveTickJitterRatio;
    const delay = Math.max(200, Math.round(this.moveTickMs * jitter));
    this._moveTimer = setTimeout(() => {
      this.tickMove().catch(console.error);
      this._scheduleMoveTick();
    }, delay);
  }

  stop() {
    this._running = false;
    clearTimeout(this._moveTimer);
    clearInterval(this._chatTimer);
    clearInterval(this._growthTimer);
    clearInterval(this._memoryTimer);
    saveMemory(this);
    this.socket?.disconnect();
  }

  async tickMove() {
    if (!this._running || this.isBattling || this._pendingStep) return;

    // 背景異步刷數據，不影響 Bot 移動
    void this.refreshStats().catch(() => {});
    
    tickMemoryTime(this);

    const healAction = await tickEmergencyHeal(this);
    if (healAction === 'retreat') {
      speakEvent(this, 'retreat');
      await this.retreatToVillage();
      return;
    }

    if (this.mode === 'village') {
      tickVillageQuestRefresh(this);
      await tickVillageDwell(this);
      if (this.dwellUntil > Date.now()) return;

      if (healAction === 'healing' || healAction === 'healed') {
        await this.tickVillageHeal(healAction);
        return;
      }

      // 💡 終極防鬼打牆追加：在正式 tickVillage 移動前，如果卡死直接強制入迷宮破局！
      const { isGoalStuck, forceNextAgenda } = await import('./agenda-brain.js');
      if (this.isPartyLeader && isGoalStuck(this)) {
        // ✨ 追加防重複擊發狀態鎖：如果正在進行切換或異步處理，直接攔截阻斷
        if (this._processingSpot) return; 
        this._processingSpot = true; 

        console.log(`[${this.username}] 偵測到村莊路徑或目標卡死，強行轉移目標至地下城破局！`);
        
        try {
          forceNextAgenda(this); 
          this._agendaOverride = 'enter_dungeon';
          this.errandsDone = true;
          await this.enterDungeon(true); 
        } catch (err) {
          console.error(`[${this.username}] 卡死強進副本出錯:`, err.message);
        } finally {
          this._processingSpot = false; // 地圖切換完畢或報錯後解鎖
        }
        return;
      }

      await this.tickVillage();
      return;
    }

    if (this.mode === 'dungeon') {
      if (!this.isPartyLeader && this.inParty()) {
        if (this.partyLeaderBot) await this.tickFollowLeader();
        return;
      }
      if (this.isPartyLeader) await this.tickDungeon();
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
    
    await smartSellMarks(this).catch(() => null);
    await refreshLearnedSkills(this).catch(() => null);
    await runGrowthTick(this).catch(() => null);
    
    if (squadRef && this.isPartyLeader) {
      this._pendingSquadRejoin = true;
    }
    
    saveMemory(this);
    this.sendPlayerState();
    console.log(`[${this.username}] 醫院補給完成，繼續村莊行程`);
  }

  async tickVillageHeal(healAction) {
    const { spot } = getVillageMoveTarget(this);
    const distToTarget = Math.abs(spot.gridX - this.gridX) + Math.abs(spot.gridY - this.gridY);

    if (distToTarget <= 2) {
      const action = await onReachVillageSpot(this, healAction === 'healed' ? 'heal' : 'emergency_heal').catch(() => null);
      if (action === 'enter_dungeon') {
        void this.enterDungeon(false).catch(console.error);
      }
      return;
    }
    const step = pickVillageMoveStep(this, spot.gridX, spot.gridY);
    if (step.dx !== 0 || step.dy !== 0) this.step(step.dx, step.dy, 'map003');
  }

  async tickVillage() {
    if (maybeFlavorPause(this)) return;
    wandererTimeLimit(this);
    
    if (this._processingSpot) return;

    if (this.isPartyLeader && this.humanPartyJoined) {
      if (!this.humanPartyWaitStartedAt) this.humanPartyWaitStartedAt = Date.now();
      if (Date.now() - this.humanPartyWaitStartedAt > config.humanPartyWaitMs) {
        console.log(`[${this.username}] 等真人超時，改組 bot 隊入迷宮`);
        await this.enterDungeon(true);
      }
      return;
    }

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

    if (this.isPartyLeader && this.squad && !this.squadJoined && atGrid(this, DUNGEON_TELEPORT, 2)) {
      if (this._pendingSquadRejoin || shouldLeaderEnterDungeon(this)) {
        await joinSquad(this.squad).catch(() => null);
        this._pendingSquadRejoin = false;
        if (this.squad?.members) {
          for (let j = 0; j < this.squad.members.length; j++) {
            this.squad.members[j].partySlotIndex = j;
          }
        }
      }
    }

    const { spot, kind } = getVillageMoveTarget(this); 
    const distToTarget = Math.abs(spot.gridX - this.gridX) + Math.abs(spot.gridY - this.gridY); 

    if (distToTarget <= 2) {
      this._goalStartedAt = Date.now(); 
      if (this._agendaOverride) this._agendaOverride = null; 

      this._processingSpot = true; 

      try {
        const action = await onReachVillageSpot(this, kind); 

        // 💡 核心修正：旅館破局進入地下城時保持狀態鎖，防背景 Tick 爆發連擊 call
        if (action === 'enter_dungeon') {
          await this.enterDungeon(false); 
          this._processingSpot = false; // 傳送完成後安全解鎖
          return; 
        }

        const jitterDwell = 2000 + Math.floor(Math.random() * 2000); 
        this.dwellUntil = Date.now() + jitterDwell; 

      } catch (err) {
        console.error(`[${this.username}] 處理村莊交互出錯:`, err.message); 
      } finally {
        this._processingSpot = false; 
      }
      return; 
    }

    if (atGrid(this, DUNGEON_TELEPORT, 0) && kind === 'errand') {
      this._processingSpot = true; 
      try {
        const action = await onReachVillageSpot(this, kind); 
        
        // 💡 核心修正：門口傳送也改為 Await 且完成後再解鎖
        if (action === 'enter_dungeon') {
          await this.enterDungeon(false); 
          this._processingSpot = false;
          return; 
        }
      } finally {
        this._processingSpot = false; 
      }
      return; 
    }

    const step = pickVillageMoveStep(this, spot.gridX, spot.gridY);
    if (step.dx !== 0 || step.dy !== 0) {
      this.step(step.dx, step.dy, 'map003');
    }
  }

  async tickFollowLeader() {
    const step = getFollowStep(this);
    if (!step || (step.dx === 0 && step.dy === 0)) return;
    this.step(step.dx, step.dy, 'map004');
  }

  async enterDungeon(forceBotSquad = false) {
    if (needsHealBeforeDungeon(this)) return;
    
    // 💡 核心修正：進入地下城時徹底清除 Override 計劃覆蓋鎖
    this._agendaOverride = null;

    if (!forceBotSquad) {
      const joinedHuman = await tryJoinHumanParty(this).catch(() => false);
      if (joinedHuman) {
        this.humanPartyWaitStartedAt = Date.now();
        console.log(`[${this.username}] 等真人隊長帶隊入迷宮`);
        return;
      }
    } else if (this.socket?.connected) {
      this.socket.emit('party_leave');
      this.humanPartyJoined = false;
      this.humanPartyWaitStartedAt = null;
    }

    if (this.squad && !this.squadJoined) {
      await joinSquad(this.squad).catch(() => null);
      if (this.squad?.members) {
        for (let j = 0; j < this.squad.members.length; j++) {
          this.squad.members[j].partySlotIndex = j;
        }
      }
    }

    recomputeTargetFloor(this);
    recordDungeonEnter(this);
    this._accumulateModeTime();
    this.mode = 'dungeon';
    this.modeEnteredAt = Date.now();
    this.currentMapId = 'map004';
    this.map004Level = 1;
    this.gridX = 3;
    this.gridY = 3;
    this.floorWins = 0;
    this.floorLosses = 0;
    this.pushTrail(this.gridX, this.gridY);
    this.sendPlayerState();
    syncSquadToLeaderDungeon(this);
    speakEvent(this, 'enterDungeon');
    saveMemory(this);
    console.log(`[${this.username}] 入迷宮 L1 (目標 L${this.targetFloor})`);
  }

  async refreshStats(force = false) {
    // 💡 修正 1：如果上一次的 API 還沒 Fetch 完（鎖定中），直接彈走，不允許重複併發轟炸
    if (this._fetchingStats) return;

    const now = Date.now();
    const interval = (config.statsRefreshMs || 10_000) + ((this.index % 10) * 500);
    
    if (!force && this._lastStatsRefresh && (now - this._lastStatsRefresh < interval)) {
      return;
    }
    
    const prevLevel = this.level;
    this._fetchingStats = true; // 💡 修正 2：立刻上鎖！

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
      this._lastStatsRefresh = now; // 更新時間
      this._statsCacheValid = true;
      
      if (checkLevelUp(this, prevLevel)) {
        speakEvent(this, 'levelUp');
      }
    } catch (err) {
      if (this._statsCacheValid) return; 
      console.warn(`[${this.username}] refreshStats:`, err.message);
    } finally {
      this._fetchingStats = false; // 💡 修正 3：無論成功或網絡失敗，最終必定解鎖
    }
  }

  async tickDungeon() {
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
        this.sendPlayerState();
        speakEvent(this, 'newRecord');
        console.log(`[${this.username}] 落 L${this.map004Level}`);
        return;
      }
    }

    if (this.currentMapId !== 'map004' || (!this.isPartyLeader && this.inParty())) {
      return;
    }

    if (this.isBattling || this._pendingEncounter) return;

    const enc = rollEncounter(this);
    if (this.isPartyLeader && enc?.fight && canStartEncounter(this)) {
      this._pendingEncounter = true;
      this.socket.emit('party_encounter', { tierInfo: { ...enc.tier } });
      setTimeout(() => { this._pendingEncounter = false; }, 5000);
      return;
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
    this.sendMove({
      isMoving: true,
      gridX: fromX,
      gridY: fromY,
      targetGridX: nx,
      targetGridY: ny,
      moveStartTime: now,
      lastMoveTime: now,
    });

    setTimeout(() => {
      this.gridX = nx;
      this.gridY = ny;
      this.pushTrail(nx, ny);
      trackPosition(this);
      this.lastMoveAt = Date.now();
      this._pendingStep = false;
      this.sendMove({
        isMoving: false,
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