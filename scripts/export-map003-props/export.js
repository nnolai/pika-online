/**
 * Cut map007.webp props using mode7.js mapObjectsData polygons.
 * Output: export_map003_props/png/*.png + positions.json (+ png_major for Copilot)
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '../..');
const MODE7 = path.join(ROOT, 'modules', 'mode7.js');
const MAP007 = path.join(ROOT, 'map007.webp');
const OUT = path.join(ROOT, 'export_map003_props');
const OUT_PNG = path.join(OUT, 'png');
const OUT_MAJOR = path.join(OUT, 'png_major');

const WORLD_SIZE = 2048;
const MAP_CELLS = 50;

/** Major buildings / landmarks worth sending to image→3D first */
const MAJOR_NAME_RE =
  /^(醫院|醫院牌|武器店|防具店|風車|風車旁屋|橋上屋1|橋上屋2|橋右屋|右下屋2|右上屋|中右屋|貓屋|寶箱|噴水池|船|攤檔[1-4]|水水池|風車合體樹)$/;

function loadMapObjectsData() {
  const s = fs.readFileSync(MODE7, 'utf8');
  const start = s.indexOf('export const mapObjectsData = ');
  if (start < 0) throw new Error('mapObjectsData not found in mode7.js');
  const bracket = s.indexOf('[', start);
  let depth = 0;
  let end = -1;
  for (let i = bracket; i < s.length; i++) {
    if (s[i] === '[') depth++;
    else if (s[i] === ']') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end < 0) throw new Error('failed to parse mapObjectsData array');
  return Function(`return (${s.slice(bracket, end + 1)})`)();
}

function sanitizeFileName(name, index) {
  const base = String(name)
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return `${String(index).padStart(3, '0')}_${base || 'unnamed'}`;
}

function pointInPolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function buildAlphaMask(sw, sh, sx, sy, polygon) {
  const mask = Buffer.alloc(sw * sh, 0);
  for (let py = 0; py < sh; py++) {
    for (let px = 0; px < sw; px++) {
      if (pointInPolygon(sx + px + 0.5, sy + py + 0.5, polygon)) {
        mask[py * sw + px] = 255;
      }
    }
  }
  return mask;
}

async function cutOne(srcMeta, obj, index) {
  const xs = obj.polygon.map((p) => p.x);
  const ys = obj.polygon.map((p) => p.y);
  let sx = Math.floor(Math.min(...xs));
  let sy = Math.floor(Math.min(...ys));
  let ex = Math.ceil(Math.max(...xs));
  let ey = Math.ceil(Math.max(...ys));

  sx = Math.max(0, Math.min(sx, srcMeta.width - 1));
  sy = Math.max(0, Math.min(sy, srcMeta.height - 1));
  ex = Math.max(sx + 1, Math.min(ex, srcMeta.width));
  ey = Math.max(sy + 1, Math.min(ey, srcMeta.height));

  const sw = ex - sx;
  const sh = ey - sy;
  if (sw < 2 || sh < 2) return null;

  const { data, info } = await sharp(MAP007)
    .extract({ left: sx, top: sy, width: sw, height: sh })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const mask = buildAlphaMask(sw, sh, sx, sy, obj.polygon);
  const out = Buffer.from(data);
  for (let i = 0; i < sw * sh; i++) {
    const a = mask[i];
    out[i * 4 + 3] = Math.min(out[i * 4 + 3], a);
  }

  const fileBase = sanitizeFileName(obj.name, index);
  const fileName = `${fileBase}.png`;
  const pngPath = path.join(OUT_PNG, fileName);

  await sharp(out, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toFile(pngPath);

  const bx = sx + sw / 2;
  const by = sy + sh; // bottom-center (same as mode7.js)
  const isMajor = MAJOR_NAME_RE.test(obj.name);

  if (isMajor) {
    fs.copyFileSync(pngPath, path.join(OUT_MAJOR, fileName));
  }

  return {
    index,
    name: obj.name,
    file: `png/${fileName}`,
    major: isMajor,
    pixel: {
      sx,
      sy,
      sw,
      sh,
      bx: Math.round(bx * 1000) / 1000,
      by: Math.round(by * 1000) / 1000,
    },
    godot: {
      // 1 unit = 1 grid cell; world 2048px = 50 cells
      x: Math.round((bx / WORLD_SIZE) * MAP_CELLS * 1000) / 1000,
      z: Math.round((by / WORLD_SIZE) * MAP_CELLS * 1000) / 1000,
      // approximate footprint in cells (for scaling reference)
      width: Math.round((sw / WORLD_SIZE) * MAP_CELLS * 1000) / 1000,
      depth: Math.round((sh / WORLD_SIZE) * MAP_CELLS * 1000) / 1000,
    },
  };
}

async function main() {
  if (!fs.existsSync(MAP007)) throw new Error(`missing ${MAP007}`);
  if (!fs.existsSync(MODE7)) throw new Error(`missing ${MODE7}`);

  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT_PNG, { recursive: true });
  fs.mkdirSync(OUT_MAJOR, { recursive: true });

  const objects = loadMapObjectsData();
  const srcMeta = await sharp(MAP007).metadata();
  console.log(`map007: ${srcMeta.width}x${srcMeta.height}, objects: ${objects.length}`);

  const positions = [];
  let ok = 0;
  let fail = 0;

  for (let i = 0; i < objects.length; i++) {
    const obj = objects[i];
    try {
      const entry = await cutOne(srcMeta, obj, i);
      if (!entry) {
        console.warn(`skip tiny: ${obj.name}`);
        fail++;
        continue;
      }
      positions.push(entry);
      ok++;
      if ((i + 1) % 20 === 0 || i === objects.length - 1) {
        console.log(`… ${i + 1}/${objects.length}`);
      }
    } catch (err) {
      console.error(`fail ${i} ${obj.name}:`, err.message);
      fail++;
    }
  }

  const manifest = {
    source: {
      map007: 'map007.webp',
      map006: 'map006.webp',
      mode7: 'modules/mode7.js',
      worldSizePx: WORLD_SIZE,
      mapCells: MAP_CELLS,
      note: 'godot x/z = pixel / 2048 * 50; pivot is bottom-center (bx, by) like mode7',
    },
    counts: {
      total: objects.length,
      exported: ok,
      failedOrSkipped: fail,
      major: positions.filter((p) => p.major).length,
    },
    objects: positions,
  };

  fs.writeFileSync(path.join(OUT, 'positions.json'), JSON.stringify(manifest, null, 2), 'utf8');

  const majorList = positions
    .filter((p) => p.major)
    .map((p) => `- ${p.name} → ${path.basename(p.file)} @ godot(${p.godot.x}, ${p.godot.z})`)
    .join('\n');

  fs.writeFileSync(
    path.join(OUT, 'README.txt'),
    [
      'map003 prop export for Copilot 3D / Godot',
      '',
      'Folders:',
      '  png/        — all cut sprites (transparent PNG)',
      '  png_major/  — large buildings first (send these to Copilot 3D)',
      '  positions.json — name, pixel bbox, godot x/z',
      '',
      'Godot ground: use map006.webp as PlaneMesh albedo (50x50, center at 25,0,25).',
      'Place each .glb so its feet sit at godot (x, 0, z) from positions.json.',
      '',
      `Exported: ${ok}  Major: ${manifest.counts.major}`,
      '',
      'Major list:',
      majorList,
      '',
    ].join('\n'),
    'utf8'
  );

  console.log(`Done. exported=${ok} major=${manifest.counts.major} → ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
