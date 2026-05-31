// server.js
// v45.1: ✨【修復】修正玩家不可見問題與線上人數統計邏輯。

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');
const fs = require('fs');

const { MonsterDB } = require('./pet/MonsterDB.js');

const app = express();
const PORT = process.env.PORT || 3001;
const DB_PATH = './pika-online/molai_game.db';

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const calculateCombatStats = (bp) => {
    const v = bp.vit || 0, s = bp.str || 0, t = bp.tgh || 0, a = bp.agi || 0, m = bp.mag || 0;
    return {
        maxHp: Math.floor(20 + v * 8 + s * 2 + t * 2 - m * 0.3),
        maxMp: Math.floor(20 + m * 10 + v + s + t),
        atk: Math.floor(s * 2.3 + v * 0.2 + t * 0.2 - m * 0.1),
        def: Math.floor(t * 2.3 + v * 0.2 + s * 0.2 - m * 0.1),
        agi: Math.floor(a * 2 + v * 0.2 + s * 0.2 + t * 0.2),
        hit: Math.min(100, 90 + (a * 0.1)).toFixed(1),
        avd: (5 + (a * 0.15)).toFixed(1)
    };
};

// ❤️【寵物AI系統-BugFix】生成 AI 指令集的輔助函式
function generateAndShuffleAICommands() {
    let commands = [
        ...Array(8).fill('attack'), ...Array(4).fill('defense'), ...Array(2).fill('standby'),
        ...Array(2).fill('force_attack'), ...Array(2).fill('force_defense'), ...Array(2).fill('force_standby')
    ];
    for (let i = commands.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [commands[i], commands[j]] = [commands[j], commands[i]];
    }
    return commands;
}

const db = new sqlite3.Database(DB_PATH, (err) => { if (err) { console.error("DB Error:", err.message); process.exit(1); } else { console.log(`✅ DB Connected: ${DB_PATH}`); } });
function dbAll(sql, params = []) { return new Promise((resolve, reject) => { db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows)); }); }
function dbRun(sql, params = []) { return new Promise((resolve, reject) => { db.run(sql, params, function(err) { err ? reject(err) : resolve({ lastID: this.lastID, changes: this.changes }); }); }); }

async function initializeDatabase() {
    try {
        await dbRun("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT, char_name TEXT, skin_id INTEGER, bp_data TEXT, ele_data TEXT, level INTEGER, hp INTEGER, mp INTEGER, bp_points INTEGER, exp INTEGER, battle_pos INTEGER DEFAULT 1)");
        await dbRun("CREATE TABLE IF NOT EXISTS Player_Inventory (instance_id INTEGER PRIMARY KEY, username TEXT, item_id TEXT, slot_id INTEGER, quantity INTEGER)");
        await dbRun("CREATE TABLE IF NOT EXISTS Player_Pets (pet_id INTEGER PRIMARY KEY AUTOINCREMENT, owner_id INTEGER NOT NULL, monster_id INTEGER NOT NULL, pet_name TEXT, creator_name TEXT, level INTEGER DEFAULT 1, hp INTEGER, mp INTEGER, exp INTEGER, bp TEXT, is_active INTEGER DEFAULT 0, ai_commands TEXT)");
        console.log('--- DB Init OK ---');
    } catch (err) {
        console.error('❌ DB Init Fail:', err.message); process.exit(1);
    }
}

