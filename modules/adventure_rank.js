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

export const ADVENTURE_QUEST_TIERS = [ADVENTURE_E_QUESTS, ADVENTURE_F_QUESTS];
export const ADVENTURE_ALL_QUESTS = ADVENTURE_QUEST_TIERS.flat();
