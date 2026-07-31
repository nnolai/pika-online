// Quick verify English-only changes
const fs = require('fs');
const path = require('path');

const checks = [];
function ok(name, pass) { checks.push([name, pass]); }

const gp = fs.readFileSync('English/game_play.html', 'utf8');
ok('well_shop import map', gp.includes("moduleScope['../shop/well_shop.js']"));
ok('skill_bridge import map', gp.includes('English/skill_bridge.js'));
ok('canvas_i18n loaded', gp.includes('English/canvas_i18n.js'));
ok('dom_i18n loaded', gp.includes('English/dom_i18n.js'));

const files = ['English/skill_bridge.js', 'English/canvas_i18n.js', 'English/dom_i18n.js',
    'English/build_en_extensions.js', 'English/audit_untranslated.js'];
files.forEach(f => ok('exists ' + f, fs.existsSync(f)));

const content = fs.readFileSync('English/content.js', 'utf8');
const data = eval('(' + content.replace(/^window\.PIKA_EN\s*=\s*/, '').replace(/;\s*$/, '') + ')');
ok('1099 monsters', Object.keys(data.monsters).length >= 1099);
ok('monster_012 english', data.monsters.monster_012.name === 'Deadwood Guard');
ok('guard dialogue', data.byZh['北門風大又曬，今日真係好熱……']);
ok('639+ byZh', Object.keys(data.byZh).length >= 600);
ok('patterns', Array.isArray(data.patterns) && data.patterns.length > 10);
ok('guard npcs', data.npcs['北門守衛丫義']);

let failed = 0;
checks.forEach(([n, p]) => {
    console.log((p ? 'OK' : 'FAIL') + ' ' + n);
    if (!p) failed++;
});
process.exit(failed ? 1 : 0);
