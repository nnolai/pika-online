// battle/main.js
// v43.0: 🐞【雙 Bug 修正】實時同步戰鬥位置 & 寵物鏡像問題分析

import { BattleRenderer } from './BattleRenderer.js';
import { MonsterDB } from './MonsterDB.js';
import { BattleEngine } from './BattleEngine.js';
import { AttackEffects } from './attack_effects.js';

export class GameController {
    constructor(canvasId = 'battleCanvas', tierInfo) {
        this.engine = new BattleEngine(); 
        this.renderer = new BattleRenderer(canvasId);
        this.attackEffects = new AttackEffects(this.renderer.ctx, this.renderer.canvas);
        this.tierInfo = tierInfo; 

        this.units = [];
        this.commandQueue = [];
        this.currentDecisionIndex = 0;

        this.POSITIONS = {
            blue: [
                { x: 100, y: 50 }, { x: 100, y: 105 }, { x: 100, y: 160 }, { x: 100, y: 215 }, { x: 100, y: 270 },
                { x: 60, y: 50 },  { x: 60, y: 105 },  { x: 60, y: 160 },  { x: 60, y: 215 },  { x: 60, y: 270 },
                { x: 20, y: 50 },  { x: 20, y: 105 },  { x: 20, y: 160 },  { x: 20, y: 215 },  { x: 20, y: 270 }
            ],
            red: [
                { x: 220, y: 50 }, { x: 220, y: 105 }, { x: 220, y: 160 }, { x: 220, y: 215 }, { x: 220, y: 270 },
                { x: 260, y: 50 }, { x: 260, y: 105 }, { x: 260, y: 160 }, { x: 260, y: 215 }, { x: 260, y: 270 },
                { x: 300, y: 50 }, { x: 300, y: 105 }, { x: 300, y: 160 }, { x: 300, y: 215 }, { x: 300, y: 270 }
            ]
        };

        this.gameState = { phase: 'intro', turn: 0, countdown: 25, timerId: null, mousePos: { x: 0, y: 0 }, availableSlots: [] };
        this.menuZone = null; this.gridWrapper = null; this.cancelButton = null; 
        this.injectButtonStyles();
    }

    injectButtonStyles() {
        const styleId = 'battle-button-styles';
        if (document.getElementById(styleId)) return;
        const style = document.createElement('style');
        style.id = styleId;
        style.innerHTML = ` .battle-cmd-btn, #battle-cancel-btn{border-radius:6px !important;color:#f5deb3 !important;font-family:'Courier New',Courier,monospace,"Microsoft JhengHei",sans-serif !important;font-size:13px !important;font-weight:bold !important;text-shadow:1px 1px 2px #000 !important;cursor:pointer !important;display:flex !important;align-items:center !important;justify-content:center !important;box-shadow:0 4px 6px rgba(0,0,0,.6),inset 0 2px 3px rgba(255,255,255,.15) !important;transition:all .1s ease-in-out !important;user-select:none !important}.battle-cmd-btn{background:linear-gradient(to bottom,#4a3018,#2a1b0d) !important;border:2px solid #cca93a !important;flex-direction:column !important;gap:5px !important}#battle-cancel-btn{background:linear-gradient(to bottom,#721c24,#441015) !important;border:2px solid #f5c6cb !important;flex-direction:row !important;gap:6px !important;width:100px !important;height:32px !important;margin:29px auto 0 auto !important}.battle-cmd-btn:hover{background:linear-gradient(to bottom,#5c3e23,#3a2613) !important;border-color:#ebd068 !important;color:#fff !important;transform:translateY(-2px) !important;box-shadow:0 6px 8px rgba(0,0,0,.8),inset 0 2px 3px rgba(255,255,255,.25) !important}#battle-cancel-btn:hover{background:linear-gradient(to bottom,#922b35,#5c161c) !important;border-color:#fff !important;color:#fff !important;transform:translateY(-2px) !important;box-shadow:0 6px 8px rgba(0,0,0,.8),inset 0 2px 3px rgba(255,255,255,.3) !important}.battle-cmd-btn:active,#battle-cancel-btn:active{transform:translateY(2px) !important;box-shadow:0 1px 2px rgba(0,0,0,.8),inset 0 3px 5px rgba(0,0,0,.6) !important}.battle-cmd-btn:active{background:linear-gradient(to bottom,#1f1409,#362311) !important;border-color:#a3852b !important}#battle-cancel-btn:active{background:linear-gradient(to bottom,#2b0a0d,#491217) !important;border-color:#bd8d92 !important}.btn-icon{font-size:1.1rem;filter:drop-shadow(1px 1px 1px rgba(0,0,0,.8));line-height:1}.btn-text{letter-spacing:1px} `;
        document.head.appendChild(style);
    }

