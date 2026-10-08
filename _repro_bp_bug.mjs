// 驗證 bug 鏈：bp = {} 令 server 計出錯嘅 maxHp
import { createRequire } from 'node:module';
import { buildPetCombatFromPet } from './battle/BattleEngine.js';
const require = createRequire(import.meta.url);
const { getSkillMeta } = require('./skill/skill_database.cjs');

// server.js parseJsonField 嘅行為
function parseJsonField(value, fallback = {}) {
    if (value == null || value === '') return fallback;
    if (typeof value === 'object') return value;   // ← {} 直接 return，唔會 fallback
    try { return JSON.parse(value); } catch { return fallback; }
}

// battle.gd 送出嘅 payload：bp = {}
const enemyUnit = { bp: {}, level: 16, scale: 1.9 };
const bpJson = enemyUnit?.bp && typeof enemyUnit.bp === 'object' ? enemyUnit.bp : { vit: 10, str: 10, tgh: 10, agi: 10, mag: 8 };
console.log('1) server 收到 bp={} → 採用 bpJson =', JSON.stringify(bpJson));
console.log('   (fallbackBp 完全冇用上，因為 {} 係 truthy)\n');

const stored = { level: 16, ai_commands: [], scale: 1.9, bp: JSON.stringify(bpJson) };
const normalized = { ...stored, bp: parseJsonField(JSON.parse(stored.bp), { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 }) };
console.log('2) calcPetMaxStats 讀到 bp =', JSON.stringify(normalized.bp));
const pack = buildPetCombatFromPet(normalized, getSkillMeta);
console.log('   server maxHp =', pack.stats.hp, ' maxMp =', pack.stats.mp, '\n');

// Godot client ensure_pet_fields 會把 {} 補成 {10,10,10,10,8}
const clientBp = { vit: 10, str: 10, tgh: 10, agi: 10, mag: 8 };
const clientPack = buildPetCombatFromPet({ level: 16, ai_commands: [], scale: 1.9, bp: clientBp }, getSkillMeta);
console.log('3) Godot client ensure_pet_fields 把 {} 補成', JSON.stringify(clientBp));
console.log('   client maxHp =', clientPack.stats.hp, ' maxMp =', clientPack.stats.mp, '\n');

console.log('=> 差異 hp =', clientPack.stats.hp - pack.stats.hp, ' → 醫完都補唔到，永久卡住');
