// 驗證：client 送空 bp {} 時，捉寵寫入路徑 vs 讀取路徑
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
console.log('=== A) client 送空 bp {} ===');
console.log('monster        lvl | capture-hp  read/heal-hp  diff');
for (const mk of keys) {
    for (const level of [1, 11]) {
        // server: isUsablePetBp({}) false → 用 petBpFromMonster(monsterId) 做 fallbackBp
        const fallbackBp = petBpFromMonster(mk);
        const atCapture = calcPetMaxStats({ level, bp: fallbackBp, ai_commands: [], scale: 1.0 });
        // 寫落 DB 嘅 bp 就係 fallbackBp；讀取時 monster_id 存在 → 正常
        const onRead = calcPetMaxStats({
            level, monster_id: mk,
            bp: JSON.stringify(fallbackBp), ai_commands: JSON.stringify([]), scale: '1.00',
        });
        console.log(`${mk} ${String(level).padStart(3)} | ${String(atCapture.maxHp).padStart(10)} ${String(onRead.maxHp).padStart(12)}  ${atCapture.maxHp - onRead.maxHp}`);
    }
}

console.log('\n=== B) monster template BP 本身就低到 -5 後全 0 ===');
const lowBp = keys.filter((k) => !isUsablePetBp(petBpFromMonster(k)));
console.log('usable after -5:', lowBp.length ? lowBp.join(', ') : '(全部 usable)');
for (const mk of lowBp) {
    const bp = petBpFromMonster(mk);
    const atCapture = calcPetMaxStats({ level: 1, bp, ai_commands: [], scale: 1.0 });
    const onRead = calcPetMaxStats({ level: 1, monster_id: mk, bp: JSON.stringify(bp), ai_commands: '[]', scale: '1.00' });
    console.log(`${mk} bp=${JSON.stringify(bp)} capture=${atCapture.maxHp} read=${onRead.maxHp} diff=${atCapture.maxHp - onRead.maxHp}`);
}
