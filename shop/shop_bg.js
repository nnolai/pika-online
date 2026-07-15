// shop/shop_bg.js — 商店背景 cover 裁切 + 遊戲感色調／暗角

/** 每店 focal 點（0–1）：闊圖左右裁、高圖上下裁 */
export const SHOP_BG_PRESETS = {
    weapon: {
        focusX: 0.54,
        focusY: 0.40,
        tint: 'rgba(230, 110, 0, 0.055)',
        vignette: 0.44,
        fallback: '#1e130c',
    },
    magic: {
        focusX: 0.48,
        focusY: 0.36,
        tint: 'rgba(100, 60, 180, 0.065)',
        vignette: 0.48,
        fallback: '#12081e',
    },
    adventure: {
        focusX: 0.50,
        focusY: 0.44,
        tint: 'rgba(80, 120, 60, 0.05)',
        vignette: 0.40,
        fallback: '#1a1408',
    },
    hospital: {
        focusX: 0.50,
        focusY: 0.38,
        tint: 'rgba(80, 200, 160, 0.045)',
        vignette: 0.38,
        fallback: '#0a1410',
    },
    item: {
        focusX: 0.52,
        focusY: 0.42,
        tint: 'rgba(200, 150, 60, 0.055)',
        vignette: 0.42,
        fallback: '#1a1408',
    },
    pet: {
        focusX: 0.48,
        focusY: 0.40,
        tint: 'rgba(80, 160, 100, 0.055)',
        vignette: 0.40,
        fallback: '#0e140a',
    },
    armor: {
        focusX: 0.54,
        focusY: 0.44,
        tint: 'rgba(100, 120, 150, 0.055)',
        vignette: 0.44,
        fallback: '#121418',
    },
    grocery: {
        focusX: 0.50,
        focusY: 0.46,
        tint: 'rgba(90, 140, 70, 0.05)',
        vignette: 0.38,
        fallback: '#141a0c',
    },
    bank: {
        focusX: 0.52,
        focusY: 0.42,
        tint: 'rgba(180, 150, 80, 0.05)',
        vignette: 0.42,
        fallback: '#1a160c',
    },
};

/**
 * 等比 cover 裁切繪製（唔拉伸變形）
 */
export function drawShopBackground(ctx, img, cw, ch, preset = {}) {
    const focusX = preset.focusX ?? 0.5;
    const focusY = preset.focusY ?? 0.5;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) {
        ctx.drawImage(img, 0, 0, cw, ch);
        return;
    }

    const ir = iw / ih;
    const cr = cw / ch;
    let sx;
    let sy;
    let sw;
    let sh;

    if (ir > cr) {
        sh = ih;
        sw = ih * cr;
        sx = Math.max(0, Math.min(iw - sw, (iw - sw) * focusX));
        sy = 0;
    } else {
        sw = iw;
        sh = iw / cr;
        sx = 0;
        sy = Math.max(0, Math.min(ih - sh, (ih - sh) * focusY));
    }

    ctx.imageSmoothingEnabled = true;
    if (typeof ctx.imageSmoothingQuality !== 'undefined') {
        ctx.imageSmoothingQuality = 'high';
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
}

export function drawShopBackgroundTint(ctx, cw, ch, tint) {
    if (!tint) return;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, cw, ch);
}

/** 四邊暗角，令 UI 羊皮紙更突出 */
export function drawShopVignette(ctx, cw, ch, strength = 0.42) {
    const cx = cw / 2;
    const cy = ch / 2;
    const r = Math.max(cw, ch) * 0.75;
    const g = ctx.createRadialGradient(cx, cy, r * 0.32, cx, cy, r);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.6, `rgba(0,0,0,${strength * 0.2})`);
    g.addColorStop(1, `rgba(0,0,0,${strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
}

/** 上下輕遮罩，改善標題／離開提示可讀性 */
export function drawShopUiShade(ctx, cw, ch) {
    const top = ctx.createLinearGradient(0, 0, 0, ch * 0.24);
    top.addColorStop(0, 'rgba(0,0,0,0.30)');
    top.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, cw, ch * 0.24);

    const bot = ctx.createLinearGradient(0, ch * 0.76, 0, ch);
    bot.addColorStop(0, 'rgba(0,0,0,0)');
    bot.addColorStop(1, 'rgba(0,0,0,0.26)');
    ctx.fillStyle = bot;
    ctx.fillRect(0, ch * 0.76, cw, ch * 0.24);
}

export function drawShopScene(ctx, img, cw, ch, presetKey) {
    const preset = SHOP_BG_PRESETS[presetKey] || SHOP_BG_PRESETS.weapon;
    drawShopBackground(ctx, img, cw, ch, preset);
    drawShopBackgroundTint(ctx, cw, ch, preset.tint);
    drawShopVignette(ctx, cw, ch, preset.vignette ?? 0.42);
    drawShopUiShade(ctx, cw, ch);
}

export function fillShopFallback(ctx, cw, ch, presetKey) {
    const preset = SHOP_BG_PRESETS[presetKey] || SHOP_BG_PRESETS.weapon;
    ctx.fillStyle = preset.fallback || '#1a1408';
    ctx.fillRect(0, 0, cw, ch);
}