    async init() { // 👑【BugFix 2】將 init 設為 async 異步函數
        // 👑【BugFix 2】開戰前強制從伺服器更新玩家狀態，確保戰鬥位置即時生效
        const username = localStorage.getItem('game_user') || sessionStorage.getItem('username');
        if (username) {
            try {
                const response = await fetch(`https://molai.myasustor.com:3001/get-ability?username=${username}`);
                const data = await response.json();
                if (data.success && data.ability) {
                    // 只更新 tierInfo 中與戰鬥位置相關的部分，避免覆蓋關卡怪物資訊
                    this.tierInfo.battle_pos = data.ability.battle_pos;
                    console.log(`[位置同步] 開戰前位置校準為: ${this.tierInfo.battle_pos}`);
                }
            } catch (e) {
                console.error("[位置同步] 開戰前同步玩家位置失敗:", e);
            }
        }

        console.log("⚔️ 戰鬥開始！正在初始化...");
        window.isBattling = true; 
        this.createBattleMenu(); 
        this.spawnUnits(); 
        this.bindEvents(); 
        this.gameState.phase = 'intro'; 
        this.loop();
    }
    
    getPlayerHomePosition() {
        let playerPosSetting = this.tierInfo?.battle_pos || 1;
        const isPetActive = this.tierInfo?.pet;
        if (isPetActive && playerPosSetting === 2) { console.log("🐾 寵物佔據中排，玩家自動移至前排！"); playerPosSetting = 3; }
        let positionConfig;
        switch (playerPosSetting) {
            case 3: positionConfig = { slotIndex: 2 }; break;
            case 2: positionConfig = { slotIndex: 7 }; break;
            case 1: default: positionConfig = { slotIndex: 12 }; break;
        }
        return { homePos: this.POSITIONS.blue[positionConfig.slotIndex], slotIndex: positionConfig.slotIndex };
    }
    
    spawnUnits() {
        this.units = [];
        const rawData = this.tierInfo || {}; 
        
        const pBP = rawData.bp || { vit: 10, str: 10, tgh: 10, agi: 10, mag: 5 };
        const heroStats = this.engine.calcStats(pBP);
        const playerPosition = this.getPlayerHomePosition();
        this.units.push({
            id: 'player-main', side: 'blue', isHero: true, slotIndex: playerPosition.slotIndex,
            name: rawData.name || "勇者", ...heroStats, curHp: rawData.hp || heroStats.hp, maxHp: heroStats.hp,
            homePos: playerPosition.homePos, skin: Number(rawData.skin || 0),
            alive: true, isDefending: false, isFleeing: false, x: -100, y: playerPosition.homePos.y
        });

        if (rawData.pet) {
            const pet = rawData.pet;
            const petLevel = pet.level || 1; const totalBP = 40 + (petLevel - 1) * 5;
            const growthRates = pet.bp || { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 };
            const sumOfRates = Object.values(growthRates).reduce((a, b) => a + b, 0) || 1;
            const absoluteBP = {};
            for (const stat in growthRates) { absoluteBP[stat] = (totalBP * growthRates[stat]) / sumOfRates; }
            const petStats = this.engine.calcStats(absoluteBP);

            const monsterIdNumber = parseInt(pet.monster_id.split('_')[1]) || 1;

            this.units.push({
                 id: 'player-pet', side: 'blue', isHero: false, slotIndex: 7,
                 name: pet.name, level: petLevel, ...petStats, curHp: pet.hp || petStats.hp, maxHp: petStats.hp,
                 homePos: this.POSITIONS.blue[7], alive: true, isDefending: false, isFleeing: false,
                 x: -100, y: this.POSITIONS.blue[7].y,
                 pet_id: monsterIdNumber, 
                 ai_commands: pet.ai_commands || []
            });
        }

        let enemyCount = this.tierInfo?.quantity ? (Array.isArray(this.tierInfo.quantity) ? Math.floor(Math.random() * (this.tierInfo.quantity[1] - this.tierInfo.quantity[0] + 1)) + this.tierInfo.quantity[0] : this.tierInfo.quantity) : 1;
        const monsterList = this.tierInfo?.monsters || ["monster_001"];
        const availableEnemySlots = [...this.POSITIONS.red].sort(() => 0.5 - Math.random());
        for (let i = 0; i < enemyCount; i++) {
            const mIdString = monsterList[Math.floor(Math.random() * monsterList.length)];
            const eData = MonsterDB[mIdString] || MonsterDB["monster_001"];
            const finalPos = availableEnemySlots[i]; if (!finalPos) continue;
            const statMap = { v: 'vit', s: 'str', t: 'tgh', q: 'agi', m: 'mag' };
            const monsterLevel = this.tierInfo?.level || 1; const totalBP = 40 + (monsterLevel - 1) * 5;
            const bpRatios = eData.bp || { v: 20, s: 20, t: 20, q: 20, m: 20 };
            const sumOfRatios = Object.values(bpRatios).reduce((a, b) => a + b, 0) || 1;
            const calculatedBP = {};
            for (const shortKey in bpRatios) { const longKey = statMap[shortKey]; if (longKey) { calculatedBP[longKey] = (totalBP * bpRatios[shortKey]) / sumOfRatios; } }
            const enemyStats = this.engine.calcStats(calculatedBP);
            this.units.push({
                id: `enemy-${i}`, side: 'red', isHero: false, slotIndex: i,
                name: eData.name, level: monsterLevel, ...enemyStats, curHp: enemyStats.hp, maxHp: enemyStats.hp,
                homePos: finalPos, alive: true, isDefending: false, isFleeing: false, x: 420, y: finalPos.y,
                pet_id: parseInt(eData.id), 
            });
        }
    }

