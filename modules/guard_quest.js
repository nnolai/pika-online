// modules/guard_quest.js — 守衛送水每日任務（每人每日 06:00 重置）

import { player } from './player.js';
import { playNpcLines, endNpcTalk } from './rendering.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const LINE_DELAY = 2500;
const WATER_ITEM_ID = 3;
const REWARD_GOLD = 100;

function questTx(text) {
    if (!text || typeof text !== 'string') return text;
    if (typeof window.PIKA_translateLine === 'function') {
        const out = window.PIKA_translateLine(text);
        if (out !== text) return out;
    }
    if (typeof window.tx === 'function') return window.tx(text);
    return text;
}

const GUARD_DIALOGUE = {
    guard_north: {
        casual: [
            '北門風大又曬，今日真係好熱……',
            '站崗最緊要飲多啲水，唔好中暑呀。',
            '口渴可以去搵「賣井水的丫蒙」買摩拉村井水。',
            '多謝你關心，記得自己都要補充水分。',
            '北邊出入嘅人多了，大家都要小心身體。',
        ],
        questOffer: [
            '咦，你帶住嘅係咪解渴嘅摩拉村井水？',
            '可以分我一樽嗎？站崗真係好渴……',
            '願意給我嗎？我會給你 100G 答謝。',
        ],
        done: [
            '今日已經收過你嘅井水啦，真係好解渴！',
            '多謝你，明天早上六點後可以再嚟。',
            '有你在，北門都清涼啲～',
        ],
        noWater: [
            '要是帶住摩拉村井水，記得畀我呀，我出 100G。',
            '丫蒙嗰度 5G 一樽，送水給守衛好抵㗎！',
        ],
        success: [
            '哇，真係好解渴！呢 100G 你收好～',
            '多謝你送水，今日任務完成！',
        ],
    },
    guard_east: {
        casual: [
            '東門方向近日風聲鶴唳，出入要小心。',
            '地下城魔物好危險，唔好一个人乱闯。',
            '天氣咁焗，站崗都要飲多啲水。',
            '口渴？摩拉村井水最正，去搵丫蒙買啦。',
            '呢排太陽毒辣，記得補充水分呀。',
        ],
        questOffer: [
            '你身上嘅……係咪摩拉村井水？',
            '好解渴喎！可以畀我一樽嗎？',
            '願意給我嗎？我會俾 100G 你。',
        ],
        done: [
            '今日井水已經收咗，多謝你！',
            '明天朝早六點後可以再嚟搵我。',
            '東門有你在幫襯，安心好多。',
        ],
        noWater: [
            '有井水嘅話帶嚟畀我，100G 收購呀。',
            '地下城回來記得買水，順便幫我帶樽。',
        ],
        success: [
            '一口飲落去真係透心涼！100G 收好。',
            '送水任務完成，多謝你守護東門！',
        ],
    },
    guard_south: {
        casual: [
            '南門通去外圍，今日悶熱得好辛苦。',
            '站崗最怕口渴，你都要飲多啲水呀。',
            '摩拉村井水 5G 一樽，幾抵飲。',
            '南邊風少，一到了中午就更焗。',
            '有時間幫我帶水，我會畀報酬㗎。',
        ],
        questOffer: [
            '你拎住嘅係咪犘拉村井水？',
            '睇落好解渴……可以畀我一樽嗎？',
            '願意給我嗎？我出 100G 答謝你。',
        ],
        done: [
            '今日送水任務做咗啦，唔該晒！',
            '朝早六點後重置，到時再嚟啦。',
            '南門守衛記住你嘅好處～',
        ],
        noWater: [
            '帶井水嚟畀我，每日一次 100G 㗎。',
            '去丫蒙度買水，再嚟搵我交任務啦。',
        ],
        success: [
            '好清涼！呢 100G 你收好～',
            '今日任務搞掂，多謝送水！',
        ],
    },
};

let confirmEl = null;
let pendingNpc = null;
let pendingQuestKey = null;

function showBubble(npc, text) {
    playNpcLines(npc, [questTx(text)], { lineDelay: LINE_DELAY });
}

