const swords = { names: ['見習直劍','鍛鐵長劍','精鋼闊劍','白銀騎士劍','蒼狼銀刃','龍紋寬劍','焰紋聖劍','星河斬劍','蒼天誓劍','天選神劍'], icons: [141,142,140,92,84,85,86,88,87,112], atk: [[20,30],[40,50],[50,70],[60,90],[70,110],[80,130],[90,150],[100,170],[110,190],[120,210]], hit: [[1,5],[4,10],[6,15],[8,20],[10,25],[12,30],[14,35],[16,40],[18,45],[20,50]] };
const axes = { names: ['野營手斧','雙刃戰斧','碎骨巨斧','嗜血狂斧','雷霆裂斧','熔岩斷岳斧','暴風斬斧','修羅滅斧','魔王碎天斧','終焉破滅斧'], icons: [61,59,52,64,369,206,118,205,90,372], atk: [[25,35],[45,60],[65,85],[85,110],[105,135],[125,160],[145,185],[165,210],[185,235],[205,260]], crit: [[1,5],[4,10],[6,15],[8,20],[10,25],[12,30],[14,35],[16,40],[18,45],[20,50]] };
const spears = { names: ['木柄短槍','鐵尖長槍','衝鋒騎槍','龍鱗刺槍','銀月長槍','烈焰戰矛','雷霆穿雲槍','蒼龍破陣槍','聖徽鎮魔槍','滅魔神槍'], icons: [61,119,204,117,60,116,115,114,177,176], atk: [[20,30],[45,60],[65,80],[85,100],[105,120],[125,140],[145,160],[165,180],[185,200],[205,220]], ctr: [[1,5],[4,10],[6,15],[8,20],[10,25],[12,30],[14,35],[16,40],[18,45],[20,50]] };
const bows = { names: ['獵戶短弓','榆木長弓','複合獵弓','風行靈弓','銀弦獵弓','蒼鷹破空弓','月影無聲弓','星落穿雲弓','天狼逐風弓','神弓・破曉'], icons: [149,120,146,145,147,375,376,377,378,379], atk: [[10,20],[30,50],[40,70],[50,90],[60,110],[70,130],[80,150],[90,170],[100,190],[110,210]], agi: [[1,10],[10,20],[20,30],[30,40],[40,50],[50,60],[60,70],[70,80],[80,90],[90,100]] };
const mastery = { sword: 'life_sword_mastery', axe: 'life_axe_mastery', spear: 'life_spear_mastery', bow: 'life_bow_mastery' };
const masteryName = { sword: '劍術精通', axe: '斧術精通', spear: '槍術精通', bow: '弓術精通' };
const spec = { statKey: { sword: 'hit', axe: 'crit', spear: 'ctr', bow: 'agi' }, specialty: { sword: '命中', axe: '暴擊', spear: '反擊', bow: '敏捷' } };

function line(id, wc, tier, data) {
    const sk = spec.statKey[wc];
    const sr = { atk: data.atk[tier - 1] };
    sr[sk] = data[sk][tier - 1];
    const req = tier === 1 ? '無精通要求即可裝備。' : `需要${masteryName[wc]} LV${tier}。`;
    const desc = `${data.names[tier - 1]}，${req}擅長提升${spec.specialty[wc]}。`;
    const o = {
        name: `${data.names[tier - 1]} LV${tier}`,
        description: desc,
        type: 'weapon',
        weaponClass: wc,
        weaponTier: tier,
        stackable: false,
        durability: 80 + tier * 10,
        iconID: data.icons[tier - 1],
        price: 50 * tier,
        statsRange: sr,
    };
    if (tier > 1) o.skillReq = { skillKey: mastery[wc], level: tier };
    return `    "${id}": ${JSON.stringify(o)}`;
}

const lines = [];
for (let t = 1; t <= 10; t++) lines.push(line(400 + t, 'sword', t, swords) + ',');
for (let t = 1; t <= 10; t++) lines.push(line(410 + t, 'axe', t, axes) + ',');
for (let t = 1; t <= 10; t++) lines.push(line(420 + t, 'spear', t, spears) + ',');
for (let t = 1; t <= 10; t++) lines.push(line(430 + t, 'bow', t, bows) + (t < 10 ? ',' : ''));
console.log(lines.join('\n'));
