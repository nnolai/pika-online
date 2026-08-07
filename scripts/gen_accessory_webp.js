/**
 * Generate polished accessory webp icons (6 types × 5 qualities).
 * 256 viewBox art → export 128px webp (UI scales to ~41px, stays sharp).
 * Usage: node scripts/gen_accessory_webp.js
 */
const fs = require('fs');
const path = require('path');

async function main() {
    let sharp;
    try {
        sharp = require('sharp');
    } catch {
        require('child_process').execSync('npm install sharp --no-save', {
            cwd: path.join(__dirname, '..'),
            stdio: 'inherit',
        });
        sharp = require('sharp');
    }

    const { ACC_TYPES, QUALITY_KEYS } = require('../item/accessory_stats.js');
    const outDir = path.join(__dirname, '../item/webp/accessory');
    fs.mkdirSync(outDir, { recursive: true });

    const QUALITY = {
        common: { stroke: '#F2F2F2', glow: '#FFFFFF', glowOp: 0.2, width: 2.8 },
        rare: { stroke: '#5CFF7A', glow: '#00FF55', glowOp: 0.55, width: 3.2 },
        fine: { stroke: '#5CB0FF', glow: '#2090FF', glowOp: 0.55, width: 3.2 },
        epic: { stroke: '#D888FF', glow: '#C040FF', glowOp: 0.6, width: 3.6 },
        legendary: { stroke: '#FFC050', glow: '#FF9A20', glowOp: 0.7, width: 4 },
    };

    function defsBlock() {
        return `
  <defs>
    <linearGradient id="gold" x1="12%" y1="8%" x2="88%" y2="92%">
      <stop offset="0%" stop-color="#FFF8D0"/>
      <stop offset="28%" stop-color="#F0D060"/>
      <stop offset="62%" stop-color="#C9971A"/>
      <stop offset="100%" stop-color="#7A5608"/>
    </linearGradient>
    <linearGradient id="goldEdge" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.75"/>
      <stop offset="45%" stop-color="#FFFFFF" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.35"/>
    </linearGradient>
    <linearGradient id="silver" x1="10%" y1="0%" x2="90%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="40%" stop-color="#D5DEE8"/>
      <stop offset="100%" stop-color="#667788"/>
    </linearGradient>
    <linearGradient id="bronze" x1="10%" y1="0%" x2="90%" y2="100%">
      <stop offset="0%" stop-color="#F0C898"/>
      <stop offset="45%" stop-color="#D08030"/>
      <stop offset="100%" stop-color="#6A3010"/>
    </linearGradient>
    <linearGradient id="rose" x1="10%" y1="0%" x2="90%" y2="100%">
      <stop offset="0%" stop-color="#FFE0EC"/>
      <stop offset="40%" stop-color="#E898B0"/>
      <stop offset="100%" stop-color="#8A4060"/>
    </linearGradient>
    <radialGradient id="gRuby" cx="32%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#FFB0BC"/>
      <stop offset="40%" stop-color="#E01838"/>
      <stop offset="100%" stop-color="#500010"/>
    </radialGradient>
    <radialGradient id="gSapph" cx="32%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#C0E0FF"/>
      <stop offset="40%" stop-color="#1860E8"/>
      <stop offset="100%" stop-color="#081848"/>
    </radialGradient>
    <radialGradient id="gEmer" cx="32%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#C0FFD0"/>
      <stop offset="40%" stop-color="#18A848"/>
      <stop offset="100%" stop-color="#084020"/>
    </radialGradient>
    <radialGradient id="gAmeth" cx="32%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#E8C8FF"/>
      <stop offset="40%" stop-color="#9828D0"/>
      <stop offset="100%" stop-color="#300850"/>
    </radialGradient>
    <radialGradient id="gTopaz" cx="32%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#FFF0B0"/>
      <stop offset="40%" stop-color="#E8A010"/>
      <stop offset="100%" stop-color="#604008"/>
    </radialGradient>
    <radialGradient id="gAqua" cx="32%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#D0FFFF"/>
      <stop offset="40%" stop-color="#20B0C8"/>
      <stop offset="100%" stop-color="#084858"/>
    </radialGradient>
    <filter id="glowS" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="1.8" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="glowL" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="3.2" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>`;
    }

    function gem(cx, cy, r, fill) {
        return `
      <circle cx="${cx}" cy="${cy}" r="${r + 0.9}" fill="#1a1208" opacity="0.45"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${fill})" stroke="#0d0d0d" stroke-width="0.9"/>
      <ellipse cx="${cx - r * 0.28}" cy="${cy - r * 0.32}" rx="${r * 0.38}" ry="${r * 0.24}" fill="#fff" opacity="0.65"/>
      <path d="M${cx - r * 0.1} ${cy - r * 0.75} L${cx + r * 0.45} ${cy - r * 0.2} L${cx} ${cy + r * 0.05} Z" fill="#fff" opacity="0.22"/>`;
    }

    const ART = {
        necklace() {
            return `
    <path d="M14 15 C20 5, 44 5, 50 15" fill="none" stroke="url(#gold)" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M14 15 C20 6.5, 44 6.5, 50 15" fill="none" stroke="#fff" stroke-width="0.9" opacity="0.4"/>
    <circle cx="14" cy="15" r="2.2" fill="url(#gold)"/>
    <circle cx="50" cy="15" r="2.2" fill="url(#gold)"/>
    <ellipse cx="22" cy="20" rx="2.6" ry="3.4" fill="none" stroke="url(#gold)" stroke-width="1.7"/>
    <ellipse cx="42" cy="20" rx="2.6" ry="3.4" fill="none" stroke="url(#gold)" stroke-width="1.7"/>
    <ellipse cx="27" cy="27" rx="2.4" ry="3.2" fill="none" stroke="url(#gold)" stroke-width="1.6"/>
    <ellipse cx="37" cy="27" rx="2.4" ry="3.2" fill="none" stroke="url(#gold)" stroke-width="1.6"/>
    <path d="M32 29 L42 38 L32 54 L22 38 Z" fill="url(#gold)" stroke="#5a4008" stroke-width="1"/>
    <path d="M32 31.5 L39 38 L32 50.5 L25 38 Z" fill="url(#goldEdge)"/>
    ${gem(32, 40, 6.8, 'gSapph')}
    <circle cx="32" cy="29.5" r="2.4" fill="url(#gold)" stroke="#5a4008" stroke-width="0.5"/>`;
        },
        pendant() {
            return `
    <path d="M32 6 C35 9, 38 13, 38 16 L26 16 C26 13, 29 9, 32 6 Z" fill="url(#bronze)" stroke="#4a2808" stroke-width="0.6"/>
    <rect x="30" y="15" width="4" height="7" rx="0.8" fill="url(#bronze)"/>
    <path d="M32 20 C44 29, 44 44, 32 56 C20 44, 20 29, 32 20 Z" fill="url(#bronze)" stroke="#4a2808" stroke-width="1"/>
    <path d="M32 24 C40 31, 40 42, 32 51 C24 42, 24 31, 32 24 Z" fill="url(#goldEdge)" opacity="0.4"/>
    ${gem(32, 38, 8.5, 'gRuby')}
    <circle cx="32" cy="27" r="2.2" fill="url(#gold)"/>`;
        },
        anklet() {
            return `
    <ellipse cx="32" cy="34" rx="22" ry="13.5" fill="none" stroke="url(#silver)" stroke-width="3.6"/>
    <ellipse cx="32" cy="34" rx="22" ry="13.5" fill="none" stroke="#fff" stroke-width="1.1" opacity="0.4"/>
    <g transform="translate(12,34)">${gem(0, 0, 3.6, 'gAqua')}</g>
    <g transform="translate(32,20)">${gem(0, 0, 4.2, 'gEmer')}</g>
    <g transform="translate(52,34)">${gem(0, 0, 3.6, 'gAqua')}</g>
    <g transform="translate(32,48)">
      <path d="M0 -5 L3.5 2.5 L0 6 L-3.5 2.5 Z" fill="url(#silver)" stroke="#445" stroke-width="0.5"/>
      <path d="M0 -3 L2 1.5 L0 3.5 L-2 1.5 Z" fill="#fff" opacity="0.35"/>
    </g>`;
        },
        ring() {
            return `
    <ellipse cx="32" cy="42" rx="16" ry="10" fill="none" stroke="#3a2808" stroke-width="7" opacity="0.35"/>
    <ellipse cx="32" cy="41" rx="15.5" ry="9.5" fill="none" stroke="url(#gold)" stroke-width="5.5"/>
    <ellipse cx="32" cy="41" rx="15.5" ry="9.5" fill="none" stroke="#fff" stroke-width="1.4" opacity="0.35"/>
    <ellipse cx="32" cy="41" rx="10" ry="5.8" fill="none" stroke="#6a4a10" stroke-width="1.1" opacity="0.4"/>
    <path d="M22 30 L27 16 L37 16 L42 30 Z" fill="url(#gold)" stroke="#5a4008" stroke-width="0.8"/>
    <path d="M24.5 28.5 L28.5 18.5 L35.5 18.5 L39.5 28.5 Z" fill="url(#goldEdge)" opacity="0.45"/>
    ${gem(32, 21, 7.5, 'gSapph')}
    <circle cx="24" cy="29.5" r="1.6" fill="url(#gold)"/>
    <circle cx="40" cy="29.5" r="1.6" fill="url(#gold)"/>
    <circle cx="28" cy="17" r="1.1" fill="url(#gold)"/>
    <circle cx="36" cy="17" r="1.1" fill="url(#gold)"/>`;
        },
        bracelet() {
            return `
    <ellipse cx="32" cy="34" rx="20" ry="15.5" fill="none" stroke="#4a2030" stroke-width="6" opacity="0.3"/>
    <ellipse cx="32" cy="33" rx="19.5" ry="15" fill="none" stroke="url(#rose)" stroke-width="5"/>
    <ellipse cx="32" cy="33" rx="19.5" ry="15" fill="none" stroke="#fff" stroke-width="1.3" opacity="0.4"/>
    <ellipse cx="32" cy="33" rx="14" ry="10" fill="none" stroke="#804058" stroke-width="1" opacity="0.35"/>
    <rect x="24" y="15" width="16" height="10" rx="2.5" fill="url(#rose)" stroke="#804058" stroke-width="0.7"/>
    <rect x="26" y="17" width="12" height="3.5" rx="1.2" fill="#fff" opacity="0.4"/>
    ${gem(32, 34, 6.2, 'gEmer')}
    <circle cx="17" cy="24" r="2" fill="url(#rose)"/>
    <circle cx="47" cy="24" r="2" fill="url(#rose)"/>
    <circle cx="15" cy="40" r="2" fill="url(#rose)"/>
    <circle cx="49" cy="40" r="2" fill="url(#rose)"/>`;
        },
        bangle() {
            return `
    <circle cx="32" cy="32" r="20" fill="none" stroke="#334" stroke-width="8" opacity="0.3"/>
    <circle cx="32" cy="32" r="19" fill="none" stroke="url(#silver)" stroke-width="7.5"/>
    <circle cx="32" cy="32" r="19" fill="none" stroke="#fff" stroke-width="2" opacity="0.3"/>
    <circle cx="32" cy="32" r="14" fill="none" stroke="#4a5560" stroke-width="1.3" opacity="0.45"/>
    <circle cx="32" cy="32" r="11.5" fill="none" stroke="url(#silver)" stroke-width="1.8" opacity="0.55"/>
    <path d="M32 13 L34 18 L32 16.5 L30 18 Z" fill="#fff" opacity="0.55"/>
    <path d="M51 32 L46 34 L47.5 32 L46 30 Z" fill="#fff" opacity="0.5"/>
    <path d="M32 51 L30 46 L32 47.5 L34 46 Z" fill="#fff" opacity="0.45"/>
    <path d="M13 32 L18 30 L16.5 32 L18 34 Z" fill="#fff" opacity="0.5"/>
    ${gem(32, 32, 5.2, 'gAmeth')}`;
        },
    };

    function buildSvg(typeKey, qKey) {
        const q = QUALITY[qKey];
        const glowF = (qKey === 'legendary' || qKey === 'epic') ? 'glowL' : 'glowS';
        const outer = qKey === 'common'
            ? ''
            : `<rect x="4" y="4" width="56" height="56" rx="8" fill="none" stroke="${q.glow}" stroke-width="5" opacity="${q.glowOp * 0.5}" filter="url(#${glowF})"/>`;

        return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64">
  ${defsBlock()}
  ${outer}
  <rect x="3.5" y="3.5" width="57" height="57" rx="8" fill="none" stroke="${q.stroke}" stroke-width="${q.width}" filter="url(#${glowF})"/>
  <rect x="6" y="6" width="52" height="52" rx="6" fill="none" stroke="${q.stroke}" stroke-width="0.7" opacity="0.4"/>
  <g>${ART[typeKey]()}</g>
</svg>`;
    }

    for (const type of ACC_TYPES) {
        for (let qi = 0; qi < 5; qi++) {
            const qKey = QUALITY_KEYS[qi];
            const outPath = path.join(outDir, `${type.key}_${qKey}.webp`);
            await sharp(Buffer.from(buildSvg(type.key, qKey)))
                .resize(128, 128, { kernel: sharp.kernel.lanczos3 })
                .webp({ quality: 95, alphaQuality: 100, effort: 6 })
                .toFile(outPath);
            console.log('wrote', path.relative(path.join(__dirname, '..'), outPath));
        }
    }
    console.log('Done: 30 accessory icons @ 128px.');
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
