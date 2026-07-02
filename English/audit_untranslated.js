/**
 * English/audit_untranslated.js — list Chinese strings missing from PIKA_EN.byZh
 * Run: node English/audit_untranslated.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const contentPath = path.join(__dirname, 'content.js');

function loadByZh() {
    const raw = fs.readFileSync(contentPath, 'utf8');
    const m = raw.match(/window\.PIKA_EN\s*=\s*(\{[\s\S]*\});\s*$/);
    if (!m) throw new Error('PIKA_EN not found');
    const data = eval('(' + m[1] + ')');
    return data.byZh || {};
}

function hasZh(s) {
    return /[\u4e00-\u9fff]/.test(s);
}

function collectFromFile(filePath) {
    const text = fs.readFileSync(filePath, 'utf8');
    const found = new Set();
    const re = /['"`]([^'"`]*[\u4e00-\u9fff][^'"`]*)['"`]/g;
    let m;
    while ((m = re.exec(text)) !== null) {
        const s = m[1].trim();
        if (s.length > 0 && s.length < 120) found.add(s);
    }
    return found;
}

function main() {
    const byZh = loadByZh();
    const missing = new Map();

    function check(label, str) {
        if (!hasZh(str)) return;
        if (byZh[str] && byZh[str] !== str) return;
        if (!missing.has(str)) missing.set(str, new Set());
        missing.get(str).add(label);
    }

    const { MonsterDB } = require(path.join(root, 'pet/MonsterDB.js'));
    for (const m of Object.values(MonsterDB)) {
        check('MonsterDB.name', m.name);
        check('MonsterDB.race', m.race);
    }

    const config = fs.readFileSync(path.join(root, 'modules/config.js'), 'utf8');
    const npcRe = /id:\s*"([^"]+)"[\s\S]*?lines:\s*\[([\s\S]*?)\]/g;
    let nm;
    while ((nm = npcRe.exec(config)) !== null) {
        check('NPC.id', nm[1]);
        const lineRe = /"([^"]+)"/g;
        let lm;
        while ((lm = lineRe.exec(nm[2])) !== null) check('NPC.line', lm[1]);
    }

    const guardPath = path.join(root, 'modules/guard_quest.js');
    for (const s of collectFromFile(guardPath)) check('guard_quest', s);

    const shopDir = path.join(root, 'shop');
    for (const f of fs.readdirSync(shopDir)) {
        if (!f.endsWith('.js')) continue;
        for (const s of collectFromFile(path.join(shopDir, f))) check('shop/' + f, s);
    }

    for (const s of collectFromFile(path.join(root, 'battle/main.js'))) check('battle/main.js', s);
    for (const s of collectFromFile(path.join(root, 'modules/rendering.js'))) check('rendering.js', s);

    const { SKILL_CATALOG } = require(path.join(root, 'skill/skill_database.cjs'));
    for (const sk of Object.values(SKILL_CATALOG)) {
        check('skill.name', sk.name);
    }

    const lines = [];
    lines.push('# Untranslated strings (missing or same in byZh)\n');
    lines.push('Total missing: ' + missing.size + '\n');
    const sorted = [...missing.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    for (const [str, sources] of sorted) {
        lines.push('- [' + [...sources].join(', ') + '] ' + str);
    }

    const reportPath = path.join(__dirname, '_audit_report.txt');
    fs.writeFileSync(reportPath, lines.join('\n'), 'utf8');
    console.log('Missing:', missing.size);
    console.log('Report:', reportPath);
    if (missing.size > 0 && missing.size <= 30) {
        sorted.forEach(([s]) => console.log(' ', s));
    }
}

main();
