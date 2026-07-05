// modules/village_chief_gift.js — 村長一次性初心者禮包（monster_056 + item 27–30）

import { player } from './player.js';
import { playNpcLines } from './rendering.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const LINE_DELAY = 2500;

const GIFT_LINES = [
    '呵……又一位轉生黎摩拉村嘅勇者？',
    '近年轉生者太多，倉庫都快塞爆啦。',
    '按村規，每位初到嘅勇者都可以拎一份「垃圾初心者套裝」。',
    '老實講，數值真係好垃圾，穿咗同冇穿差唔多……',
    '再送埋一隻新手妖草畀你，當係少少意思，收好啦！',
];

const WELCOME_LINES = [
    '歡迎嚟到摩拉村！',
    '轉生者愈嚟愈多，村入面都熱鬧咗。',
    '有危險可以去北門外，記得帶補給。',
    '祝你在摩拉村嘅冒險順利～',
];

const REASON_LINES = {
    pet_full: '你身上寵物已經滿咗（最多 5 隻），清出空位再嚟搵我啦。',
    bag_full: '你背包空位唔夠呀！套裝要 4 格（劍同三防具），整理一下再嚟啦。',
    both_full: '寵物欄同背包都塞爆啦！要清 1 個寵物位同 4 個背包格，先可以拎初心者禮包。',
};

function questTx(text) {
    if (!text || typeof text !== 'string') return text;
    if (typeof window.PIKA_translateLine === 'function') {
        const out = window.PIKA_translateLine(text);
        if (out !== text) return out;
    }
    if (typeof window.tx === 'function') return window.tx(text);
    return text;
}

function getUsername() {
    if (player.username) return player.username;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').username || null;
    } catch {
        return null;
    }
}

function getCharId() {
    if (player.char_id) return player.char_id;
    try {
        const data = JSON.parse(localStorage.getItem('game_user_data') || '{}');
        return data.char_id || data.id || null;
    } catch {
        return null;
    }
}

function pickRandom(arr, n = 2) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, Math.min(n, copy.length));
}

function showLines(npc, lines, onDone) {
    playNpcLines(npc, lines.map(questTx), { onComplete: onDone, lineDelay: LINE_DELAY });
}

function showBubble(npc, text) {
    showLines(npc, [text]);
}

async function fetchGiftStatus(charId, username) {
    const qs = new URLSearchParams({ charId: String(charId), username });
    const res = await fetch(`${API_BASE}/village-chief-gift-status?${qs}`);
    if (!res.ok) return null;
    return res.json();
}

async function syncInventoryCache(username) {
    if (!username) return;
    try {
        const res = await fetch(`${API_BASE}/get-inventory?username=${encodeURIComponent(username)}`);
        if (!res.ok) return;
        const dbItems = await res.json();
        if (!Array.isArray(dbItems)) return;

        if (!window.playerInventory) window.playerInventory = new Array(20).fill(null);
        else window.playerInventory.fill(null);

        dbItems.forEach((item) => {
            const slot = parseInt(item.slot_id, 10);
            if (slot < 0 || slot >= 20) return;
            const stats = window.WeaponInstanceStats?.statsFromDbRow
                ? window.WeaponInstanceStats.statsFromDbRow(item)
                : { atk: item.atk, def: item.def };
            window.playerInventory[slot] = {
                id: item.item_id,
                count: item.quantity,
                instanceId: item.instance_id,
                stats,
            };
        });

        const overlay = document.getElementById('book-overlay');
        if (overlay && overlay.style.display !== 'none' && window.BookSystem?.renderInventoryPage) {
            await window.BookSystem.renderInventoryPage();
        }
    } catch {
        /* 背包同步失敗不阻擋領取 */
    }
}

async function claimGift(npc) {
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) {
        showBubble(npc, '請先登入角色');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/village-chief-gift-claim`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, username }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
            const msg = questTx(data.message || '領取失敗');
            showBubble(npc, msg);
            const { addSystemChatMessage } = await import('./chat.js');
            addSystemChatMessage(msg);
            return;
        }

        showBubble(npc, '收好晒未？出去北門練練手啦！');
        const { addSystemChatMessage } = await import('./chat.js');
        addSystemChatMessage(questTx('獲得初心者禮包：新手妖草 + 垃圾初心者套裝（劍・衣・帽・鞋）'));
        await syncInventoryCache(username);
        window.TutorialSystem?.onEvent?.('chief_claimed');
    } catch {
        showBubble(npc, '連線失敗，稍後再試');
    }
}

export async function handleVillageChiefClick(npc) {
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) {
        showBubble(npc, '請先登入角色');
        return;
    }

    let status;
    try {
        status = await fetchGiftStatus(charId, username);
    } catch {
        showBubble(npc, '讀取資料失敗，稍後再試');
        return;
    }

    if (!status?.success) {
        showBubble(npc, status?.message || '讀取資料失敗');
        return;
    }

    if (status.completed) {
        if (window.TutorialSystem?.isActive?.()
            && window.TutorialSystem.getStep?.() === 'click_chief') {
            window.TutorialSystem.onEvent('chief_claimed');
            return;
        }
        showLines(npc, pickRandom(WELCOME_LINES, 2));
        return;
    }

    if (!status.canClaim) {
        const line = REASON_LINES[status.reason] || '請整理背包同寵物欄後再嚟搵我。';
        showBubble(npc, line);
        return;
    }

    showLines(npc, GIFT_LINES, () => claimGift(npc));
}
