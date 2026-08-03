// accessory_svg_generator.js
// 執行一次以生成所有飾物 SVG 圖示
// 用法: node accessory_svg_generator.js

const fs = require('fs');
const path = require('path');

const OUTPUT_DIR = path.join(__dirname, 'svg', 'accessory');

// 確保目錄存在
if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const QUALITIES = [
    { name: 'common', color: '#888888', glow: false },
    { name: 'rare', color: '#00FF00', glow: true },
    { name: 'fine', color: '#0088FF', glow: true },
    { name: 'epic', color: '#AA00FF', glow: true },
    { name: 'legendary', color: '#FF8800', glow: true, pulse: true }
];

// 飾物 SVG 定義
const ACCESSORIES = {
    necklace: {
        name: '項鏈',
        svg: (color) => `
            <path d="M24 36 C12 36 8 28 8 24 C8 16 16 12 24 12 C32 12 40 16 40 24 C40 28 36 36 24 36" 
                  fill="none" stroke="${color}" stroke-width="3"/>
            <circle cx="24" cy="30" r="6" fill="${color}"/>
            <path d="M18 30 L24 38 L30 30" fill="${color}"/>
        `
    },
    pendant: {
        name: '吊墜',
        svg: (color) => `
            <path d="M24 10 L24 16" stroke="${color}" stroke-width="2"/>
            <path d="M16 20 L24 28 L32 20 Z" fill="${color}"/>
            <circle cx="24" cy="34" r="6" fill="${color}" opacity="0.8"/>
        `
    },
    anklet: {
        name: '腳鏈',
        svg: (color) => `
            <ellipse cx="24" cy="24" rx="16" ry="8" fill="none" stroke="${color}" stroke-width="3"/>
            <circle cx="12" cy="24" r="3" fill="${color}"/>
            <circle cx="24" cy="32" r="3" fill="${color}"/>
            <circle cx="36" cy="24" r="3" fill="${color}"/>
        `
    },
    ring: {
        name: '戒指',
        svg: (color) => `
            <ellipse cx="24" cy="24" rx="14" ry="10" fill="none" stroke="${color}" stroke-width="4"/>
            <circle cx="24" cy="14" r="5" fill="${color}"/>
        `
    },
    bracelet: {
        name: '手鏈',
        svg: (color) => `
            <ellipse cx="24" cy="24" rx="16" ry="12" fill="none" stroke="${color}" stroke-width="3"/>
            <circle cx="10" cy="20" r="4" fill="${color}"/>
            <circle cx="24" cy="12" r="4" fill="${color}"/>
            <circle cx="38" cy="20" r="4" fill="${color}"/>
            <circle cx="24" cy="36" r="4" fill="${color}"/>
        `
    },
    bangle: {
        name: '手鐲',
        svg: (color) => `
            <circle cx="24" cy="24" r="16" fill="none" stroke="${color}" stroke-width="4"/>
            <circle cx="24" cy="24" r="10" fill="none" stroke="${color}" stroke-width="2" opacity="0.6"/>
            <circle cx="24" cy="8" r="4" fill="${color}"/>
        `
    }
};

function generateSvg(type, quality, level) {
    const q = QUALITIES[quality];
    const acc = ACCESSORIES[type];
    const svgContent = acc.svg(q.color);
    
    const glowFilter = q.glow ? `
        <defs>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                </feMerge>
            </filter>
        </defs>
    ` : '';
    
    const innerGlow = q.glow ? 'filter="url(#glow)"' : '';
    
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">
    <!-- 邊框 -->
    <rect x="2" y="2" width="44" height="44" rx="4" fill="none" stroke="${q.color}" stroke-width="2"/>
    ${glowFilter}
    <!-- 飾物圖 -->
    <g ${innerGlow}>
        ${svgContent}
    </g>
    <!-- 等級 -->
    <text x="40" y="12" font-size="8" fill="${q.color}" font-family="Arial" font-weight="bold">${level}</text>
</svg>`;
}

// 生成所有 SVG
let count = 0;
for (const [type, acc] of Object.entries(ACCESSORIES)) {
    for (let q = 0; q < 5; q++) {
        for (let lv = 1; lv <= 10; lv++) {
            const filename = `${type}_${QUALITIES[q].name}_lv${lv}.svg`;
            const filepath = path.join(OUTPUT_DIR, filename);
            fs.writeFileSync(filepath, generateSvg(type, q, lv));
            count++;
        }
    }
}

console.log(`已生成 ${count} 個飾物 SVG 圖示到 ${OUTPUT_DIR}`);
