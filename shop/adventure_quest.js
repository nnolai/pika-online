// shop/adventure_quest.js — 冒險者旅館討伐任務（懸賞令 UI）

import { drawPetStaticFrame, getPetIdleImage } from '../pet/pet_renderer.js';
import { ADVENTURE_F_QUESTS } from '../modules/adventure_rank.js';

const API_BASE = 'https://molai.mycloudnas.com:3001';

const POSTER_W = 88;
const POSTER_H = 150;
const POSTER_GAP = 8;
const POSTER_PAD = 12;
const LIST_PORTRAIT = 90;
const ZOOM_PORTRAIT = 112;

const REG_DIALOG = { x: 20, y: 48, w: 280, h: 200, r: 10 };

const REG_LINES = [
    '歡迎來到冒險者旅館！我係公會接待員。',
    '睇你個樣……似乎未係註冊冒險者？',
    '成為冒險者可以接取討伐委託，賺取金幣同聲望。',
    '完成任務仲會獲得冒險家稱號，喺村內同地下城展示！',
    '你願意註冊成為 F 級冒險家嗎？',
];

let questState = {
    status: null,
    scrollX: 0,
    hoverPosterIndex: -1,
    zoomQuestKey: null,
    zoomAnim: 0,
    pendingRegister: false,
    hoverBtn: null,
    turnInPending: false,
    touchScroll: { active: false, startX: 0, startOffset: 0, moved: false },
};

export function closeAdventureQuestZoom() {
    questState.zoomQuestKey = null;
    questState.zoomAnim = 0;
    questState.hoverBtn = null;
}

export function isAdventureQuestZoomOpen() {
    return !!questState.zoomQuestKey;
}

function getUsername() {
    if (window.player?.username) return window.player.username;
    try {
        return JSON.parse(localStorage.getItem('game_user_data') || '{}').username || null;
    } catch {
        return null;
    }
}

function getCharId(shop) {
    return shop.getPlayerCharId();
}

function posterTotalWidth() {
    return ADVENTURE_F_QUESTS.length * (POSTER_W + POSTER_GAP) - POSTER_GAP;
}

function posterListMetrics(W) {
    const listW = W - POSTER_PAD * 2;
    const contentW = posterTotalWidth();
    const maxScroll = Math.max(0, contentW - listW);
    if (questState.scrollX > maxScroll) questState.scrollX = maxScroll;
    return { listX: POSTER_PAD, listY: 72, listW, listH: POSTER_H + 16, contentW, maxScroll };
}

function posterRect(index, W) {
    const { listX, listY } = posterListMetrics(W);
    const x = listX + index * (POSTER_W + POSTER_GAP) - questState.scrollX;
    return { x, y: listY, w: POSTER_W, h: POSTER_H };
}

function hitTestPoster(px, py, W) {
    const { listY, listH } = posterListMetrics(W);
    if (py < listY || py > listY + listH) return -1;
    for (let i = 0; i < ADVENTURE_F_QUESTS.length; i++) {
        const r = posterRect(i, W);
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
    }
    return -1;
}

function getQuestFromStatus(questKey) {
    return questState.status?.quests?.find((q) => q.questKey === questKey) || null;
}

function getZoomLayout(W) {
    const cardW = 220;
    const cardH = 265;
    const cardX = (W - cardW) / 2;
    const cardY = 6;
    const pad = 10;
    const submitH = 30;
    const portraitSize = ZOOM_PORTRAIT;
    const submitBtn = {
        x: cardX + pad,
        y: cardY + cardH - submitH - pad,
        w: cardW - pad * 2,
        h: submitH,
    };
    const infoY = submitBtn.y - 56;
    const portraitY = cardY + 24;
    const portraitX = cardX + (cardW - portraitSize) / 2;
    return {
        cardX,
        cardY,
        cardW,
        cardH,
        pad,
        portraitSize,
        portraitX,
        portraitY,
        infoY,
        submitBtn,
        closeBtn: {
            x: cardX + cardW - 26,
            y: cardY + 4,
            w: 22,
            h: 22,
        },
    };
}