async function givePetToPlayer(ownerId, monsterId, creatorName, petName = null) {
    const monsterTemplate = MonsterDB[monsterId];
    if (!monsterTemplate) return { success: false, error: "Invalid monsterId." };

    const baseGrowth = monsterTemplate.bp;
    const droppedGrowthRates = { vit: Math.max(0, (baseGrowth.v || 0) - 5), str: Math.max(0, (baseGrowth.s || 0) - 5), tgh: Math.max(0, (baseGrowth.t || 0) - 5), agi: Math.max(0, (baseGrowth.q || 0) - 5), mag: Math.max(0, (baseGrowth.m || 0) - 5) };
    const absoluteBP_lvl1 = { vit: 8, str: 8, tgh: 8, agi: 8, mag: 8 }; // Example, can be refined
    const initialStats = calculateCombatStats(absoluteBP_lvl1);
    const finalPetName = petName || monsterTemplate.name;
    const aiCommands = generateAndShuffleAICommands();

    const sql = `INSERT INTO Player_Pets (owner_id, monster_id, pet_name, creator_name, level, hp, mp, exp, bp, is_active, ai_commands) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`;
    try {
        const result = await dbRun(sql, [ownerId, monsterId, finalPetName, creatorName, 1, initialStats.maxHp, initialStats.maxMp, 0, JSON.stringify(droppedGrowthRates), JSON.stringify(aiCommands)]);
        console.log(`[PetSystem] Gave pet ${monsterId} to owner ${ownerId}. ID: ${result.lastID}`);
        return { success: true, petId: result.lastID };
    } catch (error) {
        console.error(`[PetSystem] Failed to give pet:`, error);
        return { success: false, error: error.message };
    }
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.resolve(__dirname, '..', 'pika-online')));

