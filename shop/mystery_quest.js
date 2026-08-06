// shop/mystery_quest.js — 神秘的女巫任務入口 UI（由 adventure_shop.js 統一 render）

export const MYSTERY_QUEST_REVISION = 1;

export const MYSTERY_PANEL = { x: 12, y: 8, w: 296, h: 284, r: 8 };
const EXCHANGE_BTN = { x: 156, y: 204, w: 176, h: 36, r: 6 };
const BACK_BTN = { x: 156, y: 256, w: 176, h: 28, r: 6 };

const API_BASE = 'https://molai.mycloudnas.com:3001';

let hoverState = null; // 'exchange' | 'back'

export function getMysteryHoverState() { return hoverState; }
export function setMysteryHoverState(s) { hoverState = s; }

export function drawMysteryQuestView(ctx) {
    const p = MYSTERY_PANEL;
    ctx.save();

    // 羊皮紙
    const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    g.addColorStop(0, '#f0dbb5');
    g.addColorStop(1, '#e8c888');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, p.r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(92,58,33,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 標題
    ctx.fillStyle = '#2b1a0a';
    ctx.font = 'bold 14px "Microsoft JhengHei"';
    ctx.fillText('🔮 神秘的女巫', p.x + 12, p.y + 22);

    ctx.strokeStyle = 'rgba(92, 58, 33, 0.5)';
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y + 28);
    ctx.lineTo(p.x + p.w - 12, p.y + 28);
    ctx.stroke();

    // 說明
    const lines = [
        '神秘的女巫藏身於迷宮深處，',
        '挑戰前需擁有「20層通行証」。',
        '',
        '消耗一張 20層通行証，',
        '可換取一張「神秘的女巫任務通行証」。',
        '',
        '⚠️ 通行証為一次性，使用後',
        '   將直接傳送至五層迷宮第一層。',
    ];
    ctx.font = '12px "Microsoft JhengHei"';
    ctx.fillStyle = '#5c3a21';
    lines.forEach((line, i) => {
        ctx.fillText(line, p.x + 14, p.y + 46 + i * 18);
    });

    // 兌換按鈕
    const b = EXCHANGE_BTN;
    ctx.fillStyle = hoverState === 'exchange' ? '#6d4c2a' : '#8b5e3c';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, b.r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 12px "Microsoft JhengHei"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔮 消耗 20層通行証 換取通行証', b.x + b.w / 2, b.y + b.h / 2);

    // 返回按鈕
    const bb = BACK_BTN;
    ctx.fillStyle = hoverState === 'back' ? '#5c3a21' : '#7a5230';
    ctx.beginPath();
    ctx.roundRect(bb.x, bb.y, bb.w, bb.h, bb.r);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.fillText('返回主選單', bb.x + bb.w / 2, bb.y + bb.h / 2);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
}

export function updateMysteryHover(px, py) {
    if (inRect(px, py, EXCHANGE_BTN)) hoverState = 'exchange';
    else if (inRect(px, py, BACK_BTN)) hoverState = 'back';
    else hoverState = null;
}

export function handleMysteryClick(px, py) {
    if (inRect(px, py, BACK_BTN)) return 'back';
    if (inRect(px, py, EXCHANGE_BTN)) return 'exchange';
    return null;
}

function getPlayerCharId() {
    if (player?.char_id) return player.char_id;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').char_id || null;
    } catch {
        return null;
    }
}

export async function doMysteryExchange() {
    const charId = getPlayerCharId();
    if (!charId) return { ok: false, error: '無法取得角色 ID' };
    const res = await fetch(`${API_BASE}/api/mystery-quest-exchange`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ charId }),
    });
    return await res.json();
}

function inRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
