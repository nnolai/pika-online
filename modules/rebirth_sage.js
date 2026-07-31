// modules/rebirth_sage.js — 轉生賢者（Lv≥51 轉生）

import { player } from './player.js';
import { playNpcLines, endNpcTalk } from './rendering.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';
const LINE_DELAY = 2200;

const INTRO_LINES = [
    '冒險者……當你突破第 50 級，',
    '便可回來找我轉生。',
    '等級會回到 1，經驗清空，',
    '但會留下轉生加點……',
    '（超過 50 的等級差，可累積到 BP。）',
];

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

function showLines(npc, lines, onDone) {
    playNpcLines(npc, lines.map(questTx), { onComplete: onDone, lineDelay: LINE_DELAY });
}

function showBubble(npc, text) {
    showLines(npc, [text]);
}

/** 從伺服器刷新等級／轉生 BP，避免 client 停在舊 Lv 擋第 2 次轉生 */
async function refreshAbilityFromServer(charId) {
    try {
        const res = await fetch(`${API_BASE}/get-ability/${charId}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success || !data.ability) return null;
        const a = data.ability;
        const level = Number(a.level) || 1;
        const rebirthBp = Math.max(0, Number(a.rebirth_bp) || 0);
        const bpPoints = Number(a.bp_points) || 0;
        const exp = Number(a.exp) || 0;
        if (window.player) {
            window.player.level = level;
            window.player.exp = exp;
            window.player.rebirth_bp = rebirthBp;
            window.player.bp_points = bpPoints;
            if (a.bp) window.player.bp = a.bp;
        }
        try {
            const cached = JSON.parse(localStorage.getItem('game_user_data') || '{}');
            cached.level = level;
            cached.exp = exp;
            cached.rebirth_bp = rebirthBp;
            cached.bp_points = bpPoints;
            localStorage.setItem('game_user_data', JSON.stringify(cached));
        } catch {
            /* ignore */
        }
        return { level, rebirth_bp: rebirthBp, bp_points: bpPoints, exp };
    } catch {
        return null;
    }
}

function applyClientRebirth(data) {
    if (!data || !window.player) return;
    const p = window.player;
    p.level = 1;
    p.exp = 0;
    p.bp = data.bp || { vit: 0, str: 0, tgh: 0, agi: 0, mag: 0 };
    p.bp_points = Number(data.bp_points) || 0;
    p.rebirth_bp = Number(data.rebirth_bp) || 0;
    p.hp = Number(data.hp) || p.hp;
    p.mp = Number(data.mp) || p.mp;
    p.max_hp = Number(data.max_hp) || p.max_hp;
    p.max_mp = Number(data.max_mp) || p.max_mp;

    const petUpdates = Array.isArray(data.pets) ? data.pets : [];
    const byId = new Map(petUpdates.map((x) => [Number(x.pet_id), x]));

    const patchPet = (pet) => {
        if (!pet) return;
        const u = byId.get(Number(pet.pet_id));
        if (!u) return;
        pet.level = 1;
        pet.exp = 0;
        pet.rebirth_bp = Number(u.rebirth_bp) || 0;
        if (u.hp != null) pet.hp = u.hp;
        if (u.mp != null) pet.mp = u.mp;
    };

    if (p.active_pet) patchPet(p.active_pet);
    if (Array.isArray(p.pets)) p.pets.forEach(patchPet);
    if (Array.isArray(window.playerPets)) window.playerPets.forEach(patchPet);

    try {
        const cached = JSON.parse(localStorage.getItem('game_user_data') || '{}');
        cached.level = 1;
        cached.exp = 0;
        cached.bp_points = p.bp_points;
        cached.rebirth_bp = p.rebirth_bp;
        cached.bp_data = JSON.stringify(p.bp);
        localStorage.setItem('game_user_data', JSON.stringify(cached));
    } catch {
        /* ignore */
    }

    if (typeof window.updateLocationHud === 'function') {
        try { window.updateLocationHud(); } catch { /* ignore */ }
    }
    if (window.BookSystem?.currentPageData) {
        Object.assign(window.BookSystem.currentPageData, {
            level: 1,
            exp: 0,
            bp: p.bp,
            bp_points: p.bp_points,
            rebirth_bp: p.rebirth_bp,
            hp: p.hp,
            mp: p.mp,
        });
    }
}

async function doRebirth(npc) {
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) {
        showBubble(npc, '請先登入角色');
        return;
    }
    if (window.isBattling || window.isInTrade) {
        showBubble(npc, '戰鬥或交易中無法轉生');
        return;
    }

    const ability = await refreshAbilityFromServer(charId);
    const level = ability?.level ?? (Number(window.player?.level) || 1);
    const prev = ability?.rebirth_bp ?? Math.max(0, Number(window.player?.rebirth_bp) || 0);
    if (level < 51) {
        showBubble(npc, '你尚未達到 51 級……再歷練一番再來吧。');
        return;
    }

    const bonus = level - 50;
    const ok = confirm(
        questTx(`確定轉生？\n等級將回 1，經驗清空。\n本次獲得 ${bonus} 點轉生 BP（累計將達 ${prev + bonus}）。\n人物可重新分配 40+${prev + bonus} 點 BP。\n身上／銀行 Lv≥51 的寵物亦會一併轉生。`)
    );
    if (!ok) {
        showBubble(npc, '……想清楚再來也不遲。');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/rebirth`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, username }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
            showBubble(npc, questTx(data.message || '轉生失敗'));
            return;
        }
        applyClientRebirth(data);
        const petCount = Array.isArray(data.pets) ? data.pets.length : 0;
        const msg = questTx(
            `轉生完成！獲得 ${data.bonus} 點轉生 BP（累計 ${data.rebirth_bp}）。可配 BP：${data.bp_points}` +
            (petCount ? `；${petCount} 隻寵物同步轉生。` : '。') +
            '請到圖鑑重新分配人物 BP。'
        );
        showBubble(npc, '轉生之力已注入你體內……好好運用這些加點吧。');
        const { addSystemChatMessage } = await import('./chat.js');
        addSystemChatMessage(msg);
        alert(msg);
    } catch {
        showBubble(npc, '連線失敗，稍後再試');
    }
}

export async function handleRebirthSageClick(npc) {
    const charId = getCharId();
    const username = getUsername();
    if (!charId || !username) {
        showBubble(npc, '請先登入角色');
        return;
    }

    const ability = await refreshAbilityFromServer(charId);
    const level = ability?.level ?? (Number(window.player?.level) || 1);
    const lines = npc.lines?.length ? npc.lines : INTRO_LINES;

    showLines(npc, lines, () => {
        endNpcTalk(npc);
        if (level < 51) {
            showBubble(npc, '你尚未達到 51 級……再歷練一番再來吧。');
            return;
        }
        doRebirth(npc);
    });
}