// --- 🚀 API Endpoints ---
app.post('/login', async (req, res) => { const { user, pass } = req.body; try { const rows = await dbAll('SELECT username, id as char_id FROM users WHERE username = ? AND password = ?', [user, pass]); if (rows.length > 0) { res.json({ success: true, userData: rows[0] }); } else { res.status(401).json({ success: false, message: "帳號或密碼錯誤" }); } } catch (err) { res.status(500).json({ success: false, message: "資料庫錯誤" }); } });
app.post('/register', async (req, res) => { const { username, password } = req.body; try { if ((await dbAll('SELECT id FROM users WHERE username = ?', [username])).length > 0) return res.status(400).json({ success: false, message: "此稱號已存在" }); await dbRun('INSERT INTO users (username, password) VALUES (?, ?)', [username, password]); res.json({ success: true }); } catch (err) { res.status(500).json({ success: false, message: "伺服器錯誤" }); } });
app.post('/check-character', async (req, res) => { const { username } = req.body; try { const rows = await dbAll('SELECT *, id as char_id FROM users WHERE username = ?', [username]); if (rows.length > 0) { const u = rows[0]; if (u && u.char_name && u.char_name !== "null") { res.json({ hasCharacter: true, character: { ...u, bp: JSON.parse(u.bp_data || '{}'), ele: JSON.parse(u.ele_data || '{}') } }); } else { res.json({ hasCharacter: false }); } } else { res.json({ hasCharacter: false }); } } catch (err) { res.status(500).json({ success: false, message: err.message }); } });
app.post('/create-character', async (req, res) => { const { username, charData } = req.body; try { const r = await dbRun(`UPDATE users SET char_name = ?, skin_id = ?, bp_data = ?, ele_data = ?, level = 1, hp = 100, mp = 50, bp_points = 0 WHERE username = ? AND (char_name IS NULL OR char_name = 'null')`, [charData.name, charData.skin_id, JSON.stringify(charData.bp), JSON.stringify(charData.ele), username]); res.json({ success: r.changes > 0 }); } catch (err) { res.json({ success: false, message: err.message }); } });
app.get(['/get-ability', '/get-ability/:id'], async (req, res) => { try { let rows; const id = req.params.id; if (id) rows = await dbAll('SELECT * FROM users WHERE id = ?', [id]); else if (req.query.username) rows = await dbAll('SELECT * FROM users WHERE username = ?', [req.query.username]); else return res.status(400).json({ success: false, message: "No identifier" }); if (rows.length > 0 && rows[0].char_name) { const u = rows[0]; res.json({ success: true, ability: { ...u, bp: JSON.parse(u.bp_data || '{}'), ele: JSON.parse(u.ele_data || '{}') } }); } else { res.status(404).json({ success: false, message: "找不到角色" }); } } catch (err) { res.status(500).json({ success: false, message: err.message }); } });
app.post('/save-ability', async (req, res) => { const { char_id, bp, exp, level, bp_points } = req.body; try { await dbRun('UPDATE users SET bp_data = ?, exp = ?, level = ?, bp_points = ? WHERE id = ?', [JSON.stringify(bp), exp, level, bp_points || 0, char_id]); res.json({ success: true, message: "存檔成功！" }); } catch (err) { res.status(500).json({ success: false, message: err.message }); } });
const calcPlayerStats = (bp) => ({ max_hp: Math.floor(20 + (bp.vit||0)*8 + (bp.str||0)*2 + (bp.tgh||0)*2 - (bp.mag||0)*0.3), max_mp: Math.floor(20 + (bp.mag||0)*10 + (bp.vit||0) + (bp.str||0) + (bp.tgh||0)) });
app.post('/add-point', async (req, res) => { const { charId, attr } = req.body; try { await dbRun('BEGIN'); const rows = await dbAll('SELECT bp_data, bp_points FROM users WHERE id = ?', [charId]); if (rows.length === 0) { await dbRun('ROLLBACK'); return res.json({ success: false, message: "找不到冒險者" }); } let { bp_data, bp_points } = rows[0]; let bp = bp_data ? JSON.parse(bp_data) : {}; if (bp_points <= 0) { await dbRun('ROLLBACK'); return res.json({ success: false, message: "點數不足！" }); } bp[attr] = (bp[attr] || 0) + 1; const stats = calcPlayerStats(bp); await dbRun('UPDATE users SET bp_data = ?, bp_points = ?, max_hp = ?, max_mp = ? WHERE id = ?', [JSON.stringify(bp), bp_points - 1, stats.max_hp, stats.max_mp, charId]); await dbRun('COMMIT'); res.json({ success: true, new_bp: bp, new_points: bp_points - 1, ...stats }); } catch (err) { await dbRun('ROLLBACK'); res.status(500).json({ success: false, message: "伺服器通訊錯誤" }); } });
app.post('/update-battle-result', async (req, res) => { const { username, expGained, currentHp, currentMp } = req.body; try { await dbRun('BEGIN'); const r = await dbAll('SELECT level, exp, bp_points FROM users WHERE username = ?', [username]); if (r.length === 0) { await dbRun('ROLLBACK'); return res.status(404).json({ success: false, message: "找不到角色" }); } let { level, exp, bp_points } = r[0]; let newExp = exp + expGained, newLvl = level, newBp = bp_points, expN = Math.pow(newLvl, 4), lvlUp = false; while (newExp >= expN) { newExp -= expN; newLvl++; newBp += 5; expN = Math.pow(newLvl, 4); lvlUp = true; } await dbRun(`UPDATE users SET exp = ?, level = ?, bp_points = ?, hp = ?, mp = ? WHERE username = ?`, [newExp, newLvl, newBp, currentHp, currentMp, username]); await dbRun('COMMIT'); res.json({ success: true, leveledUp: lvlUp, newLevel: newLvl, newBpPoints: newBp, message: lvlUp ? `恭喜升到 ${newLvl} 級！` : "戰鬥完成" }); } catch (err) { await dbRun('ROLLBACK'); res.status(500).json({ success: false, message: "DB error" }); } });
app.post('/set-battle-position', async (req, res) => { const { charId, position } = req.body; if (!charId || !position || ![1, 2, 3].includes(position)) { return res.status(400).json({ success: false, message: '無效的參數' }); } try { const result = await dbRun('UPDATE users SET battle_pos = ? WHERE id = ?', [position, charId]); if (result.changes === 0) { return res.status(404).json({ success: false, message: '找不到該角色' }); } res.json({ success: true, message: '戰鬥位置已更新' }); } catch (err) { console.error("[API /set-battle-position] Error:", err); res.status(500).json({ success: false, message: '資料庫錯誤' }); } });

