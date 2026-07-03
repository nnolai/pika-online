// modules/craft_mode.js — 鍛造模式頭頂 🔨 泡泡

window.isCraftMode = false;
window.craftBubbleEmoji = null;

export function setCraftMode(enabled) {
    window.isCraftMode = !!enabled;
    window.craftBubbleEmoji = enabled ? '🔨' : null;
    if (window.player) {
        window.player.isCraftMode = window.isCraftMode;
        window.player.craftBubbleEmoji = window.craftBubbleEmoji;
    }
    if (typeof window.sendPlayerState === 'function') {
        window.sendPlayerState({});
    }
}

export function initCraftMode() {
    window.setCraftMode = setCraftMode;
}
