import { allPlayers } from './network.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';

function getMyCharId() {
    const ud = JSON.parse(localStorage.getItem('game_user_data') || '{}');
    return ud.char_id || ud.id || null;
}

function getMyCharName() {
    const ud = JSON.parse(localStorage.getItem('game_user_data') || '{}');
    return ud.char_name || window.player?.name || '玩家';
}

async function notifySystemChat(message) {
    const { addSystemChatMessage } = await import('./chat.js');
    addSystemChatMessage(message);
}

function notifyToast(msg, tone) {
    if (typeof window.toast === 'function') window.toast(msg, tone ? { tone } : undefined);
    else alert(msg);
}

export function setFriendMode(enabled) {
    window.isFriendMode = !!enabled;
    if (enabled) {
        window.isJoinMode = false;
        if (typeof window.setJoinMode === 'function') window.setJoinMode(false);
        if (typeof window.setTradeMode === 'function') window.setTradeMode(false);
        if (typeof window.setPvpMode === 'function') window.setPvpMode(false);
        if (typeof window.setGatherTargetMode === 'function') window.setGatherTargetMode(false);
    }
    const canvas = document.getElementById('gCanvas');
    if (canvas) {
        const anyMode = enabled || window.isJoinMode || window.isTradeMode || window.isPvpMode || window.isGatherTargetMode;
        canvas.style.cursor = anyMode ? 'crosshair' : 'default';
    }
    if (typeof window.syncInteractionModeBanner === 'function') {
        window.syncInteractionModeBanner();
    }
}

export async function addFriendByCharId(targetCharId, targetName) {
    const charId = getMyCharId();
    if (!charId) {
        notifyToast('請先登入', 'error');
        return { success: false };
    }
    try {
        const res = await fetch(`${API_BASE}/friends/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, targetCharId }),
        });
        const data = await res.json();
        if (data.success) {
            const name = data.targetName || targetName || '對方';
            await notifySystemChat(`已成功將【${name}】加為好友`);
            notifyToast(`已將【${name}】加為好友`, 'ok');
        } else {
            notifyToast(data.message || '加好友失敗', 'error');
        }
        return data;
    } catch (err) {
        notifyToast('加好友失敗：' + err.message, 'error');
        return { success: false };
    }
}

export async function handleFriendModeClick(targetId) {
    const p = allPlayers[targetId];
    if (!p || !p.char_id) {
        notifyToast('無法取得對方角色資料，請點擊其他玩家');
        return;
    }
    const myCharId = getMyCharId();
    if (p.char_id === myCharId) {
        notifyToast('無法加自己為好友', 'error');
        return;
    }
    setFriendMode(false);
    await addFriendByCharId(p.char_id, p.char_name || p.name);
}

export function initFriends() {
    window.setFriendMode = setFriendMode;
    window.handleFriendModeClick = handleFriendModeClick;
    window.addFriendByCharId = addFriendByCharId;
}

export function onFriendMessage(callback) {
    window._onFriendMessageCb = callback;
}

export function onFriendAdded(callback) {
    window._onFriendAddedCb = callback;
}

export function dispatchFriendMessage(data) {
    if (typeof window._onFriendMessageCb === 'function') {
        window._onFriendMessageCb(data);
    }
    if (window.BookSystem?.onFriendMessageReceived) {
        window.BookSystem.onFriendMessageReceived(data);
    }
}

export function dispatchFriendAdded(data) {
    if (typeof window._onFriendAddedCb === 'function') {
        window._onFriendAddedCb(data);
    }
}