function getUsername() {
    if (player.username) return player.username;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').username || null;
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

function ensureConfirmUi() {
    if (confirmEl) return confirmEl;
    const wrap = document.getElementById('gameCanvas-container');
    if (!wrap) return null;

    confirmEl = document.createElement('div');
    confirmEl.id = 'guardQuestConfirm';
    confirmEl.style.cssText = [
        'display:none', 'position:absolute', 'left:50%', 'top:50%',
        'transform:translate(-50%,-50%)', 'z-index:60', 'width:260px',
        'padding:14px 12px 12px', 'border-radius:8px',
        'background:rgba(225,245,254,0.96)', 'border:2px solid #0288d1',
        'box-shadow:0 4px 16px rgba(0,0,0,0.25)', 'text-align:center',
        'font-family:"Microsoft JhengHei",sans-serif', 'font-size:13px', 'color:#01579b',
    ].join(';');

    confirmEl.innerHTML = `
        <div id="guardQuestConfirmText" style="margin-bottom:12px;line-height:1.5;"></div>
        <div style="display:flex;gap:8px;justify-content:center;">
            <button id="guardQuestYes" type="button" style="flex:1;padding:6px 0;border:none;border-radius:4px;background:#0288d1;color:#fff;font-weight:bold;cursor:pointer;">給水</button>
            <button id="guardQuestNo" type="button" style="flex:1;padding:6px 0;border:none;border-radius:4px;background:#b0bec5;color:#263238;font-weight:bold;cursor:pointer;">取消</button>
        </div>
    `;
    wrap.appendChild(confirmEl);

    confirmEl.querySelector('#guardQuestYes').addEventListener('click', () => {
        const npc = pendingNpc;
        const questKey = pendingQuestKey;
        hideConfirm();
        if (npc && questKey) {
            deliverWater(npc, questKey);
        }
    });
    confirmEl.querySelector('#guardQuestNo').addEventListener('click', hideConfirm);

    return confirmEl;
}

function showConfirm(npc, questKey, text) {
    const el = ensureConfirmUi();
    if (!el) return;
    pendingNpc = npc;
    pendingQuestKey = questKey;
    el.querySelector('#guardQuestConfirmText').textContent = text;
    el.style.display = 'block';
    window.TutorialSystem?.refreshSpotlight?.();
}

function hideConfirm() {
    if (confirmEl) confirmEl.style.display = 'none';
    pendingNpc = null;
    pendingQuestKey = null;
}

async function fetchGuardStatus(charId, username) {
    const qs = new URLSearchParams({ charId: String(charId), username });
    const res = await fetch(`${API_BASE}/guard-water-status?${qs}`);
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
            const isAcc = window.AccessoryStats && window.AccessoryStats.isAccessoryLootId(item.item_id);
            const stats = isAcc
                ? {
                    vit: Number(item.bon_vit) || 0,
                    str: Number(item.bon_str) || 0,
                    tgh: Number(item.bon_tgh) || 0,
                    agi: Number(item.bon_agi) || 0,
                    mag: Number(item.bon_mag) || 0,
                    hit: Number(item.hit_rate) || 0,
                    crit: Number(item.crit_rate) || 0,
                    ctr: Number(item.ctr_rate) || 0,
                    evade: Number(item.evade_rate) || 0,
                    critDmg: Number(item.crit_dmg) || 0,
                    hpRegen: Number(item.hp_regen) || 0,
                    accLevel: Number(item.acc_level) || 1,
                    accQuality: Number(item.acc_quality) || 0,
                }
                : (window.WeaponInstanceStats?.statsFromDbRow
                    ? window.WeaponInstanceStats.statsFromDbRow(item)
                    : { atk: item.atk, def: item.def });
            window.playerInventory[slot] = {
                id: item.item_id,
                count: item.quantity,
                instanceId: item.instance_id,
                accLevel: item.acc_level != null ? Number(item.acc_level)
                    : (stats.accLevel != null ? Number(stats.accLevel) : null),
                accQuality: item.acc_quality != null ? Number(item.acc_quality)
                    : (stats.accQuality != null ? Number(stats.accQuality) : null),
                stats,
            };
        });

        const overlay = document.getElementById('book-overlay');
        if (overlay && overlay.style.display !== 'none' && window.BookSystem?.renderInventoryPage) {
            await window.BookSystem.renderInventoryPage();
        }
    } catch {
        /* 背包同步失敗不阻擋任務 */
    }
}

