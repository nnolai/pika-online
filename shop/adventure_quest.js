// shop/adventure_quest.js — 冒險者旅館討伐任務（懸賞令 UI）

import { drawPetStaticFrame, getPetIdleImage } from '../pet/pet_renderer.js';
import { ADVENTURE_ALL_QUESTS, ADVENTURE_RANK_LABELS } from '../modules/adventure_rank.js';

export const ADVENTURE_QUEST_REVISION = 4;
export const ADVENTURE_QUEST_UI_ID = 'two-row-v2';

export function verifyQuestUiReady() {
    return ADVENTURE_QUEST_UI_ID === 'two-row-v2';
}

function bustQuestModuleCache(reason) {
    console.error('[adventure_quest]', reason);
    const url = new URL(window.location.href);
    url.searchParams.set('_t', String(Date.now()));
    url.searchParams.set('_bn', String(Date.now()));
    window.location.replace(url.toString());
}

const EXPECTED_QUEST_SCHEMA = 2;
const EXPECTED_QUEST_COUNT = 78;

/** 任務定義用 price / npcId；狀態 API 會補 reward / monsterId */
function questReward(q) {
    return Number(q?.reward ?? q?.price) || 0;
}
function questMonsterId(q) {
    return q?.monsterId ?? q?.npcId;
}

const API_BASE = 'https://molai.mycloudnas.com:3001';

const POSTER_W = 88;
const POSTER_H = 102;
const POSTER_GAP = 8;
const POSTER_PAD = 12;
const ROW_LABEL_H = 12;
const ROW_SPACING = 6;
const LIST_PORTRAIT = 58;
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
    scrollDailyX: 0,
    scrollRegularX: 0,
    hoverHit: null,
    zoomQuestKey: null,
    zoomAnim: 0,
    pendingRegister: false,
    hoverBtn: null,
    turnInPending: false,
    touchScroll: { active: false, row: null, startX: 0, startOffset: 0, moved: false },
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

function getDisplayQuests() {
    if (questState.status?.quests?.length) return questState.status.quests;
    return ADVENTURE_ALL_QUESTS;
}

function requiredRankLabel(requiredRank) {
    const letter = ADVENTURE_RANK_LABELS[(requiredRank || 1) - 1] || 'F';
    return `${letter}級`;
}

export function getAdventureQuestRankLabel() {
    const label = questState.status?.rankLabel || 'F級冒險家';
    const match = String(label).match(/^(\w+)級/);
    return match ? `${match[1]}級討伐委託` : 'F級討伐委託';
}

function getDailyQuests() {
    return getDisplayQuests().filter((q) => q.type === 'daily');
}

function getRegularQuests() {
    return getDisplayQuests().filter((q) => q.type === 'regular');
}

function getRowLayout(W) {
    const listX = POSTER_PAD;
    const listW = W - POSTER_PAD * 2;
    const dailyLabelY = 52;
    const dailyPosterY = 64;
    const regularLabelY = dailyPosterY + POSTER_H + ROW_SPACING;
    const regularPosterY = regularLabelY + ROW_LABEL_H;
    return {
        listX,
        listW,
        daily: { labelY: dailyLabelY, posterY: dailyPosterY, h: POSTER_H },
        regular: { labelY: regularLabelY, posterY: regularPosterY, h: POSTER_H },
    };
}

function getRowScroll(row) {
    return row === 'daily' ? questState.scrollDailyX : questState.scrollRegularX;
}

function setRowScroll(row, value) {
    if (row === 'daily') questState.scrollDailyX = value;
    else questState.scrollRegularX = value;
}

function computeRowWidth(count) {
    if (!count) return 0;
    return count * (POSTER_W + POSTER_GAP) - POSTER_GAP;
}

function clampRowScroll(row, W) {
    const layout = getRowLayout(W);
    const quests = row === 'daily' ? getDailyQuests() : getRegularQuests();
    const contentW = computeRowWidth(quests.length);
    const maxScroll = Math.max(0, contentW - layout.listW);
    const cur = getRowScroll(row);
    if (cur > maxScroll) setRowScroll(row, maxScroll);
    return maxScroll;
}