function drawZoomInfoBlock(ctx, layout, q, shop, completed) {
    const cx = layout.cardX + layout.cardW / 2;
    const owned = q.ownedQty ?? 0;
    const enough = owned >= q.qty;

    ctx.textAlign = 'center';
    ctx.fillStyle = completed ? '#5c4731' : '#3d2817';
    ctx.font = '8px Georgia';
    ctx.fillText('DEAD OR ALIVE', cx, layout.infoY);

    ctx.fillStyle = completed ? '#5c4731' : '#1a0a00';
    ctx.font = 'bold 12px "Microsoft JhengHei"';
    ctx.fillText(`收集 ${q.itemName} x${q.qty}`, cx, layout.infoY + 16);

    ctx.fillStyle = completed ? '#70543e' : (enough ? '#2d6a2d' : '#8b3030');
    ctx.font = '11px "Microsoft JhengHei"';
    ctx.fillText(`持有 ${owned} / 需要 ${q.qty}`, cx, layout.infoY + 32);

    ctx.fillStyle = completed ? '#70543e' : '#8b4513';
    ctx.font = 'bold 12px Georgia';
    ctx.fillText(`報酬 ${q.reward}G  ·  +${q.reward} 聲望`, cx, layout.infoY + 48);
    ctx.textAlign = 'left';
}

function drawZoomQuestCard(ctx, shop, W, q, completed, canSubmit) {
    const layout = getZoomLayout(W);

    shop.drawParchmentRect(layout.cardX, layout.cardY, layout.cardW, layout.cardH, 6, completed ? 0.5 : 0.92);
    ctx.strokeStyle = '#2b1a0a';
    ctx.lineWidth = 2;
    ctx.strokeRect(layout.cardX + 4, layout.cardY + 4, layout.cardW - 8, layout.cardH - 8);

    const badge = q.type === 'daily' ? '每日' : '日常';
    ctx.fillStyle = q.type === 'daily' ? 'rgba(139, 69, 19, 0.85)' : 'rgba(60, 90, 60, 0.85)';
    ctx.fillRect(layout.cardX + 10, layout.cardY + 8, 36, 14);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = '9px "Microsoft JhengHei"';
    ctx.textAlign = 'center';
    ctx.fillText(badge, layout.cardX + 28, layout.cardY + 19);

    ctx.fillStyle = completed ? '#5c4731' : '#1a0a00';
    ctx.font = 'bold 20px Georgia';
    ctx.fillText('WANTED', layout.cardX + layout.cardW / 2, layout.cardY + 22);
    ctx.textAlign = 'left';

    const ps = layout.portraitSize;
    ctx.strokeStyle = 'rgba(43, 26, 10, 0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(layout.portraitX, layout.portraitY, ps, ps);
    ctx.save();
    ctx.translate(layout.portraitX + ps / 2, layout.portraitY + ps / 2);
    drawPetStaticFrame(ctx, q.monsterId, ps / 96, false);
    ctx.restore();

    drawZoomInfoBlock(ctx, layout, q, shop, completed);

    const submitLabel = completed
        ? '今日已完成'
        : (questState.turnInPending ? '提交中…' : '提交任務');
    drawSubmitButton(
        ctx,
        layout.submitBtn,
        shop,
        submitLabel,
        canSubmit,
        questState.hoverBtn === 'submit'
    );

    const close = layout.closeBtn;
    const hovClose = questState.hoverBtn === 'close';
    ctx.fillStyle = hovClose ? 'rgba(139, 0, 0, 0.85)' : 'rgba(60, 30, 10, 0.75)';
    ctx.fillRect(close.x, close.y, close.w, close.h);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('✕', close.x + close.w / 2, close.y + 16);
    ctx.textAlign = 'left';

    if (completed) {
        ctx.save();
        ctx.translate(layout.cardX + layout.cardW - 48, layout.cardY + layout.cardH / 2);
        ctx.rotate(-0.35);
        ctx.strokeStyle = '#8b0000';
        ctx.lineWidth = 2;
        ctx.strokeRect(-36, -12, 72, 24);
        ctx.fillStyle = '#8b0000';
        ctx.font = 'bold 11px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('COMPLETED', 0, 4);
        ctx.restore();
    }

    return layout;
}