    isTargetBlocked(target) { const rowTeammates = this.units.filter(u => u.side === target.side && u.alive && u.id !== target.id && u.homePos.y === target.homePos.y); if (target.side === 'red') { return rowTeammates.some(u => u.homePos.x < target.homePos.x); } else { return rowTeammates.some(u => u.homePos.x > target.homePos.x); } }
    bindEvents() { const cvs = this.renderer.canvas; cvs.onmousemove = e => { const r = cvs.getBoundingClientRect(); this.gameState.mousePos.x = e.clientX - r.left; this.gameState.mousePos.y = e.clientY - r.top; }; cvs.onclick = () => { if (this.gameState.phase === 'select_target') this.handleTargetClick(); else if (this.gameState.phase === 'select_position') this.handlePositionClick(); }; }
    createBattleMenu() { const container = document.getElementById('gameCanvas-container'); let menuZone = document.getElementById('battle-menu-zone'); if (menuZone) menuZone.remove(); menuZone = document.createElement('div'); menuZone.id = 'battle-menu-zone'; menuZone.style = "display:none; width:324px; height:90px; margin-top:6px; position: absolute; bottom: 5px; left: 50%; transform: translateX(-50%); z-index: 9999;"; const gridWrapper = document.createElement('div'); gridWrapper.id = 'battle-grid-wrapper'; gridWrapper.style = "display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; width: 100%; height: 100%; pointer-events: auto;"; const menuOptions = [ { label: "攻擊", icon: "⚔️" }, { label: "防禦", icon: "🛡️" }, { label: "技能", icon: "✨" }, { label: "物品", icon: "🎒" }, { label: "位置", icon: "📍" }, { label: "逃跑", icon: "💨" } ]; menuOptions.forEach((opt, idx) => { const btn = document.createElement('button'); btn.className = 'battle-cmd-btn'; btn.innerHTML = `<span class="btn-icon">${opt.icon}</span><span class="btn-text">${opt.label}</span>`; btn.style = "padding: 6px 0; cursor: pointer;"; btn.onclick = () => this.handleMenuSelect(idx); gridWrapper.appendChild(btn); }); menuZone.appendChild(gridWrapper); const cancelBtn = document.createElement('button'); cancelBtn.id = 'battle-cancel-btn'; cancelBtn.style = "display: none !important; pointer-events: auto;"; cancelBtn.innerHTML = `<span class="btn-icon">❌</span><span class="btn-text">返回</span>`; cancelBtn.onclick = () => this.handleCancelAction(); menuZone.appendChild(cancelBtn); container.appendChild(menuZone); this.menuZone = menuZone; this.gridWrapper = gridWrapper; this.cancelButton = cancelBtn; }
    startDecisionPhase() { this.gameState.phase = 'decision'; this.commandQueue = []; this.currentDecisionIndex = 0; this.gameState.countdown = 25; this.menuZone.style.display = 'block'; this.menuZone.style.pointerEvents = 'auto'; this.gridWrapper.style.display = 'grid'; this.cancelButton.style.setProperty('display', 'none', 'important'); this.units.forEach(u => { u.isDefending = false; u.isFleeing = false; }); this.nextUnitDecision(); if (this.gameState.timerId) clearInterval(this.gameState.timerId); this.gameState.timerId = setInterval(() => { this.gameState.countdown--; if (this.gameState.countdown <= 0) { clearInterval(this.gameState.timerId); this.autoSelectCommands(); this.startExecutionPhase(); } }, 1000); }
    nextUnitDecision() { const aliveHeroes = this.units.filter(u => u.side === 'blue' && u.isHero && u.alive); if (this.currentDecisionIndex >= aliveHeroes.length) { clearInterval(this.gameState.timerId); this.startExecutionPhase(); } }
    autoSelectCommands() { const aliveHeroes = this.units.filter(u => u.side === 'blue' && u.isHero && u.alive); for (let i = this.currentDecisionIndex; i < aliveHeroes.length; i++) { this.commandQueue.push({ attackerId: aliveHeroes[i].id, type: 'defense' }); } }
    handleMenuSelect(cmdIndex) { if (this.gameState.phase === 'execution' || this.gameState.phase === 'intro' || this.gameState.phase === 'fleeing') return; const curUnit = this.units.filter(u => u.side === 'blue' && u.isHero && u.alive)[this.currentDecisionIndex]; if (!curUnit) return; switch(cmdIndex) { case 0: this.gameState.phase = 'select_target'; this.gridWrapper.style.display = 'none'; this.menuZone.style.pointerEvents = 'none'; this.cancelButton.style.setProperty('display', 'flex', 'important'); break; case 1: curUnit.isDefending = true; this.commandQueue.push({ attackerId: curUnit.id, type: 'defense' }); this.currentDecisionIndex++; this.nextUnitDecision(); break; case 2: alert('技能系統尚未開放'); break; case 3: alert('物品系統尚未開放'); break; case 4: this.gameState.phase = 'select_position'; const occupiedSlots = this.units.filter(u => u.side === 'blue').map(u => u.slotIndex); this.gameState.availableSlots = this.POSITIONS.blue.map((pos, index) => ({ pos, slotIndex: index })).filter(slot => !occupiedSlots.includes(slot.slotIndex)); this.gridWrapper.style.display = 'none'; this.menuZone.style.pointerEvents = 'none'; this.cancelButton.style.setProperty('display', 'flex', 'important'); break; case 5: if (Math.random() < 0.80) { curUnit.isFleeing = true; this.gameState.phase = 'fleeing'; this.menuZone.style.display = 'none'; this.moveSmooth(curUnit, -100, curUnit.y, () => { curUnit.alive = false; this.endBattle(false, true); }); } else { this.renderer.damageTexts.push({ x: curUnit.x, y: curUnit.y - 40, text: "逃跑失敗", life: 60 }); this.commandQueue.push({ attackerId: curUnit.id, type: 'skip' }); this.currentDecisionIndex++; this.nextUnitDecision(); } break; } }
    handleCancelAction() { this.gameState.phase = 'decision'; this.gameState.availableSlots = []; this.cancelButton.style.setProperty('display', 'none', 'important'); this.menuZone.style.pointerEvents = 'auto'; this.gridWrapper.style.display = 'grid'; }
    handlePositionClick() { const clickedSlot = this.gameState.availableSlots.find(slot => Math.hypot(slot.pos.x - this.gameState.mousePos.x, slot.pos.y - this.gameState.mousePos.y) < 12); if (clickedSlot) { const curUnit = this.units.filter(u => u.side === 'blue' && u.isHero && u.alive)[this.currentDecisionIndex]; this.commandQueue.push({ attackerId: curUnit.id, type: 'swap', destSlot: clickedSlot.slotIndex }); this.currentDecisionIndex++; this.handleCancelAction(); this.nextUnitDecision(); } }
    handleTargetClick() { const clickedTarget = this.units.find(u => u.alive && u.side === 'red' && Math.hypot(u.x - this.gameState.mousePos.x, (u.y - 15) - this.gameState.mousePos.y) < 40); if (clickedTarget) { if (this.isTargetBlocked(clickedTarget)) { alert(`🛡️ 前排保護：[${clickedTarget.name}] 正受到前方隊友掩護！`); return; } const curUnit = this.units.filter(u => u.side === 'blue' && u.isHero && u.alive)[this.currentDecisionIndex]; this.commandQueue.push({ attackerId: curUnit.id, type: 'attack', targetId: clickedTarget.id }); this.currentDecisionIndex++; this.handleCancelAction(); this.nextUnitDecision(); } }

