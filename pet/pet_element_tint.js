// pet/pet_element_tint.js — Canvas pixel recolor for element variants

export const PET_FRAME_CONFIG = {
    fW: 96,
    fH: 96,
    totalFrames: 8,
};

export const ELEMENT_KEYS = ['original', 'earth', 'water', 'fire', 'wind'];

export const ELEMENT_LABELS = {
    original: '原色',
    earth: '地',
    water: '水',
    fire: '火',
    wind: '風',
};

export const ELEMENT_PRESETS = {
    earth: { h: 115, s: 0.55, lBoost: -0.05 },
    water: { h: 205, s: 0.60, lBoost: 0.00 },
    fire: { h: 5, s: 0.65, lBoost: 0.00 },
    wind: { h: 48, s: 0.25, lBoost: 0.18 },
};

const ALPHA_THRESHOLD = 16;
const SAT_MIX = 0.75;

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
            case g: h = ((b - r) / d + 2) / 6; break;
            default: h = ((r - g) / d + 4) / 6; break;
        }
    }

    return [h * 360, s, l];
}

function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    let r, g, b;

    if (s === 0) {
        r = g = b = l;
    } else {
        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1 / 3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1 / 3);
    }

    return [
        Math.round(clamp(r, 0, 1) * 255),
        Math.round(clamp(g, 0, 1) * 255),
        Math.round(clamp(b, 0, 1) * 255),
    ];
}

export function tintImageData(sourceData, elementKey) {
    const out = new ImageData(sourceData.width, sourceData.height);
    const src = sourceData.data;
    const dst = out.data;

    if (elementKey === 'original') {
        dst.set(src);
        return out;
    }

    const preset = ELEMENT_PRESETS[elementKey];
    if (!preset) {
        dst.set(src);
        return out;
    }

    for (let i = 0; i < src.length; i += 4) {
        const a = src[i + 3];
        if (a < ALPHA_THRESHOLD) {
            dst[i] = src[i];
            dst[i + 1] = src[i + 1];
            dst[i + 2] = src[i + 2];
            dst[i + 3] = a;
            continue;
        }

        const [h, s, l] = rgbToHsl(src[i], src[i + 1], src[i + 2]);
        const newS = s * (1 - SAT_MIX) + preset.s * SAT_MIX;
        const newL = clamp(l + preset.lBoost, 0, 1);
        const [r, g, b] = hslToRgb(preset.h, newS, newL);

        dst[i] = r;
        dst[i + 1] = g;
        dst[i + 2] = b;
        dst[i + 3] = a;
    }

    return out;
}

export class PetTintCache {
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
        const sheets = [
            { key: 'idle', img: idleImg },
            { key: 'run', img: runImg },
        ];
        const { fW, fH, totalFrames } = PET_FRAME_CONFIG;
        const totalSteps = sheets.length * totalMonsters * ELEMENT_KEYS.length * totalFrames;
        let done = 0;

        for (const sheet of sheets) {
            if (!sheet.img?.complete || sheet.img.naturalWidth === 0) continue;

            for (let row = 0; row < totalMonsters; row++) {
                if (!this.cache[sheet.key][row]) this.cache[sheet.key][row] = {};

                for (const elementKey of ELEMENT_KEYS) {
                    const frames = [];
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
                        const tinted = tintImageData(sourceData, elementKey);

                        const frameCanvas = document.createElement('canvas');
                        frameCanvas.width = fW;
                        frameCanvas.height = fH;
                        frameCanvas.getContext('2d').putImageData(tinted, 0, 0);
                        frames.push(frameCanvas);

                        done++;
                        if (onProgress) onProgress(done, totalSteps);
                    }

                    this.cache[sheet.key][row][elementKey] = frames;
                }
            }
        }
    }

    getFrameCanvas(sheetKey, monsterRow, elementKey, frameIndex) {
        return this.cache[sheetKey]?.[monsterRow]?.[elementKey]?.[frameIndex] || null;
    }

    drawFrame(ctx, sheetKey, monsterRow, elementKey, frameIndex, destX, destY, scale = 1) {
        const frameCanvas = this.getFrameCanvas(sheetKey, monsterRow, elementKey, frameIndex);
        if (!frameCanvas) return false;

        const { fW, fH } = PET_FRAME_CONFIG;
        const destW = fW * scale;
        const destH = fH * scale;

        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(frameCanvas, destX, destY, destW, destH);
        return true;
    }
}
