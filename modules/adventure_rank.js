// modules/adventure_rank.js — 冒險家等級（client 共用）

export const ADVENTURE_RANK_LABELS = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];
export const ADVENTURE_RANK_THRESHOLDS = [0, 800, 4000, 20000, 100000, 500000, 2500000, 12500000];

export function computeAdvRank(reputation, isAdventurer) {
    if (!isAdventurer) {
        return { rank: 0, label: '', rankLabel: '' };
    }
    const rep = Math.max(0, Number(reputation) || 0);
    let rank = 1;
    for (let i = ADVENTURE_RANK_THRESHOLDS.length - 1; i >= 0; i--) {
        if (rep >= ADVENTURE_RANK_THRESHOLDS[i]) {
            rank = i + 1;
            break;
        }
    }
    const letter = ADVENTURE_RANK_LABELS[rank - 1] || 'F';
    return { rank, label: letter, rankLabel: `${letter}級冒險家` };
}

export function getAdvTitleLabel(player) {
    if (!player) return '';
    const isAdv = player.is_adventurer === 1 || player.is_adventurer === true;
    const show = player.show_adv_title !== 0 && player.show_adv_title !== false;
    if (!isAdv || !show) return '';
    return computeAdvRank(player.reputation || 0, true).rankLabel;
}

export function getAdventureQuestTitle(rankLabel) {
    const label = rankLabel || 'F級冒險家';
    const match = String(label).match(/^(\w+)級/);
    return match ? `${match[1]}級討伐委託` : 'F級討伐委託';
}

export function getAdventureQuestTitleFromPlayer(player) {
    if (!player) return 'F級討伐委託';
    const isAdv = player.is_adventurer === 1 || player.is_adventurer === true;
    if (!isAdv) return 'F級討伐委託';
    return getAdventureQuestTitle(computeAdvRank(player.reputation || 0, true).rankLabel);
}

export const ADVENTURE_F_QUESTS = [
    { questKey: 'adv_f_daily_251', type: 'daily', itemId: 251, qty: 10, reward: 200, monsterId: 51, itemName: '妖草曼陀羅印記', requiredRank: 1 },
    { questKey: 'adv_f_daily_202', type: 'daily', itemId: 202, qty: 10, reward: 200, monsterId: 2, itemName: '妖嬈曼陀羅印記', requiredRank: 1 },
    { questKey: 'adv_f_daily_217', type: 'daily', itemId: 217, qty: 10, reward: 200, monsterId: 17, itemName: '陽光向日葵印記', requiredRank: 1 },
    { questKey: 'adv_f_daily_220', type: 'daily', itemId: 220, qty: 10, reward: 200, monsterId: 20, itemName: '浮空蒲公英印記', requiredRank: 1 },
    { questKey: 'adv_f_reg_251', type: 'regular', itemId: 251, qty: 10, reward: 150, monsterId: 51, itemName: '妖草曼陀羅印記', requiredRank: 1 },
    { questKey: 'adv_f_reg_202', type: 'regular', itemId: 202, qty: 10, reward: 150, monsterId: 2, itemName: '妖嬈曼陀羅印記', requiredRank: 1 },
    { questKey: 'adv_f_reg_217', type: 'regular', itemId: 217, qty: 10, reward: 150, monsterId: 17, itemName: '陽光向日葵印記', requiredRank: 1 },
    { questKey: 'adv_f_reg_220', type: 'regular', itemId: 220, qty: 10, reward: 150, monsterId: 20, itemName: '浮空蒲公英印記', requiredRank: 1 },
];

export const ADVENTURE_E_QUESTS = [
    { questKey: 'adv_e_daily_201', type: 'daily', itemId: 201, qty: 10, reward: 300, monsterId: 1, itemName: '國度哥布林印記', requiredRank: 2 },
    { questKey: 'adv_e_daily_203', type: 'daily', itemId: 203, qty: 10, reward: 300, monsterId: 3, itemName: '紅帽哥布林印記', requiredRank: 2 },
    { questKey: 'adv_e_reg_201', type: 'regular', itemId: 201, qty: 10, reward: 200, monsterId: 1, itemName: '國度哥布林印記', requiredRank: 2 },
    { questKey: 'adv_e_reg_203', type: 'regular', itemId: 203, qty: 10, reward: 200, monsterId: 3, itemName: '紅帽哥布林印記', requiredRank: 2 },
];