function drawSubmitButton(ctx, rect, shop, label, enabled, hovered) {
    ctx.fillStyle = enabled ? (hovered ? '#8a6f48' : '#5c3a21') : shop.PARCH.disabled;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = 'rgba(43, 26, 10, 0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = enabled ? '#f5e6c4' : '#d8c8b0';
    ctx.font = shop.FONT.btn;
    ctx.textAlign = 'center';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + 19);
    ctx.textAlign = 'left';
}

function drawWantedPoster(ctx, x, y, w, h, quest, shop, options = {}) {
    const { completed = false } = options;
    ctx.save();
    ctx.translate(x + w / 2, y);

    const paperA = completed ? 0.45 : 0.88;
    shop.drawParchmentRect(-w / 2, 0, w, h, 4, paperA);

    ctx.strokeStyle = '#2b1a0a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-w / 2 + 4, 4, w - 8, h - 8);

    ctx.fillStyle = completed ? '#5c4731' : '#1a0a00';
    ctx.font = 'bold 13px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('WANTED', 0, 16);

    const portraitY = 20;
    const portraitDraw = Math.min(LIST_PORTRAIT, w - 8);
    ctx.strokeStyle = 'rgba(43, 26, 10, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-portraitDraw / 2, portraitY, portraitDraw, portraitDraw);
    ctx.save();
    ctx.translate(0, portraitY + portraitDraw / 2);
    drawPetStaticFrame(ctx, quest.monsterId, portraitDraw / 96, false);
    ctx.restore();

    const afterPortrait = portraitY + portraitDraw;
    ctx.fillStyle = completed ? '#70543e' : '#3d2817';
    ctx.font = '6px Georgia';
    ctx.fillText('DEAD OR ALIVE', 0, afterPortrait + 8);

    ctx.fillStyle = completed ? '#5c4731' : '#1a0a00';
    ctx.font = 'bold 7px "Microsoft JhengHei"';
    const itemLine = quest.itemName.length > 8
        ? quest.itemName.slice(0, 7) + '…'
        : quest.itemName;
    ctx.fillText(itemLine, 0, afterPortrait + 16);
    ctx.font = '7px "Microsoft JhengHei"';
    ctx.fillText(`x${quest.qty}`, 0, afterPortrait + 24);

    ctx.fillStyle = completed ? '#70543e' : '#8b4513';
    ctx.font = 'bold 9px Georgia';
    ctx.fillText(`💰 ${quest.reward}G`, 0, afterPortrait + 34);

    const badge = quest.type === 'daily' ? '每日' : '日常';
    ctx.fillStyle = quest.type === 'daily' ? 'rgba(139, 69, 19, 0.85)' : 'rgba(60, 90, 60, 0.85)';
    ctx.fillRect(-w / 2 + 6, 6, 24, 10);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = '6px "Microsoft JhengHei"';
    ctx.fillText(badge, -w / 2 + 6 + 12, 6 + 8);

    if (completed) {
        ctx.save();
        ctx.translate(w / 2 - 28, h / 2 - 10);
        ctx.rotate(-0.35);
        ctx.strokeStyle = '#8b0000';
        ctx.lineWidth = 2;
        ctx.strokeRect(-32, -10, 64, 20);
        ctx.fillStyle = '#8b0000';
        ctx.font = 'bold 10px Arial';
        ctx.fillText('COMPLETED', 0, 4);
        ctx.restore();
    }

    ctx.restore();
}

function getRegisterDialogButtons() {
    const d = REG_DIALOG;
    return {
        yes: { x: d.x + 36, y: d.y + 158, w: 92, h: 28 },
        no: { x: d.x + 152, y: d.y + 158, w: 92, h: 28 },
    };
}

function isPointInCard(px, py, layout) {
    return px >= layout.cardX && px <= layout.cardX + layout.cardW
        && py >= layout.cardY && py <= layout.cardY + layout.cardH;
}

export function resetAdventureQuestState() {
    questState = {
        status: null,
        scrollX: 0,
        hoverPosterIndex: -1,
        zoomQuestKey: null,
        zoomAnim: 0,
        pendingRegister: false,
        hoverBtn: null,
        turnInPending: false,
        touchScroll: { active: false, startX: 0, startOffset: 0, moved: false },
    };
}

