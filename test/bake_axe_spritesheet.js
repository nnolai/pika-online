/**
 * Bake axe onto every walk frame using right_hand_anchors_model01.json
 * Output: test/player_model01_axe_baked.webp (+ .png)
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const FRAME = 128;
const COLS = 6;
const ROWS = 5;

const SHEET = path.join(ROOT, 'character', 'player_model01.webp');
const AXE = path.join(ROOT, 'test', 'overlay_axe.webp');
const ANCHORS = path.join(ROOT, 'test', 'right_hand_anchors_model01.json');
const OUT_WEBP = path.join(ROOT, 'test', 'player_model01_axe_baked.webp');
const OUT_PNG = path.join(ROOT, 'test', 'player_model01_axe_baked.png');

const PAIR = {
  LEFT: 'RIGHT',
  DOWN_LEFT: 'DOWN_RIGHT',
  UP_LEFT: 'UP_RIGHT',
};

/** dirs that own a unique source row (non-flip). Bake once per row. */
const ROW_OWNER = ['UP', 'DOWN_RIGHT', 'DOWN', 'UP_RIGHT', 'RIGHT'];

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

async function loadRgba(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

function sampleAxe(axe, u, v) {
  // bilinear sample, u/v in pixel coords of axe image
  const x = clamp(u, 0, axe.w - 1.001);
  const y = clamp(v, 0, axe.h - 1.001);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, axe.w - 1);
  const y1 = Math.min(y0 + 1, axe.h - 1);
  const fx = x - x0;
  const fy = y - y0;
  const idx = (xx, yy) => (yy * axe.w + xx) * 4;
  const mix = (a, b, t) => a + (b - a) * t;
  const i00 = idx(x0, y0);
  const i10 = idx(x1, y0);
  const i01 = idx(x0, y1);
  const i11 = idx(x1, y1);
  const r = mix(mix(axe.data[i00], axe.data[i10], fx), mix(axe.data[i01], axe.data[i11], fx), fy);
  const g = mix(mix(axe.data[i00 + 1], axe.data[i10 + 1], fx), mix(axe.data[i01 + 1], axe.data[i11 + 1], fx), fy);
  const b = mix(mix(axe.data[i00 + 2], axe.data[i10 + 2], fx), mix(axe.data[i01 + 2], axe.data[i11 + 2], fx), fy);
  const a = mix(mix(axe.data[i00 + 3], axe.data[i10 + 3], fx), mix(axe.data[i01 + 3], axe.data[i11 + 3], fx), fy);
  return [r, g, b, a];
}

/**
 * Draw axe onto frame buffer (128x128 RGBA) — same math as editor:
 * translate(ax,ay) → rotate(angle°) → drawImage(-gx*size, -gy*size, size, size)
 */
function blitAxe(frame, axeSrc, ax, ay, angleDeg, size, gx, gy, behind) {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  // inverse map: for each dest pixel, find axe UV
  // dest relative to anchor: (dx, dy)
  // before rotate: [cos sin; -sin cos]? 
  // forward: p' = R * p, where p = (u - gx*size, v - gy*size), then + anchor
  // so screen = R * (uv - grip) + anchor
  // uv - grip = R^T * (screen - anchor)
  const pad = Math.ceil(size * 1.5);
  const x0 = Math.floor(ax - pad);
  const y0 = Math.floor(ay - pad);
  const x1 = Math.ceil(ax + pad);
  const y1 = Math.ceil(ay + pad);

  const blend = (di, src) => {
    const sa = src[3] / 255;
    if (sa <= 0.001) return;
    const da = frame[di + 3] / 255;
    const outA = sa + da * (1 - sa);
    if (outA <= 0.001) return;
    for (let c = 0; c < 3; c++) {
      const sc = src[c];
      const dc = frame[di + c];
      frame[di + c] = (sc * sa + dc * da * (1 - sa)) / outA;
    }
    frame[di + 3] = outA * 255;
  };

  // If behind: we need axe under character. Caller composites order.
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (x < 0 || y < 0 || x >= FRAME || y >= FRAME) continue;
      const dx = x - ax;
      const dy = y - ay;
      // inverse rotation
      const lx = dx * cos + dy * sin;
      const ly = -dx * sin + dy * cos;
      const u = lx + gx * size;
      const v = ly + gy * size;
      if (u < -0.5 || v < -0.5 || u >= size + 0.5 || v >= size + 0.5) continue;
      // map into axeSrc pixels (axeSrc may be full res; we treat logical size `size`)
      const su = (u / size) * (axeSrc.w - 1);
      const sv = (v / size) * (axeSrc.h - 1);
      const pix = sampleAxe(axeSrc, su, sv);
      if (pix[3] < 8) continue;
      const di = (y * FRAME + x) * 4;
      if (behind) {
        // only write where character is still transparent-ish? For bake-behind we draw axe first on empty then char.
        // This function assumes frame already has content when front; when behind, frame starts empty or axe-only.
        blend(di, pix);
      } else {
        blend(di, pix);
      }
    }
  }
}