    async startExecutionPhase() {
        if(this.gameState.phase === 'execution') return; this.gameState.phase = 'execution'; this.menuZone.style.display = 'none';
        const aiUnits = this.units.filter(u => u.alive && (!u.isHero || u.side === 'red'));
        aiUnits.forEach(unit => {
            if (unit.id === 'player-pet') {
                if (unit.ai_commands && unit.ai_commands.length > 0) {
                    const command = unit.ai_commands[Math.floor(Math.random() * unit.ai_commands.length)]; console.log(`🐾 Pet [${unit.name}] rolled AI command: ${command}`);
                    switch(command) {
                        case 'attack': case 'force_attack': const attackableEnemies = this.units.filter(u => u.side === 'red' && u.alive); const validTargets = attackableEnemies.filter(t => !this.isTargetBlocked(t)); const finalTargets = validTargets.length > 0 ? validTargets : attackableEnemies; if (finalTargets.length > 0) { const target = finalTargets[Math.floor(Math.random() * finalTargets.length)]; this.commandQueue.push({ attackerId: unit.id, type: 'attack', targetId: target.id }); } else { this.commandQueue.push({ attackerId: unit.id, type: 'skip' }); } break;
                        case 'defense': case 'force_defense': this.commandQueue.push({ attackerId: unit.id, type: 'defense' }); break;
                        case 'standby': case 'force_standby': default: this.commandQueue.push({ attackerId: unit.id, type: 'skip' }); break;
                    }
                } else { this.commandQueue.push({ attackerId: unit.id, type: 'skip' }); }
            } else if (unit.side === 'red') {
                const rand = Math.random(); const aliveHeroes = this.units.filter(u => u.side === 'blue' && u.alive); if (aliveHeroes.length === 0) return;
                if (rand < 0.5) { const validTargets = aliveHeroes.filter(hero => !this.isTargetBlocked(hero)); const finalTargets = validTargets.length > 0 ? validTargets : aliveHeroes; const targetHero = finalTargets[Math.floor(Math.random() * finalTargets.length)]; this.commandQueue.push({ attackerId: unit.id, type: 'attack', targetId: targetHero.id }); } else if (rand < 0.8) { this.commandQueue.push({ attackerId: unit.id, type: 'defense' }); } else { this.commandQueue.push({ attackerId: unit.id, type: 'skip' }); }
            }
        });

        let orderedTimeline = this.commandQueue.map(cmd => ({ cmd, agi: this.findUnit(cmd.attackerId)?.agi || 0 })).sort((a, b) => b.agi - a.agi);
        for (const action of orderedTimeline) { const attacker = this.findUnit(action.cmd.attackerId); if (attacker && action.cmd.type === 'defense') attacker.isDefending = true; }
        for (const action of orderedTimeline) {
            const { cmd } = action; const attacker = this.findUnit(cmd.attackerId); if (!attacker || !attacker.alive) continue;
            try {
                if (cmd.type === 'attack') { let target = this.findUnit(cmd.targetId); if (target && target.alive) { if (this.isTargetBlocked(target)) { const blocker = this.units.find(u => u.side === target.side && u.alive && u.homePos.y === target.homePos.y && (target.side === 'red' ? u.homePos.x < target.homePos.x : u.homePos.x > target.homePos.x)); if (blocker) { console.log(`[戰術轉移] 目標被阻擋，攻擊強行移至前方阻擋者: ${blocker.name}`); target = blocker; } } await this.performAttackSmooth(attacker, target); } }
                else if (cmd.type === 'swap') { attacker.homePos = this.POSITIONS.blue[cmd.destSlot]; attacker.slotIndex = cmd.destSlot; await new Promise(r => this.moveSmooth(attacker, attacker.homePos.x, attacker.homePos.y, r)); }
            } catch (e) { console.error(`執行 ${cmd.type} 指令時發生嚴重錯誤:`, e); }
            if (this.checkBattleEnd()) return;
        }
        this.startDecisionPhase();
    }

