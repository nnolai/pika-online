/**
 * Append accessory loot drops to base monsters + floor bosses in pet/MonsterDB.js
 * Run: node scripts/append-accessory-drops.js
 * Then: node scripts/sync-monster-db.js
 */
const fs = require('fs');
const path = require('path');
const {
    buildNormalAccessoryDrops,
    buildBossAccessoryDrops,
    isAccessoryLootId,
} = require('../item/accessory_stats.js');

const dbPath = path.join(__dirname, '../pet/MonsterDB.js');
const { MonsterDB } = require('../pet/MonsterDB.js');

const normalDrops = buildNormalAccessoryDrops();
const bossDrops = buildBossAccessoryDrops();

let patched = 0;
for (const [key, mon] of Object.entries(MonsterDB)) {
    const isBoss = /^boss_\d{3}$/.test(key);
    const isBaseMonster = /^monster_\d{3}$/.test(key);
    if (!isBoss && !isBaseMonster) continue;

    if (!Array.isArray(mon.drops)) mon.drops = [];
    // Remove previous accessory loot entries then append fresh
    mon.drops = mon.drops.filter((d) => !isAccessoryLootId(d.itemId));
    const extra = isBoss ? bossDrops : normalDrops;
    mon.drops.push(...extra.map((d) => ({ ...d })));
    patched++;
}

const content = `// pika-online/pet/MonsterDB.js
// 唯一怪物資料來源（Node CommonJS；browser 經 MonsterDB.mjs 載入）
// Variant rows: node scripts/generate-monster-variants.js
// Accessory drops: node scripts/append-accessory-drops.js

${fs.readFileSync(dbPath, 'utf8').match(/^[\s\S]*?^const MonsterDB = /m)?.[0] || 'const MonsterDB = '}
${JSON.stringify(MonsterDB, null, 2)};

module.exports = { MonsterDB };
`;

// Safer rewrite: keep header comments from original file
const original = fs.readFileSync(dbPath, 'utf8');
const headerMatch = original.match(/^([\s\S]*?)const MonsterDB = /);
const header = headerMatch ? headerMatch[1] : '// pet/MonsterDB.js\n\n';
const out = `${header}const MonsterDB = ${JSON.stringify(MonsterDB, null, 2)};\n\nmodule.exports = { MonsterDB };\n`;
fs.writeFileSync(dbPath, out, 'utf8');
console.log(`Patched accessory drops on ${patched} base monsters/bosses (${normalDrops.length} normal entries, ${bossDrops.length} boss entries).`);