// 🎒 Inventory API Endpoints
app.get('/get-inventory', async (req, res) => { const { username } = req.query; if (!username) return res.status(400).json({ success: false, message: "未提供用戶名" }); try { const items = await dbAll("SELECT * FROM Player_Inventory WHERE username = ? ORDER BY slot_id ASC", [username]); res.json(items); } catch (err) { res.status(500).json({ success: false, message: err.message }); } });
app.post('/equip-item', async (req, res) => { const { instance_id, target_slot } = req.body; try { await dbRun('UPDATE Player_Inventory SET slot_id = ? WHERE instance_id = ?', [target_slot, instance_id]); res.json({ success: true, message: "裝備成功" }); } catch (err) { res.status(500).json({ success: false, message: err.message }); } });
app.post('/update-inventory-slots', async (req, res) => { const { username, swaps } = req.body; if (!username || !swaps) return res.status(400).json({ success: false, message: "Invalid request" }); try { await dbRun('BEGIN'); await Promise.all(swaps.map(i => dbRun("UPDATE Player_Inventory SET slot_id = ? WHERE instance_id = ? AND username = ?", [i.newSlot, i.instanceId, username]))); await dbRun('COMMIT'); res.json({ success: true, message: "位置已儲存到雲端！" }); } catch (err) { await dbRun('ROLLBACK'); res.status(500).json({ success: false, message: "DB error" }); } });

// --- 🐾 Pet System API Endpoints ---
app.post('/set-active-pet', async (req, res) => {
    const { char_id, pet_id } = req.body;
    if (!char_id || pet_id === undefined) return res.status(400).json({ success: false, message: '無效的參數' });
    try {
        await dbRun('BEGIN TRANSACTION');
        await dbRun('UPDATE Player_Pets SET is_active = 0 WHERE owner_id = ?', [char_id]);
        let newActivePet = null;
        const targetPetId = parseInt(pet_id, 10);
        if (targetPetId > 0) {
            const updateResult = await dbRun('UPDATE Player_Pets SET is_active = 1 WHERE owner_id = ? AND pet_id = ?', [char_id, targetPetId]);
            if (updateResult.changes === 0) throw new Error('找不到指定的寵物或權限不足。');
            const petRows = await dbAll("SELECT * FROM Player_Pets WHERE pet_id = ?", [targetPetId]);
            if (petRows.length > 0) {
                const pet = petRows[0];
                let commands = [];
                try { commands = JSON.parse(pet.ai_commands); if (!Array.isArray(commands)) throw new Error("Not an array"); } catch (e) {
                    commands = generateAndShuffleAICommands();
                    await dbRun('UPDATE Player_Pets SET ai_commands = ? WHERE pet_id = ?', [JSON.stringify(commands), pet.pet_id]);
                }
                const monsterBase = MonsterDB[pet.monster_id] || {};
                newActivePet = { pet_id: pet.pet_id, monster_id: pet.monster_id, name: pet.pet_name || monsterBase.name, level: pet.level, hp: pet.hp, mp: pet.mp, exp: pet.exp, bp: JSON.parse(pet.bp || '{}'), ai_commands: commands };
            }
        }
        await dbRun('COMMIT');
        await broadcastPlayerUpdate(char_id);
        res.json({ success: true, newActivePet: newActivePet });
    } catch (err) { await dbRun('ROLLBACK'); console.error("[API /set-active-pet] Error:", err); res.status(500).json({ success: false, message: '資料庫操作失敗: ' + err.message }); }
});