    performAttackSmooth(attacker, target) {
        return new Promise((resolve, reject) => {
            if (!attacker || !target || !attacker.homePos) return reject("攻擊動畫的單位資訊不完整");
            const originalPos = attacker.homePos;
            const attackOffset = attacker.side === 'blue' ? -35 : 35; 
            const attackPos = { x: target.x + attackOffset, y: target.y };
            this.moveSmooth(attacker, attackPos.x, attackPos.y, () => {
                let baseDamage; if (target.def > attacker.atk) { baseDamage = attacker.atk * 0.05; } else { baseDamage = (attacker.atk - target.def * 0.75) + (attacker.atk * 0.15); }
                let finalDamage = baseDamage * (0.9 + Math.random() * 0.2);
                let dmg = Math.max(1, Math.floor(finalDamage)); if (target.isDefending) { dmg = Math.max(1, Math.floor(dmg * (1 - (0.50 + Math.random() * 0.49)))); }
                target.curHp = Math.max(0, target.curHp - dmg); 
                this.attackEffects.handleAttack(target.x, target.y, dmg);
                target.shake = 10; 
                if (target.curHp <= 0) target.alive = false;
                setTimeout(() => { this.moveSmooth(attacker, originalPos.x, originalPos.y, resolve); }, 400);
            });
        });
    }

