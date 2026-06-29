const fs = require('fs');
const path = require('path');
const { MonsterDB } = require('../pet/MonsterDB.js');

const outPath = path.join(__dirname, '../battle/MonsterDB.js');
const content = `// Auto-sync from pet/MonsterDB.js (browser ESM)
// Regenerate: node scripts/sync-monster-db.js
export const MonsterDB = ${JSON.stringify(MonsterDB, null, 2)};
`;

fs.writeFileSync(outPath, content, 'utf8');
const dropCount = Object.values(MonsterDB).filter((m) => m.drops?.length).length;
console.log(`Synced ${Object.keys(MonsterDB).length} monsters (${dropCount} with drops) -> battle/MonsterDB.js`);
