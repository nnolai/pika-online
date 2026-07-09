/**
 * Generate monster_001_01 … monster_056_18 variant entries in pet/MonsterDB.js
 * Run: node scripts/generate-monster-variants.js
 * Then: node scripts/sync-monster-db.js
 */

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(ROOT, 'pet', 'MonsterDB.js');
const CONFIG_PATH = path.join(ROOT, 'battle', 'monster_variant_config.js');

const VARIANT_KEY_RE = /^monster_\d{3}_\d{2}$/;
const BASE_FAMILY_RE = /^monster_(\d{3})$/;

function isBaseFamilyKey(key) {
    const m = key.match(BASE_FAMILY_RE);
    if (!m) return false;
    const n = parseInt(m[1], 10);
    return n >= 1 && n <= 56;
}

function serializeMonsterDb(monsterDb) {
    const body = JSON.stringify(monsterDb, null, 2);
    return `// pika-online/pet/MonsterDB.js
// 唯一怪物資料來源（Node CommonJS；browser 經 MonsterDB.mjs 載入）
// Variant rows: node scripts/generate-monster-variants.js

const GOBLIN_COMBAT_TRAIT = {
  actionWeights: [
    { type: 'skill', skillKey: 'ml_v2_combo', level: 1, weight: 0.20 },
    { type: 'attack', weight: 0.30 },
    { type: 'defense', weight: 0.30 },
    { type: 'skip', weight: 0.20 },
  ],
};

const MonsterDB = ${body};

module.exports = { MonsterDB };
`;
}

async function main() {
    const { buildVariantMonsterEntry, VARIANT_SLOTS } = await import(pathToFileURL(CONFIG_PATH).href);

    delete require.cache[require.resolve(DB_PATH)];
    const { MonsterDB } = require(DB_PATH);

    const cleaned = {};
    for (const [key, entry] of Object.entries(MonsterDB)) {
        if (VARIANT_KEY_RE.test(key)) continue;
        cleaned[key] = entry;
    }

    let variantCount = 0;
    for (const key of Object.keys(cleaned).sort()) {
        if (!isBaseFamilyKey(key)) continue;
        const base = cleaned[key];
        for (const slot of VARIANT_SLOTS) {
            const built = buildVariantMonsterEntry(key, base, slot.suffix);
            if (!built) continue;
            cleaned[built.key] = built.entry;
            variantCount++;
        }
    }

    fs.writeFileSync(DB_PATH, serializeMonsterDb(cleaned), 'utf8');

    const baseCount = Object.keys(cleaned).filter((k) => isBaseFamilyKey(k)).length;
    const total = Object.keys(cleaned).length;
    console.log(`Generated ${variantCount} variants for ${baseCount} base pets (${total} total entries)`);

    const { execSync } = require('child_process');
    execSync('node scripts/sync-monster-db.js', { cwd: ROOT, stdio: 'inherit' });
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
