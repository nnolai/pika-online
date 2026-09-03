/**
 * 亡靈系統 - 客戶端視覺與 HUD
 *
 * - 亡靈角色: 半透明 + 金色光環
 * - 亡靈狀態欄: map003 等待區顯示倒數天數
 * - 玻璃碎裂遇敵特效: 已在 game.js / battle_transition_effects.js 處理
 */
import { sendRegisterGhost } from './network.js';

let ghostHudInterval = null;
let ghostListenersBound = false;

function ensureGhostHud() {
    if (document.getElementById('ghost-hud')) return document.getElementById('ghost-hud');
    const hud = document.createElement('div');
    hud.id = 'ghost-hud';
    hud.style.cssText = `
        position: fixed;
        left: 50%;
        bottom: 24px;
        transform: translateX(-50%);
        background: rgba(20, 10, 30, 0.85);
        color: #f0e6ff;
        padding: 10px 18px;
        border-radius: 10px;
        border: 1px solid rgba(191, 95, 255, 0.5);
        box-shadow: 0 0 18px rgba(191, 95, 255, 0.4);
        font-family: 'Microsoft JhengHei', sans-serif;
        font-size: 14px;
        z-index: 9999;
        pointer-events: none;
        display: none;
        backdrop-filter: blur(6px);
        text-align: center;
    `;
    document.body.appendChild(hud);
    return hud;
}

function calcRemainingMs(expireAt) {
    if (!expireAt) return 0;
    const t = (typeof expireAt === 'string') ? new Date(expireAt).getTime() : Number(expireAt);
    if (!Number.isFinite(t)) return 0;
    return Math.max(0, t - Date.now());
}

function formatRemaining(ms) {
    if (ms <= 0) return '已到期';
    const totalSec = Math.floor(ms / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    if (days >= 1) return `${days} 天 ${hours} 小時`;
    if (hours >= 1) return `${hours} 小時 ${mins} 分鐘`;
    return `${mins} 分鐘`;
}

export function applyGhostStatus(data) {
    if (!data) return;
    const player = window.player;
    if (!player) return;
    if (data.is_ghost != null) {
        player.is_ghost = data.is_ghost;
        if (data.is_ghost === 0) player.ghost_floor = 0;
    }
    if (data.ghost_floor != null) player.ghost_floor = data.ghost_floor;
    if (data.ghost_expire_at !== undefined) player.ghost_expire_at = data.ghost_expire_at;
    updateGhostHud();
    if (player.char_id && data.is_ghost === 1) {
        try { sendRegisterGhost(player.char_id); } catch (_) {}
    }
}

function updateGhostHud() {
    const hud = ensureGhostHud();
    const player = window.player;
    if (!player || !player.is_ghost) {
        hud.style.display = 'none';
        if (ghostHudInterval) {
            clearInterval(ghostHudInterval);
            ghostHudInterval = null;
        }
        return;
    }
    const mapId = player.currentMapId;
    if (mapId === 'map004') {
        hud.style.display = 'none';
        return;
    }
    hud.style.display = 'block';
    const remainingMs = calcRemainingMs(player.ghost_expire_at);
    const remainingStr = formatRemaining(remainingMs);
    const floor = player.ghost_floor || '?';
    hud.innerHTML = `
        <div style="color:#bf5fff;font-weight:bold;letter-spacing:1px;margin-bottom:4px;">💀 亡靈模式</div>
        <div style="opacity:0.85;">所在層數: <span style="color:#ffd700;">第 ${floor} 層</span></div>
        <div style="opacity:0.85;">剩餘時間: <span style="color:#a0e6a0;">${remainingStr}</span></div>
        <div style="opacity:0.6;font-size:11px;margin-top:4px;">透過 map003 地下傳送點回到第 ${floor} 層</div>
    `;
    if (!ghostHudInterval) {
        ghostHudInterval = setInterval(updateGhostHud, 30000);
    }
}

/**
 * 判斷玩家是否為亡靈
 */
export function isPlayerGhost(p) {
    if (!p) return false;
    return Number(p.is_ghost) === 1 && Number(p.ghost_floor) > 0;
}

/**
 * 為亡靈角色加上半透明 + 金色光環效果
 * ctx: 2D 渲染上下文, drawFn: 原本的角色繪製函式
 */
export function wrapGhostDraw(ctx, p, drawFn) {
    if (!isPlayerGhost(p)) {
        drawFn();
        return;
    }
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawFn();
    ctx.restore();
    // 金色光環
    const x = (p.x != null ? p.x : 0) * 1;
    const y = (p.y != null ? p.y : 0) * 1;
    if (typeof p.x === 'number' && typeof p.y === 'number') {
        ctx.save();
        ctx.globalAlpha = 0.7;
        const grad = ctx.createRadialGradient(p.x, p.y - 30, 4, p.x, p.y - 30, 22);
        grad.addColorStop(0, 'rgba(255, 215, 0, 0.9)');
        grad.addColorStop(0.6, 'rgba(255, 215, 0, 0.3)');
        grad.addColorStop(1, 'rgba(255, 215, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 30, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export function initGhostClient() {
    if (ghostListenersBound) return;
    ghostListenersBound = true;
    window.applyGhostStatus = applyGhostStatus;
    // 任何 currentMapId 變動都更新一次 HUD
    setInterval(() => {
        if (window.player?.is_ghost) updateGhostHud();
    }, 5000);
}