async function promptWaterConfirm(npc, questKey) {
    const dlg = GUARD_DIALOGUE[questKey];
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) {
        showBubble(npc, '請先登入角色');
        return;
    }

    let fresh;
    try {
        fresh = await fetchGuardStatus(charId, username);
    } catch {
        showBubble(npc, '讀取任務資料失敗');
        return;
    }
    if (!fresh?.success) {
        showBubble(npc, fresh?.message || '讀取任務資料失敗');
        return;
    }
    if (fresh.guards?.[questKey]?.completed) {
        showLines(npc, pickRandom(dlg?.done || ['今日已完成'], 2));
        return;
    }
    if (!fresh.hasWater) {
        showBubble(npc, '你身上已經冇摩拉村井水啦');
        return;
    }

    const confirmText = questTx(
        `願意給 ${npc.id} 一樽摩拉村井水嗎？\n（完成可獲 ${REWARD_GOLD}G，每日一次）`
    );
    showConfirm(npc, questKey, confirmText);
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

async function deliverWater(npc, questKey) {
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) {
        showBubble(npc, '請先登入角色');
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/guard-water-deliver`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, username, questKey }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
            const msg = questTx(data.message || '送水失敗');
            showBubble(npc, msg);
            const { addSystemChatMessage } = await import('./chat.js');
            addSystemChatMessage(msg);
            return;
        }
        const dlg = GUARD_DIALOGUE[questKey];
        const lines = pickRandom(dlg?.success || ['多謝送水！'], 2);
        showLines(npc, lines);
        const reward = data.reward ?? REWARD_GOLD;
        const { addSystemChatMessage } = await import('./chat.js');
        addSystemChatMessage(questTx(`送水任務完成！獲得 ${reward}G（${npc.id}）`));
        if (data.gold != null) {
            if (window.ActionSystem) window.ActionSystem.inventoryGold = data.gold;
            if (window.BookSystem) window.BookSystem.inventoryGold = data.gold;
            const goldEl = document.getElementById('inv-gold-val');
            if (goldEl) goldEl.textContent = String(data.gold);
        }
        await syncInventoryCache(username);
        if (window.TutorialSystem?.onEvent) {
            window.TutorialSystem.onEvent(questKey);
        }
    } catch {
        showBubble(npc, '連線失敗，稍後再試');
    }
}

export async function handleGuardWaterClick(npc) {
    if (!npc?.questKey) {
        endNpcTalk(npc);
        return;
    }

    const dlg = GUARD_DIALOGUE[npc.questKey];
    if (!dlg) {
        endNpcTalk(npc);
        return;
    }

    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) {
        showBubble(npc, '請先登入角色');
        return;
    }

    let status;
    try {
        status = await fetchGuardStatus(charId, username);
    } catch {
        showBubble(npc, '讀取任務資料失敗');
        return;
    }
    if (!status?.success) {
        showBubble(npc, status?.message || '讀取任務資料失敗');
        return;
    }

    const completed = !!status.guards?.[npc.questKey]?.completed;
    const hasWater = !!status.hasWater;

    if (completed) {
        showLines(npc, pickRandom(dlg.done, 3));
        return;
    }

    const casual = pickRandom(dlg.casual, 2);
    let tail = [];
    let afterLines = null;

    if (hasWater) {
        tail = dlg.questOffer;
        afterLines = () => promptWaterConfirm(npc, npc.questKey);
    } else {
        tail = pickRandom(dlg.noWater, 1);
    }

    showLines(npc, [...casual, ...tail], afterLines);
}

export function initGuardQuest() {
    ensureConfirmUi();
}
