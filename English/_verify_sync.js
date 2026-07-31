const fs = require('fs');
const { MonsterDB } = require('../pet/MonsterDB.js');

const content = fs.readFileSync('English/content.js', 'utf8');
const data = eval('(' + content.replace(/^window\.PIKA_EN\s*=\s*/, '').replace(/;\s*$/, '') + ')');

const itemJs = fs.readFileSync('item/item_database.js', 'utf8');
const items = eval('(' + itemJs.match(/window\.ITEM_DATABASE\s*=\s*(\{[\s\S]*?\n\});/)[1] + ')');

let fail = 0;
function ok(name, pass, detail) {
    console.log((pass ? 'OK' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
    if (!pass) fail++;
}

ok('all items present', Object.keys(items).every((id) => data.items[id]),
    'zh=' + Object.keys(items).length + ' en=' + Object.keys(data.items).length);
ok('all monsters present', Object.keys(MonsterDB).length === Object.keys(data.monsters).length,
    String(Object.keys(data.monsters).length));

const zhItemNames = Object.values(data.items).filter((it) => /[\u4e00-\u9fff]/.test(it.name));
ok('item names english', zhItemNames.length === 0, 'still zh: ' + zhItemNames.slice(0, 8).map((x) => x.name).join(', '));

const zhMon = Object.values(data.monsters).filter((m) => /[\u4e00-\u9fff]/.test(m.name));
ok('monster names english', zhMon.length === 0, 'still zh count=' + zhMon.length + ' sample=' + zhMon.slice(0, 5).map((m) => m.name).join(', '));

const samples = {
    '27': 'Junk Starter Sword',
    '31': 'Novice Ring',
    '34': 'Seal Orb Lv1',
    '321': 'Mottled Hide LV1',
    '451': 'Apprentice Cloth LV1',
    '800': 'Skill Slot Scroll',
    '805': 'Pet Growth Serum',
};
for (const [id, expect] of Object.entries(samples)) {
    ok('item ' + id, data.items[id] && data.items[id].name === expect, data.items[id] && data.items[id].name);
}

ok('tutorial welcome', data.byZh['歡迎嚟到摩拉村！'] === 'Welcome to Molai Village!');
ok('craft string', !!data.byZh['背包素材（拖入上方槽位）']);
ok('consign string', !!data.byZh['🏪 玩家自由買賣']);
ok('variant monster', data.monsters.monster_012_01
    ? !/[\u4e00-\u9fff]/.test(data.monsters.monster_012_01.name)
    : Object.values(data.monsters).some((m) => /V1 Earth/.test(m.name)));

const gp = fs.readFileSync('English/game_play.html', 'utf8');
ok('craft_ui boot', gp.includes('function/craft_ui.js'));
ok('pet_consign shop', gp.includes('pet_consign.js'));
ok('consign_shared shop', gp.includes('consign_shared.js'));

console.log(fail ? ('\nFAILED ' + fail) : '\nALL OK');
process.exit(fail ? 1 : 0);