function rowPosterRect(rowIndex, row, W) {
    const layout = getRowLayout(W);
    const rowCfg = layout[row];
    const x = layout.listX + rowIndex * (POSTER_W + POSTER_GAP) - getRowScroll(row);
    return { x, y: rowCfg.posterY, w: POSTER_W, h: rowCfg.h };
}

function resolveQuestRow(py, W) {
    const layout = getRowLayout(W);
    if (py < layout.daily.posterY + layout.daily.h) return 'daily';
    if (py >= layout.regular.posterY) return 'regular';
    return null;
}

function hitTestPoster(px, py, W) {
    const layout = getRowLayout(W);
    for (const row of ['daily', 'regular']) {
        const rowCfg = layout[row];
        const quests = row === 'daily' ? getDailyQuests() : getRegularQuests();
        if (py < rowCfg.posterY || py > rowCfg.posterY + rowCfg.h) continue;
        for (let i = 0; i < quests.length; i++) {
            const r = rowPosterRect(i, row, W);
            if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
                return { row, rowIndex: i, quest: quests[i] };
            }
        }
    }
    return null;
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

function drawZoomInfoBlock(ctx, layout, q, shop, completed, locked) {
    const cx = layout.cardX + layout.cardW / 2;
    const owned = q.ownedQty ?? 0;
    const enough = owned >= q.qty;
    const dimmed = completed || locked;

    ctx.textAlign = 'center';
    ctx.fillStyle = dimmed ? '#5c4731' : '#3d2817';
    ctx.font = '8px Georgia';
    ctx.fillText('DEAD OR ALIVE', cx, layout.infoY);

    ctx.fillStyle = dimmed ? '#5c4731' : '#1a0a00';
    ctx.font = 'bold 12px "Microsoft JhengHei"';
    ctx.fillText(`收集 ${q.itemName} x${q.qty}`, cx, layout.infoY + 16);

    if (locked) {
        ctx.fillStyle = '#8b3030';
        ctx.font = '11px "Microsoft JhengHei"';
        ctx.fillText(`需 ${requiredRankLabel(q.requiredRank)}冒險家（聲望 800+）`, cx, layout.infoY + 32);
    } else {
        ctx.fillStyle = completed ? '#70543e' : (enough ? '#2d6a2d' : '#8b3030');
        ctx.font = '11px "Microsoft JhengHei"';
        ctx.fillText(`持有 ${owned} / 需要 ${q.qty}`, cx, layout.infoY + 32);
    }

    ctx.fillStyle = dimmed ? '#70543e' : '#8b4513';
    ctx.font = 'bold 12px Georgia';
    const reward = questReward(q);
    ctx.fillText(`報酬 ${reward}G  ·  +${reward} 聲望`, cx, layout.infoY + 48);
    if (q.type === 'regular' && !locked && !completed) {
        ctx.fillStyle = '#5a6a4a';
        ctx.font = '10px "Microsoft JhengHei"';
        ctx.fillText('可重複提交，無次數上限', cx, layout.infoY + 62);
    }
    ctx.textAlign = 'left';
}

