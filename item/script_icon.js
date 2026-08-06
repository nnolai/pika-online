// item/script_icon.js — 以 ITEM_DATABASE.scriptIconId 驅動的動態 icon
(function (root) {
    const CANVAS_SIZE = 48;
    const DARK_GRAY = '#2e2e2e';
    const PET_FW = 96;
    const PET_FH = 96;
    const PET_SCALE = 0.88;
    const CRYSTAL_ALPHA = 0.36;

    const petIdle = new Image();
    petIdle.src = 'pet/pet_idle.webp';

    /** @type {Map<string, HTMLCanvasElement>} */
    const cache = new Map();

    function createSeededRng(seed) {
        let s = (seed ^ 0x9e3779b9) >>> 0;
        return function next() {
            s = (s + 0x6d2b79f5) >>> 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function getItemInfo(itemId) {
        const id = String(itemId ?? '');
        const db = root.ITEM_DATABASE;
        return db?.[id] || db?.[Number(id)] || null;
    }

    function getScriptIconId(itemId) {
        const info = getItemInfo(itemId);
        const sid = info?.scriptIconId ?? info?.script_iconID;
        const n = parseInt(sid, 10);
        return Number.isFinite(n) && n > 0 ? n : null;
    }

    function getTierFromItem(itemId, info) {
        if (Number.isFinite(info?.materialTier)) {
            return Math.max(1, Math.min(10, info.materialTier));
        }
        const m = String(info?.name || '').match(/LV\s*(\d+)/i);
        if (m) return Math.max(1, Math.min(10, parseInt(m[1], 10)));
        const sid = getScriptIconId(itemId);
        if (sid >= 2201 && sid <= 2210) return sid - 2200;
        if (sid >= 2001 && sid <= 2010) return sid - 2000;
        if (sid >= 2101 && sid <= 2110) return sid - 2100;
        return 1;
    }

    function paintDarkGrayBg(ctx, size) {
        ctx.fillStyle = DARK_GRAY;
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = 'rgba(240,240,240,0.18)';
        ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
    }

    function drawStarShape(ctx, cx, cy, spikes, outerR, innerR) {
        let rot = (Math.PI / 2) * 3;
        const step = Math.PI / spikes;
        ctx.beginPath();
        ctx.moveTo(cx, cy - outerR);
        for (let i = 0; i < spikes; i++) {
            ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
            rot += step;
            ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
            rot += step;
        }
        ctx.lineTo(cx, cy - outerR);
        ctx.closePath();
    }

    function drawFacet(ctx, points, fill, stroke) {
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.stroke();
    }

    // —— 印記 1001–1056 ——
    function resolveSkinRow(itemId) {
        const n = parseInt(itemId, 10);
        const fallback = Number.isFinite(n) && n > 200 ? n - 200 : 1;
        const key = `monster_${String(fallback).padStart(3, '0')}`;
        const db = root.MonsterDB;
        if (db?.[key]?.id != null) {
            return Math.max(1, parseInt(db[key].id, 10) || fallback);
        }
        return Math.max(1, fallback);
    }

    function drawCrystalSphere(ctx, w, h, alpha, tint) {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const r = Math.min(w, h) * 0.42;
        const t = tint || 'blue';
        ctx.save();
        const body = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.45, r * 0.15, cx, cy, r);
        if (t === 'purple') {
            body.addColorStop(0.0, `rgba(235, 200, 255, ${alpha + 0.16})`);
            body.addColorStop(0.45, `rgba(180, 120, 235, ${alpha})`);
            body.addColorStop(1.0, `rgba(110, 60, 180, ${Math.max(0.06, alpha - 0.22)})`);
            ctx.fillStyle = body;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(245, 220, 255, ${alpha + 0.32})`;
            ctx.lineWidth = Math.max(1, w / 24);
            ctx.beginPath();
            ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha + 0.2})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(cx - r * 0.24, cy - r * 0.28, r * 0.26, Math.PI * 0.15, Math.PI * 1.55);
            ctx.stroke();
            ctx.strokeStyle = `rgba(200, 160, 245, ${alpha + 0.1})`;
            ctx.beginPath();
            ctx.moveTo(cx - r * 0.45, cy + r * 0.16);
            ctx.lineTo(cx + r * 0.35, cy - r * 0.03);
            ctx.moveTo(cx - r * 0.24, cy + r * 0.46);
            ctx.lineTo(cx + r * 0.12, cy + r * 0.2);
            ctx.stroke();
        } else {
            body.addColorStop(0.0, `rgba(190, 235, 255, ${alpha + 0.18})`);
            body.addColorStop(0.45, `rgba(130, 185, 255, ${alpha})`);
            body.addColorStop(1.0, `rgba(80, 120, 235, ${Math.max(0.07, alpha - 0.24)})`);
            ctx.fillStyle = body;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(220, 245, 255, ${alpha + 0.34})`;
            ctx.lineWidth = Math.max(1, w / 24);
            ctx.beginPath();
            ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha + 0.22})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(cx - r * 0.24, cy - r * 0.28, r * 0.26, Math.PI * 0.15, Math.PI * 1.55);
            ctx.stroke();
            ctx.strokeStyle = `rgba(170, 205, 255, ${alpha + 0.1})`;
            ctx.beginPath();
            ctx.moveTo(cx - r * 0.45, cy + r * 0.16);
            ctx.lineTo(cx + r * 0.35, cy - r * 0.03);
            ctx.moveTo(cx - r * 0.24, cy + r * 0.46);
            ctx.lineTo(cx + r * 0.12, cy + r * 0.2);
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawImprint(ctx, itemId, size) {
        paintDarkGrayBg(ctx, size);
        if (!petIdle.complete || petIdle.naturalWidth <= 0) return false;
        const skinRow = resolveSkinRow(itemId);
        const fit = Math.min(size / PET_FW, size / PET_FH) * PET_SCALE;
        const dw = PET_FW * fit;
        const dh = PET_FH * fit;
        const dx = (size - dw) / 2;
        const dy = (size - dh) / 2;
        const srcY = Math.max(0, skinRow - 1) * PET_FH;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(petIdle, 0, srcY, PET_FW, PET_FH, dx, dy, dw, dh);
        drawCrystalSphere(ctx, size, size, CRYSTAL_ALPHA);
        return true;
    }

    function resolvePetBallSkinRow(itemId, info) {
        const key = String(info?.grantMonsterKey || '');
        const m = key.match(/monster_(\d+)/i);
        if (m) {
            const n = parseInt(m[1], 10);
            const db = root.MonsterDB;
            if (db?.[key]?.id != null) {
                return Math.max(1, parseInt(db[key].id, 10) || n);
            }
            return Math.max(1, n);
        }
        const sid = getScriptIconId(itemId);
        if (sid >= 2501 && sid <= 2556) return sid - 2500;
        return 1;
    }

    function drawPetBall(ctx, itemId, info, size) {
        paintDarkGrayBg(ctx, size);
        if (!petIdle.complete || petIdle.naturalWidth <= 0) return false;
        const skinRow = resolvePetBallSkinRow(itemId, info);
        const fit = Math.min(size / PET_FW, size / PET_FH) * PET_SCALE;
        const dw = PET_FW * fit;
        const dh = PET_FH * fit;
        const dx = (size - dw) / 2;
        const dy = (size - dh) / 2;
        const srcY = Math.max(0, skinRow - 1) * PET_FH;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(petIdle, 0, srcY, PET_FW, PET_FH, dx, dy, dw, dh);
        drawCrystalSphere(ctx, size, size, CRYSTAL_ALPHA, 'purple');
        return true;
    }

    // —— 摩拉商城 2401 卷軸 / 2402–2405 藥劑 / 2406–2407 體型劑 ——
    function drawSkillScroll(ctx, size) {
        paintDarkGrayBg(ctx, size);
        const s = size / 48;
        ctx.save();
        ctx.scale(s, s);
        ctx.fillStyle = '#e8d9b0';
        ctx.strokeStyle = '#8a7348';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(12, 10);
        ctx.lineTo(36, 10);
        ctx.quadraticCurveTo(38, 14, 36, 18);
        ctx.lineTo(36, 38);
        ctx.quadraticCurveTo(24, 42, 12, 38);
        ctx.lineTo(12, 18);
        ctx.quadraticCurveTo(10, 14, 12, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#c4a574';
        ctx.fillRect(11, 9, 26, 4);
        ctx.fillRect(11, 37, 26, 3);
        // lightning bolt
        ctx.fillStyle = '#f1c40f';
        ctx.strokeStyle = '#d4a017';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(26, 16);
        ctx.lineTo(20, 26);
        ctx.lineTo(24, 26);
        ctx.lineTo(22, 36);
        ctx.lineTo(30, 24);
        ctx.lineTo(26, 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        return true;
    }

    function potionLiquidColor(sid) {
        if (sid === 2402) return { fill: '#2ecc71', deep: '#1e8449', glow: 'rgba(46,204,113,0.45)' };
        if (sid === 2403) return { fill: '#3498db', deep: '#1a5276', glow: 'rgba(52,152,219,0.45)' };
        if (sid === 2404) return { fill: '#e74c3c', deep: '#922b21', glow: 'rgba(231,76,60,0.45)' };
        return { fill: '#f1c40f', deep: '#9a7b0a', glow: 'rgba(241,196,15,0.45)' };
    }

    function drawElementPotion(ctx, size, sid) {
        paintDarkGrayBg(ctx, size);
        const s = size / 48;
        const col = potionLiquidColor(sid);
        ctx.save();
        ctx.scale(s, s);
        // neck
        ctx.fillStyle = '#d5d8dc';
        ctx.fillRect(20, 8, 8, 8);
        ctx.strokeStyle = '#7f8c8d';
        ctx.strokeRect(20.5, 8.5, 7, 7);
        // cork
        ctx.fillStyle = '#a67c52';
        ctx.fillRect(21, 6, 6, 3);
        // bottle body
        ctx.beginPath();
        ctx.moveTo(16, 16);
        ctx.lineTo(32, 16);
        ctx.quadraticCurveTo(36, 20, 35, 28);
        ctx.lineTo(33, 40);
        ctx.quadraticCurveTo(24, 44, 15, 40);
        ctx.lineTo(13, 28);
        ctx.quadraticCurveTo(12, 20, 16, 16);
        ctx.closePath();
        ctx.fillStyle = 'rgba(230,240,255,0.35)';
        ctx.fill();
        ctx.strokeStyle = '#aab7b8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // liquid
        ctx.beginPath();
        ctx.moveTo(15, 24);
        ctx.lineTo(33, 24);
        ctx.lineTo(32.5, 38);
        ctx.quadraticCurveTo(24, 42, 15.5, 38);
        ctx.closePath();
        const lg = ctx.createLinearGradient(16, 24, 32, 40);
        lg.addColorStop(0, col.fill);
        lg.addColorStop(1, col.deep);
        ctx.fillStyle = lg;
        ctx.fill();
        // highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(18, 18);
        ctx.lineTo(18, 34);
        ctx.stroke();
        ctx.restore();
        return true;
    }

    function drawPetScalePotion(ctx, size, grow) {
        paintDarkGrayBg(ctx, size);
        const s = size / 48;
        const col = grow
            ? { fill: '#e67e22', deep: '#a04000', glow: 'rgba(230,126,34,0.45)' }
            : { fill: '#5dade2', deep: '#1a5276', glow: 'rgba(93,173,226,0.45)' };
        ctx.save();
        ctx.scale(s, s);
        // neck + cork
        ctx.fillStyle = '#d5d8dc';
        ctx.fillRect(20, grow ? 6 : 10, 8, 8);
        ctx.fillStyle = '#a67c52';
        ctx.fillRect(21, grow ? 4 : 8, 6, 3);
        // bottle body (grow = taller, shrink = stubby)
        ctx.beginPath();
        if (grow) {
            ctx.moveTo(15, 14);
            ctx.lineTo(33, 14);
            ctx.quadraticCurveTo(37, 20, 36, 30);
            ctx.lineTo(34, 42);
            ctx.quadraticCurveTo(24, 46, 14, 42);
            ctx.lineTo(12, 30);
            ctx.quadraticCurveTo(11, 20, 15, 14);
        } else {
            ctx.moveTo(14, 18);
            ctx.lineTo(34, 18);
            ctx.quadraticCurveTo(38, 22, 36, 30);
            ctx.lineTo(33, 40);
            ctx.quadraticCurveTo(24, 44, 15, 40);
            ctx.lineTo(12, 30);
            ctx.quadraticCurveTo(10, 22, 14, 18);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(230,240,255,0.35)';
        ctx.fill();
        ctx.strokeStyle = '#aab7b8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // liquid
        ctx.beginPath();
        ctx.moveTo(15, grow ? 22 : 24);
        ctx.lineTo(33, grow ? 22 : 24);
        ctx.lineTo(32.5, 38);
        ctx.quadraticCurveTo(24, 42, 15.5, 38);
        ctx.closePath();
        const lg = ctx.createLinearGradient(16, 24, 32, 40);
        lg.addColorStop(0, col.fill);
        lg.addColorStop(1, col.deep);
        ctx.fillStyle = lg;
        ctx.fill();
        // arrow mark
        ctx.fillStyle = grow ? '#fff3e0' : '#eaf2f8';
        ctx.strokeStyle = grow ? '#922b21' : '#1a5276';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (grow) {
            ctx.moveTo(24, 18);
            ctx.lineTo(18, 26);
            ctx.lineTo(22, 26);
            ctx.lineTo(22, 34);
            ctx.lineTo(26, 34);
            ctx.lineTo(26, 26);
            ctx.lineTo(30, 26);
        } else {
            ctx.moveTo(24, 36);
            ctx.lineTo(18, 28);
            ctx.lineTo(22, 28);
            ctx.lineTo(22, 20);
            ctx.lineTo(26, 20);
            ctx.lineTo(26, 28);
            ctx.lineTo(30, 28);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        return true;
    }

    // —— 礦石 2201–2210 ——
    function orePalette(tier) {
        const ramp = [
            ['#a66c45', '#c09063', '#80543a'],
            ['#7f8a95', '#9ca8b3', '#65707a'],
            ['#8f8a9b', '#b8b4c7', '#6f6a7d'],
            ['#bcc5cf', '#dde3ea', '#909aa4'],
            ['#bc9f52', '#e0c77d', '#8f7a3a'],
            ['#89b1cf', '#b5d6f1', '#5f87a9'],
            ['#4b596a', '#727f91', '#2f3846'],
            ['#5bbecf', '#89e5f2', '#2f8292'],
            ['#7f90aa', '#b6c5dd', '#4f5f77'],
            ['#a67bcf', '#d2b0f3', '#734f97'],
        ];
        return ramp[Math.max(0, Math.min(9, tier - 1))];
    }

    function drawOre(ctx, itemId, info, size) {
        const tier = getTierFromItem(itemId, info);
        const rng = createSeededRng((Number(itemId) * 157 + tier * 911) >>> 0);
        const [dark, mid, bright] = orePalette(tier);
        const glow = Math.min(1, 0.12 + tier * 0.045);
        const sharp = Math.min(1, 0.2 + tier * 0.04);
        paintDarkGrayBg(ctx, size);
        const s = size / 48;
        ctx.save();
        ctx.scale(s, s);
        ctx.translate(24, 24);
        ctx.rotate(-0.25 + rng() * 0.5);
        ctx.shadowColor = `rgba(235,245,255,${0.12 + glow * 0.35})`;
        ctx.shadowBlur = 2 + tier * 0.55;
        const core = [
            [-10 - rng() * 3, -7 - rng() * 4],
            [-4 - rng() * 2, -13 - rng() * 5],
            [4 + rng() * 2, -12 - rng() * 4],
            [12 + rng() * 3, -5 - rng() * 3],
            [9 + rng() * 3, 7 + rng() * 3],
            [2 + rng() * 2, 13 + rng() * 4],
            [-6 - rng() * 3, 10 + rng() * 4],
            [-12 - rng() * 3, 2 + rng() * 3],
        ];
        drawFacet(ctx, core, mid, 'rgba(25,25,25,0.45)');
        const shardCount = 2 + Math.floor(tier / 3);
        for (let i = 0; i < shardCount; i += 1) {
            const ox = -10 + rng() * 20;
            const oy = -10 + rng() * 20;
            const len = 5 + rng() * (6 + tier * 0.4);
            const wid = 2 + rng() * (2 + sharp * 2);
            drawFacet(ctx, [[ox, oy - len], [ox + wid, oy], [ox - wid, oy + len * 0.25]], bright, 'rgba(255,255,255,0.15)');
        }
        ctx.strokeStyle = `rgba(255,255,255,${0.2 + sharp * 0.3})`;
        ctx.lineWidth = 1;
        const veins = 1 + Math.floor(tier / 2);
        for (let i = 0; i < veins; i += 1) {
            ctx.beginPath();
            ctx.moveTo(-9 + rng() * 18, -9 + rng() * 18);
            ctx.lineTo(-9 + rng() * 18, -9 + rng() * 18);
            ctx.stroke();
        }
        if (tier >= 7) {
            ctx.fillStyle = `rgba(220,245,255,${0.22 + glow * 0.2})`;
            const spark = 2 + Math.floor((tier - 6) / 2);
            for (let i = 0; i < spark; i += 1) {
                ctx.beginPath();
                ctx.arc(-12 + rng() * 24, -12 + rng() * 24, 0.8 + rng() * 1.2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
        if (tier >= 4) {
            const cx = size / 2;
            const aura = ctx.createRadialGradient(cx, cx, size * 0.2, cx, cx, size * 0.5);
            aura.addColorStop(0, `rgba(255,255,255,${0.06 + glow * 0.08})`);
            aura.addColorStop(0.7, `rgba(220,230,240,${0.06 + glow * 0.16})`);
            aura.addColorStop(1, 'rgba(220,230,240,0)');
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(cx, cx, size * 0.44, 0, Math.PI * 2);
            ctx.fill();
        }
        void dark;
        return true;
    }

    // —— 毛皮 2001–2010 ——
    function furPalette(tier) {
        const ramp = [
            ['#6b4a32', '#8d6848', '#4a3220'],
            ['#6e6e6e', '#9a9a9a', '#4a4a4a'],
            ['#5c4030', '#7a5840', '#3a2818'],
            ['#6b4e2e', '#8f6a3e', '#44301a'],
            ['#c8c4bc', '#ece8e0', '#8a8680'],
            ['#c48a3a', '#e0b060', '#7a5020'],
            ['#4a7a58', '#6aaa7a', '#2a4a34'],
            ['#7a90b0', '#a8c0d8', '#4a6080'],
            ['#5a6a8a', '#8898b8', '#304060'],
            ['#7a4a9a', '#b080d0', '#4a2870'],
        ];
        return ramp[Math.max(0, Math.min(9, tier - 1))];
    }

    function drawFur(ctx, itemId, info, size) {
        const tier = getTierFromItem(itemId, info);
        const rng = createSeededRng((Number(itemId) * 233 + tier * 701) >>> 0);
        const [dark, mid, bright] = furPalette(tier);
        paintDarkGrayBg(ctx, size);
        const s = size / 48;
        ctx.save();
        ctx.scale(s, s);
        ctx.translate(24, 26);
        ctx.rotate(-0.15 + rng() * 0.3);
        // folded hide
        drawFacet(ctx, [
            [-14 - rng() * 2, -8],
            [-2, -14 - rng() * 2],
            [12 + rng() * 2, -10],
            [14, 4 + rng() * 2],
            [4, 12],
            [-12 - rng(), 8],
        ], mid, 'rgba(20,15,10,0.5)');
        drawFacet(ctx, [
            [-8, -4],
            [2, -10],
            [10, -2],
            [6, 6],
            [-6, 4],
        ], bright, 'rgba(255,255,255,0.12)');
        // fur fringe
        ctx.strokeStyle = dark;
        ctx.lineWidth = 1.2;
        const fringe = 6 + Math.floor(tier / 2);
        for (let i = 0; i < fringe; i += 1) {
            const a = -1.1 + (i / fringe) * 2.2;
            const x0 = Math.cos(a) * 12;
            const y0 = Math.sin(a) * 8 + 2;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x0 + Math.cos(a) * (3 + rng() * 3), y0 + Math.sin(a) * (3 + rng() * 3));
            ctx.stroke();
        }
        // spots / scales at higher tiers
        if (tier >= 5) {
            ctx.fillStyle = `rgba(30,20,15,${0.25 + tier * 0.03})`;
            const spots = 2 + Math.floor(tier / 2);
            for (let i = 0; i < spots; i += 1) {
                ctx.beginPath();
                ctx.ellipse(-6 + rng() * 14, -4 + rng() * 10, 1.5 + rng() * 2, 1 + rng() * 1.5, rng(), 0, Math.PI * 2);
                ctx.fill();
            }
        }
        if (tier >= 8) {
            ctx.strokeStyle = `rgba(200,180,255,${0.25 + (tier - 8) * 0.1})`;
            ctx.lineWidth = 1;
            for (let i = 0; i < 3; i += 1) {
                ctx.beginPath();
                ctx.arc(-4 + rng() * 10, -2 + rng() * 8, 3 + rng() * 3, 0, Math.PI * 1.2);
                ctx.stroke();
            }
        }
        ctx.restore();
        return true;
    }

    // —— 線材 2101–2110 ——
    function threadPalette(tier) {
        const ramp = [
            ['#8a7a5a', '#c4b090', '#5a4a30'],
            ['#d8d0c0', '#f0ebe0', '#a09888'],
            ['#9aab7a', '#c8d8a8', '#6a7a4a'],
            ['#e8d8c8', '#fff5ea', '#b8a898'],
            ['#c0c8d0', '#e8f0f8', '#8898a8'],
            ['#90a0d0', '#c0d0f0', '#5868a0'],
            ['#d0a070', '#f0d0a0', '#906030'],
            ['#a090d0', '#d0c0f0', '#605090'],
            ['#a0d0e8', '#d0f0ff', '#5080a0'],
            ['#c090e0', '#e8c0ff', '#8040b0'],
        ];
        return ramp[Math.max(0, Math.min(9, tier - 1))];
    }

    function drawThread(ctx, itemId, info, size) {
        const tier = getTierFromItem(itemId, info);
        const rng = createSeededRng((Number(itemId) * 307 + tier * 503) >>> 0);
        const [dark, mid, bright] = threadPalette(tier);
        paintDarkGrayBg(ctx, size);
        const s = size / 48;
        ctx.save();
        ctx.scale(s, s);
        // spool core
        ctx.fillStyle = dark;
        ctx.fillRect(18, 10, 12, 28);
        ctx.fillStyle = mid;
        ctx.fillRect(16, 8, 16, 4);
        ctx.fillRect(16, 36, 16, 4);
        // wound thread
        ctx.strokeStyle = bright;
        ctx.lineWidth = 1.4;
        const loops = 5 + Math.floor(tier / 2);
        for (let i = 0; i < loops; i += 1) {
            const y = 12 + i * (22 / loops);
            ctx.beginPath();
            ctx.ellipse(24, y, 9 + rng() * 2, 2.2 + rng() * 0.8, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        // loose strand
        ctx.strokeStyle = mid;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(33, 14 + rng() * 4);
        ctx.quadraticCurveTo(40 + rng() * 3, 22, 36 + rng() * 4, 34);
        ctx.stroke();
        if (tier >= 5) {
            ctx.strokeStyle = `rgba(255,255,255,${0.25 + tier * 0.04})`;
            ctx.beginPath();
            ctx.moveTo(20, 16);
            ctx.lineTo(28, 20);
            ctx.moveTo(20, 24);
            ctx.lineTo(28, 28);
            ctx.stroke();
        }
        if (tier >= 8) {
            ctx.fillStyle = `rgba(200,230,255,${0.35})`;
            for (let i = 0; i < 3; i += 1) {
                ctx.beginPath();
                ctx.arc(20 + rng() * 10, 14 + rng() * 18, 1, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
        return true;
    }

    // —— 地下城通行証 2301–2319（5F–95F，每 5 層） ——
    function resolveDungeonPassFloor(itemId, info, sid) {
        if (Number.isFinite(info?.dungeonPassFloor)) return info.dungeonPassFloor;
        if (info?.jumpTo?.floor != null) return Math.max(5, (parseInt(info.jumpTo.floor, 10) || 6) - 1);
        if (sid >= 2301 && sid <= 2319) return (sid - 2300) * 5;
        const n = parseInt(itemId, 10);
        if (Number.isFinite(n) && n >= 8 && n <= 26) return (n - 7) * 5;
        return 5;
    }

    function passPalette(floor) {
        const t = Math.max(0, Math.min(18, (floor / 5) - 1)) / 18;
        const stops = [
            { ink: '#c4a574', seal: '#8b6914', glow: '#e8d4a8' },
            { ink: '#d4c090', seal: '#a08030', glow: '#f0e0b0' },
            { ink: '#c0c8d0', seal: '#6080a0', glow: '#e0f0ff' },
            { ink: '#90b8e0', seal: '#3060a0', glow: '#b8dfff' },
            { ink: '#b090e0', seal: '#6030a0', glow: '#e0c8ff' },
            { ink: '#e090d0', seal: '#902060', glow: '#ffc0f0' },
            { ink: '#f0a070', seal: '#c04020', glow: '#ffd0a0' },
        ];
        const idx = Math.min(stops.length - 2, Math.floor(t * (stops.length - 1)));
        const local = (t * (stops.length - 1)) - idx;
        function mix(a, b, u) {
            const pa = parseInt(a.slice(1), 16);
            const pb = parseInt(b.slice(1), 16);
            const r = Math.round(((pa >> 16) & 255) * (1 - u) + ((pb >> 16) & 255) * u);
            const g = Math.round(((pa >> 8) & 255) * (1 - u) + ((pb >> 8) & 255) * u);
            const bl = Math.round((pa & 255) * (1 - u) + (pb & 255) * u);
            return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
        }
        const a = stops[idx];
        const b = stops[idx + 1];
        return {
            ink: mix(a.ink, b.ink, local),
            seal: mix(a.seal, b.seal, local),
            glow: mix(a.glow, b.glow, local),
        };
    }

    // 神秘的女巫通行証 (scriptIconId 2320)
    function drawWitchPass(ctx, size) {
        paintDarkGrayBg(ctx, size);
        const s = size / 48;
        ctx.save();
        ctx.scale(s, s);

        // 尖帽剪影
        ctx.fillStyle = '#1a0d3a';
        ctx.beginPath();
        ctx.moveTo(24, 4);
        ctx.lineTo(32, 22);
        ctx.lineTo(36, 22);
        ctx.lineTo(40, 30);
        ctx.lineTo(8, 30);
        ctx.lineTo(12, 22);
        ctx.lineTo(16, 22);
        ctx.closePath();
        ctx.fill();

        // 帽子邊緣裝飾
        ctx.strokeStyle = '#7b2fbe';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 帽子星星
        ctx.fillStyle = '#e0aaff';
        drawStarShape(ctx, 24, 13, 5, 2.5, 1.2);
        ctx.fill();

        // 傳送門
        ctx.beginPath();
        ctx.arc(24, 38, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#4cc9f0';
        ctx.globalAlpha = 0.3;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#4cc9f0';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 門內符文
        ctx.strokeStyle = 'rgba(76,201,240,0.8)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(24, 38, 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(20, 38);
        ctx.lineTo(28, 38);
        ctx.moveTo(24, 34);
        ctx.lineTo(24, 42);
        ctx.stroke();

        ctx.restore();
        return true;
    }

    function drawDungeonPass(ctx, itemId, info, size, sid) {
        const floor = resolveDungeonPassFloor(itemId, info, sid);
        const pal = passPalette(floor);
        paintDarkGrayBg(ctx, size);
        const s = size / 48;
        ctx.save();
        ctx.scale(s, s);

        ctx.fillStyle = '#3a342c';
        ctx.fillRect(8, 6, 32, 36);
        ctx.fillStyle = '#4a4238';
        ctx.fillRect(9, 7, 30, 34);
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(10.5, 8.5, 27, 31);

        ctx.fillStyle = pal.seal;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(11, 9, 26, 7);
        ctx.globalAlpha = 1;

        ctx.beginPath();
        ctx.arc(24, 28, 9, 0, Math.PI * 2);
        ctx.fillStyle = pal.seal;
        ctx.fill();
        ctx.strokeStyle = pal.glow;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(24, 28, 6.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        const label = String(floor);
        ctx.fillStyle = '#1a1208';
        ctx.font = `bold ${label.length >= 2 ? 9 : 11}px "Segoe UI", "Microsoft JhengHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 24, 27.5);
        ctx.fillStyle = pal.glow;
        ctx.globalAlpha = 0.9;
        ctx.fillText(label, 24, 27);
        ctx.globalAlpha = 1;

        ctx.font = 'bold 6px "Segoe UI", sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillText('F', 24, 33.5);

        if (floor >= 50) {
            ctx.strokeStyle = pal.glow;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(14, 14);
            ctx.lineTo(18, 12);
            ctx.lineTo(22, 14);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(26, 14);
            ctx.lineTo(30, 12);
            ctx.lineTo(34, 14);
            ctx.stroke();
        }
        if (floor >= 80) {
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.arc(14 + i * 8, 40, 0.9, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.restore();
        return true;
    }

    function renderToCanvas(itemId, size) {
        const info = getItemInfo(itemId);
        const sid = getScriptIconId(itemId);
        if (!sid || !info) return null;

        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        let ok = false;
        if (sid >= 1001 && sid <= 1056) {
            ok = drawImprint(ctx, itemId, size);
            if (!ok) return null;
        } else if (sid >= 2201 && sid <= 2210) {
            ok = drawOre(ctx, itemId, info, size);
        } else if (sid >= 2001 && sid <= 2010) {
            ok = drawFur(ctx, itemId, info, size);
        } else if (sid >= 2101 && sid <= 2110) {
            ok = drawThread(ctx, itemId, info, size);
        } else if (sid >= 2301 && sid <= 2319) {
            ok = drawDungeonPass(ctx, itemId, info, size, sid);
        } else if (sid === 2401) {
            ok = drawSkillScroll(ctx, size);
        } else if (sid >= 2402 && sid <= 2405) {
            ok = drawElementPotion(ctx, size, sid);
        } else if (sid === 2406) {
            ok = drawPetScalePotion(ctx, size, true);
        } else if (sid === 2407) {
            ok = drawPetScalePotion(ctx, size, false);
        } else if (sid === 2320) {
            ok = drawWitchPass(ctx, size);
        } else if (sid >= 2501 && sid <= 2556) {
            ok = drawPetBall(ctx, itemId, info, size);
            if (!ok) return null;
        } else {
            return null;
        }
        return ok ? canvas : null;
    }

    function getScriptIconSpriteInfo(itemId) {
        const sid = getScriptIconId(itemId);
        if (!sid) return null;
        const cacheKey = `${sid}_${itemId}_${CANVAS_SIZE}`;
        let sheet = cache.get(cacheKey);
        if (!sheet) {
            sheet = renderToCanvas(itemId, CANVAS_SIZE);
            if (!sheet) return null;
            cache.set(cacheKey, sheet);
        }
        return { sheet, sx: 0, sy: 0, sw: CANVAS_SIZE, sh: CANVAS_SIZE };
    }

    function drawScriptIconInBox(ctx, itemId, bx, by, bw, bh) {
        const sprite = getScriptIconSpriteInfo(itemId);
        if (!sprite?.sheet) return false;
        const scale = Math.min(bw / sprite.sw, bh / sprite.sh);
        const dw = sprite.sw * scale;
        const dh = sprite.sh * scale;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
            sprite.sheet, sprite.sx, sprite.sy, sprite.sw, sprite.sh,
            bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh,
        );
        return true;
    }

    function invalidateCache() {
        cache.clear();
    }

    petIdle.onload = invalidateCache;

    root.ScriptIcon = {
        getScriptIconId,
        getScriptIconSpriteInfo,
        drawScriptIconInBox,
        // aliases
        isImprintItemId: (itemId) => {
            const sid = getScriptIconId(itemId);
            return sid >= 1001 && sid <= 1056;
        },
        getImprintSpriteInfo: getScriptIconSpriteInfo,
        drawImprintIconInBox: drawScriptIconInBox,
        invalidateCache,
    };
})(typeof window !== 'undefined' ? window : globalThis);