export async function loadAdventureQuestStatus(shop) {
    const charId = getCharId(shop);
    const username = getUsername();
    if (!charId || !username) return null;
    try {
        const res = await fetch(`${API_BASE}/adventure-quest-status?charId=${charId}&username=${encodeURIComponent(username)}`);
        const data = await res.json();
        if (data.success) {
            questState.status = data;
            if (data.gold != null) shop.shopGold = data.gold;
            syncPlayerAdventureFields(data);
            return data;
        }
    } catch (e) {
        console.warn('[adventure_quest] load status failed', e);
    }
    return null;
}

function syncPlayerAdventureFields(data) {
    if (!window.player || !data) return;
    window.player.is_adventurer = data.isAdventurer ? 1 : 0;
    window.player.reputation = data.reputation ?? 0;
    window.player.show_adv_title = data.showAdvTitle ? 1 : 0;
    window.player.adv_rank = data.advRank ?? 0;
    window.player.adv_title = data.isAdventurer && data.showAdvTitle ? data.rankLabel : '';
}

export async function tryOpenAdventureQuest(shop) {
    closeAdventureQuestZoom();
    const data = await loadAdventureQuestStatus(shop);
    if (!data) {
        shop.showToast('❌ 無法載入討伐任務');
        return false;
    }
    if (!data.isAdventurer) {
        questState.pendingRegister = true;
        return true;
    }
    questState.pendingRegister = false;
    return true;
}

async function executeRegister(shop) {
    const charId = getCharId(shop);
    const username = getUsername();
    if (!charId || !username) {
        shop.showToast('❌ 未登入角色');
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/adventurer-register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, username }),
        });
        const data = await res.json();
        if (!data.success) {
            shop.playDeclineSound();
            shop.showToast(`❌ ${data.message || '註冊失敗'}`);
            return;
        }
        shop.playCoinSound();
        shop.showToast('✅ 歡迎，F級冒險家！');
        questState.pendingRegister = false;
        await loadAdventureQuestStatus(shop);
        if (window.player) {
            window.player.is_adventurer = 1;
            window.player.adv_title = data.rankLabel || 'F級冒險家';
        }
    } catch (e) {
        shop.playDeclineSound();
        shop.showToast('❌ 連線失敗');
    }
}