function extractFrame(sheet, col, row) {
  const out = Buffer.alloc(FRAME * FRAME * 4);
  for (let y = 0; y < FRAME; y++) {
    for (let x = 0; x < FRAME; x++) {
      const sx = col * FRAME + x;
      const sy = row * FRAME + y;
      const si = (sy * sheet.w + sx) * 4;
      const di = (y * FRAME + x) * 4;
      out[di] = sheet.data[si];
      out[di + 1] = sheet.data[si + 1];
      out[di + 2] = sheet.data[si + 2];
      out[di + 3] = sheet.data[si + 3];
    }
  }
  return out;
}

function pasteFrame(sheet, col, row, frame) {
  for (let y = 0; y < FRAME; y++) {
    for (let x = 0; x < FRAME; x++) {
      const dx = col * FRAME + x;
      const dy = row * FRAME + y;
      const di = (dy * sheet.w + dx) * 4;
      const si = (y * FRAME + x) * 4;
      sheet.data[di] = frame[si];
      sheet.data[di + 1] = frame[si + 1];
      sheet.data[di + 2] = frame[si + 2];
      sheet.data[di + 3] = frame[si + 3];
    }
  }
}

async function main() {
  // save user's latest JSON if passed via stdin? use file; write from argv optional
  let anchors = JSON.parse(fs.readFileSync(ANCHORS, 'utf8'));

  // sync flip dirs from pairs for completeness
  for (const [flipDir, srcDir] of Object.entries(PAIR)) {
    if (anchors.dirs[srcDir]?.frames) {
      anchors.dirs[flipDir].frames = anchors.dirs[srcDir].frames.map((a) => (a ? { ...a } : null));
    }
  }
  anchors.stats = {
    set: Object.values(anchors.dirs).reduce((n, d) => n + d.frames.filter(Boolean).length, 0),
    total: 48,
  };
  fs.writeFileSync(ANCHORS, JSON.stringify(anchors, null, 2));

  const def = anchors.axeDefaults || { s: 0.44, gx: 0.3, gy: 0.74 };
  const size = FRAME * def.s;
  const gx = def.gx;
  const gy = def.gy;

  const sheet = await loadRgba(SHEET);
  if (sheet.w !== COLS * FRAME || sheet.h !== ROWS * FRAME) {
    throw new Error(`Unexpected sheet size ${sheet.w}x${sheet.h}`);
  }
  const axe = await loadRgba(AXE);

  const out = {
    data: Buffer.from(sheet.data),
    w: sheet.w,
    h: sheet.h,
  };

  for (const dirKey of ROW_OWNER) {
    const block = anchors.dirs[dirKey];
    if (!block) continue;
    const row = block.row;
    for (let col = 0; col < COLS; col++) {
      const a = block.frames[col];
      if (!a) {
        console.warn(`skip ${dirKey}[${col}] null`);
        continue;
      }
      const charFrame = extractFrame(sheet, col, row);
      let baked;
      if (a.z === 'back') {
        baked = Buffer.alloc(FRAME * FRAME * 4); // transparent
        blitAxe(baked, axe, a.x, a.y, a.angle || 0, size, gx, gy, true);
        // draw character on top (alpha over)
        for (let i = 0; i < baked.length; i += 4) {
          const sa = charFrame[i + 3] / 255;
          if (sa <= 0.001) continue;
          const da = baked[i + 3] / 255;
          const outA = sa + da * (1 - sa);
          for (let c = 0; c < 3; c++) {
            baked[i + c] = outA > 0
              ? (charFrame[i + c] * sa + baked[i + c] * da * (1 - sa)) / outA
              : 0;
          }
          baked[i + 3] = outA * 255;
        }
      } else {
        baked = Buffer.from(charFrame);
        blitAxe(baked, axe, a.x, a.y, a.angle || 0, size, gx, gy, false);
      }
      pasteFrame(out, col, row, baked);
      console.log(`baked ${dirKey} row=${row} frame=${col} @(${a.x},${a.y}) ang=${a.angle}° z=${a.z}`);
    }
  }

  // keep black bg: where alpha low, force black like original sheet
  for (let i = 0; i < out.data.length; i += 4) {
    if (out.data[i + 3] < 10) {
      out.data[i] = 0;
      out.data[i + 1] = 0;
      out.data[i + 2] = 0;
      out.data[i + 3] = 255;
    } else {
      out.data[i + 3] = 255;
    }
  }

  await sharp(out.data, { raw: { width: out.w, height: out.h, channels: 4 } })
    .png()
    .toFile(OUT_PNG);
  await sharp(OUT_PNG).webp({ quality: 92 }).toFile(OUT_WEBP);

  console.log('Wrote', OUT_PNG);
  console.log('Wrote', OUT_WEBP);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