    moveSmooth(u, tx, ty, cb) { let f = 0, frames = 24, sx = (tx - u.x) / frames, sy = (ty - u.y) / frames; if (isNaN(sx) || isNaN(sy)) { if(cb) cb(); return; } u.moving = true; const anim = () => { u.x += sx; u.y += sy; f++; if (f < frames) requestAnimationFrame(anim); else { u.x = tx; u.y = ty; u.moving = false; if (cb) cb(); } }; anim(); }
    checkBattleEnd() { const blueAlive = this.units.some(u => u.side === 'blue' && u.alive); const redAlive = this.units.some(u => u.side === 'red' && u.alive); if (!redAlive) { this.endBattle(true); return true; } if (!blueAlive) { this.endBattle(false); return true; } return false; }
    async endBattle(win, isFled = false) { if (this.gameState.timerId) clearInterval(this.gameState.timerId); window.isBattling = false; this.menuZone.style.display = 'none'; if (isFled) { this.shutdownBattleCanvas(); return; } console.log(`戰鬥結束，結果: ${win ? '勝利' : '失敗'}`); const username = localStorage.getItem('game_user') || sessionStorage.getItem('username'); const playerUnit = this.units.find(u => u.id === 'player-main'); if (username && playerUnit) { let expGained = 0; if (win) { const monsterCount = this.units.filter(u => u.side === 'red').length; const monsterLevel = this.tierInfo?.level || 1; expGained = monsterCount * monsterLevel * 2; } try { console.log(`[數據同步] 上傳戰果... 獲得EXP: ${expGained}`); const response = await fetch('https://molai.myasustor.com:3001/update-battle-result', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username, expGained: expGained, currentHp: Math.max(0, playerUnit.curHp), currentMp: 50 }) }); const resData = await response.json(); if (resData.success && resData.leveledUp) { this.renderer.damageTexts.push({ x: playerUnit.x, y: playerUnit.y - 60, text: `✨ LEVEL UP! -> Lv.${resData.newLevel} ✨`, life: 120 }); console.log(`🎉 升級成功！當前等級: ${resData.newLevel}`); } } catch (e) { console.error("上傳結算至資料庫時通訊失敗:", e); } } setTimeout(() => this.shutdownBattleCanvas(), 2500); }
    shutdownBattleCanvas() { const bcvs = document.getElementById(this.renderer.canvas.id); if (bcvs) bcvs.style.display = 'none'; const gCanvas = document.getElementById('gCanvas'); if(gCanvas) gCanvas.style.opacity = 1; }
    findUnit(unitId) { return this.units.find(u => u.id === unitId); }
    loop() { 
        if (this.gameState.phase === 'intro') { 
            let allInPlace = true; 
            this.units.forEach(u => { 
                u.x += (u.homePos.x - u.x) * 0.06; 
                u.y += (u.homePos.y - u.y) * 0.06; 
                if (Math.hypot(u.x - u.homePos.x, u.y - u.homePos.y) > 1.5) { 
                    allInPlace = false; 
                } 
            }); 
            if (allInPlace) { 
                this.units.forEach(u => { u.x = u.homePos.x; u.y = u.homePos.y; }); 
                this.startDecisionPhase(); 
            } 
        } 
        this.attackEffects.update();
        this.renderer.render(this.units, this.gameState, this.attackEffects); 
        if (window.isBattling) { 
            requestAnimationFrame(() => this.loop()); 
        } 
    }
}
