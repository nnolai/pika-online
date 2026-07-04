// pet/pet_element_tint_v2.js — Zone-based gradual recolor (preserves eyes/outlines/highlights)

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
    earth: { h: 125, targetSat: 0.42, lBoost: -0.02, strengthMul: 1.0 },
    water: { h: 208, targetSat: 0.48, lBoost: 0.00, strengthMul: 1.0 },
    fire: { h: 12, targetSat: 0.52, lBoost: 0.00, strengthMul: 1.0 },
    wind: { h: 50, targetSat: 0.22, lBoost: 0.10, strengthMul: 0.75 },
};

const ZONE_STRENGTH = {
    detail: 0.0,
    outline: 0.08,
    highlight: 0.18,
    accent: 0.28,
    body: 0.48,
};

const SAT_MIX_FACTOR = 0.45;
const ALPHA_THRESHOLD = 16;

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

function hueDelta(fromH, toH) {
    let delta = toH - fromH;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    return delta;
}

function classifyZone(h, s, l) {
    if (l < 0.14) return 'detail';
    if (l < 0.26 && s < 0.18) return 'outline';
    if (l > 0.78) return 'highlight';
    if (s > 0.38 && l >= 0.2 && l <= 0.75) return 'accent';
    return 'body';
}

export function tintImageDataV2(sourceData, elementKey) {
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
        const zone = classifyZone(h, s, l);
        const zoneStrength = ZONE_STRENGTH[zone] * preset.strengthMul;

        if (zoneStrength <= 0) {
            dst[i] = src[i];
            dst[i + 1] = src[i + 1];
            dst[i + 2] = src[i + 2];
            dst[i + 3] = a;
            continue;
        }

        const newH = h + hueDelta(h, preset.h) * zoneStrength;
        const newS = s + (preset.targetSat - s) * zoneStrength * SAT_MIX_FACTOR;
        const newL = clamp(l + preset.lBoost * zoneStrength, 0, 1);
        const [r, g, b] = hslToRgb(newH, clamp(newS, 0, 1), newL);

        dst[i] = r;
        dst[i + 1] = g;
        dst[i + 2] = b;
        dst[i + 3] = a;
    }

    return out;
}

export class PetTintCacheV2 {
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
                        const tinted = tintImageDataV2(sourceData, elementKey);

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
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(frameCanvas, destX, destY, fW * scale, fH * scale);
        return true;
    }
}

/** Drop-in alias matching V1 test page imports */
export const PetTintCache = PetTintCacheV2;
