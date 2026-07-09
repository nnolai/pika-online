const fs = require('fs');
const path = require('path');
const h = fs.readFileSync(path.join(__dirname, 'game_play.html'), 'utf8');
const cn = fs.readFileSync(path.join(__dirname, '..', 'game_play.html'), 'utf8');

const checks = [
  ['base href script', /indexOf\('\/English\/'\)/.test(h)],
  ['English/content.js', h.includes('src="English/content.js"')],
  ['English/lang.js', h.includes('src="English/lang.js"')],
  ['style.css from root', h.includes('href="style.css"')],
  ['favicon from root', h.includes('href="favicon.ico"')],
  ['English/patch.js boot', h.includes("['script', 'English/patch.js']")],
  ['no ../style.css link', !h.includes('href="../style.css"')],
  ['no bare content.js', !h.includes('src="content.js"')],
  ['Chinese game_play untouched', !cn.includes("indexOf('/English/')")],
];

let failed = 0;
for (const [name, ok] of checks) {
  console.log((ok ? 'OK' : 'FAIL') + ' ' + name);
  if (!ok) failed++;
}

// Simulate base resolution for NAS URL
const pathname = '/molai-online/English/game_play.html';
const i = pathname.indexOf('/English/');
const root = i >= 0 ? pathname.slice(0, i) : pathname.replace(/\/game_play\.html$/, '');
const base = root + '/';
const resolve = (rel) => base + rel.replace(/^\//, '');
const assetChecks = [
  ['map006.webp', resolve('map006.webp'), '/molai-online/map006.webp'],
  ['character/player_model01.webp', resolve('character/player_model01.webp'), '/molai-online/character/player_model01.webp'],
  ['model/player_idle.png', resolve('model/player_idle.png'), '/molai-online/model/player_idle.png'],
  ['shop/weapon_shop.webp', resolve('shop/weapon_shop.webp'), '/molai-online/shop/weapon_shop.webp'],
  ['English/patch.js', resolve('English/patch.js'), '/molai-online/English/patch.js'],
];
for (const [name, actual, expected] of assetChecks) {
  const ok = actual === expected;
  console.log((ok ? 'OK' : 'FAIL') + ' resolves ' + name + ' -> ' + actual);
  if (!ok) failed++;
}

process.exit(failed ? 1 : 0);