async function executeTurnIn(shop, questKey) {
    if (questState.turnInPending) return;
    const charId = getCharId(shop);
    const username = getUsername();
    if (!charId || !username) {
        shop.showToast('❌ 未登入角色');
        return;
    }
    questState.turnInPending = true;
    try {
        const res = await fetch(`${API_BASE}/adventure-quest-turnin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ charId, username, questKey }),
        });
        const data = await res.json();
        if (!data.success) {
            shop.playDeclineSound();
            shop.showToast(`❌ ${data.message || '交付失敗'}`);
            return;
        }
        shop.playCoinSound();
        shop.shopGold = data.gold;
        if (data.rankUp) {
            shop.showToast(`🎉 恭喜晉升 ${data.rankLabel}！+${data.reward}G`);
        } else {
            shop.showToast(`✅ 提交成功 +${data.reward}G（+${data.reward} 聲望）`);
        }
        closeAdventureQuestZoom();
        await loadAdventureQuestStatus(shop);
        if (document.getElementById('book-overlay')?.classList.contains('active')
            && typeof window.BookSystem?.renderInventoryPage === 'function') {
            await window.BookSystem.renderInventoryPage();
        }
    } catch (e) {
        shop.playDeclineSound();
        shop.showToast('❌ 連線失敗');
    } finally {
        questState.turnInPending = false;
    }
}

function drawZoomOverlay(ctx, shop, W, H, q) {
    if (questState.zoomAnim < 1) questState.zoomAnim = Math.min(1, questState.zoomAnim + 0.12);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.5 * questState.zoomAnim})`;
    ctx.fillRect(0, 0, W, H);

    const canSubmit = q.canTurnIn && !q.completed && !questState.turnInPending;
    ctx.save();
    const scale = 0.88 + 0.12 * questState.zoomAnim;
    const layout = getZoomLayout(W);
    const cx = layout.cardX + layout.cardW / 2;
    const cy = layout.cardY + layout.cardH / 2;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    drawZoomQuestCard(ctx, shop, W, q, q.completed, canSubmit);
    ctx.restore();
}

export function drawAdventureQuestView(ctx, shop, W, H) {
    getPetIdleImage();

    if (questState.pendingRegister) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(0, 0, W, H);
        const d = REG_DIALOG;
        shop.drawParchmentRect(d.x, d.y, d.w, d.h, d.r, 0.92);
        shop.drawShadowText('📜 冒險者公會', d.x + d.w / 2, d.y + 22, shop.FONT.skillTitle, shop.PARCH.ink, 'center');
        ctx.fillStyle = shop.PARCH.inkSoft;
        ctx.font = shop.FONT.body;
        ctx.textAlign = 'left';
        let lineY = d.y + 44;
        REG_LINES.forEach((line) => {
            ctx.fillText(line, d.x + 14, lineY);
            lineY += 18;
        });
        const btns = getRegisterDialogButtons();
        const hovYes = questState.hoverBtn === 'reg_yes';
        const hovNo = questState.hoverBtn === 'reg_no';
        ctx.fillStyle = hovYes ? '#8a6f48' : '#5c3a21';
        ctx.fillRect(btns.yes.x, btns.yes.y, btns.yes.w, btns.yes.h);
        ctx.fillStyle = '#f5e6c4';
        ctx.font = shop.FONT.btn;
        ctx.textAlign = 'center';
        ctx.fillText('願意！', btns.yes.x + btns.yes.w / 2, btns.yes.y + 19);
        ctx.fillStyle = hovNo ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
        ctx.fillRect(btns.no.x, btns.no.y, btns.no.w, btns.no.h);
        ctx.strokeStyle = shop.PARCH.inkSoft;
        ctx.strokeRect(btns.no.x, btns.no.y, btns.no.w, btns.no.h);
        ctx.fillStyle = shop.PARCH.ink;
        ctx.fillText('下次再說', btns.no.x + btns.no.w / 2, btns.no.y + 19);
        ctx.textAlign = 'left';
        return;
    }

    const st = questState.status;
    const rankLabel = st?.rankLabel || 'F級冒險家';
    const rep = st?.reputation ?? 0;

    shop.drawParchmentRect(W - 118, 8, 108, 28, 6, 0.65);
    ctx.fillStyle = shop.PARCH.inkSoft;
    ctx.font = shop.FONT.hint;
    ctx.textAlign = 'right';
    ctx.fillText(`${rankLabel}`, W - 14, 20);
    ctx.fillText(`聲望 ${rep}`, W - 14, 32);
    ctx.textAlign = 'left';

    ctx.fillStyle = shop.PARCH.inkMuted;
    ctx.font = shop.FONT.hint;
    ctx.textAlign = 'center';
    ctx.fillText('← 左右滑動查看更多懸賞令 →', W / 2, 58);

    const { listX, listY, listW, listH, maxScroll } = posterListMetrics(W);
    ctx.save();
    ctx.beginPath();
    ctx.rect(listX, listY - 4, listW, listH);
    ctx.clip();

    const quests = st?.quests || ADVENTURE_F_QUESTS;
    quests.forEach((q, i) => {
        const r = posterRect(i, W);
        if (r.x + r.w < listX || r.x > listX + listW) return;
        drawWantedPoster(ctx, r.x, r.y, r.w, r.h, q, shop, {
            completed: q.completed,
        });
        if (questState.hoverPosterIndex === i && !questState.zoomQuestKey) {
            ctx.strokeStyle = shop.PARCH.gold;
            ctx.lineWidth = 2;
            ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
        }
    });
    ctx.restore();

    if (maxScroll > 0) {
        const trackY = listY + listH - 2;
        ctx.fillStyle = 'rgba(92, 58, 33, 0.15)';
        ctx.fillRect(listX, trackY, listW, 4);
        const thumbW = Math.max(24, listW * (listW / posterTotalWidth()));
        const thumbX = listX + (questState.scrollX / maxScroll) * (listW - thumbW);
        ctx.fillStyle = 'rgba(92, 58, 33, 0.55)';
        ctx.fillRect(thumbX, trackY, thumbW, 4);
    }

    if (questState.zoomQuestKey) {
        const q = getQuestFromStatus(questState.zoomQuestKey);
        if (q) drawZoomOverlay(ctx, shop, W, H, q);
    }
}

export function updateAdventureQuestHover(px, py, shop, W, H) {
    questState.hoverPosterIndex = -1;
    questState.hoverBtn = null;

    if (questState.pendingRegister) {
        const btns = getRegisterDialogButtons();
        if (shop.inRect(px, py, btns.yes)) questState.hoverBtn = 'reg_yes';
        else if (shop.inRect(px, py, btns.no)) questState.hoverBtn = 'reg_no';
        return;
    }

    if (questState.zoomQuestKey) {
        const layout = getZoomLayout(W);
        if (shop.inRect(px, py, layout.submitBtn)) questState.hoverBtn = 'submit';
        else if (shop.inRect(px, py, layout.closeBtn)) questState.hoverBtn = 'close';
        return;
    }

    questState.hoverPosterIndex = hitTestPoster(px, py, W);
}

export function handleAdventureQuestPointerDown(px, py, shop, W, H) {
    if (questState.pendingRegister) {
        const btns = getRegisterDialogButtons();
        if (shop.inRect(px, py, btns.yes)) {
            executeRegister(shop);
            return true;
        }
        if (shop.inRect(px, py, btns.no)) {
            questState.pendingRegister = false;
            shop.setCurrentViewMain();
            return true;
        }
        return true;
    }

    if (questState.zoomQuestKey) {
        const layout = getZoomLayout(W);
        const q = getQuestFromStatus(questState.zoomQuestKey);
        if (shop.inRect(px, py, layout.submitBtn)) {
            if (q?.canTurnIn && !q.completed && !questState.turnInPending) {
                executeTurnIn(shop, questState.zoomQuestKey);
            } else if (q?.completed) {
                shop.showToast('ℹ️ 今日已完成此任務');
            } else {
                shop.playDeclineSound();
                shop.showToast(`❌ ${q?.itemName || '物品'}不足`);
            }
            return true;
        }
        if (shop.inRect(px, py, layout.closeBtn)) {
            closeAdventureQuestZoom();
            return true;
        }
        if (!isPointInCard(px, py, layout)) {
            closeAdventureQuestZoom();
            return true;
        }
        return true;
    }

    const idx = hitTestPoster(px, py, W);
    if (idx >= 0) {
        const q = questState.status?.quests?.[idx];
        if (q) {
            questState.zoomQuestKey = q.questKey;
            questState.zoomAnim = 0;
        }
        return true;
    }

    return false;
}

export function adventureQuestWheel(deltaY, W) {
    if (questState.pendingRegister || questState.zoomQuestKey) return;
    const { maxScroll } = posterListMetrics(W);
    if (maxScroll <= 0) return;
    questState.scrollX = Math.max(0, Math.min(maxScroll, questState.scrollX + deltaY * 0.8));
}

export function adventureQuestPointerDownScroll(clientX) {
    if (questState.pendingRegister || questState.zoomQuestKey) return null;
    questState.touchScroll = {
        active: true,
        startX: clientX,
        startOffset: questState.scrollX,
        moved: false,
    };
    return questState.touchScroll;
}

export function adventureQuestPointerMoveScroll(clientX, W) {
    const ts = questState.touchScroll;
    if (!ts.active) return;
    const dx = ts.startX - clientX;
    if (Math.abs(dx) > 4) ts.moved = true;
    const { maxScroll } = posterListMetrics(W);
    questState.scrollX = Math.max(0, Math.min(maxScroll, ts.startOffset + dx));
}

export function adventureQuestPointerUpScroll() {
    const moved = questState.touchScroll.moved;
    questState.touchScroll.active = false;
    return moved;
}

export function isAdventureQuestBlockingScroll() {
    return !questState.pendingRegister && !questState.zoomQuestKey;
}

export function isAdventureQuestTouchScrollActive() {
    return questState.touchScroll.active;
}

export function isAdventureQuestRegisterPending() {
    return questState.pendingRegister;
}
