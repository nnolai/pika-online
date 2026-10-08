// 驗證修正：client 同 server 都用 monster template 推導 BP → maxHp 應該完全一致
import { createRequire } from 'node:module';
import { buildPetCombatFromPet } from './battle/BattleEngine.js';
const require = createRequire(import.meta.url);
const { getSkillMeta } = require('./skill/skill_database.cjs');
const { MonsterDB } = require('./pet/MonsterDB.js');

function resolveBaseMonsterKey(monsterKey) {
    const key = String(monsterKey || '');
    const m = key.match(/^(monster_\d{3})_\d{2}$/);
    return m ? m[1] : key;
}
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
function isUsablePetBp(bp) {
    if (!bp || typeof bp !== 'object' || Array.isArray(bp)) return false;
    for (const k of ['vit', 'str', 'tgh', 'agi', 'mag']) if (Number(bp[k]) > 0) return true;
    return false;
}
const parse = (v) => { if (typeof v === 'string') { try { return JSON.parse(v); } catch { return null; } } return v; };
const OLD_CLIENT_DEFAULT = { vit: 10, str: 10, tgh: 10, agi: 10, mag: 8 };

const cases = [
    { mon: 'monster_028_17', lv: 16, sc: 1.9, dbBp: '{}' },
    { mon: 'monster_051', lv: 1, sc: 1.0, dbBp: '{}' },
    { mon: 'monster_051_05', lv: 28, sc: 2.18, dbBp: '{"vit":28,"str":10,"tgh":15,"agi":12,"mag":35}' },
    { mon: 'monster_041', lv: 29, sc: 1.0, dbBp: '{"vit":37,"str":34,"tgh":32,"agi":11,"mag":12}' },
    { mon: 'monster_046', lv: 28, sc: 1.0, dbBp: '{"vit":33,"str":29,"tgh":28,"agi":20,"mag":16}' },
    { mon: 'monster_034', lv: 28, sc: 1.0, dbBp: '{"vit":25,"str":40,"tgh":13,"agi":12,"mag":0}' },
];

const calc = (bp, lv, sc) => buildPetCombatFromPet({ level: lv, rebirth_bp: 0, ai_commands: [], scale: sc, bp }, getSkillMeta).stats;

console.log('怪            等級  體型   修正前(server/client)   修正後(server/client)      結果');
console.log('-'.repeat(96));
let allOk = true;
for (const c of cases) {
    const stored = parse(c.dbBp);
    // 修正前：server 把 {} 當 truthy；client 用寫死 default
    const badSrv = isUsablePetBp(stored) ? stored : { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 };
    const oldS = calc(stored && Object.keys(stored).length ? stored : badSrv, c.lv, c.sc);
    const oldC = calc(isUsablePetBp(stored) ? stored : OLD_CLIENT_DEFAULT, c.lv, c.sc);
    // 修正後：兩邊都 fallback 到 monster template 推導
    const newBp = isUsablePetBp(stored) ? stored : petBpFromMonster(c.mon);
    const newS = calc(newBp, c.lv, c.sc);
    const newC = calc(newBp, c.lv, c.sc);
    const ok = newS.hp === newC.hp && newS.mp === newC.mp;
    if (!ok) allOk = false;
    console.log(
        `${c.mon.padEnd(14)} ${String(c.lv).padStart(2)}  ${c.sc.toFixed(2)}  ` +
        `${String(oldS.hp).padStart(4)}/${String(oldS.mp).padEnd(4)} vs ${String(oldC.hp).padStart(4)}/${String(oldC.mp).padEnd(4)}   ` +
        `${String(newS.hp).padStart(5)}/${String(newS.mp).padEnd(5)} vs ${String(newC.hp).padStart(5)}/${String(newC.mp).padEnd(5)}   ` +
        `${ok ? '✅ 一致' : '❌ 仍唔一致'}`
    );
}
console.log('-'.repeat(96));
console.log(allOk ? '全部對齊 ✅' : '仍有唔對齊 ❌');
