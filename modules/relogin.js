import { sendPartyLeave, disconnectFromServer } from './network.js';

const RELOGIN_FADE_MS = 1000;
export const RELOGIN_FADE_IN_KEY = 'relogin_fade_in';

export async function returnToGameplay() {
    if (window.isInTrade && window.ActionSystem?.cancelTrade) {
        try { window.ActionSystem.cancelTrade(); } catch (_) { /* ignore */ }
    }
    if (window.isBattling && typeof window.forceCleanupBattleUi === 'function') {
        await window.forceCleanupBattleUi();
    }
    if (window.myCurrentParty) {
        sendPartyLeave();
        window.myCurrentParty = null;
    }

    let overlay = document.getElementById('relogin-fade-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'relogin-fade-overlay';
        overlay.style.cssText = [
            'position:fixed',
            'inset:0',
            'background:#000',
            'opacity:0',
            'z-index:99999',
            'pointer-events:all',
            `transition:opacity ${RELOGIN_FADE_MS}ms ease`,
        ].join(';');
        document.body.appendChild(overlay);
    }

    requestAnimationFrame(() => {
        overlay.style.opacity = '1';
    });

    setTimeout(() => {
        try { disconnectFromServer(); } catch (_) { /* ignore */ }
        sessionStorage.setItem(RELOGIN_FADE_IN_KEY, '1');
        const reloginUrl = new URL('game_play.html', window.location.href);
        reloginUrl.searchParams.set('_t', String(Date.now()));
        window.location.href = reloginUrl.toString();
    }, RELOGIN_FADE_MS);
}

/** @deprecated 使用 returnToGameplay */
export const returnToLogin = returnToGameplay;

export function playReloginFadeIn() {
    if (!sessionStorage.getItem(RELOGIN_FADE_IN_KEY)) return;
    sessionStorage.removeItem(RELOGIN_FADE_IN_KEY);

    const overlay = document.createElement('div');
    overlay.id = 'relogin-fade-in-overlay';
    overlay.style.cssText = [
        'position:fixed',
        'inset:0',
        'background:#000',
        'opacity:1',
        'z-index:99999',
        'pointer-events:none',
        `transition:opacity ${RELOGIN_FADE_MS}ms ease`,
    ].join(';');
    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            overlay.style.opacity = '0';
        });
    });

    setTimeout(() => overlay.remove(), RELOGIN_FADE_MS + 80);
}
