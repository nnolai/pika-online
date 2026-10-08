// 唯讀診斷：查 MariaDB 入面 Player_Pets 嘅 hp / mp，同 server 實算上限比對。
// 唔會寫入任何嘢。
import mysql from 'mysql2/promise';
import { createRequire } from 'node:module';
import { buildPetCombatFromPet } from './battle/BattleEngine.js';

const require = createRequire(import.meta.url);
const { getSkillMeta } = require('./skill/skill_database.cjs');

const conn = await mysql.createConnection({
    host: '10.0.3.1', user: 'root', password: 'lai4lai5',
    database: 'molai_game', port: 3307,
});

const [rows] = await conn.query(
    'SELECT pet_id, owner_id, monster_id, pet_name, level, hp, mp, bp, ai_commands, scale, rebirth_bp FROM Player_Pets'
);
console.log('total pets in DB =', rows.length, '\n');

const parse = (v, d) => { try { return typeof v === 'string' ? JSON.parse(v) : (v ?? d); } catch { return d; } };
let bad = 0;
for (const r of rows) {
    const pet = {
        level: Number(r.level) || 1,
        rebirth_bp: Number(r.rebirth_bp) || 0,
        bp: parse(r.bp, { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 }),
        ai_commands: parse(r.ai_commands, []),
        scale: Number(r.scale) || 1,
    };
    const pack = buildPetCombatFromPet(pet, getSkillMeta);
    const sHp = pack.stats.hp, sMp = pack.stats.mp;
    const dHp = Number(r.hp) - sHp, dMp = Number(r.mp) - sMp;
    const isBad = dHp < 0 || dMp < 0;
    if (isBad) bad++;
    console.log(
        `${isBad ? 'BAD ' : 'ok  '} #${String(r.pet_id).padStart(6)} owner=${String(r.owner_id).padStart(5)}` +
        ` ${String(r.pet_name).padEnd(20)} lv${String(r.level).padStart(2)} sc=${(Number(r.scale) || 1).toFixed(2)}` +
        `  db hp=${String(r.hp).padStart(5)}/${String(sHp).padStart(5)}` +
        `  mp=${String(r.mp).padStart(4)}/${String(sMp).padStart(4)}` +
        (isBad ? `  ❌ 差 ${dHp}/${dMp}` : '')
    );
}
console.log(`\n需要修復 = ${bad} / ${rows.length}`);
await conn.end();
