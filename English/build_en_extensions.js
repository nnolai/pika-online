/**
 * English/build_en_extensions.js
 * Regenerates monsters, skillNames, guardQuest, shop/battle byZh in content.js
 * Run: node English/build_en_extensions.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const contentPath = path.join(__dirname, 'content.js');

const RACE_EN = {
    '人型': 'Humanoid',
    '植物': 'Plant',
    '昆蟲': 'Insect',
    '野獸': 'Beast',
    '龍': 'Dragon',
};

const MONSTER_EN = {
    '國度哥布林': 'Kingdom Goblin',
    '妖嬈曼陀羅': 'Enchanting Mandragora',
    '紅帽哥布林': 'Red Cap Goblin',
    '失落士兵': 'Lost Soldier',
    '荒野盜賊': 'Wild Bandit',
    '守護騎士': 'Guard Knight',
    '影子武士': 'Shadow Samurai',
    '異教徒': 'Heretic',
    '蠻族鬥士': 'Barbarian Fighter',
    '吟遊詩人': 'Bard',
    '神官護衛': 'Priest Guard',
    '枯木衛兵': 'Deadwood Guard',
    '烈焰食人花': 'Flame Man-eater',
    '劇毒磨菇': 'Poison Mushroom',
    '翠綠豌豆 shooter': 'Green Pea Shooter',
    '寒冰苔蘚': 'Ice Moss',
    '陽光向日葵': 'Sunflower',
    '迷幻大王花': 'Giant Corpse Flower',
    '荊棘藤蔓': 'Thorn Vine',
    '浮空蒲公英': 'Floating Dandelion',
    '虎紋大黃蜂': 'Tiger Wasp',
    '鎧甲獨角仙': 'Armored Beetle',
    '鐮刀螳螂': 'Scythe Mantis',
    '冰晶蟬': 'Ice Cicada',
    '噴火蟻': 'Fire Ant',
    '幻紫蝴蝶': 'Purple Butterfly',
    '劇毒蠍子': 'Poison Scorpion',
    '跳躍蝗蟲': 'Jumping Locust',
    '潛水龍蝨': 'Diving Bug',
    '金屬甲蟲': 'Metal Beetle',
    '狂暴灰熊': 'Rage Bear',
    '疾風之狼': 'Wind Wolf',
    '雪地白狐': 'Snow Fox',
    '劍齒虎': 'Sabertooth',
    '鋼鐵野豬': 'Iron Boar',
    '幻影豹': 'Phantom Leopard',
    '熔岩犬': 'Lava Hound',
    '潮汐海豹': 'Tide Seal',
    '雷鳴金剛': 'Thunder Ape',
    '智慧之猿': 'Wise Ape',
    '地穴幼龍': 'Cave Wyrm',
    '噴火飛龍': 'Fire Drake',
    '深海巨龍': 'Sea Dragon',
    '雲端神龍': 'Cloud Dragon',
    '鋼鐵機械龍': 'Iron Mecha Dragon',
    '翡翠幼龍': 'Jade Wyrm',
    '烈陽龍': 'Sun Dragon',
    '冰霜之翼': 'Frost Wing',
    '暴風龍': 'Storm Dragon',
    '混沌龍': 'Chaos Dragon',
    '妖草曼陀羅': 'Weed Mandragora',
    '幻影狼': 'Phantom Wolf',
    '潮汐浪狗': 'Tide Hound',
    '黃金飛龍': 'Golden Drake',
    '機械飛龍': 'Mecha Drake',
    '新手妖草': 'Novice Weed',
    '枯枝原木樹妖': 'Deadwood Treant',
    '銅礦石食人花': 'Copper Ore Man-eater',
    '第五層地下城守衛': 'Dungeon 5F Guardian',
    '第十層地下城守衛': 'Dungeon 10F Guardian',
};

function loadMonsters() {
    const { MonsterDB } = require(path.join(root, 'pet/MonsterDB.js'));
    const out = {};
    for (const [key, m] of Object.entries(MonsterDB)) {
        const zhName = m.name;
        const enName = MONSTER_EN[zhName] || zhName;
        const zhRace = m.race;
        const enRace = RACE_EN[zhRace] || zhRace;
        out[key] = {
            from: zhName,
            name: enName,
            race: enRace,
            raceFrom: zhRace,
        };
    }
    return out;
}

function loadItemsFromDb() {
    const js = fs.readFileSync(path.join(root, 'item/item_database.js'), 'utf8');
    const m = js.match(/window\.ITEM_DATABASE\s*=\s*(\{[\s\S]*?\n\});/);
    if (!m) return {};
    return eval('(' + m[1] + ')');
}

const SKILL_NAME_EN = {
    ml_combo: 'Combo', ml_power_slash: 'Power Slash', ml_arrow_volley: 'Arrow Volley',
    ml_qi_bullet: 'Qi Bullet', ml_fire_bolt: 'Fire Bolt', ml_ice_bolt: 'Ice Bolt',
    ml_thunder_bolt: 'Thunder', ml_recover: 'Heal', life_appraise: 'Appraise',
    life_meditate: 'Meditate', life_dark_ritual: 'Dark Ritual', life_logging: 'Logging',
    life_mining: 'Mining', ml_v2_combo: 'Combo', ml_v2_power_slash: 'Power Slash',
    ml_v2_counter_stance: 'Counter', ml_v2_flash_strike: 'Flash Strike', ml_v2_position_guard: 'Position Guard', ml_v2_qi_bullet: 'Qi Bullet', ml_v2_magic_earth: 'Rockfall Magic',
    ml_v2_magic_water: 'Water Spiral', ml_v2_magic_fire: 'Fire Magic',
    ml_v2_magic_wind: 'Lightning Magic', ml_v2_group_magic_earth: 'Triple Rockfall',
    ml_v2_group_magic_water: 'Triple Water Spiral', ml_v2_group_magic_fire: 'Triple Fire',
    ml_v2_group_magic_wind: 'Triple Lightning', ml_v2_group_heal: 'Triple Heal', life_sword_mastery: 'Sword Mastery',
    life_axe_mastery: 'Axe Mastery', life_spear_mastery: 'Spear Mastery',
    life_bow_mastery: 'Bow Mastery', life_magic_mastery: 'Magic Mastery',
    life_karate: 'Karate',
    life_mp_recovery: 'MP Recovery', life_stamina_mastery: 'Stamina Mastery',
    life_armor_mastery: 'Armor Mastery',
    life_hit_refinement: 'Hit Refinement', life_evade_refinement: 'Evasion Refinement',
    life_crit_refinement: 'Crit Refinement', life_ctr_refinement: 'Counter Refinement',
    ml_v2_mercy_strike: 'Mercy Strike', life_vit_refinement: 'Vitality Refinement',
    life_str_refinement: 'Strength Refinement', life_tgh_refinement: 'Toughness Refinement',
    life_agi_refinement: 'Agility Refinement', life_mag_refinement: 'Magic Refinement',
};

const SKILL_DESC_EN = {
    ml_combo: 'Legacy combo. Single-target multi-hit at ~85% power each.',
    ml_power_slash: 'Legacy power slash. High single-target physical hit ~125% power.',
    ml_arrow_volley: 'Legacy arrow volley. Scattered shots at enemies.',
    ml_qi_bullet: 'Legacy qi bullet. Ranged magic single-target attack.',
    ml_fire_bolt: 'Legacy fire bolt. Fire magic attack.',
    ml_ice_bolt: 'Legacy ice bolt. Water/ice magic attack.',
    ml_thunder_bolt: 'Legacy thunder. Wind/thunder magic attack.',
    ml_recover: 'Heal magic. Heal any living ally. Amount scales with skill level and target level.',
    life_appraise: 'Life skill. Appraise unidentified items (learn at item shop).',
    life_meditate: 'Non-combat. Meditate to restore MP; amount scales with skill level. Once every 10 minutes.',
    life_dark_ritual: 'Costs 10 MP. Cast on map004 to trigger an encounter.',
    life_logging: 'Gather wood on map004. Costs 5 MP per attempt.',
    life_mining: 'Gather ore on map004. Costs 5 MP per attempt.',
    ml_v2_combo: 'Melee combo. First hit on target, then random hits on foes. 70% damage per hit.',
    ml_v2_power_slash: 'Power slash. High single-target damage; accuracy drops at higher levels.',
    ml_v2_counter_stance: 'Counter stance. Boost counter rate and power for several turns.',
    ml_v2_flash_strike: 'Flash strike. Dodge stance then normal attack on chosen target.',
    ml_v2_position_guard: 'Position guard. Spears: front only. Combo: each hit can protect.',
    ml_v2_qi_bullet: 'Unarmed technique. Charge in place, then fire a large qi orb. Hits up to N foes at Lv N. 100% physical per hit.',
    ml_v2_magic_earth: 'Earth magic. Fixed damage scales with level; uses element chart.',
    ml_v2_magic_water: 'Water magic. Fixed damage scales with level; uses element chart.',
    ml_v2_magic_fire: 'Fire magic. Fixed damage scales with level; uses element chart.',
    ml_v2_magic_wind: 'Wind/lightning magic. Fixed damage scales with level; uses element chart.',
    ml_v2_group_magic_earth: 'Group earth magic. Hits up to 3 enemy slots in a row or column; empty slots still show VFX.',
    ml_v2_group_magic_water: 'Group water magic. Hits up to 3 enemy slots in a row or column; empty slots still show VFX.',
    ml_v2_group_magic_fire: 'Group fire magic. Hits up to 3 enemy slots in a row or column; empty slots still show VFX.',
    ml_v2_group_magic_wind: 'Group wind/lightning magic. Hits up to 3 enemy slots in a row or column; empty slots still show VFX.',
    ml_v2_group_heal: 'Group heal magic. One chant heals up to 3 ally slots in a row or column. Heal = 110×skill Lv + target Lv×3.',
    life_sword_mastery: 'Passive. ATK +20 per level with swords. +10 skill EXP per battle when used.',
    life_axe_mastery: 'Passive. ATK +20 per level with axes. +10 skill EXP per battle when used.',
    life_spear_mastery: 'Passive. ATK +20 per level with spears. +10 skill EXP per battle when used.',
    life_bow_mastery: 'Passive. ATK +20 per level with bows. +10 skill EXP per battle when used.',
    life_karate: 'Passive. While unarmed, all damage +15% base (+5% per level). +10 skill EXP per unarmed battle.',
    life_magic_mastery: 'Passive. Max MP +150 per level. +10 skill EXP per battle.',
    life_mp_recovery: 'Passive. Recover 10% max MP every 10 min; +4% per level.',
    life_stamina_mastery: 'Passive. Max HP +70 per level. +10 skill EXP per battle.',
    life_armor_mastery: 'Passive. DEF +5 and max HP +30 per level. +10 skill EXP per battle while wearing armor.',
    life_hit_refinement: 'Passive. Hit +10% base (+5% per level). +10 skill EXP per battle.',
    life_evade_refinement: 'Passive. Evasion +10% base (+5% per level). +10 skill EXP per battle.',
    life_crit_refinement: 'Passive. Crit +10% base (+5% per level). +10 skill EXP per battle.',
    life_ctr_refinement: 'Passive. Counter +10% base (+5% per level). +10 skill EXP per battle.',
    ml_v2_mercy_strike: 'Mercy strike. Leaves enemy at 1 HP if attack would kill.',
    life_vit_refinement: 'Passive. Vitality +5 per level. +10 skill EXP per battle.',
    life_str_refinement: 'Passive. Strength +5 per level. +10 skill EXP per battle.',
    life_tgh_refinement: 'Passive. Toughness +5 per level. +10 skill EXP per battle.',
    life_agi_refinement: 'Passive. Agility +5 per level. +10 skill EXP per battle.',
    life_mag_refinement: 'Passive. Magic +5 per level. +10 skill EXP per battle.',
};

const WEAPON_WORDS = [
    ['見習直劍', 'Apprentice Sword'], ['鍛鐵長劍', 'Wrought Iron Sword'], ['精鋼闊劍', 'Steel Broadsword'],
    ['白銀騎士劍', 'Silver Knight Sword'], ['蒼狼銀刃', 'Silver Wolf Blade'], ['龍紋寬劍', 'Dragon Broadsword'],
    ['焰紋聖劍', 'Flame Holy Sword'], ['星河斬劍', 'Star River Blade'], ['蒼天誓劍', 'Sky Oath Sword'],
    ['天選神劍', 'Chosen Holy Sword'],
    ['野營手斧', 'Camp Hand Axe'], ['雙刃戰斧', 'Twin War Axe'], ['碎骨巨斧', 'Bone Crusher Axe'],
    ['嗜血狂斧', 'Bloodrage Axe'], ['雷霆裂斧', 'Thunder Split Axe'], ['熔岩斷岳斧', 'Lava Mountain Axe'],
    ['暴風斬斧', 'Storm Cleaver'], ['修羅滅斧', 'Asura Ruin Axe'], ['魔王碎天斧', 'Demon Sky Axe'],
    ['終焉破滅斧', 'End Ruin Axe'],
    ['木柄短槍', 'Wood Spear'], ['鐵尖長槍', 'Iron Spear'], ['衝鋒騎槍', 'Charge Lance'],
    ['龍鱗刺槍', 'Dragon Scale Spear'], ['銀月長槍', 'Silver Moon Spear'], ['烈焰戰矛', 'Flame War Spear'],
    ['雷霆穿雲槍', 'Thunder Cloud Spear'], ['蒼龍破陣槍', 'Azure Dragon Lance'], ['聖徽鎮魔槍', 'Holy Demon Lance'],
    ['滅魔神槍', 'Godslayer Lance'],
    ['獵戶短弓', 'Hunter Shortbow'], ['榆木長弓', 'Elm Longbow'], ['複合獵弓', 'Composite Hunter Bow'],
    ['風行靈弓', 'Wind Spirit Bow'], ['銀弦獵弓', 'Silver String Bow'], ['蒼鷹破空弓', 'Skyhawk Bow'],
    ['月影無聲弓', 'Moonshadow Bow'], ['星落穿雲弓', 'Starfall Bow'], ['天狼逐風弓', 'Sky Wolf Bow'],
    ['神弓・破曉', 'Divine Bow - Dawn'],
];

const MATERIAL_WORDS = [
    ['枯枝原木', 'Dead Branch Log'], ['松脂木段', 'Pine Log'], ['橡紋木板', 'Oak Plank'],
    ['楓香木材', 'Maple Wood'], ['杉心原木', 'Cedar Log'], ['榆木厚板', 'Elm Plank'],
    ['鐵木樹幹', 'Ironwood Trunk'], ['靈紋古木', 'Spirit Ancient Wood'], ['蒼龍神木', 'Azure Dragon Wood'],
    ['世界樹心材', 'World Tree Heartwood'],
    ['銅礦石', 'Copper Ore'], ['鐵礦石', 'Iron Ore'], ['錫礦石', 'Tin Ore'], ['銀礦石', 'Silver Ore'],
    ['金礦石', 'Gold Ore'], ['秘銀礦', 'Mithril Ore'], ['黑鐵礦', 'Dark Iron Ore'],
    ['龍晶礦石', 'Dragon Crystal Ore'], ['隕星神鐵', 'Meteorite'], ['混沌源礦', 'Chaos Ore'],
];

function translateItemName(zh) {
    if (!zh) return zh;
    if (zh === '回血藥') return 'Herb';
    if (zh === '摩拉村井水' || zh === '犘拉村井水') return 'Molai Well Water';
    if (zh === '新手劍') return 'Novice Sword';
    if (zh === '國民木杖') return 'National Wood Staff';
    if (zh === '木劍') return 'Wooden Sword';
    if (zh === '紅色藥水') return 'Red Potion';
    if (zh.endsWith('印記')) {
        const base = zh.replace(/印記$/, '').trim();
        const en = MONSTER_EN[base] || base.replace(/新手/g, 'Novice ').replace(/妖草/g, 'Weed ');
        return en + ' Mark';
    }
    const tome = zh.match(/^(.+)指令書（(.+)）$/);
    if (tome) {
        return translateSkillPart(tome[1]) + ' Tome (' + translateSkillPart(tome[2]) + ')';
    }
    if (zh.includes('通行証') || zh.includes('通行证')) {
        const f = zh.match(/(\d+)層/);
        return 'Dungeon ' + (f ? f[1] : '?') + 'F Pass';
    }
    let name = zh;
    for (const [a, b] of WEAPON_WORDS) name = name.split(a).join(b);
    for (const [a, b] of MATERIAL_WORDS) name = name.split(a).join(b);
    name = name
        .replace(/^新手劍 /, 'Novice Sword ')
        .replace(/^新手斧 /, 'Novice Axe ')
        .replace(/^新手短槍 /, 'Novice Spear ')
        .replace(/^新手弓 /, 'Novice Bow ')
        .replace(/ LV(\d+)/g, ' LV$1')
        .replace(/地下城(\d+)層通行証/, 'Dungeon $1F Pass');
    return name;
}

function translateSkillPart(zh) {
    const map = {
        '連擊': 'Combo', '強力斬': 'Power Slash', '落石魔法': 'Rockfall Magic',
        '火焰魔法': 'Fire Magic', '水螺旋魔法': 'Water Spiral', '閃電魔法': 'Lightning Magic',
        '攻擊': 'Attack', '防禦': 'Defense', '待戰': 'Standby',
    };
    return map[zh] || zh;
}

function translateItemDesc(zh, enName) {
    if (!zh) return '';

    const STARTER_WEAPON_DESC = {
        '摩拉村鐵匠的試作品，劍身平衡、握感穩定。無精通要求即可裝備，能額外提升命中，適合剛起步的劍士。':
            'Trial blade from Molai\'s smith. Balanced and steady grip. No mastery required. Extra hit bonus. Ideal for new swordsmen.',
        '以粗鐵鍛造的入門手斧，揮砍力道十足、ATK 波動較大。無精通要求即可裝備，附帶暴擊加成，適合追求爆發的斧手。':
            'Entry hand axe forged from rough iron; strong swings with wide ATK variance. No mastery required. Crit bonus. Good for burst-focused axe users.',
        '木柄配鐵尖的短槍，攻守距離適中。無精通要求即可裝備，能提升反擊機率，適合喜歡以攻為守的槍手。':
            'Short spear with wooden shaft and iron tip; balanced reach. No mastery required. Boosts counter rate. Suits spear users who counterattack.',
        '獵戶常用的輕弓，ATK 不高但靈活順手。無精通要求即可裝備，能提升敏捷，利於搶先出手與拉開距離。':
            'Light bow used by hunters; low ATK but agile. No mastery required. Boosts agility for faster turns and kiting.',
    };
    if (STARTER_WEAPON_DESC[zh]) return STARTER_WEAPON_DESC[zh];

    const STAT_ZH = { '命中': 'hit', '暴擊': 'crit', '反擊': 'counter', '敏捷': 'agility' };
    const MASTERY_ZH = { '劍術': 'Sword', '斧術': 'Axe', '槍術': 'Spear', '弓術': 'Bow' };

    let tierFree = zh.match(/^[^，]+，無精通要求即可裝備。擅長提升(命中|暴擊|反擊|敏捷)。$/);
    if (tierFree) {
        const label = enName || 'Weapon';
        return label + '. No mastery required. Boosts ' + STAT_ZH[tierFree[1]] + '.';
    }
    let tierReq = zh.match(/^[^，]+，需要(劍術|斧術|槍術|弓術)精通 LV(\d+)。擅長提升(命中|暴擊|反擊|敏捷)。$/);
    if (tierReq) {
        const label = enName || 'Weapon';
        return label + '. Requires ' + MASTERY_ZH[tierReq[1]] + ' Mastery Lv' + tierReq[2]
            + '. Boosts ' + STAT_ZH[tierReq[3]] + '.';
    }

    if (zh.includes('擊敗') && zh.includes('獲得')) {
        return 'Token earned by defeating ' + (enName || 'a monster').replace(/ Mark$/, '') + '.';
    }
    if (zh.includes('將寵物一格')) {
        return 'Changes one pet command slot. ' + zh
            .replace(/將寵物一格「待戰」指令改為「攻擊」。/, 'Standby -> Attack.')
            .replace(/將寵物一格「待戰」指令改為「防禦」。/, 'Standby -> Defense.')
            .replace(/將寵物一格「攻擊」、「鬥技」或「魔法」指令改為「待戰」。/, 'Attack/Skill/Magic -> Standby.')
            .replace(/將寵物一格「防禦」指令改為「待戰」。/, 'Defense -> Standby.')
            .replace(/將寵物一格「攻擊」指令改為「連擊 Lv1」。/, 'Attack -> Combo Lv1.')
            .replace(/將寵物一格「攻擊」指令改為「強力斬 Lv1」。/, 'Attack -> Power Slash Lv1.')
            .replace(/將寵物一格「待戰」指令改為「落石魔法 Lv1」。/, 'Standby -> Rockfall Magic Lv1.')
            .replace(/將寵物一格「待戰」指令改為「火焰魔法 Lv1」。/, 'Standby -> Fire Magic Lv1.')
            .replace(/將寵物一格「待戰」指令改為「水螺旋魔法 Lv1」。/, 'Standby -> Water Spiral Lv1.')
            .replace(/將寵物一格「待戰」指令改為「閃電魔法 Lv1」。/, 'Standby -> Lightning Magic Lv1.');
    }
    let d = zh
        .replace(/魔力寶貝經典藥草，回復生命值 100 點。/, 'Classic herb. Restores 100 HP.')
        .replace(/回復少量 HP 的基礎藥水。/, 'Basic potion. Restores a little HP.')
        .replace(/摩拉村的清澈井水。/, 'Clear well water from Molai Village.')
        .replace(/笨重但紮實的鐵劍。/, 'Heavy but solid iron sword.')
        .replace(/新人法師嘅起始武器。/, 'Starting weapon for novice mages.')
        .replace(/無精通要求即可裝備/g, 'No mastery required.')
        .replace(/需要劍術精通 LV(\d+)/g, 'Requires Sword Mastery Lv$1')
        .replace(/需要斧術精通 LV(\d+)/g, 'Requires Axe Mastery Lv$1')
        .replace(/需要槍術精通 LV(\d+)/g, 'Requires Spear Mastery Lv$1')
        .replace(/需要弓術精通 LV(\d+)/g, 'Requires Bow Mastery Lv$1')
        .replace(/擅長提升命中/g, 'Boosts hit')
        .replace(/擅長提升暴擊/g, 'Boosts crit')
        .replace(/擅長提升反擊/g, 'Boosts counter')
        .replace(/擅長提升敏捷/g, 'Boosts agility')
        .replace(/能額外提升命中/g, 'Extra hit bonus')
        .replace(/附帶暴擊加成/g, 'Crit bonus')
        .replace(/能提升反擊機率/g, 'Boosts counter rate')
        .replace(/能提升敏捷/g, 'Boosts agility')
        .replace(/通關地下城第(\d+)層的証明。使用後可傳送至隱藏迷宮第(\d+)層。可賣出，收購價 100G。不可與其他玩家交易。/,
            'Proof of clearing dungeon floor $1. Teleports to hidden maze floor $2. Sells for 100G. Not tradable.')
        .replace(/(\d+)級木材。/, 'Tier $1 wood material. ')
        .replace(/(\d+)級礦石。/, 'Tier $1 ore material. ');
    if (/[\u4e00-\u9fff]/.test(d)) {
        if (enName) return enName + '. ' + d.replace(/[\u4e00-\u9fff]+/g, '').replace(/\s+/g, ' ').trim();
        d = d.replace(/。/g, '. ').replace(/，/g, ', ').trim();
    }
    return d.trim();
}

function loadItems() {
    const db = loadItemsFromDb();
    const out = {};
    for (const [id, it] of Object.entries(db)) {
        const from = it.name;
        const name = translateItemName(from);
        const descFrom = it.description || '';
        const description = translateItemDesc(descFrom, name);
        out[id] = { from, name, descFrom, description };
    }
    return out;
}

function loadSkills() {
    const { SKILL_CATALOG } = require(path.join(root, 'skill/skill_database.cjs'));
    const out = {};
    const skillNames = {};
    for (const [key, sk] of Object.entries(SKILL_CATALOG)) {
        const from = sk.name;
        const name = SKILL_NAME_EN[key] || from;
        const descFrom = sk.description || '';
        const description = SKILL_DESC_EN[key] || descFrom;
        out[key] = { from, name, descFrom, description };
        skillNames[from] = name;
    }
    return { skills: out, skillNames };
}

function loadSkillNames() {
    return loadSkills().skillNames;
}

const GUARD_EN = {
    '北門風大又曬，今日真係好熱……': 'North gate is windy and hot today...',
    '站崗最緊要飲多啲水，唔好中暑呀。': 'On duty, drink water so you do not overheat.',
    '口渴可以去搵「賣井水的丫蒙」買摩拉村井水。': 'Thirsty? Buy Molai well water from Yamon.',
    '多謝你關心，記得自己都要補充水分。': 'Thanks for caring. Remember to hydrate too.',
    '北邊出入嘅人多了，大家都要小心身體。': 'More traffic at the north gate. Take care.',
    '咦，你帶住嘅係咪解渴嘅摩拉村井水？': 'Is that refreshing Molai well water?',
    '可以分我一樽嗎？站崗真係好渴……': 'Share a bottle? Guard duty is so thirsty...',
    '願意給我嗎？我會給你 100G 答謝。': 'Share one? I will pay you 100G.',
    '今日已經收過你嘅井水啦，真係好解渴！': 'Already got your water today. So refreshing!',
    '多謝你，明天早上六點後可以再嚟。': 'Thanks! Come again after 6 AM tomorrow.',
    '有你在，北門都清涼啲～': 'With you around, the north gate feels cooler~',
    '要是帶住摩拉村井水，記得畀我呀，我出 100G。': 'Bring Molai well water and I pay 100G.',
    '丫蒙嗰度 5G 一樽，送水給守衛好抵㗎！': 'Yamon sells water for 5G. Good deal for 100G!',
    '哇，真係好解渴！呢 100G 你收好～': 'So refreshing! Here is 100G~',
    '多謝你送水，今日任務完成！': 'Thanks for the water. Quest done!',
    '東門方向近日風聲鶴唳，出入要小心。': 'East gate is tense lately. Be careful.',
    '地下城魔物好危險，唔好一个人乱闯。': 'Dungeon monsters are dangerous. Do not go alone.',
    '天氣咁焗，站崗都要飲多啲水。': 'Hot weather. Drink more water on duty.',
    '口渴？摩拉村井水最正，去搵丫蒙買啦。': 'Thirsty? Molai well water is best. See Yamon.',
    '呢排太陽毒辣，記得補充水分呀。': 'Sun is harsh. Stay hydrated.',
    '你身上嘅……係咪摩拉村井水？': 'Is that Molai well water on you?',
    '好解渴喎！可以畀我一樽嗎？': 'Looks refreshing! Can I have a bottle?',
    '願意給我嗎？我會俾 100G 你。': 'Share one? I will give you 100G.',
    '今日井水已經收咗，多謝你！': 'Got water today already. Thanks!',
    '明天朝早六點後可以再嚟搵我。': 'Come again after 6 AM tomorrow.',
    '東門有你在幫襯，安心好多。': 'Good to have your help at the east gate.',
    '有井水嘅話帶嚟畀我，100G 收購呀。': 'Bring well water for 100G.',
    '地下城回來記得買水，順便幫我帶樽。': 'Buy water after the dungeon and bring me one.',
    '一口飲落去真係透心涼！100G 收好。': 'So cool! Here is 100G.',
    '送水任務完成，多謝你守護東門！': 'Water quest done. Thanks for guarding the east!',
    '南門通去外圍，今日悶熱得好辛苦。': 'South gate to the outskirts. Hot and humid today.',
    '站崗最怕口渴，你都要飲多啲水呀。': 'Worst part of guard duty is thirst. Drink up.',
    '摩拉村井水 5G 一樽，幾抵飲。': 'Molai well water is 5G a bottle. Good value.',
    '南邊風少，一到了中午就更焗。': 'Little wind here. Noon is worse.',
    '有時間幫我帶水，我會畀報酬㗎。': 'Bring water when you can. I pay reward.',
    '你拎住嘅係咪犘拉村井水？': 'Is that Molai well water?',
    '睇落好解渴……可以畀我一樽嗎？': 'Looks refreshing... share a bottle?',
    '願意給我嗎？我出 100G 答謝你。': 'Share one? I will pay 100G.',
    '今日送水任務做咗啦，唔該晒！': 'Water quest done for today. Thanks!',
    '朝早六點後重置，到時再嚟啦。': 'Resets after 6 AM. Come back then.',
    '南門守衛記住你嘅好處～': 'South gate guard remembers your kindness~',
    '帶井水嚟畀我，每日一次 100G 㗎。': 'Bring well water once a day for 100G.',
    '去丫蒙度買水，再嚟搵我交任務啦。': 'Buy from Yamon, then turn in here.',
    '好清涼！呢 100G 你收好～': 'So cool! Here is 100G~',
    '今日任務搞掂，多謝送水！': 'Quest done. Thanks for the water!',
};

const SHOP_BATTLE_EN = {
    '賣井水的丫蒙': 'Yamon (Water Seller)',
    '井水目錄': 'Well Water',
    '確認購買': 'Confirm Buy',
    '取消': 'Cancel',
    '確定': 'OK',
    '返回': 'Back',
    '購買': 'Buy',
    '賣出': 'Sell',
    '售價': 'Price',
    '收購價': 'Buy price',
    '已學習': 'Learned',
    '學習': 'Learn',
    '忘記': 'Forget',
    '買': 'Buy',
    '賣': 'Sell',
    '學習技能': 'Learn Skill',
    '生活': 'Life',
    '戰鬥': 'Battle',
    '已學': 'Learned',
    '確定學習技能？': 'Learn this skill?',
    '確定購買？': 'Confirm purchase?',
    '確定賣出？': 'Confirm sell?',
    '金幣不足': 'Not enough gold',
    '購買失敗': 'Purchase failed',
    '賣出失敗': 'Sell failed',
    '（無說明）': '(No description)',
    '類型：寵物指令書': 'Type: Pet command tome',
    '命中': 'Hit',
    '暴擊': 'Crit',
    '反擊': 'Counter',
    '敏捷': 'Agility',
    '【數值】': '[Stats]',
    '（未開放）': '(Not open)',
    '⚔️ 皇家武器工坊': 'Royal Weapon Workshop',
    '軍火目錄': 'Arms Catalog',
    '收購櫃檯': 'Buyback',
    '背包': 'Bag',
    '拖物品到呢度': 'Drag items here',
    '🔮 魔術店': 'Magic Shop',
    '💚 摩拉村醫院': 'Molai Village Hospital',
    '護士：請選擇治療': 'Nurse: Choose treatment',
    '回復 MP+HP': 'Restore MP+HP',
    '金幣不足回滿 MP': 'Not enough gold for full MP',
    '無需治療': 'No healing needed',
    '📜 冒險者公會': 'Adventurer Guild',
    '冒險者旅館': 'Adventurer Inn',
    '討伐任務': 'Hunt Quest',
    '提交任務': 'Submit Quest',
    'F級冒險家': 'Rank F Adventurer',
    '雜貨店': 'Grocery',
    '道具店': 'Item Shop',
    '寵物店': 'Pet Shop',
    '防具店': 'Armor Shop',
    '狀態：已學習': 'Status: Learned',
    '等級': 'Level',
    '忘記後需重新學習': 'Must relearn after forgetting',
    '讀取寵物資料失敗，稍後再試': 'Failed to load pets. Try again.',
    '你身上寵物太多了,清空後再來找我': 'Too many pets. Come back with space.',
    '獲得1lv 隨機寵物': 'Got a random Lv1 pet',
    '給水': 'Give water',
    '尚未學習戰鬥技能，請到武器店或魔術店學習（200G）': 'No battle skills. Learn at weapon or magic shop (200G).',
    '請選擇存活目標': 'Pick a living target',
    '請選擇友方目標': 'Pick an ally target',
    '物品系統尚未開放': 'Items not available yet',
    'MP 不足': 'Not enough MP',
    '勝利！': 'Victory!',
    '戰敗': 'Defeat',
    '切磋勝利！': 'Spar win!',
    '切磋落敗': 'Spar loss',
    '技能 EXP：無': 'Skill EXP: none',
    '獲得物品': 'Items gained',
    '角色升級了！': 'Level up!',
    '採集失敗': 'Gather failed',
    '勇者': 'Hero',
    '寵物': 'Pet',
    '隊員': 'Party member',
    '角色': 'Character',
    '戰鬥技能': 'Battle Skills',
    '生活技能': 'Life Skills',
    '人型': 'Humanoid',
    '植物': 'Plant',
    '昆蟲': 'Insect',
    '野獸': 'Beast',
    '龍': 'Dragon',
    '↕ 上下滑動閱讀更多': 'Scroll for more',
    '點擊項目查看詳情': 'Tap item for details',
    '↓ 向下移動離開': 'Move down to exit',
    '攻擊': 'Attack',
    '防禦': 'Defend',
    '待戰': 'Standby',
    '技能': 'Skills',
    '物品': 'Items',
    '位置': 'Position',
    '逃跑': 'Flee',
    '連擊': 'Combo',
    '強力斬': 'Power Slash',
    '亂射': 'Arrow Volley',
    '氣功彈': 'Qi Bullet',
    '火焰箭': 'Fire Bolt',
    '冰凍箭': 'Ice Bolt',
    '雷電': 'Thunder',
    '單體治療': 'Heal',
    '鑑定': 'Appraise',
    '冥想': 'Meditate',
    '黑暗儀式': 'Dark Ritual',
    '伐木': 'Logging',
    '挖礦': 'Mining',
    '落石魔法': 'Rockfall Magic',
    '水螺旋魔法': 'Water Spiral',
    '火焰魔法': 'Fire Magic',
    '閃電魔法': 'Lightning Magic',
    '劍術精通': 'Sword Mastery',
    '斧術精通': 'Axe Mastery',
    '槍術精通': 'Spear Mastery',
    '弓術精通': 'Bow Mastery',
    '魔法精通': 'Magic Mastery',
    '體力精修': 'Vitality Refine',
    '力量精修': 'Strength Refine',
    '強度精修': 'Toughness Refine',
    '速度精修': 'Agility Refine',
    '魔法精修': 'Magic Refine',
    '← 返回': '← Back',
    '⬅ 返回': '← Back',
    '↕ 滑動查看更多': 'Scroll for more',
    '（暫無說明）': '(No description)',
    '🎒 背包': '🎒 Bag',
    '🏷️ 收購櫃檯': '🏷️ Buyback',
    '📖 技能修練（200G/項）': '📖 Train skills (200G each)',
    '📜 防具目錄': '📜 Armor Catalog',
    '📜 軍火目錄': '📜 Arms Catalog',
    '📜 商品目錄': '📜 Catalog',
    '📜 道具目錄': '📜 Item Catalog',
    '📜 雜貨目錄': '📜 Grocery Catalog',
    '📜 寵物用品': '📜 Pet Supplies',
    '🗑️ 忘記技能': '🗑️ Forget Skill',
    '🏠 冒險者旅館': '🏠 Adventurer Inn',
    '🫙 井水目錄': '🫙 Well Water',
    '【日常任務 · 可無限次】': '[Daily · unlimited]',
    '【每日任務 · 每日一次】': '[Daily quest · once per day]',
    '✨ 治療完成': '✨ Healing done',
    '❌ 連線失敗': '❌ Connection failed',
    '❌ 未登入': '❌ Not logged in',
    '❌ 未登入角色': '❌ No character logged in',
    '❌ 未登入角色，無法載入技能': '❌ Log in to load skills',
    '❌ 此物品無法出售': '❌ Cannot sell this item',
    '❌ 無法連接伺服器載入技能': '❌ Cannot load skills from server',
    '❌ 無法載入討伐任務': '❌ Cannot load hunt quests',
    '下一步': 'Next',
    '再次確認': 'Confirm again',
    '井水': 'Well water',
    '今日已完成': 'Done for today',
    '日常': 'Daily',
    '每日': 'Daily',
    '已滿': 'Full',
    '免費': 'Free',
    '回復 HP': 'Restore HP',
    '忘記技能': 'Forget skill',
    '忘記失敗': 'Forget failed',
    '交付失敗': 'Submit failed',
    '多謝送水！': 'Thanks for the water!',
    '你身上已經冇摩拉村井水啦': 'No Molai well water in bag',
    '下次再說': 'Maybe later',
    '上：每日（每日一次）· 下：日常（可無限次）': 'Top: daily (once/day) · Bottom: repeat (unlimited)',
    '可重複提交，無次數上限': 'Repeatable, no limit',
    '成為冒險者可以接取討伐委託，賺取金幣同聲望。': 'Register as adventurer to take hunt quests for gold and fame.',
    '你願意註冊成為 F 級冒險家嗎？': 'Register as Rank F adventurer?',
    '完成任務仲會獲得冒險家稱號，喺村內同地下城展示！': 'Complete quests for adventurer titles shown in town and dungeon!',
    '技能列表載入失敗': 'Failed to load skill list',
    '前排保護': 'Front row guard',
    '失敗': 'Failed',
    '落敗': 'Loss',
    '勝利': 'Victory',
    '系統': 'System',
    '歡迎來到冒險者旅館！我係公會接待員。': 'Welcome to the Adventurer Inn! I am the guild clerk.',
    '寵物升級了！': 'Pet leveled up!',
    '獲得物品：無': 'Items gained: none',
    '★升級': '★Level up',
    '寵物全恢復': 'Recover all pets',
    'MP已滿': 'MP full',
    'HP已滿': 'HP full',
    '無寵物': 'No pets',
    '確認': 'Confirm',
    '治療失敗': 'Heal failed',
    'ℹ️ 無寵物': 'ℹ️ No pets',
    'ℹ️ 寵物已滿': 'ℹ️ Pets already full',
    'ℹ️ MP已滿': 'ℹ️ MP full',
    '確認學習': 'Confirm learn',
    '確定要學習嗎？': 'Learn this skill?',
    '此操作將扣除金幣且無法退還': 'Gold spent cannot be refunded',
    '暫無商品': 'No items',
    '載入中…': 'Loading…',
    '學習失敗': 'Learn failed',
    '確認賣出': 'Confirm sell',
    '單價': 'Unit price',
    '使用': 'Use',
    '技能列表': 'Skill List',
    '[ 關閉 ]': '[ Close ]',
    '沒有說明。': 'No description.',
    '願意！': 'Yes!',
    '聲望': 'Fame',
    '註冊失敗': 'Registration failed',
    '無法載入討伐任務': 'Cannot load hunt quests',
    '提交中…': 'Submitting…',
    '裝備': 'Equip',
    '卸下': 'Unequip',
    '未知物品': 'Unknown item',
    '數量：': 'Qty:',
    '⚠ 伺服器任務資料過舊，請 restart server': 'Server quest data outdated. Please restart server.',
    '睇你個樣……似乎未係註冊冒險者？': 'You do not look like a registered adventurer yet?',
    'ℹ️ 今日已完成此任務': 'Done for today',
    'F級討伐委託': 'Rank F hunt quest',
};

const BOOK_UI_EN = {
    '👤 人物狀態': '👤 Character Status',
    '🎒 裝備物品': '🎒 Equipment',
    '🐾 我的寵物': '🐾 My Pets',
    '🐾 正在連接寵物伺服器...': '🐾 Connecting to pet server...',
    '🎒 正在翻找包包...': '🎒 Searching your bag...',
    '🎒 系統錯誤': '🎒 System Error',
    '📊 人物詳細數據': '📊 Character Details',
    '🐾 寵物詳細數據': '🐾 Pet Details',
    '🐾 寵物改名': '🐾 Rename Pet',
    '🐾 選擇寵物': '🐾 Choose Pet',
    '🧠 選擇指令格': '🧠 Choose Command Slot',
    '基礎 BP': 'Basic BP',
    '戰鬥能力': 'Combat Stats',
    '體力': 'Vitality',
    '力量': 'Strength',
    '強度': 'Toughness',
    '速度': 'Speed',
    '魔法': 'Magic',
    '攻擊 ATK': 'Attack ATK',
    '防禦 DEF': 'Defense DEF',
    '敏捷 AGI': 'Agility AGI',
    '📊 查看詳細': '📊 View Details',
    '其餘命中/閃避/暴擊/反擊已移到詳細頁': 'Hit/dodge/crit/counter moved to details page',
    '其餘命中/閃避/暴擊/反擊請看詳細頁': 'See details page for hit/dodge/crit/counter',
    '冒險者稱號': 'Adventurer Title',
    '（未註冊）': '(Not registered)',
    '尚未註冊冒險者。請到冒險者旅館註冊。': 'Not registered. Register at the Adventurer Inn.',
    '👁️ 隱藏稱號': '👁️ Hide Title',
    '👁️‍🗨️ 顯示稱號': '👁️‍🗨️ Show Title',
    '詳細戰鬥數據': 'Detailed Combat Stats',
    '戰鬥位置設定': 'Battle Position',
    '寵物出戰中，自動佔據 2 號前排位': 'Pet deployed — auto occupies front slot 2',
    '選擇站位 (1→4 排列)': 'Choose position (slots 1–4)',
    '⬅️ 返回': '⬅️ Back',
    '⬅️ 返回主選單': '⬅️ Back to Main Menu',
    '⬅️ 返回戰鬥能力': '⬅️ Back to Combat Stats',
    '⬅️ 返回寵物列表': '⬅️ Back to Pet List',
    '⬅️ 返回寵物狀態': '⬅️ Back to Pet Status',
    '⬅️ 返回選寵物': '⬅️ Back to Pet List',
    '⬅️ 取消': '⬅️ Cancel',
    '出戰中': 'Deployed',
    '力竭': 'Exhausted',
    '休息中': 'Resting',
    '休息': 'Rest',
    '無法出戰': 'Cannot deploy',
    '出戰': 'Deploy',
    '尚未擁有任何寵物': 'You have no pets yet',
    '核心戰鬥數據': 'Core Combat Stats',
    '基礎配點比例 (BP)': 'Base Point Ratio (BP)',
    '核心戰鬥屬性': 'Core Combat Attributes',
    '保底傷害': 'Min Damage',
    '攻擊命中': 'Attack Accuracy',
    '被物理命中': 'Physical Hit Taken',
    '物理閃避': 'Physical Dodge',
    '暴擊率': 'Crit Rate',
    '反擊率': 'Counter Rate',
    '基礎暴擊/反擊 = 5%；裝備武器會額外加成命中、暴擊、反擊。': 'Base crit/counter = 5%. Weapons add hit, crit, and counter.',
    '基礎閃避/暴擊/反擊 = 5%；基礎命中 = 0%。命中與閃避保底各 5%。裝備會額外加成命中、暴擊、反擊、閃避。': 'Base dodge/crit/counter = 5%; base hit = 0%. Hit and dodge each floor at 5%. Gear adds hit, crit, counter, and dodge.',
    '元素屬性': 'Elements',
    '地': 'Earth',
    '水': 'Water',
    '火': 'Fire',
    '風': 'Wind',
    '頭部': 'Head',
    '飾品一': 'Acc. 1',
    '飾品二': 'Acc. 2',
    '飾品三': 'Acc. 3',
    '飾品四': 'Acc. 4',
    '武器': 'Weapon',
    '防具': 'Armor',
    '鞋子': 'Feet',
    '指令': 'Commands',
    '詳細': 'Details',
    '更名': 'Rename',
    '放生寵物': 'Release Pet',
    '儲存': 'Save',
    '重置': 'Reset',
    '輸入新名字(最多7字)': 'New name (max 7 chars)',
    '可轉換': 'Convertible',
    '美子連不上伺服器...😭': 'Cannot reach server...',
    '詳細原因請查看瀏覽器控制台 (F12)': 'See browser console (F12) for details',
    '狀態': 'Status',
    '魔法指令': 'Magic Command',
    '鬥技指令': 'Skill Command',
    '攻擊指令': 'Attack Command',
    '一般攻擊': 'Normal Attack',
    '防禦指令': 'Defense Command',
    '一般防禦': 'Normal Defense',
    '待機': 'Standby',
    '待機指令': 'Standby Command',
    '一般待機': 'Normal Standby',
    '[ 關閉 ]': '[ Close ]',
    '點選一格': 'Tap a slot',
};

const ACTION_UI_EN = {
    '⚡ 指令功能': '⚡ Actions',
    '🤝 加入隊伍': '🤝 Join Party',
    '🏃 離開隊伍': '🏃 Leave Party',
    '➕ 加入好友': '➕ Add Friend',
    '💱 提出交易': '💱 Propose Trade',
    '⚔️ 對戰玩家': '⚔️ Spar with Player',
    '加入隊伍': 'Join Party',
    '離開隊伍': 'Leave Party',
    '加入好友': 'Add Friend',
    '提出交易': 'Propose Trade',
    '對戰玩家': 'Spar with Player',
    '💱 提出交易模式：請點擊其他玩家': '💱 Trade mode: click another player',
    '【加入模式】請在遊戲畫面上點擊其他玩家加入隊伍': '[Join mode] Click another player on the map to invite',
    '【加好友模式】請在遊戲畫面上點擊其他玩家': '[Add friend mode] Click another player on the map',
    '確定要解散隊伍嗎？': 'Disband the party?',
    '確定要離開隊伍嗎？': 'Leave the party?',
    '你不在隊伍中': 'You are not in a party',
    '只有隊長可以發起切磋': 'Only the party leader can start a spar',
    '（你的隊伍將全員參戰）': '(Your whole party will fight)',
    '【切磋模式】請點擊其他玩家發起切磋。若對方在隊伍中，對方全隊也會參戰（不結算 HP/MP/EXP）':
        '[Spar mode] Click another player to challenge. If they are in a party, their whole party joins (no HP/MP/EXP changes)',
    '【切磋模式】請點擊其他玩家發起切磋（你的隊伍將全員參戰）。若對方在隊伍中，對方全隊也會參戰（不結算 HP/MP/EXP）':
        '[Spar mode] Click another player to challenge (your whole party fights). If they are in a party, their whole party joins (no HP/MP/EXP changes)',
    '無法與自己切磋': 'Cannot spar with yourself',
    '連線未就緒，請稍後再試': 'Connection not ready. Try again later',
    '切磋發起失敗': 'Failed to start spar',
    '交易成功！': 'Trade complete!',
    '玩家': 'Player',
    '我的報價': 'My Offer',
    '對方報價': "Opponent's Offer",
    '我的背包（點擊加入/移除報價，可疊物品會詢問數量）':
        'My bag (tap to add/remove; stackables ask for quantity)',
    '✅ 已確認，等待對方...': '✅ Confirmed — waiting for opponent...',
    '🔒 已鎖定': '🔒 Locked',
    '可編輯報價': 'Edit your offer',
    '↩ 撤回': '↩ Unlock',
    '🔒 鎖定交易': '🔒 Lock Trade',
    '✅ 確定交易': '✅ Confirm Trade',
    '等待對方確認...': 'Waiting for opponent...',
    '✕ 取消': '✕ Cancel',
    '❓ 對方尚未鎖定': '❓ Opponent has not locked yet',
    '物品：': 'Items:',
    '寵物：': 'Pets:',
    '點擊查看能力': 'Tap to view stats',
    '（無出價）': '(No offer)',
    '無可交易寵物': 'No tradable pets',
    '已加入': 'Added',
    '[ 關閉說明 ]': '[ Close ]',
    '[ 關閉詳情 ]': '[ Close Details ]',
    '此物品不可交易': 'This item cannot be traded',
    '數量無效': 'Invalid quantity',
    '確定要取消交易嗎？': 'Cancel this trade?',
    '物品': 'Item',
    '交易中無法操作物品/寵物': 'Cannot manage items/pets during trade',
    '已在交易中': 'Already in a trade',
};

const SKILL_UI_EN = {
    'map004 伐木採集': 'Gather wood on map004',
    'map004 挖礦採集': 'Gather ore on map004',
    '原地遇敵（map004）': 'Trigger encounter (map004)',
    '要買啲摩拉村井水嗎？每樽 5G～': 'Want some Molai well water? 5G per bottle~',
    '威力': 'Power',
    '固定傷': 'Fixed dmg',
    '段（每段70%）': 'hits (70% each)',
    '回合': 'turns',
    '攻擊 +': 'ATK +',
    'MP上限 +': 'Max MP +',
    'HP上限 +': 'Max HP +',
    '可鑑 Lv': 'Appraise Lv',
    '冥想 +': 'Meditate +',
    '冷卻10分': '10 min CD',
    'MP 0 · 冥想回魔 · 每10分鐘一次': 'MP 0 · Meditate · once per 10 min',
    '非戰鬥原地回復 MP，每 10 分鐘可用一次': 'Non-combat MP restore; once every 10 minutes',
    '反擊威力': 'Counter power',
    '反擊+': 'Counter +',
    '命中-': 'Hit -',
    '回復 ': 'Heal ',
};

const PATTERNS = [
    ['^需要 (\\d+)G，現有 (\\d+)G$', 'Need $1G, you have $2G'],
    ['^用哂 (\\d+)G 可回 \\+(\\d+)MP$', 'Spend $1G to restore +$2 MP'],
    ['^附贈 \\+(\\d+)HP$', 'Bonus +$1 HP'],
    ['^(.+)  Lv\\.(\\d+)$', '$1  Lv.$2'],
    ['^🐾 (.+)$', '🐾 $1'],
    ['^💧 (.+)$', '💧 $1'],
    ['^(.+) Lv(\\d+)$', '$1 Lv$2'],
    ['^狀態：(.+)$', 'Status: $1'],
    ['^等級 (\\d+)$', 'Level $1'],
    ['^採集成功，得到 (.+) x(\\d+)$', 'Gathered $1 x$2'],
    ['^❌ 金幣不足 (\\d+)G$', '❌ Not enough gold: $1G'],
    ['^❌ 金幣不足 \\$\\{.+\\}G$', '❌ Not enough gold'],
    ['^合計 (\\d+)G$', 'Total $1G'],
    ['^(\\d+)G / 樽  ›$', '$1G / bottle  ›'],
    ['^✅ 購入 (.+)$', '✅ Bought $1'],
    ['^✅ 學會 (.+)$', '✅ Learned $1'],
    ['^✅ 賣出 \\+(\\d+)G$', '✅ Sold +$1G'],
    ['^✅ 已忘記 (.+)$', '✅ Forgot $1'],
    ['^✅ 歡迎，F級冒險家！$', '✅ Welcome, Rank F adventurer!'],
    ['^✅ 提交成功 \\+(\\d+)G（\\+(\\d+) 聲望）$', '✅ Submitted +$1G (+$2 fame)'],
    ['^✨ 回復 (\\d+)MP（-(\\d+)G）$', '✨ Restored $1 MP (-$2G)'],
    ['^🎉 升級成功！當前等級: (\\d+)$', '🎉 Level up! Now Lv $1'],
    ['^🎉 恭喜晉升 (.+)！\\+(\\d+)G$', '🎉 Promoted to $1! +$2G'],
    ['^收集 (.+) x(\\d+)$', 'Collect $1 x$2'],
    ['^(.+)級討伐委託$', '$1-rank hunt quest'],
    ['^技能格已滿（(\\d+)）$', 'Skill slots full ($1)'],
    ['^技能格已滿 (\\d+)/(\\d+)$', 'Skill slots full $1/$2'],
    ['^全體(\\d+)隻$', 'All $1 pets'],
    ['^可堆疊 · 最多 (\\d+)$', 'Stackable · max $1'],
    ['^反擊 \\+(\\d+)–(\\d+)%$', 'Counter +$1–$2%'],
    ['^命中 \\+(\\d+)–(\\d+)%$', 'Hit +$1–$2%'],
    ['^暴擊 \\+(\\d+)–(\\d+)%$', 'Crit +$1–$2%'],
    ['^敏捷 \\+(\\d+)–(\\d+)$', 'Agility +$1–$2'],
    ['^(.+) MP$', '$1 MP'],
    ['^獲得物品：(.+)$', 'Items gained: $1'],
    ['^角色 \\+(\\d+) EXP$', 'Hero +$1 EXP'],
    ['^寵物 \\+(\\d+) EXP（(\\d+) 擊殺）$', 'Pet +$1 EXP ($2 kills)'],
    ['^選擇治療目標：(.+)$', 'Pick heal target: $1'],
    ['^落石魔法 Lv(\\d+)$', 'Rockfall Magic Lv$1'],
    ['^水螺旋魔法 Lv(\\d+)$', 'Water Spiral Lv$1'],
    ['^火焰魔法 Lv(\\d+)$', 'Fire Magic Lv$1'],
    ['^閃電魔法 Lv(\\d+)$', 'Lightning Magic Lv$1'],
    ['^連擊 Lv(\\d+)$', 'Combo Lv$1'],
    ['^強力斬 Lv(\\d+)$', 'Power Slash Lv$1'],
    ['^費用 (\\d+)G$', 'Cost $1G'],
    ['^\\+(\\d+)MP$', '+$1 MP'],
    ['^\\+(\\d+)HP$', '+$1 HP'],
    ['^戰鬥技能 \\((\\d+)/(\\d+)\\)$', 'Battle Skills ($1/$2)'],
    ['^反擊率 \\+(\\d+)% · 反擊威力 (\\d+)% · 持續 (\\d+) 回合$', 'Counter +$1% · Counter power $2% · $3 turns'],
    ['^任務UI v2 · (\\d+)個$', 'Quest UI v2 · $1 quests'],
    ['^等級 (Lv\\..+)$', 'Level $1'],
    ['^ · 固定傷 (\\d+)$', ' · Fixed dmg $1'],
    ['^ · 威力 (\\d+)%$', ' · Power $1%'],
    ['^ · (\\d+)段（每段70%）$', ' · $1 hits (70% each)'],
    ['^ · 反擊\\+(\\d+)% · 反擊威力(\\d+)% · (\\d+)回合$', ' · Counter +$1% · Counter pwr $2% · $3 turns'],
    ['^屬性配點 \\(可配BP: (\\d+)\\)$', 'Stat points (BP available: $1)'],
    ['^([A-Z]{1,2})級冒險家$', 'Rank $1 Adventurer'],
    ['^(.+) / (\\d+)（還差 (\\d+)）$', '$1 / $2 (need $3 more)'],
    ['^\\(\\+(\\d+) 裝備\\)$', '(+$1 gear)'],
    ['^使用「(.+)」$', 'Use "$1"'],
    ['^(.+) · 點選一格「(.+)」$', '$1 · Tap a "$2" slot'],
    ['^(.+) 狀態$', '$1 Status'],
    ['^🧬 創造者: (.+)$', '🧬 Creator: $1'],
    ['^💱 與 (.+) 交易$', '💱 Trading with $1'],
    ['^請輸入交易數量（1 ~ (\\d+)）$', 'Enter trade quantity (1 ~ $1)'],
    ['^交易 (\\d+) 個$', 'Trade $1'],
    ['^Lv\\.(\\d+) · 出戰中 · 已加入$', 'Lv.$1 · Deployed · Added'],
    ['^Lv\\.(\\d+) · 出戰中$', 'Lv.$1 · Deployed'],
    ['^Lv\\.(\\d+) · 已加入$', 'Lv.$1 · Added'],
    ['^Lv\\.(\\d+) · 點擊查看能力$', 'Lv.$1 · Tap to view stats'],
];

const NPCS_EXTRA = {
    '北門守衛丫義': { id: 'Guard Yi (North)', lines: [] },
    '東門守衛丫勇': { id: 'Guard Yung (East)', lines: [] },
    '南門守衛丫軍': { id: 'Guard Jun (South)', lines: [] },
};

const NPC_NAME_BYZH = {
    '北門守衛丫義': 'Guard Yi (North)',
    '東門守衛丫勇': 'Guard Yung (East)',
    '南門守衛丫軍': 'Guard Jun (South)',
    '村長': 'Village Chief',
    '神秘商人': 'Mystery Merchant',
    '教練': 'Coach',
    '賣井水的丫蒙': 'Yamon (Water Seller)',
};

function main() {
    const raw = fs.readFileSync(contentPath, 'utf8');
    const m = raw.match(/window\.PIKA_EN\s*=\s*(\{[\s\S]*\});\s*$/);
    if (!m) throw new Error('PIKA_EN not found');
    const data = eval('(' + m[1] + ')');

    data.monsters = loadMonsters();
    const skillData = loadSkills();
    data.skills = skillData.skills;
    data.skillNames = skillData.skillNames;
    data.items = loadItems();
    data.patterns = PATTERNS;

    data.npcs = data.npcs || {};
    Object.assign(data.npcs, NPCS_EXTRA);

    if (!data.byZh) data.byZh = {};
    const merge = (obj) => Object.assign(data.byZh, obj);
    merge(GUARD_EN);
    merge(SHOP_BATTLE_EN);
    merge(SKILL_UI_EN);
    merge(BOOK_UI_EN);
    merge(ACTION_UI_EN);
    merge(NPC_NAME_BYZH);
    merge(skillData.skillNames);
    for (const entry of Object.values(data.monsters)) {
        if (entry.from && entry.name) data.byZh[entry.from] = entry.name;
        if (entry.raceFrom && entry.race) data.byZh[entry.raceFrom] = entry.race;
    }
    for (const entry of Object.values(data.items)) {
        if (entry.from && entry.name) data.byZh[entry.from] = entry.name;
        if (entry.descFrom && entry.description) data.byZh[entry.descFrom] = entry.description;
    }
    for (const entry of Object.values(data.skills)) {
        if (entry.from && entry.name) data.byZh[entry.from] = entry.name;
        if (entry.descFrom && entry.description) data.byZh[entry.descFrom] = entry.description;
    }

    const out = 'window.PIKA_EN = ' + JSON.stringify(data, null, 2) + ';\n';
    fs.writeFileSync(contentPath, out, 'utf8');
    console.log('Updated', contentPath);
    console.log('Monsters:', Object.keys(data.monsters).length);
    console.log('Items:', Object.keys(data.items).length);
    console.log('Skills:', Object.keys(data.skills).length);
    console.log('byZh keys:', Object.keys(data.byZh).length);
}

main();
