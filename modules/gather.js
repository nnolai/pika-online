// modules/gather.js — 伐木／挖礦採集鎖定模式（仿加入隊伍點選）

window.isGatherTargetMode = false;
window.gatherSkillKey = null;
window.battleBubbleEmoji = null;

export const GATHER_SKILL_EMOJI = {
    life_logging: '🪓',
    life_mining: '⛏️',
    life_threading: '🧵',
    life_fur_hunting: '🦌',
};

export function getGatherSkillEmoji(skillKey) {
    return GATHER_SKILL_EMOJI[skillKey] || null;
}

export function resolveBattleBubbleEmoji(tierInfo) {
    if (tierInfo?.gatherBattle) {
        return GATHER_SKILL_EMOJI[tierInfo.gatherSkillKey] || '🪓';
    }
    return '⚔️';
}

export function setBattleBubbleEmoji(emoji) {
    window.battleBubbleEmoji = emoji || null;
}

export function clearBattleBubbleEmoji() {
    window.battleBubbleEmoji = null;
}

export function setGatherTargetMode(enabled, skillKey = null) {
    window.isGatherTargetMode = !!enabled;
    window.gatherSkillKey = enabled ? skillKey : null;
    if (enabled) {
        if (typeof window.setJoinMode === 'function') window.setJoinMode(false);
        if (typeof window.setFriendMode === 'function') window.setFriendMode(false);
        if (typeof window.setTradeMode === 'function') window.setTradeMode(false);
        if (typeof window.setPvpMode === 'function') window.setPvpMode(false);
    }
    const canvas = document.getElementById('gCanvas');
    if (canvas) {
        const anyMode = enabled || window.isJoinMode || window.isFriendMode || window.isTradeMode || window.isPvpMode;
        canvas.style.cursor = anyMode ? 'crosshair' : 'default';
    }
    if (typeof window.syncInteractionModeBanner === 'function') {
        window.syncInteractionModeBanner();
    }
}

export function initGather() {
    window.setGatherTargetMode = setGatherTargetMode;
    window.setBattleBubbleEmoji = setBattleBubbleEmoji;
    window.clearBattleBubbleEmoji = clearBattleBubbleEmoji;
    window.getGatherSkillEmoji = getGatherSkillEmoji;
}