export const ADVENTURE_D_QUESTS = [
    { questKey: 'adv_d_daily_216', type: 'daily', itemId: 216, qty: 10, reward: 400, monsterId: 16, itemName: '寒冰苔蘚印記', requiredRank: 3 },
    { questKey: 'adv_d_daily_219', type: 'daily', itemId: 219, qty: 10, reward: 400, monsterId: 19, itemName: '荊棘藤蔓印記', requiredRank: 3 },
    { questKey: 'adv_d_daily_221', type: 'daily', itemId: 221, qty: 10, reward: 400, monsterId: 21, itemName: '虎紋大黃蜂印記', requiredRank: 3 },
    { questKey: 'adv_d_daily_227', type: 'daily', itemId: 227, qty: 10, reward: 400, monsterId: 27, itemName: '劇毒蠍子印記', requiredRank: 3 },
    { questKey: 'adv_d_daily_228', type: 'daily', itemId: 228, qty: 10, reward: 400, monsterId: 28, itemName: '跳躍蝗蟲印記', requiredRank: 3 },
    { questKey: 'adv_d_reg_216', type: 'regular', itemId: 216, qty: 10, reward: 200, monsterId: 16, itemName: '寒冰苔蘚印記', requiredRank: 3 },
    { questKey: 'adv_d_reg_219', type: 'regular', itemId: 219, qty: 10, reward: 200, monsterId: 19, itemName: '荊棘藤蔓印記', requiredRank: 3 },
    { questKey: 'adv_d_reg_221', type: 'regular', itemId: 221, qty: 10, reward: 200, monsterId: 21, itemName: '虎紋大黃蜂印記', requiredRank: 3 },
    { questKey: 'adv_d_reg_227', type: 'regular', itemId: 227, qty: 10, reward: 200, monsterId: 27, itemName: '劇毒蠍子印記', requiredRank: 3 },
    { questKey: 'adv_d_reg_228', type: 'regular', itemId: 228, qty: 10, reward: 200, monsterId: 28, itemName: '跳躍蝗蟲印記', requiredRank: 3 },
];

export const ADVENTURE_C_QUESTS = [
    { questKey: 'adv_c_daily_229', type: 'daily', itemId: 229, qty: 10, reward: 600, monsterId: 29, itemName: '潛水龍蝨印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_223', type: 'daily', itemId: 223, qty: 10, reward: 600, monsterId: 23, itemName: '鐮刀螳螂印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_224', type: 'daily', itemId: 224, qty: 10, reward: 600, monsterId: 24, itemName: '冰晶蟬印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_235', type: 'daily', itemId: 235, qty: 10, reward: 600, monsterId: 35, itemName: '鋼鐵野豬印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_218', type: 'daily', itemId: 218, qty: 10, reward: 700, monsterId: 18, itemName: '迷幻大王花印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_214', type: 'daily', itemId: 214, qty: 10, reward: 700, monsterId: 14, itemName: '劇毒磨菇印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_230', type: 'daily', itemId: 230, qty: 10, reward: 700, monsterId: 30, itemName: '金屬甲蟲印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_237', type: 'daily', itemId: 237, qty: 10, reward: 700, monsterId: 37, itemName: '熔岩犬印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_215', type: 'daily', itemId: 215, qty: 10, price: 800, npcId: 15, itemName: '翠綠豌豆射手印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_231', type: 'daily', itemId: 231, qty: 10, price: 800, npcId: 31, itemName: '狂暴灰熊印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_238', type: 'daily', itemId: 238, qty: 10, price: 800, npcId: 38, itemName: '潮汐海豹印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_222', type: 'daily', itemId: 222, qty: 10, price: 800, npcId: 22, itemName: '鎧甲獨角仙印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_232', type: 'daily', itemId: 232, qty: 10, price: 900, npcId: 32, itemName: '疾風之狼印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_225', type: 'daily', itemId: 225, qty: 10, price: 900, npcId: 25, itemName: '噴火蟻印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_233', type: 'daily', itemId: 233, qty: 10, price: 900, npcId: 33, itemName: '雪地白狐印記', requiredRank: 4 },
    { questKey: 'adv_c_daily_253', type: 'daily', itemId: 253, qty: 10, price: 900, npcId: 53, itemName: '潮汐浪狗印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_229', type: 'regular', itemId: 229, qty: 10, reward: 300, monsterId: 29, itemName: '潛水龍蝨印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_223', type: 'regular', itemId: 223, qty: 10, reward: 300, monsterId: 23, itemName: '鐮刀螳螂印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_224', type: 'regular', itemId: 224, qty: 10, reward: 300, monsterId: 24, itemName: '冰晶蟬印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_235', type: 'regular', itemId: 235, qty: 10, reward: 300, monsterId: 35, itemName: '鋼鐵野豬印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_218', type: 'regular', itemId: 218, qty: 10, reward: 350, monsterId: 18, itemName: '迷幻大王花印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_214', type: 'regular', itemId: 214, qty: 10, reward: 350, monsterId: 14, itemName: '劇毒磨菇印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_230', type: 'regular', itemId: 230, qty: 10, reward: 350, monsterId: 30, itemName: '金屬甲蟲印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_237', type: 'regular', itemId: 237, qty: 10, reward: 350, monsterId: 37, itemName: '熔岩犬印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_215', type: 'regular', itemId: 215, qty: 10, price: 400, npcId: 15, itemName: '翠綠豌豆射手印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_231', type: 'regular', itemId: 231, qty: 10, price: 400, npcId: 31, itemName: '狂暴灰熊印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_238', type: 'regular', itemId: 238, qty: 10, price: 400, npcId: 38, itemName: '潮汐海豹印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_222', type: 'regular', itemId: 222, qty: 10, price: 400, npcId: 22, itemName: '鎧甲獨角仙印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_232', type: 'regular', itemId: 232, qty: 10, price: 450, npcId: 32, itemName: '疾風之狼印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_225', type: 'regular', itemId: 225, qty: 10, price: 450, npcId: 25, itemName: '噴火蟻印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_233', type: 'regular', itemId: 233, qty: 10, price: 450, npcId: 33, itemName: '雪地白狐印記', requiredRank: 4 },
    { questKey: 'adv_c_reg_253', type: 'regular', itemId: 253, qty: 10, price: 450, npcId: 53, itemName: '潮汐浪狗印記', requiredRank: 4 },
];


