// pika-online/pet/pet_renderer.js
// 🚀【第八階段】路徑修正：為資源指明「絕對方向」

import { PET_FRAME_CONFIG } from './pet_element_tint.js';
import { tintImageData } from './pet_element_tint.js';
import { tintImageDataV2 } from './pet_element_tint_v2.js';
import { tintImageDataV3 } from './pet_palette_tint_v3.js';
import { getSlotMetaBySuffix, getVariantSuffix } from '../battle/monster_variant_config.js';

const petIdleImg = new Image();
petIdleImg.src = 'pet/pet_idle.webp';

const petRunImg = new Image();
petRunImg.src = 'pet/pet_run.webp';

const PET_ENGINE_CONFIG = {
    fW: 96, fH: 96, totalFrames: 8,
    idleFpsInterval: 1000 / 4,
    runFpsInterval: 1000 / 8,
};

const tintedFrameCache = new Map();
let scratchCanvas = null;

function getScratchCanvas() {
    if (!scratchCanvas) {
        scratchCanvas = document.createElement('canvas');
        scratchCanvas.width = PET_FRAME_CONFIG.fW;
        scratchCanvas.height = PET_FRAME_CONFIG.fH;
    }
    return scratchCanvas;
}

function resolveTintFromMonsterKey(monsterKey, monsterDb) {
    const key = String(monsterKey || '');
    const db = monsterDb || (typeof window !== 'undefined' ? window.MonsterDB : null);
    const entry = db?.[key];
    if (entry?.variantSuffix && entry.tintEngine && entry.tintKey) {
        return { engine: entry.tintEngine, key: entry.tintKey };
    }
    const suffix = getVariantSuffix(key);
    if (!suffix) return null;
    const slot = getSlotMetaBySuffix(suffix);
    if (!slot) return null;
    return { engine: slot.engine, key: slot.key };
}

function applyTintToImageData(sourceData, tint) {
    if (!tint) return sourceData;
    if (tint.engine === 'v1') return tintImageData(sourceData, tint.key);
    if (tint.engine === 'v2') return tintImageDataV2(sourceData, tint.key);
    if (tint.engine === 'v3') return tintImageDataV3(sourceData, tint.key);
    return sourceData;
}

function getTintedFrameCanvas(img, skinRow, frameIndex, tint) {
    const sheetKey = img === petRunImg ? 'run' : 'idle';
    const cacheKey = `${sheetKey}_${skinRow}_${frameIndex}_${tint.engine}_${tint.key}`;
    if (tintedFrameCache.has(cacheKey)) return tintedFrameCache.get(cacheKey);

    const { fW, fH } = PET_FRAME_CONFIG;
    const scratch = getScratchCanvas();
    const sctx = scratch.getContext('2d');
    sctx.clearRect(0, 0, fW, fH);
    sctx.drawImage(img, frameIndex * fW, (skinRow - 1) * fH, fW, fH, 0, 0, fW, fH);

    const tinted = applyTintToImageData(sctx.getImageData(0, 0, fW, fH), tint);
    const out = document.createElement('canvas');
    out.width = fW;
    out.height = fH;
    out.getContext('2d').putImageData(tinted, 0, 0);
    tintedFrameCache.set(cacheKey, out);
    return out;
}

/** MonsterDB[].id = pet skin row（pet_idle.webp 第幾行）；monster_056 等可共用 skin 051 */
export function resolvePetSkin(monsterKey, monsterDb) {
    const key = String(monsterKey ?? '');
    const db = monsterDb || (typeof window !== 'undefined' ? window.MonsterDB : null);
    if (db?.[key]?.id != null) return parseInt(db[key].id, 10) || 1;
    if (key.includes('_')) {
        const baseMatch = key.match(/^(monster_\d{3})_\d{2}$/);
        if (baseMatch && db?.[baseMatch[1]]?.id != null) {
            return parseInt(db[baseMatch[1]].id, 10) || 1;
        }
        return parseInt(key.split('_')[1], 10) || 1;
    }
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
     * @param {object} [options] - { monsterKey, monsterDb }
     */
    draw(ctx, monsterIdNumber, animType, scale = 1.0, flipX = false, animSpeedMul = 1, options = {}) {
        const isRun = (animType.toUpperCase() === 'RUN');
        const img = isRun ? petRunImg : petIdleImg;

        if (!img.complete || img.naturalWidth === 0) return;

        const cfg = PET_ENGINE_CONFIG;
        const now = Date.now();
        const interval = (isRun ? cfg.runFpsInterval : cfg.idleFpsInterval) * animSpeedMul;
        const currentFrame = Math.floor(now / interval) % cfg.totalFrames;

        const rowIndex = Math.max(0, monsterIdNumber - 1);
        const tint = options.monsterKey
            ? resolveTintFromMonsterKey(options.monsterKey, options.monsterDb)
            : null;

        const destW = cfg.fW * scale;
        const destH = cfg.fH * scale;

        ctx.save();
        if (flipX) ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = false;

        if (tint) {
            const frameCanvas = getTintedFrameCanvas(img, monsterIdNumber, currentFrame, tint);
            ctx.drawImage(frameCanvas, -destW / 2, -destH + 5, destW, destH);
        } else {
            const srcX = currentFrame * cfg.fW;
            const srcY = rowIndex * cfg.fH;
            ctx.drawImage(img, srcX, srcY, cfg.fW, cfg.fH, -destW / 2, -destH + 5, destW, destH);
        }
        ctx.restore();
    }

    drawStaticFrame(ctx, monsterIdNumber, scale = 1.0, flipX = false, options = {}) {
        if (!petIdleImg.complete || petIdleImg.naturalWidth === 0) return false;
        const cfg = PET_ENGINE_CONFIG;
        const tint = options.monsterKey
            ? resolveTintFromMonsterKey(options.monsterKey, options.monsterDb)
            : null;
        const destW = cfg.fW * scale;
        const destH = cfg.fH * scale;
        ctx.save();
        if (flipX) ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = false;
        if (tint) {
            const frameCanvas = getTintedFrameCanvas(petIdleImg, monsterIdNumber, 0, tint);
            ctx.drawImage(frameCanvas, -destW / 2, -destH / 2, destW, destH);
        } else {
            const rowIndex = Math.max(0, monsterIdNumber - 1);
            ctx.drawImage(petIdleImg, 0, rowIndex * cfg.fH, cfg.fW, cfg.fH, -destW / 2, -destH / 2, destW, destH);
        }
        ctx.restore();
        return true;
    }
}

export function drawPetStaticFrame(ctx, monsterIdNumber, scale = 1.0, flipX = false, options = {}) {
    const renderer = new PetRenderer();
    return renderer.drawStaticFrame(ctx, monsterIdNumber, scale, flipX, options);
}

export function getPetIdleImage() {
    return petIdleImg;
}
