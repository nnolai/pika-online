// character/witch_sprite.js — model04 + V3 cyan for 神秘的女巫
import { tintImageDataV3 } from '../pet/pet_palette_tint_v3.js';

const FRAME = 128;
const IDLE_SRC = 'character/player_idle04.webp';
const WALK_SRC = 'character/player_model04.webp';

let idleOrig = null;
let walkOrig = null;
let idleTintFrames = null; // [6]
let walkTintFrames = null; // [5][6]
let loadPromise = null;

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('無法載入 ' + src));
        img.src = src;
    });
}

function tintFrame(img, sx, sy, paletteKey = 'cyan') {
    const c = document.createElement('canvas');
    c.width = FRAME;
    c.height = FRAME;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, FRAME, FRAME);
    ctx.drawImage(img, sx, sy, FRAME, FRAME, 0, 0, FRAME, FRAME);
    const src = ctx.getImageData(0, 0, FRAME, FRAME);
    const tinted = tintImageDataV3(src, paletteKey);
    ctx.putImageData(tinted, 0, 0);
    return c;
}

export async function ensureWitchSprites(paletteKey = 'cyan') {
    if (idleTintFrames && walkTintFrames) return true;
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
        idleOrig = await loadImage(IDLE_SRC);
        walkOrig = await loadImage(WALK_SRC);
        idleTintFrames = [];
        for (let i = 0; i < 6; i++) {
            idleTintFrames.push(tintFrame(idleOrig, i * FRAME, 0, paletteKey));
        }
        walkTintFrames = [];
        for (let row = 0; row < 5; row++) {
            const rowFrames = [];
            for (let col = 0; col < 6; col++) {
                rowFrames.push(tintFrame(walkOrig, col * FRAME, row * FRAME, paletteKey));
            }
            walkTintFrames.push(rowFrames);
        }
        return true;
    })().catch((err) => {
        loadPromise = null;
        console.error('[witch_sprite]', err);
        return false;
    });
    return loadPromise;
}

/** 地圖 NPC／戰鬥：畫 idle 定格（frame 0） */
export function drawWitchIdle(ctx, scale = 1, flip = false) {
    const frame = idleTintFrames?.[0];
    if (!frame) return false;
    const s = 128 * scale;
    ctx.save();
    if (flip) {
        ctx.scale(-1, 1);
        ctx.drawImage(frame, -s / 2, -s, s, s);
    } else {
        ctx.drawImage(frame, -s / 2, -s, s, s);
    }
    ctx.restore();
    return true;
}

/** 戰鬥用：IDLE／RUN／ATTACK */
export function drawWitchAnim(ctx, animType = 'IDLE', scale = 1, flip = false) {
    ensureWitchSprites('cyan');
    const moving = animType === 'RUN' || animType === 'ATTACK';
    if (!moving) return drawWitchIdle(ctx, scale, flip);
    const row = animType === 'ATTACK' ? 1 : 0;
    const frameIdx = Math.floor(Date.now() / 120) % 6;
    const frame = walkTintFrames?.[row]?.[frameIdx] || idleTintFrames?.[frameIdx];
    if (!frame) return drawWitchIdle(ctx, scale, flip);
    const s = 128 * scale;
    ctx.save();
    if (flip) {
        ctx.scale(-1, 1);
        ctx.drawImage(frame, -s / 2, -s, s, s);
    } else {
        ctx.drawImage(frame, -s / 2, -s, s, s);
    }
    ctx.restore();
    return true;
}

export function drawWitchIdleInBox(ctx, x, y, size) {
    const frame = idleTintFrames?.[0];
    if (!frame) return false;
    ctx.drawImage(frame, x, y, size, size);
    return true;
}

export function getWitchIdleFrame(index = 0) {
    return idleTintFrames?.[index % 6] || null;
}

export function getWitchWalkFrame(row, frame) {
    return walkTintFrames?.[row]?.[frame % 6] || null;
}
