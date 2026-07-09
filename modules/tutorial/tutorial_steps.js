/** 新手教學步驟定義與繁體中文對白 */

export const TUTORIAL_SESSION_KEY = 'pika_tutorial_session';

export const TUTORIAL_STEPS = [
    'prompt', 'spawn_guide', 'click_chief', 'after_chief', 'open_book', 'equip_gear', 'equip_tip',
    'open_pets', 'deploy_pet', 'zoom_out', 'zoom_in', 'zoom_done', 'party_exp_talk',
    'open_action', 'join_party_mode', 'click_guide', 'party_formed', 'follow_east', 'enter_map004',
    'dungeon_rotate', 'dungeon_zoom', 'dungeon_tip', 'walk_encounter', 'battle_start', 'battle_position', 'battle_attack', 'battle_win',
    'add_bp', 'logout_town', 'hospital', 'sell_mark', 'water_intro', 'buy_water',
    'guard_north', 'guard_east', 'guard_south', 'choose_class', 'learn_skill',
    'adventure_quest', 'passive_intro', 'pet_shop_intro', 'reward_ring', 'complete',
];

export const TUTORIAL_DIALOGUE = {
    prompt: {
        title: '歡迎嚟到摩拉村！',
        body: '你係新嚟嘅轉生者嗎？我可以帶你熟悉基本操作。',
    },
    spawn_guide: {
        lines: ['哈囉！我係新手解說員～', '今次由我帶你行一轉，包你很快上手！', '跟住我指示做就得，唔使急～'],
        banner: '解說員已加入',
    },
    click_chief: {
        lines: ['首先，每位新勇者都要去搵村長報到。', '村長會送一套「垃圾初心者套裝」同一隻新手妖草畀你。', '名字雖然難聽，但總好過甚麼都冇～快啲點擊村長啦！'],
        banner: '👆 點擊地圖上嘅村長',
        lockMove: true,
    },
    after_chief: {
        lines: ['收好禮包啦！套裝同寵物都喺背包度。', '下一步，我教你點樣裝備同派出寵物出戰。'],
    },
    open_book: {
        lines: ['左下角嗰個 📜 係冒險手冊（Book）。', '所有人物狀態、裝備、寵物、登出都喺度。', '試下按一下開佢！'],
        banner: '📜 按左下角冒險手冊',
        spotlight: '#shortcut-book-btn',
    },
    equip_gear: {
        lines: ['入去「裝備物品」，將村長送嘅劍、衣、帽、鞋都穿上。', '裝備之後攻防會即刻提升，唔好懶～', '四件都戴齊先可以繼續！'],
        banner: '👆 點「裝備物品」→ 穿上套裝（4 件）',
        spotlight: '#book-menu-equip',
        tip: '小提示：武器同防具有耐久度，打爛就要去店舖買新嘅。',
    },
    open_pets: {
        lines: ['裝備搞掂！跟住去派寵物出戰～', '已幫你返回主選單，點「我的寵物」睇新手妖草。', '試下按一下！'],
        banner: '⬅️ 已返回主選單 · 點「我的寵物」',
        spotlight: '#book-menu-pets',
    },
    deploy_pet: {
        lines: ['搵新手妖草，按「出戰」！', '出戰後佢會跟住你行，同你並肩作戰。', '寵物出戰會自動佔 2 號前排位～'],
        banner: '👆 按妖草嘅「出戰」',
        spotlight: '.tutorial-pet-deploy-btn',
    },
    zoom_out: {
        lines: ['而家教你調整畫面～', '滾輪向下，或者雙指 pinch 合埋，可以縮細畫面。', '試下縮細少少就得！'],
        banner: '⬇️ 滾輪向下 / pinch 合埋 → 縮細畫面',
    },
    zoom_in: {
        lines: ['跟住教放大～', '滾輪向上，或者雙指 pinch 分開，可以放大畫面。', '試下放大少少就得！'],
        banner: '⬆️ 滾輪向上 / pinch 分開 → 放大畫面',
    },
    zoom_done: {
        lines: ['✅ 試過縮細同放大啦，以後隨時可以調視野。', '接下來最重要——組隊去地下城冒險！', '一個人打怪慢，搵朋友組隊會快好多～'],
    },
    party_exp_talk: {
        lines: [
            '組隊有兩個必讀規則，記住就唔會蝕底！',
            '【尾刀機制】每隻怪嘅 EXP 只會俾最後一擊嘅角色或寵物，唔係平均分！',
            '想升級快？就要搶尾刀，或者同隊友分工——你打輔助、隊友專尾刀都得！',
            '【組隊加成】打贏之後，全場參戰者同寵物都會額外獲得 EXP 加成！',
            '1 人 10%、2 人 15%、3 人 20%、4 人 25%、5 人最高 30%！',
            '加成按全場擊殺 EXP 總和計，人越多升級越快～',
            '所以唔好一個人悶悶地刷，快啲搵朋友一齊去地下城啦！',
        ],
        confirmLabel: '明白',
    },
    open_action: {
        lines: ['右下角 ⚡ 係行動選單。', '交易、加入隊伍、切磋都喺度。', '按開佢先～'],
        banner: '⚡ 按右下角行動選單',
        spotlight: '#shortcut-action-btn',
    },
    join_party_mode: {
        lines: ['揀加入隊伍。', '之後點選想跟嘅隊長，就可以組隊同行。', '今次我親自做你隊長！'],
        banner: '選擇「加入隊伍」',
        spotlight: '#action-menu-join-party',
    },
    click_guide: {
        lines: ['而家點我（新手解說員）加入隊伍～', '組隊之後你要跟緊隊長行，唔好掉隊！'],
        banner: '👆 點擊新手解說員加入隊伍',
    },
    party_formed: {
        lines: ['組隊成功！我係隊長，你跟住我行就得。', '隊伍行路會排成一條火車，好得意㗎～', '等陣入咗隱藏迷宮（地下城），記得保持跟隊，唔好亂走！'],
        banner: '跟緊隊長向東行',
    },
    follow_east: {
        lines: ['摩拉村東面有入口去 map004 隱藏迷宮——呢度就係大家組隊練級嘅熱點！', '地下城每行一步都有機會遇敵，5 人滿隊打贏有 30% EXP 加成！', '跟住我向東行，唔使你自己認路～'],
    },
    enter_map004: {
        lines: ['到啦！呢度就係 map004 隱藏迷宮第一層～', '平時同朋友組隊，由隊長帶隊行就係咁。', '迷宮係 3D 視角，同村莊唔同，小心唔好暈～'],
    },
    dungeon_rotate: {
        lines: ['地下城用 3D 鏡頭，同摩拉村唔同！', '用手指按住畫面拖曳（電腦就按住滑鼠拖），可以轉轉睇四周。', '試下轉少少～'],
        banner: '👆 按住畫面拖曳 · 轉動視角',
    },
    dungeon_zoom: {
        lines: ['跟住教縮放～', '滑鼠滾輪，或者雙指 pinch，可以放大同縮細。', '試下放大大約、再縮細少少就得！'],
        banner: '🔍 滾輪 / 雙指 pinch · 放大縮細',
    },
    dungeon_tip: {
        lines: ['小提示：迷宮每行一步都有 6% 遇敵率，記得帶夠補給。', '尾刀先係你個人 EXP 來源，組隊加成就係全隊額外福利——兩樣都要！'],
    },
    walk_encounter: {
        lines: ['睇住，我先行兩步～', '迷宮入面隨時會遇敵，唔使驚！', '我喺度，會幫你嘅～'],
        banner: '解說員示範向前行（即將遇敵）',
        lockMove: false,
    },
    battle_start: {
        lines: ['遇敵啦！一隻 Lv1 妖草曼陀羅～', '戰鬥係回合制：你同寵物輪流行動。', '我企 3 號位做隊長，你係隊員～'],
    },
    battle_position: {
        lines: [
            '戰鬥入面可以按「位置」自己調位，亦可以出技能同防禦。',
            '記住：防禦可以減傷，但防禦時無法閃避敵人攻擊！',
            '我每回合都會幫大家回血，放心打啦～',
        ],
    },
    battle_attack: {
        lines: ['跟住按攻擊，再點選敵人。', '打中佢就會扣 HP，多打幾下就贏！'],
        banner: '按「攻擊」→ 點敵人',
    },
    battle_win: {
        level2Lines: [
            '贏啦！做得好～',
            '每隻怪嘅 EXP 只計尾刀——今次無論你定寵物打死，經驗都計落你度。',
            '如果同真人組隊，就要同隊友協調邊個搶尾刀啦！',
            '你而家應該升咗 Lv2，仲有 5 點 BP 可以分配！',
        ],
        banner: '按左下角 Book 加 BP',
        confirmLabel: '明白',
    },
    add_bp: {
        lines: ['剛教學完，再按 Book 開手冊～', '揀「人物狀態」，把 5 點 BP 加晒。', '加晒 5 點先繼續！'],
        banner: 'Book → 人物 → 加晒 5 點 BP',
        spotlight: '#book-menu-status',
    },
    logout_town: {
        lines: ['跟住用 Book 嘅登出回城。', '登出會返摩拉村復活點，HP/MP 都會回滿。', '平時想休息或者換裝備都可以咁做～'],
        banner: 'Book → 登出回城',
        spotlight: '#book-menu-logout',
    },
    hospital: {
        lines: ['跟住我帶你去醫院～', '以後打輸或者寵物力竭，就要嚟呢度。', '入到去先幫自己回 HP，再幫寵物全恢復！'],
        banner: '跟解說員去醫院',
    },
    sell_mark: {
        lines: ['跟住去武器店～', '打完怪會掉印記，可以賣錢換啟動資金。', '將剛打嘅妖草曼陀羅印記賣咗佢！'],
        banner: '跟解說員去武器店 → 賣印記',
    },
    water_intro: {
        lines: ['跟住教你賺快錢嘅日常——送水任務！', '買井水送去南北東三門守衛，每次有 100G 獎勵。', '任務每日早上 6 點重置，一日做一次～', '我先俾你 15G，夠買 3 支水！'],
    },
    buy_water: {
        lines: ['跟住我搵賣井水的丫蒙～', '買 3 支摩拉村井水，每支 5G。', '三個守衛各要一支，所以要買齊 3 支！'],
        banner: '跟解說員買 3 支井水（5G×3=15G）',
    },
    guard_north: { lines: ['跟住我去北門守衛丫義～', '點佢，再確認送水。'], banner: '跟解說員去北門守衛' },
    guard_east: { lines: ['跟住我去東門守衛丫勇！'], banner: '跟解說員去東門守衛' },
    guard_south: { lines: ['最後——跟我去南門守衛丫軍！', '三個送晒，今日送水任務就完成啦～'], banner: '跟解說員去南門守衛' },
    choose_class: {
        title: '選擇你的道路',
        body: '勇者——近身物理，學連擊。\n法師——遠程魔法，學閃電魔法。',
        options: [{ id: 'warrior', label: '勇者（連擊）' }, { id: 'mage', label: '法師（閃電魔法）' }],
    },
    learn_skill_warrior: {
        lines: ['勇者就去武器店學連擊！', '連擊會隨機打多段，適合近戰。', '學咗之後 Book 技能頁會見到佢。'],
        banner: '跟解說員去武器店 → 學連擊',
    },
    learn_skill_mage: {
        lines: ['法師就去魔術店學閃電魔法！', '閃電係風屬性，對怕風嘅敵人特別有效。'],
        banner: '跟解說員去魔術店 → 學閃電魔法',
    },
    adventure_quest: {
        lines: ['帶你去冒險者旅館睇討伐任務！', '登記做冒險者之後，可以接任務賺聲望同獎勵。', '討伐任務會叫你打指定怪物或者交印記～'],
        banner: '跟解說員去冒險者旅館 → 討伐任務 → 註冊',
    },
    passive_intro: {
        lines: ['除咗主動技能，仲有被動技能強化戰力！', '冒險者旅館同防具店都有得學——加 HP、加防、加 MP 回復等等。', '有錢記得去睇下，積少成多！'],
        confirmLabel: '明白',
    },
    pet_shop_intro: {
        lines: ['最後去寵物店～', '有多餘錢可以強化寵物，或者買指令書教寵物 AI。', '寵物強咗，你打迷宮會輕鬆好多！'],
        confirmLabel: '明白',
    },
    reward_ring: {
        lines: ['教學完啦！呢個係送俾你嘅新手戒指～', '+50 HP、+50 MP、+10 攻、+5 防、+5 敏，幫你起步！', '去 Book 裝備物品，戴喺飾品欄就得。', '呢隻戒指不可交易，專屬於你！'],
        banner: '領取新手戒指',
    },
    complete: {
        lines: [
            '恭喜！新手教學完成～',
            '你已經識點裝備、組隊、打怪、做日常同學技能。',
            '下一步就去搵朋友組隊，一齊刷地下城啦！',
            '5 人滿隊有 30% EXP 加成，配合尾刀分工，升級速度會快好多～',
            '摩拉村以外仲有好多冒險等緊你，加油啦勇者！拜拜～',
        ],
    },
};

export function getStepIndex(stepId) {
    return TUTORIAL_STEPS.indexOf(stepId);
}

export function getNextStep(stepId) {
    if (stepId === 'zoom_in') return 'party_exp_talk';
    const i = getStepIndex(stepId);
    if (i < 0 || i >= TUTORIAL_STEPS.length - 1) return null;
    return TUTORIAL_STEPS[i + 1];
}

export function getStepDialogue(stepId) {
    if (stepId === 'learn_skill') return null;
    return TUTORIAL_DIALOGUE[stepId] || null;
}