app.get('/get-pets/:charId', async (req, res) => {
    const { charId } = req.params; if (!charId) return res.status(400).json({ success: false, message: "Character ID required." });
    try {
        const playerPets = await dbAll("SELECT * FROM Player_Pets WHERE owner_id = ?", [charId]);
        const fullPetData = await Promise.all(playerPets.map(async (pet) => {
            let commands = [];
            if (!pet.ai_commands || pet.ai_commands === '[]') {
                commands = generateAndShuffleAICommands();
                await dbRun('UPDATE Player_Pets SET ai_commands = ? WHERE pet_id = ?', [JSON.stringify(commands), pet.pet_id]);
            } else { commands = JSON.parse(pet.ai_commands); }
            const monsterBase = MonsterDB[pet.monster_id];
            return { ...pet, bp: JSON.parse(pet.bp || '{}'), pet_name: pet.pet_name || monsterBase?.name, ai_commands: commands };
        }));
        res.json({ success: true, pets: fullPetData });
    } catch (err) { console.error("[API /get-pets] Error:", err); res.status(500).json({ success: false, message: "DB error" }); }
});

app.post('/update-pet-status', async (req, res) => { const { charId, petId, isActive } = req.body; if (!charId || petId === undefined) return res.status(400).json({ success: false, message: "Invalid params" }); try { await dbRun('BEGIN TRANSACTION'); await dbRun('UPDATE Player_Pets SET is_active = 0 WHERE owner_id = ?', [charId]); if (isActive === true) { const r = await dbRun('UPDATE Player_Pets SET is_active = 1 WHERE owner_id = ? AND pet_id = ?', [charId, petId]); if (r.changes === 0) throw new Error("Pet not found"); } await dbRun('COMMIT'); await broadcastPlayerUpdate(charId); res.json({ success: true, message: `Active pet updated.` }); } catch (err) { await dbRun('ROLLBACK'); console.error("[API /update-pet-status] Error:", err); res.status(500).json({ success: false, message: "DB error: "+err.message }); } });
app.post('/rename-pet', async (req, res) => { const { charId, petId, newName } = req.body; if (!charId || !petId || newName === undefined) return res.status(400).json({ success: false, message: "參數不全" }); if (newName.length > 7) return res.status(400).json({ success: false, message: "名字太長" }); try { await dbRun('UPDATE Player_Pets SET pet_name = ? WHERE pet_id = ? AND owner_id = ?', [newName, petId, charId]); res.json({ success: true }); } catch (err) { res.status(500).json({ success: false, message: err.message }); } });
app.post('/release-pet', async (req, res) => { const { charId, petId } = req.body; if (!charId || !petId) return res.status(400).json({ success: false, message: "參數不全" }); try { await dbRun('BEGIN TRANSACTION'); const petInfo = await dbAll('SELECT is_active FROM Player_Pets WHERE pet_id = ? AND owner_id = ?', [petId, charId]); if (petInfo.length === 0) { await dbRun('ROLLBACK'); return res.status(404).json({ success: false, message: '找不到寵物' }); } const wasActive = petInfo[0].is_active === 1; await dbRun('DELETE FROM Player_Pets WHERE pet_id = ? AND owner_id = ?', [petId, charId]); if (wasActive) { await broadcastPlayerUpdate(charId); } await dbRun('COMMIT'); res.json({ success: true }); } catch (err) { await dbRun('ROLLBACK'); res.status(500).json({ success: false, message: err.message }); } });

// --- 🚀 Socket.io Server Logic (修復版本) ---

async function getFullPlayerState(charId) {
    const userRow = await dbAll("SELECT *, id as char_id FROM users WHERE id = ?", [charId]);
    if (userRow.length === 0) return null;
    const playerState = userRow[0];
    const activePetRow = (await dbAll("SELECT * FROM Player_Pets WHERE owner_id = ? AND is_active = 1", [charId]))[0];
    let activePet = null;
    if (activePetRow) {
        let commands = [];
        if (!activePetRow.ai_commands || activePetRow.ai_commands === '[]') {
            commands = generateAndShuffleAICommands();
            await dbRun('UPDATE Player_Pets SET ai_commands = ? WHERE pet_id = ?', [JSON.stringify(commands), activePetRow.pet_id]);
        } else { commands = JSON.parse(activePetRow.ai_commands); }
        activePet = { ...activePetRow, bp: JSON.parse(activePetRow.bp || '{}'), ai_commands: commands };
    }
    return { ...playerState, bp: JSON.parse(playerState.bp_data || '{}'), ele: JSON.parse(playerState.ele_data || '{}'), active_pet: activePet };
}

