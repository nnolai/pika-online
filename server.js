// server.js
// v45.5: 🔒【終極防禦】實裝 SSL 憑證，對接 MariaDB，全功能安全防炸最高相容版！

/** 每次 deploy 改呢行；玩家端會自動比對並重新載入 */
const CLIENT_BUILD = 'ver_1_10_2026_1';

const express = require('express');
const https = require('https'); 
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');
const fs = require('fs');
const vm = require('vm');
const mysql = require('mysql2');

 

const { pathToFileURL } = require('url');
const sharedExport = require('./shared_export.js');
const {
    matchesPetCommandPatch,
    petCommandPatchFromLabel,
    isValidPetCommandPatch,
} = require('./item/pet_command_patch.cjs');
const { getPetShopExchangeRecipe } = require('./item/pet_shop_exchange.cjs');
const { MonsterDB } = require('./pet/MonsterDB.js');
const {
    WEAPON_ITEM_META,
    rollWeaponStats,
    rollCraftWeaponStats,
    statsToDbColumns,
    sumWeaponBonuses,
    applyWeaponBonusesToUnit,
} = require('./item/weapon_instance_stats.js');
const AccessoryStats = require('./item/accessory_stats.js');
const craftCfg = require('./skill/weapon_craft_config.js');
const armorCraftCfg = require('./skill/armor_craft_config.js');
const potionCraftCfg = require('./skill/potion_craft_config.js');
const DailyLotteryCore = require('./modules/daily_lottery_core.js');
const PetLadder = require('./modules/pet_ladder.js');

let BE = null;
let SkillDB = null;

async function loadBattleEngine() {
    if (!BE) BE = await import(pathToFileURL(path.join(__dirname, 'battle', 'BattleEngine.js')).href);
    return BE;
}

async function loadSkillDB() {
    if (!SkillDB) SkillDB = require('./skill/skill_database.cjs');
    return SkillDB;
}

async function loadCharSkillRows(charId, txDb = null) {
    const all = txDb?.all || dbAll;
    return all(
        `SELECT ps.player_skill_id, ps.char_id, ps.skill_id, ps.level, ps.exp, ps.hotbar_slot, ps.last_used_at,
                sd.skill_key, sd.name, sd.category, sd.sub_category, sd.max_level,
                sd.base_mp_cost, sd.effect_id, sd.description
         FROM Player_Skills ps
         JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
         WHERE ps.char_id = ?
         ORDER BY sd.category, ps.hotbar_slot IS NULL, ps.hotbar_slot, sd.name`,
        [charId]
    );
}

async function fetchMasteryAtkBonus(charId, txDb = null) {
    if (!charId) return 0;
    const be = await loadBattleEngine();
    const skillDb = await loadSkillDB();
    const rows = await loadCharSkillRows(charId, txDb);
    let sum = 0;
    for (const row of rows) {
        const meta = skillDb.getSkillMeta(row.skill_key);
        if (meta?.skillKind === 'weapon_mastery') {
            sum += be.computeMasteryAtkBonus(row.level || 1);
        }
    }
    return sum;
}

async function fetchMasteryMpBonus(charId, txDb = null) {
    if (!charId) return 0;
    const be = await loadBattleEngine();
    const skillDb = await loadSkillDB();
    const rows = await loadCharSkillRows(charId, txDb);
    let sum = 0;
    for (const row of rows) {
        const meta = skillDb.getSkillMeta(row.skill_key);
        if (meta?.skillKind === 'mp_mastery') {
            sum += be.computeMpMasteryBonus(row.level || 1, meta.mpPerLevel);
        }
    }
    return sum;
}

async function fetchMasteryHpBonus(charId, txDb = null) {
    if (!charId) return 0;
    const be = await loadBattleEngine();
    const skillDb = await loadSkillDB();
    const rows = await loadCharSkillRows(charId, txDb);
    let sum = 0;
    for (const row of rows) {
        const meta = skillDb.getSkillMeta(row.skill_key);
        if (meta?.skillKind === 'hp_mastery') {
            sum += be.computeHpMasteryBonus(row.level || 1, meta.hpPerLevel);
        }
    }
    return sum;
}

async function fetchMasteryArmorBonuses(charId, txDb = null) {
    if (!charId) return { def: 0, hp: 0 };
    const be = await loadBattleEngine();
    const skillDb = await loadSkillDB();
    const rows = await loadCharSkillRows(charId, txDb);
    let def = 0;
    let hp = 0;
    for (const row of rows) {
        const meta = skillDb.getSkillMeta(row.skill_key);
        if (meta?.skillKind === 'armor_mastery') {
            def += be.computeArmorMasteryDefBonus(row.level || 1, meta.defPerLevel);
            hp += be.computeArmorMasteryHpBonus(row.level || 1, meta.hpPerLevel);
        }
    }
    return { def, hp };
}

async function resolveHasEquippedArmor(username, txDb = null) {
    if (!username) return false;
    const query = txDb?.all || dbAll;
    const rows = await query(
        'SELECT item_id FROM Player_Inventory WHERE username = ? AND slot_id IN (21, 23, 24)',
        [username]
    );
    if (!rows?.length) return false;
    const db = loadItemDatabase();
    for (const row of rows) {
        const meta = db[String(row.item_id)] || db[row.item_id];
        if (meta?.type === 'armor') return true;
    }
    return false;
}

async function resolveCharPersistentStats(charId, bp, storedHp, storedMp, txDb = null) {
    const be = await loadBattleEngine();
    const masteryHpBonus = await fetchMasteryHpBonus(charId, txDb);
    const armorBonuses = await fetchMasteryArmorBonuses(charId, txDb);
    const masteryMpBonus = await fetchMasteryMpBonus(charId, txDb);
    const skills = charId ? await formatCharSkills(charId, txDb) : [];
    const effectiveBp = be.applyBpRefinementToBP(bp, skills);
    return be.resolvePersistentStats(effectiveBp, storedHp, storedMp, {
        hp: masteryHpBonus + armorBonuses.hp,
        mp: masteryMpBonus,
    });
}

/** 頭部 (21) + 飾品 (25–28) 的 HP/MP 加成（ext_tgh/ext_mag 或飾物 bon_*） */
async function loadEquippedHpMpBonuses(username, txDb = null) {
    if (!username) return { hp: 0, mp: 0 };
    const query = txDb?.all || dbAll;
    const rows = await query(
        `SELECT item_id, ext_tgh, ext_mag, bon_vit, bon_str, bon_tgh, bon_agi, bon_mag
         FROM Player_Inventory WHERE username = ? AND slot_id IN (21, 25, 26, 27, 28)`,
        [username]
    );
    let hp = 0;
    let mp = 0;
    for (const row of rows) {
        const itemId = Number(row.item_id);
        if (AccessoryStats.isAccessoryLootId(itemId)) {
            const flat = AccessoryStats.bpBonusesToCombatFlat({
                vit: Number(row.bon_vit) || 0,
                str: Number(row.bon_str) || 0,
                tgh: Number(row.bon_tgh) || 0,
                agi: Number(row.bon_agi) || 0,
                mag: Number(row.bon_mag) || 0,
            });
            hp += flat.hp;
            mp += flat.mp;
        } else {
            hp += Number(row.ext_tgh) || 0;
            mp += Number(row.ext_mag) || 0;
        }
    }
    return { hp, mp };
}

async function computeEffectiveMaxStats(charId, username, bp, txDb = null) {
    const persistent = await resolveCharPersistentStats(charId, bp, null, null, txDb);
    const eq = await loadEquippedHpMpBonuses(username, txDb);
    return {
        maxHp: persistent.maxHp + eq.hp,
        maxMp: persistent.maxMp + eq.mp,
    };
}

/** 重算含裝備的 max_hp/max_mp 寫入 DB；當前 hp/mp 不補差，僅在超出新上限時 clamp */
async function recalcAndPersistCharStats(charId, username, txDb, storedHp = undefined, storedMp = undefined) {
    const query = txDb?.all || dbAll;
    const run = txDb?.run || dbRun;
    const userRows = await query('SELECT hp, mp, bp_data FROM users WHERE id = ?', [charId]);
    if (!userRows.length) return null;
    const u = userRows[0];
    const bp = parseJsonField(u.bp_data, {});
    const { maxHp, maxMp } = await computeEffectiveMaxStats(charId, username, bp, txDb);
    const hpRaw = storedHp !== undefined ? storedHp : u.hp;
    const mpRaw = storedMp !== undefined ? storedMp : u.mp;
    const hp = Math.max(0, Math.min(Number(hpRaw ?? maxHp), maxHp));
    const mp = Math.max(0, Math.min(Number(mpRaw ?? maxMp), maxMp));
    await run(
        'UPDATE users SET hp = ?, mp = ?, max_hp = ?, max_mp = ? WHERE id = ?',
        [hp, mp, maxHp, maxMp, charId]
    );
    return { hp, mp, maxHp, maxMp };
}

async function enrichPartyUnitsMasteryAtk(partyUnits) {
    for (const unit of partyUnits) {
        if (unit.char_id) {
            unit.masteryAtkBonus = await fetchMasteryAtkBonus(unit.char_id);
            unit.masteryMpBonus = await fetchMasteryMpBonus(unit.char_id);
            unit.masteryHpBonus = await fetchMasteryHpBonus(unit.char_id);
            const armorBonuses = await fetchMasteryArmorBonuses(unit.char_id);
            unit.masteryArmorDefBonus = armorBonuses.def;
            unit.masteryArmorHpBonus = armorBonuses.hp;
        } else {
            unit.masteryAtkBonus = 0;
            unit.masteryMpBonus = 0;
            unit.masteryHpBonus = 0;
            unit.masteryArmorDefBonus = 0;
            unit.masteryArmorHpBonus = 0;
        }
    }
    return partyUnits;
}

async function loadEquippedWeaponStats(username) {
    if (!username) return sumWeaponBonuses(null);
    const rows = await dbAll(
        'SELECT * FROM Player_Inventory WHERE username = ? AND slot_id = 22 LIMIT 1',
        [username]
    );
    if (!rows?.length) return sumWeaponBonuses(null);
    return sumWeaponBonuses(rows[0]);
}

async function resolveEquippedWeaponClassFromDb(username, txDb = null) {
    if (!username) return null;
    const query = txDb?.all || dbAll;
    const rows = await query(
        'SELECT item_id FROM Player_Inventory WHERE username = ? AND slot_id = 22 LIMIT 1',
        [username]
    );
    if (!rows?.length) return null;
    const itemId = rows[0].item_id;
    const db = loadItemDatabase();
    const meta = db[String(itemId)] || db[itemId];
    return meta?.weaponClass || null;
}

async function enrichPartyUnitsWeaponStats(partyUnits) {
    for (const unit of partyUnits) {
        unit.weaponBonus = await loadEquippedWeaponStats(unit.username);
        unit.equippedWeaponClass = await resolveEquippedWeaponClassFromDb(unit.username);
    }
    return partyUnits;
}

async function formatSkillRow(row, be, skillDb) {
    const meta = skillDb.getSkillMeta(row.skill_key);
    const level = row.level || 1;
    const exp = row.exp || 0;
    const maxLevel = row.max_level || skillDb.SKILL_MAX_LEVEL;
    const computedStats = be.buildSkillComputedStats(meta, level);
    let cooldownRemainingMs = null;
    if ((meta?.skillKind === 'mp_recovery' || meta?.skillKind === 'meditate') && row.last_used_at) {
        const elapsed = Date.now() - Number(row.last_used_at);
        const cd = be.MP_RECOVERY_COOLDOWN_MS || 300000;
        if (elapsed < cd) cooldownRemainingMs = cd - elapsed;
    }
    let description = meta?.description || row.description || SKILL_SEED_DESCRIPTIONS[row.skill_key] || '';
    if (meta?.skillKind === 'v2_counter_stance' && typeof be.formatCounterStanceDescription === 'function') {
        description = be.formatCounterStanceDescription(level);
    }
    if (meta?.skillKind === 'v2_flash_strike' && typeof be.formatFlashStrikeDescription === 'function') {
        description = be.formatFlashStrikeDescription(level);
    }
    if (meta?.skillKind === 'v2_position_guard' && typeof be.formatPositionGuardDescription === 'function') {
        description = be.formatPositionGuardDescription(level);
    }
    return {
        playerSkillId: row.player_skill_id,
        skillId: row.skill_id,
        skillKey: row.skill_key,
        name: row.name,
        category: row.category,
        subCategory: row.sub_category,
        level,
        exp,
        maxLevel,
        hotbarSlot: row.hotbar_slot,
        effectId: row.effect_id || meta?.effectId || null,
        description,
        expProgress: be.calcSkillExpProgress(level, exp, maxLevel),
        computedStats,
        cooldownRemainingMs,
        meta: meta ? {
            isMagic: meta.isMagic,
            isHeal: meta.isHeal,
            powerMult: meta.powerMult,
            baseMp: meta.baseMp,
            skillKind: meta.skillKind,
            weaponClass: meta.weaponClass,
            craftClass: meta.craftClass,
            mpPerLevel: meta.mpPerLevel,
            hpPerLevel: meta.hpPerLevel,
            defPerLevel: meta.defPerLevel,
            basePct: meta.basePct,
            pctPerLevel: meta.pctPerLevel,
            bpStat: meta.bpStat,
            bpPerLevel: meta.bpPerLevel,
        } : null,
    };
}

async function formatCharSkills(charId, txDb = null) {
    const be = await loadBattleEngine();
    const skillDb = await loadSkillDB();
    const rows = await loadCharSkillRows(charId, txDb);
    return Promise.all(rows.map(r => formatSkillRow(r, be, skillDb)));
}

async function applySkillUsesToDb(charId, skillUses, tx) {
    if (!skillUses?.length) return [];
    const be = await loadBattleEngine();
    const skillDb = await loadSkillDB();
    const report = [];
    for (const { skillKey, count } of skillUses) {
        const useCount = Math.max(0, parseInt(count, 10) || 0);
        if (!skillKey || useCount <= 0) continue;
        const rows = await tx.all(
            `SELECT ps.level, ps.exp, ps.skill_id, sd.skill_key, sd.name, sd.max_level
             FROM Player_Skills ps
             JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
             WHERE ps.char_id = ? AND sd.skill_key = ?`,
            [charId, skillKey]
        );
        if (rows.length === 0) continue;
        const row = rows[0];
        const gained = useCount * skillDb.SKILL_EXP_PER_USE;
        const applied = be.applySkillExpGain(row.level, row.exp, gained, row.max_level || skillDb.SKILL_MAX_LEVEL);
        await tx.run(
            'UPDATE Player_Skills SET level = ?, exp = ? WHERE char_id = ? AND skill_id = ?',
            [applied.level, applied.exp, charId, row.skill_id]
        );
        const meta = skillDb.getSkillMeta(skillKey);
        report.push({
            skillKey,
            name: row.name,
            gained,
            level: applied.level,
            exp: applied.exp,
            leveledUp: applied.leveledUp,
            expProgress: be.calcSkillExpProgress(applied.level, applied.exp, row.max_level || skillDb.SKILL_MAX_LEVEL),
            computedStats: be.buildSkillComputedStats(meta, applied.level),
        });
    }
    return report;
}

async function grantMasteryBattleExpForKey(charId, masteryKey, tx) {
    const be = await loadBattleEngine();
    const skillDb = await loadSkillDB();
    const gained = skillDb.MASTERY_BATTLE_EXP ?? 10;
    const rows = await tx.all(
        `SELECT ps.level, ps.exp, ps.skill_id, sd.skill_key, sd.name, sd.max_level
         FROM Player_Skills ps
         JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
         WHERE ps.char_id = ? AND sd.skill_key = ?`,
        [charId, masteryKey]
    );
    if (rows.length === 0) return null;
    const row = rows[0];
    const applied = be.applySkillExpGain(row.level, row.exp, gained, row.max_level || skillDb.SKILL_MAX_LEVEL);
    await tx.run(
        'UPDATE Player_Skills SET level = ?, exp = ? WHERE char_id = ? AND skill_id = ?',
        [applied.level, applied.exp, charId, row.skill_id]
    );
    const meta = skillDb.getSkillMeta(masteryKey);
    return {
        skillKey: masteryKey,
        name: row.name,
        gained,
        level: applied.level,
        exp: applied.exp,
        leveledUp: applied.leveledUp,
        expProgress: be.calcSkillExpProgress(applied.level, applied.exp, row.max_level || skillDb.SKILL_MAX_LEVEL),
        computedStats: be.buildSkillComputedStats(meta, applied.level),
    };
}

/** 馴獸師之王：有派寵物出戰且勝利時 +BEAST_KING_BATTLE_EXP */
async function grantBeastKingVictoryExp(charId, hadPetDeployed, win, tx) {
    if (!charId || !win || !hadPetDeployed) return null;
    const be = await loadBattleEngine();
    const skillDb = await loadSkillDB();
    const gained = skillDb.BEAST_KING_BATTLE_EXP ?? 10;
    const rows = await tx.all(
        `SELECT ps.level, ps.exp, ps.skill_id, sd.skill_key, sd.name, sd.max_level
         FROM Player_Skills ps
         JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
         WHERE ps.char_id = ? AND sd.skill_key = 'life_beast_king'`,
        [charId]
    );
    if (rows.length === 0) return null;
    const row = rows[0];
    const applied = be.applySkillExpGain(row.level, row.exp, gained, row.max_level || skillDb.SKILL_MAX_LEVEL);
    await tx.run(
        'UPDATE Player_Skills SET level = ?, exp = ? WHERE char_id = ? AND skill_id = ?',
        [applied.level, applied.exp, charId, row.skill_id]
    );
    const meta = skillDb.getSkillMeta('life_beast_king');
    return {
        skillKey: 'life_beast_king',
        name: row.name,
        gained,
        level: applied.level,
        exp: applied.exp,
        leveledUp: applied.leveledUp,
        expProgress: be.calcSkillExpProgress(applied.level, applied.exp, row.max_level || skillDb.SKILL_MAX_LEVEL),
        computedStats: be.buildSkillComputedStats(meta, applied.level),
    };
}

async function applyMasteryBattleExp(charId, weaponClass, tx, username = null) {
    if (!charId) return [];
    const skillDb = await loadSkillDB();
    const reports = [];
    if (weaponClass) {
        const masteryKey = skillDb.getMasteryKeyByWeaponClass
            ? skillDb.getMasteryKeyByWeaponClass(weaponClass)
            : null;
        if (masteryKey) {
            const report = await grantMasteryBattleExpForKey(charId, masteryKey, tx);
            if (report) reports.push(report);
        }
    } else {
        const karateReport = await grantMasteryBattleExpForKey(charId, 'life_karate', tx);
        if (karateReport) reports.push(karateReport);
    }
    const statKeys = skillDb.STAT_MASTERY_BATTLE_EXP_KEYS || ['life_magic_mastery', 'life_stamina_mastery'];
    for (const masteryKey of statKeys) {
        const report = await grantMasteryBattleExpForKey(charId, masteryKey, tx);
        if (report) reports.push(report);
    }
    if (username && await resolveHasEquippedArmor(username, tx)) {
        const report = await grantMasteryBattleExpForKey(charId, 'life_armor_mastery', tx);
        if (report) reports.push(report);
    }
    return reports;
}

function getShopSkillKeys(skillDb, shop) {
    if (shop === 'magic') return skillDb.MAGIC_SHOP_SKILL_KEYS || [];
    if (shop === 'adventure') return skillDb.ADVENTURE_SHOP_SKILL_KEYS || [];
    if (shop === 'item') return skillDb.ITEM_SHOP_SKILL_KEYS || [];
    if (shop === 'pet') return skillDb.PET_SHOP_SKILL_KEYS || [];
    if (shop === 'armor') return skillDb.ARMOR_SHOP_SKILL_KEYS || [];
    if (shop === 'grocery') return skillDb.GROCERY_SHOP_SKILL_KEYS || [];
    return skillDb.WEAPON_SHOP_SKILL_KEYS
        || skillDb.SHOP_SKILL_KEYS.filter((k) => k.startsWith('ml_v2_'));
}

function getSkillMetaFromCache(skillKey, skillCache) {
    if (!skillCache) return null;
    return skillCache.find(s => s.skillKey === skillKey) || null;
}

function resolveSkillMpCost(skillMeta, level, be) {
    if (!skillMeta) return 0;
    if (skillMeta.skillKind === 'v2_combo' || skillMeta.skillKind === 'v2_power_slash' || skillMeta.skillKind === 'v2_counter_stance'
        || skillMeta.skillKind === 'v2_flash_strike'
        || skillMeta.skillKind === 'v2_position_guard'
        || skillMeta.skillKind === 'v2_qi_bullet') {
        if (be && typeof be.computeV2TechniqueMpCost === 'function') {
            return be.computeV2TechniqueMpCost(level || 1);
        }
        return 5 + (Math.max(1, level || 1) - 1) * 5;
    }
    if (skillMeta.skillKind === 'v2_magic') {
        if (be && typeof be.computeV2MagicMpCost === 'function') {
            return be.computeV2MagicMpCost(level || 1);
        }
        return 10 + (Math.max(1, level || 1) - 1) * 10;
    }
    if (skillMeta.skillKind === 'v2_group_magic') {
        if (be && typeof be.computeV2GroupMagicMpCost === 'function') {
            return be.computeV2GroupMagicMpCost(level || 1);
        }
        return 15 + (Math.max(1, level || 1) - 1) * 15;
    }
    if (skillMeta.skillKind === 'v2_group_heal') {
        if (be && typeof be.computeGroupHealMpCost === 'function') {
            return be.computeGroupHealMpCost(level || 1);
        }
        return 20 + (Math.max(1, level || 1) - 1) * 20;
    }
    if (be && typeof be.computeSkillMpCost === 'function') {
        return be.computeSkillMpCost(skillMeta.baseMp ?? skillMeta.base_mp_cost ?? 0, level || 1, skillMeta);
    }
    return skillMeta.baseMp ?? skillMeta.base_mp_cost ?? 0;
}

function techniqueMpLabel(meta) {
    const base = meta?.baseMp ?? 5;
    const step = meta?.mpPerLevel ?? 5;
    return `${base}（每升Lv +${step}）`;
}

function skillShopDetailLabel(meta) {
    if (!meta) return '';
    if (meta.skillKind === 'v2_power_slash') return `MP ${techniqueMpLabel(meta)} · 威力 140% · 命中-10%`;
    if (meta.skillKind === 'v2_combo') return `MP ${techniqueMpLabel(meta)} · 威力 70%×2`;
    if (meta.skillKind === 'v2_counter_stance') return `MP ${techniqueMpLabel(meta)} · 反擊+40%起 · 持續=技能Lv`;
    if (meta.skillKind === 'v2_flash_strike') return `MP ${techniqueMpLabel(meta)} · 閃避+40%起 · 姿態後普攻`;
    if (meta.skillKind === 'v2_position_guard') return `MP ${techniqueMpLabel(meta)} · 保護2次起 · 擋刀換位`;
    if (meta.skillKind === 'v2_mercy_strike') return 'MP 10起（每升Lv -1） · 致命留1HP';
    if (meta.skillKind === 'v2_magic') {
        const base = meta.baseMp ?? 10;
        const step = meta.mpPerLevel ?? 10;
        return `MP ${base}（每升Lv +${step}） · 元素魔法`;
    }
    if (meta.skillKind === 'v2_group_magic') {
        const base = meta.baseMp ?? 15;
        const step = meta.mpPerLevel ?? 15;
        return `MP ${base}（每升Lv +${step}） · 三連群體魔法`;
    }
    if (meta.skillKind === 'v2_group_heal') {
        const base = meta.baseMp ?? 20;
        const step = meta.mpPerLevel ?? 20;
        return `MP ${base}（每升Lv +${step}） · 三連群體治療`;
    }
    if (meta.skillKind === 'v2_heal') {
        const base = meta.baseMp ?? 15;
        const step = meta.mpPerLevel ?? 15;
        return `MP ${base}（每升Lv +${step}） · 回復魔法 · 全場目標`;
    }
    if (meta.isHeal) return `MP ${meta.baseMp ?? 10} · 恢復魔法`;
    if (meta.skillKind === 'meditate') return 'MP 0 · 冥想回魔 · 每5分鐘一次';
    if (meta.skillKind === 'gather_wood') return 'MP 5 · map004 伐木採集';
    if (meta.skillKind === 'gather_ore') return 'MP 5 · map004 挖礦採集';
    if (meta.skillKind === 'gather_thread') return 'MP 5 · map004 採線採集';
    if (meta.skillKind === 'gather_fur') return 'MP 5 · map004 獵皮採集';
    if (meta.skillKind === 'weapon_craft') return '木礦鍛造 · 開啟後選等級';
    if (meta.skillKind === 'armor_craft') return '線皮製作 · 開啟後選等級';
    if (meta.skillKind === 'potion_craft') return '藥水調配 · 開啟後選等級';
    if (meta.skillKind === 'dark_ritual') return 'MP 10 · 原地遇敵（map004）';
    if (meta.skillKind === 'mp_mastery') {
        return `被動 · MP上限 +${meta.mpPerLevel || 0}/LV · 每場戰鬥練功`;
    }
    if (meta.skillKind === 'hp_mastery') {
        return `被動 · HP上限 +${meta.hpPerLevel || 0}/LV · 每場戰鬥練功`;
    }
    if (meta.skillKind === 'hit_refinement') {
        return `被動 · 命中 +${meta.basePct ?? 10}%起 · 每場戰鬥練功`;
    }
    if (meta.skillKind === 'evade_refinement') {
        return `被動 · 閃避 +${meta.basePct ?? 10}%起 · 每場戰鬥練功`;
    }
    if (meta.skillKind === 'crit_refinement') {
        return `被動 · 暴擊 +${meta.basePct ?? 10}%起 · 每場戰鬥練功`;
    }
    if (meta.skillKind === 'ctr_refinement') {
        return `被動 · 反擊 +${meta.basePct ?? 10}%起 · 每場戰鬥練功`;
    }
    if (meta.skillKind === 'bp_refinement') {
        const statLabel = { vit: '體力', str: '力量', tgh: '強度', agi: '速度', mag: '魔法' }[meta.bpStat] || meta.bpStat;
        return `被動 · ${statLabel} +${meta.bpPerLevel ?? 5}/LV · 每場戰鬥練功`;
    }
    if (meta.skillKind === 'mp_recovery') return '每5分鐘 · 回復10%上限MP（每升Lv +4%）';
    if (meta.skillKind === 'weapon_mastery') {
        return '被動 · 攻擊 +20/LV · 裝備同類武器戰鬥練功';
    }
    if (meta.skillKind === 'pet_affinity') return '被動 · 寵物戰鬥EXP倍率 Lv1=1.5x，每升+0.2x';
    if (meta.skillKind === 'beast_king') return '生活技能 · 5格多寵配置（組隊失效）';
    if (meta.skillKind === 'pet_summon') return 'MP 20 · 消耗20印記召喚寵物';
    return `MP ${meta.baseMp ?? 0}`;
}

const PET_SUMMON_TOKEN_COST = 20;
const PET_SUMMON_MP_COST = 20;
const PET_SUMMON_POOLS = {
    1: ['monster_001', 'monster_003', 'monster_017', 'monster_020', 'monster_051', 'monster_002'],
    2: ['monster_016', 'monster_019', 'monster_021', 'monster_027', 'monster_028'],
    3: [
        'monster_014', 'monster_018', 'monster_023', 'monster_024',
        'monster_029', 'monster_030', 'monster_035', 'monster_037',
    ],
};

let _beKingCache = null;
async function initBeKingHelpers() {
    const be = await loadBattleEngine();
    _beKingCache = {
        parsePetFormation: be.parsePetFormation,
        beastKingUnlockedSlots: be.beastKingUnlockedSlots,
        normalizeBeastKingFormation: be.normalizeBeastKingFormation,
        BEAST_KING_SLOT_TO_BATTLE_SLOT: be.BEAST_KING_SLOT_TO_BATTLE_SLOT,
        resolveBeastKingDeployPets: be.resolveBeastKingDeployPets,
    };
    return _beKingCache;
}
function beKing() {
    if (!_beKingCache) throw new Error('beKing helpers not initialized');
    return _beKingCache;
}
function parsePetFormation(raw) { return beKing().parsePetFormation(raw); }
function beastKingUnlockedSlots(level) { return beKing().beastKingUnlockedSlots(level); }
function normalizeBeastKingFormation(formation, level) {
    return beKing().normalizeBeastKingFormation(formation, level);
}

async function ensureFormationSlot3(charId, formation, { persist = false, txDb, beastKingLv = null } = {}) {
    const all = txDb?.all || dbAll;
    const run = txDb?.run || dbRun;
    const activeRows = await all(
        'SELECT pet_id FROM Player_Pets WHERE owner_id = ? AND is_active = 1 LIMIT 1',
        [charId]
    );
    let next = parsePetFormation(formation);
    const activeId = activeRows.length ? Number(activeRows[0].pet_id) : null;
    const prevJson = JSON.stringify(next);
    next['3'] = activeId;

    let lv = beastKingLv;
    if (lv == null) {
        try {
            const skillRows = await all(
                `SELECT ps.level
                 FROM Player_Skills ps
                 JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                 WHERE ps.char_id = ? AND sd.skill_key = 'life_beast_king'
                 LIMIT 1`,
                [charId]
            );
            lv = Number(skillRows[0]?.level || 0);
        } catch (_) {
            lv = 0;
        }
    }
    if (lv > 0) {
        const normalized = normalizeBeastKingFormation(next, lv);
        next = normalized.formation;
        next['3'] = activeId;
    }

    if (persist && JSON.stringify(next) !== prevJson) {
        await run('UPDATE users SET pet_formation_json = ? WHERE id = ?', [JSON.stringify(next), charId]);
    }
    return next;
}

/** 從陣型清走指定 pet_id（放生／寄售／刪寵後用） */
function removePetIdFromFormation(formation, petId) {
    const next = parsePetFormation(formation);
    const id = Number(petId);
    if (!Number.isFinite(id) || id <= 0) return { formation: next, changed: false };
    let changed = false;
    Object.keys(next).forEach((slot) => {
        if (Number(next[slot]) === id) {
            next[slot] = null;
            changed = true;
        }
    });
    return { formation: next, changed };
}

async function clearPetIdFromUserFormation(charId, petId, { txDb } = {}) {
    const all = txDb?.all || dbAll;
    const run = txDb?.run || dbRun;
    const cid = Number(charId);
    if (!cid || !petId) return false;
    const rows = await all('SELECT pet_formation_json FROM users WHERE id = ?', [cid]);
    if (!rows.length) return false;
    const { formation, changed } = removePetIdFromFormation(rows[0].pet_formation_json, petId);
    if (!changed) return false;
    await run('UPDATE users SET pet_formation_json = ? WHERE id = ?', [JSON.stringify(formation), cid]);
    return true;
}

/** 清走唔屬於主人／HP=0 嘅槽位；回傳清理後陣型 */
function pruneInvalidFormationPets(formation, ownedRows) {
    const next = parsePetFormation(formation);
    const owned = new Map((ownedRows || []).map((r) => [Number(r.pet_id), r]));
    let pruned = false;
    Object.keys(next).forEach((slot) => {
        const id = next[slot];
        if (id == null) return;
        const row = owned.get(Number(id));
        if (!row || !petHpDeployable(row.hp)) {
            next[slot] = null;
            pruned = true;
        }
    });
    return { formation: next, pruned };
}

async function dbUserGoldAndSlots(charId, query = dbAll) {
    try {
        const rows = await query('SELECT gold, skill_slot_max FROM users WHERE id = ?', [charId]);
        if (!rows.length) return null;
        return { gold: rows[0].gold ?? 0, skillSlotMax: rows[0].skill_slot_max ?? 10 };
    } catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR') {
            const rows = await query('SELECT gold FROM users WHERE id = ?', [charId]);
            if (!rows.length) return null;
            return { gold: rows[0].gold ?? 0, skillSlotMax: 10 };
        }
        throw err;
    }
}

async function dbLearnedSkillKeys(charId, query = dbAll) {
    try {
        const rows = await query(
            'SELECT sd.skill_key FROM Player_Skills ps JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id WHERE ps.char_id = ?',
            [charId]
        );
        return new Set(rows.map(r => r.skill_key));
    } catch (err) {
        console.warn('[Skills] learned query failed:', err.message);
        return new Set();
    }
}

function getClientIp(req) {
    const forwarded = req.headers['x-forwarded-for'];
    const raw = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : null)
        || req.socket?.remoteAddress
        || '';
    return raw.replace(/^::ffff:/, '').slice(0, 45);
}

const app = express();
const PORT = process.env.PORT || 3001;

// 🐬 建立 MariaDB 連線池
const pool = mysql.createPool({
    host: '10.0.3.1',
    user: 'root',
    password: 'lai4lai5',
    database: 'molai_game',
    port: 3307,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});
const dbPromise = pool.promise();

// 🔒 萬能拍檔安全核心：讀取 Let's Encrypt SSL 憑證
let sslOptions = {};
try {
    sslOptions = {
        key: fs.readFileSync(path.join(__dirname, 'ssl', 'ssl.key')),
        cert: fs.readFileSync(path.join(__dirname, 'ssl', 'ssl.crt'))
    };
    console.log('✅ 【安全提示】Let\'s Encrypt SSL 憑證金鑰載入成功！');
} catch (sslErr) {
    console.error('❌ 【安全錯誤】找不到 ssl/ssl.key 或 ssl/ssl.crt！請檢查檔案是否擺對位置！', sslErr.message);
    process.exit(1);
}

const server = https.createServer(sslOptions, app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// ⚔️ 魔力寶貝角色／寵物屬性公式（Lv1 補底 + 線性 BP）
const calculateCombatStats = (bp) => {
    const v = bp.vit || 0, s = bp.str || 0, t = bp.tgh || 0, a = bp.agi || 0, m = bp.mag || 0;
    const f = Math.floor;
    const maxHp = f(50 + v * 10 + s * 2 + t * 2 + a * 2 + m);
    const maxMp = f(20 + v * 2 + s * 2 + t * 2 + a * 2 + m * 20);
    const atk = f(20 + v + s * 3 + t * 0.5 + a * 0.5 + m * 1.5);
    const def = f(v + s * 0.5 + t * 3 + a * 0.5 + m * 0.75);
    const agi = f(v + s * 0.5 + t * 0.5 + a * 3 + m * 0.75);
    const minDmg = Math.max(1, f(atk * 0.1));
    const refAgi = 40;
    const BASE_EVADE = 5;
    const calcRelativeEvade = (defAgi, atkAgi) => {
        const d = Number(defAgi) || 0;
        const a = Number(atkAgi) || 0;
        if (a <= 0) return d > 0 ? 100 : 0;
        const ratio = d / a;
        if (ratio <= 1) return 0;
        const complete = Math.floor(ratio) - 1;
        let bonus = 0;
        for (let i = 0; i < complete; i++) bonus += 50 / Math.pow(2, i);
        bonus += (ratio - Math.floor(ratio)) * (50 / Math.pow(2, complete));
        return bonus;
    };
    const calcEvade = (attAgi, defAgi, evadeBonus = 0, hitBonus = 0) => {
        const raw = BASE_EVADE + (Number(evadeBonus) || 0) + calcRelativeEvade(defAgi, attAgi) - (Number(hitBonus) || 0);
        return Math.max(5, Math.min(95, raw));
    };
    const calcHit = (att, def, evadeBonus = 0, hitBonus = 0) => 100 - calcEvade(att, def, evadeBonus, hitBonus);
    const hitVsRef = calcHit(agi, refAgi);
    const beHitVsRef = calcHit(refAgi, agi);
    return {
        maxHp,
        maxMp,
        atk,
        def,
        agi,
        minDmg,
        hitVsRef,
        beHitVsRef,
        dodgeVsRef: 100 - beHitVsRef,
    };
};

// ❤️【寵物AI系統】生成 AI 指令集的輔助函式
function shuffleAiCommands(commands) {
    const out = [...commands];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

function generateAndShuffleAICommands() {
    return shuffleAiCommands([
        ...Array(8).fill('attack'), ...Array(4).fill('defense'), ...Array(2).fill('standby'),
        ...Array(2).fill('force_attack'), ...Array(2).fill('force_defense'), ...Array(2).fill('force_standby'),
    ]);
}

function resolveBaseMonsterKey(monsterKey) {
    const key = String(monsterKey || '');
    const variantMatch = key.match(/^(monster_\d{3})_\d{2}$/);
    if (variantMatch) return variantMatch[1];
    return key;
}

/** 寵物 BP 是否「有內容」。空物件 {} / 陣列 / 五項全 0 一律當冇 → 要用 monster template 補。 */
function isUsablePetBp(bp) {
    if (!bp || typeof bp !== 'object' || Array.isArray(bp)) return false;
    for (const k of ['vit', 'str', 'tgh', 'agi', 'mag']) {
        if (Number(bp[k]) > 0) return true;
    }
    return false;
}

/**
 * 由 monster template 推導寵物 BP（template bp 每項 −5）。
 * 捉寵、舊資料補救、client 補 defaults 全部要用呢個，唔可以各自寫死。
 * ⚠️ monster_028_17 呢類 template bp 較高嘅怪，推導出嚟嘅 BP 會遠高於
 *    {10,10,10,10,8}；用固定預設值會令 server / client 計出完全唔同嘅血量上限。
 */
function petBpFromMonster(monsterKey) {
    const baseKey = resolveBaseMonsterKey(monsterKey);
    const template = MonsterDB[monsterKey] || MonsterDB[baseKey] || null;
    const g = (template && template.bp) || {};
    return {
        vit: Math.max(0, Number(g.v || 0) - 5),
        str: Math.max(0, Number(g.s || 0) - 5),
        tgh: Math.max(0, Number(g.t || 0) - 5),
        agi: Math.max(0, Number(g.q || 0) - 5),
        mag: Math.max(0, Number(g.m || 0) - 5),
    };
}

/** combatTrait skill 條目 → skills_json */
function extractCombatTraitSkills(monsterId) {
    const template = MonsterDB[resolveBaseMonsterKey(monsterId)] || MonsterDB[monsterId];
    const weights = template?.combatTrait?.actionWeights;
    if (!Array.isArray(weights)) return [];
    const out = [];
    const seen = new Set();
    for (const w of weights) {
        if (w?.type !== 'skill' || !w.skillKey) continue;
        const level = Math.max(1, Number(w.level || 1));
        const key = `${w.skillKey}@${level}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ skillKey: String(w.skillKey), level });
    }
    return out;
}

/**
 * 由 combatTrait.actionWeights 建 20 格 AI（5% weight = 1 格）。
 * 無 trait 時 fallback 預設表（含 monster_056 特例）。
 */
function buildPetAiCommandsFromCombatTrait(monsterId) {
    const baseId = resolveBaseMonsterKey(monsterId);
    const template = MonsterDB[baseId] || MonsterDB[monsterId];
    const weights = template?.combatTrait?.actionWeights;
    if (!Array.isArray(weights) || !weights.length) {
        if (baseId === 'monster_056') {
            return shuffleAiCommands([
                ...Array(8).fill('attack'),
                ...Array(4).fill('defense'),
                ...Array(4).fill('skill_ml_v2_magic_earth_lv1'),
                ...Array(2).fill('force_attack'),
                ...Array(2).fill('force_defense'),
            ]);
        }
        return generateAndShuffleAICommands();
    }

    const TOTAL = 20;
    const allocated = [];
    for (const w of weights) {
        const n = Math.max(0, Math.round(Number(w.weight || 0) * TOTAL));
        if (n <= 0) continue;
        let cmd = null;
        if (w.type === 'skill' && w.skillKey) {
            const lv = Math.max(1, Number(w.level || 1));
            cmd = `skill_${w.skillKey}_lv${lv}`;
        } else if (w.type === 'attack') {
            cmd = 'attack';
        } else if (w.type === 'defense') {
            cmd = 'defense';
        } else if (w.type === 'skip') {
            cmd = 'standby';
        }
        if (!cmd) continue;
        for (let i = 0; i < n; i++) allocated.push(cmd);
    }

    while (allocated.length < TOTAL) allocated.push('attack');
    if (allocated.length > TOTAL) allocated.length = TOTAL;

    const patchForce = (kind, forceKind, count) => {
        let left = count;
        for (let i = 0; i < allocated.length && left > 0; i++) {
            if (allocated[i] === kind) {
                allocated[i] = forceKind;
                left--;
            }
        }
    };
    patchForce('attack', 'force_attack', 2);
    patchForce('defense', 'force_defense', 2);
    patchForce('standby', 'force_standby', 2);

    return shuffleAiCommands(allocated);
}

function generateMonsterPetAICommands(monsterId) {
    return buildPetAiCommandsFromCombatTrait(monsterId);
}

// 🛠️ MySQL 查詢封裝（mysql2 pool，唔支援 SQLite）
async function dbAll(sql, params = []) {
    const [rows] = await dbPromise.execute(sql, params);
    return rows;
}

async function dbRun(sql, params = []) {
    const [result] = await dbPromise.execute(sql, params);
    return {
        lastID: result.insertId,
        changes: result.affectedRows
    };
}

// MySQL 連線池必須用同一條 connection 做 transaction
async function withTransaction(work) {
    const conn = await dbPromise.getConnection();
    const tx = {
        all: async (sql, params = []) => {
            const [rows] = await conn.execute(sql, params);
            return rows;
        },
        run: async (sql, params = []) => {
            const [result] = await conn.execute(sql, params);
            return { lastID: result.insertId, changes: result.affectedRows };
        }
    };
    try {
        await conn.beginTransaction();
        const result = await work(tx);
        await conn.commit();
        return result;
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

function parseJsonField(value, fallback = {}) {
    if (value == null || value === '') return fallback;
    if (typeof value === 'object') return value;
    try { return JSON.parse(value); } catch { return fallback; }
}

const ITEM_STACK_META = {
    0: { maxStack: 20, name: '回血藥', iconID: 0, price: 10, stackable: true },
    2: { maxStack: 1, name: '新手劍', iconID: 84, price: 10, stackable: false },
    3: { maxStack: 20, name: '犘拉村井水', iconID: 758, price: 5, stackable: true },
    4: { maxStack: 1, name: '新手劍 LV1', iconID: 84, price: 100, stackable: false },
    5: { maxStack: 1, name: '新手斧 LV1', iconID: 61, price: 100, stackable: false },
    6: { maxStack: 1, name: '新手短槍 LV1', iconID: 63, price: 100, stackable: false },
    7: { maxStack: 1, name: '新手弓 LV1', iconID: 149, price: 100, stackable: false },
    201: { maxStack: 100, name: '國度哥布林印証', iconID: 325, price: 10, stackable: true },
    202: { maxStack: 100, name: '妖嬈曼陀羅印証', iconID: 298, price: 10, stackable: true },
};
for (let floor = 5; floor <= 95; floor += 5) {
    const id = 7 + floor / 5;
    ITEM_STACK_META[id] = {
        maxStack: 1,
        name: `地下城${floor}層通行証`,
        iconID: 430,
        price: 100,
        stackable: false,
    };
}
for (let petCmdId = 101; petCmdId <= 122; petCmdId++) {
    ITEM_STACK_META[petCmdId] = { maxStack: 20, stackable: true, price: 100 };
}
for (let refineStoneId = 181; refineStoneId <= 190; refineStoneId++) {
    ITEM_STACK_META[refineStoneId] = { maxStack: 999, stackable: true, price: 0 };
}
for (let upgradeScrollId = 191; upgradeScrollId <= 200; upgradeScrollId++) {
    ITEM_STACK_META[upgradeScrollId] = { maxStack: 20, stackable: true, price: 0 };
}
for (let potionId = 501; potionId <= 520; potionId++) {
    const tier = potionId <= 510 ? potionId - 500 : potionId - 510;
    ITEM_STACK_META[potionId] = { maxStack: 4, stackable: true, price: tier * 50 };
}
for (let armorId = 451; armorId <= 490; armorId++) {
    const tier = armorId - 450;
    ITEM_STACK_META[armorId] = { maxStack: 1, stackable: false, price: tier * 50 };
}

let cachedItemDatabase = null;
function loadItemDatabase() {
    if (cachedItemDatabase) return cachedItemDatabase;
    try {
        const src = fs.readFileSync(path.join(__dirname, 'item', 'item_database.js'), 'utf8');
        const sandbox = { window: {} };
        vm.createContext(sandbox);
        vm.runInContext(src, sandbox);
        cachedItemDatabase = sandbox.window.ITEM_DATABASE || {};
    } catch (err) {
        console.warn('[loadItemDatabase]', err.message);
        cachedItemDatabase = {};
    }
    return cachedItemDatabase;
}

function getItemDef(itemId) {
    const db = loadItemDatabase();
    return db[String(itemId)] || db[itemId] || null;
}

function getItemStackMeta(itemId) {
    const id = parseInt(itemId, 10);
    const hard = ITEM_STACK_META[id];
    const def = getItemDef(id);
    if (def) {
        return {
            stackable: def.stackable !== false,
            maxStack: def.maxStack ?? hard?.maxStack ?? 99,
            name: def.name ?? hard?.name,
            price: def.price ?? hard?.price,
            iconID: def.iconID ?? hard?.iconID,
        };
    }
    return hard || { stackable: true, maxStack: 99 };
}

function isItemTradable(itemId) {
    const def = getItemDef(itemId);
    return def?.tradable !== false;
}

const SHOP_CONSIGN_TYPES = new Set(['weapon', 'armor', 'item', 'grocery']);
const SHOP_CONSIGN_MAX = 10;
const SHOP_CONSIGN_DAYS = 7;
const SHOP_CONSIGN_FEE_RATE = 0.1;

const PET_CONSIGN_MAX = 3;
const PET_CONSIGN_DAYS = 7;
const PET_OWN_MAX = 5;

const BANK_ITEM_SLOTS = 40;
const BANK_PET_SLOTS = 10;
const BANK_DEPOSIT_FEE = 1;
const BANK_UNLOCK_FEE = 500;

const COMMISSION_MAX_SLOTS = 3;
const COMMISSION_DAYS = 7;
const COMMISSION_MAX_QTY = 100;

function commissionFeeForEscrow(escrowTotal) {
    return Math.ceil(Math.max(1, Number(escrowTotal) || 1) * SHOP_CONSIGN_FEE_RATE);
}

function formatPlayerCommission(row, extras = {}) {
    const expiresAt = row.expires_at ? new Date(row.expires_at) : null;
    const now = Date.now();
    const remainingMs = expiresAt ? Math.max(0, expiresAt.getTime() - now) : 0;
    const targetQty = Math.max(1, Number(row.target_qty) || 1);
    const filledQty = Math.max(0, Number(row.filled_qty) || 0);
    const unitPrice = Math.max(1, Number(row.unit_price) || 1);
    const requiredRank = Math.max(0, Number(row.required_rank) || 0);
    const rankLetter = requiredRank >= 1 ? (ADVENTURE_RANK_LABELS[requiredRank - 1] || '') : '';
    return {
        id: Number(row.id),
        itemId: Number(row.item_id),
        itemName: getItemDisplayName(row.item_id),
        iconId: getItemDisplayIconId(row.item_id),
        targetQty,
        filledQty,
        remainingQty: Math.max(0, targetQty - filledQty),
        unitPrice,
        escrowRemaining: Math.max(0, Number(row.escrow_remaining) || 0),
        feePaid: Number(row.fee_paid) || 0,
        requiredRank,
        requiredRankLabel: requiredRank >= 1 ? `${rankLetter}級` : '無限制',
        status: row.status,
        publisherUsername: row.publisher_username,
        publisherCharName: row.publisher_char_name || row.publisher_username,
        publisherCharId: Number(row.publisher_char_id) || 0,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        remainingMs,
        ...extras,
    };
}

async function settleExpiredCommissionRow(row, { all, run }) {
    if (!row || row.status !== 'active') return null;
    const expiresAt = row.expires_at ? new Date(row.expires_at).getTime() : 0;
    if (expiresAt >= Date.now()) return null;

    const username = row.publisher_username;
    const escrow = Math.max(0, Number(row.escrow_remaining) || 0);
    const filledQty = Math.max(0, Number(row.filled_qty) || 0);
    const itemId = Number(row.item_id);

    if (escrow > 0) {
        const userRows = await all('SELECT gold FROM users WHERE username = ? FOR UPDATE', [username]);
        if (userRows.length) {
            const gold = (userRows[0].gold ?? 0) + escrow;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);
        }
    }
    if (filledQty > 0) {
        await grantShopItem(username, itemId, filledQty, { all, run });
    }
    await run(
        `UPDATE Player_Commissions
         SET status = 'expired', escrow_remaining = 0
         WHERE id = ?`,
        [row.id]
    );
    return true;
}

function formatBankItemRow(row) {
    if (!row) return null;
    return {
        bankSlot: Number(row.slot_id),
        itemId: Number(row.item_id),
        quantity: Math.max(1, Number(row.quantity) || 1),
        current_dur: row.current_dur ?? null,
        max_dur: row.max_dur ?? null,
        atk: Number(row.atk) || 0,
        def: Number(row.def) || 0,
        ext_mag: Number(row.ext_mag) || 0,
        ext_str: Number(row.ext_str) || 0,
        ext_tgh: Number(row.ext_tgh) || 0,
        ext_agi: Number(row.ext_agi) || 0,
        ext_vit: Number(row.ext_vit) || 0,
        acc_level: Number(row.acc_level) || 1,
        acc_quality: Number(row.acc_quality) || 0,
        creator_name: row.creator_name || null,
        name: getItemDisplayName(row.item_id, Number(row.acc_level) || 1),
        iconId: getItemDisplayIconId(row.item_id),
    };
}

function formatBankPetRow(pet) {
    if (!pet) return null;
    const monsterBase = MonsterDB && MonsterDB[pet.monster_id] ? MonsterDB[pet.monster_id] : null;
    const finalPetName = pet.pet_name || (monsterBase ? monsterBase.name : null) || `神秘魔物(ID:${pet.monster_id})`;
    let parsedBp = {};
    try {
        if (pet.bp) parsedBp = typeof pet.bp === 'string' ? JSON.parse(pet.bp) : pet.bp;
    } catch (e) {}
    return {
        pet_id: pet.pet_id,
        monster_id: pet.monster_id,
        pet_name: finalPetName,
        level: pet.level,
        hp: pet.hp,
        mp: pet.mp,
        is_active: Number(pet.is_active) || 0,
        in_bank: Number(pet.in_bank) || 0,
        bank_slot: pet.bank_slot != null ? Number(pet.bank_slot) : null,
        scale: normalizePetScale(pet.scale, 1),
        bp: parsedBp,
        attributes: monsterBase?.attributes || null,
        race: monsterBase?.race || null,
    };
}

async function findEmptyBankItemSlot(all, username) {
    const rows = await all('SELECT slot_id FROM Player_Bank_Items WHERE username = ?', [username]);
    const used = new Set(rows.map((r) => Number(r.slot_id)));
    for (let s = 0; s < BANK_ITEM_SLOTS; s++) {
        if (!used.has(s)) return s;
    }
    return null;
}

async function findEmptyBankPetSlot(all, ownerId) {
    const rows = await all(
        'SELECT bank_slot FROM Player_Pets WHERE owner_id = ? AND COALESCE(in_bank, 0) = 1',
        [ownerId]
    );
    const used = new Set(rows.map((r) => Number(r.bank_slot)).filter((s) => Number.isFinite(s)));
    for (let s = 0; s < BANK_PET_SLOTS; s++) {
        if (!used.has(s)) return s;
    }
    return null;
}

async function ensureBankUnlocked(all, username) {
    const rows = await all('SELECT bank_unlocked, gold, id, char_name FROM users WHERE username = ?', [username]);
    if (!rows.length) return { ok: false, message: '找不到角色' };
    const user = rows[0];
    if (Number(user.bank_unlocked) !== 1) return { ok: false, message: '請先開通銀行服務' };
    return { ok: true, user };
}

function normalizeConsignShopType(shopType) {
    const t = String(shopType || 'weapon').toLowerCase();
    return SHOP_CONSIGN_TYPES.has(t) ? t : null;
}

function isConsignableForShop(shopType, itemId) {
    const def = getItemDef(itemId);
    if (!def || !isItemTradable(itemId)) return false;
    if (shopType === 'weapon') return def.type === 'weapon';
    if (shopType === 'armor') return def.type === 'armor';
    if (shopType === 'grocery') return def.type === 'material';
    if (shopType === 'item') {
        if (def.type === 'capture_ball') return true;
        if (def.type === 'consumable') {
            const eff = def.effect || {};
            return eff.hp != null || eff.mp != null;
        }
        return false;
    }
    return false;
}

function consignRejectMessage(shopType) {
    if (shopType === 'weapon') return '只可寄賣武器';
    if (shopType === 'armor') return '只可寄賣防具';
    if (shopType === 'grocery') return '只可寄賣材料';
    if (shopType === 'item') return '只可寄賣藥水或封印球';
    return '此物品不可寄賣';
}

function consignFeeForPrice(price) {
    return Math.ceil(Math.max(1, price) * SHOP_CONSIGN_FEE_RATE);
}

function parsePetJsonField(value, fallback) {
    if (value == null || value === '') return fallback;
    if (typeof value === 'object') return value;
    try {
        return JSON.parse(value);
    } catch (_) {
        return fallback;
    }
}

function formatPetConsignment(row, extras = {}) {
    const expiresAt = row.expires_at ? new Date(row.expires_at) : null;
    const now = Date.now();
    const remainingMs = expiresAt ? Math.max(0, expiresAt.getTime() - now) : 0;
    const expired = expiresAt ? expiresAt.getTime() < now : false;
    const bp = parsePetJsonField(row.bp, {});
    const aiCommands = parsePetJsonField(row.ai_commands, []);
    const monsterAttrs = parsePetJsonField(row.monster_attrs_json, null);
    const skills = parsePetJsonField(row.skills_json, null);
    const monsterBase = MonsterDB && MonsterDB[row.monster_id] ? MonsterDB[row.monster_id] : null;
    const petName = row.pet_name || monsterBase?.name || `神秘魔物(ID:${row.monster_id})`;
    return {
        id: Number(row.id),
        sourcePetId: row.source_pet_id != null ? Number(row.source_pet_id) : null,
        monsterId: row.monster_id,
        petName,
        level: Number(row.level) || 1,
        hp: Number(row.hp) || 0,
        mp: Number(row.mp) || 0,
        exp: Number(row.exp) || 0,
        bp,
        aiCommands: Array.isArray(aiCommands) ? aiCommands : [],
        scale: normalizePetScale(row.scale, 1),
        skin: row.skin || null,
        attributes: monsterAttrs || monsterBase?.attributes || null,
        skills,
        creatorName: row.creator_name || null,
        price: Number(row.price),
        feePaid: Number(row.fee_paid),
        status: row.status,
        sellerUsername: row.seller_username,
        sellerCharName: row.seller_char_name || row.seller_username,
        sellerCharId: Number(row.seller_char_id) || 0,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        soldAt: row.sold_at || null,
        remainingMs,
        expired: expired && row.status === 'active',
        race: monsterBase?.race || null,
        ...extras,
    };
}

async function insertPetFromConsignRow(row, ownerId, { run }) {
    const bpJson = typeof row.bp === 'string' ? row.bp : JSON.stringify(parsePetJsonField(row.bp, {}));
    const cmdsJson = typeof row.ai_commands === 'string'
        ? row.ai_commands
        : JSON.stringify(parsePetJsonField(row.ai_commands, []));
    const attrsJson = row.monster_attrs_json == null
        ? null
        : (typeof row.monster_attrs_json === 'string'
            ? row.monster_attrs_json
            : JSON.stringify(row.monster_attrs_json));
    const skillsJson = row.skills_json == null
        ? null
        : (typeof row.skills_json === 'string'
            ? row.skills_json
            : JSON.stringify(row.skills_json));
    const ins = await run(
        `INSERT INTO Player_Pets (
            owner_id, monster_id, pet_name, creator_name, level, hp, mp, exp, bp,
            is_active, ai_commands, scale, skin, monster_attrs_json, skills_json,
            captured_level, captured_hp, captured_mp, captured_at, in_bank, bank_slot
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL)`,
        [
            ownerId,
            row.monster_id,
            row.pet_name,
            row.creator_name || null,
            Number(row.level) || 1,
            Number(row.hp) || 1,
            Number(row.mp) || 0,
            Number(row.exp) || 0,
            bpJson,
            cmdsJson,
            normalizePetScale(row.scale, 1),
            row.skin || null,
            attrsJson,
            skillsJson,
            row.captured_level != null ? Number(row.captured_level) : (Number(row.level) || 1),
            row.captured_hp != null ? Number(row.captured_hp) : null,
            row.captured_mp != null ? Number(row.captured_mp) : null,
            row.captured_at || null,
        ]
    );
    return ins.lastID;
}

async function softExpirePetConsignments({ all, run }, limit = 20) {
    const expired = await all(
        `SELECT * FROM Pet_Consignments
         WHERE status = 'active' AND expires_at < NOW()
         ORDER BY id ASC LIMIT ?`,
        [limit]
    );
    for (const row of expired) {
        try {
            await insertPetFromConsignRow(row, row.seller_char_id, { run });
            await run(`UPDATE Pet_Consignments SET status = 'expired' WHERE id = ?`, [row.id]);
        } catch (e) {
            console.warn('[pet-consign] soft-expire failed', row.id, e.message);
        }
    }
}

function formatConsignmentListing(row, { includeExpiredFlag = false } = {}) {
    const expiresAt = row.expires_at ? new Date(row.expires_at) : null;
    const now = Date.now();
    const expired = expiresAt ? expiresAt.getTime() < now : false;
    const remainingMs = expiresAt ? Math.max(0, expiresAt.getTime() - now) : 0;
    const out = {
        id: Number(row.id),
        shopType: row.shop_type || 'weapon',
        itemId: Number(row.item_id),
        quantity: Number(row.quantity) || 1,
        price: Number(row.price),
        feePaid: Number(row.fee_paid),
        status: row.status,
        sellerUsername: row.seller_username,
        sellerCharName: row.seller_char_name || row.seller_username,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        soldAt: row.sold_at || null,
        remainingMs,
        name: getItemDisplayName(row.item_id),
        iconID: getItemDisplayIconId(row.item_id),
        stats: {
            currentDur: row.current_dur,
            maxDur: row.max_dur,
            atk: row.atk,
            def: row.def,
            ext_mag: row.ext_mag,
            ext_str: row.ext_str,
            ext_tgh: row.ext_tgh,
            ext_agi: row.ext_agi,
            ext_vit: row.ext_vit,
            creator_name: row.creator_name,
        },
    };
    if (includeExpiredFlag) out.expired = expired && row.status === 'active';
    return out;
}

async function grantInventorySnapshot(username, snap, tx) {
    const { all, run } = tx;
    const itemId = Number(snap.item_id);
    const qty = Math.max(1, Number(snap.quantity) || 1);
    const meta = getItemStackMeta(itemId);
    if (meta.stackable !== false) {
        return grantShopItem(username, itemId, qty, tx);
    }
    const slot = await findEmptyBagSlot(all, username);
    if (slot == null) throw new Error('背包已滿');
    await run(
        `INSERT INTO Player_Inventory (
            username, item_id, slot_id, quantity,
            current_dur, max_dur, atk, def,
            ext_mag, ext_str, ext_tgh, ext_agi, ext_vit,
            acc_level, acc_quality, creator_name
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            username,
            itemId,
            slot,
            1,
            snap.current_dur ?? null,
            snap.max_dur ?? null,
            snap.atk ?? 0,
            snap.def ?? 0,
            snap.ext_mag ?? 0,
            snap.ext_str ?? 0,
            snap.ext_tgh ?? 0,
            snap.ext_agi ?? 0,
            snap.ext_vit ?? 0,
            snap.acc_level ?? 1,
            snap.acc_quality ?? 0,
            snap.creator_name || null,
        ]
    );
    return { itemId, slotId: slot, quantity: 1 };
}

function getItemDisplayName(itemId, accLevel = null) {
    const id = parseInt(itemId, 10);
    if (accLevel != null && AccessoryStats.isAccessoryLootId(id)) {
        return AccessoryStats.accessoryDisplayName(id, accLevel);
    }
    const db = loadItemDatabase();
    const fromDb = db[String(id)]?.name || db[id]?.name;
    if (fromDb) return fromDb;
    const fromMeta = ITEM_STACK_META[id]?.name;
    if (fromMeta) return fromMeta;
    return `物品${id}`;
}

function getItemDisplayIconId(itemId) {
    const id = parseInt(itemId, 10);
    const db = loadItemDatabase();
    return db[String(id)]?.iconID ?? db[id]?.iconID ?? ITEM_STACK_META[id]?.iconID ?? id;
}

const ITEM_SHOP_BUY_PRICES = {
    3: 5,
    32: 50,
    33: 50,
    34: 200,
    35: 400,
    36: 800,
    4: 100,
    5: 100,
    6: 100,
    7: 100,
    44: 100,
    45: 100,
    46: 100,
    47: 100,
    101: 100,
    102: 100,
    103: 100,
    104: 100,
    105: 100,
    106: 100,
    107: 100,
    108: 100,
    109: 100,
    110: 100,
    111: 100,
    112: 100,
    113: 100,
    114: 100,
    115: 100,
    116: 100,
    117: 100,
    118: 100,
    119: 100,
    120: 100,
    121: 100,
    122: 100,
    301: 20,
    302: 40,
    311: 20,
    312: 40,
    321: 20,
    322: 40,
    331: 20,
    332: 40,
    741: 10000,
    742: 10000,
    743: 10000,
    744: 10000,
    800: 5000,
    801: 3000,
    802: 3000,
    803: 3000,
    804: 3000,
    805: 10000,
    806: 10000,
};

const ITEM_USE_EFFECTS = {
    0: { hp: 100 },
    3: { hp: 10 },
    32: { hp: 100 },
    33: { mp: 30 },
};
for (let pid = 501; pid <= 510; pid++) {
    ITEM_USE_EFFECTS[pid] = { hp: (pid - 500) * 150 };
}
for (let pid = 511; pid <= 520; pid++) {
    ITEM_USE_EFFECTS[pid] = { mp: (pid - 510) * 50 };
}

const CAPTURE_BALL_LEVEL_MAP = {
    34: 1, 35: 2, 36: 3, 37: 4, 38: 5,
    39: 6, 40: 7, 41: 8, 42: 9, 43: 10,
};

/** 封印對象等級（對應封印球 Lv 加減成；未列入則不能封印） */
const SEAL_TARGET_TIER = {
    monster_051: 1,
    monster_002: 1,
    monster_017: 1,
    monster_020: 1,
    monster_001: 1,
    monster_003: 1,
    monster_016: 2,
    monster_028: 2,
    monster_027: 2,
    monster_021: 2,
    monster_019: 2,
    // map004 21–30F
    monster_014: 3,
    monster_018: 3,
    monster_023: 3,
    monster_024: 3,
    monster_029: 3,
    monster_030: 3,
    monster_035: 3,
    monster_037: 3,
};

function getCaptureBallLevel(itemId, itemDef = null) {
    const id = Number(itemId);
    if (CAPTURE_BALL_LEVEL_MAP[id]) return CAPTURE_BALL_LEVEL_MAP[id];
    const lv = Number(itemDef?.captureBallLevel || 0);
    return Number.isFinite(lv) && lv > 0 ? lv : 1;
}

function getSealTargetTier(monsterKey) {
    const base = resolveBaseMonsterKey(monsterKey);
    const tier = SEAL_TARGET_TIER[base];
    return Number.isFinite(tier) && tier > 0 ? tier : null;
}

function computeCaptureRate(ballLv, sealTier, hp, maxHp) {
    if (sealTier == null) return 0;
    const safeMaxHp = Math.max(1, Number(maxHp || 1));
    const safeHp = Math.max(0, Number(hp || 0));
    const lostHpPct = ((safeMaxHp - safeHp) / safeMaxHp) * 100;
    let rate = 5 + lostHpPct * 0.45;
    const safeBallLv = Math.max(1, Number(ballLv || 1));
    const safeSealTier = Math.max(1, Number(sealTier || 1));
    if (safeBallLv < safeSealTier) {
        rate = rate / (2 ** (safeSealTier - safeBallLv));
    } else if (safeBallLv > safeSealTier) {
        rate += (safeBallLv - safeSealTier) * 10;
    }
    return Math.max(1, Math.min(95, rate));
}

const DAILY_RESET_HOUR = 6;
const QUEST_TZ_OFFSET_MIN = 8 * 60;

const GUARD_WATER_QUEST_KEYS = new Set(['guard_north', 'guard_east', 'guard_south']);
const GUARD_WATER_REWARD = 100;
const GUARD_WATER_ITEM_ID = 3;
const VILLAGE_CHIEF_QUEST_KEY = 'village_chief_starter';
const VILLAGE_CHIEF_PERIOD = 'lifetime';
const VILLAGE_CHIEF_PET = 'monster_056';
const VILLAGE_CHIEF_ITEMS = [27, 28, 29, 30];
const TUTORIAL_DONE_KEY = 'newbie_tutorial_done';
const TUTORIAL_DONE_PERIOD = 'lifetime';
const TUTORIAL_GOLD_KEY = 'tutorial_water_gold';
const TUTORIAL_SEAL_BALL_KEY = 'tutorial_seal_ball';
const TUTORIAL_SEAL_BALL_ITEM = 34;
const TUTORIAL_RING_ITEM = 31;
const VILLAGE_CHIEF_MAX_PETS = 5;
const VILLAGE_CHIEF_REQUIRED_BAG = 4;

const ADVENTURE_RANK_LABELS = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];
const ADVENTURE_RANK_THRESHOLDS = [0, 800, 4000, 20000, 100000, 500000, 2500000, 12500000];

const ADVENTURE_F_QUESTS = [
    { questKey: 'adv_f_daily_251', type: 'daily', itemId: 251, qty: 10, reward: 200, monsterId: 51, itemName: '妖草曼陀羅印記', requiredRank: 1 },
    { questKey: 'adv_f_daily_202', type: 'daily', itemId: 202, qty: 10, reward: 200, monsterId: 2, itemName: '妖嬈曼陀羅印記', requiredRank: 1 },
    { questKey: 'adv_f_daily_217', type: 'daily', itemId: 217, qty: 10, reward: 200, monsterId: 17, itemName: '陽光向日葵印記', requiredRank: 1 },
    { questKey: 'adv_f_daily_220', type: 'daily', itemId: 220, qty: 10, reward: 200, monsterId: 20, itemName: '浮空蒲公英印記', requiredRank: 1 },
    { questKey: 'adv_f_reg_251', type: 'regular', itemId: 251, qty: 10, reward: 150, monsterId: 51, itemName: '妖草曼陀羅印記', requiredRank: 1 },
    { questKey: 'adv_f_reg_202', type: 'regular', itemId: 202, qty: 10, reward: 150, monsterId: 2, itemName: '妖嬈曼陀羅印記', requiredRank: 1 },
    { questKey: 'adv_f_reg_217', type: 'regular', itemId: 217, qty: 10, reward: 150, monsterId: 17, itemName: '陽光向日葵印記', requiredRank: 1 },
    { questKey: 'adv_f_reg_220', type: 'regular', itemId: 220, qty: 10, reward: 150, monsterId: 20, itemName: '浮空蒲公英印記', requiredRank: 1 },
];
const ADVENTURE_E_QUESTS = [
    { questKey: 'adv_e_daily_201', type: 'daily', itemId: 201, qty: 10, reward: 300, monsterId: 1, itemName: '國度哥布林印記', requiredRank: 2 },
    { questKey: 'adv_e_daily_203', type: 'daily', itemId: 203, qty: 10, reward: 300, monsterId: 3, itemName: '紅帽哥布林印記', requiredRank: 2 },
    { questKey: 'adv_e_reg_201', type: 'regular', itemId: 201, qty: 10, reward: 200, monsterId: 1, itemName: '國度哥布林印記', requiredRank: 2 },
    { questKey: 'adv_e_reg_203', type: 'regular', itemId: 203, qty: 10, reward: 200, monsterId: 3, itemName: '紅帽哥布林印記', requiredRank: 2 },
];
const ADVENTURE_D_QUESTS = [
    { questKey: 'adv_d_daily_216', type: 'daily', itemId: 216, qty: 10, reward: 400, monsterId: 16, itemName: '寒冰苔蘚印記', requiredRank: 3 },
    { questKey: 'adv_d_daily_219', type: 'daily', itemId: 219, qty: 10, reward: 400, monsterId: 19, itemName: '荊棘藤蔓印記', requiredRank: 3 },
    { questKey: 'adv_d_daily_221', type: 'daily', itemId: 221, qty: 10, reward: 400, monsterId: 21, itemName: '虎紋大黃蜂印記', requiredRank: 3 },
    { questKey: 'adv_d_daily_227', type: 'daily', itemId: 227, qty: 10, reward: 400, monsterId: 27, itemName: '劇毒蠍子印記', requiredRank: 3 },
    { questKey: 'adv_d_daily_228', type: 'daily', itemId: 228, qty: 10, reward: 400, monsterId: 28, itemName: '跳躍蝗蟲印記', requiredRank: 3 },
    { questKey: 'adv_d_reg_216', type: 'regular', itemId: 216, qty: 10, reward: 200, monsterId: 16, itemName: '寒冰苔蘚印記', requiredRank: 3 },
    { questKey: 'adv_d_reg_219', type: 'regular', itemId: 219, qty: 10, reward: 200, monsterId: 19, itemName: '荊棘藤蔓印記', requiredRank: 3 },
    { questKey: 'adv_d_reg_221', type: 'regular', itemId: 221, qty: 10, reward: 200, monsterId: 21, itemName: '虎紋大黃蜂印記', requiredRank: 3 },
    { questKey: 'adv_d_reg_227', type: 'regular', itemId: 227, qty: 10, reward: 200, monsterId: 27, itemName: '劇毒蠍子印記', requiredRank: 3 },
    { questKey: 'adv_d_reg_228', type: 'regular', itemId: 228, qty: 10, reward: 200, monsterId: 28, itemName: '跳躍蝗蟲印記', requiredRank: 3 },
];
const ADVENTURE_C_QUESTS = [
    { questKey: 'adv_c_daily_229', type: 'daily', itemId: 229, qty: 10, reward: 600, monsterId: 29, itemName: '潛水龍蝨印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_223', type: 'daily', itemId: 223, qty: 10, reward: 600, monsterId: 23, itemName: '鐮刀螳螂印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_224', type: 'daily', itemId: 224, qty: 10, reward: 600, monsterId: 24, itemName: '冰晶蟬印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_235', type: 'daily', itemId: 235, qty: 10, reward: 600, monsterId: 35, itemName: '鋼鐵野豬印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_218', type: 'daily', itemId: 218, qty: 10, reward: 700, monsterId: 18, itemName: '迷幻大王花印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_214', type: 'daily', itemId: 214, qty: 10, reward: 700, monsterId: 14, itemName: '劇毒磨菇印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_230', type: 'daily', itemId: 230, qty: 10, reward: 700, monsterId: 30, itemName: '金屬甲蟲印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_237', type: 'daily', itemId: 237, qty: 10, reward: 700, monsterId: 37, itemName: '熔岩犬印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_215', type: 'daily', itemId: 215, qty: 10, price: 800, npcId: 15, itemName: '翠綠豌豆射手印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_231', type: 'daily', itemId: 231, qty: 10, price: 800, npcId: 31, itemName: '狂暴灰熊印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_238', type: 'daily', itemId: 238, qty: 10, price: 800, npcId: 38, itemName: '潮汐海豹印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_222', type: 'daily', itemId: 222, qty: 10, price: 800, npcId: 22, itemName: '鎧甲獨角仙印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_232', type: 'daily', itemId: 232, qty: 10, price: 900, npcId: 32, itemName: '疾風之狼印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_225', type: 'daily', itemId: 225, qty: 10, price: 900, npcId: 25, itemName: '噴火蟻印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_233', type: 'daily', itemId: 233, qty: 10, price: 900, npcId: 33, itemName: '雪地白狐印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_253', type: 'daily', itemId: 253, qty: 10, price: 900, npcId: 53, itemName: '潮汐浪狗印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_229', type: 'regular', itemId: 229, qty: 10, reward: 300, monsterId: 29, itemName: '潛水龍蝨印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_223', type: 'regular', itemId: 223, qty: 10, reward: 300, monsterId: 23, itemName: '鐮刀螳螂印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_224', type: 'regular', itemId: 224, qty: 10, reward: 300, monsterId: 24, itemName: '冰晶蟬印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_235', type: 'regular', itemId: 235, qty: 10, reward: 300, npcId: 35, itemName: '鋼鐵野豬印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_218', type: 'regular', itemId: 218, qty: 10, reward: 350, npcId: 18, itemName: '迷幻大王花印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_214', type: 'regular', itemId: 214, qty: 10, reward: 350, npcId: 14, itemName: '劇毒磨菇印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_230', type: 'regular', itemId: 230, qty: 10, reward: 350, npcId: 30, itemName: '金屬甲蟲印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_237', type: 'regular', itemId: 237, qty: 10, reward: 350, npcId: 37, itemName: '熔岩犬印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_215', type: 'regular', itemId: 215, qty: 10, price: 400, npcId: 15, itemName: '翠綠豌豆射手印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_231', type: 'regular', itemId: 231, qty: 10, price: 400, npcId: 31, itemName: '狂暴灰熊印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_238', type: 'regular', itemId: 238, qty: 10, price: 400, npcId: 38, itemName: '潮汐海豹印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_222', type: 'regular', itemId: 222, qty: 10, price: 400, npcId: 22, itemName: '鎧甲獨角仙印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_232', type: 'regular', itemId: 232, qty: 10, price: 450, npcId: 32, itemName: '疾風之狼印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_225', type: 'regular', itemId: 225, qty: 10, price: 450, npcId: 25, itemName: '噴火蟻印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_233', type: 'regular', itemId: 233, qty: 10, price: 450, npcId: 33, itemName: '雪地白狐印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_253', type: 'regular', itemId: 253, qty: 10, price: 450, npcId: 53, itemName: '潮汐浪狗印記', requiredRank: 4 },
];
const ADVENTURE_B_QUESTS = [
    { questKey: 'adv_b_daily_226', type: 'daily', itemId: 226, qty: 10, price: 1000, npcId: 26, itemName: '幻紫蝴蝶印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_213', type: 'daily', itemId: 213, qty: 10, price: 1000, npcId: 13, itemName: '烈焰食人花印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_236', type: 'daily', itemId: 236, qty: 10, price: 1000, npcId: 36, itemName: '幻影豹印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_246', type: 'daily', itemId: 246, qty: 10, price: 1000, npcId: 46, itemName: '翡翠幼龍印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_248', type: 'daily', itemId: 248, qty: 10, price: 1100, npcId: 48, itemName: '冰霜之翼印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_234', type: 'daily', itemId: 234, qty: 10, price: 1100, npcId: 34, itemName: '劍齒虎印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_247', type: 'daily', itemId: 247, qty: 10, price: 1100, npcId: 47, itemName: '烈陽龍印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_240', type: 'daily', itemId: 240, qty: 10, price: 1100, npcId: 40, itemName: '智慧之猿印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_226', type: 'regular', itemId: 226, qty: 10, price: 500, npcId: 26, itemName: '幻紫蝴蝶印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_213', type: 'regular', itemId: 213, qty: 10, price: 500, npcId: 13, itemName: '烈焰食人花印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_236', type: 'regular', itemId: 236, qty: 10, price: 500, npcId: 36, itemName: '幻影豹印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_246', type: 'regular', itemId: 246, qty: 10, price: 500, npcId: 46, itemName: '翡翠幼龍印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_248', type: 'regular', itemId: 248, qty: 10, price: 550, npcId: 48, itemName: '冰霜之翼印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_234', type: 'regular', itemId: 234, qty: 10, price: 550, npcId: 34, itemName: '劍齒虎印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_247', type: 'regular', itemId: 247, qty: 10, price: 550, npcId: 47, itemName: '烈陽龍印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_240', type: 'regular', itemId: 240, qty: 10, price: 550, npcId: 40, itemName: '智慧之猿印記', requiredRank: 5 },
];
const ADVENTURE_A_QUESTS = [
    { questKey: 'adv_a_daily_212', type: 'daily', itemId: 212, qty: 10, price: 1200, npcId: 12, itemName: '枯木衛兵印記', requiredRank: 6 },
    { questKey: 'adv_a_daily_239', type: 'daily', itemId: 239, qty: 10, price: 1200, npcId: 39, itemName: '雷鳴金剛印記', requiredRank: 6 },
    { questKey: 'adv_a_daily_208', type: 'daily', itemId: 208, qty: 10, price: 1200, npcId: 8, itemName: '異教徒印記', requiredRank: 6 },
    { questKey: 'adv_a_daily_252', type: 'daily', itemId: 252, qty: 10, price: 1200, npcId: 52, itemName: '幻影狼印記', requiredRank: 6 },
    { questKey: 'adv_a_reg_212', type: 'regular', itemId: 212, qty: 10, price: 600, npcId: 12, itemName: '枯木衛兵印記', requiredRank: 6 },
    { questKey: 'adv_a_reg_239', type: 'regular', itemId: 239, qty: 10, price: 600, npcId: 39, itemName: '雷鳴金剛印記', requiredRank: 6 },
    { questKey: 'adv_a_reg_208', type: 'regular', itemId: 208, qty: 10, price: 600, npcId: 8, itemName: '異教徒印記', requiredRank: 6 },
    { questKey: 'adv_a_reg_252', type: 'regular', itemId: 252, qty: 10, price: 600, npcId: 52, itemName: '幻影狼印記', requiredRank: 6 },
];
const ADVENTURE_QUEST_TIERS = [ADVENTURE_A_QUESTS, ADVENTURE_B_QUESTS, ADVENTURE_C_QUESTS, ADVENTURE_D_QUESTS, ADVENTURE_E_QUESTS, ADVENTURE_F_QUESTS];
const ADVENTURE_ALL_QUESTS = ADVENTURE_QUEST_TIERS.flat();
const ADVENTURE_QUEST_KEYS = new Set(ADVENTURE_ALL_QUESTS.map((q) => q.questKey));

function computeAdvRank(reputation, isAdventurer) {
    if (!isAdventurer) return { rank: 0, label: '', rankLabel: '' };
    const rep = Math.max(0, Number(reputation) || 0);
    let rank = 1;
    for (let i = ADVENTURE_RANK_THRESHOLDS.length - 1; i >= 0; i--) {
        if (rep >= ADVENTURE_RANK_THRESHOLDS[i]) {
            rank = i + 1;
            break;
        }
    }
    const letter = ADVENTURE_RANK_LABELS[rank - 1] || 'F';
    return { rank, label: letter, rankLabel: `${letter}級冒險家` };
}

function getAdvTitleLabelFromUser(user) {
    if (!user) return '';
    const isAdv = user.is_adventurer === 1 || user.is_adventurer === true;
    const show = user.show_adv_title !== 0 && user.show_adv_title !== false;
    if (!isAdv || !show) return '';
    return computeAdvRank(user.reputation || 0, true).rankLabel;
}

function findAdventureQuest(questKey) {
    return ADVENTURE_ALL_QUESTS.find((q) => q.questKey === questKey) || null;
}

function sortTierGroup(group, advRank) {
    return [...group].sort((a, b) => {
        const ra = a.requiredRank || 1;
        const rb = b.requiredRank || 1;
        const aUnlocked = advRank >= ra;
        const bUnlocked = advRank >= rb;
        if (aUnlocked !== bUnlocked) return aUnlocked ? -1 : 1;
        return rb - ra;
    });
}

function hashSeed(str) {
    let h = 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
        h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    }
    return Math.abs(h) || 1;
}

function seededShuffle(array, seed) {
    const arr = [...array];
    let state = hashSeed(seed);
    for (let i = arr.length - 1; i > 0; i--) {
        state = (state * 16807) % 2147483647;
        const j = state % (i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function sortAdventureQuestsForDisplay(quests, advRank, shuffleSeed = '') {
    const daily = quests.filter((q) => q.type === 'daily');
    const regular = quests.filter((q) => q.type === 'regular');
    const shuffledRegular = shuffleSeed
        ? seededShuffle(regular, `${shuffleSeed}_regular`)
        : regular;
    return [
        ...sortTierGroup(daily, advRank),
        ...shuffledRegular,
    ];
}

async function countBagItemQty(all, username, itemId) {
    const rows = await all(
        'SELECT quantity FROM Player_Inventory WHERE username = ? AND item_id = ? AND slot_id >= 0 AND slot_id <= 19',
        [username, itemId]
    );
    let total = 0;
    rows.forEach((r) => { total += bagStackQty(r); });
    return total;
}

async function lockBagItemRows(all, username, itemId) {
    await all(
        'SELECT instance_id FROM Player_Inventory WHERE username = ? AND item_id = ? AND slot_id >= 0 AND slot_id <= 19 FOR UPDATE',
        [username, itemId]
    );
}

async function deductBagItemsQty(all, run, username, itemId, qty, itemLabel) {
    let remaining = qty;
    while (remaining > 0) {
        const row = await findBagStack(all, username, itemId);
        if (!row) {
            return { success: false, message: `${itemLabel || '物品'}數量不足（需要 ${qty} 個）` };
        }
        const have = bagStackQty(row);
        const take = Math.min(have, remaining);
        const instId = row.instance_id;
        if (have <= take) {
            await run('DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?', [instId, username]);
        } else {
            await run(
                'UPDATE Player_Inventory SET quantity = quantity - ? WHERE instance_id = ? AND username = ?',
                [take, instId, username]
            );
        }
        remaining -= take;
    }
    return { success: true, quantity: qty };
}

function getDailyPeriodKey(now = new Date()) {
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    const local = new Date(utcMs + QUEST_TZ_OFFSET_MIN * 60000);
    let y = local.getFullYear();
    let m = local.getMonth();
    let d = local.getDate();
    if (local.getHours() < DAILY_RESET_HOUR) {
        const prev = new Date(local);
        prev.setDate(prev.getDate() - 1);
        y = prev.getFullYear();
        m = prev.getMonth();
        d = prev.getDate();
    }
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function bagStackQty(row) {
    if (row?.quantity == null || row.quantity === '') return 1;
    const q = Number(row.quantity);
    return Number.isFinite(q) ? Math.max(0, Math.floor(q)) : 0;
}

async function findBagStack(all, username, itemId) {
    const rows = await all(
        'SELECT * FROM Player_Inventory WHERE username = ? AND item_id = ? AND slot_id >= 0 AND slot_id <= 19 ORDER BY slot_id ASC',
        [username, itemId]
    );
    return rows.find((r) => bagStackQty(r) > 0) || null;
}

async function deductBagItem(all, run, username, itemId, qty = 1) {
    const row = await findBagStack(all, username, itemId);
    if (!row) return { success: false, message: '背包沒有摩拉村井水' };
    const have = bagStackQty(row);
    if (have < qty) return { success: false, message: '井水數量不足' };
    const instId = row.instance_id;
    if (have <= qty) {
        await run('DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?', [instId, username]);
    } else {
        await run(
            'UPDATE Player_Inventory SET quantity = quantity - ? WHERE instance_id = ? AND username = ?',
            [qty, instId, username]
        );
    }
    return { success: true, instanceId: instId, quantity: qty };
}

function getItemSellPrice(itemId, invRow = null) {
    const id = parseInt(itemId, 10);
    if (AccessoryStats.isAccessoryLootId(id)) {
        const level = Number(invRow?.acc_level) || 1;
        return AccessoryStats.computeAccessorySellPrice(id, level);
    }
    const meta = ITEM_STACK_META[id];
    if (meta?.price != null) return meta.price;
    const db = loadItemDatabase();
    const fromDb = db[String(id)]?.price ?? db[id]?.price;
    if (fromDb != null) return fromDb;
    return null;
}

async function findEmptyBagSlot(all, username) {
    const invRows = await all('SELECT slot_id FROM Player_Inventory WHERE username = ?', [username]);
    const used = new Set(invRows.map(r => Number(r.slot_id)));
    for (let s = 0; s < 20; s++) {
        if (!used.has(s)) return s;
    }
    return null;
}

async function countEmptyBagSlots(all, username) {
    const invRows = await all('SELECT slot_id FROM Player_Inventory WHERE username = ?', [username]);
    const used = new Set(invRows.map(r => Number(r.slot_id)));
    let empty = 0;
    for (let s = 0; s < 20; s++) {
        if (!used.has(s)) empty++;
    }
    return empty;
}

async function countPlayerPets(all, charId) {
    const rows = await all(
        'SELECT COUNT(*) AS cnt FROM Player_Pets WHERE owner_id = ? AND COALESCE(in_bank, 0) = 0',
        [charId]
    );
    return Number(rows[0]?.cnt) || 0;
}

function evaluateVillageChiefClaim(petCount, emptyBagSlots, completed) {
    if (completed) return { canClaim: false, reason: null };
    const petFull = petCount >= VILLAGE_CHIEF_MAX_PETS;
    const bagFull = emptyBagSlots < VILLAGE_CHIEF_REQUIRED_BAG;
    if (petFull && bagFull) return { canClaim: false, reason: 'both_full' };
    if (petFull) return { canClaim: false, reason: 'pet_full' };
    if (bagFull) return { canClaim: false, reason: 'bag_full' };
    return { canClaim: true, reason: null };
}

async function grantShopItem(username, itemId, qty, tx) {
    const { all, run } = tx;
    const meta = getItemStackMeta(itemId);
    const maxStack = meta.maxStack || 99;
    let remaining = Math.max(1, qty || 1);
    let grantedQty = 0;

    if (meta.stackable !== false) {
        const invRows = await all('SELECT * FROM Player_Inventory WHERE username = ? ORDER BY slot_id ASC', [username]);
        const existing = invRows.find(r =>
            Number(r.item_id) === Number(itemId) && Number(r.quantity) < maxStack
        );
        if (existing && remaining > 0) {
            const add = Math.min(remaining, maxStack - Number(existing.quantity));
            await run('UPDATE Player_Inventory SET quantity = COALESCE(quantity, 0) + ? WHERE instance_id = ?', [add, existing.instance_id]);
            remaining -= add;
            grantedQty += add;
        }
        while (remaining > 0) {
            const slot = await findEmptyBagSlot(all, username);
            if (slot == null) throw new Error('背包已滿');
            const stackQty = Math.min(remaining, maxStack);
            await run(
                'INSERT INTO Player_Inventory (username, item_id, slot_id, quantity) VALUES (?, ?, ?, ?)',
                [username, itemId, slot, stackQty]
            );
            remaining -= stackQty;
            grantedQty += stackQty;
        }
        return { itemId, qty: grantedQty };
    }

    for (let i = 0; i < remaining; i++) {
        const slot = await findEmptyBagSlot(all, username);
        if (slot == null) throw new Error('背包已滿');
        const itemDef = getItemDef(itemId);
        const weaponMeta = WEAPON_ITEM_META[itemId];
        const maxDur = itemDef?.durability ?? weaponMeta?.durability ?? (itemId === 2 ? 120 : 100);
        let cols = { atk: 0, def: 0, ext_mag: 0, ext_str: 0, ext_tgh: 0, ext_agi: 0, ext_vit: 0 };
        const statsRange = itemDef?.statsRange ?? weaponMeta?.statsRange;
        if (statsRange) {
            cols = statsToDbColumns(rollWeaponStats(statsRange));
        }
        await run(
            'INSERT INTO Player_Inventory (username, item_id, slot_id, quantity, current_dur, max_dur, atk, def, ext_mag, ext_str, ext_tgh, ext_agi, ext_vit) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [username, itemId, slot, maxDur, maxDur, cols.atk, cols.def, cols.ext_mag, cols.ext_str, cols.ext_tgh, cols.ext_agi, cols.ext_vit]
        );
        grantedQty++;
    }
    return { itemId, qty: grantedQty };
}

async function grantTutorialRing(username, tx) {
    const { all, run } = tx;
    const slot = await findEmptyBagSlot(all, username);
    if (slot == null) throw new Error('背包已滿');
    const db = loadItemDatabase();
    const meta = db[String(TUTORIAL_RING_ITEM)] || db[TUTORIAL_RING_ITEM];
    const maxDur = meta?.durability ?? 20;
    const cols = statsToDbColumns(meta?.stats);
    await run(
        'INSERT INTO Player_Inventory (username, item_id, slot_id, quantity, current_dur, max_dur, atk, def, ext_mag, ext_str, ext_tgh, ext_agi, ext_vit) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [username, TUTORIAL_RING_ITEM, slot, maxDur, maxDur, cols.atk, cols.def, cols.ext_mag, cols.ext_str, cols.ext_tgh, cols.ext_agi, cols.ext_vit]
    );
    return { itemId: TUTORIAL_RING_ITEM, slotId: slot };
}

async function grantCraftedWeapon(username, itemId, creatorName, skillLv, weaponTier, tx) {
    const { all, run } = tx;
    const db = loadItemDatabase();
    const meta = db[String(itemId)] || db[itemId];
    if (!meta || meta.type !== 'weapon') throw new Error('無效的武器產出');
    const slot = await findEmptyBagSlot(all, username);
    if (slot == null) throw new Error('背包已滿');
    const maxDur = meta.durability ?? 100;
    let cols = { atk: 0, def: 0, ext_mag: 0, ext_str: 0, ext_tgh: 0, ext_agi: 0 };
    if (meta.statsRange) {
        cols = statsToDbColumns(rollCraftWeaponStats(meta.statsRange, skillLv, weaponTier));
    }
    const creator = creatorName && String(creatorName).trim() ? String(creatorName).trim() : 'System';
    const ins = await run(
        `INSERT INTO Player_Inventory (username, item_id, slot_id, quantity, current_dur, max_dur, atk, def, ext_mag, ext_str, ext_tgh, ext_agi, creator_name)
         VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [username, itemId, slot, maxDur, maxDur, cols.atk, cols.def, cols.ext_mag, cols.ext_str, cols.ext_tgh, cols.ext_agi, creator]
    );
    return {
        instanceId: ins.lastID,
        slotId: slot,
        itemId,
        stats: {
            atk: cols.atk, def: cols.def, hit: cols.ext_mag, crit: cols.ext_str, ctr: cols.ext_tgh, agi: cols.ext_agi,
        },
        creatorName: creator,
        name: meta.name || getItemDisplayName(itemId),
        iconID: meta.iconID ?? getItemDisplayIconId(itemId),
    };
}

async function grantCraftedArmor(username, itemId, creatorName, skillLv, armorTier, tx) {
    const { all, run } = tx;
    const db = loadItemDatabase();
    const meta = db[String(itemId)] || db[itemId];
    if (!meta || meta.type !== 'armor') throw new Error('無效的防具產出');
    const slot = await findEmptyBagSlot(all, username);
    if (slot == null) throw new Error('背包已滿');
    const maxDur = meta.durability ?? 100;
    let cols = { atk: 0, def: 0, ext_mag: 0, ext_str: 0, ext_tgh: 0, ext_agi: 0, ext_vit: 0 };
    if (meta.statsRange) {
        cols = statsToDbColumns(rollCraftWeaponStats(meta.statsRange, skillLv, armorTier));
    }
    const creator = creatorName && String(creatorName).trim() ? String(creatorName).trim() : 'System';
    const ins = await run(
        `INSERT INTO Player_Inventory (username, item_id, slot_id, quantity, current_dur, max_dur, atk, def, ext_mag, ext_str, ext_tgh, ext_agi, ext_vit, creator_name)
         VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [username, itemId, slot, maxDur, maxDur, cols.atk, cols.def, cols.ext_mag, cols.ext_str, cols.ext_tgh, cols.ext_agi, cols.ext_vit, creator]
    );
    return {
        instanceId: ins.lastID,
        slotId: slot,
        itemId,
        stats: {
            def: cols.def,
            evade: cols.ext_vit,
            agi: cols.ext_agi,
            hp: cols.ext_tgh,
            mp: cols.ext_mag,
        },
        creatorName: creator,
        name: meta.name || getItemDisplayName(itemId),
        iconID: meta.iconID ?? getItemDisplayIconId(itemId),
    };
}

function recipeTotalsMatch(recipe, materials) {
    const required = {};
    for (const m of recipe.materials) {
        required[m.itemId] = (required[m.itemId] || 0) + m.qty;
    }
    const provided = {};
    for (const m of materials) {
        const id = parseInt(m.itemId, 10);
        const qty = parseInt(m.qty, 10);
        if (!id || qty <= 0) return false;
        provided[id] = (provided[id] || 0) + qty;
    }
    const reqKeys = Object.keys(required);
    if (reqKeys.length !== Object.keys(provided).length) return false;
    return reqKeys.every((k) => provided[Number(k)] === required[k]);
}

async function consumeCraftMaterials(all, run, username, materials) {
    for (const m of materials) {
        const instanceId = parseInt(m.instanceId, 10);
        const itemId = parseInt(m.itemId, 10);
        const qty = parseInt(m.qty, 10);
        if (!instanceId || !itemId || qty <= 0) {
            return { success: false, message: '材料資料無效' };
        }
        const rows = await all(
            'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ? FOR UPDATE',
            [instanceId, username]
        );
        if (!rows.length) return { success: false, message: '找不到材料' };
        const row = rows[0];
        if (Number(row.item_id) !== itemId) return { success: false, message: '材料種類不符' };
        const slotId = Number(row.slot_id);
        if (slotId < 0 || slotId > 19) return { success: false, message: '材料必須在背包內' };
        const have = bagStackQty(row);
        if (have < qty) return { success: false, message: '材料數量不足' };
        if (have <= qty) {
            await run('DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?', [instanceId, username]);
        } else {
            await run(
                'UPDATE Player_Inventory SET quantity = quantity - ? WHERE instance_id = ? AND username = ?',
                [qty, instanceId, username]
            );
        }
    }
    return { success: true };
}

function mergeLootGrants(grantMap, drops) {
    for (const d of drops) {
        grantMap[d.itemId] = (grantMap[d.itemId] || 0) + (d.qty ?? 1);
    }
}

function formatLootGranted(grantMap) {
    return Object.entries(grantMap).map(([itemId, qty]) => {
        const id = parseInt(itemId, 10);
        const def = getItemDef(id) || {};
        const entry = {
            itemId: id,
            qty,
            name: getItemDisplayName(id),
            iconID: getItemDisplayIconId(id),
        };
        if (def.iconPath) entry.iconPath = def.iconPath;
        return entry;
    });
}

function splitLootGrants(grants) {
    const stackable = [];
    const accessories = [];
    for (const g of grants || []) {
        if (!g?.itemId || g.qty <= 0) continue;
        if (AccessoryStats.isAccessoryLootId(g.itemId)) {
            for (let i = 0; i < g.qty; i++) accessories.push(g.itemId);
        } else {
            stackable.push(g);
        }
    }
    return { stackable, accessories };
}

async function grantAccessoryInstance(username, rawItemId, floor, tx) {
    const { all, run } = tx;
    const slot = await findEmptyBagSlot(all, username);
    if (slot == null) {
        console.warn('[grantAccessoryInstance] inventory full:', username);
        return null;
    }
    const clampedId = AccessoryStats.clampAccessoryItemId(rawItemId, floor);
    const level = AccessoryStats.rollAccessoryLevel(floor);
    const quality = AccessoryStats.getQualityIndexById(clampedId);
    const stats = AccessoryStats.computeAccessoryStatsForItem(clampedId, level);
    const cols = AccessoryStats.accessoryStatsToDbColumns(stats, quality, level);
    const itemDef = getItemDef(clampedId);
    const maxDur = itemDef?.durability ?? 80;
    const ins = await run(
        `INSERT INTO Player_Inventory (
            username, item_id, slot_id, quantity, current_dur, max_dur,
            atk, def, ext_mag, ext_str, ext_tgh, ext_agi, ext_vit,
            acc_quality, acc_level, crit_rate, crit_dmg, hit_rate, evade_rate, ctr_rate, hp_regen,
            bon_vit, bon_str, bon_tgh, bon_agi, bon_mag
         ) VALUES (?, ?, ?, 1, ?, ?, 0, 0, 0, 0, 0, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            username, clampedId, slot, maxDur, maxDur,
            cols.acc_quality, cols.acc_level, cols.crit_rate, cols.crit_dmg,
            cols.hit_rate, cols.evade_rate, cols.ctr_rate, cols.hp_regen,
            cols.bon_vit, cols.bon_str, cols.bon_tgh, cols.bon_agi, cols.bon_mag,
        ]
    );
    return {
        itemId: clampedId,
        qty: 1,
        name: AccessoryStats.accessoryDisplayName(clampedId, level),
        iconID: itemDef?.iconID ?? 74,
        iconPath: itemDef?.iconPath || AccessoryStats.accessoryIconPathForId(clampedId),
        accLevel: level,
        accQuality: quality,
        instanceId: ins.lastID,
        slotId: slot,
    };
}

async function grantBattleLoot(username, grants, floor, tx) {
    const { stackable, accessories } = splitLootGrants(grants);
    let lootGranted = [];
    if (stackable.length) {
        lootGranted = await grantStackableItems(username, stackable, tx);
    }
    for (const itemId of accessories) {
        const granted = await grantAccessoryInstance(username, itemId, floor, tx);
        if (granted) lootGranted.push(granted);
    }
    return lootGranted;
}

async function grantStackableItems(username, grants, tx) {
    if (!grants?.length) return [];
    const { all, run } = tx;
    const invRows = await all('SELECT * FROM Player_Inventory WHERE username = ? ORDER BY slot_id ASC', [username]);
    const usedSlots = new Set(invRows.map(r => Number(r.slot_id)));
    const grantedMap = {};

    for (const { itemId, qty } of grants) {
        if (!itemId || qty <= 0) continue;
        const meta = getItemStackMeta(itemId);
        const maxStack = meta.maxStack || 99;
        let remaining = qty;

        const existing = invRows.find(r =>
            Number(r.item_id) === Number(itemId) && Number(r.quantity) < maxStack
        );
        if (existing && remaining > 0) {
            const add = Math.min(remaining, maxStack - Number(existing.quantity));
            await run(
                'UPDATE Player_Inventory SET quantity = COALESCE(quantity, 0) + ? WHERE instance_id = ?',
                [add, existing.instance_id]
            );
            existing.quantity = Number(existing.quantity) + add;
            remaining -= add;
            grantedMap[itemId] = (grantedMap[itemId] || 0) + add;
        }

        while (remaining > 0) {
            let slot = null;
            for (let s = 0; s < 20; s++) {
                if (!usedSlots.has(s)) { slot = s; break; }
            }
            if (slot == null) {
                console.warn('[grantStackableItems] inventory full:', username);
                break;
            }
            const stackQty = Math.min(remaining, maxStack);
            const ins = await run(
                'INSERT INTO Player_Inventory (username, item_id, slot_id, quantity) VALUES (?, ?, ?, ?)',
                [username, itemId, slot, stackQty]
            );
            invRows.push({ instance_id: ins.lastID, item_id: itemId, slot_id: slot, quantity: stackQty });
            usedSlots.add(slot);
            remaining -= stackQty;
            grantedMap[itemId] = (grantedMap[itemId] || 0) + stackQty;
        }
        if (remaining > 0) {
            grantedMap.__shortfall = grantedMap.__shortfall || {};
            grantedMap.__shortfall[itemId] = (grantedMap.__shortfall[itemId] || 0) + remaining;
        }
    }
    const shortfall = grantedMap.__shortfall || null;
    delete grantedMap.__shortfall;
    const items = formatLootGranted(grantedMap);
    items.shortfall = shortfall;
    return items;
}

async function clampOverstackedInventory(username, tx) {
    const all = tx?.all || dbAll;
    const run = tx?.run || dbRun;
    const invRows = await all(
        'SELECT * FROM Player_Inventory WHERE username = ? AND slot_id >= 0 AND slot_id <= 19 ORDER BY slot_id ASC',
        [username]
    );
    let fixed = false;
    for (const row of invRows) {
        const itemId = Number(row.item_id);
        const meta = getItemStackMeta(itemId);
        if (meta.stackable === false) continue;
        const maxStack = meta.maxStack || 99;
        const qty = Number(row.quantity) || 1;
        if (qty <= maxStack) continue;
        fixed = true;
        const overflow = qty - maxStack;
        console.warn(`[clampOverstackedInventory] ${username} item ${itemId} qty ${qty} > max ${maxStack}, splitting ${overflow}`);
        await run('UPDATE Player_Inventory SET quantity = ? WHERE instance_id = ?', [maxStack, row.instance_id]);
        if (overflow > 0) {
            await grantStackableItems(username, [{ itemId, qty: overflow }], { all, run });
        }
    }
    return fixed;
}

/** Floor-guard bosses: guaranteed dungeon pass even if MonsterDB roll misses */
const BOSS_GUARANTEED_PASS = {
    boss_001: 8,
    boss_002: 9,
    boss_003: 10,
    boss_004: 11,
    boss_005: 12,
    boss_006: 13,
};

function resolveBaseBossKey(monsterKey) {
    const key = String(monsterKey || '');
    if (BOSS_GUARANTEED_PASS[key]) return key;
    const base = key.replace(/_\d{2}$/, '');
    return BOSS_GUARANTEED_PASS[base] ? base : key;
}

function ensureBossPassGrant(grantMap, monsterKey) {
    const bossKey = resolveBaseBossKey(monsterKey);
    const passId = BOSS_GUARANTEED_PASS[bossKey];
    if (!passId) return;
    if (!grantMap[passId]) grantMap[passId] = 1;
}

function skillUsesToCounts(skillUses) {
    const counts = {};
    for (const entry of skillUses || []) {
        if (!entry?.skillKey) continue;
        counts[entry.skillKey] = Math.max(0, Number(entry.count) || 0);
    }
    return counts;
}

function sumSoloKillExpFromPayload(kills, killer, fighterLevel, be) {
    if (!Array.isArray(kills) || !kills.length || !be?.calcKillExpForFighter) return 0;
    let total = 0;
    for (const k of kills) {
        if (!k?.monsterKey) continue;
        if (killer === 'hero' && k.killer !== 'hero') continue;
        if (killer === 'pet' && k.killer !== 'pet') continue;
        const mLv = Math.max(1, Math.floor(Number(k.victimLevel) || 1));
        total += be.calcKillExpForFighter(fighterLevel, mLv);
    }
    return total;
}

function sumSoloTotalKillExpFromPayload(kills, fighterLevel, be) {
    if (!Array.isArray(kills) || !kills.length || !be?.calcKillExpForFighter) return 0;
    let total = 0;
    for (const k of kills) {
        if (!k?.monsterKey) continue;
        const mLv = Math.max(1, Math.floor(Number(k.victimLevel) || 1));
        total += be.calcKillExpForFighter(fighterLevel, mLv);
    }
    return total;
}

function computeSoloHeroExp({ win, fled, level, kills, skillUses, be }) {
    if (fled || !win) return { heroExp: 0, killExp: 0, healCharExp: 0, partyBonusExp: 0 };
    const skillCounts = skillUsesToCounts(skillUses);
    const healCharExp = typeof be.computeHealCharExpFromUses === 'function'
        ? be.computeHealCharExpFromUses(level, skillCounts)
        : 0;
    const killExp = sumSoloKillExpFromPayload(kills, 'hero', level, be);
    const totalBattleKillExp = sumSoloTotalKillExpFromPayload(kills, level, be);
    const partyBonusExp = typeof be.calcPartyBonusExp === 'function'
        ? be.calcPartyBonusExp(totalBattleKillExp, 1)
        : 0;
    return {
        heroExp: killExp + healCharExp + partyBonusExp,
        killExp,
        healCharExp,
        partyBonusExp,
    };
}

function computeSoloPetExp({ win, fled, petLevel, kills, battleKills, be }) {
    if (fled || !win) return { baseExp: 0, killExp: 0, partyBonusExp: 0 };
    const killSource = Array.isArray(kills) && kills.length ? kills : battleKills;
    const battleSource = Array.isArray(battleKills) && battleKills.length ? battleKills : kills;
    const killExp = sumSoloKillExpFromPayload(killSource, 'pet', petLevel, be);
    const totalBattleKillExp = sumSoloTotalKillExpFromPayload(battleSource, petLevel, be);
    const partyBonusExp = typeof be.calcPartyBonusExp === 'function'
        ? be.calcPartyBonusExp(totalBattleKillExp, 1)
        : 0;
    return { baseExp: killExp + partyBonusExp, killExp, partyBonusExp };
}

function buildSoloLootGrantList(kills, monsterDb, be) {
    const grantMap = {};
    for (const k of kills || []) {
        if (!k?.monsterKey) continue;
        mergeLootGrants(grantMap, be.rollMonsterDrops(k.monsterKey, monsterDb));
        ensureBossPassGrant(grantMap, k.monsterKey);
    }
    return Object.entries(grantMap).map(([itemId, qty]) => ({ itemId: parseInt(itemId, 10), qty }));
}

function buildPartyLootByUsername(session, monsterDb, be) {
    const byUsername = new Map();
    for (const k of session.kills || []) {
        const victim = session.unitState?.find(u => u.unitId === k.victimUnitId);
        const killer = session.unitState?.find(u => u.unitId === k.killerUnitId);
        const monsterKey = victim?.monsterKey || k.monsterKey;
        if (!monsterKey || !killer?.ownerSocketId) continue;
        const partyMeta = session.partyUnits?.find(p => p.socketId === killer.ownerSocketId);
        const username = partyMeta?.username;
        if (!username) continue;
        const grantMap = byUsername.get(username) || {};
        mergeLootGrants(grantMap, be.rollMonsterDrops(monsterKey, monsterDb));
        ensureBossPassGrant(grantMap, monsterKey);
        byUsername.set(username, grantMap);
    }
    return byUsername;
}

function petHpDeployable(hp) {
    return Number(hp) > 0;
}

function normalizePetScale(rawScale, fallback = 1) {
    const parsed = Number(rawScale);
    const base = Number.isFinite(parsed) ? parsed : Number(fallback);
    const safeBase = Number.isFinite(base) ? base : 1;
    return Math.max(0.3, Math.min(2.5, Number(safeBase.toFixed(2))));
}

function rollPetSpawnScale(min = 0.8, max = 2.2) {
    const raw = min + Math.random() * (max - min);
    return normalizePetScale(raw, 1);
}

function randomEnemyRenderScale() {
    return normalizePetScale(0.8 + Math.random() * 1.4, 1);
}

async function autoRestPetIfDead(petId, charId, hp, run) {
    if (!petId || !charId || petHpDeployable(hp)) return false;
    await run('UPDATE Player_Pets SET is_active = 0 WHERE pet_id = ? AND owner_id = ?', [petId, charId]);
    return true;
}

function formatActivePet(petRow, { persistMissingAi = false } = {}) {
    if (!petRow) return null;
    let commands = [];
    try {
        if (!petRow.ai_commands || petRow.ai_commands === '[]' || petRow.ai_commands === '') {
            commands = generateAndShuffleAICommands();
            if (persistMissingAi) {
                dbRun('UPDATE Player_Pets SET ai_commands = ? WHERE pet_id = ?', [JSON.stringify(commands), petRow.pet_id])
                    .catch(err => console.error('[formatActivePet] ai_commands update failed:', err.message));
            }
        } else {
            commands = parseJsonField(petRow.ai_commands, []);
            if (!Array.isArray(commands)) throw new Error('ai_commands not array');
        }
    } catch {
        commands = generateAndShuffleAICommands();
    }
    const monsterBase = MonsterDB[petRow.monster_id] || {};
    const petName = petRow.pet_name || monsterBase.name || `魔物(${petRow.monster_id})`;
    return {
        pet_id: petRow.pet_id,
        monster_id: petRow.monster_id,
        name: petName,
        pet_name: petName,
        scale: normalizePetScale(petRow.scale, 1),
        level: petRow.level,
        hp: petRow.hp,
        mp: petRow.mp,
        exp: petRow.exp,
        bp: parseJsonField(petRow.bp, {}),
        skin: petRow.skin ?? null,
        monster_attrs: parseJsonField(petRow.monster_attrs_json, null),
        skills: parseJsonField(petRow.skills_json, null),
        captured_level: Number(petRow.captured_level || petRow.level || 1),
        captured_hp: petRow.captured_hp != null ? Number(petRow.captured_hp) : null,
        captured_mp: petRow.captured_mp != null ? Number(petRow.captured_mp) : null,
        captured_at: petRow.captured_at || null,
        ai_commands: commands,
    };
}

// 🐬 檢查 MariaDB 連線狀態
async function initializeDatabase() {
    try {
        await dbPromise.query("SELECT 1");
        await dbPromise.query(`
            CREATE TABLE IF NOT EXISTS Player_Daily_Quests (
                id INT NOT NULL AUTO_INCREMENT,
                char_id INT NOT NULL,
                quest_key VARCHAR(64) NOT NULL,
                period_key VARCHAR(16) NOT NULL,
                completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                UNIQUE KEY uq_char_quest_period (char_id, quest_key, period_key),
                KEY idx_char_period (char_id, period_key)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        await dbPromise.query(`
            CREATE TABLE IF NOT EXISTS Weapon_Consignments (
                id INT NOT NULL AUTO_INCREMENT,
                seller_username VARCHAR(64) NOT NULL,
                seller_char_name VARCHAR(64) NOT NULL,
                shop_type VARCHAR(16) NOT NULL DEFAULT 'weapon',
                item_id INT NOT NULL,
                quantity INT NOT NULL DEFAULT 1,
                current_dur INT DEFAULT NULL,
                max_dur INT DEFAULT NULL,
                atk INT DEFAULT 0,
                def INT DEFAULT 0,
                ext_mag INT DEFAULT 0,
                ext_str INT DEFAULT 0,
                ext_tgh INT DEFAULT 0,
                ext_agi INT DEFAULT 0,
                ext_vit INT DEFAULT 0,
                creator_name VARCHAR(64) DEFAULT NULL,
                price INT NOT NULL,
                fee_paid INT NOT NULL,
                status ENUM('active','sold','reclaimed','claimed') NOT NULL DEFAULT 'active',
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                expires_at DATETIME NOT NULL,
                sold_at DATETIME DEFAULT NULL,
                PRIMARY KEY (id),
                KEY idx_status_expires (status, expires_at),
                KEY idx_seller_status (seller_username, status)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        await dbPromise.query(
            `ALTER TABLE Weapon_Consignments ADD COLUMN IF NOT EXISTS shop_type VARCHAR(16) NOT NULL DEFAULT 'weapon'`
        );
        await dbPromise.query(
            `ALTER TABLE Weapon_Consignments ADD INDEX IF NOT EXISTS idx_shop_status_expires (shop_type, status, expires_at)`
        );
        await dbPromise.query(`ALTER TABLE Player_Skills ADD INDEX IF NOT EXISTS idx_char_skill (char_id, skill_id)`);
await dbPromise.query(`ALTER TABLE Player_Inventory ADD INDEX IF NOT EXISTS idx_user_slot (username, slot_id)`);
await dbPromise.query(`ALTER TABLE Player_Inventory ADD INDEX IF NOT EXISTS idx_user_item (username, item_id)`);
        const ACC_INV_COLS = [
            ['acc_quality', 'TINYINT DEFAULT 0'],
            ['acc_level', 'TINYINT DEFAULT 1'],
            ['crit_rate', 'INT DEFAULT 0'],
            ['crit_dmg', 'INT DEFAULT 0'],
            ['hit_rate', 'INT DEFAULT 0'],
            ['evade_rate', 'INT DEFAULT 0'],
            ['ctr_rate', 'INT DEFAULT 0'],
            ['hp_regen', 'INT DEFAULT 0'],
            ['bon_vit', 'INT DEFAULT 0'],
            ['bon_str', 'INT DEFAULT 0'],
            ['bon_tgh', 'INT DEFAULT 0'],
            ['bon_agi', 'INT DEFAULT 0'],
            ['bon_mag', 'INT DEFAULT 0'],
        ];
        for (const [col, def] of ACC_INV_COLS) {
            try {
                await dbPromise.query(`ALTER TABLE Player_Inventory ADD COLUMN ${col} ${def}`);
            } catch (err) {
                if (err.code !== 'ER_DUP_FIELDNAME') throw err;
            }
        }
        // Backfill：舊飾物 row 可能 acc_level/acc_quality 為 NULL。MySQL 加欄時 default
        // 唔一定 backfill 到現有 row。確保 901-930 嘅飾物有合理 default，避免 client 顯示成 LV 1 / LV ?。
        try {
            await dbPromise.query(
                `UPDATE Player_Inventory SET acc_level = 1 WHERE item_id BETWEEN 901 AND 930 AND (acc_level IS NULL OR acc_level < 1 OR acc_level > 10)`
            );
            await dbPromise.query(
                `UPDATE Player_Inventory SET acc_quality = 0 WHERE item_id BETWEEN 901 AND 930 AND acc_quality IS NULL`
            );
        } catch (err) {
            console.warn('[acc-inv backfill]', err.message);
        }
        await dbPromise.query(`ALTER TABLE Player_Pets ADD COLUMN IF NOT EXISTS scale DECIMAL(3,2) NOT NULL DEFAULT 1.00`);
        await dbPromise.query(`ALTER TABLE Player_Pets ADD COLUMN IF NOT EXISTS skin VARCHAR(64) DEFAULT NULL`);
        await dbPromise.query(`ALTER TABLE Player_Pets ADD COLUMN IF NOT EXISTS monster_attrs_json TEXT DEFAULT NULL`);
        await dbPromise.query(`ALTER TABLE Player_Pets ADD COLUMN IF NOT EXISTS skills_json TEXT DEFAULT NULL`);
        await dbPromise.query(`ALTER TABLE Player_Pets ADD COLUMN IF NOT EXISTS captured_level INT NOT NULL DEFAULT 1`);
        await dbPromise.query(`ALTER TABLE Player_Pets ADD COLUMN IF NOT EXISTS captured_hp INT DEFAULT NULL`);
        await dbPromise.query(`ALTER TABLE Player_Pets ADD COLUMN IF NOT EXISTS captured_mp INT DEFAULT NULL`);
        await dbPromise.query(`ALTER TABLE Player_Pets ADD COLUMN IF NOT EXISTS captured_at DATETIME DEFAULT NULL`);
        // ⚠️ 唔好再新增 max_hp／max_mp 欄位。
        //    寵物血／魔上限 100% 由 BP + 等級 + 體型 + 指令格精修 衍生（buildPetCombatFromPet），
        //    存落 DB 只會製造第二個真相來源，飄走就又變成「捉嗰刻寫 A、之後實算 B，
        //    醫院醫極都醫唔返」。要改上限就改 BP／等級／體型，三邊自然跟住變。
        await dbPromise.query(`ALTER TABLE Player_Pets ADD COLUMN IF NOT EXISTS in_bank TINYINT(1) NOT NULL DEFAULT 0`);
        await dbPromise.query(`ALTER TABLE Player_Pets ADD COLUMN IF NOT EXISTS bank_slot INT DEFAULT NULL`);
        try {
            await dbPromise.query(
                'ALTER TABLE users ADD COLUMN bank_unlocked tinyint(1) NOT NULL DEFAULT 0'
            );
        } catch (err) {
            if (err.code !== 'ER_DUP_FIELDNAME') throw err;
        }
        await dbPromise.query(`
            CREATE TABLE IF NOT EXISTS Player_Bank_Items (
                id INT NOT NULL AUTO_INCREMENT,
                username VARCHAR(64) NOT NULL,
                slot_id INT NOT NULL,
                item_id INT NOT NULL,
                quantity INT NOT NULL DEFAULT 1,
                current_dur INT DEFAULT NULL,
                max_dur INT DEFAULT NULL,
                atk INT DEFAULT 0,
                def INT DEFAULT 0,
                ext_mag INT DEFAULT 0,
                ext_str INT DEFAULT 0,
                ext_tgh INT DEFAULT 0,
                ext_agi INT DEFAULT 0,
                ext_vit INT DEFAULT 0,
                acc_level INT DEFAULT 1,
                acc_quality INT DEFAULT 0,
                creator_name VARCHAR(64) DEFAULT NULL,
                deposited_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                UNIQUE KEY uq_user_bank_slot (username, slot_id),
                KEY idx_bank_user (username)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        try {
            await dbPromise.query(
                `ALTER TABLE Player_Bank_Items ADD COLUMN IF NOT EXISTS acc_level INT DEFAULT 1`
            );
            await dbPromise.query(
                `ALTER TABLE Player_Bank_Items ADD COLUMN IF NOT EXISTS acc_quality INT DEFAULT 0`
            );
        } catch (err) {
            if (err.code !== 'ER_DUP_FIELDNAME') throw err;
        }
        await dbPromise.query(`
            CREATE TABLE IF NOT EXISTS Player_Commissions (
                id INT NOT NULL AUTO_INCREMENT,
                publisher_username VARCHAR(64) NOT NULL,
                publisher_char_name VARCHAR(64) NOT NULL,
                publisher_char_id INT NOT NULL,
                item_id INT NOT NULL,
                target_qty INT NOT NULL,
                filled_qty INT NOT NULL DEFAULT 0,
                unit_price INT NOT NULL,
                escrow_remaining INT NOT NULL,
                fee_paid INT NOT NULL,
                required_rank INT NOT NULL DEFAULT 0,
                status ENUM('active','filled','cancelled','expired','claimed') NOT NULL DEFAULT 'active',
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                expires_at DATETIME NOT NULL,
                PRIMARY KEY (id),
                KEY idx_pc_status_expires (status, expires_at),
                KEY idx_pc_publisher_status (publisher_username, status)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        await dbPromise.query(`
            CREATE TABLE IF NOT EXISTS Pet_Consignments (
                id INT NOT NULL AUTO_INCREMENT,
                seller_username VARCHAR(64) NOT NULL,
                seller_char_name VARCHAR(64) NOT NULL,
                seller_char_id INT NOT NULL,
                source_pet_id INT DEFAULT NULL,
                monster_id VARCHAR(64) NOT NULL,
                pet_name VARCHAR(64) DEFAULT NULL,
                creator_name VARCHAR(64) DEFAULT NULL,
                level INT NOT NULL DEFAULT 1,
                hp INT NOT NULL DEFAULT 1,
                mp INT NOT NULL DEFAULT 0,
                exp INT NOT NULL DEFAULT 0,
                bp TEXT DEFAULT NULL,
                ai_commands TEXT DEFAULT NULL,
                scale DECIMAL(3,2) NOT NULL DEFAULT 1.00,
                skin VARCHAR(64) DEFAULT NULL,
                monster_attrs_json TEXT DEFAULT NULL,
                skills_json TEXT DEFAULT NULL,
                captured_level INT DEFAULT NULL,
                captured_hp INT DEFAULT NULL,
                captured_mp INT DEFAULT NULL,
                captured_at DATETIME DEFAULT NULL,
                price INT NOT NULL,
                fee_paid INT NOT NULL,
                status ENUM('active','sold','reclaimed','claimed','expired') NOT NULL DEFAULT 'active',
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                expires_at DATETIME NOT NULL,
                sold_at DATETIME DEFAULT NULL,
                PRIMARY KEY (id),
                KEY idx_petc_status_expires (status, expires_at),
                KEY idx_petc_seller_status (seller_username, status)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log('--- 🐬 MariaDB Connected & Link OK ---');
        await ensureSkillSchema();
        await ensureSkillDefinitionsSeed();
    } catch (err) {
        console.error('❌ MariaDB 連線失敗！請檢查密碼或 phpMyAdmin 是否開啟:', err.message); 
        process.exit(1);
    }
}

const SKILL_SEED_DESCRIPTIONS = {
    ml_combo: '物理連擊',
    ml_power_slash: '單體高傷物理',
    ml_arrow_volley: '多箭散射',
    ml_qi_bullet: '遠程魔法',
    ml_fire_bolt: '火屬性魔法',
    ml_ice_bolt: '冰屬性魔法',
    ml_thunder_bolt: '雷屬性魔法',
    ml_recover: '回復任意目標 HP；150×技能Lv + 目標Lv×3；每次 +10 技能EXP、+自身Lv×2 人物EXP',
    life_appraise: '鑑定物品等級',
    life_meditate: '非戰鬥原地回復 MP，每 5 分鐘可用一次',
    life_dark_ritual: '原地遇敵（map004）',
    life_logging: 'map004 伐木採集（每次 -5 MP，+5 技能EXP）',
    life_mining: 'map004 挖礦採集（每次 -5 MP，+5 技能EXP）',
    life_threading: 'map004 採線採集（每次 -5 MP，+5 技能EXP）',
    life_fur_hunting: 'map004 獵皮採集（每次 -5 MP，+5 技能EXP）',
    life_craft_sword: '武器店鍛造劍類武器（木礦配方，+技能EXP）',
    life_craft_axe: '武器店鍛造斧類武器（木礦配方，+技能EXP）',
    life_craft_spear: '武器店鍛造槍類武器（木礦配方，+技能EXP）',
    life_craft_bow: '武器店鍛造弓類武器（木礦配方，+技能EXP）',
    life_craft_hp_potion: '道具店調配體力藥（印記配方，+技能EXP）',
    life_craft_mp_potion: '道具店調配魔力藥（印記配方，+技能EXP）',
    ml_v2_combo: 'V2 連擊：每段 70% 傷害，隨機多段',
    ml_v2_power_slash: 'V2 強力斬：高傷低命中',
    ml_v2_counter_stance: 'V2 反擊：反擊率+40%起，持續回合=技能Lv',
    ml_v2_flash_strike: 'V2 閃擊：先制閃避姿態+40%起，再對選定目標普攻',
    ml_v2_position_guard: 'V2 位置保護：擋友方攻擊並換位自身承受，2次起',
    ml_v2_mercy_strike: 'V2 手下留情：儲氣後普攻，致命一擊留 1 HP',
    ml_v2_magic_earth: 'V2 地屬性固定傷害',
    ml_v2_magic_water: 'V2 水屬性固定傷害',
    ml_v2_magic_fire: 'V2 火屬性固定傷害',
    ml_v2_magic_wind: 'V2 風/雷屬性固定傷害',
    ml_v2_group_magic_earth: 'V2 地屬性群體魔法：橫/直排最多3格',
    ml_v2_group_magic_water: 'V2 水屬性群體魔法：橫/直排最多3格',
    ml_v2_group_magic_fire: 'V2 火屬性群體魔法：橫/直排最多3格',
    ml_v2_group_magic_wind: 'V2 風/雷群體魔法：橫/直排最多3格',
    ml_v2_group_heal: 'V2 群體回復：110×技能Lv + 目標Lv×3；橫/直排最多3格',
    life_sword_mastery: '被動：攻擊 +20/LV；裝備劍類武器戰鬥練功',
    life_axe_mastery: '被動：攻擊 +20/LV；裝備斧類武器戰鬥練功',
    life_spear_mastery: '被動：攻擊 +20/LV；裝備槍類武器戰鬥練功',
    life_bow_mastery: '被動：攻擊 +20/LV；裝備弓類武器戰鬥練功',
    life_magic_mastery: '被動：MP上限 +150/LV',
    life_mp_recovery: '每5分鐘回復自身10%上限MP，每升Lv +4%',
    life_stamina_mastery: '被動：HP上限 +70/LV',
    life_armor_mastery: '被動：DEF +5/LV、HP上限 +30/LV；穿戴防具戰鬥練功',
};

async function ensureSkillSchema() {
    await dbPromise.query(`
        CREATE TABLE IF NOT EXISTS Skill_Definitions (
            skill_id int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
            skill_key varchar(64) NOT NULL,
            name varchar(64) NOT NULL,
            category enum('battle','life') NOT NULL,
            sub_category varchar(32) DEFAULT NULL,
            max_level tinyint(3) UNSIGNED NOT NULL DEFAULT 10,
            base_mp_cost smallint(5) UNSIGNED NOT NULL DEFAULT 0,
            effect_id varchar(64) DEFAULT NULL,
            description varchar(255) DEFAULT NULL,
            is_enabled tinyint(1) NOT NULL DEFAULT 1,
            PRIMARY KEY (skill_id),
            UNIQUE KEY uq_skill_key (skill_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    await dbPromise.query(`
        CREATE TABLE IF NOT EXISTS Player_Skills (
            player_skill_id int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
            char_id int(11) NOT NULL,
            skill_id int(10) UNSIGNED NOT NULL,
            level tinyint(3) UNSIGNED NOT NULL DEFAULT 1,
            exp int(10) UNSIGNED NOT NULL DEFAULT 0,
            hotbar_slot tinyint(3) UNSIGNED DEFAULT NULL,
            PRIMARY KEY (player_skill_id),
            KEY idx_char (char_id),
            KEY idx_skill (skill_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    try {
        await dbPromise.query(
            'ALTER TABLE Player_Skills ADD COLUMN last_used_at bigint UNSIGNED DEFAULT NULL'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(
            'ALTER TABLE users ADD COLUMN skill_slot_max tinyint(3) UNSIGNED NOT NULL DEFAULT 10'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(
            'ALTER TABLE users ADD COLUMN is_adventurer tinyint(1) NOT NULL DEFAULT 0'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(
            'ALTER TABLE users ADD COLUMN show_adv_title tinyint(1) NOT NULL DEFAULT 1'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(
            'ALTER TABLE users ADD COLUMN last_ip varchar(45) DEFAULT NULL AFTER last_login'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(
            'ALTER TABLE users ADD COLUMN pet_formation_json text DEFAULT NULL'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(
            'ALTER TABLE users ADD COLUMN rebirth_bp int NOT NULL DEFAULT 0'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    // 亡靈系統: 添加亡靈欄位
    try {
        await dbPromise.query(
            'ALTER TABLE users ADD COLUMN is_ghost tinyint(1) NOT NULL DEFAULT 0'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(
            'ALTER TABLE users ADD COLUMN ghost_floor int NOT NULL DEFAULT 0'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(
            'ALTER TABLE users ADD COLUMN ghost_expire_at datetime DEFAULT NULL'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(
            'ALTER TABLE users ADD COLUMN ghost_ai_enabled tinyint(1) NOT NULL DEFAULT 0'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(
            'ALTER TABLE Player_Pets ADD COLUMN rebirth_bp int NOT NULL DEFAULT 0'
        );
    } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
        await dbPromise.query(`
            CREATE TABLE IF NOT EXISTS Player_Settings (
              char_id int(11) NOT NULL,
              bgm_volume tinyint(3) UNSIGNED NOT NULL DEFAULT 5,
              sfx_volume tinyint(3) UNSIGNED NOT NULL DEFAULT 5,
              party_invite varchar(16) NOT NULL DEFAULT 'always',
              trade_invite varchar(16) NOT NULL DEFAULT 'always',
              pvp_invite varchar(16) NOT NULL DEFAULT 'ask',
              friend_invite varchar(16) NOT NULL DEFAULT 'always',
              opening_camera varchar(16) NOT NULL DEFAULT 'default',
              enemy_select_camera varchar(8) NOT NULL DEFAULT 'on',
              battle_camera varchar(16) NOT NULL DEFAULT 'default',
              updated_at timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
              PRIMARY KEY (char_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
    } catch (err) {
        console.warn('[ensurePlayerSettingsTable]', err.message || err);
    }
    try {
        await PetLadder.ensurePetLadderTables((sql) => dbPromise.query(sql));
        await PetLadder.seedPetLadderIfEmpty(dbAll, dbRun);
    } catch (err) {
        console.warn('[ensurePetLadder]', err.message || err);
    }
}

async function upsertSkillDefinition(skillKey, run = dbRun) {
    const skillDb = await loadSkillDB();
    const meta = skillDb.getSkillMeta(skillKey);
    if (!meta) return false;
    const desc = meta.description || SKILL_SEED_DESCRIPTIONS[skillKey] || meta.name;
    await run(
        `INSERT INTO Skill_Definitions
            (skill_key, name, category, sub_category, max_level, base_mp_cost, effect_id, description)
         VALUES (?, ?, ?, ?, 10, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            category = VALUES(category),
            sub_category = VALUES(sub_category),
            base_mp_cost = VALUES(base_mp_cost),
            effect_id = VALUES(effect_id),
            description = VALUES(description)`,
        [skillKey, meta.name, meta.category, meta.subCategory || null, meta.baseMp ?? 0, meta.effectId || null, desc]
    );
    return true;
}

async function ensureSkillDefinitionsSeed() {
    try {
        const skillDb = await loadSkillDB();
        for (const key of skillDb.SHOP_SKILL_KEYS) {
            await upsertSkillDefinition(key);
        }
        console.log(`[SkillSeed] 已同步 ${skillDb.SHOP_SKILL_KEYS.length} 項技能至 Skill_Definitions`);
    } catch (err) {
        console.error('[SkillSeed] 同步失敗:', err.message);
    }
}

// 🐾 給予玩家寵物系統
async function givePetToPlayerTx(ownerId, monsterId, creatorName, tx, petName = null) {
    const be = await loadBattleEngine();
    let resolvedMonsterId = monsterId;
    if (be.isPetFamilyKey(monsterId) && !be.hasVariantSuffix(monsterId)) {
        resolvedMonsterId = be.pickRandomVariantKey(monsterId);
    }

    const monsterTemplate = MonsterDB[resolvedMonsterId];
    if (!monsterTemplate) return { success: false, error: 'Invalid monsterId.' };

    const baseGrowth = monsterTemplate.bp;
    // 召喚成長：每項 BP 隨機掉 0–2 檔（總掉 ≤10）
    const dropStat = (v) => Math.max(0, (Number(v) || 0) - Math.floor(Math.random() * 3));
    const droppedGrowthRates = {
        vit: dropStat(baseGrowth.v),
        str: dropStat(baseGrowth.s),
        tgh: dropStat(baseGrowth.t),
        agi: dropStat(baseGrowth.q),
        mag: dropStat(baseGrowth.m),
    };
    const absoluteBP_lvl1 = { vit: 8, str: 8, tgh: 8, agi: 8, mag: 8 };
    const initialStats = calculateCombatStats(absoluteBP_lvl1);
    const finalPetName = petName || monsterTemplate.name;
    const aiCommands = generateMonsterPetAICommands(resolvedMonsterId);
    const spawnScale = rollPetSpawnScale();
    const sql = `INSERT INTO Player_Pets (owner_id, monster_id, pet_name, creator_name, level, hp, mp, exp, bp, is_active, ai_commands, scale) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`;

    try {
        const result = await tx.run(sql, [
            ownerId, resolvedMonsterId, finalPetName, creatorName, 1,
            initialStats.maxHp, initialStats.maxMp, 0,
            JSON.stringify(droppedGrowthRates), JSON.stringify(aiCommands), spawnScale,
        ]);
        return {
            success: true,
            petId: result.lastID,
            pet: {
                pet_id: result.lastID,
                monster_id: resolvedMonsterId,
                pet_name: finalPetName,
                name: finalPetName,
                scale: spawnScale,
            },
        };
    } catch (error) {
        console.error('[PetSystem] Failed to give pet:', error);
        return { success: false, error: error.message };
    }
}

async function givePetToPlayer(ownerId, monsterId, creatorName, petName = null) {
    const result = await givePetToPlayerTx(ownerId, monsterId, creatorName, {
        run: dbRun,
    }, petName);
    if (result.success) {
        console.log(`[PetSystem] Gave pet ${monsterId} to owner ${ownerId}. ID: ${result.petId}`);
    }
    return result;
}

async function giveCapturedPetToPlayerTx(ownerId, ownerName, enemyUnit, tx) {
    let monsterId = String(enemyUnit?.monsterKey || enemyUnit?.petMonsterId || '');
    let monsterTemplate = MonsterDB[monsterId];
    if (!monsterTemplate) {
        const baseKey = resolveBaseMonsterKey(monsterId);
        monsterTemplate = MonsterDB[baseKey];
        if (monsterTemplate) monsterId = baseKey;
    }
    if (!monsterTemplate) return { success: false, error: 'Invalid captured monster.' };

    const templateBp = petBpFromMonster(monsterId);
    // ⚠️ 捉寵時 BP 必須由 server 自己嘅 monster template 推導，唔可以信 client 送上嚟嘅。
    //
    // 點解要咁嚴格：client 個 `pet_bp_from_monster()` 依賴 `BalanceLoader.is_loaded()`，
    // 但成個 game 入面從來冇人 call `BalanceLoader.ensure_loaded()`（淨係診斷 script 叫過），
    // 所以 client 100% 拎唔到 monster template，長期只會 return 寫死嘅
    // {vit:10, str:10, tgh:10, agi:10, mag:8}。
    //
    // 舊 code `isUsablePetBp(enemyUnit?.bp) ? enemyUnit.bp : fallbackBp` 保護唔到：
    // 寫死 fallback 五項全部 > 0，isUsablePetBp 判定為「有效」→ server 照收，
    // 將 {10,10,10,10,8} 寫入 DB。於是所有捉返嚟嘅寵物上限都變成
    // 189（lv1）／365（lv11），真正應該係按怪 template 計嘅 200~248／355~496。
    // 捉嗰刻寫 189、之後 /get-pets 同 /hospital-heal 又都用同一個錯 BP 計 189，
    // 所以「醫完都只返到捉嗰刻個血量」—— 兩邊一致，但一致喺錯嘅數。
    //
    // Client 送上嚟嘅 BP 已經冇用（payload 只係俾舊版 server 兜底），
    // 所以呢度直接用 template 推導，捉寵上限一定同 /get-pets、/hospital-heal 對齊。
    const bpJson = templateBp;
    const providedAi = Array.isArray(enemyUnit?.ai_commands) ? enemyUnit.ai_commands : null;
    const aiCommands = (providedAi && providedAi.length)
        ? providedAi
        : buildPetAiCommandsFromCombatTrait(monsterId);
    const traitSkills = extractCombatTraitSkills(monsterId);
    const petName = enemyUnit?.name || monsterTemplate.name || `魔物(${monsterId})`;
    const level = Math.max(1, Number(enemyUnit?.level || 1));
    // ⚠️ 野獸戰鬥血／魔只係「記錄用」：野獸用 monster BP + 尺寸公式，
    //    寵物用 pet BP + 指令格精修 + 尺寸公式，兩套上限完全唔同。
    const wildMaxHp = Math.max(1, Number(enemyUnit?.maxHp || 1));
    const wildMaxMp = Math.max(0, Number(enemyUnit?.maxMp || 0));
    const wildHp = Math.max(1, Math.min(wildMaxHp, Number(enemyUnit?.hp ?? wildMaxHp)));
    const wildMp = Math.max(0, Math.min(wildMaxMp, Number(enemyUnit?.mp ?? wildMaxMp)));
    const scale = normalizePetScale(enemyUnit?.renderScale ?? enemyUnit?.scale, rollPetSpawnScale());
    const attrs = enemyUnit?.attributes || monsterTemplate.attributes || null;
    const skillJson = traitSkills.length
        ? traitSkills
        : (enemyUnit?.skills || null);
    const skin = enemyUnit?.skin != null ? String(enemyUnit.skin) : null;

    // 捉到即滿血：用「同一條公式、同一份 BP」計出寵物自己嘅血／魔上限。
    //
    // ⚠️ max 唔再寫落 DB（max_hp／max_mp 欄位已廢除）：
    //    上限 100% 由 BP + 等級 + 體型 + 指令格精修 衍生，存低只會多一個
    //    真相來源，飄走就又變成「捉嗰刻寫 A、之後實算 B，醫極都醫唔返」。
    //    呢度只要確保寫入嘅 bp／level／scale 同 /get-pets、/hospital-heal 讀到嘅
    //    一模一樣，三邊就必然計出同一個上限。
    const petRowForMax = {
        owner_id: ownerId,
        monster_id: monsterId,
        level,
        bp: bpJson,
        ai_commands: aiCommands,
        scale,
    };
    let maxHp = 0;
    let maxMp = 0;
    try {
        const be = await loadBattleEngine();
        const stats = calcPetMaxStats(petRowForMax, be);
        maxHp = Math.max(1, Math.round(Number(stats?.maxHp) || 0));
        maxMp = Math.max(0, Math.round(Number(stats?.maxMp) || 0));
    } catch (e) {
        console.warn('[PetSystem] calcPetMaxStats failed for captured pet', monsterId, e.message);
    }
    if (maxHp <= 0) {
        // BattleEngine 載入唔到就退回野獸上限，總好過寫 0 落去
        maxHp = wildMaxHp;
        maxMp = wildMaxMp;
    }
    // 捉到即滿血：hp／mp 直接等於上限
    const hp = maxHp;
    const mp = maxMp;

    const sql = `INSERT INTO Player_Pets (
        owner_id, monster_id, pet_name, creator_name, level, hp, mp, exp, bp, is_active, ai_commands, scale,
        skin, monster_attrs_json, skills_json, captured_level, captured_hp, captured_mp, captured_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`;
    try {
        const result = await tx.run(sql, [
            ownerId,
            monsterId,
            petName,
            ownerName || '捕捉',
            level,
            hp,
            mp,
            0,
            JSON.stringify(bpJson),
            JSON.stringify(aiCommands),
            scale,
            skin,
            attrs ? JSON.stringify(attrs) : null,
            skillJson ? JSON.stringify(skillJson) : null,
            level,
            wildHp,
            wildMp,
        ]);
        return {
            success: true,
            petId: result.lastID,
            pet: {
                pet_id: result.lastID,
                monster_id: monsterId,
                pet_name: petName,
                level,
                hp,
                mp,
                scale,
            },
        };
    } catch (error) {
        console.error('[PetSystem] Failed to capture pet:', error);
        return { success: false, error: error.message };
    }
}

app.use(cors());
app.use(express.json());

const staticRoot = __dirname;

const VOICE_DIR = path.join(staticRoot, 'uploads', 'voice');
const VOICE_MAX_BYTES = 102400;
const VOICE_COOLDOWN_MS = 5000;
const VOICE_MAX_MS = 5000;
const voiceLastUploadByChar = new Map();

if (!fs.existsSync(VOICE_DIR)) {
    fs.mkdirSync(VOICE_DIR, { recursive: true });
}

function voiceExtFromMime(mimeType) {
    const mime = String(mimeType || '').toLowerCase();
    if (mime.includes('mp4') || mime.includes('m4a')) return 'm4a';
    if (mime.includes('ogg')) return 'ogg';
    return 'webm';
}

function buildVoiceFilename(charId, mimeType) {
    const d = new Date();
    const pad = (n, len = 2) => String(n).padStart(len, '0');
    const time = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_`
        + `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}_${pad(d.getMilliseconds(), 3)}`;
    return `${charId}_${time}.${voiceExtFromMime(mimeType)}`;
}

function syncClientVersionArtifacts() {
    try {
        const manifestPath = path.join(staticRoot, 'client-version.json');
        fs.writeFileSync(manifestPath, JSON.stringify({ build: CLIENT_BUILD }, null, 2) + '\n', 'utf8');
    } catch (err) {
        console.warn('[client-version.json]', err.message);
    }
    try {
        const htmlPath = path.join(staticRoot, 'game_play.html');
        let html = fs.readFileSync(htmlPath, 'utf8');
        html = html.replace(
            /(<meta name="pika-client-build" content=")[^"]*(")/,
            `$1${CLIENT_BUILD}$2`
        );
        html = html.replaceAll('__CLIENT_BUILD__', CLIENT_BUILD);
        fs.writeFileSync(htmlPath, html, 'utf8');
        // 同時更新 English 版
        const enHtmlPath = path.join(staticRoot, 'English', 'game_play.html');
        if (fs.existsSync(enHtmlPath)) {
            let enHtml = fs.readFileSync(enHtmlPath, 'utf8');
            enHtml = enHtml.replace(
                /(<meta name="pika-client-build" content=")[^"]*(")/,
                `$1${CLIENT_BUILD}$2`
            );
            enHtml = enHtml.replaceAll('__CLIENT_BUILD__', CLIENT_BUILD);
            fs.writeFileSync(enHtmlPath, enHtml, 'utf8');
        }
    } catch (err) {
        console.warn('[game_play.html sync]', err.message);
    }
    console.log(`[CLIENT_BUILD] synced → ${CLIENT_BUILD}`);
}
syncClientVersionArtifacts();

app.get('/api/client-version', (_req, res) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ build: CLIENT_BUILD });
});

app.get('/favicon.ico', (_req, res) => {
    res.status(204).end();
});

app.get('/game_play.html', (_req, res) => {
    try {
        const filePath = path.join(staticRoot, 'game_play.html');
        const html = fs.readFileSync(filePath, 'utf8').replaceAll('__CLIENT_BUILD__', CLIENT_BUILD);
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.type('html');
        res.send(html);
    } catch (err) {
        console.error('[game_play.html]', err);
        res.status(500).send('game_play.html unavailable');
    }
});

app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const ext = path.extname(req.path).toLowerCase();
    if (ext === '.webm') res.type('audio/webm');
    else if (ext === '.m4a' || ext === '.mp4') res.type('audio/mp4');
    else if (ext === '.ogg') res.type('audio/ogg');
    if (ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json') {
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.set('Pragma', 'no-cache');
    } else if (['.webp', '.png', '.jpg', '.jpeg', '.gif', '.mp3', '.ogg', '.wav', '.webm', '.m4a', '.ico'].includes(ext)) {
        res.set('Cache-Control', 'public, max-age=86400');
    }
    next();
});

app.use(express.static(staticRoot));

// --- 🌍 Shared metadata endpoint (供 Godot client 攞 balance / formula metadata) ---
const sharedExportDir = sharedExport.OUT_DIR;
function sendSharedFile(res, fileName) {
    const fp = path.join(sharedExportDir, fileName);
    if (!fs.existsSync(fp)) {
        return res.status(404).json({ error: 'shared file not found', file: fileName });
    }
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.type('application/json');
    res.send(fs.readFileSync(fp, 'utf8'));
}

app.get('/api/shared/manifest.json', (req, res) => sendSharedFile(res, 'manifest.json'));
app.get('/api/shared/skill_meta.json', (req, res) => sendSharedFile(res, 'skill_meta.json'));
app.get('/api/shared/monster_db.json', (req, res) => sendSharedFile(res, 'monster_db.json'));
app.get('/api/shared/pet_scaling.json', (req, res) => sendSharedFile(res, 'pet_scaling.json'));
app.get('/api/shared/refinement.json', (req, res) => sendSharedFile(res, 'refinement.json'));

// admin: regenerate shared exports（手動 trigger;亦可加 webhook tie 去 balance 改動）
app.post('/api/shared/regenerate', async (req, res) => {
    try {
        const r = await sharedExport.exportAll();
        res.json({ ok: true, counts: r.counts });
    } catch (err) {
        console.error('[shared_export] regenerate failed', err);
        res.status(500).json({ ok: false, error: String(err) });
    }
});

// --- 🚀 API Endpoints ---
app.post('/chat/voice', express.raw({
    type: (req) => {
        const ct = String(req.headers['content-type'] || '').toLowerCase();
        return ct.startsWith('audio/') || ct === 'application/octet-stream';
    },
    limit: VOICE_MAX_BYTES,
}), (req, res) => {
    try {
        const socketId = String(req.headers['x-socket-id'] || '').trim();
        const charId = parseInt(req.headers['x-char-id'], 10);
        if (!socketId || !charId) {
            return res.status(400).json({ success: false, message: '參數不全' });
        }

        const sock = io.sockets.sockets.get(socketId);
        if (!sock || Number(sock.data?.char_id) !== charId) {
            return res.status(403).json({ success: false, message: '未授權' });
        }
        if (!sock.data?.name) {
            return res.status(403).json({ success: false, message: '尚未進入遊戲' });
        }

        const now = Date.now();
        const last = voiceLastUploadByChar.get(charId) || 0;
        if (now - last < VOICE_COOLDOWN_MS) {
            return res.status(429).json({ success: false, message: '請稍後再錄' });
        }

        const buf = req.body;
        if (!Buffer.isBuffer(buf) || buf.length < 100) {
            return res.status(400).json({ success: false, message: '檔案太細或格式錯誤' });
        }

        const mimeType = String(req.headers['content-type'] || 'audio/webm');
        const durationMs = Math.min(VOICE_MAX_MS, Math.max(100, parseInt(req.headers['x-voice-duration-ms'], 10) || 5000));
        const filename = buildVoiceFilename(charId, mimeType);
        const filePath = path.join(VOICE_DIR, filename);
        fs.writeFileSync(filePath, buf);
        voiceLastUploadByChar.set(charId, now);

        const audioUrl = `/uploads/voice/${filename}`;
        io.emit('chat_voice', {
            player: { ...sock.data },
            audioUrl,
            durationMs,
        });
        res.json({ success: true, audioUrl, durationMs });
    } catch (err) {
        console.error('[chat/voice]', err);
        res.status(500).json({ success: false, message: '語音上傳失敗' });
    }
});

app.post('/login', async (req, res) => {
    const { user, pass } = req.body;
    try {
        const rows = await dbAll('SELECT username, id as char_id FROM users WHERE username = ? AND password = ?', [user, pass]);
        if (rows.length > 0) {
            const clientIp = getClientIp(req);
            await dbRun('UPDATE users SET last_login = NOW(), last_ip = ? WHERE username = ?', [clientIp, user]);
            res.json({ success: true, userData: rows[0] });
        } else {
            res.status(401).json({ success: false, message: "帳號或密碼錯誤" });
        }
    } catch (err) {
        res.status(500).json({ success: false, message: "資料庫錯誤" });
    }
});
app.post('/register', async (req, res) => { const { username, password } = req.body; try { if ((await dbAll('SELECT id FROM users WHERE username = ?', [username])).length > 0) return res.status(400).json({ success: false, message: "此稱號已存在" }); await dbRun('INSERT INTO users (username, password) VALUES (?, ?)', [username, password]); res.json({ success: true }); } catch (err) { res.status(500).json({ success: false, message: "伺服器錯誤" }); } });
app.post('/check-character', async (req, res) => { const { username } = req.body; try { const rows = await dbAll('SELECT *, id as char_id FROM users WHERE username = ?', [username]); if (rows.length > 0) { const u = rows[0]; if (u && u.char_name && u.char_name !== "null") { res.json({ hasCharacter: true, character: { ...u, bp: JSON.parse(u.bp_data || '{}'), ele: JSON.parse(u.ele_data || '{}') } }); } else { res.json({ hasCharacter: false }); } } else { res.json({ hasCharacter: false }); } } catch (err) { res.status(500).json({ success: false, message: err.message }); } });
app.post('/create-character', async (req, res) => { const { username, charData } = req.body; try { const stats = calculateCombatStats(charData.bp || {}); const r = await dbRun(`UPDATE users SET char_name = ?, skin_id = ?, bp_data = ?, ele_data = ?, level = 1, hp = ?, mp = ?, max_hp = ?, max_mp = ?, bp_points = 0 WHERE username = ? AND (char_name IS NULL OR char_name = 'null')`, [charData.name, charData.skin_id, JSON.stringify(charData.bp), JSON.stringify(charData.ele), stats.maxHp, stats.maxMp, stats.maxHp, stats.maxMp, username]); res.json({ success: r.changes > 0 }); } catch (err) { res.json({ success: false, message: err.message }); } });
app.get(['/get-ability', '/get-ability/:id'], async (req, res) => { try { let rows; const id = req.params.id; if (id) rows = await dbAll('SELECT * FROM users WHERE id = ?', [id]); else if (req.query.username) rows = await dbAll('SELECT * FROM users WHERE username = ?', [req.query.username]); else return res.status(400).json({ success: false, message: "No identifier" }); if (rows.length > 0 && rows[0].char_name) { const u = rows[0]; res.json({ success: true, ability: { ...u, bp: JSON.parse(u.bp_data || '{}'), ele: JSON.parse(u.ele_data || '{}') } }); } else { res.status(404).json({ success: false, message: "找不到角色" }); } } catch (err) { res.status(500).json({ success: false, message: err.message }); } });
app.post('/save-ability', async (req, res) => { const { char_id, bp, exp, level, bp_points } = req.body; try { await dbRun('UPDATE users SET bp_data = ?, exp = ?, level = ?, bp_points = ? WHERE id = ?', [JSON.stringify(bp), exp, level, bp_points || 0, char_id]); res.json({ success: true, message: "存檔成功！" }); } catch (err) { res.status(500).json({ success: false, message: err.message }); } });
const calcPlayerStats = (bp) => {
    const s = calculateCombatStats(bp);
    return { max_hp: s.maxHp, max_mp: s.maxMp };
};
app.post('/add-point', async (req, res) => {
    const { charId, attr } = req.body;
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const rows = await all('SELECT bp_data, bp_points FROM users WHERE id = ?', [charId]);
            if (rows.length === 0) return { success: false, message: "找不到冒險者" };
            const { bp_data, bp_points } = rows[0];
            const bp = parseJsonField(bp_data, {});
            if (bp_points <= 0) return { success: false, message: "點數不足！" };
            bp[attr] = (bp[attr] || 0) + 1;
            await run('UPDATE users SET bp_data = ?, bp_points = ? WHERE id = ?',
                [JSON.stringify(bp), bp_points - 1, charId]);
            const userRow = await all('SELECT username FROM users WHERE id = ?', [charId]);
            const stats = await recalcAndPersistCharStats(charId, userRow[0].username, { all, run });
            return { success: true, new_bp: bp, new_points: bp_points - 1, max_hp: stats.maxHp, max_mp: stats.maxMp };
        });
        res.json(result);
    } catch (err) {
        res.status(500).json({ success: false, message: "伺服器通訊錯誤" });
    }
});
/** 轉生：Lv≥51 → Lv1 / EXP0；轉生 BP = (lv-50) 累加；可配點重置為 40+rebirth_bp；寵物≥51 同步轉生 */
app.post('/rebirth', async (req, res) => {
    const charId = Number(req.body?.charId);
    const username = String(req.body?.username || '').trim();
    if (!charId || !username) {
        return res.status(400).json({ success: false, message: '參數不完整' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const rows = await all(
                'SELECT id, username, level, exp, bp_points, bp_data, rebirth_bp FROM users WHERE id = ? AND username = ? FOR UPDATE',
                [charId, username]
            );
            if (!rows.length) return { success: false, message: '找不到角色' };
            const u = rows[0];
            const level = Number(u.level) || 1;
            if (level < 51) return { success: false, message: '尚未達到 51 級，無法轉生' };

            const bonus = level - 50;
            const prevRebirth = Math.max(0, Number(u.rebirth_bp) || 0);
            const nextRebirth = prevRebirth + bonus;
            const emptyBp = { vit: 0, str: 0, tgh: 0, agi: 0, mag: 0 };
            const bpPoints = 40 + nextRebirth;
            const stats = calculateCombatStats(emptyBp);

            await run(
                `UPDATE users SET level = 1, exp = 0, bp_data = ?, bp_points = ?, rebirth_bp = ?,
                 hp = ?, mp = ?, max_hp = ?, max_mp = ? WHERE id = ? AND username = ?`,
                [
                    JSON.stringify(emptyBp), bpPoints, nextRebirth,
                    stats.maxHp, stats.maxMp, stats.maxHp, stats.maxMp,
                    charId, username,
                ]
            );

            const petRows = await all(
                'SELECT pet_id, level, rebirth_bp, bp, ai_commands, hp, mp, scale FROM Player_Pets WHERE owner_id = ? FOR UPDATE',
                [charId]
            );
            const be = await loadBattleEngine();
            const rebornPets = [];
            for (const pet of petRows) {
                const petLv = Number(pet.level) || 1;
                if (petLv < 51) continue;
                const petBonus = petLv - 50;
                const petPrev = Math.max(0, Number(pet.rebirth_bp) || 0);
                const petNext = petPrev + petBonus;
                const updated = {
                    ...pet,
                    level: 1,
                    exp: 0,
                    rebirth_bp: petNext,
                };
                const maxStats = calcPetMaxStats(updated, be);
                await run(
                    'UPDATE Player_Pets SET level = 1, exp = 0, rebirth_bp = ?, hp = ?, mp = ? WHERE pet_id = ? AND owner_id = ?',
                    [petNext, maxStats.maxHp, maxStats.maxMp, pet.pet_id, charId]
                );
                rebornPets.push({
                    pet_id: pet.pet_id,
                    bonus: petBonus,
                    rebirth_bp: petNext,
                    level: 1,
                    hp: maxStats.maxHp,
                    mp: maxStats.maxMp,
                });
            }

            return {
                success: true,
                bonus,
                rebirth_bp: nextRebirth,
                bp_points: bpPoints,
                bp: emptyBp,
                level: 1,
                exp: 0,
                max_hp: stats.maxHp,
                max_mp: stats.maxMp,
                hp: stats.maxHp,
                mp: stats.maxMp,
                pets: rebornPets,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[rebirth]', err);
        res.status(500).json({ success: false, message: err.message || '轉生失敗' });
    }
});

app.post('/update-battle-result', async (req, res) => {
    const { username, expGained, currentHp, currentMp, fled, kills, win, skillUses, equippedWeaponClass, hadPetDeployed, noDrops, currentFloor } = req.body;
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const r = await all('SELECT id, level, exp, bp_points, bp_data FROM users WHERE username = ?', [username]);
            if (r.length === 0) return { notFound: true };
            const charId = r[0].id;
            let { level, exp, bp_points, bp_data } = r[0];
            const bp = parseJsonField(bp_data, {});
            const be = await loadBattleEngine();
            const mdb = MonsterDB;
            const effective = await computeEffectiveMaxStats(charId, username, bp, { all });
            let hp = Math.max(0, Math.min(Number(currentHp ?? effective.maxHp), effective.maxHp));
            let mp = Math.max(0, Math.min(Number(currentMp ?? effective.maxMp), effective.maxMp));
            let maxHp = effective.maxHp;
            let maxMp = effective.maxMp;
            let leveledUp = false;
            const soloExp = computeSoloHeroExp({
                win: !!win,
                fled: !!fled,
                level,
                kills,
                skillUses,
                be,
            });
            const heroExp = soloExp.heroExp > 0
                ? soloExp.heroExp
                : Math.max(0, Math.floor(Number(expGained) || 0));

            if (!fled && heroExp > 0) {
                const applied = be.applyExpLevelUp(level, exp, heroExp);
                level = applied.level;
                exp = applied.exp;
                bp_points += applied.bpGained;
                leveledUp = applied.leveledUp;
            }

            await run(
                'UPDATE users SET exp = ?, level = ?, bp_points = ?, hp = ?, mp = ?, max_hp = ?, max_mp = ? WHERE username = ?',
                [exp, level, bp_points, hp, mp, maxHp, maxMp, username]
            );

            let lootGranted = [];
            if (win && !fled && !req.body?.noDrops) {
                const grants = buildSoloLootGrantList(kills, mdb, be);
                const floor = Math.max(1, Number(currentFloor) || 1);
                if (grants.length) lootGranted = await grantBattleLoot(username, grants, floor, { all, run });
            }

            let skillExpReport = [];
            if (!fled && Array.isArray(skillUses) && skillUses.length) {
                skillExpReport = await applySkillUsesToDb(charId, skillUses, { all, run });
            }
            if (!fled) {
                const weaponClass = equippedWeaponClass || await resolveEquippedWeaponClassFromDb(username, { all, run });
                const masteryReport = await applyMasteryBattleExp(charId, weaponClass, { all, run }, username);
                if (masteryReport.length) skillExpReport = skillExpReport.concat(masteryReport);
                const beastKingReport = await grantBeastKingVictoryExp(charId, !!hadPetDeployed, !!win, { all, run });
                if (beastKingReport) skillExpReport.push(beastKingReport);
            }

            return {
                success: true,
                leveledUp,
                newLevel: level,
                newBpPoints: bp_points,
                hp,
                mp,
                maxHp,
                maxMp,
                lootGranted,
                skillExpReport,
                expApplied: heroExp,
                killExp: soloExp.killExp,
                healCharExp: soloExp.healCharExp,
                partyBonusExp: soloExp.partyBonusExp,
                message: leveledUp ? `恭喜升到 ${level} 級！` : (fled ? '已保存 HP/MP' : '戰鬥完成'),
            };
        });
        if (result.notFound) return res.status(404).json({ success: false, message: "找不到角色" });
        res.json(result);
    } catch (err) {
        res.status(500).json({ success: false, message: "DB error" });
    }
});

app.post('/update-pet-battle-result', async (req, res) => {
    const { charId, petId, expGained, currentHp, currentMp, win, fled, kills, battleKills } = req.body;
    if (!charId || petId == null) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const rows = await all(
                'SELECT level, exp, hp, mp, bp, ai_commands, scale FROM Player_Pets WHERE pet_id = ? AND owner_id = ?',
                [petId, charId]
            );
            if (rows.length === 0) return { notFound: true };
            const be = await loadBattleEngine();
            const petRow = rows[0];
            const petLevel = Number(petRow.level) || 1;
            const soloPetExp = computeSoloPetExp({
                win: !!win,
                fled: !!fled,
                petLevel,
                kills,
                battleKills,
                be,
            });
            const baseExp = soloPetExp.baseExp > 0
                ? soloPetExp.baseExp
                : Math.max(0, Math.floor(Number(expGained) || 0));
            let affinityLv = 0;
            try {
                const affRows = await all(
                    `SELECT ps.level
                     FROM Player_Skills ps
                     JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                     WHERE ps.char_id = ? AND sd.skill_key = 'life_pet_affinity'
                     LIMIT 1`,
                    [charId]
                );
                affinityLv = Number(affRows[0]?.level || 0);
            } catch (_) { /* ignore */ }
            const affinity = typeof be.applyPetAffinityMult === 'function'
                ? be.applyPetAffinityMult(baseExp, affinityLv)
                : (() => {
                    if (affinityLv <= 0 || baseExp <= 0) return { exp: baseExp, mult: 1, affinityLv };
                    const mult = 1.5 + (affinityLv - 1) * 0.2;
                    return { exp: Math.max(1, Math.floor(baseExp * mult)), mult: Number(mult.toFixed(2)), affinityLv };
                })();
            const expApplied = affinity.exp;
            const applied = be.applyExpLevelUp(petRow.level, petRow.exp, expApplied, { isPet: true });
            const { maxHp: petMaxHp, maxMp: petMaxMp } = calcPetMaxStats({ ...petRow, level: applied.level }, be);
            const hpVal = Math.min(petMaxHp, Math.max(0, Number(currentHp) || 0));
            const mpVal = Math.min(petMaxMp, currentMp != null ? Math.max(0, Number(currentMp) || 0) : Math.max(0, Number(petRow.mp) || 0));
            await run('UPDATE Player_Pets SET exp = ?, level = ?, hp = ?, mp = ? WHERE pet_id = ? AND owner_id = ?',
                [applied.exp, applied.level, hpVal, mpVal, petId, charId]);
            const autoRest = await autoRestPetIfDead(petId, charId, hpVal, run);
            return {
                success: true,
                leveledUp: applied.leveledUp,
                newLevel: applied.level,
                hp: hpVal,
                mp: mpVal,
                autoRest,
                expBase: baseExp,
                expApplied,
                affinityMult: affinity.mult,
                affinityLv: affinity.affinityLv,
            };
        });
        if (result.notFound) return res.status(404).json({ success: false, message: '找不到寵物' });
        await broadcastPlayerUpdate(charId);
        res.json(result);
    } catch (err) {
        res.status(500).json({ success: false, message: 'DB error' });
    }
});

/** 單人戰鬥使用道具後扣背包（成功／失敗都要扣；封印球必扣） */
app.post('/battle-consume-item', async (req, res) => {
    const { charId, username, itemId } = req.body || {};
    const ownerId = Number(charId);
    const uname = String(username || '').trim();
    const id = Number(itemId);
    if (!ownerId || !uname || !Number.isFinite(id)) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id, username FROM users WHERE id = ?', [ownerId]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            const ownerName = userRows[0].username || uname;
            const itemDef = getItemDef(id) || {};
            const effect = ITEM_USE_EFFECTS[id] || itemDef.effect || {};
            const isCaptureBall = itemDef.type === 'capture_ball';
            const isHpItem = Number(effect.hp || 0) > 0 && !isCaptureBall;
            const isMpItem = Number(effect.mp || 0) > 0 && !isCaptureBall;
            if (!isCaptureBall && !isHpItem && !isMpItem) {
                return { success: false, message: '此道具不能在戰鬥中使用' };
            }
            const itemLabel = itemDef.name || getItemDisplayName(id) || '道具';
            await lockBagItemRows(all, ownerName, id);
            const deduct = await deductBagItemsQty(all, run, ownerName, id, 1, itemLabel);
            if (!deduct.success) {
                return { success: false, message: deduct.message || '道具不足' };
            }
            return { success: true, itemId: id, qty: 1 };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(ownerId);
        res.json(result);
    } catch (err) {
        console.error('[battle-consume-item]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

/** 單人戰鬥封印成功後寫入寵物（球已由 /battle-consume-item 扣除） */
app.post('/battle-capture-pet', async (req, res) => {
    const {
        charId, username, monsterKey, name, level, hp, mp, maxHp, maxMp, scale, skin, attributes, skills, bp,
        ai_commands,
    } = req.body || {};
    const ownerId = Number(charId);
    if (!ownerId || !monsterKey) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    const sealTier = getSealTargetTier(monsterKey);
    if (sealTier == null) {
        return res.status(400).json({ success: false, message: '此魔物暫未能封印' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const petCount = await countPlayerPets(all, ownerId);
            if (petCount >= 5) {
                return { success: false, petFull: true, message: '玩家身上有5隻寵物，不能進行封印' };
            }
            const enemyUnit = {
                monsterKey,
                name,
                level,
                hp,
                mp,
                maxHp,
                maxMp,
                renderScale: scale,
                skin,
                attributes,
                skills,
                bp,
                ai_commands: Array.isArray(ai_commands) ? ai_commands : null,
            };
            const insertRes = await giveCapturedPetToPlayerTx(
                ownerId,
                username || '捕捉',
                enemyUnit,
                { all, run },
            );
            if (!insertRes.success) {
                return { success: false, message: insertRes.error || '封印寫入失敗' };
            }
            return { success: true, pet: insertRes.pet, sealTier };
        });
        if (!result.success) {
            return res.status(result.petFull ? 400 : 500).json(result);
        }
        await broadcastPlayerUpdate(ownerId);
        res.json(result);
    } catch (err) {
        console.error('[battle-capture-pet]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

function calcPetAbsoluteBP(petRow) {
    const petLevel = petRow.level || 1;
    const rebirthBonus = Math.max(0, Number(petRow.rebirth_bp) || 0);
    const totalBP = 40 + (petLevel - 1) * 5 + rebirthBonus;
    const growthRates = parseJsonField(petRow.bp, { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 });
    const sumOfRates = Object.values(growthRates).reduce((a, b) => a + b, 0) || 1;
    const absoluteBP = {};
    for (const stat in growthRates) {
        absoluteBP[stat] = (totalBP * growthRates[stat]) / sumOfRates;
    }
    return absoluteBP;
}

/** 寵物持久化 HP/MP 上限（含指令格 BP 精修，與戰鬥／圖鑑一致） */
function normalizePetRowForMaxStats(petRow) {
    // ⚠️ parseJsonField 對 `{}` 會直接 return `{}`（typeof {} === 'object'），
    //    所以舊邏輯個 {20,20,20,20,20} fallback 對空 BP 從來冇生效過。
    //    而 calcPetBP 又會把 `{}` 當 truthy，結果五項全 0 → maxHp 得 95。
    //    呢度改為：BP 冇內容就由 monster template 推導，令 client / server 對齊。
    const storedBp = parseJsonField(petRow.bp, null);
    return {
        ...petRow,
        level: petRow.level || 1,
        bp: isUsablePetBp(storedBp) ? storedBp : petBpFromMonster(petRow.monster_id),
        ai_commands: parseJsonField(petRow.ai_commands, []),
    };
}

function calcPetMaxStats(petRow, be = null) {
    const pet = normalizePetRowForMaxStats(petRow);
    if (be?.buildPetCombatFromPet) {
        const pack = be.buildPetCombatFromPet(pet, getPetSkillMetaResolver());
        const hp = Number(pack?.stats?.hp);
        const mp = Number(pack?.stats?.mp);
        if (Number.isFinite(hp) && Number.isFinite(mp)) {
            return { maxHp: hp, maxMp: mp };
        }
    }
    const stats = calculateCombatStats(calcPetAbsoluteBP(pet));
    return { maxHp: stats.maxHp, maxMp: stats.maxMp };
}

/**
 * 寵物血／魔上限嘅唯一出口：由 BP + 等級 + 體型 + 指令格精修 實算。
 *
 * ⚠️ 點解唔落 DB：max_hp／max_mp 100% 係 BP 嘅衍生值（同一條 buildPetCombatFromPet），
 *    存落去只會製造第二個真相來源，然後慢慢同實算值飄走 —— 正正就係之前
 *    「捉嗰刻寫低嘅上限」同「之後實算嘅上限」對唔上、醫極都醫唔滿嘅根因。
 *    真正要修嘅係「三邊用同一份 BP」，而唔係「把結果抄低個櫃」。
 *
 *    BP 一致就自然一致：捉寵寫入、/get-pets 顯示、/hospital-heal 治療
 *    全部行呢一個 function，所以三邊計出嚟必定係同一個數。
 */
function resolvePetMaxStats(petRow, be) {
    const stats = calcPetMaxStats(petRow, be);
    return {
        maxHp: Math.max(1, Math.round(Number(stats?.maxHp) || 0)),
        maxMp: Math.max(0, Math.round(Number(stats?.maxMp) || 0)),
    };
}

app.post('/hospital-heal', async (req, res) => {
    const { charId, healType, petId, partialMp } = req.body;
    if (!charId || !['mp_hp', 'hp', 'pet'].includes(healType)) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id, username, level, hp, mp, max_hp, max_mp, gold, bp_data FROM users WHERE id = ?', [charId]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            const u = userRows[0];
            const bp = parseJsonField(u.bp_data, {});
            const synced = await recalcAndPersistCharStats(charId, u.username, { all, run });
            const maxHp = synced.maxHp;
            const maxMp = synced.maxMp;
            let hp = synced.hp;
            let mp = synced.mp;
            let gold = u.gold ?? 0;
            let cost = 0;

            if (healType === 'mp_hp') {
                const missingMp = Math.max(0, maxMp - mp);
                if (missingMp <= 0 && hp >= maxHp) return { success: false, message: '無需治療' };
                if (missingMp <= 0) return { success: false, message: 'MP 已滿，請選擇回復 HP' };

                if (partialMp) {
                    if (gold <= 0) return { success: false, message: '金幣不足' };
                    const mpGain = Math.min(missingMp, gold);
                    cost = mpGain;
                    mp += mpGain;
                    hp = Math.min(maxHp, hp + mpGain * 4);
                    gold -= cost;
                    await run('UPDATE users SET hp = ?, mp = ?, max_hp = ?, max_mp = ?, gold = ? WHERE id = ?',
                        [hp, mp, maxHp, maxMp, gold, charId]);
                    return { success: true, cost, hp, mp, maxHp, maxMp, gold, healType, partial: true, mpGain };
                }

                cost = missingMp;
                if (gold < cost) return { success: false, message: `金幣不足，需要 ${cost}G` };
                mp = maxMp;
                hp = Math.min(maxHp, hp + missingMp * 4);
                gold -= cost;
                await run('UPDATE users SET hp = ?, mp = ?, max_hp = ?, max_mp = ?, gold = ? WHERE id = ?',
                    [hp, mp, maxHp, maxMp, gold, charId]);
                return { success: true, cost, hp, mp, maxHp, maxMp, gold, healType };
            }

            if (healType === 'hp') {
                const missingHp = Math.max(0, maxHp - hp);
                if (missingHp <= 0) return { success: false, message: 'HP 已滿' };
                if (u.level > 10) cost = Math.ceil(missingHp / 10);
                if (gold < cost) return { success: false, message: `金幣不足，需要 ${cost}G` };
                hp = maxHp;
                gold -= cost;
                await run('UPDATE users SET hp = ?, max_hp = ?, max_mp = ?, gold = ? WHERE id = ?',
                    [hp, maxHp, maxMp, gold, charId]);
                return { success: true, cost, hp, mp, maxHp, maxMp, gold, healType };
            }

            const petRows = await all('SELECT * FROM Player_Pets WHERE owner_id = ?', [charId]);
            if (petRows.length === 0) return { success: false, message: '沒有寵物' };

            const be = await loadBattleEngine();
            let anyNeedsHeal = false;
            const healedPets = [];
            for (const petRow of petRows) {
                // 同一條 resolvePetMaxStats：顯示同治療共用一個上限，唔會再各自計出唔同數
                const { maxHp: petMaxHp, maxMp: petMaxMp } = resolvePetMaxStats(petRow, be);
                const curPetHp = Math.max(0, Number(petRow.hp ?? petMaxHp));
                const curPetMp = Math.max(0, Number(petRow.mp ?? petMaxMp));
                if (curPetHp < petMaxHp || curPetMp < petMaxMp) anyNeedsHeal = true;
                await run('UPDATE Player_Pets SET hp = ?, mp = ? WHERE pet_id = ? AND owner_id = ?',
                    [petMaxHp, petMaxMp, petRow.pet_id, charId]);
                healedPets.push({
                    petId: petRow.pet_id,
                    hp: petMaxHp,
                    mp: petMaxMp,
                    maxHp: petMaxHp,
                    maxMp: petMaxMp,
                    name: petRow.pet_name,
                });
            }
            if (!anyNeedsHeal) return { success: false, message: '所有寵物已滿狀態' };
            return {
                success: true, cost: 0, hp, mp, maxHp, maxMp, gold, healType,
                pets: healedPets,
                petsHealed: healedPets.length,
            };
        });
        if (!result.success && result.message) {
            const status = result.message.includes('找不到') ? 404 : 400;
            return res.status(status).json(result);
        }
        await broadcastPlayerUpdate(charId);
        res.json(result);
    } catch (err) {
        console.error('[API /hospital-heal]', err);
        res.status(500).json({ success: false, message: 'DB error' });
    }
});

app.post('/shop-buy', async (req, res) => {
    const { charId, username, itemId, price, quantity } = req.body;
    const id = parseInt(itemId, 10);
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    if (id >= 400 && id <= 500) {
        return res.status(400).json({ success: false, message: '此裝備需自行製作，無法購買' });
    }
    const expectedPrice = ITEM_SHOP_BUY_PRICES[id];
    if (!charId || !username || !id || expectedPrice == null) {
        return res.status(400).json({ success: false, message: '參數不全或商品不存在' });
    }
    if (Number(price) !== expectedPrice) {
        return res.status(400).json({ success: false, message: '價格不符' });
    }
    const totalPrice = expectedPrice * qty;
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id, gold FROM users WHERE id = ? AND username = ?', [charId, username]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            let gold = userRows[0].gold ?? 0;
            if (gold < totalPrice) return { success: false, message: `金幣不足，需要 ${totalPrice}G` };
            gold -= totalPrice;
            await run('UPDATE users SET gold = ? WHERE id = ?', [gold, charId]);
            const granted = await grantShopItem(username, id, qty, { all, run });
            return { success: true, gold, itemId: id, quantity: qty, totalPrice, granted };
        });
        if (!result.success) {
            const status = result.message?.includes('背包') ? 400 : 400;
            return res.status(status).json(result);
        }
        await broadcastPlayerUpdate(charId);
        res.json(result);
    } catch (err) {
        console.error('[API /shop-buy]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.get('/guard-water-status', async (req, res) => {
    const charId = parseInt(req.query.charId, 10);
    const { username } = req.query;
    if (!charId || !username) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const periodKey = getDailyPeriodKey();
        const rows = await dbAll(
            'SELECT quest_key FROM Player_Daily_Quests WHERE char_id = ? AND period_key = ?',
            [charId, periodKey]
        );
        const completedSet = new Set(rows.map((r) => r.quest_key));
        const guards = {};
        for (const key of GUARD_WATER_QUEST_KEYS) {
            guards[key] = { completed: completedSet.has(key) };
        }
        const waterRows = await dbAll(
            'SELECT quantity FROM Player_Inventory WHERE username = ? AND item_id = ? AND slot_id >= 0 AND slot_id <= 19',
            [username, GUARD_WATER_ITEM_ID]
        );
        let waterQty = 0;
        waterRows.forEach((r) => { waterQty += bagStackQty(r); });
        res.json({
            success: true,
            periodKey,
            guards,
            hasWater: waterQty > 0,
            waterQty,
        });
    } catch (err) {
        console.error('[API /guard-water-status]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/guard-water-deliver', async (req, res) => {
    const { charId, username, questKey } = req.body;
    const cid = parseInt(charId, 10);
    if (!cid || !username || !questKey) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    if (!GUARD_WATER_QUEST_KEYS.has(questKey)) {
        return res.status(400).json({ success: false, message: '無效的守衛任務' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const periodKey = getDailyPeriodKey();
        const result = await withTransaction(async ({ all, run }) => {
            const doneRows = await all(
                'SELECT id FROM Player_Daily_Quests WHERE char_id = ? AND quest_key = ? AND period_key = ?',
                [cid, questKey, periodKey]
            );
            if (doneRows.length > 0) {
                return { success: false, message: '今日已經完成這個送水任務（朝早六點後重置）' };
            }
            const userRows = await all('SELECT id, gold FROM users WHERE id = ? AND username = ?', [cid, username]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };

            const deducted = await deductBagItem(all, run, username, GUARD_WATER_ITEM_ID, 1);
            if (!deducted.success) return deducted;

            let gold = userRows[0].gold ?? 0;
            gold += GUARD_WATER_REWARD;
            await run('UPDATE users SET gold = ? WHERE id = ?', [gold, cid]);
            await run(
                'INSERT INTO Player_Daily_Quests (char_id, quest_key, period_key) VALUES (?, ?, ?)',
                [cid, questKey, periodKey]
            );

            return {
                success: true,
                gold,
                reward: GUARD_WATER_REWARD,
                questKey,
                periodKey,
            };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /guard-water-deliver]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.get('/daily-lottery-status', async (req, res) => {
    const charId = parseInt(req.query.charId, 10);
    const { username } = req.query;
    if (!charId || !username) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const userRows = await dbAll('SELECT id FROM users WHERE id = ? AND username = ?', [charId, username]);
        if (userRows.length === 0) {
            return res.status(404).json({ success: false, message: '找不到角色' });
        }
        const periodKey = getDailyPeriodKey();
        const rows = await dbAll(
            'SELECT quest_key FROM Player_Daily_Quests WHERE char_id = ? AND period_key = ?',
            [charId, periodKey]
        );
        const completedSet = new Set(rows.map((r) => r.quest_key));
        const waterComplete = DailyLotteryCore.GUARD_KEYS.every((k) => completedSet.has(k));
        const alreadyDrawn = completedSet.has(DailyLotteryCore.LOTTERY_QUEST_KEY);
        res.json({
            success: true,
            periodKey,
            waterComplete,
            alreadyDrawn,
            canSpin: waterComplete && !alreadyDrawn,
        });
    } catch (err) {
        console.error('[API /daily-lottery-status]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/daily-lottery-spin', async (req, res) => {
    const { charId, username, omega0, wheelAngle0, radiusNorm, tangentialSpeed } = req.body || {};
    const cid = parseInt(charId, 10);
    if (!cid || !username) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const periodKey = getDailyPeriodKey();

        let spinOmega = Number(omega0);
        if (!Number.isFinite(spinOmega) || spinOmega <= 0) {
            spinOmega = DailyLotteryCore.omegaFromSwipe({
                tangentialSpeed,
                radiusNorm,
            });
        }
        if (!(spinOmega > 0)) {
            return res.status(400).json({ success: false, message: '要順時針轉呀～', code: 'need_clockwise' });
        }

        const sim = DailyLotteryCore.simulateSpin(spinOmega, wheelAngle0);
        if (!sim.ok) {
            return res.status(400).json({ success: false, message: '要順時針轉呀～', code: 'need_clockwise' });
        }

        const localAngle = DailyLotteryCore.localAngleUnderPointer(sim.finalAngle);
        const prizeKey = DailyLotteryCore.prizeKeyAtLocalAngle(localAngle);
        const resolved = DailyLotteryCore.resolvePrize(prizeKey);
        const segmentIndex = DailyLotteryCore.segmentIndexByKey(prizeKey);

        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id, gold FROM users WHERE id = ? AND username = ?', [cid, username]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };

            const questRows = await all(
                'SELECT quest_key FROM Player_Daily_Quests WHERE char_id = ? AND period_key = ?',
                [cid, periodKey]
            );
            const completedSet = new Set(questRows.map((r) => r.quest_key));
            for (const key of DailyLotteryCore.GUARD_KEYS) {
                if (!completedSet.has(key)) {
                    return { success: false, message: '請先完成今日三門送水任務', code: 'water_incomplete' };
                }
            }
            if (completedSet.has(DailyLotteryCore.LOTTERY_QUEST_KEY)) {
                return { success: false, message: '今日已經抽過獎啦（朝早六點後重置）', code: 'already_drawn' };
            }

            let gold = userRows[0].gold ?? 0;
            const goldGain = Number(resolved.gold) || 0;
            if (goldGain > 0) {
                gold += goldGain;
                await run('UPDATE users SET gold = ? WHERE id = ?', [gold, cid]);
            }

            let grantedItems = [];
            if (resolved.grants && resolved.grants.length) {
                const granted = await grantStackableItems(username, resolved.grants, { all, run });
                if (granted.shortfall && Object.keys(granted.shortfall).length > 0) {
                    const err = new Error('BAG_FULL');
                    err.code = 'BAG_FULL';
                    throw err;
                }
                grantedItems = Array.isArray(granted) ? granted : (granted.items || granted);
            }

            await run(
                'INSERT INTO Player_Daily_Quests (char_id, quest_key, period_key) VALUES (?, ?, ?)',
                [cid, DailyLotteryCore.LOTTERY_QUEST_KEY, periodKey]
            );

            const rewardLabelParts = [];
            if (goldGain > 0) rewardLabelParts.push(`${goldGain}G`);
            for (const g of resolved.grants || []) {
                rewardLabelParts.push(`${getItemDisplayName(g.itemId)}×${g.qty}`);
            }

            return {
                success: true,
                periodKey,
                prizeKey,
                segmentIndex,
                finalAngle: sim.finalAngle,
                duration: sim.duration,
                deltaAngle: sim.deltaAngle,
                gold,
                goldGain,
                grants: resolved.grants || [],
                grantedItems,
                rewardLabel: rewardLabelParts.join('、') || prizeKey,
                itemId: resolved.itemId ?? null,
                level: resolved.level ?? null,
            };
        });

        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        if (err && err.code === 'BAG_FULL') {
            return res.status(400).json({
                success: false,
                message: '背包空位唔夠呀！整理一下再嚟轉寶箱啦。',
                code: 'bag_full',
            });
        }
        console.error('[API /daily-lottery-spin]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.get('/village-chief-gift-status', async (req, res) => {
    const charId = parseInt(req.query.charId, 10);
    const { username } = req.query;
    if (!charId || !username) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const userRows = await dbAll('SELECT id FROM users WHERE id = ? AND username = ?', [charId, username]);
        if (userRows.length === 0) {
            return res.status(404).json({ success: false, message: '找不到角色' });
        }
        const doneRows = await dbAll(
            'SELECT id FROM Player_Daily_Quests WHERE char_id = ? AND quest_key = ? AND period_key = ?',
            [charId, VILLAGE_CHIEF_QUEST_KEY, VILLAGE_CHIEF_PERIOD]
        );
        const completed = doneRows.length > 0;
        const petCount = await countPlayerPets(
            (sql, params) => dbAll(sql, params),
            charId
        );
        const emptyBagSlots = await countEmptyBagSlots(
            (sql, params) => dbAll(sql, params),
            username
        );
        const claim = evaluateVillageChiefClaim(petCount, emptyBagSlots, completed);
        res.json({
            success: true,
            completed,
            petCount,
            emptyBagSlots,
            canClaim: claim.canClaim,
            reason: claim.reason,
        });
    } catch (err) {
        console.error('[API /village-chief-gift-status]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/village-chief-gift-claim', async (req, res) => {
    const { charId, username } = req.body;
    const cid = parseInt(charId, 10);
    if (!cid || !username) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id FROM users WHERE id = ? AND username = ?', [cid, username]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };

            const doneRows = await all(
                'SELECT id FROM Player_Daily_Quests WHERE char_id = ? AND quest_key = ? AND period_key = ?',
                [cid, VILLAGE_CHIEF_QUEST_KEY, VILLAGE_CHIEF_PERIOD]
            );
            if (doneRows.length > 0) {
                return { success: false, message: '你已經領取過村長的初心者禮包了' };
            }

            const petCount = await countPlayerPets(all, cid);
            const emptyBagSlots = await countEmptyBagSlots(all, username);
            const claim = evaluateVillageChiefClaim(petCount, emptyBagSlots, false);
            if (!claim.canClaim) {
                const messages = {
                    pet_full: '寵物欄已滿（最多 5 隻），清出空位再來領取',
                    bag_full: '背包空位不足（需要 4 格），整理後再來領取',
                    both_full: '寵物欄同背包都滿了，整理後再來領取',
                };
                return { success: false, message: messages[claim.reason] || '無法領取禮包' };
            }

            const petResult = await givePetToPlayerTx(cid, VILLAGE_CHIEF_PET, username, { all, run });
            if (!petResult.success) {
                return { success: false, message: petResult.error || '無法發放寵物' };
            }

            for (const itemId of VILLAGE_CHIEF_ITEMS) {
                await grantShopItem(username, itemId, 1, { all, run });
            }

            await run(
                'INSERT INTO Player_Daily_Quests (char_id, quest_key, period_key) VALUES (?, ?, ?)',
                [cid, VILLAGE_CHIEF_QUEST_KEY, VILLAGE_CHIEF_PERIOD]
            );

            return {
                success: true,
                petId: petResult.petId,
                items: VILLAGE_CHIEF_ITEMS,
            };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /village-chief-gift-claim]', err);
        const msg = err.message || 'DB error';
        if (msg.includes('背包已滿')) {
            return res.status(400).json({ success: false, message: '背包空位不足（需要 4 格），整理後再來領取' });
        }
        res.status(500).json({ success: false, message: msg });
    }
});

app.get('/tutorial-status', async (req, res) => {
    const charId = parseInt(req.query.charId, 10);
    if (!charId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const userRows = await dbAll('SELECT level, exp FROM users WHERE id = ?', [charId]);
        if (userRows.length === 0) {
            return res.status(404).json({ success: false, message: '找不到角色' });
        }
        const user = userRows[0];
        const doneRows = await dbAll(
            'SELECT id FROM Player_Daily_Quests WHERE char_id = ? AND quest_key = ? AND period_key = ?',
            [charId, TUTORIAL_DONE_KEY, TUTORIAL_DONE_PERIOD]
        );
        const done = doneRows.length > 0;
        const eligible = !done && Number(user.level) === 1 && Number(user.exp) === 0;
        res.json({ success: true, eligible, done, level: user.level, exp: user.exp });
    } catch (err) {
        console.error('[API /tutorial-status]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/tutorial-complete', async (req, res) => {
    const { charId, username } = req.body;
    const cid = parseInt(charId, 10);
    if (!cid || !username) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id FROM users WHERE id = ? AND username = ?', [cid, username]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };

            const doneRows = await all(
                'SELECT id FROM Player_Daily_Quests WHERE char_id = ? AND quest_key = ? AND period_key = ?',
                [cid, TUTORIAL_DONE_KEY, TUTORIAL_DONE_PERIOD]
            );
            if (doneRows.length > 0) {
                return { success: false, message: '已完成新手教學' };
            }

            const emptyBagSlots = await countEmptyBagSlots(all, username);
            if (emptyBagSlots < 1) {
                return { success: false, message: '背包空位不足，整理後再領取獎勵' };
            }

            const granted = await grantTutorialRing(username, { all, run });
            await run(
                'INSERT INTO Player_Daily_Quests (char_id, quest_key, period_key) VALUES (?, ?, ?)',
                [cid, TUTORIAL_DONE_KEY, TUTORIAL_DONE_PERIOD]
            );
            return { success: true, itemId: granted.itemId, slotId: granted.slotId };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /tutorial-complete]', err);
        const msg = err.message || 'DB error';
        if (msg.includes('背包已滿')) {
            return res.status(400).json({ success: false, message: '背包空位不足，整理後再領取獎勵' });
        }
        res.status(500).json({ success: false, message: msg });
    }
});

app.post('/tutorial-grant-gold', async (req, res) => {
    const { charId, amount } = req.body;
    const cid = parseInt(charId, 10);
    const goldAmount = Math.max(0, parseInt(amount, 10) || 0);
    if (!cid || goldAmount <= 0) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id, gold FROM users WHERE id = ?', [cid]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };

            const doneRows = await all(
                'SELECT id FROM Player_Daily_Quests WHERE char_id = ? AND quest_key = ? AND period_key = ?',
                [cid, TUTORIAL_GOLD_KEY, TUTORIAL_DONE_PERIOD]
            );
            if (doneRows.length > 0) {
                return { success: true, alreadyGranted: true, gold: userRows[0].gold };
            }

            await run('UPDATE users SET gold = COALESCE(gold, 0) + ? WHERE id = ?', [goldAmount, cid]);
            await run(
                'INSERT INTO Player_Daily_Quests (char_id, quest_key, period_key) VALUES (?, ?, ?)',
                [cid, TUTORIAL_GOLD_KEY, TUTORIAL_DONE_PERIOD]
            );
            const updated = await all('SELECT gold FROM users WHERE id = ?', [cid]);
            return { success: true, gold: updated[0]?.gold ?? 0, granted: goldAmount };
        });
        res.json(result);
    } catch (err) {
        console.error('[API /tutorial-grant-gold]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/tutorial-grant-seal-ball', async (req, res) => {
    const { charId, username } = req.body;
    const cid = parseInt(charId, 10);
    const uname = String(username || '').trim();
    if (!cid || !uname) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id, username FROM users WHERE id = ?', [cid]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            const owner = userRows[0].username || uname;

            const doneRows = await all(
                'SELECT id FROM Player_Daily_Quests WHERE char_id = ? AND quest_key = ? AND period_key = ?',
                [cid, TUTORIAL_SEAL_BALL_KEY, TUTORIAL_DONE_PERIOD]
            );
            if (doneRows.length > 0) {
                return { success: true, alreadyGranted: true, itemId: TUTORIAL_SEAL_BALL_ITEM, qty: 1 };
            }

            await grantShopItem(owner, TUTORIAL_SEAL_BALL_ITEM, 1, { all, run });
            await run(
                'INSERT INTO Player_Daily_Quests (char_id, quest_key, period_key) VALUES (?, ?, ?)',
                [cid, TUTORIAL_SEAL_BALL_KEY, TUTORIAL_DONE_PERIOD]
            );
            return { success: true, itemId: TUTORIAL_SEAL_BALL_ITEM, qty: 1 };
        });
        res.json(result);
    } catch (err) {
        console.error('[API /tutorial-grant-seal-ball]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.get('/adventure-quest-status', async (req, res) => {
    const charId = parseInt(req.query.charId, 10);
    const { username } = req.query;
    if (!charId || !username) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const userRows = await dbAll('SELECT * FROM users WHERE id = ? AND username = ?', [charId, username]);
        if (userRows.length === 0) {
            return res.status(404).json({ success: false, message: '找不到角色' });
        }
        const user = userRows[0];
        const isAdventurer = user.is_adventurer === 1;
        const reputation = user.reputation ?? 0;
        const rankInfo = computeAdvRank(reputation, isAdventurer);
        const periodKey = getDailyPeriodKey();
        const dailyRows = await dbAll(
            'SELECT quest_key FROM Player_Daily_Quests WHERE char_id = ? AND period_key = ?',
            [charId, periodKey]
        );
        const completedSet = new Set(dailyRows.map((r) => r.quest_key));
        const quests = [];
        for (const def of ADVENTURE_ALL_QUESTS) {
            const ownedQty = await countBagItemQty(
                (sql, params) => dbAll(sql, params),
                username,
                def.itemId
            );
            const completed = def.type === 'daily' ? completedSet.has(def.questKey) : false;
            const requiredRank = def.requiredRank || 1;
            const locked = rankInfo.rank < requiredRank;
            quests.push({
                ...def,
                requiredRank,
                completed,
                locked,
                ownedQty,
                canTurnIn: !locked && !completed && ownedQty >= def.qty,
            });
        }
        const sortedQuests = sortAdventureQuestsForDisplay(quests, rankInfo.rank, `${charId}_${periodKey}`);
        res.json({
            success: true,
            isAdventurer,
            reputation,
            advRank: rankInfo.rank,
            rankLabel: rankInfo.rankLabel,
            showAdvTitle: user.show_adv_title !== 0,
            periodKey,
            quests: sortedQuests,
            questCount: sortedQuests.length,
            questSchema: 2,
            gold: user.gold ?? 0,
        });
    } catch (err) {
        console.error('[API /adventure-quest-status]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/adventurer-register', async (req, res) => {
    const { charId, username } = req.body;
    const cid = parseInt(charId, 10);
    if (!cid || !username) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const userRows = await dbAll('SELECT id, is_adventurer, reputation FROM users WHERE id = ? AND username = ?', [cid, username]);
        if (userRows.length === 0) {
            return res.status(404).json({ success: false, message: '找不到角色' });
        }
        if (userRows[0].is_adventurer === 1) {
            const rankInfo = computeAdvRank(userRows[0].reputation || 0, true);
            return res.json({
                success: true,
                alreadyRegistered: true,
                advRank: rankInfo.rank,
                rankLabel: rankInfo.rankLabel,
            });
        }
        await dbRun('UPDATE users SET is_adventurer = 1, adv_rank = 1 WHERE id = ?', [cid]);
        await broadcastPlayerUpdate(cid);
        res.json({
            success: true,
            advRank: 1,
            rankLabel: 'F級冒險家',
        });
    } catch (err) {
        console.error('[API /adventurer-register]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/adventure-quest-turnin', async (req, res) => {
    const { charId, username, questKey } = req.body;
    const cid = parseInt(charId, 10);
    if (!cid || !username || !questKey) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    if (!ADVENTURE_QUEST_KEYS.has(questKey)) {
        return res.status(400).json({ success: false, message: '無效的討伐任務' });
    }
    const questDef = findAdventureQuest(questKey);
    if (!questDef) {
        return res.status(400).json({ success: false, message: '無效的討伐任務' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const periodKey = getDailyPeriodKey();
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT * FROM users WHERE id = ? AND username = ?', [cid, username]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            const user = userRows[0];
            if (user.is_adventurer !== 1) {
                return { success: false, message: '請先註冊成為冒險者' };
            }

            // 🔒 防禦優化修正 2：加載 FOR UPDATE 前做一次輕量化快速物品量校驗，大幅緩解高併發死鎖
            const preCheckQty = await countBagItemQty(all, username, questDef.itemId);
            if (preCheckQty < questDef.qty) {
                return { success: false, message: `${questDef.itemName}不足（需要 ${questDef.qty} 個）` };
            }

            const requiredRank = questDef.requiredRank || 1;
            const playerRank = computeAdvRank(user.reputation || 0, true).rank;
            if (playerRank < requiredRank) {
                const needLabel = ADVENTURE_RANK_LABELS[requiredRank - 1] || 'E';
                return { success: false, message: `需要 ${needLabel}級冒險家才能提交此任務` };
            }
            if (questDef.type === 'daily') {
                const doneRows = await all(
                    'SELECT id FROM Player_Daily_Quests WHERE char_id = ? AND quest_key = ? AND period_key = ? FOR UPDATE',
                    [cid, questKey, periodKey]
                );
                if (doneRows.length > 0) {
                    return { success: false, message: '今日已完成此每日任務（朝早六點後重置）' };
                }
            }
            await lockBagItemRows(all, username, questDef.itemId);
            const ownedQty = await countBagItemQty(all, username, questDef.itemId);
            if (ownedQty < questDef.qty) {
                return { success: false, message: `${questDef.itemName}不足（需要 ${questDef.qty} 個）` };
            }
            const deducted = await deductBagItemsQty(all, run, username, questDef.itemId, questDef.qty, questDef.itemName);
            if (!deducted.success) return deducted;

            const prevRank = computeAdvRank(user.reputation || 0, true).rank;
            let gold = user.gold ?? 0;
            let reputation = user.reputation ?? 0;
            const questReward = Number(questDef.reward ?? questDef.price ?? 0) || 0;
            gold += questReward;
            reputation += questReward;
            const newRankInfo = computeAdvRank(reputation, true);
            await run(
                'UPDATE users SET gold = ?, reputation = ?, adv_rank = ? WHERE id = ?',
                [gold, reputation, newRankInfo.rank, cid]
            );
            if (questDef.type === 'daily') {
                await run(
                    'INSERT INTO Player_Daily_Quests (char_id, quest_key, period_key) VALUES (?, ?, ?)',
                    [cid, questKey, periodKey]
                );
            }
            return {
                success: true,
                gold,
                reputation,
                reward: questReward,
                advRank: newRankInfo.rank,
                rankLabel: newRankInfo.rankLabel,
                rankUp: newRankInfo.rank > prevRank,
                prevRankLabel: computeAdvRank(user.reputation || 0, true).rankLabel,
                questKey,
            };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /adventure-quest-turnin]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/set-show-adv-title', async (req, res) => {
    const { charId, show } = req.body;
    const cid = parseInt(charId, 10);
    if (!cid || show === undefined) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const showVal = show ? 1 : 0;
        await dbRun('UPDATE users SET show_adv_title = ? WHERE id = ?', [showVal, cid]);
        await broadcastPlayerUpdate(cid);
        const userRows = await dbAll('SELECT is_adventurer, reputation, show_adv_title FROM users WHERE id = ?', [cid]);
        const user = userRows[0] || {};
        res.json({
            success: true,
            showAdvTitle: showVal === 1,
            advTitleLabel: getAdvTitleLabelFromUser(user),
        });
    } catch (err) {
        console.error('[API /set-show-adv-title]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

const PLAYER_SETTINGS_DEFAULTS = {
    bgm_volume: 5,
    sfx_volume: 5,
    party_invite: 'always',
    trade_invite: 'always',
    pvp_invite: 'ask',
    friend_invite: 'always',
    opening_camera: 'default',
    enemy_select_camera: 'on',
    battle_camera: 'default',
};

const INVITE_POLICY_SET = new Set(['always', 'ask', 'deny']);
const CAMERA_SHOT_SET = new Set(['default', 'shot1', 'shot2', 'shot3']);
const ON_OFF_SET = new Set(['on', 'off']);

function normalizePlayerSettingsRow(row) {
    const s = { ...PLAYER_SETTINGS_DEFAULTS, ...(row || {}) };
    s.bgm_volume = Math.max(0, Math.min(10, parseInt(s.bgm_volume, 10) || 5));
    s.sfx_volume = Math.max(0, Math.min(10, parseInt(s.sfx_volume, 10) || 5));
    if (!INVITE_POLICY_SET.has(s.party_invite)) s.party_invite = 'always';
    if (!INVITE_POLICY_SET.has(s.trade_invite)) s.trade_invite = 'always';
    if (!INVITE_POLICY_SET.has(s.pvp_invite)) s.pvp_invite = 'ask';
    if (!INVITE_POLICY_SET.has(s.friend_invite)) s.friend_invite = 'always';
    if (!CAMERA_SHOT_SET.has(s.opening_camera)) s.opening_camera = 'default';
    if (!ON_OFF_SET.has(s.enemy_select_camera)) s.enemy_select_camera = 'on';
    if (!CAMERA_SHOT_SET.has(s.battle_camera)) s.battle_camera = 'default';
    delete s.char_id;
    delete s.updated_at;
    return s;
}

async function getPlayerSettings(charId) {
    const cid = parseInt(charId, 10);
    if (!cid) return { ...PLAYER_SETTINGS_DEFAULTS };
    try {
        const rows = await dbAll('SELECT * FROM Player_Settings WHERE char_id = ?', [cid]);
        if (!rows || !rows[0]) return { ...PLAYER_SETTINGS_DEFAULTS };
        return normalizePlayerSettingsRow(rows[0]);
    } catch (err) {
        console.warn('[getPlayerSettings]', err.message || err);
        return { ...PLAYER_SETTINGS_DEFAULTS };
    }
}

app.get('/player-settings/:charId', async (req, res) => {
    const cid = parseInt(req.params.charId, 10);
    if (!cid) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        const settings = await getPlayerSettings(cid);
        res.json({ success: true, settings });
    } catch (err) {
        console.error('[API GET /player-settings]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/player-settings', async (req, res) => {
    const body = req.body || {};
    const cid = parseInt(body.charId, 10);
    if (!cid) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        const cur = await getPlayerSettings(cid);
        const next = { ...cur };
        if (body.bgm_volume != null) next.bgm_volume = Math.max(0, Math.min(10, parseInt(body.bgm_volume, 10)));
        if (body.sfx_volume != null) next.sfx_volume = Math.max(0, Math.min(10, parseInt(body.sfx_volume, 10)));
        if (body.party_invite != null && INVITE_POLICY_SET.has(body.party_invite)) next.party_invite = body.party_invite;
        if (body.trade_invite != null && INVITE_POLICY_SET.has(body.trade_invite)) next.trade_invite = body.trade_invite;
        if (body.pvp_invite != null && INVITE_POLICY_SET.has(body.pvp_invite)) next.pvp_invite = body.pvp_invite;
        if (body.friend_invite != null && INVITE_POLICY_SET.has(body.friend_invite)) next.friend_invite = body.friend_invite;
        if (body.opening_camera != null && CAMERA_SHOT_SET.has(body.opening_camera)) next.opening_camera = body.opening_camera;
        if (body.enemy_select_camera != null && ON_OFF_SET.has(body.enemy_select_camera)) next.enemy_select_camera = body.enemy_select_camera;
        if (body.battle_camera != null && CAMERA_SHOT_SET.has(body.battle_camera)) next.battle_camera = body.battle_camera;

        await dbRun(
            `INSERT INTO Player_Settings
                (char_id, bgm_volume, sfx_volume, party_invite, trade_invite, pvp_invite, friend_invite,
                 opening_camera, enemy_select_camera, battle_camera)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                bgm_volume = VALUES(bgm_volume),
                sfx_volume = VALUES(sfx_volume),
                party_invite = VALUES(party_invite),
                trade_invite = VALUES(trade_invite),
                pvp_invite = VALUES(pvp_invite),
                friend_invite = VALUES(friend_invite),
                opening_camera = VALUES(opening_camera),
                enemy_select_camera = VALUES(enemy_select_camera),
                battle_camera = VALUES(battle_camera)`,
            [
                cid, next.bgm_volume, next.sfx_volume,
                next.party_invite, next.trade_invite, next.pvp_invite, next.friend_invite,
                next.opening_camera, next.enemy_select_camera, next.battle_camera,
            ]
        );
        res.json({ success: true, settings: next });
    } catch (err) {
        console.error('[API POST /player-settings]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/shop-sell', async (req, res) => {
    const { username, instanceId, quantity } = req.body;
    const qty = parseInt(quantity, 10);
    const instId = parseInt(instanceId, 10);
    if (!username || !instId || !qty || qty < 1) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const rows = await all(
                'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                [instId, username]
            );
            if (rows.length === 0) return { success: false, message: '找不到物品' };
            const row = rows[0];
            const slot = Number(row.slot_id);
            if (slot < 0 || slot > 19) return { success: false, message: '請先卸下裝備再出售' };
            const itemId = Number(row.item_id);
            const unitPrice = getItemSellPrice(itemId, row);
            if (unitPrice == null) return { success: false, message: '此物品無法出售' };
            const have = Number(row.quantity) || 1;
            if (qty > have) return { success: false, message: '數量不足' };
            const meta = getItemStackMeta(itemId);
            if (meta.stackable === false && qty !== 1) {
                return { success: false, message: '此物品只能整件出售' };
            }
            const earned = unitPrice * qty;
            const userRows = await all('SELECT gold FROM users WHERE username = ?', [username]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            let gold = (userRows[0].gold ?? 0) + earned;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);
            if (qty >= have) {
                await run('DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?', [instId, username]);
            } else {
                await run(
                    'UPDATE Player_Inventory SET quantity = quantity - ? WHERE instance_id = ? AND username = ?',
                    [qty, instId, username]
                );
            }
            return { success: true, gold, earned, itemId, quantity: qty };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        res.json(result);
    } catch (err) {
        console.error('[API /shop-sell]', err);
        res.status(500).json({ success: false, message: 'DB error' });
    }
});

app.get(['/shop-consign/market', '/weapon-consign/market'], async (req, res) => {
    const shopType = normalizeConsignShopType(req.query.shopType || req.query.shop || 'weapon');
    if (!shopType) {
        return res.status(400).json({ success: false, message: '無效的商店類型' });
    }
    try {
        const rows = await dbAll(
            `SELECT * FROM Weapon_Consignments
             WHERE status = 'active' AND expires_at > NOW() AND shop_type = ?
             ORDER BY expires_at ASC
             LIMIT 200`,
            [shopType]
        );
        res.json({
            success: true,
            shopType,
            listings: rows.map((r) => formatConsignmentListing(r)),
        });
    } catch (err) {
        console.error('[API /shop-consign/market]', err);
        res.status(500).json({ success: false, message: 'DB error' });
    }
});

app.get(['/shop-consign/mine', '/weapon-consign/mine'], async (req, res) => {
    const username = req.query.username;
    const shopType = normalizeConsignShopType(req.query.shopType || req.query.shop || 'weapon');
    if (!username || !shopType) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const rows = await dbAll(
            `SELECT * FROM Weapon_Consignments
             WHERE seller_username = ?
               AND shop_type = ?
               AND status IN ('active', 'sold')
             ORDER BY
               CASE status WHEN 'sold' THEN 0 ELSE 1 END,
               expires_at ASC
             LIMIT 50`,
            [username, shopType]
        );
        res.json({
            success: true,
            shopType,
            listings: rows.map((r) => formatConsignmentListing(r, { includeExpiredFlag: true })),
            maxSlots: SHOP_CONSIGN_MAX,
        });
    } catch (err) {
        console.error('[API /shop-consign/mine]', err);
        res.status(500).json({ success: false, message: 'DB error' });
    }
});

app.post(['/shop-consign/list', '/weapon-consign/list'], async (req, res) => {
    const { username, instanceId, price, quantity, shopType: rawShopType } = req.body;
    const shopType = normalizeConsignShopType(rawShopType || 'weapon');
    const instId = parseInt(instanceId, 10);
    const askPrice = parseInt(price, 10);
    const askQty = Math.max(1, parseInt(quantity, 10) || 1);
    if (!username || !instId || !askPrice || askPrice < 1 || !shopType) {
        return res.status(400).json({ success: false, message: '參數不全或售價無效' });
    }
    if (askPrice > 99999999) {
        return res.status(400).json({ success: false, message: '售價過高' });
    }
    const fee = consignFeeForPrice(askPrice);
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const activeRows = await all(
                `SELECT COUNT(*) AS cnt FROM Weapon_Consignments
                 WHERE seller_username = ? AND shop_type = ? AND status IN ('active', 'sold')`,
                [username, shopType]
            );
            const activeCnt = Number(activeRows[0]?.cnt) || 0;
            if (activeCnt >= SHOP_CONSIGN_MAX) {
                return { success: false, message: `寄賣欄已滿（最多 ${SHOP_CONSIGN_MAX} 格）` };
            }

            const invRows = await all(
                'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ? FOR UPDATE',
                [instId, username]
            );
            if (invRows.length === 0) return { success: false, message: '找不到物品' };
            const inv = invRows[0];
            const slot = Number(inv.slot_id);
            if (slot < 0 || slot > 19) return { success: false, message: '請先卸下裝備再寄賣' };
            const itemId = Number(inv.item_id);
            if (!isConsignableForShop(shopType, itemId)) {
                return { success: false, message: consignRejectMessage(shopType) };
            }
            const have = Number(inv.quantity) || 1;
            const meta = getItemStackMeta(itemId);
            let qty = askQty;
            if (meta.stackable === false) {
                if (askQty !== 1) return { success: false, message: '此物品只能整件寄賣' };
                qty = 1;
            } else if (qty > have) {
                return { success: false, message: '數量不足' };
            }

            const userRows = await all(
                'SELECT gold, char_name FROM users WHERE username = ? FOR UPDATE',
                [username]
            );
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            let gold = userRows[0].gold ?? 0;
            if (gold < fee) {
                return { success: false, message: `金幣不足，需先付手續費 ${fee}G` };
            }
            gold -= fee;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);

            if (qty >= have) {
                await run(
                    'DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                    [instId, username]
                );
            } else {
                await run(
                    'UPDATE Player_Inventory SET quantity = quantity - ? WHERE instance_id = ? AND username = ?',
                    [qty, instId, username]
                );
            }

            const charName = userRows[0].char_name || username;
            const ins = await run(
                `INSERT INTO Weapon_Consignments (
                    seller_username, seller_char_name, shop_type,
                    item_id, quantity, current_dur, max_dur,
                    atk, def, ext_mag, ext_str, ext_tgh, ext_agi, ext_vit, creator_name,
                    price, fee_paid, status, expires_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', DATE_ADD(NOW(), INTERVAL ${SHOP_CONSIGN_DAYS} DAY))`,
                [
                    username,
                    charName,
                    shopType,
                    itemId,
                    qty,
                    inv.current_dur ?? null,
                    inv.max_dur ?? null,
                    inv.atk ?? 0,
                    inv.def ?? 0,
                    inv.ext_mag ?? 0,
                    inv.ext_str ?? 0,
                    inv.ext_tgh ?? 0,
                    inv.ext_agi ?? 0,
                    inv.ext_vit ?? 0,
                    inv.creator_name || null,
                    askPrice,
                    fee,
                ]
            );

            const listingRows = await all('SELECT * FROM Weapon_Consignments WHERE id = ?', [ins.lastID]);
            return {
                success: true,
                gold,
                fee,
                listing: listingRows[0]
                    ? formatConsignmentListing(listingRows[0], { includeExpiredFlag: true })
                    : null,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /shop-consign/list]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post(['/shop-consign/buy', '/weapon-consign/buy'], async (req, res) => {
    const { username, listingId } = req.body;
    const lid = parseInt(listingId, 10);
    if (!username || !lid) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const listRows = await all(
                'SELECT * FROM Weapon_Consignments WHERE id = ? FOR UPDATE',
                [lid]
            );
            if (listRows.length === 0) return { success: false, message: '找不到寄賣物' };
            const listing = listRows[0];
            if (listing.status !== 'active') {
                return { success: false, message: '此寄賣已不可購買' };
            }
            if (new Date(listing.expires_at).getTime() < Date.now()) {
                return { success: false, message: '此寄賣已過期' };
            }
            if (listing.seller_username === username) {
                return { success: false, message: '不可購買自己的寄賣' };
            }

            const price = Number(listing.price);
            const userRows = await all(
                'SELECT gold FROM users WHERE username = ? FOR UPDATE',
                [username]
            );
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            let gold = userRows[0].gold ?? 0;
            if (gold < price) {
                return { success: false, message: `金幣不足 ${price}G` };
            }
            gold -= price;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);

            await grantInventorySnapshot(username, listing, { all, run });
            await run(
                `UPDATE Weapon_Consignments
                 SET status = 'sold', sold_at = NOW()
                 WHERE id = ?`,
                [lid]
            );

            return {
                success: true,
                gold,
                price,
                itemId: Number(listing.item_id),
                itemName: getItemDisplayName(listing.item_id),
                quantity: Number(listing.quantity) || 1,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /shop-consign/buy]', err);
        const msg = err.message === '背包已滿' ? '背包已滿' : (err.message || 'DB error');
        res.status(err.message === '背包已滿' ? 400 : 500).json({ success: false, message: msg });
    }
});

app.post(['/shop-consign/reclaim', '/weapon-consign/reclaim'], async (req, res) => {
    const { username, listingId } = req.body;
    const lid = parseInt(listingId, 10);
    if (!username || !lid) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const listRows = await all(
                'SELECT * FROM Weapon_Consignments WHERE id = ? FOR UPDATE',
                [lid]
            );
            if (listRows.length === 0) return { success: false, message: '找不到寄賣物' };
            const listing = listRows[0];
            if (listing.seller_username !== username) {
                return { success: false, message: '無權操作' };
            }
            if (listing.status !== 'active') {
                return { success: false, message: '此寄賣無法收回' };
            }

            await grantInventorySnapshot(username, listing, { all, run });
            await run(
                `UPDATE Weapon_Consignments SET status = 'reclaimed' WHERE id = ?`,
                [lid]
            );
            return {
                success: true,
                itemId: Number(listing.item_id),
                itemName: getItemDisplayName(listing.item_id),
                quantity: Number(listing.quantity) || 1,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /shop-consign/reclaim]', err);
        const msg = err.message === '背包已滿' ? '背包已滿' : (err.message || 'DB error');
        res.status(err.message === '背包已滿' ? 400 : 500).json({ success: false, message: msg });
    }
});

app.post(['/shop-consign/claim', '/weapon-consign/claim'], async (req, res) => {
    const { username, listingId } = req.body;
    const lid = parseInt(listingId, 10);
    if (!username || !lid) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const listRows = await all(
                'SELECT * FROM Weapon_Consignments WHERE id = ? FOR UPDATE',
                [lid]
            );
            if (listRows.length === 0) return { success: false, message: '找不到寄賣物' };
            const listing = listRows[0];
            if (listing.seller_username !== username) {
                return { success: false, message: '無權操作' };
            }
            if (listing.status !== 'sold') {
                return { success: false, message: '尚未售出或已領取' };
            }
            const payout = Number(listing.price);
            const userRows = await all(
                'SELECT gold FROM users WHERE username = ? FOR UPDATE',
                [username]
            );
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            let gold = (userRows[0].gold ?? 0) + payout;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);
            await run(
                `UPDATE Weapon_Consignments SET status = 'claimed' WHERE id = ?`,
                [lid]
            );
            return { success: true, gold, earned: payout };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /shop-consign/claim]', err);
        res.status(500).json({ success: false, message: 'DB error' });
    }
});

app.get('/pet-consign/market', async (req, res) => {
    const username = String(req.query.username || '').trim();
    try {
        await withTransaction(async ({ all, run }) => {
            await softExpirePetConsignments({ all, run });
        });
        const rows = await dbAll(
            `SELECT * FROM Pet_Consignments
             WHERE status = 'active' AND expires_at > NOW()
             ORDER BY expires_at ASC
             LIMIT 200`
        );
        const formatted = rows.map((r) => formatPetConsignment(r, {
            isOwn: username ? r.seller_username === username : false,
        }));
        const byExpiring = [...formatted];
        const byNewest = [...formatted].sort((a, b) => {
            const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return bt - at;
        });
        res.json({ success: true, byExpiring, byNewest });
    } catch (err) {
        console.error('[API /pet-consign/market]', err);
        res.status(500).json({ success: false, message: 'DB error' });
    }
});

app.get('/pet-consign/mine', async (req, res) => {
    const username = String(req.query.username || '').trim();
    const charId = parseInt(req.query.charId, 10);
    if (!username || !charId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        await withTransaction(async ({ all, run }) => {
            await softExpirePetConsignments({ all, run });
        });
        const rows = await dbAll(
            `SELECT * FROM Pet_Consignments
             WHERE seller_username = ?
               AND status IN ('active', 'sold')
             ORDER BY
               CASE status WHEN 'sold' THEN 0 ELSE 1 END,
               expires_at ASC
             LIMIT 20`,
            [username]
        );
        const ownedRows = await dbAll(
            `SELECT * FROM Player_Pets
             WHERE owner_id = ? AND COALESCE(in_bank, 0) = 0
             ORDER BY pet_id ASC`,
            [charId]
        );
        const pets = ownedRows.map((pet) => {
            const fmt = formatBankPetRow(pet);
            let commands = [];
            try {
                commands = parsePetJsonField(pet.ai_commands, []);
            } catch (_) {}
            return { ...fmt, ai_commands: Array.isArray(commands) ? commands : [] };
        });
        const userRows = await dbAll('SELECT gold FROM users WHERE username = ?', [username]);
        res.json({
            success: true,
            listings: rows.map((r) => formatPetConsignment(r)),
            pets,
            maxSlots: PET_CONSIGN_MAX,
            gold: userRows[0]?.gold ?? 0,
        });
    } catch (err) {
        console.error('[API /pet-consign/mine]', err);
        res.status(500).json({ success: false, message: 'DB error' });
    }
});

app.post('/pet-consign/list', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const charId = parseInt(req.body?.charId, 10);
    const petId = parseInt(req.body?.petId, 10);
    const askPrice = parseInt(req.body?.price, 10);
    if (!username || !charId || !petId || !askPrice || askPrice < 1) {
        return res.status(400).json({ success: false, message: '參數不全或售價無效' });
    }
    if (askPrice > 99999999) {
        return res.status(400).json({ success: false, message: '售價過高' });
    }
    const fee = consignFeeForPrice(askPrice);
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all(
                'SELECT id, gold, char_name FROM users WHERE username = ? AND id = ? FOR UPDATE',
                [username, charId]
            );
            if (!userRows.length) return { success: false, message: '找不到角色' };
            const user = userRows[0];

            const activeRows = await all(
                `SELECT COUNT(*) AS cnt FROM Pet_Consignments
                 WHERE seller_username = ? AND status IN ('active', 'sold')`,
                [username]
            );
            if ((Number(activeRows[0]?.cnt) || 0) >= PET_CONSIGN_MAX) {
                return { success: false, message: `寄賣欄已滿（最多 ${PET_CONSIGN_MAX} 格）` };
            }

            const petRows = await all(
                'SELECT * FROM Player_Pets WHERE pet_id = ? AND owner_id = ? FOR UPDATE',
                [petId, charId]
            );
            if (!petRows.length) return { success: false, message: '找不到寵物' };
            const pet = petRows[0];
            if (Number(pet.is_active) === 1) {
                return { success: false, message: '出戰中寵物不可寄賣，請先收回' };
            }
            if (Number(pet.in_bank) === 1) {
                return { success: false, message: '銀行中寵物不可寄賣' };
            }

            let gold = user.gold ?? 0;
            if (gold < fee) {
                return { success: false, message: `金幣不足，需先付手續費 ${fee}G` };
            }
            gold -= fee;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);

            const bpJson = typeof pet.bp === 'string' ? pet.bp : JSON.stringify(parsePetJsonField(pet.bp, {}));
            let cmds = pet.ai_commands;
            if (!cmds || cmds === '[]' || cmds === '') {
                cmds = JSON.stringify(generateAndShuffleAICommands());
            } else if (typeof cmds !== 'string') {
                cmds = JSON.stringify(cmds);
            }

            const ins = await run(
                `INSERT INTO Pet_Consignments (
                    seller_username, seller_char_name, seller_char_id, source_pet_id,
                    monster_id, pet_name, creator_name, level, hp, mp, exp, bp, ai_commands,
                    scale, skin, monster_attrs_json, skills_json,
                    captured_level, captured_hp, captured_mp, captured_at,
                    price, fee_paid, status, expires_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active',
                    DATE_ADD(NOW(), INTERVAL ${PET_CONSIGN_DAYS} DAY))`,
                [
                    username,
                    user.char_name || username,
                    charId,
                    pet.pet_id,
                    pet.monster_id,
                    pet.pet_name,
                    pet.creator_name || null,
                    Number(pet.level) || 1,
                    Number(pet.hp) || 1,
                    Number(pet.mp) || 0,
                    Number(pet.exp) || 0,
                    bpJson,
                    cmds,
                    normalizePetScale(pet.scale, 1),
                    pet.skin || null,
                    pet.monster_attrs_json || null,
                    pet.skills_json || null,
                    pet.captured_level != null ? Number(pet.captured_level) : null,
                    pet.captured_hp != null ? Number(pet.captured_hp) : null,
                    pet.captured_mp != null ? Number(pet.captured_mp) : null,
                    pet.captured_at || null,
                    askPrice,
                    fee,
                ]
            );

            await run('DELETE FROM Player_Pets WHERE pet_id = ? AND owner_id = ?', [petId, charId]);
            await clearPetIdFromUserFormation(charId, petId, { txDb: { all, run } });

            const listingRows = await all('SELECT * FROM Pet_Consignments WHERE id = ?', [ins.lastID]);
            return {
                success: true,
                gold,
                fee,
                listing: listingRows[0] ? formatPetConsignment(listingRows[0]) : null,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /pet-consign/list]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/pet-consign/buy', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const charId = parseInt(req.body?.charId, 10);
    const listingId = parseInt(req.body?.listingId, 10);
    if (!username || !charId || !listingId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const listRows = await all(
                'SELECT * FROM Pet_Consignments WHERE id = ? FOR UPDATE',
                [listingId]
            );
            if (!listRows.length) return { success: false, message: '找不到寄賣寵物' };
            const listing = listRows[0];
            if (listing.status !== 'active') {
                return { success: false, message: '此寄賣已不可購買' };
            }
            if (new Date(listing.expires_at).getTime() < Date.now()) {
                return { success: false, message: '此寄賣已過期' };
            }
            if (listing.seller_username === username) {
                return { success: false, message: '不可購買自己的寄賣' };
            }

            const petCount = await countPlayerPets(all, charId);
            if (petCount >= PET_OWN_MAX) {
                return { success: false, message: `寵物欄已滿（最多 ${PET_OWN_MAX} 隻）` };
            }

            const price = Number(listing.price);
            const userRows = await all(
                'SELECT gold FROM users WHERE username = ? AND id = ? FOR UPDATE',
                [username, charId]
            );
            if (!userRows.length) return { success: false, message: '找不到角色' };
            let gold = userRows[0].gold ?? 0;
            if (gold < price) {
                return { success: false, message: `金幣不足 ${price}G` };
            }
            gold -= price;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);

            const newPetId = await insertPetFromConsignRow(listing, charId, { run });
            await run(
                `UPDATE Pet_Consignments SET status = 'sold', sold_at = NOW() WHERE id = ?`,
                [listingId]
            );

            return {
                success: true,
                gold,
                price,
                petId: newPetId,
                petName: listing.pet_name || listing.monster_id,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /pet-consign/buy]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/pet-consign/reclaim', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const charId = parseInt(req.body?.charId, 10);
    const listingId = parseInt(req.body?.listingId, 10);
    if (!username || !charId || !listingId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const listRows = await all(
                'SELECT * FROM Pet_Consignments WHERE id = ? FOR UPDATE',
                [listingId]
            );
            if (!listRows.length) return { success: false, message: '找不到寄賣寵物' };
            const listing = listRows[0];
            if (listing.seller_username !== username || Number(listing.seller_char_id) !== charId) {
                return { success: false, message: '無權操作' };
            }
            if (listing.status !== 'active') {
                return { success: false, message: '此寄賣無法收回' };
            }

            const petCount = await countPlayerPets(all, charId);
            if (petCount >= PET_OWN_MAX) {
                return { success: false, message: `寵物欄已滿（最多 ${PET_OWN_MAX} 隻）` };
            }

            const newPetId = await insertPetFromConsignRow(listing, charId, { run });
            await run(`UPDATE Pet_Consignments SET status = 'reclaimed' WHERE id = ?`, [listingId]);
            return {
                success: true,
                petId: newPetId,
                petName: listing.pet_name || listing.monster_id,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /pet-consign/reclaim]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/pet-consign/claim', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const listingId = parseInt(req.body?.listingId, 10);
    if (!username || !listingId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const listRows = await all(
                'SELECT * FROM Pet_Consignments WHERE id = ? FOR UPDATE',
                [listingId]
            );
            if (!listRows.length) return { success: false, message: '找不到寄賣物' };
            const listing = listRows[0];
            if (listing.seller_username !== username) {
                return { success: false, message: '無權操作' };
            }
            if (listing.status !== 'sold') {
                return { success: false, message: '尚未售出或已領取' };
            }
            const payout = Number(listing.price);
            const userRows = await all(
                'SELECT gold FROM users WHERE username = ? FOR UPDATE',
                [username]
            );
            if (!userRows.length) return { success: false, message: '找不到角色' };
            let gold = (userRows[0].gold ?? 0) + payout;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);
            await run(`UPDATE Pet_Consignments SET status = 'claimed' WHERE id = ?`, [listingId]);
            return { success: true, gold, earned: payout };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /pet-consign/claim]', err);
        res.status(500).json({ success: false, message: 'DB error' });
    }
});

app.get('/bank/status', async (req, res) => {
    const username = String(req.query.username || '').trim();
    const charId = parseInt(req.query.charId, 10);
    if (!username || !charId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const users = await dbAll(
            'SELECT id, gold, bank_unlocked, char_name FROM users WHERE username = ? AND id = ?',
            [username, charId]
        );
        if (!users.length) return res.status(404).json({ success: false, message: '找不到角色' });
        const user = users[0];
        const bankUnlocked = Number(user.bank_unlocked) === 1;
        let items = [];
        let petsOwned = [];
        let petsBanked = [];
        if (bankUnlocked) {
            const itemRows = await dbAll(
                'SELECT * FROM Player_Bank_Items WHERE username = ? ORDER BY slot_id ASC',
                [username]
            );
            items = itemRows.map(formatBankItemRow);
            const ownedRows = await dbAll(
                'SELECT * FROM Player_Pets WHERE owner_id = ? AND COALESCE(in_bank, 0) = 0 ORDER BY pet_id ASC',
                [charId]
            );
            petsOwned = ownedRows.map(formatBankPetRow);
            const bankedRows = await dbAll(
                'SELECT * FROM Player_Pets WHERE owner_id = ? AND COALESCE(in_bank, 0) = 1 ORDER BY bank_slot ASC',
                [charId]
            );
            petsBanked = bankedRows.map(formatBankPetRow);
        }
        res.json({
            success: true,
            bankUnlocked,
            gold: user.gold ?? 0,
            itemSlots: BANK_ITEM_SLOTS,
            petSlots: BANK_PET_SLOTS,
            depositFee: BANK_DEPOSIT_FEE,
            unlockFee: BANK_UNLOCK_FEE,
            items,
            petsOwned,
            petsBanked,
        });
    } catch (err) {
        console.error('[API /bank/status]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/bank/unlock', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const charId = parseInt(req.body?.charId, 10);
    if (!username || !charId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const users = await all(
                'SELECT id, gold, bank_unlocked FROM users WHERE username = ? AND id = ? FOR UPDATE',
                [username, charId]
            );
            if (!users.length) return { success: false, message: '找不到角色' };
            const user = users[0];
            if (Number(user.bank_unlocked) === 1) {
                return { success: true, bankUnlocked: true, gold: user.gold ?? 0, message: '已開通' };
            }
            let gold = user.gold ?? 0;
            if (gold < BANK_UNLOCK_FEE) {
                return { success: false, message: `金幣不足，開通需 ${BANK_UNLOCK_FEE}G` };
            }
            gold -= BANK_UNLOCK_FEE;
            await run(
                'UPDATE users SET gold = ?, bank_unlocked = 1 WHERE id = ? AND username = ?',
                [gold, charId, username]
            );
            return {
                success: true,
                bankUnlocked: true,
                gold,
                fee: BANK_UNLOCK_FEE,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /bank/unlock]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/bank/deposit-item', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const charId = parseInt(req.body?.charId, 10);
    const instId = parseInt(req.body?.instanceId, 10);
    if (!username || !charId || !instId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const unlocked = await ensureBankUnlocked(all, username);
            if (!unlocked.ok) return { success: false, message: unlocked.message };
            if (Number(unlocked.user.id) !== charId) return { success: false, message: '角色不符' };

            const bankSlot = await findEmptyBankItemSlot(all, username);
            if (bankSlot == null) {
                return { success: false, message: `銀行物品欄已滿（最多 ${BANK_ITEM_SLOTS} 格）` };
            }

            const invRows = await all(
                'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ? FOR UPDATE',
                [instId, username]
            );
            if (!invRows.length) return { success: false, message: '找不到物品' };
            const inv = invRows[0];
            const slot = Number(inv.slot_id);
            if (slot < 0 || slot > 19) return { success: false, message: '請先卸下裝備再寄存' };

            const userRows = await all(
                'SELECT gold FROM users WHERE username = ? FOR UPDATE',
                [username]
            );
            if (!userRows.length) return { success: false, message: '找不到角色' };
            let gold = userRows[0].gold ?? 0;
            if (gold < BANK_DEPOSIT_FEE) {
                return { success: false, message: `金幣不足，需手續費 ${BANK_DEPOSIT_FEE}G` };
            }
            gold -= BANK_DEPOSIT_FEE;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);

            await run(
                `INSERT INTO Player_Bank_Items (
                    username, slot_id, item_id, quantity,
                    current_dur, max_dur, atk, def,
                    ext_mag, ext_str, ext_tgh, ext_agi, ext_vit,
                    acc_level, acc_quality, creator_name
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    username,
                    bankSlot,
                    Number(inv.item_id),
                    Math.max(1, Number(inv.quantity) || 1),
                    inv.current_dur ?? null,
                    inv.max_dur ?? null,
                    inv.atk ?? 0,
                    inv.def ?? 0,
                    inv.ext_mag ?? 0,
                    inv.ext_str ?? 0,
                    inv.ext_tgh ?? 0,
                    inv.ext_agi ?? 0,
                    inv.ext_vit ?? 0,
                    inv.acc_level ?? 1,
                    inv.acc_quality ?? 0,
                    inv.creator_name || null,
                ]
            );
            await run(
                'DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                [instId, username]
            );

            const bankRows = await all(
                'SELECT * FROM Player_Bank_Items WHERE username = ? AND slot_id = ?',
                [username, bankSlot]
            );
            return {
                success: true,
                gold,
                fee: BANK_DEPOSIT_FEE,
                item: formatBankItemRow(bankRows[0]),
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /bank/deposit-item]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/bank/withdraw-item', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const charId = parseInt(req.body?.charId, 10);
    const bankSlot = parseInt(req.body?.bankSlot, 10);
    if (!username || !charId || !Number.isFinite(bankSlot) || bankSlot < 0 || bankSlot >= BANK_ITEM_SLOTS) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const unlocked = await ensureBankUnlocked(all, username);
            if (!unlocked.ok) return { success: false, message: unlocked.message };
            if (Number(unlocked.user.id) !== charId) return { success: false, message: '角色不符' };

            const rows = await all(
                'SELECT * FROM Player_Bank_Items WHERE username = ? AND slot_id = ? FOR UPDATE',
                [username, bankSlot]
            );
            if (!rows.length) return { success: false, message: '銀行格是空的' };
            const row = rows[0];
            await grantInventorySnapshot(username, row, { all, run });
            await run(
                'DELETE FROM Player_Bank_Items WHERE username = ? AND slot_id = ?',
                [username, bankSlot]
            );
            return {
                success: true,
                itemId: Number(row.item_id),
                itemName: getItemDisplayName(row.item_id, Number(row.acc_level) || 1),
                quantity: Math.max(1, Number(row.quantity) || 1),
                acc_level: Number(row.acc_level) || 1,
                acc_quality: Number(row.acc_quality) || 0,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /bank/withdraw-item]', err);
        const msg = err.message === '背包已滿' ? '背包已滿' : (err.message || 'DB error');
        res.status(err.message === '背包已滿' ? 400 : 500).json({ success: false, message: msg });
    }
});

app.post('/bank/deposit-pet', async (req, res) => {
    const charId = parseInt(req.body?.charId, 10);
    const petId = parseInt(req.body?.petId, 10);
    const username = String(req.body?.username || '').trim();
    if (!charId || !petId || !username) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const unlocked = await ensureBankUnlocked(all, username);
            if (!unlocked.ok) return { success: false, message: unlocked.message };
            if (Number(unlocked.user.id) !== charId) return { success: false, message: '角色不符' };

            const bankSlot = await findEmptyBankPetSlot(all, charId);
            if (bankSlot == null) {
                return { success: false, message: `銀行寵物欄已滿（最多 ${BANK_PET_SLOTS} 格）` };
            }

            const petRows = await all(
                'SELECT * FROM Player_Pets WHERE pet_id = ? AND owner_id = ? FOR UPDATE',
                [petId, charId]
            );
            if (!petRows.length) return { success: false, message: '找不到寵物' };
            const pet = petRows[0];
            if (Number(pet.in_bank) === 1) return { success: false, message: '此寵物已在銀行' };
            if (Number(pet.is_active) === 1) {
                return { success: false, message: '請先收回出戰寵物再寄存' };
            }

            const userRows = await all(
                'SELECT gold FROM users WHERE username = ? FOR UPDATE',
                [username]
            );
            if (!userRows.length) return { success: false, message: '找不到角色' };
            let gold = userRows[0].gold ?? 0;
            if (gold < BANK_DEPOSIT_FEE) {
                return { success: false, message: `金幣不足，需手續費 ${BANK_DEPOSIT_FEE}G` };
            }
            gold -= BANK_DEPOSIT_FEE;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);
            await run(
                'UPDATE Player_Pets SET is_active = 0, in_bank = 1, bank_slot = ? WHERE pet_id = ? AND owner_id = ?',
                [bankSlot, petId, charId]
            );

            const updated = await all(
                'SELECT * FROM Player_Pets WHERE pet_id = ? AND owner_id = ?',
                [petId, charId]
            );
            return {
                success: true,
                gold,
                fee: BANK_DEPOSIT_FEE,
                pet: formatBankPetRow(updated[0]),
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /bank/deposit-pet]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/bank/withdraw-pet', async (req, res) => {
    const charId = parseInt(req.body?.charId, 10);
    const bankSlot = parseInt(req.body?.bankSlot, 10);
    const username = String(req.body?.username || '').trim();
    if (!charId || !username || !Number.isFinite(bankSlot) || bankSlot < 0 || bankSlot >= BANK_PET_SLOTS) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const unlocked = await ensureBankUnlocked(all, username);
            if (!unlocked.ok) return { success: false, message: unlocked.message };
            if (Number(unlocked.user.id) !== charId) return { success: false, message: '角色不符' };

            const ownedCount = await countPlayerPets(all, charId);
            if (ownedCount >= VILLAGE_CHIEF_MAX_PETS) {
                return { success: false, message: `寵物欄已滿（最多 ${VILLAGE_CHIEF_MAX_PETS} 隻）` };
            }

            const petRows = await all(
                'SELECT * FROM Player_Pets WHERE owner_id = ? AND COALESCE(in_bank, 0) = 1 AND bank_slot = ? FOR UPDATE',
                [charId, bankSlot]
            );
            if (!petRows.length) return { success: false, message: '銀行格是空的' };
            const pet = petRows[0];
            await run(
                'UPDATE Player_Pets SET in_bank = 0, bank_slot = NULL, is_active = 0 WHERE pet_id = ? AND owner_id = ?',
                [pet.pet_id, charId]
            );
            const updated = await all(
                'SELECT * FROM Player_Pets WHERE pet_id = ? AND owner_id = ?',
                [pet.pet_id, charId]
            );
            return {
                success: true,
                pet: formatBankPetRow(updated[0]),
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /bank/withdraw-pet]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

function findSocketByCharId(charId) {
    const id = Number(charId);
    if (!id) return null;
    for (const s of io.sockets.sockets.values()) {
        if (Number(s.data?.char_id) === id) return s;
    }
    return null;
}

app.get('/pet-ladder/state', async (req, res) => {
    const charId = parseInt(req.query.charId, 10);
    if (!charId) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        await PetLadder.seedPetLadderIfEmpty(dbAll, dbRun);
        const periodKey = getDailyPeriodKey();
        const state = await PetLadder.buildLadderState(dbAll, charId, periodKey);
        res.json({ success: true, ...state, periodKey });
    } catch (err) {
        console.error('[API /pet-ladder/state]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/pet-ladder/claim-defense', async (req, res) => {
    const charId = parseInt(req.body?.charId, 10);
    if (!charId) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const rows = await all(
                'SELECT pending_gold FROM Pet_Ladder_Defense WHERE char_id = ? FOR UPDATE',
                [charId]
            );
            const pending = Number(rows[0]?.pending_gold || 0);
            if (pending <= 0) return { success: false, message: '沒有可領取的守層獎勵' };
            await run('UPDATE users SET gold = COALESCE(gold, 0) + ? WHERE id = ?', [pending, charId]);
            await run('UPDATE Pet_Ladder_Defense SET pending_gold = 0 WHERE char_id = ?', [charId]);
            const goldRows = await all('SELECT gold FROM users WHERE id = ?', [charId]);
            return { success: true, claimed: pending, gold: Number(goldRows[0]?.gold || 0) };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /pet-ladder/claim-defense]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/pet-ladder/challenge', async (req, res) => {
    const charId = parseInt(req.body?.charId, 10);
    const targetRank = parseInt(req.body?.targetRank, 10);
    if (!charId || !targetRank) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (typeof startPetLadderBattle !== 'function') {
            return res.status(503).json({ success: false, message: '戰鬥系統未就緒' });
        }
        const sock = findSocketByCharId(charId);
        if (!sock) {
            return res.status(400).json({ success: false, message: '請保持在線後再挑戰' });
        }
        if (sock.data?.isBattling || pvpActiveBattles.has(sock.id) || partyActiveBattles.has(playerPartyMap.get(sock.id))) {
            return res.status(400).json({ success: false, message: '戰鬥中無法挑戰' });
        }

        await PetLadder.seedPetLadderIfEmpty(dbAll, dbRun);
        const periodKey = getDailyPeriodKey();
        const myRank = await PetLadder.getRankByCharId(dbAll, charId);

        let maxRank = null;
        if (myRank == null) {
            const maxRows = await dbAll('SELECT MAX(`rank`) AS m FROM Pet_Ladder_Ranks');
            maxRank = Number(maxRows[0]?.m || 0);
            if (!maxRank) return res.status(400).json({ success: false, message: '天梯尚無排名' });
        }

        const range = PetLadder.canChallengeRank(myRank, targetRank, { maxRank });
        if (!range.ok) return res.status(400).json({ success: false, message: range.message });

        const defenderId = await PetLadder.getCharIdByRank(dbAll, targetRank);
        if (!defenderId) return res.status(400).json({ success: false, message: '找不到對手' });
        if (defenderId === charId) return res.status(400).json({ success: false, message: '不能挑戰自己' });

        const myPets = await PetLadder.loadCarryPets(dbAll, charId, { deployableOnly: true });
        // 守層方寵開戰會補滿 HP/MP，故唔要求對方當前 HP>0
        const theirPets = (await PetLadder.loadCarryPets(dbAll, defenderId, { deployableOnly: false }))
            .filter((p) => p?.monster_id != null);
        if (!myPets.length) return res.status(400).json({ success: false, message: '你沒有可出戰的寵物（HP>0）' });
        if (!theirPets.length) return res.status(400).json({ success: false, message: '對手沒有可出戰的寵物' });

        const slot = await PetLadder.consumeChallengeSlot(dbRun, dbAll, charId, periodKey, defenderId);
        if (!slot.ok) return res.status(400).json({ success: false, message: slot.message });

        const battle = await startPetLadderBattle({
            challengerSocket: sock,
            challengerId: charId,
            defenderId,
            challengerRank: myRank,
            defenderRank: targetRank,
            direction: range.direction,
            challengerPets: myPets,
            defenderPets: theirPets,
        });
        if (!battle.success) {
            return res.status(400).json(battle);
        }
        res.json({
            success: true,
            battleId: battle.battleId,
            challengesLeft: Math.max(0, PetLadder.PET_LADDER_DAILY_MAX - slot.used),
        });
    } catch (err) {
        console.error('[API /pet-ladder/challenge]', err);
        res.status(500).json({ success: false, message: err.message || '挑戰失敗' });
    }
});

app.get('/player-commission/market', async (req, res) => {
    const charId = parseInt(req.query.charId, 10);
    const username = String(req.query.username || '').trim();
    if (!charId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const userRows = await dbAll(
            'SELECT id, username, is_adventurer, reputation FROM users WHERE id = ?',
            [charId]
        );
        if (!userRows.length) return res.status(404).json({ success: false, message: '找不到角色' });
        const user = userRows[0];
        const isAdventurer = user.is_adventurer === 1;
        if (!isAdventurer) {
            return res.json({
                success: true,
                isAdventurer: false,
                advRank: 0,
                byExpiring: [],
                byNewest: [],
            });
        }
        const advRank = computeAdvRank(user.reputation || 0, true).rank;
        const uname = username || user.username;

        await withTransaction(async ({ all, run }) => {
            const expired = await all(
                `SELECT * FROM Player_Commissions
                 WHERE status = 'active' AND expires_at < NOW()
                 ORDER BY id ASC LIMIT 20`
            );
            for (const row of expired) {
                try {
                    await settleExpiredCommissionRow(row, { all, run });
                } catch (e) {
                    console.warn('[player-commission] soft-expire failed', row.id, e.message);
                }
            }
        });

        const rows = await dbAll(
            `SELECT * FROM Player_Commissions
             WHERE status = 'active' AND expires_at > NOW()
             ORDER BY expires_at ASC`
        );
        const formatted = [];
        for (const row of rows) {
            const ownedQty = await countBagItemQty(
                (sql, params) => dbAll(sql, params),
                uname,
                row.item_id
            );
            const requiredRank = Math.max(0, Number(row.required_rank) || 0);
            const locked = requiredRank > 0 && advRank < requiredRank;
            formatted.push(formatPlayerCommission(row, {
                ownedQty,
                locked,
                isOwn: row.publisher_username === uname,
            }));
        }
        const byExpiring = [...formatted].sort((a, b) => a.remainingMs - b.remainingMs);
        const byNewest = [...formatted].sort((a, b) => {
            const ta = new Date(a.createdAt).getTime();
            const tb = new Date(b.createdAt).getTime();
            return tb - ta;
        });
        res.json({
            success: true,
            isAdventurer: true,
            advRank,
            byExpiring,
            byNewest,
        });
    } catch (err) {
        console.error('[API /player-commission/market]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.get('/player-commission/mine', async (req, res) => {
    const username = String(req.query.username || '').trim();
    const charId = parseInt(req.query.charId, 10);
    if (!username || !charId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        await withTransaction(async ({ all, run }) => {
            const expired = await all(
                `SELECT * FROM Player_Commissions
                 WHERE publisher_username = ? AND status = 'active' AND expires_at < NOW()`,
                [username]
            );
            for (const row of expired) {
                await settleExpiredCommissionRow(row, { all, run });
            }
        });
        const rows = await dbAll(
            `SELECT * FROM Player_Commissions
             WHERE publisher_username = ? AND status IN ('active', 'filled')
             ORDER BY FIELD(status, 'filled', 'active'), created_at DESC`,
            [username]
        );
        const listings = rows.map((r) => formatPlayerCommission(r));
        res.json({
            success: true,
            listings,
            maxSlots: COMMISSION_MAX_SLOTS,
        });
    } catch (err) {
        console.error('[API /player-commission/mine]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/player-commission/publish', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const charId = parseInt(req.body?.charId, 10);
    const itemId = parseInt(req.body?.itemId, 10);
    const targetQty = Math.max(1, parseInt(req.body?.targetQty, 10) || 1);
    const unitPrice = Math.max(1, parseInt(req.body?.unitPrice, 10) || 1);
    const requiredRank = Math.max(0, Math.min(8, parseInt(req.body?.requiredRank, 10) || 0));
    if (!username || !charId || !itemId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    if (targetQty > COMMISSION_MAX_QTY) {
        return res.status(400).json({ success: false, message: `收集數量最多 ${COMMISSION_MAX_QTY}` });
    }
    if (unitPrice > 99999999) {
        return res.status(400).json({ success: false, message: '單價過高' });
    }
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all(
                'SELECT id, username, char_name, gold, is_adventurer FROM users WHERE id = ? AND username = ? FOR UPDATE',
                [charId, username]
            );
            if (!userRows.length) return { success: false, message: '找不到角色' };
            const user = userRows[0];
            if (user.is_adventurer !== 1) return { success: false, message: '請先註冊成為冒險者' };

            const openRows = await all(
                `SELECT COUNT(*) AS cnt FROM Player_Commissions
                 WHERE publisher_username = ? AND status IN ('active', 'filled')`,
                [username]
            );
            if ((Number(openRows[0]?.cnt) || 0) >= COMMISSION_MAX_SLOTS) {
                return { success: false, message: `委託欄已滿（最多 ${COMMISSION_MAX_SLOTS} 項）` };
            }

            const have = await countBagItemQty(all, username, itemId);
            if (have < 1) return { success: false, message: '背包沒有該物品，無法作為樣板發佈' };

            const escrowTotal = targetQty * unitPrice;
            const fee = commissionFeeForEscrow(escrowTotal);
            const debit = escrowTotal + fee;
            let gold = user.gold ?? 0;
            if (gold < debit) {
                return { success: false, message: `金幣不足，需按金 ${escrowTotal}G + 手續費 ${fee}G` };
            }
            gold -= debit;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);

            const ins = await run(
                `INSERT INTO Player_Commissions (
                    publisher_username, publisher_char_name, publisher_char_id,
                    item_id, target_qty, filled_qty, unit_price, escrow_remaining, fee_paid,
                    required_rank, status, expires_at
                ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 'active', DATE_ADD(NOW(), INTERVAL ${COMMISSION_DAYS} DAY))`,
                [
                    username,
                    user.char_name || username,
                    charId,
                    itemId,
                    targetQty,
                    unitPrice,
                    escrowTotal,
                    fee,
                    requiredRank,
                ]
            );
            const listingRows = await all('SELECT * FROM Player_Commissions WHERE id = ?', [ins.lastID]);
            return {
                success: true,
                gold,
                fee,
                escrow: escrowTotal,
                listing: listingRows[0] ? formatPlayerCommission(listingRows[0]) : null,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /player-commission/publish]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/player-commission/contribute', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const charId = parseInt(req.body?.charId, 10);
    const commissionId = parseInt(req.body?.commissionId, 10);
    const qty = Math.max(1, parseInt(req.body?.qty, 10) || 1);
    if (!username || !charId || !commissionId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all(
                'SELECT id, username, gold, is_adventurer, reputation FROM users WHERE id = ? AND username = ? FOR UPDATE',
                [charId, username]
            );
            if (!userRows.length) return { success: false, message: '找不到角色' };
            const user = userRows[0];
            if (user.is_adventurer !== 1) return { success: false, message: '請先註冊成為冒險者' };
            const advRank = computeAdvRank(user.reputation || 0, true).rank;

            const listRows = await all(
                'SELECT * FROM Player_Commissions WHERE id = ? FOR UPDATE',
                [commissionId]
            );
            if (!listRows.length) return { success: false, message: '找不到委託' };
            const listing = listRows[0];
            if (listing.status !== 'active') return { success: false, message: '此委託已不可繳交' };
            if (new Date(listing.expires_at).getTime() < Date.now()) {
                await settleExpiredCommissionRow(listing, { all, run });
                return { success: false, message: '此委託已過期' };
            }
            if (listing.publisher_username === username) {
                return { success: false, message: '不可繳交自己的委託' };
            }
            const requiredRank = Math.max(0, Number(listing.required_rank) || 0);
            if (requiredRank > 0 && advRank < requiredRank) {
                return { success: false, message: `需要 ${ADVENTURE_RANK_LABELS[requiredRank - 1] || ''}級以上冒險者` };
            }

            const targetQty = Number(listing.target_qty);
            const filledQty = Number(listing.filled_qty) || 0;
            const remaining = targetQty - filledQty;
            if (remaining <= 0) return { success: false, message: '此委託已收齊' };
            const take = Math.min(qty, remaining);
            if (take < 1) return { success: false, message: '數量無效' };

            const itemId = Number(listing.item_id);
            await lockBagItemRows(all, username, itemId);
            const owned = await countBagItemQty(all, username, itemId);
            if (owned < take) {
                return { success: false, message: `物品數量不足（需要 ${take}）` };
            }
            const unitPrice = Number(listing.unit_price);
            const payout = take * unitPrice;
            const escrow = Number(listing.escrow_remaining) || 0;
            if (escrow < payout) return { success: false, message: '按金異常，無法發放報酬' };

            const deduct = await deductBagItemsQty(
                all, run, username, itemId, take, getItemDisplayName(itemId)
            );
            if (!deduct.success) return deduct;

            const contributorGold = (user.gold ?? 0) + payout;
            await run('UPDATE users SET gold = ? WHERE username = ?', [contributorGold, username]);

            const newFilled = filledQty + take;
            const newEscrow = escrow - payout;
            const newStatus = newFilled >= targetQty ? 'filled' : 'active';
            await run(
                `UPDATE Player_Commissions
                 SET filled_qty = ?, escrow_remaining = ?, status = ?
                 WHERE id = ?`,
                [newFilled, newEscrow, newStatus, commissionId]
            );

            const updated = await all('SELECT * FROM Player_Commissions WHERE id = ?', [commissionId]);
            return {
                success: true,
                gold: contributorGold,
                payout,
                qty: take,
                listing: updated[0] ? formatPlayerCommission(updated[0]) : null,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /player-commission/contribute]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/player-commission/cancel', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const charId = parseInt(req.body?.charId, 10);
    const commissionId = parseInt(req.body?.commissionId, 10);
    if (!username || !charId || !commissionId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const listRows = await all(
                'SELECT * FROM Player_Commissions WHERE id = ? FOR UPDATE',
                [commissionId]
            );
            if (!listRows.length) return { success: false, message: '找不到委託' };
            const listing = listRows[0];
            if (listing.publisher_username !== username || Number(listing.publisher_char_id) !== charId) {
                return { success: false, message: '無權操作' };
            }
            if (listing.status !== 'active') {
                return { success: false, message: '只能取消進行中的委託' };
            }

            const escrow = Math.max(0, Number(listing.escrow_remaining) || 0);
            const filledQty = Math.max(0, Number(listing.filled_qty) || 0);
            const itemId = Number(listing.item_id);

            const userRows = await all(
                'SELECT gold FROM users WHERE username = ? FOR UPDATE',
                [username]
            );
            if (!userRows.length) return { success: false, message: '找不到角色' };
            let gold = userRows[0].gold ?? 0;
            if (escrow > 0) gold += escrow;
            await run('UPDATE users SET gold = ? WHERE username = ?', [gold, username]);

            if (filledQty > 0) {
                await grantShopItem(username, itemId, filledQty, { all, run });
            }

            await run(
                `UPDATE Player_Commissions
                 SET status = 'cancelled', escrow_remaining = 0
                 WHERE id = ?`,
                [commissionId]
            );
            return {
                success: true,
                gold,
                refundEscrow: escrow,
                returnedItems: filledQty,
                feeNotRefunded: Number(listing.fee_paid) || 0,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /player-commission/cancel]', err);
        const msg = err.message === '背包已滿' ? '背包已滿，無法取回已收集物品' : (err.message || 'DB error');
        res.status(err.message === '背包已滿' ? 400 : 500).json({ success: false, message: msg });
    }
});

app.post('/player-commission/claim', async (req, res) => {
    const username = String(req.body?.username || '').trim();
    const charId = parseInt(req.body?.charId, 10);
    const commissionId = parseInt(req.body?.commissionId, 10);
    if (!username || !charId || !commissionId) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const listRows = await all(
                'SELECT * FROM Player_Commissions WHERE id = ? FOR UPDATE',
                [commissionId]
            );
            if (!listRows.length) return { success: false, message: '找不到委託' };
            const listing = listRows[0];
            if (listing.publisher_username !== username || Number(listing.publisher_char_id) !== charId) {
                return { success: false, message: '無權操作' };
            }
            if (listing.status !== 'filled') {
                return { success: false, message: '委託尚未收齊或已領取' };
            }
            const filledQty = Math.max(0, Number(listing.filled_qty) || 0);
            if (filledQty < 1) return { success: false, message: '沒有可領取的物品' };

            await grantShopItem(username, Number(listing.item_id), filledQty, { all, run });
            await run(
                `UPDATE Player_Commissions SET status = 'claimed' WHERE id = ?`,
                [commissionId]
            );
            return {
                success: true,
                itemId: Number(listing.item_id),
                itemName: getItemDisplayName(listing.item_id),
                quantity: filledQty,
            };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /player-commission/claim]', err);
        const msg = err.message === '背包已滿' ? '背包已滿' : (err.message || 'DB error');
        res.status(err.message === '背包已滿' ? 400 : 500).json({ success: false, message: msg });
    }
});

app.post('/shop-exchange', async (req, res) => {
    const { charId, username, recipeId, quantity } = req.body;
    const cid = parseInt(charId, 10);
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    const recipe = getPetShopExchangeRecipe(recipeId);
    if (!cid || !username || !recipe || recipe.shopType !== 'pet') {
        return res.status(400).json({ success: false, message: '參數不全或配方不存在' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id FROM users WHERE id = ? AND username = ?', [cid, username]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };

            for (const cost of recipe.costs) {
                const need = cost.qty * qty;
                const have = await countBagItemQty(all, username, cost.itemId);
                if (have < need) {
                    const label = getItemDisplayName(cost.itemId);
                    return { success: false, message: `${label}數量不足（需要 ${need} 個）` };
                }
            }

            for (const cost of recipe.costs) {
                await lockBagItemRows(all, username, cost.itemId);
            }

            for (const cost of recipe.costs) {
                const label = getItemDisplayName(cost.itemId);
                const deduct = await deductBagItemsQty(all, run, username, cost.itemId, cost.qty * qty, label);
                if (!deduct.success) return deduct;
            }

            const rewardQty = recipe.reward.qty * qty;
            await grantShopItem(username, recipe.reward.itemId, rewardQty, { all, run });
            return {
                success: true,
                recipeId: recipe.id,
                quantity: qty,
                rewardItemId: recipe.reward.itemId,
                rewardQty,
            };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /shop-exchange]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

// --- 神秘的女巫任務換証 ---
app.post('/api/mystery-quest-exchange', async (req, res) => {
    const { charId } = req.body || {};
    const cid = parseInt(charId, 10);
    if (!cid) return res.status(400).json({ ok: false, error: '無效角色' });
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT username FROM users WHERE id = ?', [cid]);
            if (userRows.length === 0) return { ok: false, error: '找不到角色' };
            const username = userRows[0].username;

            const DUNGEON_PASS_ITEM = 11; // 20層通行証
            const WITCH_PASS_ITEM = 807;   // 女巫通行証

            const have = await countBagItemQty(all, username, DUNGEON_PASS_ITEM);
            if (have < 1) return { ok: false, error: '需要至少一張「地下城20層通行証」' };

            await lockBagItemRows(all, username, DUNGEON_PASS_ITEM);
            await deductBagItemsQty(all, run, username, DUNGEON_PASS_ITEM, 1);
            await addItemToBag(username, WITCH_PASS_ITEM, 1);

            return { ok: true };
        });
        return res.json(result);
    } catch (err) {
        console.error('[mystery-quest-exchange]', err);
        res.status(500).json({ ok: false, error: '伺服器錯誤' });
    }
});

// --- 技能系統 API ---
app.get('/get-skills/:charId', async (req, res) => {
    const charId = parseInt(req.params.charId, 10);
    if (!charId) return res.status(400).json({ success: false, message: '無效角色 ID' });
    try {
        const userInfo = await dbUserGoldAndSlots(charId);
        if (!userInfo) return res.status(404).json({ success: false, message: '找不到角色' });
        const skills = await formatCharSkills(charId);
        res.json({
            success: true,
            skillSlotMax: userInfo.skillSlotMax,
            learnedCount: skills.length,
            skills,
        });
    } catch (err) {
        console.error('[API /get-skills]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.get('/shop-skills/:charId', async (req, res) => {
    const charId = parseInt(req.params.charId, 10);
    if (!charId) return res.status(400).json({ success: false, message: '無效角色 ID' });
    try {
        const skillDb = await loadSkillDB();
        const shop = req.query.shop === 'magic' ? 'magic'
            : req.query.shop === 'adventure' ? 'adventure'
            : req.query.shop === 'item' ? 'item'
            : req.query.shop === 'pet' ? 'pet'
            : req.query.shop === 'armor' ? 'armor'
            : req.query.shop === 'grocery' ? 'grocery'
            : 'weapon';
        const shopKeys = getShopSkillKeys(skillDb, shop);
        for (const key of shopKeys) {
            await upsertSkillDefinition(key);
        }
        const userInfo = await dbUserGoldAndSlots(charId);
        if (!userInfo) return res.status(404).json({ success: false, message: '找不到角色' });
        const learned = await dbLearnedSkillKeys(charId);
        const catalog = shopKeys.map(key => {
            const meta = skillDb.getSkillMeta(key) || {};
            const isTechnique = meta.skillKind === 'v2_combo' || meta.skillKind === 'v2_power_slash'
                || meta.skillKind === 'v2_counter_stance' || meta.skillKind === 'v2_flash_strike'
                || meta.skillKind === 'v2_position_guard';
            const isMercy = meta.skillKind === 'v2_mercy_strike';
            const isScaledMp = isTechnique || meta.skillKind === 'v2_magic' || meta.skillKind === 'v2_group_magic' || meta.skillKind === 'v2_group_heal';
            return {
                skillKey: key,
                name: meta.name || key,
                category: meta.category || 'battle',
                baseMp: meta.baseMp ?? 0,
                mpLabel: isMercy ? '10（每升Lv -1）' : (isScaledMp ? techniqueMpLabel(meta) : String(meta.baseMp ?? 0)),
                detailLabel: skillShopDetailLabel(meta),
                description: meta.description || SKILL_SEED_DESCRIPTIONS[key] || '',
                price: skillDb.getSkillLearnPrice(key),
                learned: learned.has(key),
            };
        });
        res.json({
            success: true,
            gold: userInfo.gold,
            skillSlotMax: userInfo.skillSlotMax,
            learnedCount: learned.size,
            canLearnMore: learned.size < userInfo.skillSlotMax,
            catalog,
        });
    } catch (err) {
        console.error('[API /shop-skills]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/learn-skill', async (req, res) => {
    const { charId, skillKey, shopType } = req.body;
    const cid = parseInt(charId, 10);
    if (!cid || !skillKey) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        const skillDb = await loadSkillDB();
        const meta = skillDb.getSkillMeta(skillKey);
        if (!meta) return res.status(400).json({ success: false, message: '未知技能' });
        const shop = shopType === 'magic' ? 'magic'
            : shopType === 'adventure' ? 'adventure'
            : shopType === 'item' ? 'item'
            : shopType === 'pet' ? 'pet'
            : shopType === 'armor' ? 'armor'
            : shopType === 'grocery' ? 'grocery'
            : 'weapon';
        const shopKeys = getShopSkillKeys(skillDb, shop);
        if (shopKeys.length && !shopKeys.includes(skillKey)) {
            const shopLabels = {
                magic: '魔術店',
                adventure: '冒險者公會',
                weapon: '武器店',
                item: '道具店',
                pet: '寵物店',
                armor: '防具店',
                grocery: '雜貨店',
            };
            const msg = `此技能不在${shopLabels[shop] || '商店'}販售`;
            return res.status(400).json({ success: false, message: msg });
        }
        await upsertSkillDefinition(skillKey);
        const result = await withTransaction(async ({ all, run }) => {
            const userInfo = await dbUserGoldAndSlots(cid, all);
            if (!userInfo) return { success: false, message: '找不到角色' };
            const slotMax = userInfo.skillSlotMax;
            let gold = userInfo.gold;
            const countRows = await all('SELECT COUNT(*) AS cnt FROM Player_Skills WHERE char_id = ?', [cid]);
            const learnedCount = countRows[0]?.cnt ?? 0;
            if (learnedCount >= slotMax) return { success: false, message: `技能格已滿（${slotMax}）` };
            const existing = await all(
                'SELECT ps.player_skill_id FROM Player_Skills ps JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id WHERE ps.char_id = ? AND sd.skill_key = ?',
                [cid, skillKey]
            );
            if (existing.length > 0) return { success: false, message: '已學過此技能' };
            const learnPrice = skillDb.getSkillLearnPrice(skillKey);
            if (gold < learnPrice) return { success: false, message: `金幣不足，需要 ${learnPrice}G` };
            let defRows = await all('SELECT skill_id FROM Skill_Definitions WHERE skill_key = ?', [skillKey]);
            if (defRows.length === 0) {
                await upsertSkillDefinition(skillKey, run);
                defRows = await all('SELECT skill_id FROM Skill_Definitions WHERE skill_key = ?', [skillKey]);
            }
            if (defRows.length === 0) return { success: false, message: `技能「${meta.name}」資料同步失敗` };
            gold -= learnPrice;
            await run('UPDATE users SET gold = ? WHERE id = ?', [gold, cid]);
            let hotbarSlot = null;
            if (meta.category === 'battle') {
                const slotRows = await all(
                    'SELECT hotbar_slot FROM Player_Skills WHERE char_id = ? AND hotbar_slot IS NOT NULL',
                    [cid]
                );
                const used = new Set(slotRows.map(r => r.hotbar_slot));
                for (let s = 1; s <= slotMax; s++) {
                    if (!used.has(s)) { hotbarSlot = s; break; }
                }
            }
            await run(
                'INSERT INTO Player_Skills (char_id, skill_id, level, exp, hotbar_slot) VALUES (?, ?, 1, 0, ?)',
                [cid, defRows[0].skill_id, hotbarSlot]
            );
            return { success: true, gold, skillKey, name: meta.name, price: learnPrice, hotbarSlot };
        });
        if (!result.success) return res.status(400).json(result);
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /learn-skill]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/forget-skill', async (req, res) => {
    const { charId, skillKey } = req.body;
    const cid = parseInt(charId, 10);
    if (!cid || !skillKey) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        const skillDb = await loadSkillDB();
        const meta = skillDb.getSkillMeta(skillKey);
        if (!meta) return res.status(400).json({ success: false, message: '未知技能' });
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id FROM users WHERE id = ?', [cid]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            const existing = await all(
                `SELECT ps.player_skill_id, sd.name
                 FROM Player_Skills ps
                 JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                 WHERE ps.char_id = ? AND sd.skill_key = ?`,
                [cid, skillKey]
            );
            if (existing.length === 0) return { success: false, message: '尚未學習此技能' };
            await run(
                `DELETE ps FROM Player_Skills ps
                 JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                 WHERE ps.char_id = ? AND sd.skill_key = ?`,
                [cid, skillKey]
            );
            return { success: true, skillKey, name: existing[0].name };
        });
        if (!result.success) return res.status(400).json(result);
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /forget-skill]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/reorder-skills', async (req, res) => {
    const { charId, skillKeys } = req.body;
    const cid = parseInt(charId, 10);
    if (!cid || !Array.isArray(skillKeys)) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const rows = await all(
                `SELECT sd.skill_key, sd.category
                 FROM Player_Skills ps
                 JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                 WHERE ps.char_id = ?`,
                [cid]
            );
            const battleKeys = rows.filter(r => r.category === 'battle').map(r => r.skill_key);
            if (skillKeys.length !== battleKeys.length) {
                return { success: false, message: '技能列表不完整' };
            }
            const battleSet = new Set(battleKeys);
            for (const key of skillKeys) {
                if (!battleSet.has(key)) return { success: false, message: `無效的戰鬥技能：${key}` };
            }
            await run('UPDATE Player_Skills SET hotbar_slot = NULL WHERE char_id = ?', [cid]);
            for (let i = 0; i < skillKeys.length; i++) {
                await run(
                    `UPDATE Player_Skills ps
                     INNER JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                     SET ps.hotbar_slot = ?
                     WHERE ps.char_id = ? AND sd.skill_key = ?`,
                    [i + 1, cid, skillKeys[i]]
                );
            }
            return { success: true };
        });
        if (!result.success) return res.status(400).json(result);
        await broadcastPlayerUpdate(cid);
        const skills = await formatCharSkills(cid);
        res.json({ success: true, skills });
    } catch (err) {
        console.error('[API /reorder-skills]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/use-life-skill', async (req, res) => {
    const { charId, skillKey, summonMonsterKey } = req.body;
    const cid = parseInt(charId, 10);
    if (!cid || !skillKey) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        if (skillKey === 'life_meditate' || skillKey === 'life_mp_recovery') {
            const sock = findSocketByCharId(cid);
            if (sock?.data?.isBattling) {
                return res.status(400).json({ success: false, message: '戰鬥中無法使用' });
            }
        }
        const be = await loadBattleEngine();
        const skillDb = await loadSkillDB();
        const meta = skillDb.getSkillMeta(skillKey);
        if (!meta || meta.category !== 'life') {
            return res.status(400).json({ success: false, message: '此技能無法在此使用' });
        }
        const result = await withTransaction(async ({ all, run }) => {
            const rows = await all(
                `SELECT ps.level, ps.exp, ps.skill_id, ps.last_used_at, sd.max_level, u.hp, u.mp, u.max_hp, u.max_mp, u.bp_data
                 FROM Player_Skills ps
                 JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                 JOIN users u ON u.id = ps.char_id
                 WHERE ps.char_id = ? AND sd.skill_key = ?`,
                [cid, skillKey]
            );
            if (rows.length === 0) return { success: false, message: '尚未學習此技能' };
            const row = rows[0];
            const mpCost = be.computeSkillMpCost(meta.baseMp, row.level, meta);
            let hp = Math.max(0, Number(row.hp ?? row.max_hp));
            let mp = Math.max(0, Number(row.mp ?? row.max_mp));
            const maxHp = row.max_hp || 100;
            const baseMaxMp = row.max_mp || 50;
            const masteryMpBonus = await fetchMasteryMpBonus(cid, { all });
            const effectiveMaxMp = baseMaxMp + masteryMpBonus;
            if (mpCost > 0 && mp < mpCost) return { success: false, message: `MP 不足，需要 ${mpCost}` };
            mp -= mpCost;
            let message = '';
            let lastUsedAt = row.last_used_at ? Number(row.last_used_at) : null;
            const cooldownMs = be.MP_RECOVERY_COOLDOWN_MS || 300000;
            const now = Date.now();
            if (skillKey === 'life_meditate') {
                if (lastUsedAt && now - lastUsedAt < cooldownMs) {
                    const remainSec = Math.ceil((cooldownMs - (now - lastUsedAt)) / 1000);
                    const mins = Math.floor(remainSec / 60);
                    const secs = remainSec % 60;
                    return { success: false, message: `冷卻中，尚餘 ${mins}分${secs}秒` };
                }
                const restore = be.computeMeditateMp(row.level);
                mp = Math.min(effectiveMaxMp, mp + restore);
                message = `冥想回復 ${restore} MP`;
                lastUsedAt = now;
            } else if (skillKey === 'life_mp_recovery') {
                if (lastUsedAt && now - lastUsedAt < cooldownMs) {
                    const remainSec = Math.ceil((cooldownMs - (now - lastUsedAt)) / 1000);
                    const mins = Math.floor(remainSec / 60);
                    const secs = remainSec % 60;
                    return { success: false, message: `冷卻中，尚餘 ${mins}分${secs}秒` };
                }
                const pct = be.computeMpRecoveryPercent(row.level);
                const restore = be.computeMpRecoveryAmount(effectiveMaxMp, row.level);
                mp = Math.min(effectiveMaxMp, mp + restore);
                message = `魔力恢復 ${restore} MP（${pct}%）`;
                lastUsedAt = now;
            } else if (skillKey === 'life_appraise') {
                message = `鑑定等級 Lv${be.computeAppraiseMaxLevel(row.level)}`;
            } else if (skillKey === 'life_beast_king') {
                const userRows = await all('SELECT pet_formation_json FROM users WHERE id = ?', [cid]);
                const formation = parsePetFormation(userRows[0]?.pet_formation_json);
                return {
                    success: true,
                    message: '已開啟馴獸師之王配置',
                    hp, mp, maxHp, maxMp: effectiveMaxMp,
                    skillKey,
                    level: row.level,
                    exp: row.exp,
                    leveledUp: false,
                    expProgress: be.calcSkillExpProgress(row.level, row.exp, row.max_level || skillDb.SKILL_MAX_LEVEL),
                    computedStats: be.buildSkillComputedStats(meta, row.level),
                    formation,
                    unlockedSlots: beastKingUnlockedSlots(row.level),
                };
            } else if (skillKey === 'life_pet_summon') {
                const summonKey = String(summonMonsterKey || '').trim();
                if (!summonKey) return { success: false, message: '請先選擇要召喚的寵物' };
                let unlockedLv = 0;
                Object.keys(PET_SUMMON_POOLS)
                    .map((k) => Number(k))
                    .sort((a, b) => a - b)
                    .forEach((lv) => {
                        if ((PET_SUMMON_POOLS[lv] || []).includes(summonKey)) unlockedLv = lv;
                    });
                if (!unlockedLv) return { success: false, message: '此寵物目前不可召喚' };
                if (row.level < unlockedLv) return { success: false, message: `技能等級不足，需要 Lv${unlockedLv}` };
                const petCount = await countPlayerPets(all, cid);
                if (petCount >= VILLAGE_CHIEF_MAX_PETS) {
                    return { success: false, message: '寵物空間不足（最多 5 隻），請先放生寵物' };
                }
                const tokenItemId = 200 + (parseInt(summonKey.replace('monster_', ''), 10) || 0);
                if (tokenItemId <= 200) return { success: false, message: '無效的召喚目標' };
                const userRows = await all('SELECT username, char_name FROM users WHERE id = ? LIMIT 1', [cid]);
                const user = userRows[0];
                if (!user?.username) return { success: false, message: '找不到角色資料' };
                await lockBagItemRows(all, user.username, tokenItemId);
                const haveToken = await countBagItemQty(all, user.username, tokenItemId);
                if (haveToken < PET_SUMMON_TOKEN_COST) {
                    return { success: false, message: `印記不足，需要 ${PET_SUMMON_TOKEN_COST} 個` };
                }
                const deduct = await deductBagItemsQty(all, run, user.username, tokenItemId, PET_SUMMON_TOKEN_COST, '召喚印記');
                if (!deduct.success) return deduct;
                const grant = await givePetToPlayerTx(cid, summonKey, user.char_name || user.username, { all, run });
                if (!grant?.success) return { success: false, message: grant?.message || grant?.error || '召喚失敗' };
                const diff = Math.max(0, row.level - unlockedLv);
                const summonExpGain = Math.max(5, 20 - diff * 5);
                const applied = be.applySkillExpGain(row.level, row.exp, summonExpGain, row.max_level || skillDb.SKILL_MAX_LEVEL);
                const grantedPetName = grant.pet?.pet_name || grant.pet?.name || MonsterDB[summonKey]?.name || summonKey;
                await run('UPDATE Player_Skills SET level = ?, exp = ? WHERE char_id = ? AND skill_id = ?',
                    [applied.level, applied.exp, cid, row.skill_id]);
                await run('UPDATE users SET hp = ?, mp = ? WHERE id = ?', [hp, mp, cid]);
                return {
                    success: true,
                    message: `召喚成功：${grantedPetName}（消耗印記${PET_SUMMON_TOKEN_COST}）\n技能 EXP +${summonExpGain}`,
                    hp, mp, maxHp, maxMp: effectiveMaxMp,
                    skillKey,
                    level: applied.level,
                    exp: applied.exp,
                    leveledUp: applied.leveledUp,
                    expProgress: be.calcSkillExpProgress(applied.level, applied.exp, row.max_level || skillDb.SKILL_MAX_LEVEL),
                    computedStats: be.buildSkillComputedStats(meta, applied.level),
                    summon: {
                        monsterKey: summonKey,
                        unlockedLv,
                        expGain: summonExpGain,
                        tokenItemId,
                        petName: grantedPetName,
                        petScale: grant.pet?.scale,
                        petId: grant.petId,
                    },
                };
            } else {
                return { success: false, message: '生活技能未實装' };
            }
            const applied = be.applySkillExpGain(row.level, row.exp, skillDb.SKILL_EXP_PER_USE, row.max_level || skillDb.SKILL_MAX_LEVEL);
            if (skillKey === 'life_mp_recovery' || skillKey === 'life_meditate') {
                await run('UPDATE Player_Skills SET level = ?, exp = ?, last_used_at = ? WHERE char_id = ? AND skill_id = ?',
                    [applied.level, applied.exp, lastUsedAt, cid, row.skill_id]);
            } else {
                await run('UPDATE Player_Skills SET level = ?, exp = ? WHERE char_id = ? AND skill_id = ?',
                    [applied.level, applied.exp, cid, row.skill_id]);
            }
            await run('UPDATE users SET hp = ?, mp = ? WHERE id = ?', [hp, mp, cid]);
            return {
                success: true,
                message,
                hp, mp, maxHp, maxMp: effectiveMaxMp,
                skillKey,
                level: applied.level,
                exp: applied.exp,
                leveledUp: applied.leveledUp,
                expProgress: be.calcSkillExpProgress(applied.level, applied.exp, row.max_level || skillDb.SKILL_MAX_LEVEL),
                computedStats: be.buildSkillComputedStats(meta, applied.level),
            };
        });
        if (!result.success) return res.status(400).json(result);
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /use-life-skill]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/gather-round', async (req, res) => {
    const { charId, skillKey, itemId, qty } = req.body;
    const cid = parseInt(charId, 10);
    const id = parseInt(itemId, 10);
    const grantQty = Math.max(1, parseInt(qty, 10) || 1);
    if (!cid || !skillKey || !id) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    if (skillKey !== 'life_logging' && skillKey !== 'life_mining' && skillKey !== 'life_threading' && skillKey !== 'life_fur_hunting') {
        return res.status(400).json({ success: false, message: '無效的採集技能' });
    }
    const GATHER_ITEM_RULES = {
        301: { skillKey: 'life_logging', label: '伐木成功', minSkillLevel: 1 },
        302: { skillKey: 'life_logging', label: '伐木成功', minSkillLevel: 2 },
        303: { skillKey: 'life_logging', label: '伐木成功', minSkillLevel: 3 },
        304: { skillKey: 'life_logging', label: '伐木成功', minSkillLevel: 4 },
        305: { skillKey: 'life_logging', label: '伐木成功', minSkillLevel: 5 },
        306: { skillKey: 'life_logging', label: '伐木成功', minSkillLevel: 6 },
        311: { skillKey: 'life_mining', label: '挖礦成功', minSkillLevel: 1 },
        312: { skillKey: 'life_mining', label: '挖礦成功', minSkillLevel: 2 },
        313: { skillKey: 'life_mining', label: '挖礦成功', minSkillLevel: 3 },
        314: { skillKey: 'life_mining', label: '挖礦成功', minSkillLevel: 4 },
        315: { skillKey: 'life_mining', label: '挖礦成功', minSkillLevel: 5 },
        316: { skillKey: 'life_mining', label: '挖礦成功', minSkillLevel: 6 },
        321: { skillKey: 'life_fur_hunting', label: '獵皮成功', minSkillLevel: 1 },
        322: { skillKey: 'life_fur_hunting', label: '獵皮成功', minSkillLevel: 2 },
        323: { skillKey: 'life_fur_hunting', label: '獵皮成功', minSkillLevel: 3 },
        324: { skillKey: 'life_fur_hunting', label: '獵皮成功', minSkillLevel: 4 },
        325: { skillKey: 'life_fur_hunting', label: '獵皮成功', minSkillLevel: 5 },
        326: { skillKey: 'life_fur_hunting', label: '獵皮成功', minSkillLevel: 6 },
        331: { skillKey: 'life_threading', label: '採線成功', minSkillLevel: 1 },
        332: { skillKey: 'life_threading', label: '採線成功', minSkillLevel: 2 },
        333: { skillKey: 'life_threading', label: '採線成功', minSkillLevel: 3 },
        334: { skillKey: 'life_threading', label: '採線成功', minSkillLevel: 4 },
        335: { skillKey: 'life_threading', label: '採線成功', minSkillLevel: 5 },
        336: { skillKey: 'life_threading', label: '採線成功', minSkillLevel: 6 },
    };
    const rewardCfg = GATHER_ITEM_RULES[id];
    if (!rewardCfg || rewardCfg.skillKey !== skillKey) {
        return res.status(400).json({ success: false, message: '物品與技能不符' });
    }
    try {
        const be = await loadBattleEngine();
        const skillDb = await loadSkillDB();
        const meta = skillDb.getSkillMeta(skillKey);
        if (!meta) return res.status(400).json({ success: false, message: '未知技能' });
        const mpCost = meta.baseMp ?? 5;
        const skillExpPerItem = 5;
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT username, hp, mp, max_hp, max_mp FROM users WHERE id = ?', [cid]);
            if (!userRows.length) return { success: false, message: '找不到角色' };
            const username = userRows[0].username;
            const skillRows = await all(
                `SELECT ps.level, ps.exp, ps.skill_id, sd.max_level
                 FROM Player_Skills ps
                 JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                 WHERE ps.char_id = ? AND sd.skill_key = ?`,
                [cid, skillKey]
            );
            if (!skillRows.length) return { success: false, message: '尚未學習此技能' };
            const row = skillRows[0];
            const currentSkillLevel = Math.max(0, Number(row.level || 0));
            const requiredLevel = rewardCfg.minSkillLevel || 1;
            if (currentSkillLevel < requiredLevel) {
                return { success: false, message: `技能等級不足，需要 ${requiredLevel} 級` };
            }
            let hp = Math.max(0, Number(userRows[0].hp ?? userRows[0].max_hp));
            let mp = Math.max(0, Number(userRows[0].mp ?? userRows[0].max_mp));
            const totalMpCost = mpCost * grantQty;
            if (mp < totalMpCost) {
                return { success: false, message: `MP 不足，需要 ${totalMpCost}` };
            }
            const grants = await grantStackableItems(username, [{ itemId: id, qty: grantQty }], { all, run });
            const itemName = getItemDisplayName(id);
            const actionLabel = rewardCfg.label;
            const actualQty = grants
                .filter((g) => g && typeof g.itemId === 'number' && g.itemId === id)
                .reduce((sum, g) => sum + (g.qty || 0), 0);
            if (actualQty <= 0) {
                return { success: false, message: '背包已滿，無法獲得物品' };
            }
            // 每成功獲得 1 件素材：-5 MP、+5 技能 EXP（唔係一場一次）
            mp -= mpCost * actualQty;
            const skillExpGain = skillExpPerItem * actualQty;
            const applied = be.applySkillExpGain(
                row.level, row.exp, skillExpGain, row.max_level || skillDb.SKILL_MAX_LEVEL
            );
            await run('UPDATE Player_Skills SET level = ?, exp = ? WHERE char_id = ? AND skill_id = ?',
                [applied.level, applied.exp, cid, row.skill_id]);
            await run('UPDATE users SET hp = ?, mp = ? WHERE id = ?', [hp, mp, cid]);
            let message = `${actionLabel}，得到 ${itemName} x${actualQty}，技能EXP +${skillExpGain}`;
            if (actualQty < grantQty) {
                message += '（背包已滿，無法獲得更多物品）';
            }
            return {
                success: true,
                hp, mp,
                itemId: id,
                itemName,
                qty: actualQty,
                skillKey,
                level: applied.level,
                exp: applied.exp,
                skillExpGained: skillExpGain,
                mpCost: mpCost * actualQty,
                leveledUp: applied.leveledUp,
                message,
                grants,
            };
        });
        if (!result.success) return res.status(400).json(result);
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /gather-round]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/craft-weapon', async (req, res) => {
    const { charId, skillKey, weaponTier, materials } = req.body;
    const cid = parseInt(charId, 10);
    const tier = parseInt(weaponTier, 10);
    if (!cid || !skillKey || !tier || tier < 1 || tier > 10) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    if (!Array.isArray(materials) || materials.length === 0) {
        return res.status(400).json({ success: false, message: '請投入材料' });
    }
    const craftClass = craftCfg.getCraftClassForSkill(skillKey);
    if (!craftClass) {
        return res.status(400).json({ success: false, message: '無效的鍛造技能' });
    }
    const outputItemId = craftCfg.getCraftOutputItemId(craftClass, tier);
    const recipe = craftCfg.getCraftRecipe(tier);
    if (!recipeTotalsMatch(recipe, materials)) {
        return res.status(400).json({ success: false, message: '材料配方不符' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const be = await loadBattleEngine();
        const skillDb = await loadSkillDB();
        const meta = skillDb.getSkillMeta(skillKey);
        if (!meta || meta.craftClass !== craftClass) {
            return res.status(400).json({ success: false, message: '技能與鍛造類型不符' });
        }
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT username, char_name, hp, mp, max_hp, max_mp FROM users WHERE id = ?', [cid]);
            if (!userRows.length) return { success: false, message: '找不到角色' };
            const username = userRows[0].username;
            const creatorName = userRows[0].char_name || username;
            const skillRows = await all(
                `SELECT ps.level, ps.exp, ps.skill_id, sd.max_level
                 FROM Player_Skills ps
                 JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                 WHERE ps.char_id = ? AND sd.skill_key = ?`,
                [cid, skillKey]
            );
            if (!skillRows.length) return { success: false, message: '尚未學習此技能' };
            const row = skillRows[0];
            const skillLv = row.level || 1;
            if (tier > skillLv) {
                return { success: false, message: `製作技能需達 LV${tier} 才能製作 LV${tier} 武器` };
            }
            const mpCost = recipe.mpCost;
            let hp = Math.max(0, Number(userRows[0].hp ?? userRows[0].max_hp));
            let mp = Math.max(0, Number(userRows[0].mp ?? userRows[0].max_mp));
            if (mp < mpCost) return { success: false, message: `MP 不足！需要 ${mpCost}，目前 ${mp}` };
            const consumed = await consumeCraftMaterials(all, run, username, materials);
            if (!consumed.success) return consumed;
            mp -= mpCost;
            const weapon = await grantCraftedWeapon(username, outputItemId, creatorName, skillLv, tier, { all, run });
            const expGain = craftCfg.computeCraftSkillExp(skillLv, tier);
            const applied = be.applySkillExpGain(
                row.level, row.exp, expGain, row.max_level || skillDb.SKILL_MAX_LEVEL
            );
            await run('UPDATE Player_Skills SET level = ?, exp = ? WHERE char_id = ? AND skill_id = ?',
                [applied.level, applied.exp, cid, row.skill_id]);
            await run('UPDATE users SET hp = ?, mp = ? WHERE id = ?', [hp, mp, cid]);
            const itemName = weapon.name || getItemDisplayName(outputItemId);
            return {
                success: true,
                hp, mp,
                weapon,
                itemId: outputItemId,
                itemName,
                skillKey,
                level: applied.level,
                exp: applied.exp,
                skillExpGained: expGain,
                mpCost,
                leveledUp: applied.leveledUp,
                message: `鍛造成功！獲得 ${itemName}`,
            };
        });
        if (!result.success) return res.status(400).json(result);
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /craft-weapon]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/craft-armor', async (req, res) => {
    const { charId, skillKey, armorTier, materials } = req.body;
    const cid = parseInt(charId, 10);
    const tier = parseInt(armorTier, 10);
    if (!cid || !skillKey || !tier || tier < 1 || tier > 10) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    if (!Array.isArray(materials) || materials.length === 0) {
        return res.status(400).json({ success: false, message: '請投入材料' });
    }
    const craftClass = armorCraftCfg.getCraftClassForSkill(skillKey);
    if (!craftClass) {
        return res.status(400).json({ success: false, message: '無效的製作技能' });
    }
    const outputItemId = armorCraftCfg.getCraftOutputItemId(craftClass, tier);
    const recipe = armorCraftCfg.getCraftRecipe(craftClass, tier);
    if (!recipeTotalsMatch(recipe, materials)) {
        return res.status(400).json({ success: false, message: '材料配方不符' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const be = await loadBattleEngine();
        const skillDb = await loadSkillDB();
        const meta = skillDb.getSkillMeta(skillKey);
        if (!meta || meta.skillKind !== 'armor_craft' || meta.craftClass !== craftClass) {
            return res.status(400).json({ success: false, message: '技能與製作類型不符' });
        }
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT username, char_name, hp, mp, max_hp, max_mp FROM users WHERE id = ?', [cid]);
            if (!userRows.length) return { success: false, message: '找不到角色' };
            const username = userRows[0].username;
            const creatorName = userRows[0].char_name || username;
            const skillRows = await all(
                `SELECT ps.level, ps.exp, ps.skill_id, sd.max_level
                 FROM Player_Skills ps
                 JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                 WHERE ps.char_id = ? AND sd.skill_key = ?`,
                [cid, skillKey]
            );
            if (!skillRows.length) return { success: false, message: '尚未學習此技能' };
            const row = skillRows[0];
            const skillLv = row.level || 1;
            if (tier > skillLv) {
                return { success: false, message: `製作技能需達 LV${tier} 才能製作 LV${tier} 裝備` };
            }
            const mpCost = recipe.mpCost;
            let hp = Math.max(0, Number(userRows[0].hp ?? userRows[0].max_hp));
            let mp = Math.max(0, Number(userRows[0].mp ?? userRows[0].max_mp));
            if (mp < mpCost) return { success: false, message: `MP 不足！需要 ${mpCost}，目前 ${mp}` };
            const consumed = await consumeCraftMaterials(all, run, username, materials);
            if (!consumed.success) return consumed;
            mp -= mpCost;
            const armor = await grantCraftedArmor(username, outputItemId, creatorName, skillLv, tier, { all, run });
            const expGain = armorCraftCfg.computeCraftSkillExp(skillLv, tier);
            const applied = be.applySkillExpGain(
                row.level, row.exp, expGain, row.max_level || skillDb.SKILL_MAX_LEVEL
            );
            await run('UPDATE Player_Skills SET level = ?, exp = ? WHERE char_id = ? AND skill_id = ?',
                [applied.level, applied.exp, cid, row.skill_id]);
            await run('UPDATE users SET hp = ?, mp = ? WHERE id = ?', [hp, mp, cid]);
            const itemName = armor.name || getItemDisplayName(outputItemId);
            return {
                success: true,
                hp, mp,
                armor,
                itemId: outputItemId,
                itemName,
                skillKey,
                level: applied.level,
                exp: applied.exp,
                skillExpGained: expGain,
                mpCost,
                leveledUp: applied.leveledUp,
                message: `製作成功！獲得 ${itemName}`,
            };
        });
        if (!result.success) return res.status(400).json(result);
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /craft-armor]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/craft-potion', async (req, res) => {
    const { charId, skillKey, potionTier, materials } = req.body;
    const cid = parseInt(charId, 10);
    const tier = parseInt(potionTier, 10);
    if (!cid || !skillKey || !tier || tier < 1 || tier > 10) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    if (!Array.isArray(materials) || materials.length === 0) {
        return res.status(400).json({ success: false, message: '請投入材料' });
    }
    const craftClass = potionCraftCfg.getCraftClassForSkill(skillKey);
    if (!craftClass) {
        return res.status(400).json({ success: false, message: '無效的藥水製造技能' });
    }
    const outputItemId = potionCraftCfg.getCraftOutputItemId(craftClass, tier);
    const recipe = potionCraftCfg.getCraftRecipe(craftClass, tier);
    if (!recipeTotalsMatch(recipe, materials)) {
        return res.status(400).json({ success: false, message: '材料配方不符' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const be = await loadBattleEngine();
        const skillDb = await loadSkillDB();
        const meta = skillDb.getSkillMeta(skillKey);
        if (!meta || meta.skillKind !== 'potion_craft' || meta.craftClass !== craftClass) {
            return res.status(400).json({ success: false, message: '技能與製作類型不符' });
        }
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT username, hp, mp, max_hp, max_mp FROM users WHERE id = ?', [cid]);
            if (!userRows.length) return { success: false, message: '找不到角色' };
            const username = userRows[0].username;
            const skillRows = await all(
                `SELECT ps.level, ps.exp, ps.skill_id, sd.max_level
                 FROM Player_Skills ps
                 JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                 WHERE ps.char_id = ? AND sd.skill_key = ?`,
                [cid, skillKey]
            );
            if (!skillRows.length) return { success: false, message: '尚未學習此技能' };
            const row = skillRows[0];
            const skillLv = row.level || 1;
            if (tier > skillLv) {
                return { success: false, message: `製作技能需達 LV${tier} 才能製作 Lv${tier} 藥水` };
            }
            const mpCost = recipe.mpCost;
            let hp = Math.max(0, Number(userRows[0].hp ?? userRows[0].max_hp));
            let mp = Math.max(0, Number(userRows[0].mp ?? userRows[0].max_mp));
            if (mp < mpCost) return { success: false, message: `MP 不足！需要 ${mpCost}，目前 ${mp}` };
            const consumed = await consumeCraftMaterials(all, run, username, materials);
            if (!consumed.success) return consumed;
            mp -= mpCost;
            await grantShopItem(username, outputItemId, 1, { all, run });
            const expGain = potionCraftCfg.computePotionCraftSkillExp(skillLv, tier);
            const applied = be.applySkillExpGain(
                row.level, row.exp, expGain, row.max_level || skillDb.SKILL_MAX_LEVEL
            );
            await run('UPDATE Player_Skills SET level = ?, exp = ? WHERE char_id = ? AND skill_id = ?',
                [applied.level, applied.exp, cid, row.skill_id]);
            await run('UPDATE users SET hp = ?, mp = ? WHERE id = ?', [hp, mp, cid]);
            const itemName = getItemDisplayName(outputItemId);
            return {
                success: true,
                hp, mp,
                itemId: outputItemId,
                itemName,
                skillKey,
                level: applied.level,
                exp: applied.exp,
                skillExpGained: expGain,
                mpCost,
                leveledUp: applied.leveledUp,
                message: `調配成功！獲得 ${itemName}`,
            };
        });
        if (!result.success) return res.status(400).json(result);
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /craft-potion]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/set-battle-position', async (req, res) => { const { charId, position } = req.body; if (!charId || !position || ![1, 2, 3, 4].includes(position)) { return res.status(400).json({ success: false, message: '無效的參數' }); } try { const result = await dbRun('UPDATE users SET battle_pos = ? WHERE id = ?', [position, charId]); if (result.changes === 0) { return res.status(404).json({ success: false, message: '找不到該角色' }); } res.json({ success: true, message: '戰鬥位置已更新' }); } catch (err) { console.error("[API /set-battle-position] Error:", err); res.status(500).json({ success: false, message: '資料庫錯誤' }); } });

// 🎒 Inventory API Endpoints
app.get('/get-inventory', async (req, res) => {
    const { username } = req.query;
    if (!username) return res.status(400).json({ success: false, message: "未提供用戶名" });
    try {
        await clampOverstackedInventory(username);
        const items = await dbAll("SELECT * FROM Player_Inventory WHERE username = ? ORDER BY slot_id ASC", [username]);
        res.json(items);
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

app.post('/equip-item', async (req, res) => {
    const { username, instance_id, target_slot, swap_instance_id } = req.body;
    const instId = parseInt(instance_id, 10);
    const targetSlot = parseInt(target_slot, 10);
    const swapId = swap_instance_id != null ? parseInt(swap_instance_id, 10) : null;
    if (!username || !instId || Number.isNaN(targetSlot)) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfUsernameInTrade(username, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT id FROM users WHERE username = ?', [username]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            const charId = userRows[0].id;

            const rows = await all(
                'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                [instId, username]
            );
            if (rows.length === 0) return { success: false, message: '找不到物品' };
            const sourceRow = rows[0];
            const sourceSlot = Number(sourceRow.slot_id);

            let swapRow = null;
            if (swapId) {
                const swapRows = await all(
                    'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                    [swapId, username]
                );
                if (swapRows.length === 0) return { success: false, message: '找不到要交換的物品' };
                swapRow = swapRows[0];
            } else {
                const occupied = await all(
                    'SELECT * FROM Player_Inventory WHERE username = ? AND slot_id = ? AND instance_id != ?',
                    [username, targetSlot, instId]
                );
                if (occupied.length > 0) swapRow = occupied[0];
            }

            await run(
                'UPDATE Player_Inventory SET slot_id = ? WHERE instance_id = ? AND username = ?',
                [targetSlot, instId, username]
            );
            if (swapRow) {
                await run(
                    'UPDATE Player_Inventory SET slot_id = ? WHERE instance_id = ? AND username = ?',
                    [sourceSlot, swapRow.instance_id, username]
                );
            }
            const stats = await recalcAndPersistCharStats(charId, username, { all, run });
            return {
                success: true,
                message: '裝備成功',
                hp: stats.hp,
                mp: stats.mp,
                maxHp: stats.maxHp,
                maxMp: stats.maxMp,
            };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/use-item', async (req, res) => {
    const { username, charId, instanceId, quantity } = req.body;
    const instId = parseInt(instanceId, 10);
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    const cid = parseInt(charId, 10);
    if (!username || !instId || !cid) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const rows = await all(
                'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                [instId, username]
            );
            if (rows.length === 0) return { success: false, message: '找不到物品' };
            const row = rows[0];
            const slot = Number(row.slot_id);
            if (slot < 0 || slot > 19) return { success: false, message: '只能使用背包內的物品' };

            const itemId = Number(row.item_id);
            const itemDef = getItemDef(itemId);
            const effect = ITEM_USE_EFFECTS[itemId];
            const jumpTo = itemDef?.jumpTo;
            const skillSlotBonus = Number(itemDef?.skillSlotBonus) || 0;
            const setElement = itemDef?.setElement;
            const grantMonsterKey = itemDef?.grantMonsterKey;
            const isSpecialUse = skillSlotBonus > 0 || !!setElement || !!grantMonsterKey;
            if (!effect && !jumpTo && !isSpecialUse) {
                return { success: false, message: '此物品無法使用' };
            }

            const have = Number(row.quantity) || 1;
            if (qty > have) return { success: false, message: '數量不足' };

            async function consumeItem() {
                const remainingQty = have - qty;
                if (remainingQty <= 0) {
                    await run('DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?', [instId, username]);
                    return 0;
                }
                await run(
                    'UPDATE Player_Inventory SET quantity = quantity - ? WHERE instance_id = ? AND username = ?',
                    [qty, instId, username]
                );
                return remainingQty;
            }

            if (jumpTo) {
                const consumeOnUse = itemDef.consumeOnUse !== false;
                let remainingQty = have;
                if (consumeOnUse) {
                    remainingQty = await consumeItem();
                }
                return {
                    success: true,
                    jumpTo: {
                        mapId: jumpTo.mapId,
                        floor: jumpTo.floor ?? 1,
                        x: jumpTo.x ?? 5,
                        y: jumpTo.y ?? 5,
                    },
                    consumed: consumeOnUse,
                    remainingQty: Math.max(0, remainingQty),
                    itemId,
                    quantity: qty,
                };
            }

            if (skillSlotBonus > 0) {
                if (qty !== 1) return { success: false, message: '此物品一次只能使用 1 個' };
                const userRows = await all(
                    'SELECT skill_slot_max, char_name FROM users WHERE id = ? AND username = ?',
                    [cid, username]
                );
                if (userRows.length === 0) return { success: false, message: '找不到角色' };
                const cur = Number(userRows[0].skill_slot_max) || 10;
                const SKILL_SLOT_CAP = 30;
                if (cur >= SKILL_SLOT_CAP) {
                    return { success: false, message: `技能位已達上限（${SKILL_SLOT_CAP}）` };
                }
                const next = Math.min(SKILL_SLOT_CAP, cur + skillSlotBonus);
                await run('UPDATE users SET skill_slot_max = ? WHERE id = ?', [next, cid]);
                const remainingQty = await consumeItem();
                return {
                    success: true,
                    skillSlotMax: next,
                    remainingQty,
                    itemId,
                    quantity: qty,
                };
            }

            if (setElement) {
                if (qty !== 1) return { success: false, message: '此物品一次只能使用 1 個' };
                const eleKey = String(setElement);
                if (!['earth', 'water', 'fire', 'wind'].includes(eleKey)) {
                    return { success: false, message: '無效的屬性設定' };
                }
                const userRows = await all('SELECT id FROM users WHERE id = ? AND username = ?', [cid, username]);
                if (userRows.length === 0) return { success: false, message: '找不到角色' };
                const ele = { earth: 0, water: 0, fire: 0, wind: 0 };
                ele[eleKey] = 10;
                await run('UPDATE users SET ele_data = ? WHERE id = ?', [JSON.stringify(ele), cid]);
                const remainingQty = await consumeItem();
                return {
                    success: true,
                    ele,
                    remainingQty,
                    itemId,
                    quantity: qty,
                };
            }

            if (grantMonsterKey) {
                if (qty !== 1) return { success: false, message: '此物品一次只能使用 1 個' };
                const monKey = String(grantMonsterKey);
                const userRows = await all(
                    'SELECT id, char_name FROM users WHERE id = ? AND username = ?',
                    [cid, username]
                );
                if (userRows.length === 0) return { success: false, message: '找不到角色' };
                const petCount = await countPlayerPets(all, cid);
                if (petCount >= PET_OWN_MAX) {
                    return { success: false, message: `寵物欄已滿（最多 ${PET_OWN_MAX} 隻）` };
                }
                const grant = await givePetToPlayerTx(
                    cid,
                    monKey,
                    userRows[0].char_name || username,
                    { all, run }
                );
                if (!grant?.success) {
                    return { success: false, message: grant?.error || grant?.message || '獲得寵物失敗' };
                }
                const remainingQty = await consumeItem();
                return {
                    success: true,
                    pet: grant.pet,
                    petId: grant.petId,
                    remainingQty,
                    itemId,
                    quantity: qty,
                };
            }

            const userRows = await all('SELECT hp, mp, max_hp, max_mp FROM users WHERE id = ? AND username = ?', [cid, username]);
            if (userRows.length === 0) return { success: false, message: '找不到角色' };
            const u = userRows[0];
            const maxHp = u.max_hp || 100;
            const maxMp = u.max_mp || 50;
            let hp = u.hp ?? maxHp;
            let mp = u.mp ?? maxMp;

            if (effect.hp) hp = Math.min(maxHp, hp + effect.hp * qty);
            if (effect.mp) mp = Math.min(maxMp, mp + effect.mp * qty);

            await run('UPDATE users SET hp = ?, mp = ? WHERE id = ?', [hp, mp, cid]);

            const remainingQty = await consumeItem();

            return {
                success: true,
                hp, mp, maxHp, maxMp,
                remainingQty: Math.max(0, remainingQty),
                itemId,
                quantity: qty,
            };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /use-item]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/use-pet-scale-item', async (req, res) => {
    const { username, charId, instanceId, petId } = req.body || {};
    const instId = parseInt(instanceId, 10);
    const cid = parseInt(charId, 10);
    const pid = parseInt(petId, 10);
    if (!username || !instId || !cid || !pid) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const invRows = await all(
                'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                [instId, username]
            );
            if (invRows.length === 0) return { success: false, message: '找不到物品' };
            const row = invRows[0];
            const bagSlot = Number(row.slot_id);
            if (bagSlot < 0 || bagSlot > 19) return { success: false, message: '只能使用背包內的物品' };

            const itemId = Number(row.item_id);
            const itemDef = getItemDef(itemId) || loadItemDatabase()[String(itemId)] || loadItemDatabase()[itemId];
            const delta = Number(itemDef?.petScaleDelta);
            if (!itemDef || !Number.isFinite(delta) || delta === 0) {
                return { success: false, message: '此物品無法改變寵物體型' };
            }

            const petRows = await all(
                'SELECT * FROM Player_Pets WHERE pet_id = ? AND owner_id = ? FOR UPDATE',
                [pid, cid]
            );
            if (petRows.length === 0) return { success: false, message: '找不到寵物' };
            const petRow = petRows[0];
            const be = await loadBattleEngine();
            const oldScale = normalizePetScale(petRow.scale, 1);
            const newScale = normalizePetScale(oldScale + delta, oldScale);
            if (newScale === oldScale) {
                return {
                    success: false,
                    message: delta > 0 ? '體型已達上限（2.50）' : '體型已達下限（0.30）',
                };
            }

            const oldMax = calcPetMaxStats({ ...petRow, scale: oldScale }, be);
            const newMax = calcPetMaxStats({ ...petRow, scale: newScale }, be);
            const oldHp = Math.max(0, Number(petRow.hp) || 0);
            const oldMp = Math.max(0, Number(petRow.mp) || 0);
            // 體型改變時按舊上限比例保留血／魔，再夾入新上限
            const hpRatio = oldMax.maxHp > 0 ? Math.min(1, oldHp / oldMax.maxHp) : 1;
            const mpRatio = oldMax.maxMp > 0 ? Math.min(1, oldMp / oldMax.maxMp) : 1;
            const nextHp = Math.max(0, Math.min(newMax.maxHp, Math.floor(newMax.maxHp * hpRatio)));
            const nextMp = Math.max(0, Math.min(newMax.maxMp, Math.floor(newMax.maxMp * mpRatio)));

            const qty = Math.max(0, Number(row.quantity) || 0);
            if (qty <= 1) {
                await run('DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?', [instId, username]);
            } else {
                await run(
                    'UPDATE Player_Inventory SET quantity = ? WHERE instance_id = ? AND username = ?',
                    [qty - 1, instId, username]
                );
            }
            await run(
                'UPDATE Player_Pets SET scale = ?, hp = ?, mp = ? WHERE pet_id = ? AND owner_id = ?',
                [newScale, nextHp, nextMp, pid, cid]
            );

            return {
                success: true,
                petId: pid,
                petName: petRow.pet_name,
                oldScale,
                scale: newScale,
                hp: nextHp,
                mp: nextMp,
                maxHp: newMax.maxHp,
                maxMp: newMax.maxMp,
            };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /use-pet-scale-item]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/use-pet-command-item', async (req, res) => {
    const { username, charId, instanceId, petId, slotIndex } = req.body;
    const instId = parseInt(instanceId, 10);
    const cid = parseInt(charId, 10);
    const pid = parseInt(petId, 10);
    const slot = parseInt(slotIndex, 10);
    if (!username || !instId || !cid || !pid || slot < 0 || slot > 19) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const invRows = await all(
                'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                [instId, username]
            );
            if (invRows.length === 0) return { success: false, message: '找不到物品' };
            const row = invRows[0];
            const bagSlot = Number(row.slot_id);
            if (bagSlot < 0 || bagSlot > 19) return { success: false, message: '只能使用背包內的物品' };

            const itemId = Number(row.item_id);
            const db = loadItemDatabase();
            const itemDef = db[String(itemId)] || db[itemId];
            const patch = itemDef?.petCommandPatch;
            if (!itemDef || itemDef.type !== 'pet_command' || !isValidPetCommandPatch(patch)) {
                return { success: false, message: '此物品無法用於寵物指令' };
            }

            const petRows = await all('SELECT ai_commands FROM Player_Pets WHERE pet_id = ? AND owner_id = ?', [pid, cid]);
            if (petRows.length === 0) return { success: false, message: '找不到寵物' };

            let cmds = parseJsonField(petRows[0].ai_commands, []);
            if (!Array.isArray(cmds)) cmds = [];
            while (cmds.length < 20) cmds.push('standby');

            const current = cmds[slot];
            if (!matchesPetCommandPatch(current, patch)) {
                const label = petCommandPatchFromLabel(patch);
                return { success: false, message: `第 ${slot + 1} 格並非可轉換的「${label}」指令` };
            }

            const nextCmd = patch.to === 'skill' && patch.skillKey
                ? `skill_${patch.skillKey}_lv${patch.level || 1}`
                : patch.to;
            if (!nextCmd) return { success: false, message: '指令轉換失敗' };
            cmds[slot] = nextCmd;

            await run('UPDATE Player_Pets SET ai_commands = ? WHERE pet_id = ? AND owner_id = ?',
                [JSON.stringify(cmds), pid, cid]);

            const have = Number(row.quantity) || 1;
            if (have <= 1) {
                await run('DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?', [instId, username]);
            } else {
                await run('UPDATE Player_Inventory SET quantity = quantity - 1 WHERE instance_id = ? AND username = ?',
                    [instId, username]);
            }

            return { success: true, petId: pid, slotIndex: slot, ai_commands: cmds, newCommand: nextCmd };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /use-pet-command-item]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/use-pet-skill-upgrade-item', async (req, res) => {
    const { username, charId, instanceId, petId, slotIndex } = req.body;
    const instId = parseInt(instanceId, 10);
    const cid = parseInt(charId, 10);
    const pid = parseInt(petId, 10);
    const slot = parseInt(slotIndex, 10);
    if (!username || !instId || !cid || !pid || slot < 0 || slot > 19) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(cid, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const invRows = await all(
                'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                [instId, username]
            );
            if (invRows.length === 0) return { success: false, message: '找不到物品' };
            const row = invRows[0];
            const bagSlot = Number(row.slot_id);
            if (bagSlot < 0 || bagSlot > 19) return { success: false, message: '只能使用背包內的物品' };

            const itemId = Number(row.item_id);
            const db = loadItemDatabase();
            const itemDef = db[String(itemId)] || db[itemId];
            const tier = Number(itemDef?.petSkillUpgradeTier);
            if (!itemDef || itemDef.type !== 'pet_skill_upgrade' || !tier || tier < 1) {
                return { success: false, message: '此物品無法用於寵物技能升級' };
            }

            const petRows = await all('SELECT ai_commands FROM Player_Pets WHERE pet_id = ? AND owner_id = ?', [pid, cid]);
            if (petRows.length === 0) return { success: false, message: '找不到寵物' };

            let cmds = parseJsonField(petRows[0].ai_commands, []);
            if (!Array.isArray(cmds)) cmds = [];
            while (cmds.length < 20) cmds.push('standby');

            const current = String(cmds[slot] || '').trim();
            const m = current.match(/^skill_(.+)_lv(\d+)$/);
            if (!m) {
                return { success: false, message: '此格並非技能指令，無法升級' };
            }
            const skillKey = m[1];
            const currentLv = parseInt(m[2], 10) || 1;
            if (currentLv !== tier) {
                return { success: false, message: `需要 Lv${tier} 技能格才能使用此升級卷（目前 Lv${currentLv}）` };
            }
            if (currentLv >= 10) {
                return { success: false, message: '此技能已達最高等級' };
            }

            const nextCmd = `skill_${skillKey}_lv${currentLv + 1}`;
            cmds[slot] = nextCmd;

            await run('UPDATE Player_Pets SET ai_commands = ? WHERE pet_id = ? AND owner_id = ?',
                [JSON.stringify(cmds), pid, cid]);

            const have = Number(row.quantity) || 1;
            if (have <= 1) {
                await run('DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?', [instId, username]);
            } else {
                await run('UPDATE Player_Inventory SET quantity = quantity - 1 WHERE instance_id = ? AND username = ?',
                    [instId, username]);
            }

            return { success: true, petId: pid, slotIndex: slot, ai_commands: cmds, newCommand: nextCmd };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        await broadcastPlayerUpdate(cid);
        res.json(result);
    } catch (err) {
        console.error('[API /use-pet-skill-upgrade-item]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/discard-item', async (req, res) => {
    const { username, instanceId, quantity } = req.body;
    const instId = parseInt(instanceId, 10);
    const qty = parseInt(quantity, 10);
    if (!username || !instId || !qty || qty < 1) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfUsernameInTrade(username, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const rows = await all(
                'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                [instId, username]
            );
            if (rows.length === 0) return { success: false, message: '找不到物品' };
            const row = rows[0];
            const slot = Number(row.slot_id);
            if (slot < 0 || slot > 19) return { success: false, message: '只能棄掉背包內的物品' };

            const itemId = Number(row.item_id);
            const have = Number(row.quantity) || 1;
            if (qty > have) return { success: false, message: '數量不足' };

            const meta = getItemStackMeta(itemId);
            if (meta.stackable === false && qty !== 1) {
                return { success: false, message: '此物品只能整件棄掉' };
            }

            if (qty >= have) {
                await run('DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?', [instId, username]);
            } else {
                await run(
                    'UPDATE Player_Inventory SET quantity = quantity - ? WHERE instance_id = ? AND username = ?',
                    [qty, instId, username]
                );
            }
            return { success: true, itemId, quantity: qty };
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        res.json(result);
    } catch (err) {
        console.error('[API /discard-item]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});
app.post('/update-inventory-slots', async (req, res) => {
    const { username, swaps } = req.body;
    if (!username || !swaps) return res.status(400).json({ success: false, message: "Invalid request" });
    try {
        if (await rejectIfUsernameInTrade(username, res)) return;
        await withTransaction(async ({ run }) => {
            for (const i of swaps) {
                await run("UPDATE Player_Inventory SET slot_id = ? WHERE instance_id = ? AND username = ?",
                    [i.newSlot, i.instanceId, username]);
            }
        });
        res.json({ success: true, message: "位置已儲存到雲端！" });
    } catch (err) {
        res.status(500).json({ success: false, message: "DB error" });
    }
});

async function getBagSlotRow(all, username, slotId) {
    const slot = parseInt(slotId, 10);
    if (Number.isNaN(slot) || slot < 0 || slot > 19) return null;
    const rows = await all(
        'SELECT * FROM Player_Inventory WHERE username = ? AND slot_id = ?',
        [username, slot]
    );
    return rows.length ? rows[0] : null;
}

function rowQuantity(row) {
    if (!row) return 0;
    const q = Number(row.quantity);
    return Number.isFinite(q) && q > 0 ? q : 1;
}

app.post('/merge-inventory-stacks', async (req, res) => {
    const { username, fromSlot, toSlot } = req.body;
    const from = parseInt(fromSlot, 10);
    const to = parseInt(toSlot, 10);
    if (!username || Number.isNaN(from) || Number.isNaN(to) || from < 0 || from > 19 || to < 0 || to > 19) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    if (from === to) {
        return res.status(400).json({ success: false, message: '無法合併到同一格' });
    }
    try {
        if (await rejectIfUsernameInTrade(username, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const sourceRow = await getBagSlotRow(all, username, from);
            const targetRow = await getBagSlotRow(all, username, to);
            if (!sourceRow) return { success: false, message: '來源格沒有物品' };
            if (!targetRow) return { success: false, message: '目標格沒有物品' };
            const sourceItemId = Number(sourceRow.item_id);
            const targetItemId = Number(targetRow.item_id);
            if (sourceItemId !== targetItemId) {
                return { success: false, message: '物品種類不同，無法合併' };
            }
            const meta = getItemStackMeta(sourceItemId);
            if (meta.stackable === false) {
                return { success: false, message: '此物品無法疊加' };
            }
            const maxStack = meta.maxStack || 99;
            const sourceQty = rowQuantity(sourceRow);
            const targetQty = rowQuantity(targetRow);
            const canAdd = maxStack - targetQty;
            const mergeQty = Math.min(sourceQty, canAdd);
            if (mergeQty <= 0) {
                return { success: false, message: '目標格已達堆疊上限' };
            }
            const newTargetQty = targetQty + mergeQty;
            const newSourceQty = sourceQty - mergeQty;
            await run(
                'UPDATE Player_Inventory SET quantity = ? WHERE instance_id = ? AND username = ?',
                [newTargetQty, targetRow.instance_id, username]
            );
            if (newSourceQty <= 0) {
                await run('DELETE FROM Player_Inventory WHERE instance_id = ? AND username = ?',
                    [sourceRow.instance_id, username]);
            } else {
                await run(
                    'UPDATE Player_Inventory SET quantity = ? WHERE instance_id = ? AND username = ?',
                    [newSourceQty, sourceRow.instance_id, username]
                );
            }
            return { success: true, fromSlot: from, toSlot: to, merged: mergeQty };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /merge-inventory-stacks]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

app.post('/split-inventory-stack', async (req, res) => {
    const { username, fromSlot, toSlot, quantity } = req.body;
    const from = parseInt(fromSlot, 10);
    const to = parseInt(toSlot, 10);
    const qty = parseInt(quantity, 10);
    if (!username || Number.isNaN(from) || Number.isNaN(to) || Number.isNaN(qty) || qty < 1) {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    if (from === to) {
        return res.status(400).json({ success: false, message: '無法分拆到同一格' });
    }
    try {
        if (await rejectIfUsernameInTrade(username, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const sourceRow = await getBagSlotRow(all, username, from);
            const targetRow = await getBagSlotRow(all, username, to);
            if (!sourceRow) return { success: false, message: '來源格沒有物品' };
            if (targetRow) return { success: false, message: '目標格已有物品' };
            const itemId = Number(sourceRow.item_id);
            const meta = getItemStackMeta(itemId);
            if (meta.stackable === false) {
                return { success: false, message: '此物品無法分拆' };
            }
            const sourceQty = rowQuantity(sourceRow);
            if (qty > sourceQty) return { success: false, message: '數量不足' };
            if (qty === sourceQty) {
                await run(
                    'UPDATE Player_Inventory SET slot_id = ? WHERE instance_id = ? AND username = ?',
                    [to, sourceRow.instance_id, username]
                );
                return { success: true, fromSlot: from, toSlot: to, quantity: qty, moved: true };
            }
            const remaining = sourceQty - qty;
            await run(
                'UPDATE Player_Inventory SET quantity = ? WHERE instance_id = ? AND username = ?',
                [remaining, sourceRow.instance_id, username]
            );
            // 新 row 保留完整欄位（acc_level, current_dur, max_dur 等 default），
            // 避免將來 load 時 client 誤判飾物 LV。SQLite/MySQL 嘅 column default 會自動套用。
            await run(
                'INSERT INTO Player_Inventory (username, item_id, slot_id, quantity) VALUES (?, ?, ?, ?)',
                [username, itemId, to, qty]
            );
            return { success: true, fromSlot: from, toSlot: to, quantity: qty, moved: false };
        });
        if (!result.success) return res.status(400).json(result);
        res.json(result);
    } catch (err) {
        console.error('[API /split-inventory-stack]', err);
        res.status(500).json({ success: false, message: err.message || 'DB error' });
    }
});

// --- 🐾 Pet System API Endpoints ---
app.post('/set-active-pet', async (req, res) => {
    const { char_id, pet_id } = req.body;
    if (!char_id || pet_id === undefined) return res.status(400).json({ success: false, message: '無效的參數' });
    try {
        if (await rejectIfCharInTrade(char_id, res)) return;
        const newActivePet = await withTransaction(async ({ all, run }) => {
            await run('UPDATE Player_Pets SET is_active = 0 WHERE owner_id = ?', [char_id]);
            const targetPetId = parseInt(pet_id, 10);
            if (targetPetId <= 0) {
                const userRows = await all('SELECT pet_formation_json FROM users WHERE id = ?', [char_id]);
                await ensureFormationSlot3(char_id, userRows[0]?.pet_formation_json, { persist: true, txDb: { all, run } });
                return null;
            }
            const petRows = await all('SELECT * FROM Player_Pets WHERE pet_id = ? AND owner_id = ?', [targetPetId, char_id]);
            if (petRows.length === 0) throw new Error('找不到指定的寵物或權限不足。');
            if (!petHpDeployable(petRows[0].hp)) throw new Error('寵物 HP 歸零，無法出戰！請先治療。');
            const updateResult = await run('UPDATE Player_Pets SET is_active = 1 WHERE owner_id = ? AND pet_id = ?', [char_id, targetPetId]);
            if (updateResult.changes === 0) throw new Error('找不到指定的寵物或權限不足。');
            const pet = petRows[0];
            let formatted = formatActivePet(pet);
            if (!pet.ai_commands || pet.ai_commands === '[]' || pet.ai_commands === '') {
                await run('UPDATE Player_Pets SET ai_commands = ? WHERE pet_id = ?', [JSON.stringify(formatted.ai_commands), pet.pet_id]);
            }
            const userRows = await all('SELECT pet_formation_json FROM users WHERE id = ?', [char_id]);
            await ensureFormationSlot3(char_id, userRows[0]?.pet_formation_json, { persist: true, txDb: { all, run } });
            return formatted;
        });
        await broadcastPlayerUpdate(char_id);
        res.json({ success: true, newActivePet });
    } catch (err) {
        console.error("[API /set-active-pet] Error:", err);
        res.status(500).json({ success: false, message: '資料庫操作失敗: ' + err.message });
    }
});

app.get('/get-pets/:charId', async (req, res) => {
    const { charId } = req.params; 
    if (!charId) return res.status(400).json({ success: false, message: "Character ID required." });
    
    try {
        const playerPets = await dbAll(
            "SELECT * FROM Player_Pets WHERE owner_id = ? AND COALESCE(in_bank, 0) = 0",
            [charId]
        );
        const fullPetData = await Promise.all(playerPets.map(async (pet) => {
            let commands = [];

            try {
                if (!pet.ai_commands || pet.ai_commands === '[]' || pet.ai_commands === '') {
                    commands = generateAndShuffleAICommands();
                    await dbRun('UPDATE Player_Pets SET ai_commands = ? WHERE pet_id = ?', [JSON.stringify(commands), pet.pet_id]);
                } else {
                    commands = typeof pet.ai_commands === 'string' ? JSON.parse(pet.ai_commands) : pet.ai_commands;
                }
            } catch(e) { commands = generateAndShuffleAICommands(); }

            const monsterBase = MonsterDB && MonsterDB[pet.monster_id] ? MonsterDB[pet.monster_id] : null;
            const finalPetName = pet.pet_name || (monsterBase ? monsterBase.name : null) || `神秘魔物(ID:${pet.monster_id})`;

            let parsedBp = {};
            try { if (pet.bp) parsedBp = typeof pet.bp === 'string' ? JSON.parse(pet.bp) : pet.bp; } catch(e) {}

            // 注入最大 HP / MP（DB 沒這欄位），對齊 pika hospital.js 計算；
            // 沒有這欄位的話，Godot 會把 max_hp 當成 hp（永遠滿血），導致醫院永遠按不到。
            let maxHp = null;
            let maxMp = null;
            try {
                const be = await loadBattleEngine();
                // 同 /hospital-heal 用同一條路徑實算（max 係 BP 嘅衍生值，唔存 DB）
                const stats = resolvePetMaxStats(pet, be);
                if (stats) {
                    maxHp = Number(stats.maxHp) || null;
                    maxMp = Number(stats.maxMp) || null;
                }
            } catch (e) {
                console.warn('[get-pets] calcPetMaxStats failed for pet', pet.pet_id, e.message);
            }
            // ⚠️ hp 高過上限（例如捉寵當刻寫錯）就夾返落去，唔好俾 UI 顯示成爆血
            if (maxHp && Number(pet.hp) > maxHp) pet.hp = maxHp;
            if (maxMp && Number(pet.mp) > maxMp) pet.mp = maxMp;
            // 完整 debug：印出實際塞進去嘅 hp/maxHp 同 monster_id/level，方便排查
            console.log('[get-pets]', pet.pet_id, pet.pet_name, 'lv=', pet.level,
                'monster=', pet.monster_id, 'hp=', pet.hp, 'mp=', pet.mp,
                'computedMaxHp=', maxHp, 'computedMaxMp=', maxMp);

            return {
                ...pet,
                scale: normalizePetScale(pet.scale, 1),
                bp: parsedBp,
                pet_name: finalPetName,
                ai_commands: commands,
                attributes: monsterBase?.attributes || null,
                race: monsterBase?.race || null,
                // 提供 maxHp/maxMp 兩種 snake/camel 命名，順便補上 max_hp/max_mp 給 Godot client
                maxHp: maxHp,
                maxMp: maxMp,
                max_hp: maxHp,
                max_mp: maxMp,
            };
        }));
        res.json({ success: true, pets: fullPetData });
    } catch (err) { 
        console.error("[API /get-pets] 嚴重錯誤:", err); 
        res.status(500).json({ success: false, message: "DB error: " + err.message }); 
    }
});

app.get('/pet-formation/:charId', async (req, res) => {
    const charId = parseInt(req.params.charId, 10);
    if (!charId) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        const [skills, rows] = await Promise.all([
            formatCharSkills(charId),
            dbAll('SELECT pet_formation_json FROM users WHERE id = ?', [charId]),
        ]);
        if (!rows.length) return res.status(404).json({ success: false, message: '找不到角色' });
        const beastKingLv = Number(skills.find((s) => s.skillKey === 'life_beast_king')?.level || 0);
        let formation = parsePetFormation(rows[0].pet_formation_json);
        formation = await ensureFormationSlot3(charId, formation, { persist: false, beastKingLv });

        // prune 已刪／唔屬於你／HP=0 嘅槽
        const candidateIds = Object.values(formation).filter((v) => v != null).map(Number);
        let pruned = false;
        if (candidateIds.length) {
            const placeholders = candidateIds.map(() => '?').join(',');
            const ownedRows = await dbAll(
                `SELECT pet_id, hp FROM Player_Pets WHERE owner_id = ? AND pet_id IN (${placeholders})`,
                [charId, ...candidateIds]
            );
            const pack = pruneInvalidFormationPets(formation, ownedRows);
            formation = pack.formation;
            pruned = pack.pruned;
            formation = await ensureFormationSlot3(charId, formation, { persist: false, beastKingLv });
            if (pruned) {
                await dbRun(
                    'UPDATE users SET pet_formation_json = ? WHERE id = ?',
                    [JSON.stringify(formation), charId]
                );
            }
        }

        res.json({
            success: true,
            formation,
            beastKingLv,
            unlockedSlots: beastKingUnlockedSlots(beastKingLv),
            slotOrder: [1, 2, 3, 4, 5],
            centerSlot: 3,
            pruned,
        });
    } catch (err) {
        console.error('[API /pet-formation/:charId]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/save-pet-formation', async (req, res) => {
    const charId = parseInt(req.body?.charId, 10);
    const incoming = req.body?.formation;
    if (!charId || !incoming || typeof incoming !== 'object') {
        return res.status(400).json({ success: false, message: '參數不全' });
    }
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const result = await withTransaction(async ({ all, run }) => {
            const userRows = await all('SELECT username FROM users WHERE id = ?', [charId]);
            if (!userRows.length) return { success: false, message: '找不到角色' };
            const skillRows = await all(
                `SELECT ps.level
                 FROM Player_Skills ps
                 JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                 WHERE ps.char_id = ? AND sd.skill_key = 'life_beast_king'
                 LIMIT 1`,
                [charId]
            );
            const beastKingLv = Number(skillRows[0]?.level || 0);
            if (beastKingLv <= 0) return { success: false, message: '尚未學習馴獸師之王' };
            const unlockedSlots = beastKingUnlockedSlots(beastKingLv);
            const unlockedSet = new Set(unlockedSlots.map(String));
            let next = parsePetFormation(incoming);
            next = await ensureFormationSlot3(charId, next, {
                txDb: { all, run },
                beastKingLv,
            });
            const normalized = normalizeBeastKingFormation(next, beastKingLv);
            next = normalized.formation;
            Object.keys(next).forEach((slot) => {
                if (!unlockedSet.has(slot)) next[slot] = null;
            });

            // 查所有候選槽；已刪／唔屬於你／HP=0 自動清掉，唔再硬 fail
            const candidateIds = [];
            Object.keys(next).forEach((slot) => {
                if (next[slot] != null) candidateIds.push(Number(next[slot]));
            });
            let ownedRows = [];
            if (candidateIds.length) {
                const placeholders = candidateIds.map(() => '?').join(',');
                ownedRows = await all(
                    `SELECT pet_id, hp FROM Player_Pets WHERE owner_id = ? AND pet_id IN (${placeholders})`,
                    [charId, ...candidateIds]
                );
            }
            const prunedPack = pruneInvalidFormationPets(next, ownedRows);
            next = prunedPack.formation;
            next = await ensureFormationSlot3(charId, next, {
                txDb: { all, run },
                beastKingLv,
            });

            const chosenPetIds = [];
            Object.keys(next).forEach((slot) => {
                if (!unlockedSet.has(slot)) next[slot] = null;
                const v = next[slot];
                if (v != null) chosenPetIds.push(Number(v));
            });
            const unique = new Set(chosenPetIds);
            if (unique.size !== chosenPetIds.length) {
                return { success: false, message: '同一寵物不可重複上陣' };
            }
            // 理論上已全清；若仍有 HP=0（非主寵），拒絕
            if (chosenPetIds.length) {
                const placeholders = chosenPetIds.map(() => '?').join(',');
                const rows = await all(
                    `SELECT pet_id, hp FROM Player_Pets WHERE owner_id = ? AND pet_id IN (${placeholders})`,
                    [charId, ...chosenPetIds]
                );
                if (rows.length !== chosenPetIds.length || rows.some((r) => !petHpDeployable(r.hp))) {
                    const again = pruneInvalidFormationPets(next, rows);
                    next = again.formation;
                    next = await ensureFormationSlot3(charId, next, {
                        txDb: { all, run },
                        beastKingLv,
                    });
                    const stillDead = Object.values(next).some((id) => {
                        if (id == null) return false;
                        const row = rows.find((r) => Number(r.pet_id) === Number(id));
                        return row && !petHpDeployable(row.hp);
                    });
                    if (stillDead) return { success: false, message: '不可配置HP為0的寵物' };
                }
            }
            await run('UPDATE users SET pet_formation_json = ? WHERE id = ?', [JSON.stringify(next), charId]);
            return { success: true, formation: next, beastKingLv, unlockedSlots, pruned: !!prunedPack.pruned };
        });
        if (!result.success) return res.status(400).json(result);
        await broadcastPlayerUpdate(charId);
        res.json(result);
    } catch (err) {
        console.error('[API /save-pet-formation]', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/update-pet-status', async (req, res) => {
    const { charId, petId, isActive } = req.body;
    if (!charId || petId === undefined) return res.status(400).json({ success: false, message: "Invalid params" });
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        await withTransaction(async ({ all, run }) => {
            await run('UPDATE Player_Pets SET is_active = 0 WHERE owner_id = ?', [charId]);
            if (isActive === true) {
                const rows = await all('SELECT hp FROM Player_Pets WHERE pet_id = ? AND owner_id = ?', [petId, charId]);
                if (rows.length === 0) throw new Error('Pet not found');
                if (!petHpDeployable(rows[0].hp)) throw new Error('寵物 HP 歸零，無法出戰！請先治療。');
                const r = await run('UPDATE Player_Pets SET is_active = 1 WHERE owner_id = ? AND pet_id = ?', [charId, petId]);
                if (r.changes === 0) throw new Error('Pet not found');
            }
            const userRows = await all('SELECT pet_formation_json FROM users WHERE id = ?', [charId]);
            await ensureFormationSlot3(charId, userRows[0]?.pet_formation_json, { persist: true, txDb: { all, run } });
        });
        await broadcastPlayerUpdate(charId);
        res.json({ success: true, message: 'Active pet updated.' });
    } catch (err) {
        console.error("[API /update-pet-status] Error:", err);
        res.status(500).json({ success: false, message: "DB error: " + err.message });
    }
});
app.post('/rename-pet', async (req, res) => { const { charId, petId, newName } = req.body; if (!charId || !petId || newName === undefined) return res.status(400).json({ success: false, message: "參數不全" }); if (newName.length > 7) return res.status(400).json({ success: false, message: "名字太長" }); try { if (await rejectIfCharInTrade(charId, res)) return; await dbRun('UPDATE Player_Pets SET pet_name = ? WHERE pet_id = ? AND owner_id = ?', [newName, petId, charId]); res.json({ success: true }); } catch (err) { res.status(500).json({ success: false, message: err.message }); } });
app.post('/release-pet', async (req, res) => {
    const { charId, petId } = req.body;
    if (!charId || !petId) return res.status(400).json({ success: false, message: "參數不全" });
    try {
        if (await rejectIfCharInTrade(charId, res)) return;
        const wasActive = await withTransaction(async ({ all, run }) => {
            const petInfo = await all('SELECT is_active FROM Player_Pets WHERE pet_id = ? AND owner_id = ?', [petId, charId]);
            if (petInfo.length === 0) return { notFound: true };
            const active = Number(petInfo[0].is_active) === 1;
            await run('DELETE FROM Player_Pets WHERE pet_id = ? AND owner_id = ?', [petId, charId]);
            await clearPetIdFromUserFormation(charId, petId, { txDb: { all, run } });
            return { wasActive: active };
        });
        if (wasActive.notFound) return res.status(404).json({ success: false, message: '找不到寵物' });
        if (wasActive.wasActive) await broadcastPlayerUpdate(charId);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// --- 👥 好友系統 ---
const FRIEND_MAX = 30;
const FRIEND_MSG_MAX_PER_PAIR = 10;

function getOnlineCharIdSet() {
    const online = new Set();
    io.sockets.sockets.forEach(s => {
        if (s.data?.char_id) online.add(s.data.char_id);
    });
    return online;
}

function findSocketByCharId(charId) {
    const cid = Number(charId);
    if (!cid) return null;
    for (const s of io.sockets.sockets.values()) {
        if (Number(s.data?.char_id) === cid) return s;
    }
    return null;
}

function emitToCharId(charId, event, data) {
    const sock = findSocketByCharId(charId);
    if (sock) sock.emit(event, data);
}

async function countFriends(charId) {
    const rows = await dbAll('SELECT COUNT(*) AS cnt FROM Player_Friends WHERE char_id = ?', [charId]);
    return rows[0]?.cnt ?? 0;
}

async function hasFriendship(charId, friendCharId) {
    const rows = await dbAll(
        'SELECT 1 FROM Player_Friends WHERE char_id = ? AND friend_char_id = ? LIMIT 1',
        [charId, friendCharId]
    );
    return rows.length > 0;
}

async function trimFriendMessages(charA, charB) {
    const rows = await dbAll(
        `SELECT message_id FROM Player_Friend_Messages
         WHERE (from_char_id = ? AND to_char_id = ?) OR (from_char_id = ? AND to_char_id = ?)
         ORDER BY created_at DESC`,
        [charA, charB, charB, charA]
    );
    if (rows.length <= FRIEND_MSG_MAX_PER_PAIR) return;
    const excess = rows.slice(FRIEND_MSG_MAX_PER_PAIR).map(r => r.message_id);
    const placeholders = excess.map(() => '?').join(',');
    await dbRun(`DELETE FROM Player_Friend_Messages WHERE message_id IN (${placeholders})`, excess);
}

app.get('/friends/:charId', async (req, res) => {
    const charId = parseInt(req.params.charId, 10);
    if (!charId) return res.status(400).json({ success: false, message: '無效角色 ID' });
    try {
        const onlineSet = getOnlineCharIdSet();
        const rows = await dbAll(
            `SELECT u.id AS char_id, u.char_name, u.level, u.skin_id,
                    (SELECT COUNT(*) FROM Player_Friend_Messages m
                     WHERE m.to_char_id = ? AND m.from_char_id = u.id AND m.is_read = 0) AS unread_count
             FROM Player_Friends pf
             JOIN users u ON u.id = pf.friend_char_id
             WHERE pf.char_id = ?
             ORDER BY u.char_name`,
            [charId, charId]
        );
        const friends = rows.map(r => ({
            char_id: r.char_id,
            char_name: r.char_name,
            level: r.level,
            skin_id: r.skin_id,
            online: onlineSet.has(r.char_id),
            unreadCount: r.unread_count ?? 0,
        }));
        res.json({ success: true, friends, count: friends.length, max: FRIEND_MAX });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/friends/add', async (req, res) => {
    const charId = parseInt(req.body.charId, 10);
    const targetCharId = parseInt(req.body.targetCharId, 10);
    if (!charId || !targetCharId) return res.status(400).json({ success: false, message: '參數不全' });
    if (charId === targetCharId) return res.status(400).json({ success: false, message: '無法加自己為好友' });
    try {
        const policy = await getInvitePolicyForChar(targetCharId, 'friend_invite');
        if (policy === 'deny') {
            return res.json({ success: false, message: '對方拒絕好友邀請' });
        }
        if (policy === 'ask') {
            const targetSock = findSocketByCharId(targetCharId);
            if (!targetSock) {
                return res.json({ success: false, message: '對方離線，無法發送邀請' });
            }
            const fromSock = findSocketByCharId(charId);
            const fromName = fromSock?.data?.name || fromSock?.data?.char_name || '玩家';
            const inv = createSocialInvite({
                type: 'friend',
                fromSocketId: fromSock?.id || null,
                toSocketId: targetSock.id,
                fromCharId: charId,
                toCharId: targetCharId,
                fromName,
            });
            targetSock.emit('social_invite', {
                inviteId: inv.inviteId,
                type: 'friend',
                fromName,
                fromCharId: charId,
                message: `${fromName} 想加你為好友`,
            });
            return res.json({ success: true, pending: true, message: '已發送好友邀請，等待對方回應' });
        }
        const result = await executeFriendAdd(charId, targetCharId);
        if (result.success) {
            emitToCharId(targetCharId, 'friend_added', {
                fromCharId: charId,
                fromName: result.fromName,
            });
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/friends/remove', async (req, res) => {
    const charId = parseInt(req.body.charId, 10);
    const friendCharId = parseInt(req.body.friendCharId, 10);
    if (!charId || !friendCharId) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        await withTransaction(async ({ run }) => {
            await run('DELETE FROM Player_Friends WHERE char_id = ? AND friend_char_id = ?', [charId, friendCharId]);
            await run('DELETE FROM Player_Friends WHERE char_id = ? AND friend_char_id = ?', [friendCharId, charId]);
        });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.get('/friends/messages', async (req, res) => {
    const charId = parseInt(req.query.charId, 10);
    const friendCharId = parseInt(req.query.friendCharId, 10);
    if (!charId || !friendCharId) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        const rows = await dbAll(
            `SELECT message_id, from_char_id, to_char_id, body, is_read, created_at
             FROM Player_Friend_Messages
             WHERE (from_char_id = ? AND to_char_id = ?) OR (from_char_id = ? AND to_char_id = ?)
             ORDER BY created_at ASC
             LIMIT ?`,
            [charId, friendCharId, friendCharId, charId, FRIEND_MSG_MAX_PER_PAIR]
        );
        await dbRun(
            'UPDATE Player_Friend_Messages SET is_read = 1 WHERE to_char_id = ? AND from_char_id = ? AND is_read = 0',
            [charId, friendCharId]
        );
        res.json({ success: true, messages: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post('/friends/send', async (req, res) => {
    const fromCharId = parseInt(req.body.fromCharId, 10);
    const toCharId = parseInt(req.body.toCharId, 10);
    const body = String(req.body.body || '').trim().slice(0, 100);
    if (!fromCharId || !toCharId || !body) return res.status(400).json({ success: false, message: '參數不全' });
    try {
        const result = await withTransaction(async ({ all, run }) => {
            const iHaveThem = (await all(
                'SELECT 1 FROM Player_Friends WHERE char_id = ? AND friend_char_id = ?',
                [fromCharId, toCharId]
            )).length > 0;
            const theyHaveMe = (await all(
                'SELECT 1 FROM Player_Friends WHERE char_id = ? AND friend_char_id = ?',
                [toCharId, fromCharId]
            )).length > 0;
            if (!iHaveThem) return { success: false, message: '對方已不是你的好友' };
            if (!theyHaveMe) return { success: false, message: '對方已刪除你的好友' };
            const ins = await run(
                'INSERT INTO Player_Friend_Messages (from_char_id, to_char_id, body) VALUES (?, ?, ?)',
                [fromCharId, toCharId, body]
            );
            await trimFriendMessages(fromCharId, toCharId);
            const fromRows = await all('SELECT char_name FROM users WHERE id = ?', [fromCharId]);
            return {
                success: true,
                messageId: ins.lastID,
                fromName: fromRows[0]?.char_name || '玩家',
                body,
                createdAt: new Date().toISOString(),
            };
        });
        if (result.success) {
            emitToCharId(toCharId, 'friend_message', {
                fromCharId,
                fromName: result.fromName,
                body: result.body,
                createdAt: result.createdAt,
            });
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// --- 🚀 Socket.io Server Logic (防炸優化相容版本) ---

async function getFullPlayerState(charId) {
    try {
        const userRow = await dbAll("SELECT *, id as char_id FROM users WHERE id = ?", [charId]);
        if (userRow.length === 0) return null;
        const playerState = userRow[0];
        
        const activePetRows = await dbAll("SELECT * FROM Player_Pets WHERE owner_id = ? AND is_active = 1 LIMIT 1", [charId]);
        let activePet = null;
        if (activePetRows.length > 0) {
            const row = activePetRows[0];
            if (petHpDeployable(row.hp)) {
                activePet = formatActivePet(row, { persistMissingAi: true });
            } else {
                await dbRun('UPDATE Player_Pets SET is_active = 0 WHERE pet_id = ? AND owner_id = ?', [row.pet_id, charId]);
            }
        }

        const userBp = parseJsonField(playerState.bp_data, {});
        const userEle = parseJsonField(playerState.ele_data, {});
        let skills = [];
        try {
            skills = await formatCharSkills(charId);
        } catch (e) {
            console.warn('[getFullPlayerState] skills load failed:', e.message);
        }

        const advTitleLabel = getAdvTitleLabelFromUser(playerState);
        return {
            ...playerState,
            bp: userBp,
            ele: userEle,
            active_pet: activePet,
            pet_formation: parsePetFormation(playerState.pet_formation_json),
            skills,
            adv_title: advTitleLabel,
            adv_title_label: advTitleLabel,
            is_adventurer: playerState.is_adventurer,
            show_adv_title: playerState.show_adv_title,
            reputation: playerState.reputation ?? 0,
        };
    } catch(err) {
        console.error("[getFullPlayerState] 嚴重防禦攔截:", err.message);
        return null;
    }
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

async function broadcastOnlineCount() {
    const sockets = await io.fetchSockets();
    const count = sockets.length;
    const roster = sockets.map(s => ({
        id: s.id,
        char_id: s.data?.char_id ?? null,
        char_name: s.data?.char_name || s.data?.name || null,
        name: s.data?.name || s.data?.char_name || null,
    }));
    console.log(`[Socket.io] Broadcasting online count: ${count}`);
    io.emit('online_count', { count, roster });
}

// --- 隊伍系統 ---
const MAX_PARTY_SIZE = 5;
const playerPartyMap = new Map();
const parties = new Map();
const pendingSocialInvites = new Map();
const SOCIAL_INVITE_TTL_MS = 30000;

function makeSocialInviteId() {
    return `inv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function clearSocialInvite(inviteId) {
    const inv = pendingSocialInvites.get(inviteId);
    if (!inv) return;
    if (inv.timeoutId) clearTimeout(inv.timeoutId);
    pendingSocialInvites.delete(inviteId);
}

function createSocialInvite(payload) {
    const inviteId = makeSocialInviteId();
    const inv = { ...payload, inviteId, createdAt: Date.now() };
    inv.timeoutId = setTimeout(() => {
        const cur = pendingSocialInvites.get(inviteId);
        if (!cur) return;
        pendingSocialInvites.delete(inviteId);
        try {
            io.to(cur.fromSocketId).emit('social_invite_result', {
                inviteId,
                type: cur.type,
                accepted: false,
                reason: '對方未回應（超時）',
            });
            io.to(cur.toSocketId).emit('social_invite_expired', { inviteId });
        } catch (_) {}
    }, SOCIAL_INVITE_TTL_MS);
    pendingSocialInvites.set(inviteId, inv);
    return inv;
}

async function getInvitePolicyForChar(charId, field) {
    const settings = await getPlayerSettings(charId);
    return settings[field] || 'ask';
}

function executePartyJoin(joinerSocket, targetId) {
    if (!targetId || targetId === joinerSocket.id) {
        joinerSocket.emit('party_error', { message: '無法加入自己的隊伍' });
        return false;
    }
    const targetSocket = io.sockets.sockets.get(targetId);
    if (!targetSocket) {
        joinerSocket.emit('party_error', { message: '對方已離線' });
        return false;
    }
    removePlayerFromParty(joinerSocket.id);
    let partyId = playerPartyMap.get(targetId);
    let party;
    if (!partyId) {
        partyId = targetId;
        party = { id: partyId, leaderId: targetId, memberIds: [] };
        parties.set(partyId, party);
        playerPartyMap.set(targetId, partyId);
    } else {
        party = parties.get(partyId);
    }
    if (!party) {
        joinerSocket.emit('party_error', { message: '隊伍不存在' });
        return false;
    }
    if (party.memberIds.length >= MAX_PARTY_SIZE - 1) {
        joinerSocket.emit('party_error', { message: '隊伍已滿（最多 5 人）' });
        return false;
    }
    if (joinerSocket.id === party.leaderId || party.memberIds.includes(joinerSocket.id)) return false;
    party.memberIds.push(joinerSocket.id);
    playerPartyMap.set(joinerSocket.id, partyId);
    broadcastParty(party);
    return true;
}

async function executeFriendAdd(charId, targetCharId) {
    return withTransaction(async ({ all, run }) => {
        const targetRows = await all('SELECT id, char_name FROM users WHERE id = ?', [targetCharId]);
        if (targetRows.length === 0) return { success: false, message: '找不到該角色' };
        const myCount = (await all('SELECT COUNT(*) AS cnt FROM Player_Friends WHERE char_id = ?', [charId]))[0]?.cnt ?? 0;
        const theirCount = (await all('SELECT COUNT(*) AS cnt FROM Player_Friends WHERE char_id = ?', [targetCharId]))[0]?.cnt ?? 0;
        if (myCount >= FRIEND_MAX) return { success: false, message: '你的好友已滿（上限 30 位）' };
        if (theirCount >= FRIEND_MAX) return { success: false, message: '對方好友已滿（上限 30 位）' };
        const existing = await all(
            'SELECT 1 FROM Player_Friends WHERE char_id = ? AND friend_char_id = ?',
            [charId, targetCharId]
        );
        if (existing.length > 0) return { success: false, message: '已是好友' };
        await run('INSERT INTO Player_Friends (char_id, friend_char_id) VALUES (?, ?)', [charId, targetCharId]);
        await run('INSERT INTO Player_Friends (char_id, friend_char_id) VALUES (?, ?)', [targetCharId, charId]);
        const myRows = await all('SELECT char_name FROM users WHERE id = ?', [charId]);
        return {
            success: true,
            targetName: targetRows[0].char_name,
            fromName: myRows[0]?.char_name || '玩家',
        };
    });
}

function getSocketName(socketId) {
    const s = io.sockets.sockets.get(socketId);
    return (s && s.data && (s.data.name || s.data.char_name)) || '玩家';
}

function buildPartyPayload(party) {
    return {
        partyId: party.id,
        leader: party.leaderId,
        members: [...party.memberIds],
        leaderName: getSocketName(party.leaderId),
        memberNames: party.memberIds.map(getSocketName)
    };
}

function clearPartyFlagsOnSocket(socketId) {
    const s = io.sockets.sockets.get(socketId);
    if (!s || !s.data) return;
    delete s.data.partyLeader;
    delete s.data.partyMembers;
    delete s.data.partyChain;
    s.data.disablePetStroll = false;
    io.emit('player_update', { player: { ...s.data } });
}

function applyPartyFlagsToSockets(party) {
    if (!party) return;
    const chain = [party.leaderId, ...party.memberIds];
    const inTrain = party.memberIds.length > 0;
    for (const id of chain) {
        const s = io.sockets.sockets.get(id);
        if (!s || !s.data) continue;
        s.data.partyLeader = party.leaderId;
        s.data.partyMembers = [...party.memberIds];
        s.data.partyChain = chain;
        s.data.disablePetStroll = inTrain;
        io.emit('player_update', { player: { ...s.data } });
    }
}

function broadcastParty(party) {
    if (!party) return;
    const payload = buildPartyPayload(party);
    const recipients = [party.leaderId, ...party.memberIds];
    for (const id of recipients) {
        io.to(id).emit('party_update', { party: payload });
    }
    applyPartyFlagsToSockets(party);
}

function notifyPartyMembersMapSync(party, leaderData, prevMapId = null) {
    if (!party || party.memberIds.length === 0 || !leaderData.currentMapId) return;
    const payload = {
        leaderId: party.leaderId,
        mapId: leaderData.currentMapId,
        gridX: leaderData.gridX,
        gridY: leaderData.gridY,
        face: leaderData.face ?? 1,
        view: leaderData.currentView || leaderData.view || 'front',
    };
    const mapChanged = prevMapId && prevMapId !== leaderData.currentMapId;
    if (mapChanged && leaderData.currentMapId === 'map004') {
        if (prevMapId === 'map003') {
            payload.lastMoveDx = 1;
            payload.lastMoveDy = 0;
        }
    } else if (Array.isArray(leaderData.trailHistory) && leaderData.trailHistory.length > 0) {
        const gx = Number(leaderData.gridX);
        const gy = Number(leaderData.gridY);
        const head = leaderData.trailHistory[0];
        if (head && Number(head[0]) === gx && Number(head[1]) === gy) {
            payload.trailHistory = leaderData.trailHistory.slice(0, 5).map((c) => [Number(c[0]), Number(c[1])]);
        }
    }
    if (!(mapChanged && leaderData.currentMapId === 'map004')) {
        if (leaderData.lastMoveDx != null || leaderData.lastMoveDy != null) {
            payload.lastMoveDx = Number(leaderData.lastMoveDx) || 0;
            payload.lastMoveDy = Number(leaderData.lastMoveDy) || 0;
        } else if (leaderData.isMoving && leaderData.targetGridX != null) {
            payload.lastMoveDx = leaderData.targetGridX - leaderData.gridX;
            payload.lastMoveDy = leaderData.targetGridY - leaderData.gridY;
        }
    }
    if (leaderData.currentMapId === 'map004') {
        payload.map004Level = leaderData.map004Level ?? 1;
    }
    for (const memberId of party.memberIds) {
        io.to(memberId).emit('party_map_sync', payload);
    }
}

const partyBattleSessions = new Map();
const partyActiveBattles = new Map();
const pvpActiveBattles = new Map();
const BATTLE_DECISION_MS = 25000;
const BATTLE_ANIMATION_GRACE_MS = 30000;

// ============ 亡靈系統 ============
const GHOST_DURATION_DAYS = 7;
const GHOST_DURATION_MS = GHOST_DURATION_DAYS * 24 * 60 * 60 * 1000;

// 亡靈排隊: floor -> { online: [charId, ...], queued: [charId, ...], inBattle: [charId, ...] }
const ghostQueue = new Map();

function getOrCreateGhostQueue(floor) {
    const key = String(floor);
    if (!ghostQueue.has(key)) {
        ghostQueue.set(key, { online: [], queued: [], inBattle: [] });
    }
    return ghostQueue.get(key);
}

function addGhostToQueue(charId, floor) {
    const queue = getOrCreateGhostQueue(floor);
    const cid = Number(charId);
    if (!queue.online.includes(cid)) queue.online.push(cid);
    queue.queued = queue.queued.filter(id => id !== cid);
    queue.inBattle = queue.inBattle.filter(id => id !== cid);
}

function removeGhostFromQueue(charId, floor) {
    const queue = ghostQueue.get(String(floor));
    if (!queue) return;
    const cid = Number(charId);
    queue.online = queue.online.filter(id => id !== cid);
    queue.queued = queue.queued.filter(id => id !== cid);
    queue.inBattle = queue.inBattle.filter(id => id !== cid);
}

function getGhostsForBattle(floor, count) {
    const queue = ghostQueue.get(String(floor));
    if (!queue) return [];
    const available = [
        ...queue.online.filter(id => !queue.inBattle.includes(id)),
        ...queue.queued.filter(id => !queue.inBattle.includes(id)),
    ];
    return available.slice(0, Math.max(0, count));
}

function addGhostToBattle(charId, floor) {
    const queue = getOrCreateGhostQueue(floor);
    const cid = Number(charId);
    if (!queue.inBattle.includes(cid)) queue.inBattle.push(cid);
}

function removeGhostFromBattle(charId, floor) {
    const queue = ghostQueue.get(String(floor));
    if (!queue) return;
    const cid = Number(charId);
    queue.inBattle = queue.inBattle.filter(id => id !== cid);
}

function onGhostPlayerDisconnect(charId, floor) {
    const queue = ghostQueue.get(String(floor));
    if (!queue) return;
    const cid = Number(charId);
    queue.online = queue.online.filter(id => id !== cid);
    if (!queue.queued.includes(cid)) queue.queued.push(cid);
    queue.inBattle = queue.inBattle.filter(id => id !== cid);
}

function onGhostPlayerReconnect(charId, floor) {
    const queue = ghostQueue.get(String(floor));
    if (!queue) return;
    const cid = Number(charId);
    queue.queued = queue.queued.filter(id => id !== cid);
    if (!queue.online.includes(cid)) queue.online.push(cid);
}

// 亡靈輔助函數
async function isPlayerGhost(charId) {
    if (!charId) return false;
    try {
        const rows = await dbAll(
            'SELECT is_ghost, ghost_expire_at FROM users WHERE id = ?',
            [charId]
        );
        if (!rows.length) return false;
        const row = rows[0];
        if (!row.is_ghost) return false;
        if (row.ghost_expire_at && new Date(row.ghost_expire_at).getTime() < Date.now()) {
            await clearPlayerGhost(charId);
            return false;
        }
        return true;
    } catch (e) {
        console.error('[ghost] isPlayerGhost error:', e.message);
        return false;
    }
}

async function getGhostFloor(charId) {
    if (!charId) return 0;
    try {
        const rows = await dbAll(
            'SELECT ghost_floor FROM users WHERE id = ? AND is_ghost = 1',
            [charId]
        );
        if (!rows.length) return 0;
        return Number(rows[0].ghost_floor) || 0;
    } catch (e) {
        return 0;
    }
}

async function setPlayerGhost(charId, floor) {
    if (!charId) return;
    const expireAt = new Date(Date.now() + GHOST_DURATION_MS);
    try {
        await dbRun(
            `UPDATE users SET is_ghost = 1, ghost_floor = ?, ghost_expire_at = ?, ghost_ai_enabled = 0 WHERE id = ?`,
            [Number(floor) || 0, expireAt, charId]
        );
    } catch (e) {
        console.error('[ghost] setPlayerGhost error:', e.message);
    }
}

async function clearPlayerGhost(charId) {
    if (!charId) return;
    try {
        await dbRun(
            `UPDATE users SET is_ghost = 0, ghost_floor = 0, ghost_expire_at = NULL, ghost_ai_enabled = 0 WHERE id = ?`,
            [charId]
        );
    } catch (e) {
        console.error('[ghost] clearPlayerGhost error:', e.message);
    }
}

async function queryExpiredGhosts() {
    try {
        return await dbAll(
            `SELECT id AS char_id, ghost_floor, ghost_expire_at FROM users WHERE is_ghost = 1 AND ghost_expire_at IS NOT NULL AND ghost_expire_at < NOW()`
        );
    } catch (e) {
        console.error('[ghost] queryExpiredGhosts error:', e.message);
        return [];
    }
}

async function loadGhostsFromDb() {
    try {
        const ghosts = await dbAll(
            `SELECT id AS char_id, ghost_floor, ghost_expire_at FROM users WHERE is_ghost = 1`
        );
        let loaded = 0;
        for (const g of ghosts) {
            const expireAt = g.ghost_expire_at ? new Date(g.ghost_expire_at).getTime() : 0;
            if (expireAt && expireAt < Date.now()) {
                await clearPlayerGhost(g.char_id);
                continue;
            }
            addGhostToQueue(g.char_id, g.ghost_floor);
            loaded++;
        }
        console.log(`[ghost] 已從 DB 載入 ${loaded} 個亡靈，分散於 ${ghostQueue.size} 個層數`);
    } catch (e) {
        console.error('[ghost] loadGhostsFromDb error:', e.message);
    }
}

async function checkExpiredGhosts() {
    const expired = await queryExpiredGhosts();
    for (const g of expired) {
        await clearPlayerGhost(g.char_id);
        removeGhostFromQueue(g.char_id, g.ghost_floor);
        // 通知所有匹配的 socket
        for (const [, sock] of io.sockets.sockets) {
            if (sock.data?.char_id === g.char_id) {
                sock.emit('ghost_status_changed', {
                    is_ghost: 0,
                    ghost_floor: 0,
                    ghost_expire_at: null,
                });
                if (sock.data) {
                    sock.data.is_ghost = 0;
                    sock.data.ghost_floor = 0;
                }
            }
        }
    }
    return expired.length;
}

// ============ 層數遇敵機制 (server 版本) ============
// 注意: 這裡只包含 quantity 和 level, 怪物選擇仍由 client 的 map004.js 處理
const ENCOUNTER_TIERS_QUANTITY = {
    1: [1, 3], 2: [1, 3], 3: [1, 4], 4: [1, 4], 5: [1, 4],
    6: [1, 4], 7: [1, 4], 8: [1, 4], 9: [1, 4], 10: [1, 4],
    11: [2, 5], 12: [2, 5], 13: [2, 5], 14: [2, 5], 15: [3, 5],
    16: [2, 6], 17: [2, 6], 18: [2, 6], 19: [2, 6], 20: [3, 6],
    21: [3, 10], 22: [3, 8], 23: [3, 8], 24: [3, 8], 25: [3, 8],
    26: [3, 8], 27: [3, 8], 28: [3, 10], 29: [3, 8], 30: [3, 8],
    31: [3, 10], 32: [3, 8], 33: [3, 8], 34: [3, 8], 35: [3, 8],
    36: [3, 8], 37: [3, 8], 38: [3, 10], 39: [3, 8], 40: [3, 8],
    41: [3, 10], 42: [3, 8], 43: [3, 8], 44: [3, 8], 45: [3, 8],
    46: [3, 10], 47: [3, 8], 48: [3, 8], 49: [3, 8], 50: [3, 8],
    51: [3, 10], 52: [3, 8], 53: [3, 8], 54: [3, 8], 55: [3, 8], 56: [3, 8],
};

function getFloorQuantity(floor) {
    const f = Number(floor) || 1;
    if (ENCOUNTER_TIERS_QUANTITY[f]) return ENCOUNTER_TIERS_QUANTITY[f];
    if (f > 56) return ENCOUNTER_TIERS_QUANTITY[56];
    if (f < 1) return ENCOUNTER_TIERS_QUANTITY[1];
    return ENCOUNTER_TIERS_QUANTITY[f];
}

function rollEncounterCount(floor) {
    const [min, max] = getFloorQuantity(floor);
    return min + Math.floor(Math.random() * (max - min + 1));
}

// ============ 亡靈系統結束 ============

// ============ 亡靈戰鬥單元建構 ============
const GHOST_RED_SLOTS = [28, 27, 29, 26, 30, 25, 31, 24, 32, 23];

/**
 * 從玩家 DB 資料建構亡靈戰鬥單元 (ghost as enemy)
 * 亡靈使用怪物屬性, 但 BP/HP/MP 來自玩家死亡時的等級
 */
async function buildGhostEnemyUnit(ghostCharId, slotIndex, be, engine) {
    try {
        const rows = await dbAll(
            `SELECT id, char_name, level, bp_data, ele_data, skin_id, battle_pos, skills_json
             FROM users WHERE id = ? AND is_ghost = 1`,
            [ghostCharId]
        );
        if (!rows.length) return null;
        const u = rows[0];
        const bp = parseJsonField(u.bp_data, { vit: 8, str: 8, tgh: 8, agi: 8, mag: 5 });
        const ele = parseJsonField(u.ele_data, {});
        const stats = engine.calcStats(bp);
        const slotNumber = GHOST_RED_SLOTS[slotIndex] || (28 + (slotIndex % 10));
        const ghostSocket = findSocketByCharId(ghostCharId);
        const isOnline = !!ghostSocket;
        return {
            unitId: `ghost-${ghostCharId}-${slotIndex}`,
            name: `${u.char_name}的亡靈`,
            agi: stats.agi,
            atk: stats.atk,
            def: stats.def,
            maxHp: stats.hp,
            curHp: stats.hp,
            type: 'ghost',
            slotIndex: slotNumber - 23,
            slotNumber,
            monsterKey: null,
            level: Number(u.level) || 1,
            attributes: be.normalizeElementAttributes ? be.normalizeElementAttributes(ele) : (ele || null),
            petMonsterId: null,
            battleData: { level: Number(u.level) || 1, ghostCharId, isGhost: true },
            bp,
            isGhost: true,
            ghostCharId,
            isAI: !isOnline,
            alive: true,
            skin: Number(u.skin_id) || 0,
            renderScale: 1.0,
        };
    } catch (e) {
        console.error('[ghost] buildGhostEnemyUnit error:', e.message);
        return null;
    }
}

function findSocketByCharId(charId) {
    if (!charId) return null;
    for (const [, sock] of io.sockets.sockets) {
        if (Number(sock.data?.char_id) === Number(charId)) return sock;
    }
    return null;
}

const PET_LADDER_BLUE_SLOTS = [8, 7, 9, 6, 10];
const PET_LADDER_RED_SLOTS = [28, 27, 29, 26, 30];

function formatPetRowForLadderBattle(petRow) {
    const formatted = formatActivePet(petRow, { persistMissingAi: true });
    return {
        pet_id: formatted.pet_id,
        monster_id: formatted.monster_id,
        name: formatted.name || formatted.pet_name,
        pet_name: formatted.pet_name || formatted.name,
        level: formatted.level,
        hp: formatted.hp,
        mp: formatted.mp,
        bp: formatted.bp,
        ai_commands: formatted.ai_commands,
        scale: formatted.scale,
        skin: formatted.skin,
        skills: formatted.skills,
        monster_attrs: formatted.monster_attrs,
    };
}

function buildPetLadderUnits(challengerPets, defenderPets, be) {
    const { resolvePetMonsterId } = be;
    const units = [];
    challengerPets.slice(0, 5).forEach((raw, idx) => {
        const pet = formatPetRowForLadderBattle(raw);
        if (!pet.monster_id || !petHpDeployable(pet.hp)) return;
        const petFields = buildServerPetBattleFields(pet, be);
        units.push({
            unitId: `pet-ladder-blue-${idx}`,
            name: pet.name || pet.pet_name || '寵物',
            side: 'blue',
            slotNumber: PET_LADDER_BLUE_SLOTS[idx] || (8 + idx),
            ...petFields,
            alive: true,
            isHero: false,
            isPet: true,
            ownerSocketId: null,
            petId: pet.pet_id,
            petMonsterId: resolvePetMonsterId(pet.monster_id, MonsterDB),
            monsterKey: pet.monster_id,
            ai_commands: pet.ai_commands || [],
            renderScale: normalizePetScale(pet.scale, 1),
            level: pet.level,
            attributes: pet.monster_attrs || null,
        });
    });
    defenderPets.slice(0, 5).forEach((raw, idx) => {
        const pet = formatPetRowForLadderBattle(raw);
        if (!pet.monster_id) return;
        const petFields = buildServerPetBattleFields(pet, be);
        // 挑戰對象：戰場上滿 HP／MP（不寫回 DB）
        petFields.hp = petFields.maxHp;
        petFields.mp = petFields.maxMp;
        units.push({
            unitId: `pet-ladder-red-${idx}`,
            name: pet.name || pet.pet_name || '寵物',
            side: 'red',
            slotNumber: PET_LADDER_RED_SLOTS[idx] || (28 + idx),
            ...petFields,
            alive: true,
            isHero: false,
            isPet: true,
            ownerSocketId: null,
            petId: pet.pet_id,
            petMonsterId: resolvePetMonsterId(pet.monster_id, MonsterDB),
            monsterKey: pet.monster_id,
            ai_commands: pet.ai_commands || [],
            renderScale: normalizePetScale(pet.scale, 1),
            level: pet.level,
            attributes: pet.monster_attrs || null,
        });
    });
    return units;
}

async function startPetLadderBattle({
    challengerSocket,
    challengerId,
    defenderId,
    challengerRank,
    defenderRank,
    direction,
    challengerPets,
    defenderPets,
}) {
    const be = await loadBattleEngine();
    const units = buildPetLadderUnits(challengerPets, defenderPets, be);
    const blueCount = units.filter((u) => u.side === 'blue').length;
    const redCount = units.filter((u) => u.side === 'red').length;
    if (!blueCount || !redCount) {
        return { success: false, message: '雙方寵物不足以開戰' };
    }

    const battleId = `pet-ladder-${challengerId}-${defenderId}-${Date.now()}`;
    const payload = {
        battleId,
        partyBattle: true,
        pvpBattle: true,
        petLadder: true,
        partyLeaderId: challengerSocket.id,
        partyMembers: [],
        units,
        tierInfo: { pvpBattle: true, petLadder: true },
    };

    const session = {
        battleId,
        isPvp: true,
        isPetLadder: true,
        challengerSocketId: challengerSocket.id,
        challengerSideIds: [challengerSocket.id],
        opponentSideIds: [],
        recipients: [challengerSocket.id],
        partyUnits: [],
        unitState: units,
        kills: [],
        commands: {},
        skillUses: {},
        round: 1,
        timeoutId: null,
        finalizing: false,
        petLadderMeta: {
            challengerId,
            defenderId,
            challengerRank,
            defenderRank,
            direction,
        },
    };

    startBattleAnimationPhase(session);
    partyBattleSessions.set(battleId, session);
    pvpActiveBattles.set(challengerSocket.id, battleId);
    broadcastSocketBattleStatus(challengerSocket.id, true);
    challengerSocket.emit('pet_ladder_battle_start', { payload });
    return { success: true, battleId };
}

async function settlePetLadderSession(session, challengerWon) {
    const meta = session.petLadderMeta;
    if (!meta) return null;
    try {
        return await PetLadder.applyPetLadderResult(withTransaction, {
            challengerId: meta.challengerId,
            defenderId: meta.defenderId,
            challengerRank: meta.challengerRank,
            defenderRank: meta.defenderRank,
            direction: meta.direction,
            challengerWon: !!challengerWon,
        });
    } catch (e) {
        console.error('[settlePetLadderSession]', e);
        return null;
    }
}

function getOnlineBattleRecipients(session) {
    return (session.recipients || []).filter(id => io.sockets.sockets.has(id));
}

function startBattleAnimationPhase(session) {
    session.roundPhase = 'animation';
    session.animationAcks = new Set();
    session.decisionDeadlineMs = null;
    session.animationDeadlineMs = Date.now() + BATTLE_ANIMATION_GRACE_MS;
    if (session.timeoutId) clearTimeout(session.timeoutId);
    session.timeoutId = setTimeout(() => tryOpenDecisionWindow(session.battleId), BATTLE_ANIMATION_GRACE_MS);
}

function tryOpenDecisionWindow(battleId) {
    const session = partyBattleSessions.get(battleId);
    if (!session || session.roundPhase !== 'animation') return;

    const online = getOnlineBattleRecipients(session);
    const allAcked = online.length === 0 || online.every(id => session.animationAcks?.has(id));
    const graceExpired = Date.now() >= (session.animationDeadlineMs || 0);
    if (!allAcked && !graceExpired) return;

    session.roundPhase = 'decision';
    session.decisionDeadlineMs = Date.now() + BATTLE_DECISION_MS;
    if (session.timeoutId) clearTimeout(session.timeoutId);

    // 寵物天梯：無主角指令，決策窗一開即自動結算回合
    if (session.isPetLadder) {
        partyBattleSessions.set(battleId, session);
        session.timeoutId = setTimeout(() => finalizeBattleSession(battleId), 80);
        const openPayload = {
            battleId,
            round: session.round || 1,
            decisionDeadlineMs: session.decisionDeadlineMs,
            petLadder: true,
        };
        (session.recipients || []).forEach(id => { io.to(id).emit('battle_decision_open', openPayload); });
        return;
    }

    session.timeoutId = setTimeout(() => finalizeBattleSession(battleId), BATTLE_DECISION_MS);

    const openPayload = {
        battleId,
        round: session.round || 1,
        decisionDeadlineMs: session.decisionDeadlineMs,
    };
    (session.recipients || []).forEach(id => { io.to(id).emit('battle_decision_open', openPayload); });
    partyBattleSessions.set(battleId, session);
    // 全隊英雄已死（或無需指令）時立刻推進，避免空等 25 秒
    tryFinalizeBattleCommands(session);
}

function isSocketInPvp(socketId) {
    return pvpActiveBattles.has(socketId);
}

function isSocketInPartyBattle(socketId) {
    const partyId = playerPartyMap.get(socketId);
    return partyId != null && partyActiveBattles.has(partyId);
}

function broadcastSocketBattleStatus(socketId, isBattling) {
    const s = io.sockets.sockets.get(socketId);
    if (!s?.data) return;
    s.data.isBattling = !!isBattling;
    io.emit('player_update', { player: s.data });
}

function syncSocketBattlingFlag(socket) {
    if (!socket?.data) return;
    if (isSocketInPvp(socket.id) || isSocketInPartyBattle(socket.id)) {
        socket.data.isBattling = true;
    }
}

function clearPvpFlags(session) {
    for (const id of session.recipients || []) {
        pvpActiveBattles.delete(id);
        broadcastSocketBattleStatus(id, false);
    }
}

function getPartyRoster(socketId) {
    const partyId = playerPartyMap.get(socketId);
    if (!partyId) {
        return { leaderId: socketId, memberIds: [], allIds: [socketId] };
    }
    const party = parties.get(partyId);
    if (!party) {
        return { leaderId: socketId, memberIds: [], allIds: [socketId] };
    }
    const memberIds = [...new Set(party.memberIds.filter(id => id !== party.leaderId))];
    return {
        leaderId: party.leaderId,
        memberIds,
        allIds: [party.leaderId, ...memberIds],
    };
}

function validatePvpParticipant(socketId, leaderMapId) {
    const s = io.sockets.sockets.get(socketId);
    if (!s?.data) return '有隊員已離線';
    if (s.data.isBattling) return '有隊員正在戰鬥中';
    if (isSocketInTrade(socketId)) return '有隊員正在交易中';
    if (isSocketInPvp(socketId)) return '有隊員已在切磋中';
    const partyId = playerPartyMap.get(socketId);
    if (partyId && partyActiveBattles.has(partyId)) return '有隊員正在組隊戰鬥中';
    const mapId = s.data.currentMapId;
    if (!leaderMapId || !mapId || mapId !== leaderMapId) return '全員需在同一張地圖才能切磋';
    return null;
}

async function buildPvpPartyUnits(roster, side) {
    const rosterSize = roster.allIds.length;
    const leaderId = roster.leaderId;
    const orderedIds = [leaderId, ...roster.memberIds.filter(id => id !== leaderId)];
    const units = [];
    for (const socketId of orderedIds) {
        const s = io.sockets.sockets.get(socketId);
        if (!s?.data) continue;
        const isLeader = socketId === leaderId;
        let unitId;
        if (side === 'blue') {
            unitId = isLeader ? 'player-main' : `player-${socketId}`;
        } else if (rosterSize === 1 && isLeader) {
            unitId = 'player-opponent';
        } else {
            unitId = `player-${socketId}`;
        }
        units.push(await buildPartyBattleUnitAsync(s, unitId));
    }
    return units;
}

function buildTeamPvpInitialUnits(blueMetas, redMetas, be) {
    const {
        BattleEngine, PARTY_HERO_SLOTS, partyPetSlot, resolvePetMonsterId, SLOT_RED_START,
        sumMasteryAtkFromSkills, sumMpMasteryFromSkills, sumHpMasteryFromSkills, normalizeElementAttributes,
        applyRefinementBonusesToUnit,
    } = be;
    const engine = new BattleEngine();
    const units = [];

    function addHeroAndPet(meta, heroUnitId, petUnitId, side, heroSlot) {
        const masteryInput = meta.skills?.length
            ? meta.skills
            : {
                atk: meta.masteryAtkBonus ?? sumMasteryAtkFromSkills(meta.skills),
                mp: meta.masteryMpBonus ?? sumMpMasteryFromSkills(meta.skills),
                hp: (meta.masteryHpBonus ?? sumHpMasteryFromSkills(meta.skills)) + (meta.masteryArmorHpBonus ?? 0),
                def: meta.masteryArmorDefBonus ?? 0,
            };
        const stats = engine.calcHeroStats(meta.bp || { vit: 8, str: 8, tgh: 8, agi: 8, mag: 5 }, masteryInput);
        const effectiveMaxHp = Math.max(stats.hp, Number(meta.max_hp) || 0);
        const effectiveMaxMp = Math.max(stats.mp, Number(meta.max_mp) || 0);
        units.push({
            unitId: heroUnitId,
            name: meta.name,
            side,
            slotNumber: heroSlot,
            hp: meta.hp != null ? Math.min(effectiveMaxHp, Number(meta.hp)) : effectiveMaxHp,
            maxHp: effectiveMaxHp,
            mp: meta.mp != null ? Math.min(effectiveMaxMp, Number(meta.mp)) : effectiveMaxMp,
            maxMp: effectiveMaxMp,
            atk: stats.atk,
            def: stats.def,
            agi: stats.agi,
            alive: true,
            isHero: true,
            isPet: false,
            ownerSocketId: meta.socketId,
            skin: meta.skin || 0,
            attributes: normalizeElementAttributes(meta.ele),
            ele: meta.ele || {},
        });
        applyWeaponBonusesToUnit(units[units.length - 1], meta.weaponBonus);
        applyRefinementBonusesToUnit(units[units.length - 1], meta.skills);
        if (meta.pet && meta.pet.monster_id != null && petHpDeployable(meta.pet.hp)) {
            const pet = meta.pet;
            const petFields = buildServerPetBattleFields(pet, be);
            units.push({
                unitId: petUnitId,
                name: pet.name || pet.pet_name || '寵物',
                side,
                slotNumber: partyPetSlot(heroSlot),
                ...petFields,
                alive: true,
                isHero: false,
                isPet: true,
                ownerSocketId: meta.socketId,
                petId: pet.pet_id,
                petMonsterId: resolvePetMonsterId(pet.monster_id, MonsterDB),
                monsterKey: pet.monster_id,
                ai_commands: pet.ai_commands || [],
                renderScale: normalizePetScale(pet.scale, 1),
            });
        }
    }

    blueMetas.forEach((meta, index) => {
        const heroSlot = PARTY_HERO_SLOTS[index] ?? 4;
        const petUnitId = meta.unitId === 'player-main' ? 'pet-main' : `pet-${meta.socketId}`;
        addHeroAndPet(meta, meta.unitId, petUnitId, 'blue', heroSlot);
    });

    const redSize = redMetas.length;
    redMetas.forEach((meta, index) => {
        const heroSlot = redSize === 1
            ? SLOT_RED_START
            : SLOT_RED_START + ((PARTY_HERO_SLOTS[index] ?? 4) - 1);
        const petUnitId = redSize === 1 ? 'pet-opponent' : `pet-${meta.socketId}`;
        addHeroAndPet(meta, meta.unitId, petUnitId, 'red', heroSlot);
    });

    return units;
}

function notifyTeamPvpPlayerFled(session, socketId) {
    io.to(socketId).emit('party_battle_end', {
        payload: {
            battleId: session.battleId,
            win: false,
            fled: true,
            finalUnits: session.unitState,
            settlements: [{ socketId, heroExp: 0, petExp: 0, lootItems: [], pvp: true }],
            pvp: true,
        },
    });
}

function handleTeamPvpPlayerExit(session, socketId) {
    const meta = (session.partyUnits || []).find(u => u.socketId === socketId);
    if (meta) markPartyUnitFled(session, meta);
    session.partyUnits = (session.partyUnits || []).filter(u => u.socketId !== socketId);
    session.recipients = (session.recipients || []).filter(id => id !== socketId);
    pvpActiveBattles.delete(socketId);
    broadcastSocketBattleStatus(socketId, false);
    notifyTeamPvpPlayerFled(session, socketId);
}

function checkTeamPvpBattleEnd(session) {
    const blueHeroesAlive = session.unitState.some(u => u.side === 'blue' && u.isHero && u.alive);
    const redHeroesAlive = session.unitState.some(u => u.side === 'red' && u.isHero && u.alive);
    return { ended: !blueHeroesAlive || !redHeroesAlive, blueWins: blueHeroesAlive && !redHeroesAlive };
}

async function endPvpBattleOnDisconnect(socketId) {
    for (const [battleId, session] of partyBattleSessions.entries()) {
        if (!session.isPvp || !session.recipients.includes(socketId)) continue;
        if (session.isTeamPvp) {
            handleTeamPvpPlayerExit(session, socketId);
            const { ended, blueWins } = checkTeamPvpBattleEnd(session);
            if (ended) await endPartyBattleSession(battleId, blueWins, false);
            return;
        }
        session.fleeLoserSocketId = socketId;
        await endPartyBattleSession(battleId, false, true);
        return;
    }
}

function buildPartyBattleUnit(socket, unitId) {
    const rawPet = socket.data.active_pet || null;
    const pet = rawPet && petHpDeployable(rawPet.hp) ? rawPet : null;
    return {
        unitId,
        socketId: socket.id,
        char_id: socket.data.char_id || null,
        username: socket.data.username || null,
        name: socket.data.name || socket.data.char_name || '隊員',
        bp: socket.data.bp || { vit: 8, str: 8, tgh: 8, agi: 8, mag: 5 },
        ele: socket.data.ele || {},
        hp: socket.data.hp ?? 100,
        mp: socket.data.mp ?? 50,
        max_hp: socket.data.max_hp ?? socket.data.maxHp ?? null,
        max_mp: socket.data.max_mp ?? socket.data.maxMp ?? null,
        skin: socket.data.skin_id || 0,
        battle_pos: socket.data.battle_pos || 1,
        skills: Array.isArray(socket.data.skills) ? socket.data.skills : [],
        petFormation: parsePetFormation(socket.data.pet_formation),
        pet: pet ? {
            pet_id: pet.pet_id,
            monster_id: pet.monster_id,
            name: pet.name || pet.pet_name,
            level: pet.level,
            hp: pet.hp,
            mp: pet.mp,
            bp: pet.bp,
            ai_commands: pet.ai_commands,
            scale: normalizePetScale(pet.scale, 1),
        } : null,
    };
}

async function buildPartyBattleUnitAsync(socket, unitId) {
    const base = buildPartyBattleUnit(socket, unitId);
    const charId = base.char_id;
    if (!charId) return base;
    try {
        const rows = await dbAll('SELECT hp, mp, max_hp, max_mp, ele_data, pet_formation_json FROM users WHERE id = ?', [charId]);
        if (rows.length > 0) {
            const u = rows[0];
            const maxHp = Math.max(0, Number(u.max_hp) || 0);
            const maxMp = Math.max(0, Number(u.max_mp) || 0);
            const hpRaw = Number(u.hp ?? maxHp);
            const mpRaw = Number(u.mp ?? maxMp);
            base.max_hp = maxHp || base.max_hp;
            base.max_mp = maxMp || base.max_mp;
            base.hp = Math.max(0, maxHp > 0 ? Math.min(maxHp, hpRaw) : hpRaw);
            base.mp = Math.max(0, maxMp > 0 ? Math.min(maxMp, mpRaw) : mpRaw);
            base.ele = parseJsonField(u.ele_data, base.ele || {});
            base.petFormation = parsePetFormation(u.pet_formation_json || base.petFormation);
        }

        // 組隊開戰時以 DB is_active 為準，避免 socket.active_pet 過期導致「寵物休息」
        const activePetRows = await dbAll(
            'SELECT * FROM Player_Pets WHERE owner_id = ? AND is_active = 1 LIMIT 1',
            [charId]
        );
        if (activePetRows.length > 0 && petHpDeployable(activePetRows[0].hp)) {
            const formatted = formatActivePet(activePetRows[0], { persistMissingAi: true });
            base.pet = {
                pet_id: formatted.pet_id,
                monster_id: formatted.monster_id,
                name: formatted.name || formatted.pet_name,
                level: formatted.level,
                hp: formatted.hp,
                mp: formatted.mp,
                bp: formatted.bp,
                ai_commands: formatted.ai_commands,
                scale: formatted.scale,
            };
            if (socket?.data) socket.data.active_pet = formatted;
        } else {
            base.pet = null;
        }

        base.skills = await formatCharSkills(charId);
        const beastKingLv = Number(base.skills.find((s) => s.skillKey === 'life_beast_king')?.level || 0);
        base.beastKingLevel = beastKingLv;
        const pets = await dbAll(
            'SELECT pet_id, monster_id, pet_name, level, hp, mp, bp, ai_commands, scale FROM Player_Pets WHERE owner_id = ?',
            [charId]
        );
        const ownedPets = pets.map((p) => formatActivePet(p));
        base.petFormation = await ensureFormationSlot3(charId, base.petFormation, {
            persist: true,
            beastKingLv,
        });
        if (beastKingLv > 0) {
            base.multiPets = beKing().resolveBeastKingDeployPets({
                beastKingLevel: beastKingLv,
                formation: base.petFormation,
                activePet: base.pet,
                ownedPets,
                inParty: false,
            }).map(({ slot, pet }) => ({ slot, pet }));
        } else {
            base.multiPets = [];
        }
    } catch (e) {
        console.warn('[buildPartyBattleUnitAsync]', e.message);
    }
    return base;
}

async function buildEnemyUnits(tierInfo) {
    const be = await loadBattleEngine();
    const skillDb = await loadSkillDB();
    const {
        BattleEngine, resolveQuantity, calcMonsterBP, SLOT_RED_START, resolvePetMonsterId,
        pickEncounterMonsterWithVariant, resolveEncounterMonsterKey,
        buildFloorEnemyBoost, buildFloorBossBoost, applyFloorBoostToEnemyUnit,
    } = be;
    const engine = new BattleEngine();
    const skillMetaResolver = (key) => skillDb.getSkillMeta(key);

    function normalizeRedSlotNumber(raw) {
        const n = Number(raw);
        if (n >= SLOT_RED_START && n <= 40) return n;
        if (n >= 0 && n < 20) return SLOT_RED_START + n;
        return SLOT_RED_START;
    }

    function resolveSpawnEnemyBoost(monsterKey, floorLevel, tierInfo = null) {
        const base = buildFloorBossBoost(monsterKey) || buildFloorEnemyBoost(floorLevel, monsterKey);
        if (!base) return null;
        if (tierInfo && isFloorGuardBattle(tierInfo) && !buildFloorBossBoost(monsterKey)) {
            return bumpFloorBoostLevels(base, 1);
        }
        return base;
    }

    function isFloorGuardBattle(ti) {
        if (!ti) return false;
        return Boolean(
            ti.floor5GuardBattle || ti.floor10GuardBattle || ti.floor15GuardBattle
            || ti.floor20GuardBattle || ti.floor25GuardBattle || ti.floor30GuardBattle
            || ti.floor35GuardBattle || ti.floor40GuardBattle || ti.floor45GuardBattle
            || ti.floor50GuardBattle || ti.floor55GuardBattle
        );
    }

    function bumpFloorBoostLevels(boost, delta) {
        if (!boost) return boost;
        const next = { ...boost };
        if (Array.isArray(next.aiCommands)) {
            next.aiCommands = next.aiCommands.map((cmd) => {
                if (!cmd) return cmd;
                const c = { ...cmd };
                if (typeof c.level === 'number') c.level = Math.min(6, c.level + delta);
                if (c.skillLevel != null && typeof c.skillLevel === 'number') c.skillLevel = Math.min(6, c.skillLevel + delta);
                if (c.refinementLevel != null && typeof c.refinementLevel === 'number') c.refinementLevel = Math.min(6, c.refinementLevel + delta);
                return c;
            });
        }
        if (next.combatTrait?.actionWeights) {
            next.combatTrait = {
                ...next.combatTrait,
                actionWeights: next.combatTrait.actionWeights.map((w) => {
                    if (!w) return w;
                    const ww = { ...w };
                    if (typeof ww.level === 'number') ww.level = Math.min(6, ww.level + delta);
                    return ww;
                }),
            };
        }
        return next;
    }

    function finalizeEnemyUnit(unit, absoluteBP, monsterKey, level) {
        if (tierInfo?.gatherBattle) return unit;
        const boost = resolveSpawnEnemyBoost(monsterKey, level, tierInfo);
        if (boost) {
            applyFloorBoostToEnemyUnit(unit, absoluteBP, boost, skillMetaResolver, (bp) => engine.calcStats(bp));
        }
        return unit;
    }

    if (Array.isArray(tierInfo.enemies) && tierInfo.enemies.length > 0) {
        const level = tierInfo.level || 1;
        const enemies = [];
        for (let i = 0; i < tierInfo.enemies.length; i++) {
            const ed = tierInfo.enemies[i];
            const explicitKey = ed.battleData?.monsterKey || ed.monsterKey;
            // Client (Godot visible_encounter_spawner + map004_encounters.build_local_battle_tier_seeded)
            // 已經喺 _pick_largest_representative 同 _start_static_battle 用同一把 seed roll
            // 出 deterministic 嘅 enemies list。Server 必須用 client 提供嘅 explicitKey 唔好
            // 再 roll variant（否則明雷同戰鬥場嘅 monster variant 會唔對應）。
            // 對齊 client 嘅 Map004Encounters.resolve_skin_key：skinKey 都係 client 已經 derive 好。
            // Fallback 仍然用 resolveEncounterMonsterKey 做 sanitize（處理 boss_xxx 等特殊 key），
            // 但唔會重新 pick variant。
            const monsterKey = explicitKey ? String(explicitKey) : null;
            if (!monsterKey) continue;
            const monsterBase = MonsterDB[monsterKey] || MonsterDB['monster_001'];
            const absoluteBP = calcMonsterBP(monsterBase, level);
            const stats = engine.calcStats(absoluteBP);
            const slotNumber = normalizeRedSlotNumber(ed.slotNumber ?? ed.slotIndex ?? i);
            const unit = {
                unitId: ed.unitId || `enemy-${i}`,
                name: ed.name || monsterBase.name || `怪物${i + 1}`,
                agi: stats.agi,
                atk: stats.atk,
                def: stats.def,
                maxHp: stats.hp,
                curHp: stats.hp,
                type: 'enemy',
                slotIndex: slotNumber - SLOT_RED_START,
                slotNumber,
                monsterKey,
                level,
                attributes: monsterBase.attributes || null,
                petMonsterId: resolvePetMonsterId(monsterKey, MonsterDB),
                battleData: { level, monsterKey },
                bp: absoluteBP,
            };
            finalizeEnemyUnit(unit, absoluteBP, monsterKey, level);
            enemies.push(unit);
        }
        return enemies;
    }

    const enemies = [];
    const quantity = resolveQuantity(tierInfo.quantity);
    const slotIndices = Array.from({ length: 15 }, (_, i) => i);
    for (let i = slotIndices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [slotIndices[i], slotIndices[j]] = [slotIndices[j], slotIndices[i]];
    }
    const level = tierInfo.level || 1;
    for (let i = 0; i < quantity; i++) {
        const monsterKey = pickEncounterMonsterWithVariant(tierInfo, MonsterDB);
        const monsterBase = MonsterDB[monsterKey] || MonsterDB['monster_001'];
        const absoluteBP = calcMonsterBP(monsterBase, level);
        const stats = engine.calcStats(absoluteBP);
        const slotIndex = slotIndices[i] ?? (i % 15);
        const unit = {
            unitId: `enemy-${i}`,
            name: monsterBase.name || `怪物${i + 1}`,
            agi: stats.agi,
            atk: stats.atk,
            def: stats.def,
            maxHp: stats.hp,
            curHp: stats.hp,
            type: 'enemy',
            slotIndex,
            slotNumber: SLOT_RED_START + slotIndex,
            monsterKey,
            level,
            attributes: monsterBase.attributes || null,
            petMonsterId: resolvePetMonsterId(monsterKey, MonsterDB),
            battleData: { level, monsterKey },
            bp: absoluteBP,
        };
        finalizeEnemyUnit(unit, absoluteBP, monsterKey, level);
        enemies.push(unit);
    }
    return enemies;
}

async function startPartyEncounterBattle(leaderSocket, party, tierInfo) {
    const partyId = playerPartyMap.get(leaderSocket.id);
    if (!partyId) throw new Error('你不在隊伍中');
    if (partyActiveBattles.has(partyId)) throw new Error('已有進行中的戰鬥');
    if (!tierInfo) throw new Error('遭遇資料不完整');

    const uniqueMemberIds = [...new Set(party.memberIds.filter(id => id !== party.leaderId))];
    const recipients = [party.leaderId, ...uniqueMemberIds];
    const partyUnits = [await buildPartyBattleUnitAsync(leaderSocket, 'player-main')];

    for (const memberId of uniqueMemberIds) {
        const memberSocket = io.sockets.sockets.get(memberId);
        if (memberSocket?.data) {
            partyUnits.push(await buildPartyBattleUnitAsync(memberSocket, `player-${memberId}`));
        }
    }

    await enrichPartyUnitsMasteryAtk(partyUnits);
    await enrichPartyUnitsWeaponStats(partyUnits);

    const battleId = `party-${partyId}-${Date.now()}`;
    const be = await loadBattleEngine();
    const currentFloor = Math.max(1, Number(tierInfo?.level) || 1);

    // 亡靈系統: 在地底迷宮遇敵時, 優先尋找該層的亡靈作為敵人
    let enemies = [];
    let ghostParticipants = [];
    let isGhostBattle = false;
    const isFloorGuard = !!(tierInfo?.floor5GuardBattle || tierInfo?.floor10GuardBattle
        || tierInfo?.floor15GuardBattle || tierInfo?.floor20GuardBattle
        || tierInfo?.floor25GuardBattle || tierInfo?.floor30GuardBattle
        || tierInfo?.floor35GuardBattle || tierInfo?.floor40GuardBattle
        || tierInfo?.floor45GuardBattle || tierInfo?.floor50GuardBattle
        || tierInfo?.floor55GuardBattle);
    if (!isFloorGuard && !tierInfo?.gatherBattle && currentFloor >= 1) {
        const wantCount = rollEncounterCount(currentFloor);
        const ghostIds = getGhostsForBattle(currentFloor, wantCount);
        if (ghostIds.length > 0) {
            const { BattleEngine } = be;
            const engine = new BattleEngine();
            for (let i = 0; i < ghostIds.length; i++) {
                const cid = ghostIds[i];
                const unit = await buildGhostEnemyUnit(cid, i, be, engine);
                if (unit) {
                    enemies.push(unit);
                    ghostParticipants.push(Number(cid));
                    addGhostToBattle(cid, currentFloor);
                }
            }
            if (enemies.length > 0) {
                isGhostBattle = true;
            }
        }
    }

    if (enemies.length === 0) {
        enemies = await buildEnemyUnits(tierInfo);
    }

    const units = buildInitialUnits(partyUnits, enemies, be);
    const payload = {
        battleId, partyBattle: true, partyLeaderId: party.leaderId,
        partyMembers: partyUnits, enemies, units, tierInfo,
        isGhostBattle,
        ghostParticipants,
    };

    recipients.forEach(id => { io.to(id).emit('party_encounter_start', { payload }); });
    const session = {
        battleId, partyId, recipients, partyUnits, tierInfo,
        enemies, unitState: units, kills: [], commands: {}, skillUses: {}, round: 1,
        timeoutId: null, finalizing: false,
        currentFloor,
        isGhostBattle,
        ghostParticipants,
    };
    startBattleAnimationPhase(session);
    partyBattleSessions.set(battleId, session);
    partyActiveBattles.set(partyId, battleId);
    return battleId;
}

function resolveSessionHeroEle(session, unit) {
    if (unit?.attributes) return unit.attributes;
    if (!unit?.isHero) return null;
    const member = session.partyUnits?.find(p =>
        p.unitId === unit.unitId || p.socketId === unit.ownerSocketId
    );
    return member?.ele || null;
}

function getPetSkillMetaResolver() {
    const { getSkillMeta } = require('./skill/skill_database.cjs');
    return getSkillMeta;
}

function buildServerPetBattleFields(pet, be) {
    const { buildPetBattleUnitStats } = be;
    const pack = buildPetBattleUnitStats(pet, getPetSkillMetaResolver());
    const ps = pack.unitLike;
    const petMp = Math.max(0, Number(pet.mp ?? ps.mp) || 0);
    return {
        hp: pet.hp || ps.hp,
        maxHp: ps.hp,
        mp: petMp,
        maxMp: ps.mp,
        atk: ps.atk,
        def: ps.def,
        agi: ps.agi,
        hitBonus: ps.hitBonus,
        evadeBonus: ps.evadeBonus,
        critBonus: ps.critBonus,
        ctrBonus: ps.ctrBonus,
    };
}

function buildInitialUnits(partyUnits, enemies, be) {
    const { BattleEngine, PARTY_HERO_SLOTS, partyPetSlot, resolvePetMonsterId, sumMasteryAtkFromSkills, sumMpMasteryFromSkills, sumHpMasteryFromSkills, normalizeElementAttributes, applyRefinementBonusesToUnit } = be;
    const engine = new BattleEngine();
    const units = [];
    const leaderEntry = partyUnits.find(u => u.unitId === 'player-main') || partyUnits[0];
    const ordered = [leaderEntry].concat(partyUnits.filter(u => u !== leaderEntry));

    ordered.slice(0, 5).forEach((member, index) => {
        const heroSlot = PARTY_HERO_SLOTS[index] ?? 4;
        const masteryInput = member.skills?.length
            ? member.skills
            : {
                atk: member.masteryAtkBonus ?? sumMasteryAtkFromSkills(member.skills),
                mp: member.masteryMpBonus ?? sumMpMasteryFromSkills(member.skills),
                hp: (member.masteryHpBonus ?? sumHpMasteryFromSkills(member.skills)) + (member.masteryArmorHpBonus ?? 0),
                def: member.masteryArmorDefBonus ?? 0,
            };
        const stats = engine.calcHeroStats(member.bp || { vit: 8, str: 8, tgh: 8, agi: 8, mag: 5 }, masteryInput);
        const effectiveMaxHp = Math.max(stats.hp, Number(member.max_hp) || 0);
        const effectiveMaxMp = Math.max(stats.mp, Number(member.max_mp) || 0);
        const unit = {
            unitId: member.unitId,
            name: member.name,
            side: 'blue',
            slotNumber: heroSlot,
            hp: member.hp != null ? Math.min(effectiveMaxHp, Number(member.hp)) : effectiveMaxHp,
            maxHp: effectiveMaxHp,
            mp: member.mp != null ? Math.min(effectiveMaxMp, Number(member.mp)) : effectiveMaxMp,
            maxMp: effectiveMaxMp,
            atk: stats.atk,
            def: stats.def,
            agi: stats.agi,
            alive: true,
            isHero: true,
            isPet: false,
            ownerSocketId: member.socketId,
            skin: member.skin || 0,
            attributes: normalizeElementAttributes(member.ele),
            ele: member.ele || {},
        };
        applyWeaponBonusesToUnit(unit, member.weaponBonus);
        applyRefinementBonusesToUnit(unit, member.skills);
        if (member.equippedWeaponClass) unit.weaponClass = member.equippedWeaponClass;
        units.push(unit);
        const inGroupBattle = ordered.length > 1;
        const canUseBeastKing = !inGroupBattle && Number(member.beastKingLevel || 0) > 0 && Array.isArray(member.multiPets) && member.multiPets.length > 0;
        const slotMap = beKing().BEAST_KING_SLOT_TO_BATTLE_SLOT;
        if (canUseBeastKing) {
            member.multiPets.slice(0, 5).forEach((entry, petIdx) => {
                const pet = entry?.pet;
                const formationSlot = Number(entry?.slot || 0);
                if (!pet || pet.monster_id == null) return;
                const slotNumber = slotMap[formationSlot];
                if (!slotNumber) return;
                const petFields = buildServerPetBattleFields(pet, be);
                units.push({
                    unitId: `pet-${member.socketId || member.unitId}-${formationSlot}-${petIdx}`,
                    name: pet.name || pet.pet_name || '寵物',
                    side: 'blue',
                    slotNumber,
                    ...petFields,
                    alive: true,
                    isHero: false,
                    isPet: true,
                    ownerSocketId: member.socketId,
                    petId: pet.pet_id,
                    petMonsterId: resolvePetMonsterId(pet.monster_id, MonsterDB),
                    monsterKey: pet.monster_id,
                    ai_commands: pet.ai_commands || [],
                    renderScale: normalizePetScale(pet.scale, 1),
                });
            });
        } else {
            // 組隊：只允許 active 主寵出戰；不再從馴獸師之王 multiPets fallback
            const pet = (member.pet && member.pet.monster_id != null && petHpDeployable(member.pet.hp))
                ? member.pet
                : null;
            if (pet) {
                const petFields = buildServerPetBattleFields(pet, be);
                const petUnitId = member.unitId === 'player-main' ? 'pet-main' : `pet-${member.socketId}`;
                units.push({
                    unitId: petUnitId,
                    name: pet.name || pet.pet_name || '寵物',
                    side: 'blue',
                    slotNumber: partyPetSlot(heroSlot),
                    ...petFields,
                    alive: true,
                    isHero: false,
                    isPet: true,
                    ownerSocketId: member.socketId,
                    petId: pet.pet_id,
                    petMonsterId: resolvePetMonsterId(pet.monster_id, MonsterDB),
                    monsterKey: pet.monster_id,
                    ai_commands: pet.ai_commands || [],
                    renderScale: normalizePetScale(pet.scale, 1),
                });
            }
        }
    });

    enemies.forEach(ed => {
        units.push({
            unitId: ed.unitId,
            name: ed.name,
            side: 'red',
            slotNumber: ed.slotNumber,
            hp: ed.curHp ?? ed.hp ?? ed.maxHp,
            maxHp: ed.maxHp,
            mp: ed.curMp ?? ed.mp ?? ed.maxMp ?? 0,
            maxMp: ed.maxMp ?? 0,
            atk: ed.atk,
            def: ed.def,
            agi: ed.agi,
            hitBonus: ed.hitBonus || 0,
            evadeBonus: ed.evadeBonus || 0,
            critBonus: ed.critBonus || 0,
            ctrBonus: ed.ctrBonus || 0,
            alive: true,
            isHero: false,
            isPet: false,
            monsterKey: ed.monsterKey,
            level: ed.level,
            attributes: ed.attributes || null,
            petMonsterId: ed.petMonsterId,
            renderScale: randomEnemyRenderScale(),
            ai_commands: Array.isArray(ed.ai_commands) ? ed.ai_commands : [],
            combatTrait: ed.combatTrait || null,
            bp: ed.bp || null,
        });
    });
    return units;
}

function getSessionUnit(session, unitId) {
    return session.unitState.find(u => u.unitId === unitId);
}

/** 組隊決策：只要求仍存活的英雄下指令（死者不阻塞回合） */
function partyUnitsNeedingCommands(session) {
    return (session.partyUnits || []).filter((u) => {
        const unit = getSessionUnit(session, u.unitId);
        return !!(unit && unit.alive);
    });
}

function tryFinalizeBattleCommands(session) {
    if (!session || session.roundPhase !== 'decision' || session.finalizing) return false;
    const needed = partyUnitsNeedingCommands(session);
    if (needed.every((u) => !!session.commands?.[u.unitId])) {
        finalizeBattleSession(session.battleId);
        return true;
    }
    return false;
}

function recordSessionKill(session, killer, victim) {
    if (victim.side !== 'red' || victim.alive) return;
    session.kills.push({
        killerUnitId: killer.unitId,
        victimUnitId: victim.unitId,
        monsterKey: victim.monsterKey,
    });
}

function applySessionMeleeHit(session, attacker, target, rng, be, options = {}) {
    const onKill = (killer, victim) => recordSessionKill(session, killer, victim);
    return be.applyMeleePhysicalHit(attacker, target, rng, {
        getUnitId: (u) => u.unitId,
        onKill,
        ...options,
    });
}

function disbandPartyRecord(partyId) {
    const party = parties.get(partyId);
    if (!party) return;
    for (const mid of [...party.memberIds]) {
        playerPartyMap.delete(mid);
        clearPartyFlagsOnSocket(mid);
        io.to(mid).emit('party_update', { party: null });
    }
    playerPartyMap.delete(party.leaderId);
    parties.delete(partyId);
    clearPartyFlagsOnSocket(party.leaderId);
    io.to(party.leaderId).emit('party_update', { party: null });
    partyActiveBattles.delete(partyId);
}

function markPartyUnitFled(session, meta) {
    const attacker = getSessionUnit(session, meta.unitId);
    if (attacker) attacker.alive = false;
    let petId;
    if (meta.unitId === 'player-main') petId = 'pet-main';
    else if (meta.unitId === 'player-opponent') petId = 'pet-opponent';
    else if (meta.socketId) petId = `pet-${meta.socketId}`;
    else petId = null;
    if (petId) {
        const pet = getSessionUnit(session, petId);
        if (pet) pet.alive = false;
    }
}

function resolveAttackTarget(attacker, targetId, session, be) {
    let target = targetId ? getSessionUnit(session, targetId) : null;
    if (!target || !target.alive) return null;
    if (be.isTargetBlocked(target, session.unitState, attacker)) {
        const blocker = be.findBlocker(target, session.unitState, attacker);
        if (blocker) target = blocker;
    }
    return target;
}

/** 進攻目標已死時轉火下一個存活敵人（連擊以外技能／普攻） */
function resolveOffensiveTargetOrRetarget(attacker, targetId, session, be, rng, skillMeta = null) {
    let target = skillMeta
        ? resolveSkillTarget(attacker, targetId, session, be, skillMeta)
        : resolveAttackTarget(attacker, targetId, session, be);
    if (target?.alive) return target;
    const enemies = session.unitState.filter(u => u.side !== attacker.side && u.alive);
    if (!enemies.length) return null;
    const picked = typeof be.pickAttackTarget === 'function'
        ? be.pickAttackTarget(attacker, enemies, session.unitState, rng)
        : enemies[Math.floor((rng?.() ?? Math.random()) * enemies.length)];
    if (!picked) return null;
    const pickedId = picked.unitId || picked.id;
    return skillMeta
        ? resolveSkillTarget(attacker, pickedId, session, be, skillMeta)
        : resolveAttackTarget(attacker, pickedId, session, be);
}

/** 位置保護：成功攔截後換位並把同回合後續目標改打保護者 */
function applySessionProtectIntercept(session, attacker, target, be, {
    missed = false,
    actionsTail = null,
    partyUnits = [],
} = {}) {
    if (missed || !target || !be?.tryPositionGuardIntercept) {
        return { target, protectMeta: null };
    }
    const result = be.tryPositionGuardIntercept(attacker, target, session.unitState, { missed: false });
    if (!result.intercepted) return { target, protectMeta: null };

    const wardId = result.ward.unitId || result.ward.id;
    const protectorId = result.protector.unitId || result.protector.id;
    if (typeof be.retargetActionsAfterProtect === 'function') {
        be.retargetActionsAfterProtect(actionsTail, wardId, protectorId);
    }

    const protectorMeta = partyUnits.find(p => p.unitId === protectorId);
    const charId = protectorMeta?.char_id;
    if (charId) {
        if (!session.skillUses) session.skillUses = {};
        if (!session.skillUses[charId]) session.skillUses[charId] = {};
        session.skillUses[charId].ml_v2_position_guard =
            (session.skillUses[charId].ml_v2_position_guard || 0) + 1;
    }

    return {
        target: result.protector,
        protectMeta: {
            protectSwap: !!result.swapInfo,
            protectAbsorb: true,
            protectorId,
            wardId,
            protectorSlot: result.protector.slotNumber,
            wardSlot: result.ward.slotNumber,
        },
    };
}

function getUnitAtSlot(session, slotNumber) {
    const slot = parseInt(slotNumber, 10);
    if (!slot) return null;
    return session.unitState.find(u => u.alive && u.slotNumber === slot) || null;
}

function resolveSkillTarget(attacker, targetId, session, be, skillMeta) {
    let target = targetId ? getSessionUnit(session, targetId) : null;
    if (!target || !target.alive) return null;
    const magicBypassBlock = skillMeta?.skillKind === 'v2_magic'
        || skillMeta?.skillKind === 'v2_group_magic'
        || skillMeta?.skillKind === 'v2_group_heal'
        || skillMeta?.skillKind === 'v2_qi_bullet'
        || (skillMeta?.isMagic && !skillMeta?.isHeal);
    if (!magicBypassBlock && be.isTargetBlocked(target, session.unitState, attacker)) {
        const blocker = be.findBlocker(target, session.unitState, attacker);
        if (blocker) target = blocker;
    }
    return target;
}

function pickRandomEnemy(attacker, session, rng) {
    const pool = session.unitState.filter(u => u.side !== attacker.side && u.alive);
    if (!pool.length) return null;
    return pool[Math.floor(rng() * pool.length)];
}

async function simulateRound(battleId) {
    const session = partyBattleSessions.get(battleId);
    if (!session || session.finalizing) return;
    session.finalizing = true;
    clearTimeout(session.timeoutId);

    const be = await loadBattleEngine();
    const skillDb = await loadSkillDB();
    const rng = be.mulberry32(
        [...battleId].reduce((a, c) => a + c.charCodeAt(0), 0) + (session.round || 1) * 997
    );
    const actions = [];
    const partyUnits = session.partyUnits || [];
    const commands = session.commands || {};

    partyUnits.forEach(meta => {
        const unit = getSessionUnit(session, meta.unitId);
        if (!unit || !unit.alive) return;
        const submitted = commands[meta.unitId];
        const cmd = submitted || { attackerId: meta.unitId, type: 'defense' };
        actions.push({
            attackerId: unit.unitId,
            attackerName: unit.name,
            type: cmd.type,
            targetId: cmd.targetId || null,
            targetSlot: cmd.targetSlot ?? null,
            splashAxis: cmd.splashAxis ?? null,
            destSlot: cmd.destSlot,
            skillKey: cmd.skillKey || null,
            itemId: cmd.itemId || null,
            itemKind: cmd.itemKind || null,
            captureBallLevel: cmd.captureBallLevel || null,
            effectId: cmd.effectId || null,
            isMagic: !!cmd.isMagic,
            level: cmd.level ?? null,
            mpCost: cmd.mpCost ?? null,
            agi: unit.agi,
        });
    });

    session.unitState.filter(u => u.isPet && u.alive).forEach(petUnit => {
        const enemies = session.unitState.filter(u => u.side !== petUnit.side);
        const ai = be.buildPetAiCommand(petUnit, enemies, session.unitState, rng, (key) => skillDb.getSkillMeta(key));
        if (ai.type === 'skip') return;
        if (ai.type === 'skill' && ai.mpPrepaid && ai.mpCost) {
            const curMp = petUnit.mp ?? petUnit.maxMp ?? 0;
            petUnit.mp = Math.max(0, curMp - ai.mpCost);
        }
        actions.push({
            attackerId: petUnit.unitId,
            attackerName: petUnit.name,
            type: ai.type,
            targetId: ai.targetId || null,
            skillKey: ai.skillKey || null,
            level: ai.level || null,
            effectId: ai.effectId || null,
            mpCost: ai.mpCost,
            mpPrepaid: ai.mpPrepaid,
            agi: petUnit.agi,
        });
    });

    if (!session.isPvp) {
    session.unitState.filter(u => u.side === 'red' && u.alive).forEach(enemy => {
        const blueAlive = session.unitState.filter(u => u.side === 'blue' && u.alive);
        if (blueAlive.length === 0) return;
        const traitAction = be.pickMonsterCombatAction(enemy.monsterKey, MonsterDB, rng, enemy);
        if (traitAction) {
            const base = {
                attackerId: enemy.unitId,
                attackerName: enemy.name,
                agi: enemy.agi,
            };
            if (traitAction.type === 'defense') {
                actions.push({ ...base, type: 'defense' });
                return;
            }
            if (traitAction.type === 'skip') return;
            const target = (traitAction.type === 'attack' || traitAction.type === 'skill')
                ? be.pickAttackTarget(enemy, blueAlive, session.unitState, rng)
                : null;
            if (traitAction.type === 'attack') {
                actions.push({
                    ...base,
                    type: 'attack',
                    targetId: target ? target.unitId : null,
                });
                return;
            }
            if (traitAction.type === 'skill' && traitAction.skillKey) {
                actions.push({
                    ...base,
                    type: 'skill',
                    skillKey: traitAction.skillKey,
                    level: traitAction.level || 1,
                    targetId: target ? target.unitId : null,
                    mpPrepaid: true,
                });
                return;
            }
        }
        if (rng() < 0.8) {
            const target = be.pickAttackTarget(enemy, blueAlive, session.unitState, rng);
            actions.push({
                attackerId: enemy.unitId,
                attackerName: enemy.name,
                type: 'attack',
                targetId: target ? target.unitId : null,
                agi: enemy.agi,
            });
        } else {
            actions.push({
                attackerId: enemy.unitId,
                attackerName: enemy.name,
                type: 'defense',
                agi: enemy.agi,
            });
        }
    });
    }

    const expandedActions = [];
    for (const act of actions) {
        const skillMeta = act.skillKey ? skillDb.getSkillMeta(act.skillKey) : null;
        if (act.type === 'skill' && skillMeta?.skillKind === 'v2_flash_strike' && !act.flashPhase) {
            expandedActions.push({ ...act, flashPhase: 'stance', buffOnly: true });
            expandedActions.push({
                attackerId: act.attackerId,
                attackerName: act.attackerName,
                type: 'attack',
                targetId: act.targetId,
                agi: act.agi,
                fromFlashStrike: true,
                level: act.level,
            });
            continue;
        }
        expandedActions.push(act);
    }
    actions.length = 0;
    actions.push(...expandedActions);

    actions.sort((a, b) => be.compareBattleActionOrder(a, b, (key) => skillDb.getSkillMeta(key)));

    // 防禦指令先標記（同 client）；防禦中物理必中
    actions.forEach(act => {
        if (act.type === 'defense') {
            const u = getSessionUnit(session, act.attackerId);
            if (u) u.isDefending = true;
        }
        if (act.type === 'skill' && act.skillKey) {
            const skillMeta = skillDb.getSkillMeta(act.skillKey);
            if (skillMeta?.skillKind === 'v2_counter_stance') {
                const u = getSessionUnit(session, act.attackerId);
                if (u) {
                    const partyMeta = partyUnits.find(p => p.unitId === act.attackerId);
                    const isPetAttacker = u.isPet || String(act.attackerId || '').startsWith('pet-');
                    const isEnemyAttacker = u.side === 'red';
                    const useCmdSkillLevel = isPetAttacker || isEnemyAttacker;
                    const skillEntry = useCmdSkillLevel ? null : getSkillMetaFromCache(act.skillKey, partyMeta?.skills);
                    const level = useCmdSkillLevel ? (act.level || 1) : (skillEntry?.level || act.level || 1);
                    be.applyCounterStanceBuff(u, level);
                }
            }
            if (skillMeta?.skillKind === 'v2_flash_strike' && act.flashPhase !== 'attack') {
                const u = getSessionUnit(session, act.attackerId);
                if (u) {
                    const partyMeta = partyUnits.find(p => p.unitId === act.attackerId);
                    const isPetAttacker = u.isPet || String(act.attackerId || '').startsWith('pet-');
                    const isEnemyAttacker = u.side === 'red';
                    const useCmdSkillLevel = isPetAttacker || isEnemyAttacker;
                    const skillEntry = useCmdSkillLevel ? null : getSkillMetaFromCache(act.skillKey, partyMeta?.skills);
                    const level = useCmdSkillLevel ? (act.level || 1) : (skillEntry?.level || act.level || 1);
                    be.applyDodgeStanceBuff(u, level);
                }
            }
            if (skillMeta?.skillKind === 'v2_position_guard') {
                const u = getSessionUnit(session, act.attackerId);
                if (u) {
                    const partyMeta = partyUnits.find(p => p.unitId === act.attackerId);
                    const isPetAttacker = u.isPet || String(act.attackerId || '').startsWith('pet-');
                    const isEnemyAttacker = u.side === 'red';
                    const useCmdSkillLevel = isPetAttacker || isEnemyAttacker;
                    const skillEntry = useCmdSkillLevel ? null : getSkillMetaFromCache(act.skillKey, partyMeta?.skills);
                    const level = useCmdSkillLevel ? (act.level || 1) : (skillEntry?.level || act.level || 1);
                    be.applyPositionGuardBuff(u, level);
                }
            }
        }
    });

    const timeline = [];
    const fledNotifyIds = [];
    for (let actIdx = 0; actIdx < actions.length; actIdx++) {
        const act = actions[actIdx];
        const actionsTail = actions.slice(actIdx + 1);
        const attacker = getSessionUnit(session, act.attackerId);
        if (!attacker || !attacker.alive) continue;

        if (act.type === 'flee') {
            const meta = partyUnits.find(u => u.unitId === act.attackerId);
            if (!meta) continue;
            const fleeSuccess = rng() < be.FLEE_SUCCESS_RATE;
            const isLeader = meta.unitId === 'player-main';
            timeline.push({
                attackerId: act.attackerId,
                attackerName: act.attackerName,
                type: 'flee',
                agi: act.agi,
                fleeSuccess,
                isLeader,
                socketId: meta.socketId,
            });
            if (fleeSuccess) {
                markPartyUnitFled(session, meta);
                if (session.isPvp && session.isTeamPvp) {
                    handleTeamPvpPlayerExit(session, meta.socketId);
                    fledNotifyIds.push(meta.socketId);
                } else if (session.isPvp) {
                    session.fled = true;
                    session.fleeLoserSocketId = meta.socketId;
                } else if (isLeader) {
                    session.fled = true;
                    session.unitState.filter(u => u.side === 'blue' && u.alive).forEach(u => { u.alive = false; });
                    if (session.partyId) disbandPartyRecord(session.partyId);
                } else {
                    session.partyUnits = session.partyUnits.filter(u => u.unitId !== meta.unitId);
                    fledNotifyIds.push(meta.socketId);
                    session.recipients = session.recipients.filter(id => id !== meta.socketId);
                    removePlayerFromParty(meta.socketId);
                }
            }
            continue;
        }

        if (act.type === 'defense') {
            timeline.push({ ...act, damage: 0 });
            continue;
        }
        if (act.type === 'swap' && act.destSlot != null) {
            const fromSlot = attacker.slotNumber;
            const destSlot = act.destSlot;
            if (fromSlot === destSlot) continue;

            const partner = session.unitState.find(u =>
                u.alive && u.slotNumber === destSlot && u.side === attacker.side && u.unitId !== act.attackerId
            );

            attacker.slotNumber = destSlot;
            const entry = { ...act, fromSlot, damage: 0 };
            if (partner) {
                partner.slotNumber = fromSlot;
                entry.swapPartnerId = partner.unitId;
            }
            timeline.push(entry);
            continue;
        }

        if (act.type === 'item' && act.itemId) {
            const partyMeta = partyUnits.find(u => u.unitId === act.attackerId);
            const username = partyMeta?.username || null;
            const ownerId = Number(partyMeta?.char_id || 0) || null;
            if (!username || !ownerId) {
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'item',
                    itemId: act.itemId,
                    targetId: act.targetId || null,
                    agi: act.agi,
                    itemFailed: true,
                    message: '道具使用失敗',
                });
                continue;
            }
            const target = act.targetId ? getSessionUnit(session, act.targetId) : null;
            if (!target || !target.alive) {
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'item',
                    itemId: act.itemId,
                    targetId: act.targetId || null,
                    agi: act.agi,
                    itemFailed: true,
                    message: '目標無效',
                });
                continue;
            }
            const itemId = Number(act.itemId);
            const itemDef = getItemDef(itemId) || {};
            const itemEffect = ITEM_USE_EFFECTS[itemId] || itemDef.effect || {};
            const isCaptureBall = itemDef.type === 'capture_ball';
            const isHpItem = Number(itemEffect.hp || 0) > 0 && !isCaptureBall;
            const isMpItem = Number(itemEffect.mp || 0) > 0 && !isCaptureBall;
            const itemLabel = itemDef.name || getItemDisplayName(itemId);
            if (!isCaptureBall && !isHpItem && !isMpItem) {
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'item',
                    itemId,
                    targetId: target.unitId,
                    agi: act.agi,
                    itemFailed: true,
                    message: '此道具不能在戰鬥中使用',
                });
                continue;
            }
            if ((isHpItem || isMpItem) && target.side !== attacker.side) {
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'item',
                    itemId,
                    targetId: target.unitId,
                    agi: act.agi,
                    itemFailed: true,
                    message: '此道具只能對我方使用',
                });
                continue;
            }
            if (isCaptureBall && target.side === attacker.side) {
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'item',
                    itemId,
                    targetId: target.unitId,
                    agi: act.agi,
                    itemFailed: true,
                    message: '封印球只能對敵方使用',
                });
                continue;
            }

            let itemResult = null;
            await withTransaction(async ({ all, run }) => {
                await lockBagItemRows(all, username, itemId);
                if (isCaptureBall) {
                    const sealTier = getSealTargetTier(target.monsterKey);
                    if (sealTier == null) {
                        itemResult = {
                            ok: false,
                            message: '此魔物暫未能封印',
                        };
                        return;
                    }
                    const petCount = await countPlayerPets(all, ownerId);
                    if (petCount >= 5) {
                        itemResult = {
                            ok: false,
                            petFull: true,
                            message: '玩家身上有5隻寵物，不能進行封印',
                        };
                        return;
                    }
                }
                const deduct = await deductBagItemsQty(all, run, username, itemId, 1, itemLabel);
                if (!deduct.success) {
                    itemResult = { ok: false, message: deduct.message || '道具不足' };
                    return;
                }

                if (isHpItem) {
                    const healAmount = Number(itemEffect.hp || 0);
                    target.hp = Math.min(Number(target.maxHp || 0), Number(target.hp || 0) + healAmount);
                    itemResult = {
                        ok: true,
                        kind: 'hp',
                        healAmount,
                        targetHpAfter: target.hp,
                        targetAlive: target.alive,
                    };
                    return;
                }
                if (isMpItem) {
                    const mpAmount = Number(itemEffect.mp || 0);
                    const maxMp = Number(target.maxMp || target.mp || 0);
                    target.mp = Math.min(maxMp, Number(target.mp || 0) + mpAmount);
                    itemResult = {
                        ok: true,
                        kind: 'mp',
                        mpAmount,
                        targetMpAfter: target.mp,
                        targetAlive: target.alive,
                    };
                    return;
                }

                const ballLv = getCaptureBallLevel(itemId, itemDef);
                const sealTier = getSealTargetTier(target.monsterKey);
                const captureRate = computeCaptureRate(ballLv, sealTier, target.hp, target.maxHp);
                const captureRoll = rng() * 100;
                const captureSuccess = captureRoll < captureRate;
                let capturedPet = null;
                let capturePersistFailed = false;
                if (captureSuccess) {
                    target.hp = 0;
                    target.alive = false;
                    session.kills.push({
                        killerUnitId: attacker.unitId,
                        victimUnitId: target.unitId,
                        monsterKey: target.monsterKey,
                    });
                    const insertRes = await giveCapturedPetToPlayerTx(ownerId, partyMeta?.name || attacker.name, target, { all, run });
                    if (insertRes.success) {
                        capturedPet = insertRes.pet;
                    } else {
                        capturePersistFailed = true;
                        console.error('[Capture] roll success but persist failed:', insertRes.error);
                    }
                }
                itemResult = {
                    ok: true,
                    kind: 'capture',
                    captureSuccess,
                    capturePersistFailed,
                    captureRate,
                    captureRoll,
                    captureBallLevel: ballLv,
                    sealTier,
                    targetHpAfter: target.hp,
                    targetAlive: target.alive,
                    newPetId: capturedPet?.pet_id ?? null,
                };
            });

            if (!itemResult?.ok) {
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'item',
                    itemId,
                    targetId: target.unitId,
                    agi: act.agi,
                    itemFailed: true,
                    petFull: !!itemResult?.petFull,
                    message: itemResult?.message || '道具使用失敗',
                });
                continue;
            }

            timeline.push({
                attackerId: act.attackerId,
                attackerName: act.attackerName,
                type: 'item',
                itemId,
                itemKind: itemResult.kind,
                targetId: target.unitId,
                agi: act.agi,
                healAmount: itemResult.healAmount,
                mpAmount: itemResult.mpAmount,
                targetHpAfter: itemResult.targetHpAfter,
                targetMpAfter: itemResult.targetMpAfter,
                targetAlive: itemResult.targetAlive,
                captureSuccess: itemResult.captureSuccess,
                capturePersistFailed: !!itemResult.capturePersistFailed,
                captureRate: itemResult.captureRate,
                captureRoll: itemResult.captureRoll,
                captureBallLevel: itemResult.captureBallLevel,
                sealTier: itemResult.sealTier,
                newPetId: itemResult.newPetId,
            });
            continue;
        }

        if (act.type === 'skill' && act.skillKey) {
            const partyMeta = partyUnits.find(u => u.unitId === act.attackerId);
            const isPetAttacker = attacker.isPet || String(act.attackerId || '').startsWith('pet-');
            const isEnemyAttacker = attacker.side === 'red';
            const useCmdSkillLevel = isPetAttacker || isEnemyAttacker;
            const skillEntry = useCmdSkillLevel ? null : getSkillMetaFromCache(act.skillKey, partyMeta?.skills);
            const skillMeta = skillDb.getSkillMeta(act.skillKey);
            if (!skillMeta) continue;
            const level = useCmdSkillLevel ? (act.level || 1) : (skillEntry?.level || act.level || 1);
            const mpCost = act.mpCost ?? be.computeSkillMpCost(skillMeta.baseMp, level, skillMeta);
            const curMp = attacker.mp ?? attacker.maxMp ?? 0;
            if (!act.mpPrepaid) {
                if (curMp < mpCost) continue;
                attacker.mp = Math.max(0, curMp - mpCost);
            }

            if (!session.skillUses) session.skillUses = {};
            const charId = partyMeta?.char_id;
            if (charId && !isPetAttacker) {
                if (!session.skillUses[charId]) session.skillUses[charId] = {};
                session.skillUses[charId][act.skillKey] = (session.skillUses[charId][act.skillKey] || 0) + 1;
            }

            if (skillMeta.skillKind === 'v2_group_heal') {
                const anchorSlot = act.targetSlot;
                const splashAxis = act.splashAxis || 'row';
                if (!anchorSlot) continue;
                const splashSlots = be.getGroupMagicSplashSlots(anchorSlot, splashAxis);

                const resolveSlotHeal = (splashSlot) => {
                    const target = getUnitAtSlot(session, splashSlot);
                    let healAmount = 0;
                    if (target?.alive && target.side === 'blue') {
                        healAmount = be.computeGroupHealAmount(level, target.level ?? 1);
                        target.hp = Math.min(target.maxHp, target.hp + healAmount);
                    }
                    return {
                        splashSlot,
                        targetId: target?.unitId ?? null,
                        healAmount,
                        targetHpAfter: target?.hp ?? null,
                        targetAlive: target?.alive ?? false,
                    };
                };

                const healHits = splashSlots.map(resolveSlotHeal);
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'skill',
                    skillKey: act.skillKey,
                    effectId: skillMeta.effectId || act.effectId,
                    targetSlot: anchorSlot,
                    splashAxis,
                    agi: act.agi,
                    isMagic: true,
                    level,
                    groupHealHit: true,
                    phase: 'main',
                    slots: splashSlots,
                    healHits,
                });
                continue;
            }

            if (skillMeta.isHeal) {
                let target = act.targetId ? getSessionUnit(session, act.targetId) : null;
                if (!target || !target.alive) target = attacker;
                const healAmount = be.computeRecoverHeal(level, target.level ?? 1);
                target.hp = Math.min(target.maxHp, target.hp + healAmount);
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'skill',
                    skillKey: act.skillKey,
                    effectId: skillMeta.effectId || act.effectId,
                    targetId: target.unitId,
                    agi: act.agi,
                    healAmount,
                    damage: 0,
                    missed: false,
                    isMagic: true,
                    targetHpAfter: target.hp,
                    targetAlive: target.alive,
                });
                continue;
            }

            if (skillMeta.skillKind === 'v2_counter_stance') {
                be.applyCounterStanceBuff(attacker, level);
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'skill',
                    skillKey: act.skillKey,
                    effectId: skillMeta.effectId || act.effectId,
                    targetId: attacker.unitId,
                    agi: act.agi,
                    level,
                    buffOnly: true,
                    damage: 0,
                    missed: false,
                    isMagic: false,
                    targetHpAfter: attacker.hp,
                    targetAlive: attacker.alive,
                });
                continue;
            }

            if (skillMeta.skillKind === 'v2_flash_strike') {
                be.applyDodgeStanceBuff(attacker, level);
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'skill',
                    skillKey: act.skillKey,
                    effectId: skillMeta.effectId || act.effectId || 'ml_v2_counter_stance',
                    targetId: attacker.unitId,
                    agi: act.agi,
                    level,
                    flashPhase: 'stance',
                    buffOnly: true,
                    damage: 0,
                    missed: false,
                    isMagic: false,
                    targetHpAfter: attacker.hp,
                    targetAlive: attacker.alive,
                });
                continue;
            }

            if (skillMeta.skillKind === 'v2_position_guard') {
                be.applyPositionGuardBuff(attacker, level);
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'skill',
                    skillKey: act.skillKey,
                    effectId: skillMeta.effectId || act.effectId || 'ml_v2_counter_stance',
                    targetId: attacker.unitId,
                    agi: act.agi,
                    level,
                    buffOnly: true,
                    damage: 0,
                    missed: false,
                    isMagic: false,
                    targetHpAfter: attacker.hp,
                    targetAlive: attacker.alive,
                });
                continue;
            }

            if (skillMeta.skillKind === 'v2_combo') {
                const hitCount = be.computeV2ComboHitCount(level);
                let comboLockedTargetId = null;
                for (let i = 0; i < hitCount; i++) {
                    let target = null;
                    // 鎖定保護者後：後續 hit 直接打鎖定單位（唔再經前排擋路 rewrite）
                    if (i > 0 && comboLockedTargetId) {
                        const locked = getSessionUnit(session, comboLockedTargetId);
                        if (locked?.alive && (locked.hp ?? 0) > 0) {
                            target = locked;
                        }
                    }
                    if (i === 0 && act.targetId && !target?.alive) {
                        const specified = getSessionUnit(session, act.targetId);
                        if (specified?.alive) {
                            target = resolveAttackTarget(attacker, specified.unitId, session, be);
                        }
                    }
                    if (!target?.alive) {
                        const enemies = session.unitState.filter(u => u.side !== attacker.side && u.alive);
                        const picked = be.pickAttackTarget(attacker, enemies, session.unitState, rng);
                        if (picked) {
                            target = resolveAttackTarget(attacker, picked.unitId, session, be);
                        }
                    }
                    if (!target?.alive || (target?.hp ?? 0) <= 0) {
                        break;
                    }
                    if (!attacker.alive) {
                        break;
                    }
                    const peekMissed = !be.rollPhysicalHit(attacker, target, rng);
                    let protectPack = { protectMeta: null };
                    if (!peekMissed) {
                        protectPack = applySessionProtectIntercept(session, attacker, target, be, {
                            missed: false,
                            actionsTail,
                            partyUnits,
                        });
                        target = protectPack.target;
                    }
                    // 攔截後鎖定實際受傷者（保護者），後續連擊唔跳轉
                    comboLockedTargetId = target.unitId;
                    const physicalElementOptions = {
                        monsterDb: MonsterDB,
                        attackerHeroEle: resolveSessionHeroEle(session, attacker),
                        targetHeroEle: resolveSessionHeroEle(session, target),
                    };
                    const attackerAttrs = be.getUnitElementAttributes(attacker, MonsterDB, physicalElementOptions.attackerHeroEle);
                    const targetAttrs = be.getUnitElementAttributes(target, MonsterDB, physicalElementOptions.targetHeroEle);
                    const hit = applySessionMeleeHit(session, attacker, target, rng, be, {
                        deferDeath: false,
                        rollHit: () => !peekMissed,
                        computeHitDamage: () => be.computeV2ComboHitDamageWithCrit(attacker, target, level, rng, physicalElementOptions),
                        physicalElementOptions,
                    });
                    timeline.push({
                        attackerId: act.attackerId,
                        attackerName: act.attackerName,
                        type: 'skill',
                        skillKey: act.skillKey,
                        effectId: skillMeta.effectId || act.effectId,
                        targetId: target.unitId,
                        agi: act.agi,
                        damage: hit.damage,
                        missed: hit.missed,
                        isCrit: hit.isCrit,
                        counterChain: hit.counterChain,
                        isMagic: false,
                        comboHit: true,
                        hitIndex: i,
                        comboTotal: hitCount,
                        level,
                        advantage: be.hasPhysicalElementAdvantage(attackerAttrs, targetAttrs),
                        targetHpAfter: hit.targetHpAfter,
                        targetAlive: hit.targetAlive,
                        ...(protectPack.protectMeta || {}),
                    });
                }
                continue;
            }

            if (skillMeta.skillKind === 'v2_group_magic') {
                const anchorSlot = act.targetSlot;
                const splashAxis = act.splashAxis || 'row';
                if (!anchorSlot) continue;
                const splashSlots = be.getGroupMagicSplashSlots(anchorSlot, splashAxis);
                const attackElement = skillMeta.element || null;
                const mainSlot = splashSlots[0];
                const sideSlots = splashSlots.slice(1);

                const resolveSlotHit = (splashSlot) => {
                    const target = getUnitAtSlot(session, splashSlot);
                    let dmg = 0;
                    let advantage = false;
                    if (target?.alive) {
                        const heroEle = resolveSessionHeroEle(session, target);
                        const targetAttrs = be.getUnitElementAttributes(target, MonsterDB, heroEle);
                        dmg = be.computeV2GroupMagicDamage(level, attackElement, targetAttrs);
                        advantage = be.hasElementAdvantage(attackElement, targetAttrs);
                        const wasAlive = target.alive;
                        target.hp = Math.max(0, target.hp - dmg);
                        if (target.hp <= 0) target.alive = false;
                        if (wasAlive && !target.alive && target.side === 'red') {
                            session.kills.push({
                                killerUnitId: attacker.unitId,
                                victimUnitId: target.unitId,
                                monsterKey: target.monsterKey,
                            });
                        }
                    }
                    return {
                        splashSlot,
                        targetId: target?.unitId ?? null,
                        damage: dmg,
                        advantage,
                        targetHpAfter: target?.hp ?? null,
                        targetAlive: target?.alive ?? false,
                    };
                };

                const mainHit = resolveSlotHit(mainSlot);
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'skill',
                    skillKey: act.skillKey,
                    effectId: skillMeta.effectId || act.effectId,
                    targetId: mainHit.targetId,
                    splashSlot: mainSlot,
                    targetSlot: anchorSlot,
                    agi: act.agi,
                    damage: mainHit.damage,
                    missed: false,
                    isMagic: true,
                    level,
                    advantage: mainHit.advantage,
                    attackElement,
                    groupMagicHit: true,
                    phase: 'main',
                    targetHpAfter: mainHit.targetHpAfter,
                    targetAlive: mainHit.targetAlive,
                });

                if (sideSlots.length) {
                    const splashHits = sideSlots.map(resolveSlotHit);
                    timeline.push({
                        attackerId: act.attackerId,
                        attackerName: act.attackerName,
                        type: 'skill',
                        skillKey: act.skillKey,
                        effectId: skillMeta.effectId || act.effectId,
                        targetSlot: anchorSlot,
                        agi: act.agi,
                        isMagic: true,
                        level,
                        attackElement,
                        groupMagicHit: true,
                        phase: 'splash',
                        splashHits,
                    });
                }
                continue;
            }

            const target = resolveOffensiveTargetOrRetarget(attacker, act.targetId, session, be, rng, skillMeta);
            if (!target) continue;

            if (skillMeta.skillKind === 'v2_power_slash') {
                let pierceTargets = be.getSpearColumnPierceTargets(target, session.unitState);
                let list = pierceTargets.length ? pierceTargets : [target];
                let front = list[0];
                const frontMissed = !be.rollV2PowerSlashHit(attacker, front, level, rng);
                let protectPack = { protectMeta: null };
                if (!frontMissed) {
                    protectPack = applySessionProtectIntercept(session, attacker, front, be, {
                        missed: false,
                        actionsTail,
                        partyUnits,
                    });
                    front = protectPack.target;
                    pierceTargets = be.getSpearColumnPierceTargets(front, session.unitState);
                    list = pierceTargets.length ? pierceTargets : [front];
                }
                const splashHits = [];
                let primaryHit = null;
                list.forEach((t, idx) => {
                    const physicalElementOptions = {
                        monsterDb: MonsterDB,
                        attackerHeroEle: resolveSessionHeroEle(session, attacker),
                        targetHeroEle: resolveSessionHeroEle(session, t),
                    };
                    const attackerAttrs = be.getUnitElementAttributes(attacker, MonsterDB, physicalElementOptions.attackerHeroEle);
                    const targetAttrs = be.getUnitElementAttributes(t, MonsterDB, physicalElementOptions.targetHeroEle);
                    const hit = applySessionMeleeHit(session, attacker, t, rng, be, {
                        rollHit: idx === 0
                            ? () => !frontMissed
                            : () => be.rollV2PowerSlashHit(attacker, t, level, rng),
                        computeHitDamage: () => be.computeV2PowerSlashDamageWithCrit(attacker, t, level, rng, physicalElementOptions),
                        physicalElementOptions,
                    });
                    if (idx > 0) hit.counterChain = [];
                    const entry = {
                        targetId: t.unitId,
                        damage: hit.damage,
                        missed: hit.missed,
                        isCrit: hit.isCrit,
                        counterChain: hit.counterChain,
                        advantage: be.hasPhysicalElementAdvantage(attackerAttrs, targetAttrs),
                        targetHpAfter: hit.targetHpAfter,
                        targetAlive: hit.targetAlive,
                    };
                    if (idx === 0) primaryHit = { ...hit, ...entry };
                    else splashHits.push(entry);
                });
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'skill',
                    skillKey: act.skillKey,
                    effectId: skillMeta.effectId || act.effectId,
                    targetId: primaryHit.targetId,
                    agi: act.agi,
                    damage: primaryHit.damage,
                    missed: primaryHit.missed,
                    isCrit: primaryHit.isCrit,
                    counterChain: primaryHit.counterChain,
                    isMagic: false,
                    level,
                    advantage: primaryHit.advantage,
                    targetHpAfter: primaryHit.targetHpAfter,
                    targetAlive: primaryHit.targetAlive,
                    pierceHits: splashHits,
                    simultaneousPierce: true,
                    ...(protectPack.protectMeta || {}),
                });
                continue;
            }

            if (skillMeta.skillKind === 'v2_mercy_strike') {
                const physicalElementOptions = {
                    monsterDb: MonsterDB,
                    attackerHeroEle: resolveSessionHeroEle(session, attacker),
                    targetHeroEle: resolveSessionHeroEle(session, target),
                };
                const attackerAttrs = be.getUnitElementAttributes(attacker, MonsterDB, physicalElementOptions.attackerHeroEle);
                const targetAttrs = be.getUnitElementAttributes(target, MonsterDB, physicalElementOptions.targetHeroEle);
                const hit = applySessionMeleeHit(session, attacker, target, rng, be, {
                    computeHitDamage: () => be.computeMercyMeleeDamageWithCrit(attacker, target, rng, physicalElementOptions),
                    physicalElementOptions,
                });
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'skill',
                    skillKey: act.skillKey,
                    effectId: skillMeta.effectId || act.effectId,
                    targetId: target.unitId,
                    agi: act.agi,
                    damage: hit.damage,
                    missed: hit.missed,
                    isCrit: hit.isCrit,
                    counterChain: hit.counterChain,
                    isMagic: false,
                    level,
                    mercyStrike: true,
                    advantage: be.hasPhysicalElementAdvantage(attackerAttrs, targetAttrs),
                    targetHpAfter: hit.targetHpAfter,
                    targetAlive: hit.targetAlive,
                });
                continue;
            }

            if (skillMeta.skillKind === 'v2_qi_bullet') {
                const slotToPos3D = (slot) => {
                    const col = be.getSlotCol(slot);
                    const row = be.getTeamRow(slot);
                    const side = slot >= be.SLOT_RED_START ? 1 : 0;
                    return { x: col, y: 0, z: row + side * 10 };
                };
                const splash = typeof be.getQiBulletSplashTargets === 'function'
                    ? be.getQiBulletSplashTargets(
                        target.slotNumber,
                        level,
                        session.unitState,
                        attacker.slotNumber,
                        slotToPos3D,
                    )
                    : [{ slot: target.slotNumber, unit: target }];
                const hits = [];
                let volleyProtectMeta = null;
                for (let i = 0; i < splash.length; i++) {
                    let t = splash[i]?.unit;
                    if (!t?.alive || (t.hp ?? 0) <= 0) continue;
                    if (!attacker.alive) break;
                    if (i === 0) {
                        const protectPack = applySessionProtectIntercept(session, attacker, t, be, {
                            missed: false,
                            actionsTail,
                            partyUnits,
                        });
                        t = protectPack.target;
                        volleyProtectMeta = protectPack.protectMeta;
                    }
                    const physicalElementOptions = {
                        monsterDb: MonsterDB,
                        attackerHeroEle: resolveSessionHeroEle(session, attacker),
                        targetHeroEle: resolveSessionHeroEle(session, t),
                    };
                    const attackerAttrs = be.getUnitElementAttributes(attacker, MonsterDB, physicalElementOptions.attackerHeroEle);
                    const targetAttrs = be.getUnitElementAttributes(t, MonsterDB, physicalElementOptions.targetHeroEle);
                    const hit = applySessionMeleeHit(session, attacker, t, rng, be, {
                        skipCounter: true,
                        computeHitDamage: () => be.computeQiBulletDamageWithCrit(attacker, t, rng, physicalElementOptions),
                        physicalElementOptions,
                    });
                    hits.push({
                        targetId: t.unitId,
                        damage: hit.damage,
                        missed: hit.missed,
                        isCrit: hit.isCrit,
                        counterChain: [],
                        advantage: be.hasPhysicalElementAdvantage(attackerAttrs, targetAttrs),
                        targetHpAfter: hit.targetHpAfter,
                        targetAlive: hit.targetAlive,
                    });
                }
                if (!hits.length) continue;
                const primaryHit = hits[0];
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'skill',
                    skillKey: act.skillKey,
                    effectId: skillMeta.effectId || act.effectId || 'ml_v2_qi_bullet',
                    targetId: primaryHit.targetId,
                    agi: act.agi,
                    damage: primaryHit.damage,
                    missed: primaryHit.missed,
                    isCrit: primaryHit.isCrit,
                    counterChain: [],
                    isMagic: false,
                    level,
                    qiBulletVolley: true,
                    hits,
                    advantage: primaryHit.advantage,
                    targetHpAfter: primaryHit.targetHpAfter,
                    targetAlive: primaryHit.targetAlive,
                    ...(volleyProtectMeta || {}),
                });
                continue;
            }

            if (skillMeta.skillKind === 'v2_magic') {
                let magicTarget = target;
                const protectPack = applySessionProtectIntercept(session, attacker, magicTarget, be, {
                    missed: false,
                    actionsTail,
                    partyUnits,
                });
                magicTarget = protectPack.target;
                const wasAlive = magicTarget.alive;
                const heroEle = resolveSessionHeroEle(session, magicTarget);
                const targetAttrs = be.getUnitElementAttributes(magicTarget, MonsterDB, heroEle);
                const attackElement = skillMeta.element || null;
                const dmg = be.computeV2MagicDamage(level, attackElement, targetAttrs);
                const advantage = be.hasElementAdvantage(attackElement, targetAttrs);
                magicTarget.hp = Math.max(0, magicTarget.hp - dmg);
                if (magicTarget.hp <= 0) magicTarget.alive = false;
                if (wasAlive && !magicTarget.alive && magicTarget.side === 'red') {
                    session.kills.push({
                        killerUnitId: attacker.unitId,
                        victimUnitId: magicTarget.unitId,
                        monsterKey: magicTarget.monsterKey,
                    });
                }
                timeline.push({
                    attackerId: act.attackerId,
                    attackerName: act.attackerName,
                    type: 'skill',
                    skillKey: act.skillKey,
                    effectId: skillMeta.effectId || act.effectId,
                    targetId: magicTarget.unitId,
                    agi: act.agi,
                    damage: dmg,
                    missed: false,
                    isMagic: true,
                    level,
                    advantage,
                    targetHpAfter: magicTarget.hp,
                    targetAlive: magicTarget.alive,
                    ...(protectPack.protectMeta || {}),
                });
                continue;
            }

            const wasAlive = target.alive;
            const missed = !be.rollSkillHit(attacker, target, skillMeta, level, rng);
            let skillTarget = target;
            let protectPack = { protectMeta: null };
            if (!missed) {
                protectPack = applySessionProtectIntercept(session, attacker, target, be, {
                    missed: false,
                    actionsTail,
                    partyUnits,
                });
                skillTarget = protectPack.target;
            }
            let dmg = 0;
            const physicalElementOptions = {
                monsterDb: MonsterDB,
                attackerHeroEle: resolveSessionHeroEle(session, attacker),
                targetHeroEle: resolveSessionHeroEle(session, skillTarget),
            };
            const attackerAttrs = be.getUnitElementAttributes(attacker, MonsterDB, physicalElementOptions.attackerHeroEle);
            const targetAttrs = be.getUnitElementAttributes(skillTarget, MonsterDB, physicalElementOptions.targetHeroEle);
            if (!missed) {
                dmg = be.computeSkillDamage(attacker, skillTarget, skillMeta, level, rng, physicalElementOptions);
                skillTarget.hp = Math.max(0, skillTarget.hp - dmg);
                if (skillTarget.hp <= 0) skillTarget.alive = false;
            }
            if (!missed && wasAlive && !skillTarget.alive && skillTarget.side === 'red') {
                session.kills.push({
                    killerUnitId: attacker.unitId,
                    victimUnitId: skillTarget.unitId,
                    monsterKey: skillTarget.monsterKey,
                });
            }
            timeline.push({
                attackerId: act.attackerId,
                attackerName: act.attackerName,
                type: 'skill',
                skillKey: act.skillKey,
                effectId: skillMeta.effectId || act.effectId,
                targetId: skillTarget.unitId,
                agi: act.agi,
                damage: dmg,
                missed,
                isMagic: !!skillMeta.isMagic,
                advantage: !skillMeta.isMagic && be.hasPhysicalElementAdvantage(attackerAttrs, targetAttrs),
                targetHpAfter: skillTarget.hp,
                targetAlive: skillTarget.alive,
                ...(protectPack.protectMeta || {}),
            });
            continue;
        }

        if (act.type !== 'attack') continue;

        let target = resolveOffensiveTargetOrRetarget(attacker, act.targetId, session, be, rng, null);
        if (!target) continue;

        const isMagic = !!act.isMagic;

        // 槍：只保護該列前排（pierce 列表 index 0），後排不觸發、不扣次數
        if (!isMagic && be.isSpearWeapon(attacker)) {
            let pierceTargets = be.getSpearColumnPierceTargets(target, session.unitState);
            let list = pierceTargets.length ? pierceTargets : [target];
            let front = list[0];
            const peekMissed = !be.rollPhysicalHit(attacker, front, rng, false);
            let protectPack = { protectMeta: null };
            if (!peekMissed) {
                protectPack = applySessionProtectIntercept(session, attacker, front, be, {
                    missed: false,
                    actionsTail,
                    partyUnits,
                });
                front = protectPack.target;
                pierceTargets = be.getSpearColumnPierceTargets(front, session.unitState);
                list = pierceTargets.length ? pierceTargets : [front];
            }
            const splashHits = [];
            let primaryHit = null;
            list.forEach((t, idx) => {
                const pe = {
                    monsterDb: MonsterDB,
                    attackerHeroEle: resolveSessionHeroEle(session, attacker),
                    targetHeroEle: resolveSessionHeroEle(session, t),
                };
                const aAttrs = be.getUnitElementAttributes(attacker, MonsterDB, pe.attackerHeroEle);
                const tAttrs = be.getUnitElementAttributes(t, MonsterDB, pe.targetHeroEle);
                const hit = applySessionMeleeHit(session, attacker, t, rng, be, {
                    physicalElementOptions: pe,
                    rollHit: idx === 0 ? () => !peekMissed : undefined,
                });
                if (idx > 0) hit.counterChain = [];
                const entry = {
                    targetId: t.unitId,
                    damage: hit.damage,
                    missed: hit.missed,
                    isCrit: hit.isCrit,
                    counterChain: hit.counterChain,
                    advantage: be.hasPhysicalElementAdvantage(aAttrs, tAttrs),
                    targetHpAfter: hit.targetHpAfter,
                    targetAlive: hit.targetAlive,
                };
                if (idx === 0) primaryHit = { ...hit, ...entry };
                else splashHits.push(entry);
            });
            timeline.push({
                attackerId: act.attackerId,
                attackerName: act.attackerName,
                type: 'attack',
                targetId: primaryHit.targetId,
                agi: act.agi,
                damage: primaryHit.damage,
                missed: primaryHit.missed,
                isCrit: primaryHit.isCrit,
                counterChain: primaryHit.counterChain || [],
                isMagic: false,
                advantage: primaryHit.advantage,
                targetHpAfter: primaryHit.targetHpAfter,
                targetAlive: primaryHit.targetAlive,
                pierceHits: splashHits,
                simultaneousPierce: true,
                weaponClass: attacker.weaponClass || null,
                ...(protectPack.protectMeta || {}),
            });
            continue;
        }

        const peekMissed = isMagic ? false : !be.rollPhysicalHit(attacker, target, rng, false);
        let protectPack = { protectMeta: null };
        if (!peekMissed) {
            protectPack = applySessionProtectIntercept(session, attacker, target, be, {
                missed: false,
                actionsTail,
                partyUnits,
            });
            target = protectPack.target;
        }
        const physicalElementOptions = {
            monsterDb: MonsterDB,
            attackerHeroEle: resolveSessionHeroEle(session, attacker),
            targetHeroEle: resolveSessionHeroEle(session, target),
        };
        const attackerAttrs = be.getUnitElementAttributes(attacker, MonsterDB, physicalElementOptions.attackerHeroEle);
        const targetAttrs = be.getUnitElementAttributes(target, MonsterDB, physicalElementOptions.targetHeroEle);

        const hit = isMagic
            ? (() => {
                const missed = peekMissed;
                let dmg = 0;
                let isCrit = false;
                if (!missed) {
                    const result = be.computeDamageWithCrit(attacker, target, target.isDefending, rng, false, { skipPhysicalElement: true });
                    dmg = result.dmg;
                    isCrit = result.isCrit;
                    const wasAlive = target.alive;
                    target.hp = Math.max(0, target.hp - dmg);
                    if (target.hp <= 0) target.alive = false;
                    if (wasAlive && !target.alive) recordSessionKill(session, attacker, target);
                }
                return {
                    damage: dmg,
                    missed,
                    isCrit,
                    counterChain: [],
                    targetHpAfter: target.hp,
                    targetAlive: target.alive,
                };
            })()
            : applySessionMeleeHit(session, attacker, target, rng, be, {
                physicalElementOptions,
                rollHit: () => !peekMissed,
            });

        timeline.push({
            attackerId: act.attackerId,
            attackerName: act.attackerName,
            type: 'attack',
            targetId: target.unitId,
            agi: act.agi,
            damage: hit.damage,
            missed: hit.missed,
            isCrit: hit.isCrit,
            counterChain: hit.counterChain || [],
            isMagic,
            advantage: !isMagic && be.hasPhysicalElementAdvantage(attackerAttrs, targetAttrs),
            targetHpAfter: hit.targetHpAfter,
            targetAlive: hit.targetAlive,
            weaponClass: attacker.weaponClass || null,
            rangedStay: be.isRangedWeapon(attacker),
            ...(protectPack.protectMeta || {}),
        });
    }

    session.unitState.forEach(u => { u.isDefending = false; });
    be.tickCounterStanceRound(session.unitState);
    be.tickDodgeStanceRound(session.unitState);

    const blueAlive = session.unitState.some(u => u.side === 'blue' && u.alive);
    const redAlive = session.unitState.some(u => u.side === 'red' && u.alive);
    const battleEnded = !redAlive || !blueAlive;

    const payload = {
        battleId,
        timeline,
        unitState: session.unitState,
        battleEnded,
        win: battleEnded ? (!redAlive && blueAlive) : undefined,
        fled: !!session.fled,
        round: session.round,
    };
    const timelineRecipients = [...new Set([...session.recipients, ...fledNotifyIds])];
    timelineRecipients.forEach(id => { io.to(id).emit('battle_timeline', { payload }); });

    if (battleEnded) {
        await endPartyBattleSession(battleId, session.fled ? false : payload.win, !!session.fled);
        return;
    }

    session.commands = {};
    session.round = (session.round || 1) + 1;
    session.finalizing = false;
    startBattleAnimationPhase(session);
    partyBattleSessions.set(battleId, session);
}

async function settlePartyBattleExp(session, win) {
    const be = await loadBattleEngine();
    const mdb = MonsterDB;
    const lootByUser = win ? buildPartyLootByUsername(session, mdb, be) : new Map();
    const settlements = [];
    const killCounts = {};

    (session.kills || []).forEach(k => {
        killCounts[k.killerUnitId] = (killCounts[k.killerUnitId] || 0) + 1;
    });

    const partySize = (session.partyUnits || []).length;
    const totalBattleKillExp = win ? be.sumTotalSessionKillExp(session) : 0;
    let partyBonusExp = win ? be.calcPartyBonusExp(totalBattleKillExp, partySize) : 0;
    const partyBonusRate = be.getPartyBonusRate(partySize);

    for (const meta of session.partyUnits || []) {
        const socket = io.sockets.sockets.get(meta.socketId);
        const charId = socket?.data?.char_id || meta.char_id;
        const username = socket?.data?.username || meta.username;
        const heroUnit = getSessionUnit(session, meta.unitId);
        const heroKills = killCounts[meta.unitId] || 0;
        const ownerPetUnits = (session.unitState || []).filter((u) => u.isPet && u.ownerSocketId === meta.socketId);
        const petKills = ownerPetUnits.reduce((sum, u) => sum + (killCounts[u.unitId] || 0), 0);
        let killExp = 0;
        let petKillExp = 0;
        let petExp = 0;
        const recoverUses = charId && session.skillUses?.[charId]?.ml_recover
            ? Math.max(0, session.skillUses[charId].ml_recover) : 0;
        const groupHealUses = charId && session.skillUses?.[charId]?.ml_v2_group_heal
            ? Math.max(0, session.skillUses[charId].ml_v2_group_heal) : 0;
        const protectUses = charId && session.skillUses?.[charId]?.ml_v2_position_guard
            ? Math.max(0, session.skillUses[charId].ml_v2_position_guard) : 0;
        let heroExp = killExp;
        let healCharExp = 0;

        let heroLeveledUp = false;
        let petLeveledUp = false;
        const petSettlements = [];
        let petId = meta.pet?.pet_id || null;
        let lootItems = [];
        let skillExpReport = [];

        if (username && heroUnit) {
            try {
                await withTransaction(async ({ all, run }) => {
                    const r = await all('SELECT level, exp, bp_points, bp_data FROM users WHERE username = ?', [username]);
                    if (r.length > 0) {
                        const bp = parseJsonField(r[0].bp_data, {});
                        const effective = await computeEffectiveMaxStats(charId, username, bp, { all });
                        let hp = Math.max(0, Math.min(Number(heroUnit.hp ?? effective.maxHp), effective.maxHp));
                        let mp = Math.max(0, Math.min(Number(heroUnit.mp ?? effective.maxMp), effective.maxMp));
                        let maxHp = effective.maxHp;
                        let maxMp = effective.maxMp;
                        let level = r[0].level;
                        let exp = r[0].exp;
                        let bpPoints = r[0].bp_points;

                        healCharExp = be.computeHealCharExpFromUses(level, {
                            ml_recover: recoverUses,
                            ml_v2_group_heal: groupHealUses,
                            ml_v2_position_guard: protectUses,
                        });
                        killExp = win ? be.sumKillExpForSessionKills(session, meta.unitId, level) : 0;
                        const heroPartyBonusExp = win
                            ? be.calcPartyBonusExp(be.sumTotalSessionKillExp(session, level), partySize)
                            : 0;
                        heroExp = killExp + healCharExp + heroPartyBonusExp;
                        partyBonusExp = heroPartyBonusExp;

                        if (heroExp > 0) {
                            const applied = be.applyExpLevelUp(level, exp, heroExp);
                            heroLeveledUp = applied.leveledUp;
                            level = applied.level;
                            exp = applied.exp;
                            bpPoints += applied.bpGained;
                        }

                        await run(
                            'UPDATE users SET exp = ?, level = ?, bp_points = ?, hp = ?, mp = ?, max_hp = ?, max_mp = ? WHERE username = ?',
                            [exp, level, bpPoints, hp, mp, maxHp, maxMp, username]
                        );
                    }

                    if (win) {
                        const grantMap = lootByUser.get(username);
                        if (grantMap) {
                            const grants = Object.entries(grantMap).map(([itemId, qty]) => ({
                                itemId: parseInt(itemId, 10),
                                qty,
                            }));
                            const floor = Math.max(1, Number(session.currentFloor) || Number(session.floor) || 1);
                            lootItems = await grantBattleLoot(username, grants, floor, { all, run });
                        }
                    }

                    if (charId && session.skillUses?.[charId]) {
                        const uses = Object.entries(session.skillUses[charId]).map(([skillKey, count]) => ({ skillKey, count }));
                        if (uses.length) skillExpReport = await applySkillUsesToDb(charId, uses, { all, run });
                    }

                    if (charId) {
                        const weaponClass = meta.equippedWeaponClass
                            || await resolveEquippedWeaponClassFromDb(username, { all, run });
                        const masteryReport = await applyMasteryBattleExp(charId, weaponClass, { all, run }, username);
                        if (masteryReport.length) skillExpReport = skillExpReport.concat(masteryReport);
                        const petUnitIdForDeploy = meta.unitId === 'player-main' ? 'pet-main' : `pet-${meta.socketId}`;
                        const hadPetDeployed = !!(meta.pet?.pet_id)
                            || !!(session.unitState || []).some((u) =>
                                u.isPet && (
                                    u.unitId === petUnitIdForDeploy
                                    || u.ownerSocketId === meta.socketId
                                    || Number(u.petId) === Number(meta.pet?.pet_id)
                                )
                            );
                        const beastKingReport = await grantBeastKingVictoryExp(charId, hadPetDeployed, !!win, { all, run });
                        if (beastKingReport) skillExpReport.push(beastKingReport);
                    }

                    if (charId && ownerPetUnits.length) {
                        const petRows = await all(
                            'SELECT pet_id, level, exp, hp, mp, bp, ai_commands, scale FROM Player_Pets WHERE owner_id = ?',
                            [charId]
                        );
                        const petRowById = new Map(petRows.map((row) => [Number(row.pet_id), row]));
                        const affinityLv = Number(meta.skills?.find((s) => s.skillKey === 'life_pet_affinity')?.level || 0);
                        let anyPetLeveledUp = false;
                        let totalPetExp = 0;
                        let totalPetKillExp = 0;
                        for (const petU of ownerPetUnits) {
                            const pid = Number(petU.petId);
                            if (!pid) continue;
                            const row = petRowById.get(pid);
                            if (!row) continue;
                            const petLevel = Number(row.level) || 1;
                            const rawKillExp = win ? be.sumKillExpForSessionKills(session, petU.unitId, petLevel) : 0;
                            const petPartyBonusExp = win
                                ? be.calcPartyBonusExp(be.sumTotalSessionKillExp(session, petLevel), partySize)
                                : 0;
                            const rawPetExp = rawKillExp + petPartyBonusExp;
                            const affinity = typeof be.applyPetAffinityMult === 'function'
                                ? be.applyPetAffinityMult(rawPetExp, affinityLv)
                                : (() => {
                                    if (affinityLv <= 0 || rawPetExp <= 0) return { exp: rawPetExp, mult: 1 };
                                    const mult = 1.5 + (affinityLv - 1) * 0.2;
                                    return { exp: Math.max(1, Math.floor(rawPetExp * mult)), mult };
                                })();
                            const gained = Math.max(0, Number(affinity.exp) || 0);
                            const petHpVal = Math.max(0, Number(petU.hp ?? row.hp) || 0);
                            const petMpVal = Math.max(0, Number(petU.mp ?? petU.curMp ?? row.mp) || 0);
                            let leveledUp = false;
                            if (gained > 0) {
                                const applied = be.applyExpLevelUp(row.level, row.exp, gained, { isPet: true });
                                leveledUp = !!applied.leveledUp;
                                anyPetLeveledUp = anyPetLeveledUp || leveledUp;
                                await run(
                                    'UPDATE Player_Pets SET exp = ?, level = ?, hp = ?, mp = ? WHERE pet_id = ? AND owner_id = ?',
                                    [applied.exp, applied.level, petHpVal, petMpVal, pid, charId]
                                );
                            } else {
                                await run(
                                    'UPDATE Player_Pets SET hp = ?, mp = ? WHERE pet_id = ? AND owner_id = ?',
                                    [petHpVal, petMpVal, pid, charId]
                                );
                            }
                            await autoRestPetIfDead(pid, charId, petHpVal, run);
                            totalPetKillExp += rawKillExp;
                            totalPetExp += gained;
                            petSettlements.push({
                                petId: pid,
                                petName: petU.name || '寵物',
                                petLevel: petLevel,
                                petKills: killCounts[petU.unitId] || 0,
                                petKillExp: rawKillExp,
                                partyBonusExp: petPartyBonusExp,
                                affinityMult: Number(affinity.mult || 1),
                                petExp: gained,
                                leveledUp,
                            });
                        }
                        petLeveledUp = anyPetLeveledUp;
                        petKillExp = totalPetKillExp;
                        petExp = totalPetExp;
                    }
                });
                if (charId) await broadcastPlayerUpdate(charId);
            } catch (e) {
                console.error('[settlePartyBattleExp]', e);
            }
        }

        settlements.push({
            socketId: meta.socketId,
            heroKills,
            heroExp,
            killExp,
            healCharExp,
            recoverUses,
            groupHealUses,
            petKills,
            petExp,
            petKillExp,
            partyBonusExp,
            partySize,
            partyBonusRate,
            petId,
            heroHp: heroUnit?.hp ?? 0,
            heroMp: heroUnit?.mp ?? 0,
            leveledUp: heroLeveledUp,
            petLeveledUp,
            petSettlements,
            lootItems,
            skillExpReport,
        });
    }
    return settlements;
}

async function endPartyBattleSession(battleId, win, fled = false) {
    const session = partyBattleSessions.get(battleId);
    if (!session) return;
    clearTimeout(session.timeoutId);
    session.finalizing = true;

    // 亡靈系統: 釋放所有參戰亡靈 (不管結果如何, 都先從 inBattle 移除)
    if (Array.isArray(session.ghostParticipants)) {
        const floor = session.currentFloor || 0;
        for (const ghostId of session.ghostParticipants) {
            removeGhostFromBattle(ghostId, floor);
        }
    }

    let settlements = [];
    let petLadderResult = null;
    if (session.isPetLadder) {
        const challengerWon = fled ? false : !!win;
        petLadderResult = await settlePetLadderSession(session, challengerWon);
        settlements = (session.recipients || []).map(socketId => ({
            socketId,
            heroExp: 0,
            petExp: 0,
            lootItems: [],
            pvp: true,
            petLadder: true,
            goldAwarded: challengerWon ? (petLadderResult?.goldAwarded || 0) : 0,
            defensePending: challengerWon ? 0 : (petLadderResult?.defensePending || 0),
            ranksChanged: !!petLadderResult?.ranksChanged,
        }));
    } else if (session.isPvp) {
        settlements = (session.recipients || []).map(socketId => ({
            socketId,
            heroExp: 0,
            petExp: 0,
            lootItems: [],
            pvp: true,
        }));
    } else if (!fled) {
        try {
            settlements = await settlePartyBattleExp(session, win);
        } catch (e) {
            console.error('[endPartyBattleSession] settlePartyBattleExp failed', e);
        }
    }

    // 亡靈系統: 玩家在 map004 戰敗 → 進入亡靈狀態 (7天)
    if (!session.isPvp && !session.isPetLadder && win === false && !fled && !session.isGhostBattle) {
        const defeatedFloor = Math.max(1, Number(session.currentFloor) || 1);
        for (const socketId of session.recipients) {
            const sock = io.sockets.sockets.get(socketId);
            if (!sock?.data) continue;
            const charId = sock.data.char_id;
            if (!charId) continue;
            const charName = sock.data.name || sock.data.char_name;
            try {
                const wasGhost = await isPlayerGhost(charId);
                if (wasGhost) {
                    // 攻守都死: 亡靈先解除, 玩家後變亡靈
                    await clearPlayerGhost(charId);
                    removeGhostFromQueue(charId, Number(sock.data.ghost_floor) || defeatedFloor);
                    sock.data.is_ghost = 0;
                    sock.data.ghost_floor = 0;
                    sock.data.ghost_expire_at = null;
                    sock.emit('ghost_status_changed', {
                        is_ghost: 0,
                        ghost_floor: 0,
                        ghost_expire_at: null,
                    });
                }
                await setPlayerGhost(charId, defeatedFloor);
                addGhostToQueue(charId, defeatedFloor);
                if (sock.data) {
                    sock.data.is_ghost = 1;
                    sock.data.ghost_floor = defeatedFloor;
                    sock.data.currentMapId = 'map003';
                    sock.data.ghost_expire_at = new Date(Date.now() + GHOST_DURATION_MS).toISOString();
                    delete sock.data.map004Level;
                }
                sock.emit('ghost_status_changed', {
                    is_ghost: 1,
                    ghost_floor: defeatedFloor,
                    ghost_expire_at: sock.data.ghost_expire_at,
                    teleportTo: 'map003',
                    remainingDays: GHOST_DURATION_DAYS,
                });
                console.log(`[ghost] ${charName} 戰敗於第 ${defeatedFloor} 層, 進入亡靈狀態 (7日)`);
            } catch (e) {
                console.error('[ghost] handle defeat error:', e.message);
            }
        }
    }

    session.recipients.forEach(id => {
        let personalWin = fled ? false : win;
        if (session.isPvp) {
            const challengerSide = session.challengerSideIds || [session.challengerSocketId];
            const onChallengerSide = challengerSide.includes(id);
            if (session.fled && session.fleeLoserSocketId) {
                personalWin = id !== session.fleeLoserSocketId;
            } else if (!fled) {
                personalWin = onChallengerSide ? win : !win;
            }
        }
        io.to(id).emit('party_battle_end', {
            payload: {
                battleId,
                win: personalWin,
                fled,
                finalUnits: session.unitState,
                settlements: settlements.filter(s => s.socketId === id),
                pvp: !!session.isPvp,
                petLadder: !!session.isPetLadder,
                petLadderResult,
            },
        });
    });

    // 亡靈系統: 玩家打贏亡靈 (ghost battle) → 該亡靈解除狀態
    if (session.isGhostBattle && win === true) {
        const defeatedGhosts = session.ghostParticipants || [];
        for (const ghostCharId of defeatedGhosts) {
            try {
                const floor = await getGhostFloor(ghostCharId);
                await clearPlayerGhost(ghostCharId);
                removeGhostFromQueue(ghostCharId, floor);
                for (const [, sock] of io.sockets.sockets) {
                    if (sock.data?.char_id === ghostCharId) {
                        sock.data.is_ghost = 0;
                        sock.data.ghost_floor = 0;
                        sock.data.ghost_expire_at = null;
                        sock.emit('ghost_status_changed', {
                            is_ghost: 0,
                            ghost_floor: 0,
                            ghost_expire_at: null,
                        });
                    }
                }
            } catch (e) {
                console.error('[ghost] clear defeated ghost error:', e.message);
            }
        }
    }

    if (session.isPvp) clearPvpFlags(session);
    partyBattleSessions.delete(battleId);
    if (session.partyId) partyActiveBattles.delete(session.partyId);
}

function finalizeBattleSession(battleId) {
    simulateRound(battleId).catch(err => console.error('[simulateRound]', err));
}

function maybeNotifyPartyMapSync(socket, prevMapId, prevMap004Level) {
    const partyId = playerPartyMap.get(socket.id);
    if (!partyId) return;
    const party = parties.get(partyId);
    if (!party || party.leaderId !== socket.id) return;
    const newMapId = socket.data.currentMapId;
    if (!newMapId) return;
    const newFloor = newMapId === 'map004' ? (socket.data.map004Level ?? 1) : null;
    const prevFloor = prevMapId === 'map004' ? (prevMap004Level ?? 1) : null;
    const mapChanged = prevMapId !== newMapId;
    const floorChanged = newMapId === 'map004' && prevFloor !== newFloor;
    if (!mapChanged && !floorChanged) return;
    notifyPartyMembersMapSync(party, socket.data, prevMapId);
}

function removePlayerFromParty(socketId) {
    const partyId = playerPartyMap.get(socketId);
    if (!partyId) return;
    const party = parties.get(partyId);
    if (!party) { playerPartyMap.delete(socketId); return; }

    if (party.leaderId === socketId) {
        for (const mid of [...party.memberIds]) {
            playerPartyMap.delete(mid);
            clearPartyFlagsOnSocket(mid);
            io.to(mid).emit('party_update', { party: null });
        }
        playerPartyMap.delete(socketId);
        parties.delete(partyId);
        clearPartyFlagsOnSocket(socketId);
        io.to(socketId).emit('party_update', { party: null });
        return;
    }

    party.memberIds = party.memberIds.filter(id => id !== socketId);
    playerPartyMap.delete(socketId);
    clearPartyFlagsOnSocket(socketId);
    if (party.memberIds.length === 0) {
        parties.delete(partyId);
        playerPartyMap.delete(party.leaderId);
        clearPartyFlagsOnSocket(party.leaderId);
        io.to(party.leaderId).emit('party_update', { party: null });
    } else {
        broadcastParty(party);
    }
    io.to(socketId).emit('party_update', { party: null });
}

// --- 玩家交易系統 ---
const MAX_TRADE_PETS = 5;
const TRADE_BLOCK_MSG = '交易中無法操作物品/寵物';
const tradeSessions = new Map();
const socketTradeMap = new Map();
const charTradeMap = new Map();

function isSocketInTrade(socketId) {
    return socketTradeMap.has(socketId);
}

function isCharInTrade(charId) {
    return charId != null && charTradeMap.has(Number(charId));
}

async function rejectIfCharInTrade(charId, res) {
    if (isCharInTrade(charId)) {
        res.status(400).json({ success: false, message: TRADE_BLOCK_MSG });
        return true;
    }
    return false;
}

async function rejectIfUsernameInTrade(username, res) {
    if (!username) return false;
    const rows = await dbAll('SELECT id FROM users WHERE username = ?', [username]);
    if (rows.length && isCharInTrade(rows[0].id)) {
        res.status(400).json({ success: false, message: TRADE_BLOCK_MSG });
        return true;
    }
    return false;
}

function createTradeSide(socketId) {
    return {
        socketId,
        charId: null,
        username: null,
        charName: '玩家',
        locked: false,
        confirmed: false,
        gold: 0,
        items: [],
        pets: [],
    };
}

async function resolveSocketUser(socket) {
    let charId = socket.data?.char_id || null;
    let username = socket.data?.username || null;
    let charName = socket.data?.name || socket.data?.char_name || '玩家';
    if (!charId && charName) {
        const rows = await dbAll('SELECT id, username FROM users WHERE char_name = ?', [charName]);
        if (rows.length) {
            charId = rows[0].id;
            username = rows[0].username;
        }
    }
    if (charId && !username) {
        const rows = await dbAll('SELECT username, char_name FROM users WHERE id = ?', [charId]);
        if (rows.length) {
            username = rows[0].username;
            charName = rows[0].char_name || charName;
        }
    }
    return { charId, username, charName };
}

function getTradeSessionForSocket(socketId) {
    const tradeId = socketTradeMap.get(socketId);
    if (!tradeId) return null;
    return tradeSessions.get(tradeId) || null;
}

function getTradeSide(session, socketId) {
    if (!session) return null;
    if (session.sideA.socketId === socketId) return session.sideA;
    if (session.sideB.socketId === socketId) return session.sideB;
    return null;
}

function getTradeOpponentSide(session, socketId) {
    if (!session) return null;
    return session.sideA.socketId === socketId ? session.sideB : session.sideA;
}

function resetTradeConfirmations(session) {
    session.sideA.confirmed = false;
    session.sideB.confirmed = false;
}

function buildPublicOffer(side) {
    if (!side.locked) return { locked: false };
    return {
        locked: true,
        gold: side.gold || 0,
        items: (side.items || []).map(i => ({
            instanceId: i.instanceId,
            itemId: i.itemId,
            quantity: i.quantity,
        })),
        pets: (side.pets || []).map(p => ({
            petId: p.petId,
            monsterId: p.monsterId,
            petName: p.petName,
            level: p.level,
            hp: p.hp,
            mp: p.mp,
            exp: p.exp,
            bp: p.bp,
            creator_name: p.creator_name,
        })),
    };
}

function buildTradeStatePayload(session, viewerSocketId) {
    const self = getTradeSide(session, viewerSocketId);
    const opp = getTradeOpponentSide(session, viewerSocketId);
    return {
        tradeId: session.id,
        self: {
            socketId: self.socketId,
            charName: self.charName,
            locked: self.locked,
            confirmed: self.confirmed,
            gold: self.gold,
            items: self.items,
            pets: self.pets,
        },
        opponent: {
            socketId: opp.socketId,
            charName: opp.charName,
            offer: buildPublicOffer(opp),
            confirmed: opp.confirmed,
        },
        bothLocked: self.locked && opp.locked,
        bothConfirmed: self.confirmed && opp.confirmed,
    };
}

function emitTradeState(session) {
    for (const side of [session.sideA, session.sideB]) {
        io.to(side.socketId).emit('trade_state', buildTradeStatePayload(session, side.socketId));
    }
}

function unregisterTradeParticipant(side) {
    if (!side) return;
    socketTradeMap.delete(side.socketId);
    if (side.charId) charTradeMap.delete(Number(side.charId));
}

function endTradeSession(tradeId, reason, initiatorSocketId) {
    const session = tradeSessions.get(tradeId);
    if (!session) return;
    tradeSessions.delete(tradeId);
    for (const side of [session.sideA, session.sideB]) {
        unregisterTradeParticipant(side);
        io.to(side.socketId).emit('trade_cancel', {
            reason: reason || '交易已取消',
            from: initiatorSocketId || null,
        });
    }
}

async function countPlayerPets(all, ownerId) {
    const rows = await all(
        'SELECT COUNT(*) AS cnt FROM Player_Pets WHERE owner_id = ? AND COALESCE(in_bank, 0) = 0',
        [ownerId]
    );
    return Number(rows[0]?.cnt || 0);
}

function projectedPetCountAfterTrade(currentCount, givingCount, receivingCount) {
    return currentCount - (givingCount || 0) + (receivingCount || 0);
}

async function canReceiveItems(all, username, incomingItems) {
    const invRows = await all('SELECT * FROM Player_Inventory WHERE username = ?', [username]);
    const stacks = invRows
        .filter(r => Number(r.slot_id) >= 0 && Number(r.slot_id) <= 19)
        .map(r => ({ itemId: Number(r.item_id), qty: Number(r.quantity) || 1 }));
    const used = new Set(
        invRows.map(r => Number(r.slot_id)).filter(s => s >= 0 && s <= 19)
    );
    let emptyCount = 20 - used.size;

    for (const offerItem of incomingItems) {
        const itemId = Number(offerItem.itemId);
        const qty = Math.max(1, Number(offerItem.quantity) || 1);
        const meta = getItemStackMeta(itemId);
        const maxStack = meta.maxStack || 99;
        let remaining = qty;

        if (meta.stackable !== false) {
            for (const st of stacks) {
                if (st.itemId === itemId && st.qty < maxStack) {
                    const add = Math.min(remaining, maxStack - st.qty);
                    st.qty += add;
                    remaining -= add;
                    if (remaining <= 0) break;
                }
            }
            while (remaining > 0) {
                if (emptyCount <= 0) return false;
                const stackQty = Math.min(remaining, maxStack);
                stacks.push({ itemId, qty: stackQty });
                emptyCount--;
                remaining -= stackQty;
            }
        } else {
            for (let i = 0; i < qty; i++) {
                if (emptyCount <= 0) return false;
                emptyCount--;
            }
        }
    }
    return true;
}

async function validateTradeSideOffer(all, side) {
    if (!side.username || !side.charId) return '玩家資料不完整';
    if ((side.gold || 0) < 0) return '金錢數量無效';
    const goldRows = await all('SELECT gold FROM users WHERE id = ? AND username = ?', [side.charId, side.username]);
    if (!goldRows.length) return '找不到角色';
    if ((side.gold || 0) > Number(goldRows[0].gold || 0)) return '金錢不足';

    const seenInst = new Set();
    const seenPet = new Set();
    for (const item of side.items || []) {
        const instId = Number(item.instanceId);
        const qty = Math.max(1, Number(item.quantity) || 1);
        if (seenInst.has(instId)) return '物品重複';
        seenInst.add(instId);
        const rows = await all(
            'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ?',
            [instId, side.username]
        );
        if (!rows.length) return '物品不存在';
        const row = rows[0];
        const slot = Number(row.slot_id);
        if (slot < 0 || slot > 19) return '只能交易背包物品';
        const have = Number(row.quantity) || 1;
        if (qty > have) return '物品數量不足';
        item.itemId = Number(row.item_id);
        item.quantity = qty;
        if (!isItemTradable(item.itemId)) return '此物品不可交易';
    }

    for (const pet of side.pets || []) {
        const petId = Number(pet.petId);
        if (seenPet.has(petId)) return '寵物重複';
        seenPet.add(petId);
        const rows = await all(
            'SELECT * FROM Player_Pets WHERE pet_id = ? AND owner_id = ?',
            [petId, side.charId]
        );
        if (!rows.length) return '寵物不存在';
        if (Number(rows[0].is_active) === 1) return '出戰中的寵物無法交易';
        pet.monsterId = rows[0].monster_id;
        pet.petName = rows[0].pet_name;
    }
    return null;
}

async function transferTradeItem(all, run, fromUsername, toUsername, instanceId, quantity) {
    const rows = await all(
        'SELECT * FROM Player_Inventory WHERE instance_id = ? AND username = ?',
        [instanceId, fromUsername]
    );
    if (!rows.length) throw new Error('物品不存在');
    const row = rows[0];
    const slot = Number(row.slot_id);
    if (slot < 0 || slot > 19) throw new Error('物品不在背包');
    const have = Number(row.quantity) || 1;
    const qty = Math.min(Math.max(1, quantity), have);
    const itemId = Number(row.item_id);
    const meta = getItemStackMeta(itemId);

    if (meta.stackable !== false && qty < have) {
        await run('UPDATE Player_Inventory SET quantity = quantity - ? WHERE instance_id = ?', [qty, instanceId]);
        await grantShopItem(toUsername, itemId, qty, { all, run });
        return;
    }

    const newSlot = await findEmptyBagSlot(all, toUsername);
    if (newSlot == null) throw new Error('背包已滿');
    await run(
        'UPDATE Player_Inventory SET username = ?, slot_id = ? WHERE instance_id = ?',
        [toUsername, newSlot, instanceId]
    );
}

async function executeTrade(session) {
    try {
        await withTransaction(async ({ all, run }) => {
            const a = session.sideA;
            const b = session.sideB;

            const errA = await validateTradeSideOffer(all, a);
            if (errA) throw new Error(errA);
            const errB = await validateTradeSideOffer(all, b);
            if (errB) throw new Error(errB);

            const aCanReceive = await canReceiveItems(all, a.username, b.items || []);
            if (!aCanReceive) throw new Error(`${a.charName} 背包已滿，交易取消`);
            const bCanReceive = await canReceiveItems(all, b.username, a.items || []);
            if (!bCanReceive) throw new Error(`${b.charName} 背包已滿，交易取消`);

            const aPetCount = await countPlayerPets(all, a.charId);
            const bPetCount = await countPlayerPets(all, b.charId);
            const aGivingPets = a.pets?.length || 0;
            const bGivingPets = b.pets?.length || 0;
            const aAfterPets = projectedPetCountAfterTrade(aPetCount, aGivingPets, bGivingPets);
            const bAfterPets = projectedPetCountAfterTrade(bPetCount, bGivingPets, aGivingPets);
            if (aAfterPets > MAX_TRADE_PETS) {
                throw new Error(`${a.charName} 寵物欄已滿（最多 ${MAX_TRADE_PETS} 隻），交易取消`);
            }
            if (bAfterPets > MAX_TRADE_PETS) {
                throw new Error(`${b.charName} 寵物欄已滿（最多 ${MAX_TRADE_PETS} 隻），交易取消`);
            }
            if (aAfterPets < 0 || bAfterPets < 0) {
                throw new Error('寵物數量異常，交易取消');
            }

            const aGoldRows = await all('SELECT gold FROM users WHERE id = ? AND username = ?', [a.charId, a.username]);
            const bGoldRows = await all('SELECT gold FROM users WHERE id = ? AND username = ?', [b.charId, b.username]);
            if (!aGoldRows.length || !bGoldRows.length) throw new Error('找不到角色資料');
            const aGold = Number(aGoldRows[0].gold || 0);
            const bGold = Number(bGoldRows[0].gold || 0);
            if ((a.gold || 0) > aGold) throw new Error(`${a.charName} 金錢不足`);
            if ((b.gold || 0) > bGold) throw new Error(`${b.charName} 金錢不足`);
            if (aGold - (a.gold || 0) + (b.gold || 0) < 0) throw new Error(`${a.charName} 金錢不足`);
            if (bGold - (b.gold || 0) + (a.gold || 0) < 0) throw new Error(`${b.charName} 金錢不足`);

            for (const item of a.items || []) {
                await transferTradeItem(all, run, a.username, b.username, item.instanceId, item.quantity);
            }
            for (const item of b.items || []) {
                await transferTradeItem(all, run, b.username, a.username, item.instanceId, item.quantity);
            }
            for (const pet of a.pets || []) {
                await run('UPDATE Player_Pets SET owner_id = ?, is_active = 0 WHERE pet_id = ? AND owner_id = ?', [b.charId, pet.petId, a.charId]);
            }
            for (const pet of b.pets || []) {
                await run('UPDATE Player_Pets SET owner_id = ?, is_active = 0 WHERE pet_id = ? AND owner_id = ?', [a.charId, pet.petId, b.charId]);
            }
            if (a.gold || b.gold) {
                await run('UPDATE users SET gold = gold - ? + ? WHERE id = ?', [a.gold || 0, b.gold || 0, a.charId]);
                await run('UPDATE users SET gold = gold - ? + ? WHERE id = ?', [b.gold || 0, a.gold || 0, b.charId]);
            }
        });
    } catch (e) {
        endTradeSession(session.id, e.message || '交易失敗', null);
        return false;
    }

    tradeSessions.delete(session.id);
    for (const side of [session.sideA, session.sideB]) {
        unregisterTradeParticipant(side);
        io.to(side.socketId).emit('trade_complete', { message: '交易成功！' });
        if (side.charId) await broadcastPlayerUpdate(side.charId);
    }
    return true;
}

function cancelTradeBySocket(socketId, reason) {
    const tradeId = socketTradeMap.get(socketId);
    if (!tradeId) return;
    endTradeSession(tradeId, reason || '交易已取消', socketId);
}

async function enrichTradePetsFromDb(pets) {
    const result = [];
    for (const p of pets || []) {
        const rows = await dbAll('SELECT * FROM Player_Pets WHERE pet_id = ?', [p.petId]);
        if (!rows.length) continue;
        const row = rows[0];
        let bp = {};
        try { bp = typeof row.bp === 'string' ? JSON.parse(row.bp || '{}') : (row.bp || {}); } catch (_) {}
        result.push({
            petId: Number(p.petId),
            monsterId: row.monster_id,
            petName: row.pet_name,
            level: row.level,
            hp: row.hp,
            mp: row.mp,
            exp: row.exp,
            bp,
            creator_name: row.creator_name,
        });
    }
    return result;
}

function resolveTradeTargetSocket(targetId, targetCharId) {
    let targetSocket = targetId ? io.sockets.sockets.get(targetId) : null;
    if (!targetSocket && targetCharId) {
        targetSocket = findSocketByCharId(Number(targetCharId));
    }
    if (!targetSocket && targetId) {
        for (const s of io.sockets.sockets.values()) {
            if (s.id === targetId) { targetSocket = s; break; }
        }
    }
    return targetSocket;
}

function findTradeSessionByCharIds(charIdA, charIdB) {
    const a = Number(charIdA);
    const b = Number(charIdB);
    if (!a || !b) return null;
    for (const session of tradeSessions.values()) {
        const ca = Number(session.sideA.charId);
        const cb = Number(session.sideB.charId);
        if ((ca === a && cb === b) || (ca === b && cb === a)) return session;
    }
    return null;
}

function refreshTradeSessionSockets(session) {
    if (!session) return;
    const tradeId = session.id;
    socketTradeMap.delete(session.sideA.socketId);
    socketTradeMap.delete(session.sideB.socketId);

    const sockA = findSocketByCharId(session.sideA.charId);
    const sockB = findSocketByCharId(session.sideB.charId);
    if (sockA) session.sideA.socketId = sockA.id;
    if (sockB) session.sideB.socketId = sockB.id;

    for (const side of [session.sideA, session.sideB]) {
        socketTradeMap.set(side.socketId, tradeId);
        if (side.charId) charTradeMap.set(Number(side.charId), side.socketId);
    }
}

function emitTradeOpenToSocket(session, socketId) {
    io.to(socketId).emit('trade_open', {
        tradeId: session.id,
        opponentName: getTradeOpponentSide(session, socketId).charName,
        opponentSocketId: getTradeOpponentSide(session, socketId).socketId,
    });
}

async function setupTradeSideUser(side, socket) {
    const user = await resolveSocketUser(socket);
    side.charId = user.charId;
    side.username = user.username;
    side.charName = user.charName || '玩家';
    if (side.charId) charTradeMap.set(Number(side.charId), side.socketId);
}

function registerTradeHandlers(socket) {
    socket.on('trade_start', async ({ targetId, targetCharId, skipInvite }) => {
        try {
            if ((!targetId && !targetCharId) || targetId === socket.id) {
                return socket.emit('trade_error', { message: '無法與自己交易' });
            }
            if (socket.data?.isBattling) {
                return socket.emit('trade_error', { message: '戰鬥中無法交易' });
            }
            const targetSocket = resolveTradeTargetSocket(targetId, targetCharId);
            if (!targetSocket) {
                return socket.emit('trade_error', { message: '對方已離線' });
            }
            const resolvedTargetId = targetSocket.id;
            if (resolvedTargetId === socket.id) {
                return socket.emit('trade_error', { message: '無法與自己交易' });
            }
            if (targetSocket.data?.isBattling) {
                return socket.emit('trade_error', { message: '對方正在戰鬥中' });
            }

            const myUser = await resolveSocketUser(socket);
            const targetUser = await resolveSocketUser(targetSocket);
            const existing = findTradeSessionByCharIds(myUser.charId, targetUser.charId);
            if (existing) {
                refreshTradeSessionSockets(existing);
                emitTradeOpenToSocket(existing, socket.id);
                emitTradeState(existing);
                return;
            }

            if (!skipInvite) {
                const policy = await getInvitePolicyForChar(targetUser.charId, 'trade_invite');
                if (policy === 'deny') {
                    return socket.emit('trade_error', { message: '對方拒絕交易邀請' });
                }
                if (policy === 'ask') {
                    const fromName = myUser.charName || socket.data?.name || '玩家';
                    const inv = createSocialInvite({
                        type: 'trade',
                        fromSocketId: socket.id,
                        toSocketId: resolvedTargetId,
                        fromCharId: myUser.charId,
                        toCharId: targetUser.charId,
                        fromName,
                        targetId: resolvedTargetId,
                    });
                    targetSocket.emit('social_invite', {
                        inviteId: inv.inviteId,
                        type: 'trade',
                        fromName,
                        fromId: socket.id,
                        message: `${fromName} 想與你交易`,
                    });
                    return socket.emit('trade_error', { message: '已發送交易邀請，等待對方回應' });
                }
            }

            if (isSocketInTrade(socket.id)) {
                return socket.emit('trade_error', { message: '你已在交易中' });
            }
            if (isSocketInTrade(resolvedTargetId)) {
                return socket.emit('trade_error', { message: '對方正在交易中' });
            }

            const tradeId = `trade-${socket.id}-${resolvedTargetId}-${Date.now()}`;
            const session = {
                id: tradeId,
                sideA: createTradeSide(socket.id),
                sideB: createTradeSide(resolvedTargetId),
            };
            await setupTradeSideUser(session.sideA, socket);
            await setupTradeSideUser(session.sideB, targetSocket);

            if (!session.sideA.charId || !session.sideA.username || !session.sideB.charId || !session.sideB.username) {
                return socket.emit('trade_error', { message: '玩家資料不完整，請重新登入' });
            }

            tradeSessions.set(tradeId, session);
            socketTradeMap.set(socket.id, tradeId);
            socketTradeMap.set(resolvedTargetId, tradeId);

            const openPayload = (viewerId) => ({
                tradeId,
                opponentName: getTradeOpponentSide(session, viewerId).charName,
                opponentSocketId: getTradeOpponentSide(session, viewerId).socketId,
            });
            io.to(socket.id).emit('trade_open', openPayload(socket.id));
            io.to(resolvedTargetId).emit('trade_open', openPayload(resolvedTargetId));
            emitTradeState(session);
        } catch (e) {
            console.error('[trade_start]', e);
            socket.emit('trade_error', { message: '交易建立失敗' });
        }
    });

    socket.on('trade_update', async (payload) => {
        const session = getTradeSessionForSocket(socket.id);
        if (!session) return socket.emit('trade_error', { message: '交易不存在' });
        const side = getTradeSide(session, socket.id);
        if (!side || side.locked) return socket.emit('trade_error', { message: '已鎖定，請先撤回' });

        side.gold = Math.max(0, parseInt(payload?.gold, 10) || 0);
        side.items = Array.isArray(payload?.items) ? payload.items.map(i => ({
            instanceId: Number(i.instanceId),
            itemId: Number(i.itemId),
            quantity: Math.max(1, parseInt(i.quantity, 10) || 1),
        })) : [];
        side.pets = Array.isArray(payload?.pets) ? payload.pets.map(p => ({
            petId: Number(p.petId),
            monsterId: p.monsterId,
            petName: p.petName,
        })) : [];

        resetTradeConfirmations(session);
        emitTradeState(session);
    });

    socket.on('trade_lock', async () => {
        const session = getTradeSessionForSocket(socket.id);
        if (!session) return socket.emit('trade_error', { message: '交易不存在' });
        const side = getTradeSide(session, socket.id);
        if (!side || side.locked) return;

        const err = await withTransaction(async ({ all }) => validateTradeSideOffer(all, side));
        if (err) return socket.emit('trade_error', { message: err });

        side.pets = await enrichTradePetsFromDb(side.pets);
        side.locked = true;
        resetTradeConfirmations(session);
        emitTradeState(session);
    });

    socket.on('trade_unlock', () => {
        const session = getTradeSessionForSocket(socket.id);
        if (!session) return;
        const side = getTradeSide(session, socket.id);
        if (!side) return;
        side.locked = false;
        side.confirmed = false;
        resetTradeConfirmations(session);
        emitTradeState(session);
    });

    socket.on('trade_confirm', async () => {
        const session = getTradeSessionForSocket(socket.id);
        if (!session) return socket.emit('trade_error', { message: '交易不存在' });
        const side = getTradeSide(session, socket.id);
        const opp = getTradeOpponentSide(session, socket.id);
        if (!side?.locked || !opp?.locked) {
            return socket.emit('trade_error', { message: '雙方都鎖定後才能確定交易' });
        }
        side.confirmed = true;
        emitTradeState(session);
        if (session.sideA.confirmed && session.sideB.confirmed) {
            await executeTrade(session);
        }
    });

    socket.on('trade_cancel', () => {
        cancelTradeBySocket(socket.id, '交易已取消');
    });
}

io.on('connection', socket => {
    const clientId = socket.id;
    socket.data = { id: clientId };
    broadcastOnlineCount();

    const allPlayersState = {};
    io.sockets.sockets.forEach(s => { if (s.id !== clientId && s.data) allPlayersState[s.id] = s.data; });
    socket.emit('welcome', { clientId: clientId, allPlayers: allPlayersState, clientBuild: CLIENT_BUILD });

    // 亡靈系統: 新連線若是亡靈, 從 queued 移到 online
    socket.on('register_ghost', async (data) => {
        try {
            const charId = data?.char_id;
            if (!charId) return;
            const floor = await getGhostFloor(charId);
            if (floor > 0) {
                onGhostPlayerReconnect(charId, floor);
                if (socket.data) {
                    socket.data.is_ghost = 1;
                    socket.data.ghost_floor = floor;
                }
                socket.emit('ghost_status_changed', {
                    is_ghost: 1,
                    ghost_floor: floor,
                    ghost_expire_at: null,
                });
            }
        } catch (e) {
            console.error('[ghost] register_ghost error:', e.message);
        }
    });

    registerTradeHandlers(socket);

    socket.on('player_state', async (data) => {
        try {
            if (!data.state) return;
            const prevMapId = socket.data.currentMapId;
            const prevMap004Level = socket.data.map004Level;
            const charId = data.state.char_id || socket.data.char_id;

            if (charId && !socket.data.char_name) {
                // 💡 只有在快取完全空白（剛開機登入首幀）才查詢一次完整聯表狀態庫
                const fullState = await getFullPlayerState(charId);
                if (fullState) {
                    // 客戶端即時地圖／座標優先，避免 DB 舊資料覆蓋 map004 狀態
                    socket.data = { ...fullState, ...data.state, id: clientId };
                } else {
                    socket.data = { ...socket.data, ...data.state, id: clientId };
                }
            } else {
                // 💡 其餘高頻同步、每步位移等一律走純內存覆蓋，不重新刷資料庫！
                socket.data = { ...socket.data, ...data.state, id: clientId };
            }

            if (isSocketInPvp(socket.id) || isSocketInPartyBattle(socket.id)) {
                socket.data.isBattling = true;
            } else if (data.state.isBattling !== undefined) {
                socket.data.isBattling = !!data.state.isBattling;
            }
            if (data.state.isBattling) {
                socket.data.battleBubbleEmoji = data.state.battleBubbleEmoji || '⚔️';
            } else if (data.state.isBattling === false) {
                socket.data.battleBubbleEmoji = null;
            }

            if (socket.data.currentMapId !== 'map004') {
                delete socket.data.map004Level;
            } else {
                socket.data.map004Level = Number(socket.data.map004Level ?? 1);
            }

            // 亡靈系統: map003→map004 傳送時, 若玩家是亡靈, 強制傳送到死亡層數
            if (prevMapId !== socket.data.currentMapId) {
                delete socket.data.trailHistory;
                if (socket.data.currentMapId === 'map004' && prevMapId === 'map003') {
                    socket.data.lastMoveDx = 1;
                    socket.data.lastMoveDy = 0;
                    const charIdForGhost = socket.data.char_id;
                    if (charIdForGhost) {
                        const isGhost = await isPlayerGhost(charIdForGhost);
                        if (isGhost) {
                            const ghostFloor = await getGhostFloor(charIdForGhost);
                            if (ghostFloor > 0 && Number(socket.data.map004Level) !== ghostFloor) {
                                socket.data.map004Level = ghostFloor;
                                socket.data.ghost_floor = ghostFloor;
                                socket.data.is_ghost = 1;
                            }
                        }
                    }
                }
            }

            // 亡靈系統: 亡靈不能跨層移動 (只能在死亡層數)
            if (socket.data.currentMapId === 'map004' && socket.data.is_ghost) {
                const allowed = Number(socket.data.ghost_floor) || 0;
                const cur = Number(socket.data.map004Level) || 0;
                if (allowed > 0 && cur !== allowed) {
                    socket.data.map004Level = allowed;
                }
            }

            maybeNotifyPartyMapSync(socket, prevMapId, prevMap004Level);
            io.emit('player_update', { player: socket.data });
            broadcastOnlineCount();
        } catch(e) { console.error("Error in player_state handler:", e) }
    });

    socket.on('battle_status', (data) => {
        socket.data.isBattling = !!(data && data.isBattling);
        socket.data.battleBubbleEmoji = data?.isBattling ? (data.battleBubbleEmoji || '⚔️') : null;
        io.emit('player_update', { player: socket.data });
    });

    socket.on('move', (data) => {
        const prevMapId = socket.data.currentMapId;
        const prevMap004Level = socket.data.map004Level;
        socket.data = { ...socket.data, ...data.state, id: clientId };
        if (data.state?.isMoving) {
            socket.data.moveStartTime = data.state.moveStartTime ?? Date.now();
            if (data.state._moveDuration3D) socket.data._moveDuration3D = data.state._moveDuration3D;
        }
        if (socket.data.currentMapId !== 'map004') {
            delete socket.data.map004Level;
        } else {
            socket.data.map004Level = Number(socket.data.map004Level ?? 1);
        }
        // 亡靈系統: 亡靈跨層時強制留在死亡層
        if (socket.data.currentMapId === 'map004' && socket.data.is_ghost) {
            const allowed = Number(socket.data.ghost_floor) || 0;
            const cur = Number(socket.data.map004Level) || 0;
            if (allowed > 0 && cur !== allowed) {
                socket.data.map004Level = allowed;
            }
        }
        syncSocketBattlingFlag(socket);
        maybeNotifyPartyMapSync(socket, prevMapId, prevMap004Level);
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
                const petCount = await countPlayerPets((sql, params) => dbAll(sql, params), charId);
                if (petCount >= VILLAGE_CHIEF_MAX_PETS) {
                    io.to(socket.id).emit('chat_message', { player: { name: '系統' }, text: '寵物空間不足（最多 5 隻），無法獲得新寵物' });
                    return;
                }
                const result = await givePetToPlayer(charId, monsterId, creatorName);
                const message = result.success ? `你已成功獲得一隻新的寵物！(ID: ${monsterId})` : `無法獲得寵物: ${result.error}`;
                io.to(socket.id).emit('chat_message', { player: {name: "系統"}, text: message });
            } else { io.to(socket.id).emit('chat_message', { player: {name: "系統"}, text: `指令格式錯誤。` }); }
            return;
        }
        const text = String(data.text || '').slice(0, 30);
        socket.data.msg = text;
        socket.data.msgTime = Date.now();
        io.emit('chat_message', { player: { ...socket.data }, text });
        io.emit('player_update', { player: socket.data });
    });

    socket.on('party_join', async ({ targetId }) => {
        if (!targetId || targetId === socket.id) return socket.emit('party_error', { message: '無法加入自己的隊伍' });
        const targetSocket = io.sockets.sockets.get(targetId);
        if (!targetSocket) return socket.emit('party_error', { message: '對方已離線' });

        const targetCharId = targetSocket.data?.char_id;
        const policy = targetCharId ? await getInvitePolicyForChar(targetCharId, 'party_invite') : 'always';
        if (policy === 'deny') {
            return socket.emit('party_error', { message: '對方拒絕組隊邀請' });
        }
        if (policy === 'ask') {
            const fromName = socket.data?.name || socket.data?.char_name || '玩家';
            const inv = createSocialInvite({
                type: 'party',
                fromSocketId: socket.id,
                toSocketId: targetId,
                fromCharId: socket.data?.char_id,
                toCharId: targetCharId,
                fromName,
                targetId,
            });
            targetSocket.emit('social_invite', {
                inviteId: inv.inviteId,
                type: 'party',
                fromName,
                fromId: socket.id,
                message: `${fromName} 想加入你的隊伍`,
            });
            return socket.emit('party_error', { message: '已發送組隊邀請，等待對方回應' });
        }
        executePartyJoin(socket, targetId);
    });

    socket.on('social_invite_response', async ({ inviteId, accept }) => {
        const inv = pendingSocialInvites.get(inviteId);
        if (!inv) {
            return socket.emit('social_invite_result', { inviteId, accepted: false, reason: '邀請已失效' });
        }
        if (socket.id !== inv.toSocketId) {
            return socket.emit('social_invite_result', { inviteId, accepted: false, reason: '無權回應此邀請' });
        }
        clearSocialInvite(inviteId);
        if (!accept) {
            if (inv.fromSocketId) {
                io.to(inv.fromSocketId).emit('social_invite_result', {
                    inviteId,
                    type: inv.type,
                    accepted: false,
                    reason: '對方拒絕了邀請',
                });
            }
            return;
        }

        try {
            if (inv.type === 'party') {
                const fromSock = io.sockets.sockets.get(inv.fromSocketId);
                if (!fromSock) {
                    return socket.emit('social_invite_result', { inviteId, accepted: false, reason: '對方已離線' });
                }
                executePartyJoin(fromSock, inv.targetId || inv.toSocketId);
                io.to(inv.fromSocketId).emit('social_invite_result', { inviteId, type: 'party', accepted: true });
            } else if (inv.type === 'friend') {
                const result = await executeFriendAdd(inv.fromCharId, inv.toCharId);
                if (result.success) {
                    emitToCharId(inv.toCharId, 'friend_added', {
                        fromCharId: inv.fromCharId,
                        fromName: result.fromName,
                    });
                    if (inv.fromSocketId) {
                        io.to(inv.fromSocketId).emit('social_invite_result', {
                            inviteId, type: 'friend', accepted: true, message: `已與 ${result.targetName} 成為好友`,
                        });
                    }
                } else if (inv.fromSocketId) {
                    io.to(inv.fromSocketId).emit('social_invite_result', {
                        inviteId, type: 'friend', accepted: false, reason: result.message,
                    });
                }
            } else if (inv.type === 'trade') {
                const fromSock = io.sockets.sockets.get(inv.fromSocketId);
                const toSock = io.sockets.sockets.get(inv.toSocketId);
                if (!fromSock || !toSock) {
                    return io.to(inv.fromSocketId).emit('social_invite_result', {
                        inviteId, type: 'trade', accepted: false, reason: '對方已離線',
                    });
                }
                fromSock.emit('trade_invite_accepted', {
                    targetId: inv.toSocketId,
                    targetCharId: inv.toCharId,
                });
                io.to(inv.fromSocketId).emit('social_invite_result', { inviteId, type: 'trade', accepted: true });
            } else if (inv.type === 'pvp') {
                const fromSock = io.sockets.sockets.get(inv.fromSocketId);
                if (!fromSock) {
                    return socket.emit('social_invite_result', { inviteId, accepted: false, reason: '對方已離線' });
                }
                fromSock.emit('pvp_invite_accepted', { targetId: inv.targetId || inv.toSocketId });
                io.to(inv.fromSocketId).emit('social_invite_result', { inviteId, type: 'pvp', accepted: true });
            }
        } catch (e) {
            console.error('[social_invite_response]', e);
            if (inv.fromSocketId) {
                io.to(inv.fromSocketId).emit('social_invite_result', {
                    inviteId, type: inv.type, accepted: false, reason: '處理邀請失敗',
                });
            }
        }
    });

    socket.on('party_leave', () => { removePlayerFromParty(socket.id); });
    socket.on('party_disband', () => {
        const partyId = playerPartyMap.get(socket.id); if (!partyId) return;
        const party = parties.get(partyId);
        if (!party || party.leaderId !== socket.id) return socket.emit('party_error', { message: '只有隊長可以解散隊伍' });
        for (const mid of [...party.memberIds]) { playerPartyMap.delete(mid); clearPartyFlagsOnSocket(mid); io.to(mid).emit('party_update', { party: null }); }
        playerPartyMap.delete(socket.id); parties.delete(partyId); clearPartyFlagsOnSocket(socket.id); socket.emit('party_update', { party: null });
    });

    socket.on('party_encounter', async (data) => {
        const partyId = playerPartyMap.get(socket.id); if (!partyId) return socket.emit('party_error', { message: '你不在隊伍中' });
        const party = parties.get(partyId);
        if (!party || party.leaderId !== socket.id) return socket.emit('party_error', { message: '只有隊長能發起遭遇' });
        if (!data || !data.tierInfo) return socket.emit('party_error', { message: '遭遇資料不完整' });
        // 亡靈系統: 亡靈不能主動發起遇敵
        try {
            const charIdEnc = socket.data?.char_id;
            if (charIdEnc && await isPlayerGhost(charIdEnc)) {
                return socket.emit('party_error', { message: '亡靈狀態中無法遇敵' });
            }
        } catch (_) {}
        try {
            await startPartyEncounterBattle(socket, party, data.tierInfo);
        } catch (err) {
            socket.emit('party_error', { message: err.message || '遭遇失敗' });
        }
    });

    socket.on('life_dark_ritual', async (data) => {
        const partyId = playerPartyMap.get(socket.id);
        const party = partyId ? parties.get(partyId) : null;
        if (party && party.leaderId !== socket.id) {
            return socket.emit('party_error', { message: '隊伍中非隊長無法使用黑暗儀式' });
        }
        const mapId = socket.data?.currentMapId;
        if (mapId === 'map003') return socket.emit('party_error', { message: '此地圖無法使用黑暗儀式' });
        if (mapId !== 'map004') return socket.emit('party_error', { message: '僅能在隱藏迷宮使用黑暗儀式' });
        if (socket.data?.isBattling) return socket.emit('party_error', { message: '戰鬥中無法使用' });
        if (partyId && partyActiveBattles.has(partyId)) {
            return socket.emit('party_error', { message: '已有進行中的戰鬥' });
        }
        // 亡靈系統: 亡靈不能使用黑暗儀式
        try {
            const charIdDark = socket.data?.char_id;
            if (charIdDark && await isPlayerGhost(charIdDark)) {
                return socket.emit('party_error', { message: '亡靈狀態中無法使用黑暗儀式' });
            }
        } catch (_) {}
        if (!data || !data.tierInfo) return socket.emit('party_error', { message: '遭遇資料不完整' });

        const tierInfo = data.tierInfo;
        const floor = socket.data?.map004Level ?? 1;
        if (tierInfo.level != null && Number(tierInfo.level) !== Number(floor)) {
            return socket.emit('party_error', { message: '遇敵資料與目前層數不符' });
        }

        const charId = socket.data?.char_id;
        if (!charId) return socket.emit('party_error', { message: '角色資料不完整' });

        try {
            const be = await loadBattleEngine();
            const skillDb = await loadSkillDB();
            const meta = skillDb.getSkillMeta('life_dark_ritual');
            if (!meta) return socket.emit('party_error', { message: '技能資料錯誤' });

            const mpResult = await withTransaction(async ({ all, run }) => {
                const rows = await all(
                    `SELECT ps.level, ps.exp, ps.skill_id, sd.max_level, u.mp, u.max_mp
                     FROM Player_Skills ps
                     JOIN Skill_Definitions sd ON sd.skill_id = ps.skill_id
                     JOIN users u ON u.id = ps.char_id
                     WHERE ps.char_id = ? AND sd.skill_key = ?`,
                    [charId, 'life_dark_ritual']
                );
                if (rows.length === 0) return { success: false, message: '尚未學習黑暗儀式' };
                const row = rows[0];
                const mpCost = be.computeSkillMpCost(meta.baseMp, row.level, meta);
                let mp = Math.max(0, Number(row.mp ?? row.max_mp));
                if (mp < mpCost) return { success: false, message: `MP 不足，需要 ${mpCost}` };
                mp -= mpCost;
                const applied = be.applySkillExpGain(row.level, row.exp, skillDb.SKILL_EXP_PER_USE, row.max_level || skillDb.SKILL_MAX_LEVEL);
                await run('UPDATE Player_Skills SET level = ?, exp = ? WHERE char_id = ? AND skill_id = ?',
                    [applied.level, applied.exp, charId, row.skill_id]);
                await run('UPDATE users SET mp = ? WHERE id = ?', [mp, charId]);
                return { success: true, mp };
            });

            if (!mpResult.success) return socket.emit('party_error', { message: mpResult.message });

            if (party && party.leaderId === socket.id) {
                await startPartyEncounterBattle(socket, party, tierInfo);
                await broadcastPlayerUpdate(charId);
                socket.emit('life_dark_ritual_ok', { mp: mpResult.mp });
            } else {
                await broadcastPlayerUpdate(charId);
                socket.emit('life_dark_ritual_ok', { mp: mpResult.mp, tierInfo, solo: true });
            }
        } catch (err) {
            console.error('[life_dark_ritual]', err);
            socket.emit('party_error', { message: err.message || '黑暗儀式失敗' });
        }
    });

    socket.on('battle_animation_done', (data) => {
        if (!data?.battleId) return;
        const session = partyBattleSessions.get(data.battleId);
        if (!session || session.roundPhase !== 'animation') return;
        if (!(session.recipients || []).includes(socket.id)) return;
        if (data.round != null && data.round !== session.round) return;
        if (!session.animationAcks) session.animationAcks = new Set();
        session.animationAcks.add(socket.id);
        partyBattleSessions.set(data.battleId, session);
        tryOpenDecisionWindow(data.battleId);
    });

    socket.on('battle_command', (data) => {
        if (!data || !data.battleId || !data.command) return;
        const session = partyBattleSessions.get(data.battleId); if (!session) return;
        const validUnit = session.partyUnits.find(u => u.unitId === data.command.attackerId);
        if (!validUnit) return;
        if (session.isPvp) {
            if (validUnit.socketId !== socket.id) return;
        } else if (!((validUnit.unitId === 'player-main' && session.partyId === playerPartyMap.get(socket.id)) || validUnit.socketId === socket.id)) {
            return;
        }
        if (session.commands && session.commands[data.command.attackerId]) return;

        session.commands[data.command.attackerId] = data.command;
        tryFinalizeBattleCommands(session);
    });

    socket.on('pvp_start', async ({ targetId, skipInvite }) => {
        try {
            if (!targetId || targetId === socket.id) {
                return socket.emit('pvp_error', { message: '無法與自己切磋' });
            }
            if (socket.data?.isBattling) {
                return socket.emit('pvp_error', { message: '戰鬥中無法發起切磋' });
            }
            if (isSocketInTrade(socket.id)) {
                return socket.emit('pvp_error', { message: '交易中無法切磋' });
            }
            if (isSocketInPvp(socket.id)) {
                return socket.emit('pvp_error', { message: '你已在切磋中' });
            }
            if (partyActiveBattles.has(playerPartyMap.get(socket.id))) {
                return socket.emit('pvp_error', { message: '組隊戰鬥中無法切磋' });
            }

            const targetSocket = io.sockets.sockets.get(targetId);
            if (!targetSocket) {
                return socket.emit('pvp_error', { message: '對方已離線' });
            }

            if (!skipInvite) {
                const targetCharId = targetSocket.data?.char_id;
                const policy = targetCharId ? await getInvitePolicyForChar(targetCharId, 'pvp_invite') : 'ask';
                if (policy === 'deny') {
                    return socket.emit('pvp_error', { message: '對方拒絕對戰邀請' });
                }
                if (policy === 'ask') {
                    const fromName = socket.data?.name || socket.data?.char_name || '玩家';
                    const inv = createSocialInvite({
                        type: 'pvp',
                        fromSocketId: socket.id,
                        toSocketId: targetId,
                        fromCharId: socket.data?.char_id,
                        toCharId: targetCharId,
                        fromName,
                        targetId,
                    });
                    targetSocket.emit('social_invite', {
                        inviteId: inv.inviteId,
                        type: 'pvp',
                        fromName,
                        fromId: socket.id,
                        message: `${fromName} 想與你對戰`,
                    });
                    return socket.emit('pvp_error', { message: '已發送對戰邀請，等待對方回應' });
                }
            }

            const challengerPartyId = playerPartyMap.get(socket.id);
            if (challengerPartyId) {
                const party = parties.get(challengerPartyId);
                if (party && party.leaderId !== socket.id) {
                    return socket.emit('pvp_error', { message: '只有隊長可以發起切磋' });
                }
            }

            const challengerRoster = getPartyRoster(socket.id);
            const opponentRoster = getPartyRoster(targetId);

            const overlap = challengerRoster.allIds.filter(id => opponentRoster.allIds.includes(id));
            if (overlap.length > 0) {
                return socket.emit('pvp_error', { message: '無法與隊友切磋' });
            }

            const leaderMap = socket.data?.currentMapId;
            const allParticipantIds = [...new Set([...challengerRoster.allIds, ...opponentRoster.allIds])];
            for (const pid of allParticipantIds) {
                const err = validatePvpParticipant(pid, leaderMap);
                if (err) return socket.emit('pvp_error', { message: err });
            }

            const blueUnits = await buildPvpPartyUnits(challengerRoster, 'blue');
            const redUnits = await buildPvpPartyUnits(opponentRoster, 'red');
            if (blueUnits.length === 0 || redUnits.length === 0) {
                return socket.emit('pvp_error', { message: '雙方至少需有一名玩家在線' });
            }

            await enrichPartyUnitsMasteryAtk([...blueUnits, ...redUnits]);
            await enrichPartyUnitsWeaponStats([...blueUnits, ...redUnits]);

            const battleId = `pvp-${socket.id}-${targetId}-${Date.now()}`;
            const be = await loadBattleEngine();
            const units = buildTeamPvpInitialUnits(blueUnits, redUnits, be);
            const partyUnits = [...blueUnits, ...redUnits];
            const challengerSideIds = blueUnits.map(u => u.socketId);
            const opponentSideIds = redUnits.map(u => u.socketId);
            const recipients = [...challengerSideIds, ...opponentSideIds];
            const isTeamPvp = challengerRoster.allIds.length > 1 || opponentRoster.allIds.length > 1;

            const payload = {
                battleId,
                pvpBattle: true,
                partyBattle: true,
                partyLeaderId: socket.id,
                partyMembers: partyUnits,
                units,
                tierInfo: { pvpBattle: true },
            };

            const session = {
                battleId,
                isPvp: true,
                isTeamPvp,
                challengerSocketId: socket.id,
                opponentSocketId: targetId,
                challengerSideIds,
                opponentSideIds,
                recipients,
                partyUnits,
                unitState: units,
                kills: [],
                commands: {},
                skillUses: {},
                round: 1,
                timeoutId: null,
                finalizing: false,
            };
            startBattleAnimationPhase(session);
            partyBattleSessions.set(battleId, session);
            recipients.forEach(id => { pvpActiveBattles.set(id, battleId); });

            const challengerName = socket.data?.name || socket.data?.char_name || '玩家';
            const notifyName = challengerRoster.allIds.length > 1 ? `${challengerName} 的隊伍` : challengerName;
            opponentSideIds.forEach(id => {
                io.to(id).emit('pvp_notify', {
                    fromName: notifyName,
                    fromId: socket.id,
                    teamPvp: isTeamPvp,
                });
            });
            recipients.forEach(id => { io.to(id).emit('pvp_battle_start', { payload }); });
            recipients.forEach(id => { broadcastSocketBattleStatus(id, true); });
        } catch (e) {
            console.error('[pvp_start]', e);
            socket.emit('pvp_error', { message: '切磋建立失敗' });
        }
    });

    socket.on('disconnect', async () => {
        // 亡靈系統: 玩家下線若是亡靈, 移到 queued (AI托管)
        try {
            const charId = socket.data?.char_id;
            if (charId) {
                const floor = await getGhostFloor(charId);
                if (floor > 0) {
                    onGhostPlayerDisconnect(charId, floor);
                    if (socket.data) {
                        socket.data.is_ghost = 1;
                        socket.data.ghost_floor = floor;
                    }
                }
            }
        } catch (e) {
            console.error('[ghost] disconnect handler error:', e.message);
        }
        endPvpBattleOnDisconnect(clientId).catch(err => console.error('[endPvpBattleOnDisconnect]', err));
        cancelTradeBySocket(clientId, '對方已離線，交易取消');
        removePlayerFromParty(clientId);
        io.emit('player_left', { clientId: clientId });
        broadcastOnlineCount();
    });
});

async function startServer() {
    await initializeDatabase();
    await loadBattleEngine();
    await initBeKingHelpers();
    await loadGhostsFromDb();
    // 亡靈系統: 每 60 秒檢查一次到期
    setInterval(() => {
        checkExpiredGhosts().catch(err => console.error('[ghost] checkExpiredGhosts', err));
    }, 60 * 1000);
    server.listen(PORT, () => { console.log(`✅ HTTPS & Socket.io Server running on https://localhost:${PORT}`); });
}
startServer();