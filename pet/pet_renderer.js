// pika-online/pet/pet_renderer.js
// 🚀【第八階段】路徑修正：為資源指明「絕對方向」

const petIdleImg = new Image();
// ✨ 修正：路徑必須從「根目錄」開始，確保資源無誤！
petIdleImg.src = 'pet/pet_idle.webp';

const petRunImg = new Image();
// ✨ 修正：路徑必須從「根目錄」開始，確保資源無誤！
petRunImg.src = 'pet/pet_run.webp';

const PET_ENGINE_CONFIG = {
    fW: 96, fH: 96, totalFrames: 8,
    idleFpsInterval: 1000 / 4, 
    runFpsInterval:  1000 / 8  
};

/** MonsterDB[].id = pet skin row（pet_idle.webp 第幾行）；monster_056 等可共用 skin 051 */
export function resolvePetSkin(monsterKey, monsterDb) {
    const key = String(monsterKey ?? '');
    const db = monsterDb || (typeof window !== 'undefined' ? window.MonsterDB : null);
    if (db?.[key]?.id != null) return parseInt(db[key].id, 10) || 1;
    if (key.includes('_')) return parseInt(key.split('_')[1], 10) || 1;
    const n = parseInt(key, 10);
    if (Number.isFinite(n) && n > 0) {
        const padded = `monster_${String(n).padStart(3, '0')}`;
        if (db?.[padded]?.id != null) return parseInt(db[padded].id, 10) || n;
        return n;
    }
    return 1;
}

export class PetRenderer {
    constructor() {}

    /**
     * 👑 核心引擎方法：在【已經被導演 translate 過】的畫布上，繪製魔物
     * @param {CanvasRenderingContext2D} ctx - 已經被 translate 到 (u.x, u.y) 的畫布上下文
     * @param {number} monsterIdNumber - 怪物的 1-based ID
     * @param {string} animType - 動畫類型: 'IDLE' 或 'RUN'
     * @param {number} scale - 縮放比例
     * @param {boolean} flipX - 是否水平鏡像
     */
    draw(ctx, monsterIdNumber, animType, scale = 1.0, flipX = false, animSpeedMul = 1) {
        const isRun = (animType.toUpperCase() === 'RUN');
        const img = isRun ? petRunImg : petIdleImg;
        
        // 💡 增加保護：如果圖片正在載入或載入失敗，就先不繪製
        if (!img.complete || img.naturalWidth === 0) return;

        const cfg = PET_ENGINE_CONFIG;
        const now = Date.now();
        const interval = (isRun ? cfg.runFpsInterval : cfg.idleFpsInterval) * animSpeedMul;
        const currentFrame = Math.floor(now / interval) % cfg.totalFrames;

        const rowIndex = Math.max(0, monsterIdNumber - 1);
        const srcX = currentFrame * cfg.fW;
        const srcY = rowIndex * cfg.fH;
        
        // ✨ 體型修正：移除固定的倍數，由主渲染器全權控制
        const destW = cfg.fW * scale;
        const destH = cfg.fH * scale;

        ctx.save();
        if (flipX) {
            ctx.scale(-1, 1);
        }
        ctx.imageSmoothingEnabled = false;
        
        ctx.drawImage(
            img,
            srcX, srcY, cfg.fW, cfg.fH,
            -destW / 2, -destH + 5, destW, destH
        );
        ctx.restore();
    }

    /** 靜態 idle 第 1 幀（懸賞令等 UI 用） */
    drawStaticFrame(ctx, monsterIdNumber, scale = 1.0, flipX = false) {
        if (!petIdleImg.complete || petIdleImg.naturalWidth === 0) return false;
        const cfg = PET_ENGINE_CONFIG;
        const rowIndex = Math.max(0, monsterIdNumber - 1);
        const srcX = 0;
        const srcY = rowIndex * cfg.fH;
        const destW = cfg.fW * scale;
        const destH = cfg.fH * scale;
        ctx.save();
        if (flipX) ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
            petIdleImg,
            srcX, srcY, cfg.fW, cfg.fH,
            -destW / 2, -destH / 2, destW, destH
        );
        ctx.restore();
        return true;
    }
}

export function drawPetStaticFrame(ctx, monsterIdNumber, scale = 1.0, flipX = false) {
    const renderer = new PetRenderer();
    return renderer.drawStaticFrame(ctx, monsterIdNumber, scale, flipX);
}

export function getPetIdleImage() {
    return petIdleImg;
}