function drawZoomQuestCard(ctx, shop, W, q, completed, locked, canSubmit) {
    const layout = getZoomLayout(W);
    const dimmed = completed || locked;

    shop.drawParchmentRect(layout.cardX, layout.cardY, layout.cardW, layout.cardH, 6, dimmed ? 0.45 : 0.92);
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

    ctx.fillStyle = dimmed ? '#5c4731' : '#1a0a00';
    ctx.font = 'bold 20px Georgia';
    ctx.fillText('WANTED', layout.cardX + layout.cardW / 2, layout.cardY + 22);
    ctx.textAlign = 'left';

    const ps = layout.portraitSize;
    ctx.strokeStyle = 'rgba(43, 26, 10, 0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(layout.portraitX, layout.portraitY, ps, ps);
    ctx.save();
    ctx.translate(layout.portraitX + ps / 2, layout.portraitY + ps / 2);
    if (locked) ctx.filter = 'grayscale(85%)';
    drawPetStaticFrame(ctx, questMonsterId(q), ps / 96, false);
    ctx.restore();

    drawZoomInfoBlock(ctx, layout, q, shop, completed, locked);

    const submitLabel = locked
        ? `需 ${requiredRankLabel(q.requiredRank)}冒險家`
        : (completed
            ? '今日已完成'
            : (questState.turnInPending ? '提交中…' : '提交任務'));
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
    } else if (locked) {
        ctx.save();
        ctx.translate(layout.cardX + layout.cardW - 48, layout.cardY + layout.cardH / 2);
        ctx.rotate(-0.35);
        ctx.strokeStyle = '#8b0000';
        ctx.lineWidth = 2;
        ctx.strokeRect(-40, -12, 80, 24);
        ctx.fillStyle = '#8b0000';
        ctx.font = 'bold 11px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`需${requiredRankLabel(q.requiredRank)}`, 0, 4);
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

function drawPosterStamp(ctx, w, h, label, fontSize = 10) {
    ctx.save();
    ctx.translate(w / 2 - 28, h / 2 - 10);
    ctx.rotate(-0.35);
    ctx.strokeStyle = '#8b0000';
    ctx.lineWidth = 2;
    const boxW = label.length > 6 ? 72 : 64;
    ctx.strokeRect(-boxW / 2, -10, boxW, 20);
    ctx.fillStyle = '#8b0000';
    ctx.font = `bold ${fontSize}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 4);
    ctx.restore();
}

function drawWantedPoster(ctx, x, y, w, h, quest, shop, options = {}) {
    const { completed = false, locked = false } = options;
    const dimmed = completed || locked;
    ctx.save();
    ctx.translate(x + w / 2, y);
    if (locked) ctx.filter = 'grayscale(85%)';

    const paperA = dimmed ? 0.45 : 0.88;
    shop.drawParchmentRect(-w / 2, 0, w, h, 4, paperA);

    ctx.strokeStyle = '#2b1a0a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-w / 2 + 4, 4, w - 8, h - 8);

    ctx.fillStyle = dimmed ? '#5c4731' : '#1a0a00';
    ctx.font = 'bold 13px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('WANTED', 0, 16);

    const portraitY = 16;
    const portraitDraw = Math.min(LIST_PORTRAIT, Math.floor(h * 0.52), w - 8);
    ctx.strokeStyle = 'rgba(43, 26, 10, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-portraitDraw / 2, portraitY, portraitDraw, portraitDraw);
    ctx.save();
    ctx.translate(0, portraitY + portraitDraw / 2);
    drawPetStaticFrame(ctx, questMonsterId(quest), portraitDraw / 96, false);
    ctx.restore();

    const afterPortrait = portraitY + portraitDraw;
    ctx.fillStyle = dimmed ? '#70543e' : '#3d2817';
    ctx.font = '6px Georgia';
    ctx.fillText('DEAD OR ALIVE', 0, afterPortrait + 8);

    ctx.fillStyle = dimmed ? '#5c4731' : '#1a0a00';
    ctx.font = 'bold 7px "Microsoft JhengHei"';
    const itemLine = quest.itemName.length > 8
        ? quest.itemName.slice(0, 7) + '…'
        : quest.itemName;
    ctx.fillText(itemLine, 0, afterPortrait + 16);
    ctx.font = '7px "Microsoft JhengHei"';
    ctx.fillText(`x${quest.qty}`, 0, afterPortrait + 24);

    ctx.fillStyle = dimmed ? '#70543e' : '#8b4513';
    ctx.font = 'bold 9px Georgia';
    ctx.fillText(`💰 ${questReward(quest)}G`, 0, afterPortrait + 28);

    const badge = quest.type === 'daily' ? '每日' : '日常';
    ctx.fillStyle = quest.type === 'daily' ? 'rgba(139, 69, 19, 0.85)' : 'rgba(60, 90, 60, 0.85)';
    ctx.fillRect(-w / 2 + 6, 6, 24, 10);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = '6px "Microsoft JhengHei"';
    ctx.fillText(badge, -w / 2 + 6 + 12, 6 + 8);

    const tierLabel = requiredRankLabel(quest.requiredRank);
    const tierBadgeW = 24;
    const tierBadgeH = 12;
    const tierX = w / 2 - 6 - tierBadgeW;
    const tierY = h - 6 - tierBadgeH;
    ctx.fillStyle = tierLabel.startsWith('E')
        ? 'rgba(80, 50, 20, 0.9)'
        : 'rgba(60, 70, 90, 0.85)';
    ctx.fillRect(tierX, tierY, tierBadgeW, tierBadgeH);
    ctx.fillStyle = '#f5e6c4';
    ctx.font = 'bold 7px "Microsoft JhengHei"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tierLabel, tierX + tierBadgeW / 2, tierY + tierBadgeH / 2 + 1);
    ctx.textBaseline = 'alphabetic';

    if (completed) {
        drawPosterStamp(ctx, w, h, 'COMPLETED', 10);
    } else if (locked) {
        drawPosterStamp(ctx, w, h, `需${requiredRankLabel(quest.requiredRank)}`, 9);
    }

    ctx.restore();
}

function drawQuestRows(ctx, shop, W) {
    const layout = getRowLayout(W);
    const dailyQuests = getDailyQuests();
    const regularQuests = getRegularQuests();

    ctx.fillStyle = shop.PARCH.ink;
    ctx.font = shop.FONT.hint;
    ctx.fillText('【每日任務 · 每日一次】', layout.listX + 2, layout.daily.labelY);
    ctx.fillText('【日常任務 · 可無限次】', layout.listX + 2, layout.regular.labelY);

    const drawRow = (row, quests) => {
        const rowCfg = layout[row];
        const maxScroll = clampRowScroll(row, W);
        ctx.save();
        ctx.beginPath();
        ctx.rect(layout.listX, rowCfg.posterY - 2, layout.listW, rowCfg.h + 4);
        ctx.clip();

        quests.forEach((q, i) => {
            const r = rowPosterRect(i, row, W);
            if (r.x + r.w < layout.listX || r.x > layout.listX + layout.listW) return;
            drawWantedPoster(ctx, r.x, r.y, r.w, r.h, q, shop, {
                completed: q.completed,
                locked: q.locked,
            });
            const hit = questState.hoverHit;
            if (hit?.row === row && hit.rowIndex === i && !questState.zoomQuestKey) {
                ctx.strokeStyle = shop.PARCH.gold;
                ctx.lineWidth = 2;
                ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
            }
        });
        ctx.restore();

        if (maxScroll > 0) {
            const contentW = computeRowWidth(quests.length);
            const trackY = rowCfg.posterY + rowCfg.h + 2;
            ctx.fillStyle = 'rgba(92, 58, 33, 0.15)';
            ctx.fillRect(layout.listX, trackY, layout.listW, 3);
            const thumbW = Math.max(20, layout.listW * (layout.listW / contentW));
            const thumbX = layout.listX + (getRowScroll(row) / maxScroll) * (layout.listW - thumbW);
            ctx.fillStyle = 'rgba(92, 58, 33, 0.55)';
            ctx.fillRect(thumbX, trackY, thumbW, 3);
        }
    };

    drawRow('daily', dailyQuests);
    drawRow('regular', regularQuests);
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
        scrollDailyX: 0,
        scrollRegularX: 0,
        hoverHit: null,
        zoomQuestKey: null,
        zoomAnim: 0,
        pendingRegister: false,
        hoverBtn: null,
        turnInPending: false,
        touchScroll: { active: false, row: null, startX: 0, startOffset: 0, moved: false },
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
            const schema = data.questSchema;
            const count = data.questCount ?? data.quests?.length ?? 0;
            if (schema !== EXPECTED_QUEST_SCHEMA || count < EXPECTED_QUEST_COUNT) {
                console.warn('[adventure_quest] server quest data stale', { schema, count });
                shop.showToast?.('⚠ 伺服器任務資料過舊，請 restart server');
            }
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
    if (!verifyQuestUiReady()) {
        bustQuestModuleCache('quest UI not ready');
        return false;
    }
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
        if (window.TutorialSystem?.getStep?.() === 'adventure_quest') {
            window.TutorialSystem.onEvent('quest_registered');
        }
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
        if (window.player) {
            if (data.gold != null) window.player.gold = data.gold;
            if (data.reputation != null) window.player.reputation = data.reputation;
            if (data.advRank != null) window.player.adv_rank = data.advRank;
            if (data.rankLabel && window.player.show_adv_title) {
                window.player.adv_title = data.rankLabel;
            }
        }
        const gained = data.reward ?? 0;
        if (data.rankUp) {
            shop.showToast(`🎉 恭喜晉升 ${data.rankLabel}！+${gained}G`);
        } else {
            shop.showToast(`✅ 提交成功 +${gained}G（+${gained} 聲望）`);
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

    const canSubmit = q.canTurnIn && !q.completed && !q.locked && !questState.turnInPending;
    ctx.save();
    const scale = 0.88 + 0.12 * questState.zoomAnim;
    const layout = getZoomLayout(W);
    const cx = layout.cardX + layout.cardW / 2;
    const cy = layout.cardY + layout.cardH / 2;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    drawZoomQuestCard(ctx, shop, W, q, q.completed, q.locked, canSubmit);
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
    ctx.fillText('上：每日（每日一次）· 下：日常（可無限次）', W / 2, 46);

    drawQuestRows(ctx, shop, W);

    const questCount = st?.questCount ?? getDisplayQuests().length;
    ctx.fillStyle = shop.PARCH.inkMuted;
    ctx.font = '9px "Microsoft JhengHei"';
    ctx.textAlign = 'left';
    ctx.fillText(`任務UI v2 · ${questCount}個`, 8, H - 22);
    ctx.textAlign = 'left';

    if (questState.zoomQuestKey) {
        const q = getQuestFromStatus(questState.zoomQuestKey);
        if (q) drawZoomOverlay(ctx, shop, W, H, q);
    }
}

export function updateAdventureQuestHover(px, py, shop, W, H) {
    questState.hoverHit = null;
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

    questState.hoverHit = hitTestPoster(px, py, W);
}

export function handleAdventureQuestPointerDown(px, py, shop, W, H) {
    if (questState.pendingRegister) {
        const btns = getRegisterDialogButtons();
        const tut = window.TutorialSystem?.getStep?.() === 'adventure_quest';
        if (shop.inRect(px, py, btns.yes)) {
            executeRegister(shop);
            return true;
        }
        if (tut) return true;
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
            if (q?.locked) {
                shop.playDeclineSound();
                shop.showToast(`需 ${requiredRankLabel(q.requiredRank)}冒險家（聲望 800+）`);
            } else if (q?.canTurnIn && !q.completed && !questState.turnInPending) {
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

    const hit = hitTestPoster(px, py, W);
    if (hit?.quest) {
        questState.zoomQuestKey = hit.quest.questKey;
        questState.zoomAnim = 0;
        return true;
    }

    return false;
}

export function adventureQuestWheel(deltaY, W, py) {
    if (questState.pendingRegister || questState.zoomQuestKey) return;
    const row = resolveQuestRow(py ?? 0, W) || 'daily';
    const maxScroll = clampRowScroll(row, W);
    if (maxScroll <= 0) return;
    setRowScroll(row, Math.max(0, Math.min(maxScroll, getRowScroll(row) + deltaY * 0.8)));
}

export function adventureQuestPointerDownScroll(clientX, clientY, W) {
    if (questState.pendingRegister || questState.zoomQuestKey) return null;
    const row = resolveQuestRow(clientY, W) || 'daily';
    questState.touchScroll = {
        active: true,
        row,
        startX: clientX,
        startOffset: getRowScroll(row),
        moved: false,
    };
    return questState.touchScroll;
}

export function adventureQuestPointerMoveScroll(clientX, clientY, W) {
    const ts = questState.touchScroll;
    if (!ts.active || !ts.row) return;
    const dx = ts.startX - clientX;
    if (Math.abs(dx) > 4) ts.moved = true;
    const maxScroll = clampRowScroll(ts.row, W);
    setRowScroll(ts.row, Math.max(0, Math.min(maxScroll, ts.startOffset + dx)));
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

window.__adventureQuestRegisterYesRect = () => getRegisterDialogButtons().yes;
