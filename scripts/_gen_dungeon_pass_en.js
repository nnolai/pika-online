let items = '';
let glossary = '';
for (let floor = 15; floor <= 95; floor += 5) {
    const id = 7 + floor / 5;
    const zhName = '地下城' + floor + '層通行証';
    const zhDesc = '通關地下城第' + floor + '層的証明。使用後可傳送至隱藏迷宮第' + (floor + 1) + '層。可賣出，收購價 100G。不可與其他玩家交易。';
    const enName = 'Dungeon ' + floor + 'F Pass';
    const enDesc = 'Proof of clearing dungeon floor ' + floor + '. Teleports to hidden maze floor ' + (floor + 1) + '. Sells for 100G. Not tradable.';
    items += '    "' + id + '": {\n      "from": "' + zhName + '",\n      "name": "' + enName + '",\n      "descFrom": "' + zhDesc + '",\n      "description": "' + enDesc + '"\n    },\n';
    glossary += '    "' + zhName + '": "' + enName + '",\n    "' + zhDesc + '": "' + enDesc + '",\n';
}
console.log('===ITEMS===');
console.log(items);
console.log('===GLOSSARY===');
console.log(glossary);
