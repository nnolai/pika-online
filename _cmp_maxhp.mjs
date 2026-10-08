// 用 Godot 匯出嘅真實 input，計 server 端 maxHp，同 client 對比
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { buildPetCombatFromPet } from './battle/BattleEngine.js';

const require = createRequire(import.meta.url);
const { getSkillMeta } = require('./skill/skill_database.cjs');

const path = 'C:/Users/mo/AppData/Roaming/Godot/app_userdata/molai-online-3d/_pet_inputs.json';
const rows = JSON.parse(readFileSync(path, 'utf8'));

let mismatch = 0;
for (const r of rows) {
    const pet = {
        level: r.level,
        rebirth_bp: r.rebirth_bp,
        bp: r.bp,
        ai_commands: r.ai_commands,
        scale: r.scale,
    };
    const pack = buildPetCombatFromPet(pet, getSkillMeta);
    const sHp = pack.stats.hp;
    const sMp = pack.stats.mp;
    const hpDiff = sHp - r.client_max_hp;
    const mpDiff = sMp - r.client_max_mp;
    const bad = hpDiff !== 0 || mpDiff !== 0;
    if (bad) mismatch++;
    console.log(
        `${bad ? 'MISMATCH' : '  match  '} ${String(r.name).padEnd(22)} lv${String(r.level).padStart(2)} sc=${r.scale.toFixed(2)}` +
        `  client=${String(r.client_max_hp).padStart(5)}/${String(r.client_max_mp).padStart(4)}` +
        `  server=${String(sHp).padStart(5)}/${String(sMp).padStart(4)}` +
        `  diff=${hpDiff}/${mpDiff}`
    );
}
console.log(`\ntotal=${rows.length} mismatch=${mismatch}`);
