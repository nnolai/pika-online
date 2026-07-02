/** 打破 chat.js ↔ game.js 循環 import；game.js 啟動時 registerBattleLauncher */

let battleHandler = null;

export function registerBattleLauncher(fn) {
    battleHandler = fn;
}

export function startBattle(tierInfo) {
    if (typeof battleHandler === 'function') return battleHandler(tierInfo);
    console.warn('[battle_launcher] startBattle 尚未註冊');
}
