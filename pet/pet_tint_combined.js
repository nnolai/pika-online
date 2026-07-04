// pet/pet_tint_combined.js — Single-pass cache for original + 18 V1/V2/V3 variants

import { PET_FRAME_CONFIG } from './pet_element_tint.js';
import { tintImageData } from './pet_element_tint.js';
import { tintImageDataV2 } from './pet_element_tint_v2.js';
import { tintImageDataV3 } from './pet_palette_tint_v3.js';
import { VARIANT_SLOTS } from './pet_tint_registry.js';

function applyTint(sourceData, slot) {
    if (slot.engine === 'v1') return tintImageData(sourceData, slot.key);
    if (slot.engine === 'v2') return tintImageDataV2(sourceData, slot.key);
    if (slot.engine === 'v3') return tintImageDataV3(sourceData, slot.key);
    return sourceData;
}

export class CombinedPetTintCache {
    constructor() {
        this.cache = { idle: {}, run: {} };
        this._scratch = null;
    }

    _getScratch() {
        if (!this._scratch) {
            this._scratch = document.createElement('canvas');
            this._scratch.width = PET_FRAME_CONFIG.fW;
            this._scratch.height = PET_FRAME_CONFIG.fH;
        }
        return this._scratch;
    }

    build(idleImg, runImg, totalMonsters, onProgress) {
        const rows = Array.from({ length: totalMonsters }, (_, i) => i);
        this.buildRows(idleImg, runImg, rows, onProgress);
    }

    isRowReady(monsterRow) {
        const frames = PET_FRAME_CONFIG.totalFrames;
        return (this.cache.idle[monsterRow]?.original?.length === frames);
    }

    buildRows(idleImg, runImg, monsterRows, onProgress) {
        const pending = monsterRows.filter((row) => !this.isRowReady(row));
        if (pending.length === 0) {
            if (onProgress) onProgress(1, 1);
            return;
        }

        const sheets = [
            { key: 'idle', img: idleImg },
            { key: 'run', img: runImg },
        ];
        const { fW, fH, totalFrames } = PET_FRAME_CONFIG;
        const columns = 1 + VARIANT_SLOTS.length;
        const totalSteps = sheets.length * pending.length * columns * totalFrames;
        let done = 0;

        for (const sheet of sheets) {
            if (!sheet.img?.complete || sheet.img.naturalWidth === 0) continue;

            for (const row of pending) {
                if (!this.cache[sheet.key][row]) {
                    this.cache[sheet.key][row] = { original: [], variants: {} };
                }
                const rowCache = this.cache[sheet.key][row];

                for (let frame = 0; frame < totalFrames; frame++) {
                    const scratch = this._getScratch();
                    const sctx = scratch.getContext('2d');
                    sctx.clearRect(0, 0, fW, fH);
                    sctx.drawImage(
                        sheet.img,
                        frame * fW, row * fH, fW, fH,
                        0, 0, fW, fH
                    );

                    const sourceData = sctx.getImageData(0, 0, fW, fH);

                    const origCanvas = document.createElement('canvas');
                    origCanvas.width = fW;
                    origCanvas.height = fH;
                    origCanvas.getContext('2d').putImageData(sourceData, 0, 0);
                    rowCache.original.push(origCanvas);

                    done++;
                    if (onProgress) onProgress(done, totalSteps);

                    for (const slot of VARIANT_SLOTS) {
                        if (!rowCache.variants[slot.suffix]) {
                            rowCache.variants[slot.suffix] = [];
                        }

                        const tinted = applyTint(sourceData, slot);
                        const frameCanvas = document.createElement('canvas');
                        frameCanvas.width = fW;
                        frameCanvas.height = fH;
                        frameCanvas.getContext('2d').putImageData(tinted, 0, 0);
                        rowCache.variants[slot.suffix].push(frameCanvas);

                        done++;
                        if (onProgress) onProgress(done, totalSteps);
                    }
                }
            }
        }
    }

    getFrameCanvas(sheetKey, monsterRow, slotIndex, frameIndex) {
        const rowCache = this.cache[sheetKey]?.[monsterRow];
        if (!rowCache) return null;

        if (slotIndex === 0) {
            return rowCache.original[frameIndex] || null;
        }

        const slot = VARIANT_SLOTS[slotIndex - 1];
        if (!slot) return null;
        return rowCache.variants[slot.suffix]?.[frameIndex] || null;
    }

    drawFrame(ctx, sheetKey, monsterRow, slotIndex, frameIndex, destX, destY, scale = 1) {
        const frameCanvas = this.getFrameCanvas(sheetKey, monsterRow, slotIndex, frameIndex);
        if (!frameCanvas) return false;

        const { fW, fH } = PET_FRAME_CONFIG;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(frameCanvas, destX, destY, fW * scale, fH * scale);
        return true;
    }
}

export { PET_FRAME_CONFIG };
