/**
 * Draw a simple pixel-art bow (128×128) using sharp raw pixel buffer
 */
const sharp = require('sharp');
const path = require('path');

const W = 128, H = 128;
const buf = Buffer.alloc(W * H * 4); // RGBA

function px(x, y) { return (y * W + x) * 4; }
function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = px(x, y);
  buf[i] = r; buf[i+1] = g; buf[i+2] = b; buf[i+3] = a;
}
function blendPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = px(x, y);
  const sa = a / 255;
  const da = buf[i+3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  buf[i]   = (r * sa + buf[i]   * da * (1 - sa)) / outA;
  buf[i+1] = (g * sa + buf[i+1] * da * (1 - sa)) / outA;
  buf[i+2] = (b * sa + buf[i+2] * da * (1 - sa)) / outA;
  buf[i+3] = outA * 255;
}
function line(x0, y0, x1, y1, r, g, b, thick = 2) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  for (;;) {
    for (let ty = -thick+1; ty < thick; ty++)
      for (let tx = -thick+1; tx < thick; tx++)
        blendPixel(x0 + tx, y0 + ty, r, g, b);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx)  { err += dx; y0 += sy; }
  }
}

// Bow shape: center at (64, 64)
// - Limbs: curved arc from bottom-left to top-left
// - Grip: brown handle at center
// - String: thin line from tip to tip through grip
// - Color: dark wood (#7a5c30) limbs, lighter wood (#a07840) grip, dark string (#3a3020)

const CX = 64, CY = 64;
const RADIUS = 52; // outer arc radius
const LIMB_W = 6;

// Draw arc limb (left side) - pixel by pixel approximation
function drawArcLimb(cx, cy, radius, startAngle, endAngle, r, g, b, thick) {
  for (let angle = startAngle; angle <= endAngle; angle += 0.8) {
    const rad = (angle * Math.PI) / 180;
    const px = Math.round(cx + radius * Math.cos(rad));
    const py = Math.round(cy + radius * Math.sin(rad));
    for (let t = -thick+1; t < thick; t++) {
      for (let tt = -thick+1; tt < thick; tt++) {
        blendPixel(px + tt, py + t, r, g, b);
      }
    }
  }
}

// Left limb (outer curve)
drawArcLimb(CX, CY, RADIUS, 100, 260, 90, 65, 30, 4); // dark brown
// Right limb (mirror)
drawArcLimb(CX, CY, RADIUS, -80, 80, 90, 65, 30, 4);

// Bow tips (ends of limbs)
for (let i = 0; i < 6; i++) {
  // Bottom tip
  blendPixel(CX - 5 + i, CY + RADIUS - 3, 70, 50, 20);
  blendPixel(CX - 6 + i, CY + RADIUS - 4, 60, 42, 15);
  // Top tip
  blendPixel(CX - 5 + i, CY - RADIUS + 3, 70, 50, 20);
  blendPixel(CX - 6 + i, CY - RADIUS + 4, 60, 42, 15);
}

// Grip / handle (center area, roughly 10×16 pixels)
for (let dy = -8; dy <= 8; dy++) {
  for (let dx = -3; dx <= 3; dx++) {
    const brightness = 110 + Math.abs(dx) * 5;
    blendPixel(CX + dx, CY + dy, brightness, 80, 30);
  }
}

// Bowstring: from bottom tip through grip to top tip
// String color: dark
const tipL = { x: Math.round(CX + RADIUS * Math.cos((260 * Math.PI) / 180)),
               y: Math.round(CY + RADIUS * Math.sin((260 * Math.PI) / 180)) };
const tipU = { x: Math.round(CX + RADIUS * Math.cos((-80 * Math.PI) / 180)),
               y: Math.round(CY + RADIUS * Math.sin((-80 * Math.PI) / 180)) };
const grip = { x: CX, y: CY };
line(tipL.x, tipL.y, grip.x, grip.y, 45, 35, 20, 1);
line(grip.x, grip.y, tipU.x, tipU.y, 45, 35, 20, 1);

// Grip wrap / detail
for (let dy = -6; dy <= 6; dy += 3) {
  for (let dx = -4; dx <= 4; dx++) {
    blendPixel(CX + dx, CY + dy, 80, 58, 22);
  }
}

// Highlight on limbs (lighter edge)
drawArcLimb(CX, CY, RADIUS - 2, 120, 240, 120, 88, 40, 1);
drawArcLimb(CX, CY, RADIUS - 2, -60, 60, 120, 88, 40, 1);

// Arrow nock hint at bottom of string
line(tipL.x - 2, tipL.y + 2, tipL.x + 2, tipL.y - 2, 160, 120, 60, 1);

sharp(buf, { raw: { width: W, height: H, channels: 4 } })
  .png()
  .toFile(path.join(__dirname, 'overlay_bow.png'))
  .then(() => console.log('overlay_bow.png done'))
  .catch(e => console.error(e));
