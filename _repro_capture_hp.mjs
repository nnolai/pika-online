// 驗證假設：捉寵寫 hp 用嘅 input（無 monster_id）同 /get-pets、/hospital-heal
// 用嘅 DB row（有 monster_id）會唔會計出唔同 maxHp。
import { createRequire } from 'node:module';
import { buildPetCombatFromPet } from './battle/BattleEngine.js';

const require = createRequire(import.meta.url);
const { MonsterDB } = require('./pet/MonsterDB.js');
const { getSkillMeta } = require('./skill/skill_database.cjs');

const parseJsonField = (v, fb) => {
    if (v == null || v === '') return fb;
    if (typeof v === 'object') return v;
    try { return JSON.parse(v); } catch { return fb; }
};
const isUsablePetBp = (bp) => {
    if (!bp || typeof bp !== 'object' || Array.isArray(bp)) return false;
    for (const k of ['vit', 'str', 'tgh', 'agi', 'mag']) if (Number(bp[k]) > 0) return true;
    return false;
};
const petBpFromMonster = (key) => {
    const t = MonsterDB[key];
    const g = (t && t.bp) || {};
    return {
        vit: Math.max(0, Number(g.v || 0) - 5),
        str: Math.max(0, Number(g.s || 0) - 5),
        tgh: Math.max(0, Number(g.t || 0) - 5),
        agi: Math.max(0, Number(g.q || 0) - 5),
        mag: Math.max(0, Number(g.m || 0) - 5),
    };
};
const normalizePetRowForMaxStats = (petRow) => {
    const storedBp = parseJsonField(petRow.bp, null);
    return {
        ...petRow,
        level: petRow.level || 1,
        bp: isUsablePetBp(storedBp) ? storedBp : petBpFromMonster(petRow.monster_id),
        ai_commands: parseJsonField(petRow.ai_commands, []),
    };
};
const calcPetMaxStats = (petRow) => {
    const pet = normalizePetRowForMaxStats(petRow);
    const pack = buildPetCombatFromPet(pet, getSkillMeta);
    return { maxHp: pack.stats.hp, maxMp: pack.stats.mp };
};

const keys = ['monster_001', 'monster_002', 'monster_016', 'monster_041', 'monster_046', 'monster_051'];
console.log('monster        lvl scale | capture-hp  read/heal-hp   client-sent bp');
for (const mk of keys) {
    for (const level of [1, 11]) {
        for (const scale of [1.0, 1.35]) {
            const bpJson = petBpFromMonster(mk);
            // --- 捉寵寫入路徑（server.js giveCapturedPetToPlayerTx）---
            const atCapture = calcPetMaxStats({ level, bp: bpJson, ai_commands: [], scale });
            // --- /get-pets + /hospital-heal 讀取路徑（DB row，有 monster_id）---
            const onRead = calcPetMaxStats({
                level,
                monster_id: mk,
                bp: JSON.stringify(bpJson),
                ai_commands: JSON.stringify([]),
                scale: scale.toFixed(2),   // DECIMAL(3,2) → mysql2 出 string
            });
            const flag = atCapture.maxHp === onRead.maxHp ? '' : '  <<< MISMATCH';
            console.log(
                `${mk} ${String(level).padStart(3)} ${scale.toFixed(2)} |` +
                ` ${String(atCapture.maxHp).padStart(10)} ${String(onRead.maxHp).padStart(12)}` +
                `   ${JSON.stringify(bpJson)}${flag}`
            );
        }
    }
}