export const ADVENTURE_B_QUESTS = [
    { questKey: 'adv_b_daily_226', type: 'daily', itemId: 226, qty: 10, price: 1000, npcId: 26, itemName: '幻紫蝴蝶印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_213', type: 'daily', itemId: 213, qty: 10, price: 1000, npcId: 13, itemName: '烈焰食人花印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_236', type: 'daily', itemId: 236, qty: 10, price: 1000, npcId: 36, itemName: '幻影豹印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_246', type: 'daily', itemId: 246, qty: 10, price: 1000, npcId: 46, itemName: '翡翠幼龍印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_248', type: 'daily', itemId: 248, qty: 10, price: 1100, npcId: 48, itemName: '冰霜之翼印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_234', type: 'daily', itemId: 234, qty: 10, price: 1100, npcId: 34, itemName: '劍齒虎印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_247', type: 'daily', itemId: 247, qty: 10, price: 1100, npcId: 47, itemName: '烈陽龍印記', requiredRank: 5 },
    { questKey: 'adv_b_daily_240', type: 'daily', itemId: 240, qty: 10, price: 1100, npcId: 40, itemName: '智慧之猿印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_226', type: 'regular', itemId: 226, qty: 10, price: 500, npcId: 26, itemName: '幻紫蝴蝶印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_213', type: 'regular', itemId: 213, qty: 10, price: 500, npcId: 13, itemName: '烈焰食人花印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_236', type: 'regular', itemId: 236, qty: 10, price: 500, npcId: 36, itemName: '幻影豹印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_246', type: 'regular', itemId: 246, qty: 10, price: 500, npcId: 46, itemName: '翡翠幼龍印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_248', type: 'regular', itemId: 248, qty: 10, price: 550, npcId: 48, itemName: '冰霜之翼印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_234', type: 'regular', itemId: 234, qty: 10, price: 550, npcId: 34, itemName: '劍齒虎印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_247', type: 'regular', itemId: 247, qty: 10, price: 550, npcId: 47, itemName: '烈陽龍印記', requiredRank: 5 },
    { questKey: 'adv_b_reg_240', type: 'regular', itemId: 240, qty: 10, price: 550, npcId: 40, itemName: '智慧之猿印記', requiredRank: 5 },
];

export const ADVENTURE_A_QUESTS = [
    { questKey: 'adv_a_daily_212', type: 'daily', itemId: 212, qty: 10, price: 1200, npcId: 12, itemName: '枯木衛兵印記', requiredRank: 6 },
    { questKey: 'adv_a_daily_239', type: 'daily', itemId: 239, qty: 10, price: 1200, npcId: 39, itemName: '雷鳴金剛印記', requiredRank: 6 },
    { questKey: 'adv_a_daily_208', type: 'daily', itemId: 208, qty: 10, price: 1200, npcId: 8, itemName: '異教徒印記', requiredRank: 6 },
    { questKey: 'adv_a_daily_252', type: 'daily', itemId: 252, qty: 10, price: 1200, npcId: 52, itemName: '幻影狼印記', requiredRank: 6 },
    { questKey: 'adv_a_reg_212', type: 'regular', itemId: 212, qty: 10, price: 600, npcId: 12, itemName: '枯木衛兵印記', requiredRank: 6 },
    { questKey: 'adv_a_reg_239', type: 'regular', itemId: 239, qty: 10, price: 600, npcId: 39, itemName: '雷鳴金剛印記', requiredRank: 6 },
    { questKey: 'adv_a_reg_208', type: 'regular', itemId: 208, qty: 10, price: 600, npcId: 8, itemName: '異教徒印記', requiredRank: 6 },
    { questKey: 'adv_a_reg_252', type: 'regular', itemId: 252, qty: 10, price: 600, npcId: 52, itemName: '幻影狼印記', requiredRank: 6 },
];

export const ADVENTURE_QUEST_TIERS = [ADVENTURE_A_QUESTS, ADVENTURE_B_QUESTS, ADVENTURE_C_QUESTS, ADVENTURE_D_QUESTS, ADVENTURE_E_QUESTS, ADVENTURE_F_QUESTS];
export const ADVENTURE_ALL_QUESTS = ADVENTURE_QUEST_TIERS.flat();
