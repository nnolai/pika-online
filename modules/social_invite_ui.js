/**
 * Social invite popup UI (party / trade / pvp / friend)
 */
(function () {
  'use strict';

  const TYPE_LABEL = {
    party: '組隊邀請',
    trade: '交易邀請',
    pvp: '對戰邀請',
    friend: '好友邀請',
  };

  let overlayEl = null;

  function ensureOverlay() {
    if (overlayEl) return overlayEl;
    overlayEl = document.createElement('div');
    overlayEl.id = 'social-invite-overlay';
    overlayEl.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:99999', 'display:none',
      'align-items:center', 'justify-content:center',
      'background:rgba(0,0,0,0.45)', 'font-family:Microsoft JhengHei,sans-serif',
    ].join(';');
    overlayEl.innerHTML = `
      <div style="background:linear-gradient(180deg,#f5e6c4,#e8d4a8);border:3px solid #8a6f48;border-radius:12px;
        padding:18px 20px;min-width:260px;max-width:90vw;box-shadow:0 8px 24px rgba(0,0,0,0.4);color:#3d2514;">
        <div id="social-invite-title" style="font-weight:bold;font-size:15px;margin-bottom:8px;"></div>
        <div id="social-invite-msg" style="font-size:13px;margin-bottom:14px;line-height:1.4;"></div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="social-invite-accept" type="button"
            style="flex:1;padding:8px;border:none;border-radius:8px;background:#5a8f5a;color:#fff;font-weight:bold;cursor:pointer;">同意</button>
          <button id="social-invite-deny" type="button"
            style="flex:1;padding:8px;border:none;border-radius:8px;background:#a55;color:#fff;font-weight:bold;cursor:pointer;">拒絕</button>
        </div>
      </div>`;
    document.body.appendChild(overlayEl);
    return overlayEl;
  }

  function hideInvite() {
    if (overlayEl) overlayEl.style.display = 'none';
  }

  function showInvite(data) {
    const el = ensureOverlay();
    const title = el.querySelector('#social-invite-title');
    const msg = el.querySelector('#social-invite-msg');
    title.textContent = TYPE_LABEL[data.type] || '邀請';
    msg.textContent = data.message || `${data.fromName || '玩家'} 向你發出邀請`;
    el.style.display = 'flex';

    const acceptBtn = el.querySelector('#social-invite-accept');
    const denyBtn = el.querySelector('#social-invite-deny');
    const respond = (accept) => {
      hideInvite();
      if (typeof window.sendSocialInviteResponse === 'function') {
        window.sendSocialInviteResponse(data.inviteId, accept);
      }
    };
    acceptBtn.onclick = () => respond(true);
    denyBtn.onclick = () => respond(false);
  }

  function onInviteResult(data) {
    if (!data) return;
    const text = data.accepted
      ? (data.message || '對方已答應邀請')
      : (data.reason || '邀請被拒絕');
    import('./modules/chat.js').then((m) => {
      if (typeof m.addSystemChatMessage === 'function') m.addSystemChatMessage(text);
    }).catch(() => console.log('[invite]', text));
  }

  window.SocialInviteUI = {
    show: showInvite,
    hide: hideInvite,
    onResult: onInviteResult,
  };
})();
