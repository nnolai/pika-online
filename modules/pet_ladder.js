// modules/pet_ladder.js — 百人寵物天梯（server helpers, CommonJS）

const PET_LADDER_SIZE = 100;
const PET_LADDER_DAILY_MAX = 10;
const PET_LADDER_UP_RANGE = 15;
const PET_LADDER_DOWN_RANGE = 10;
/** 未上榜可挑戰現有榜尾連續 N 名（含最弱） */
const PET_LADDER_ENTER_RANGE = 15;
const PET_LADDER_WIN_GOLD = 100;
const PET_LADDER_DEFENSE_GOLD = 50;
const PET_LADDER_CARRY_MAX = 5;

function parseJsonField(value, fallback) {
    if (value == null || value === '') return fallback;
    if (typeof value === 'object') return value;
    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

function calcPetPowerScore(pet) {
    const level = Math.max(1, Number(pet.level) || 1);
    const bp = parseJsonField(pet.bp, {});
    const vit = Number(bp.vit) || 0;
    const str = Number(bp.str) || 0;
    const tgh = Number(bp.tgh) || 0;
    const agi = Number(bp.agi) || 0;
    const mag = Number(bp.mag) || 0;
    const skills = parseJsonField(pet.skills_json, []);
    const skillCount = Array.isArray(skills) ? skills.length : 0;
    return level * 100 + (vit + str + tgh + agi + mag) * 2 + skillCount * 5;
}

function calcPlayerPowerScore(pets) {
    if (!Array.isArray(pets) || !pets.length) return 0;
    return pets.slice(0, PET_LADDER_CARRY_MAX).reduce((sum, p) => sum + calcPetPowerScore(p), 0);
}

async function ensurePetLadderTables(dbQuery) {
    await dbQuery(`
        CREATE TABLE IF NOT EXISTS Pet_Ladder_Ranks (
            \`rank\` INT NOT NULL,
            char_id INT NOT NULL,
            power_score INT NOT NULL DEFAULT 0,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (\`rank\`),
            UNIQUE KEY uq_pet_ladder_char (char_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    await dbQuery(`
        CREATE TABLE IF NOT EXISTS Pet_Ladder_Defense (
            char_id INT NOT NULL,
            pending_gold INT NOT NULL DEFAULT 0,
            PRIMARY KEY (char_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    await dbQuery(`
        CREATE TABLE IF NOT EXISTS Pet_Ladder_Daily (
            char_id INT NOT NULL,
            period_key VARCHAR(16) NOT NULL,
            used INT NOT NULL DEFAULT 0,
            PRIMARY KEY (char_id, period_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    await dbQuery(`
        CREATE TABLE IF NOT EXISTS Pet_Ladder_Daily_Targets (
            char_id INT NOT NULL,
            period_key VARCHAR(16) NOT NULL,
            target_char_id INT NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (char_id, period_key, target_char_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
}

async function loadCarryPets(dbAll, charId, { deployableOnly = false } = {}) {
    const rows = await dbAll(
        `SELECT * FROM Player_Pets
         WHERE owner_id = ? AND COALESCE(in_bank, 0) = 0
         ORDER BY is_active DESC, level DESC, pet_id ASC
         LIMIT ?`,
        [charId, PET_LADDER_CARRY_MAX]
    );
    if (!deployableOnly) return rows;
    return rows.filter((p) => Number(p.hp) > 0 && p.monster_id != null);
}

async function computeAllPlayerScores(dbAll) {
    const rows = await dbAll(
        `SELECT u.id AS char_id, p.pet_id, p.level, p.bp, p.skills_json, p.hp, p.monster_id
         FROM users u
         INNER JOIN Player_Pets p ON p.owner_id = u.id AND COALESCE(p.in_bank, 0) = 0
         WHERE u.char_name IS NOT NULL AND u.char_name <> '' AND u.char_name <> 'null'`
    );
    const byChar = new Map();
    for (const row of rows) {
        if (!byChar.has(row.char_id)) byChar.set(row.char_id, []);
        const list = byChar.get(row.char_id);
        if (list.length < PET_LADDER_CARRY_MAX) list.push(row);
    }
    const scored = [];
    for (const [charId, pets] of byChar.entries()) {
        const score = calcPlayerPowerScore(pets);
        if (score > 0) scored.push({ char_id: charId, power_score: score });
    }
    scored.sort((a, b) => b.power_score - a.power_score || a.char_id - b.char_id);
    return scored;
}

async function seedPetLadderIfEmpty(dbAll, dbRun) {
    const existing = await dbAll('SELECT COUNT(*) AS c FROM Pet_Ladder_Ranks');
    if (Number(existing[0]?.c || 0) > 0) return { seeded: false, count: Number(existing[0].c) };

    const scored = await computeAllPlayerScores(dbAll);
    const top = scored.slice(0, PET_LADDER_SIZE);
    for (let i = 0; i < top.length; i++) {
        await dbRun(
            'INSERT INTO Pet_Ladder_Ranks (`rank`, char_id, power_score) VALUES (?, ?, ?)',
            [i + 1, top[i].char_id, top[i].power_score]
        );
    }
    console.log(`[PetLadder] seeded ${top.length} ranks`);
    return { seeded: true, count: top.length };
}

async function getDailyUsed(dbAll, charId, periodKey) {
    const rows = await dbAll(
        'SELECT used FROM Pet_Ladder_Daily WHERE char_id = ? AND period_key = ?',
        [charId, periodKey]
    );
    return Number(rows[0]?.used || 0);
}

async function getFoughtToday(dbAll, charId, periodKey) {
    const rows = await dbAll(
        'SELECT target_char_id FROM Pet_Ladder_Daily_Targets WHERE char_id = ? AND period_key = ?',
        [charId, periodKey]
    );
    return rows.map((r) => Number(r.target_char_id));
}

async function consumeChallengeSlot(dbRun, dbAll, charId, periodKey, targetCharId) {
    const used = await getDailyUsed(dbAll, charId, periodKey);
    if (used >= PET_LADDER_DAILY_MAX) {
        return { ok: false, message: '今日挑戰次數已用完' };
    }
    const fought = await dbAll(
        'SELECT 1 FROM Pet_Ladder_Daily_Targets WHERE char_id = ? AND period_key = ? AND target_char_id = ? LIMIT 1',
        [charId, periodKey, targetCharId]
    );
    if (fought.length) {
        return { ok: false, message: '今日已挑戰過此對手' };
    }
    await dbRun(
        `INSERT INTO Pet_Ladder_Daily (char_id, period_key, used) VALUES (?, ?, 1)
         ON DUPLICATE KEY UPDATE used = used + 1`,
        [charId, periodKey]
    );
    await dbRun(
        'INSERT INTO Pet_Ladder_Daily_Targets (char_id, period_key, target_char_id) VALUES (?, ?, ?)',
        [charId, periodKey, targetCharId]
    );
    return { ok: true, used: used + 1 };
}

/** 未上榜：可挑戰 [max(1, maxRank-14) .. maxRank] */
function isEnterableRank(targetRank, maxRank, enterRange = PET_LADDER_ENTER_RANGE) {
    const t = Number(targetRank);
    const maxR = Number(maxRank);
    if (!Number.isFinite(t) || !Number.isFinite(maxR) || maxR < 1) return false;
    const minEnter = Math.max(1, maxR - enterRange + 1);
    return t >= minEnter && t <= maxR;
}

function canChallengeRank(myRank, targetRank, { maxRank = null } = {}) {
    const t = Number(targetRank);
    if (!Number.isFinite(t) || t < 1 || t > PET_LADDER_SIZE) {
        return { ok: false, message: '無效的對手名次' };
    }
    if (myRank == null) {
        if (maxRank != null && !isEnterableRank(t, maxRank)) {
            const minEnter = Math.max(1, Number(maxRank) - PET_LADDER_ENTER_RANGE + 1);
            return {
                ok: false,
                message: `未上榜只可挑戰第 ${minEnter}–${maxRank} 名（尾 ${PET_LADDER_ENTER_RANGE} 名）`,
            };
        }
        return { ok: true, direction: 'enter' };
    }
    const mine = Number(myRank);
    if (t === mine) return { ok: false, message: '不能挑戰自己' };
    if (t < mine) {
        if (mine - t > PET_LADDER_UP_RANGE) {
            return { ok: false, message: `最多只能挑戰對上 ${PET_LADDER_UP_RANGE} 層` };
        }
        return { ok: true, direction: 'up' };
    }
    if (t - mine > PET_LADDER_DOWN_RANGE) {
        return { ok: false, message: `最多只能挑戰對下 ${PET_LADDER_DOWN_RANGE} 層` };
    }
    return { ok: true, direction: 'down' };
}

async function getRankByCharId(dbAll, charId) {
    const rows = await dbAll('SELECT `rank` FROM Pet_Ladder_Ranks WHERE char_id = ?', [charId]);
    return rows.length ? Number(rows[0].rank) : null;
}

async function getCharIdByRank(dbAll, rank) {
    const rows = await dbAll('SELECT char_id FROM Pet_Ladder_Ranks WHERE `rank` = ?', [rank]);
    return rows.length ? Number(rows[0].char_id) : null;
}

async function addDefenseGold(dbRun, charId, amount) {
    await dbRun(
        `INSERT INTO Pet_Ladder_Defense (char_id, pending_gold) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE pending_gold = pending_gold + VALUES(pending_gold)`,
        [charId, amount]
    );
}

async function swapRanks(tx, rankA, charA, rankB, charB) {
    // 用臨時負 rank 避開 PK 衝突
    await tx.run('UPDATE Pet_Ladder_Ranks SET `rank` = ? WHERE char_id = ?', [-rankA, charA]);
    await tx.run('UPDATE Pet_Ladder_Ranks SET `rank` = ? WHERE char_id = ?', [rankA, charB]);
    await tx.run('UPDATE Pet_Ladder_Ranks SET `rank` = ? WHERE char_id = ?', [rankB, charA]);
}

async function applyPetLadderResult(withTransaction, {
    challengerId,
    defenderId,
    challengerRank,
    defenderRank,
    direction,
    challengerWon,
    winGold = PET_LADDER_WIN_GOLD,
    defenseGold = PET_LADDER_DEFENSE_GOLD,
}) {
    return withTransaction(async (tx) => {
        let goldAwarded = 0;
        let defensePending = 0;
        let ranksChanged = false;

        if (challengerWon) {
            await tx.run('UPDATE users SET gold = COALESCE(gold, 0) + ? WHERE id = ?', [winGold, challengerId]);
            goldAwarded = winGold;
            if (direction === 'enter') {
                const enterRank = Number(defenderRank) || PET_LADDER_SIZE;
                const old = await tx.all('SELECT char_id FROM Pet_Ladder_Ranks WHERE `rank` = ?', [enterRank]);
                const oldId = old[0]?.char_id;
                const pets = await tx.all(
                    `SELECT level, bp, skills_json FROM Player_Pets
                     WHERE owner_id = ? AND COALESCE(in_bank, 0) = 0
                     ORDER BY is_active DESC, level DESC, pet_id ASC LIMIT ?`,
                    [challengerId, PET_LADDER_CARRY_MAX]
                );
                const score = calcPlayerPowerScore(pets);
                if (oldId) {
                    await tx.run('DELETE FROM Pet_Ladder_Ranks WHERE char_id = ?', [oldId]);
                }
                await tx.run('DELETE FROM Pet_Ladder_Ranks WHERE char_id = ?', [challengerId]);
                await tx.run(
                    'INSERT INTO Pet_Ladder_Ranks (`rank`, char_id, power_score) VALUES (?, ?, ?)',
                    [enterRank, challengerId, score]
                );
                ranksChanged = true;
            } else if (direction === 'up') {
                await swapRanks(tx, challengerRank, challengerId, defenderRank, defenderId);
                ranksChanged = true;
            }
            // down + win: 位置不變
        } else {
            await tx.run(
                `INSERT INTO Pet_Ladder_Defense (char_id, pending_gold) VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE pending_gold = pending_gold + VALUES(pending_gold)`,
                [defenderId, defenseGold]
            );
            defensePending = defenseGold;
            if (direction === 'down' && challengerRank != null && defenderRank != null) {
                await swapRanks(tx, challengerRank, challengerId, defenderRank, defenderId);
                ranksChanged = true;
            }
        }

        return { goldAwarded, defensePending, ranksChanged };
    });
}

async function buildLadderState(dbAll, charId, periodKey) {
    const rankRows = await dbAll(
        `SELECT r.\`rank\`, r.char_id, r.power_score, u.char_name, u.skin_id
         FROM Pet_Ladder_Ranks r
         JOIN users u ON u.id = r.char_id
         ORDER BY r.\`rank\` ASC`
    );

    const charIds = rankRows.map((r) => r.char_id);
    let petsByOwner = new Map();
    if (charIds.length) {
        const placeholders = charIds.map(() => '?').join(',');
        const petRows = await dbAll(
            `SELECT pet_id, owner_id, monster_id, pet_name, level, scale, skin, hp
             FROM Player_Pets
             WHERE owner_id IN (${placeholders}) AND COALESCE(in_bank, 0) = 0
             ORDER BY is_active DESC, level DESC, pet_id ASC`,
            charIds
        );
        for (const p of petRows) {
            if (!petsByOwner.has(p.owner_id)) petsByOwner.set(p.owner_id, []);
            const list = petsByOwner.get(p.owner_id);
            if (list.length < PET_LADDER_CARRY_MAX) {
                list.push({
                    pet_id: p.pet_id,
                    monster_id: p.monster_id,
                    name: p.pet_name,
                    level: p.level,
                    scale: p.scale,
                    skin: p.skin,
                });
            }
        }
    }

    const ranks = rankRows.map((r) => ({
        rank: Number(r.rank),
        charId: Number(r.char_id),
        charName: r.char_name || '???',
        skinId: Number(r.skin_id || 0),
        powerScore: Number(r.power_score || 0),
        pets: petsByOwner.get(r.char_id) || [],
    }));

    const myRank = await getRankByCharId(dbAll, charId);
    const used = await getDailyUsed(dbAll, charId, periodKey);
    const foughtTodayCharIds = await getFoughtToday(dbAll, charId, periodKey);
    const defRows = await dbAll(
        'SELECT pending_gold FROM Pet_Ladder_Defense WHERE char_id = ?',
        [charId]
    );
    const pendingDefenseGold = Number(defRows[0]?.pending_gold || 0);

    return {
        ranks,
        myRank,
        challengesLeft: Math.max(0, PET_LADDER_DAILY_MAX - used),
        challengesUsed: used,
        challengesMax: PET_LADDER_DAILY_MAX,
        foughtTodayCharIds,
        pendingDefenseGold,
        upRange: PET_LADDER_UP_RANGE,
        downRange: PET_LADDER_DOWN_RANGE,
        enterRange: PET_LADDER_ENTER_RANGE,
    };
}

module.exports = {
    PET_LADDER_SIZE,
    PET_LADDER_DAILY_MAX,
    PET_LADDER_UP_RANGE,
    PET_LADDER_DOWN_RANGE,
    PET_LADDER_ENTER_RANGE,
    PET_LADDER_WIN_GOLD,
    PET_LADDER_DEFENSE_GOLD,
    PET_LADDER_CARRY_MAX,
    isEnterableRank,
    calcPetPowerScore,
    calcPlayerPowerScore,
    ensurePetLadderTables,
    loadCarryPets,
    seedPetLadderIfEmpty,
    getDailyUsed,
    getFoughtToday,
    consumeChallengeSlot,
    canChallengeRank,
    getRankByCharId,
    getCharIdByRank,
    addDefenseGold,
    applyPetLadderResult,
    buildLadderState,
    parseJsonField,
};
