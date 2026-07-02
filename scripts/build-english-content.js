const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

function loadItems() {
    const js = fs.readFileSync(path.join(root, 'item/item_database.js'), 'utf8');
    const m = js.match(/window\.ITEM_DATABASE\s*=\s*(\{[\s\S]*?\n\});/);
    if (!m) return {};
    const obj = eval('(' + m[1] + ')');
    const out = {};
    for (const [id, it] of Object.entries(obj)) {
        out[id] = { name: it.name, description: it.description || '' };
    }
    return out;
}

function loadSkills() {
    const catalog = require(path.join(root, 'skill/skill_database.cjs')).SKILL_CATALOG;
    const out = {};
    for (const [key, sk] of Object.entries(catalog)) {
        out[key] = { name: sk.name, description: sk.description || '' };
    }
    return out;
}

function loadMonsters() {
    const js = fs.readFileSync(path.join(root, 'pet/MonsterDB.js'), 'utf8');
    const out = {};
    const re = /"(monster_\d+)":\s*\{[\s\S]*?name:\s*"([^"]*)"[\s\S]*?race:\s*"([^"]*)"/g;
    let m;
    while ((m = re.exec(js)) !== null) {
        out[m[1]] = { name: m[2], race: m[3] };
    }
    return out;
}

// Simple translation dictionary for common terms
const termMap = {
    '回血藥': 'Herb',
    '摩拉村井水': 'Molai Village Well Water',
    '犘拉村井水': 'Molai Village Well Water',
    '新手劍': 'Novice Sword',
    '攻擊': 'Attack',
    '防禦': 'Defend',
    '待戰': 'Standby',
    '魔法': 'Magic',
    '連擊': 'Combo',
    '強力斬': 'Power Slash',
    '人型': 'Humanoid',
    '植物': 'Plant',
    '體力': 'Vitality',
    '力量': 'Strength',
    '強度': 'Toughness',
    '速度': 'Agility',
    '魔法': 'Magic',
    '地': 'Earth',
    '水': 'Water',
    '火': 'Fire',
    '風': 'Wind',
};

function translateItemName(zh) {
    if (termMap[zh]) return termMap[zh];
    if (zh.includes('印記') || zh.includes('印証')) {
        return zh.replace(/印記|印証/g, ' Mark').replace(/擊敗/g, '').trim() || zh;
    }
    if (zh.includes('通行証') || zh.includes('通行证')) return zh.replace('地下城', 'Dungeon ').replace('層', 'F ').replace('通行証', ' Pass');
    if (zh.includes('LV')) return zh.replace('新手', 'Novice ').replace('見習', 'Apprentice ').replace('鍛鐵', 'Wrought Iron ').replace('精鋼', 'Steel ').replace('指令書', ' Command Tome');
    if (zh.includes('藥水')) return zh.replace('紅色藥水', 'Red Potion').replace('藥水', ' Potion');
    if (zh.includes('礦石') || zh.includes('木材') || zh.includes('木段') || zh.includes('木板')) {
        return zh.replace(/(\d+)級/, 'T$1 ').replace('木材', ' Wood').replace('木段', ' Log').replace('木板', ' Plank').replace('原木', ' Log').replace('厚板', ' Plank').replace('樹幹', ' Trunk').replace('古木', ' Ancient Wood').replace('神木', ' Divine Wood').replace('心材', ' Heartwood').replace('礦石', ' Ore').replace('礦', ' Ore').replace('銅', 'Copper ').replace('鐵', 'Iron ').replace('錫', 'Tin ').replace('銀', 'Silver ').replace('金', 'Gold ').replace('秘銀', 'Mithril ').replace('黑鐵', 'Dark Iron ').replace('龍晶', 'Dragon Crystal ').replace('隕星神鐵', 'Meteorite ').replace('混沌源礦', 'Chaos Ore ');
    }
    return zh; // fallback - will be in byZh for manual pass
}

function translateDesc(zh) {
    if (!zh) return '';
    let d = zh
        .replace(/魔力寶貝/g, 'Classic RPG')
        .replace(/回復生命值/g, 'Restores HP')
        .replace(/回復少量 HP/g, 'Restores a small amount of HP')
        .replace(/點。/g, ' points.')
        .replace(/摩拉村/g, 'Molai Village')
        .replace(/犘拉村/g, 'Molai Village')
        .replace(/無精通要求即可裝備/g, 'No mastery required to equip')
        .replace(/被動。/g, 'Passive. ')
        .replace(/鬥技。/g, 'Battle skill. ')
        .replace(/生活技能。/g, 'Life skill. ')
        .replace(/非戰鬥專用。/g, 'Non-combat only. ');
    return d;
}

function translateSkillName(zh, key) {
    const map = {
        ml_combo: 'Combo', ml_power_slash: 'Power Slash', ml_arrow_volley: 'Arrow Volley',
        ml_qi_bullet: 'Qi Bullet', ml_fire_bolt: 'Fire Bolt', ml_ice_bolt: 'Ice Bolt',
        ml_thunder_bolt: 'Thunder', ml_recover: 'Heal', life_appraise: 'Appraise',
        life_meditate: 'Meditate', life_dark_ritual: 'Dark Ritual', life_logging: 'Logging',
        life_mining: 'Mining', ml_v2_combo: 'Combo', ml_v2_power_slash: 'Power Slash',
        ml_v2_counter_stance: 'Counter', ml_v2_magic_earth: 'Rockfall Magic',
        ml_v2_magic_water: 'Water Spiral', ml_v2_magic_fire: 'Fire Magic',
        ml_v2_magic_wind: 'Lightning Magic', life_sword_mastery: 'Sword Mastery',
        life_axe_mastery: 'Axe Mastery', life_spear_mastery: 'Spear Mastery',
        life_bow_mastery: 'Bow Mastery', life_magic_mastery: 'Magic Mastery',
        life_mp_recovery: 'MP Recovery', life_stamina_mastery: 'Stamina Mastery',
        life_hit_refinement: 'Hit Refinement', life_evade_refinement: 'Evasion Refinement',
        life_crit_refinement: 'Crit Refinement', life_ctr_refinement: 'Counter Refinement',
        ml_v2_mercy_strike: 'Mercy Strike', life_vit_refinement: 'Vitality Refinement',
        life_str_refinement: 'Strength Refinement', life_tgh_refinement: 'Toughness Refinement',
        life_agi_refinement: 'Agility Refinement', life_mag_refinement: 'Magic Refinement',
    };
    return map[key] || translateItemName(zh);
}

const zhItems = loadItems();
const zhSkills = loadSkills();
const zhMonsters = loadMonsters();

const items = {};
const byZh = {};

for (const [id, it] of Object.entries(zhItems)) {
    const name = translateItemName(it.name);
    const description = translateDesc(it.description);
    items[id] = { name, description };
    byZh[it.name] = name;
    if (it.description) byZh[it.description] = description;
}

const skills = {};
for (const [key, sk] of Object.entries(zhSkills)) {
    const name = translateSkillName(sk.name, key);
    const description = translateDesc(sk.description);
    skills[key] = { name, description };
    byZh[sk.name] = name;
    if (sk.description) byZh[sk.description] = description;
}

const monsters = {};
const raceMap = { '人型': 'Humanoid', '植物': 'Plant', '野獸': 'Beast', '昆蟲': 'Insect', '龍': 'Dragon', '特殊': 'Special' };
for (const [key, m] of Object.entries(zhMonsters)) {
    let enName = m.name
        .replace(/國度/g, 'Kingdom ')
        .replace(/哥布林/g, 'Goblin')
        .replace(/妖嬈/g, 'Enchanting ')
        .replace(/曼陀羅/g, 'Mandragora')
        .replace(/紅帽/g, 'Red Cap ')
        .replace(/失落/g, 'Lost ')
        .replace(/士兵/g, 'Soldier')
        .replace(/荒野/g, 'Wild ')
        .replace(/盜賊/g, 'Bandit')
        .replace(/守護/g, 'Guard ')
        .replace(/騎士/g, 'Knight')
        .replace(/影子/g, 'Shadow ')
        .replace(/武士/g, 'Samurai')
        .replace(/異教徒/g, 'Heretic')
        .replace(/蠻族/g, 'Barbarian ')
        .replace(/鬥士/g, 'Fighter')
        .replace(/吟遊詩人/g, 'Bard')
        .replace(/神官/g, 'Priest ')
        .replace(/護衛/g, 'Guard')
        .replace(/妖草/g, 'Weed ')
        .replace(/新手/g, 'Novice ')
        .replace(/印記/g, ' Mark')
        .trim();
    monsters[key] = { name: enName, race: raceMap[m.race] || m.race };
    byZh[m.name] = enName;
    if (m.race && raceMap[m.race]) byZh[m.race] = raceMap[m.race];
}

// UI + server messages
Object.assign(byZh, {
    '攻擊': 'Attack', '防禦': 'Defend', '待戰': 'Standby', '鬥技': 'Skill', '技能': 'Skills',
    '物品': 'Items', '位置': 'Position', '逃跑': 'Flee', '連擊 Lv1': 'Combo Lv1',
    '摩拉村': 'Molai Village', '座標': 'Coords', '初始化中…': 'Loading...',
    '線上': 'Online', '系統：': 'System: ', '系統：模組化引擎啟動成功！': 'System: Modular engine started!',
    '輸入訊息...': 'Type a message...', '發送': 'Send', '冒險手冊': 'Adventure Handbook',
    '人物狀態': 'Character Status', '裝備物品': 'Equipment', '我的寵物': 'My Pets',
    '技能列表': 'Skills', '我的好友': 'Friends', '登出回城': 'Logout', '關閉手冊': 'Close',
    '正在翻找包包...': 'Searching bag...', '地下迷宮': 'Dungeon',
    '帳號或密碼錯誤': 'Invalid username or password', '此稱號已存在': 'This name is already taken',
    '資料庫錯誤': 'Database error', '伺服器錯誤': 'Server error',
    '請填寫完整帳號同密碼呀！': 'Please enter username and password.',
    '伺服器未啟動！請檢查 Node.js (3001)': 'Server offline. Check Node.js (3001).',
    '村長': 'Village Chief', '神秘商人': 'Mystery Merchant', '教練': 'Coach',
    '賣井水的丫蒙': 'Yamon the Water Seller', '北門守衛丫義': 'Guard Yi (North Gate)',
    '東門守衛丫勇': 'Guard Yung (East Gate)', '南門守衛丫軍': 'Guard Jun (South Gate)',
    '皮卡村仲係公測階段呀～': 'Pika Village is still in beta~',
    '隨便送隻寵物你試下啦！': 'Here, take a pet to try out!',
    '想買啲稀有道具嗎？': 'Want to buy some rare items?',
    '你想學習亂射技能嗎？(答 yes)': 'Want to learn Arrow Volley? (say yes)',
    '要買啲犘拉村井水嗎？每樽 5G～': 'Buy Molai well water? 5G each~',
    '↕ 上下滑動閱讀更多': 'Scroll for more', '點擊項目查看詳情': 'Tap item for details',
    '↓ 向下移動離開': 'Move down to exit',
    '劍術精通': 'Sword Mastery', '斧術精通': 'Axe Mastery', '槍術精通': 'Spear Mastery', '弓術精通': 'Bow Mastery',
});

const content = {
    pages: {
        login: {
            title: 'Otherworld Rebirth', sign: 'Molai Adventure', username: 'Adventurer ID (Username)',
            password: 'Password', remember: 'Remember my account', start: 'Start Adventure',
        },
        register: {
            title: 'Molai Adventure', newId: 'New Adventurer ID', password: 'Password (Passkey)',
            submit: 'Sign Adventure Contract', back: 'Back to Login',
        },
        hub: {
            loading: 'Loading hero profile...', bpTitle: 'Ability Points (BP)', statusTitle: 'Stats & Status',
            remaining: 'Points left', lastLogin: 'Last login:', firstLogin: 'First login',
            enter: 'Begin Adventure', hero: 'Hero',
        },
        creation: {
            title: 'Hero Born', namePh: 'Enter adventurer name...', bpTitle: 'Ability Allocation',
            eleTitle: 'Element Attributes', eleWarn: 'Elements: Earth>Water>Fire>Wind>Earth',
            submitReady: 'Begin Adventure', submitWait: 'Complete all allocations',
            pending: 'Allocation incomplete', ready: 'Allocation complete',
        },
    },
    hud: {
        defaultMap: 'Molai Village', coords: 'Coords', initializing: 'Loading...',
        online: 'Online', systemBoot: 'System: Modular engine started!',
        chatPh: 'Type a message...', send: 'Send', book: 'Adventure Handbook', action: 'Actions',
    },
    battle: {
        attack: 'Attack', defend: 'Defend', skill: 'Skills', item: 'Items',
        position: 'Position', flee: 'Flee',
    },
    book: {
        title: 'Adventure Handbook', character: 'Character Status', equip: 'Equipment',
        pets: 'My Pets', skills: 'Skills', friends: 'Friends', loadingBag: 'Searching bag...',
        loadingPets: 'Connecting to pet server...', error: 'System Error',
        serverError: 'Cannot reach server... Check console (F12)',
    },
    shop: {
        scrollMore: 'Scroll for more', tapDetail: 'Tap item for details', exitDown: 'Move down to exit',
    },
    items,
    skills,
    monsters,
    weaponMastery: {
        sword: 'Sword Mastery', axe: 'Axe Mastery', spear: 'Spear Mastery', bow: 'Bow Mastery',
    },
    npcs: {
        '村長': { id: 'Village Chief', lines: ['Pika Village is still in beta~', 'Here, take a pet to try out!'] },
        '神秘商人': { id: 'Mystery Merchant', lines: ['Want to buy some rare items?'] },
        '教練': { id: 'Coach', lines: ['Want to learn Arrow Volley? (say yes)'] },
        '賣井水的丫蒙': { id: 'Yamon the Water Seller', lines: ['Buy Molai well water? 5G each~'] },
    },
    serverMessages: {
        '帳號或密碼錯誤': 'Invalid username or password',
        '此稱號已存在': 'This name is already taken',
        '資料庫錯誤': 'Database error',
        '伺服器錯誤': 'Server error',
        '找不到角色': 'Character not found',
        '找不到冒險者': 'Adventurer not found',
        '點數不足！': 'Not enough points!',
        '存檔成功！': 'Save successful!',
        '金幣不足': 'Not enough gold',
        'HP 已滿': 'HP is full',
        'MP 已滿，請選擇回復 HP': 'MP is full, choose HP recovery',
        '無需治療': 'No healing needed',
        '參數不全': 'Missing parameters',
        '背包沒有摩拉村井水': 'No Molai well water in bag',
        '井水數量不足': 'Not enough well water',
        '請先註冊成為冒險者': 'Please register as an adventurer first',
        '今日已經完成這個送水任務（朝早六點後重置）': 'Water delivery quest already done today (resets after 6 AM)',
    },
    byZh,
};

const out = `// English/content.js — all English strings (auto-built + translated)\nwindow.PIKA_EN = ${JSON.stringify(content, null, 2)};\n`;
fs.writeFileSync(path.join(root, 'English/content.js'), out, 'utf8');
console.log('Wrote English/content.js — items:', Object.keys(items).length, 'skills:', Object.keys(skills).length, 'monsters:', Object.keys(monsters).length, 'byZh:', Object.keys(byZh).length);
