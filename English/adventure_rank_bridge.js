// English/adventure_rank_bridge.js — English quest item names + rank labels
import {
    ADVENTURE_RANK_LABELS,
    ADVENTURE_RANK_THRESHOLDS,
    ADVENTURE_F_QUESTS as _F,
    ADVENTURE_E_QUESTS as _E,
    ADVENTURE_D_QUESTS as _D,
    ADVENTURE_C_QUESTS as _C,
    ADVENTURE_B_QUESTS as _B,
    ADVENTURE_A_QUESTS as _A,
    computeAdvRank as _computeAdvRank,
    getAdvTitleLabel as _getAdvTitleLabel,
    getAdventureQuestTitle as _getAdventureQuestTitle,
    getAdventureQuestTitleFromPlayer as _getAdventureQuestTitleFromPlayer,
} from '../modules/adventure_rank.js';

export { ADVENTURE_RANK_LABELS, ADVENTURE_RANK_THRESHOLDS };

function tx(text) {
    if (window.PIKA_LANG !== 'en' || !text) return text;
    if (typeof window.PIKA_translateLine === 'function') return window.PIKA_translateLine(text);
    return typeof window.tx === 'function' ? window.tx(text) : text;
}

function translateItemName(itemId, fallback) {
    if (window.PIKA_LANG !== 'en' || !window.PIKA_EN) return fallback;
    const catalog = window.PIKA_EN.items && window.PIKA_EN.items[String(itemId)];
    if (catalog && catalog.name) return catalog.name;
    return tx(fallback);
}

function translateQuest(quest) {
    return Object.assign({}, quest, {
        itemName: translateItemName(quest.itemId, quest.itemName),
    });
}

export const ADVENTURE_F_QUESTS = _F.map(translateQuest);
export const ADVENTURE_E_QUESTS = _E.map(translateQuest);
export const ADVENTURE_D_QUESTS = _D.map(translateQuest);
export const ADVENTURE_C_QUESTS = _C.map(translateQuest);
export const ADVENTURE_B_QUESTS = _B.map(translateQuest);
export const ADVENTURE_A_QUESTS = _A.map(translateQuest);
export const ADVENTURE_QUEST_TIERS = [ADVENTURE_A_QUESTS, ADVENTURE_B_QUESTS, ADVENTURE_C_QUESTS, ADVENTURE_D_QUESTS, ADVENTURE_E_QUESTS, ADVENTURE_F_QUESTS];
export const ADVENTURE_ALL_QUESTS = ADVENTURE_QUEST_TIERS.flat();

export function computeAdvRank(reputation, isAdventurer) {
    const result = _computeAdvRank(reputation, isAdventurer);
    if (!result.rankLabel) return result;
    return Object.assign({}, result, { rankLabel: tx(result.rankLabel) });
}

export function getAdvTitleLabel(player) {
    return tx(_getAdvTitleLabel(player));
}

export function getAdventureQuestTitle(rankLabel) {
    return tx(_getAdventureQuestTitle(rankLabel));
}

export function getAdventureQuestTitleFromPlayer(player) {
    return tx(_getAdventureQuestTitleFromPlayer(player));
}