async function broadcastPlayerUpdate(charId) {
    const sockets = await io.fetchSockets();
    const targetSocket = sockets.find(s => s.data && s.data.char_id === charId);
    if (targetSocket) {
        const updatedPlayerState = await getFullPlayerState(charId);
        if (updatedPlayerState) {
            targetSocket.data = { ...targetSocket.data, ...updatedPlayerState }; 
            io.emit('player_update', { player: targetSocket.data });
        }
    }
}

// ✨ 修復功能：廣播線上人數
async function broadcastOnlineCount() {
    const sockets = await io.fetchSockets();
    const count = sockets.length;
    console.log(`[Socket.io] Broadcasting online count: ${count}`);
    io.emit('online_count', { count: count });
}

io.on('connection', socket => {
    const clientId = socket.id;
    socket.data = { id: clientId };
    
    // ✨ 每當有新連線，立即更新線上人數
    broadcastOnlineCount();

    // 獲取當前所有玩家狀態給新連線者
    const allPlayersState = {};
    io.sockets.sockets.forEach(s => { 
        if (s.id !== clientId && s.data) { 
            allPlayersState[s.id] = s.data; 
        } 
    });
    socket.emit('welcome', { clientId: clientId, allPlayers: allPlayersState });

    socket.on('player_state', async (data) => {
        try {
            if (!data.state || !data.state.char_id) return;
            const fullState = await getFullPlayerState(data.state.char_id);
            if (fullState) {
                // 將資料庫狀態與 Socket ID 綁定
                socket.data = { ...data.state, ...fullState, id: clientId }; 
                // 廣播給所有人（包括自己，確保同步）
                io.emit('player_update', { player: socket.data });
            }
        } catch(e) { console.error("Error in player_state handler:", e) }
    });

    socket.on('move', (data) => { 
        // 更新伺服器端存儲的座標
        socket.data = { ...socket.data, ...data.state }; 
        // 廣播給除了自己以外的人
        socket.broadcast.emit('player_update', { player: socket.data }); 
    });

    socket.on('chat', async (data) => {
        if (!socket.data || !socket.data.name) return;
        if (data.text.startsWith('/getpet')) {
            const parts = data.text.trim().split(/\s+/); const monsterId = parts[1]; let charId = socket.data.char_id;
            if (!charId) { try { const userRow = await dbAll('SELECT id FROM users WHERE char_name = ?', [socket.data.name]); if (userRow && userRow.length > 0) charId = userRow[0].id; } catch (e) {} }
            if (monsterId && charId) {
                let creatorName = socket.data.name;
                try { const userRecord = await dbAll('SELECT username FROM users WHERE id = ?', [charId]); if (userRecord && userRecord.length > 0) creatorName = userRecord[0].username; } catch (e) {} 
                const result = await givePetToPlayer(charId, monsterId, creatorName);
                const message = result.success ? `你已成功獲得一隻新的寵物！(ID: ${monsterId})` : `無法獲得寵物: ${result.error}`;
                io.to(socket.id).emit('chat_message', { player: {name: "系統"}, text: message });
            } else { io.to(socket.id).emit('chat_message', { player: {name: "系統"}, text: `指令格式錯誤。` }); }
            return;
        }
        io.emit('chat_message', { player: socket.data, text: data.text });
    });

    socket.on('disconnect', () => { 
        io.emit('player_left', { clientId: clientId }); 
        // ✨ 斷線時更新人數
        broadcastOnlineCount();
    });
});

// --- 🚀 Server Start ---
async function startServer() {
    await initializeDatabase();
    server.listen(PORT, () => { console.log(`✅ HTTP & Socket.io Server running on http://localhost:${PORT}`); });
}

startServer();
