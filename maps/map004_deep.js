// map004 深層迷宮（6–11F）地圖生成與主題

function makeBorderedGrid(W = 100, H = 100) {
    const grid = Array(H).fill(0).map(() => Array(W).fill(0));
    for (let i = 0; i < W; i++) {
        grid[0][i] = 1;
        grid[H - 1][i] = 1;
        grid[i][0] = 1;
        grid[i][W - 1] = 1;
    }
    return grid;
}

function carveArena(grid, r0, c0, r1, c1) {
    for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) grid[r][c] = 0;
    }
}

export const DEEP_ELEMENT_THEMES = {
    6: { name: '深淵', wall: '#7b2fff', wallDark: '#1a0830', floor: '#120820' },
    7: { name: '冰晶', wall: '#a8f0ff', wallDark: '#0a1a22', floor: '#061018' },
    8: { name: '熔核', wall: '#ff6a00', wallDark: '#2a0c00', floor: '#180800' },
    9: { name: '虛空', wall: '#4a6cff', wallDark: '#080c1c', floor: '#050810' },
    10: { name: '混沌', wall: '#ff44aa', wallDark: '#220818', floor: '#140610' },
    11: { name: '隱藏層', wall: '#ffd700', wallDark: '#2a2200', floor: '#1a1400' },
    12: { name: '碧潮', wall: '#11d7c4', wallDark: '#05211f', floor: '#071715' },
    13: { name: '琥珀', wall: '#ff9e2c', wallDark: '#2a1406', floor: '#190d04' },
    14: { name: '蒼雷', wall: '#5ba0ff', wallDark: '#0a1630', floor: '#081122' },
    15: { name: '紫影', wall: '#c26bff', wallDark: '#1b0c2c', floor: '#12081f' },
    16: { name: '翠毒', wall: '#5cff72', wallDark: '#0b210f', floor: '#081708' },
    17: { name: '玄冰', wall: '#87d8ff', wallDark: '#071926', floor: '#08121a' },
    18: { name: '曜紅', wall: '#ff5566', wallDark: '#2b090f', floor: '#17070a' },
    19: { name: '金砂', wall: '#ffd24a', wallDark: '#2b2108', floor: '#1b1507' },
    20: { name: '終焉', wall: '#ff3bd1', wallDark: '#290822', floor: '#160712' },
    21: { name: '余燼', wall: '#ff8a3b', wallDark: '#2a1208', floor: '#170c08' },
    22: { name: '霜棘', wall: '#9ee7ff', wallDark: '#0a1c28', floor: '#07141c' },
    23: { name: '赤砂', wall: '#ff7043', wallDark: '#2a1008', floor: '#180a06' },
    24: { name: '幽嵐', wall: '#7c9cff', wallDark: '#0c1428', floor: '#080e1a' },
    25: { name: '怒熊', wall: '#c8a06a', wallDark: '#24180c', floor: '#161008' },
    26: { name: '炎蟻', wall: '#ff5a3c', wallDark: '#2a0c08', floor: '#180806' },
    27: { name: '綠沼', wall: '#4fd67a', wallDark: '#0c2114', floor: '#08160c' },
    28: { name: '鐵棘', wall: '#a8b4c8', wallDark: '#141820', floor: '#0c1016' },
    29: { name: '暗潮', wall: '#5a7dff', wallDark: '#0a1024', floor: '#060a16' },
    30: { name: '灼巢', wall: '#ff4433', wallDark: '#2a0808', floor: '#160606' },
    31: { name: '豆蔓深域', wall: '#4ade80', wallDark: '#0c2114', floor: '#08160c' },
    32: { name: '灰熊窟', wall: '#c8a06a', wallDark: '#24180c', floor: '#161008' },
    33: { name: '潮汐灣', wall: '#38bdf8', wallDark: '#0a1c28', floor: '#07141c' },
    34: { name: '甲蟲廊', wall: '#a8b4c8', wallDark: '#141820', floor: '#0c1016' },
    35: { name: '異教殿', wall: '#c084fc', wallDark: '#1b0c2c', floor: '#12081f' },
    36: { name: '疾風谷', wall: '#7dd3fc', wallDark: '#0a1630', floor: '#081122' },
    37: { name: '炎蟻巢', wall: '#ff5a3c', wallDark: '#2a0c08', floor: '#180806' },
    38: { name: '雪狐徑', wall: '#e2e8f0', wallDark: '#0a1a22', floor: '#061018' },
    39: { name: '浪狗灘', wall: '#5ba0ff', wallDark: '#0a1024', floor: '#060a16' },
    40: { name: '蠻族營', wall: '#f97316', wallDark: '#2a1406', floor: '#190d04' },
    41: { name: '幻蝶林', wall: '#c26bff', wallDark: '#1b0c2c', floor: '#12081f' },
    42: { name: '焰花谷', wall: '#ff7043', wallDark: '#2a1008', floor: '#180a06' },
    43: { name: '豹影廊', wall: '#64748b', wallDark: '#0c1428', floor: '#080e1a' },
    44: { name: '幼龍巢', wall: '#4fd67a', wallDark: '#0c2114', floor: '#08160c' },
    45: { name: '影武殿', wall: '#475569', wallDark: '#0c1428', floor: '#080e1a' },
    46: { name: '霜翼崖', wall: '#87d8ff', wallDark: '#071926', floor: '#08121a' },
    47: { name: '劍齒谷', wall: '#ff8a3b', wallDark: '#2a1208', floor: '#170c08' },
    48: { name: '烈陽龍域', wall: '#ff5566', wallDark: '#2b090f', floor: '#17070a' },
    49: { name: '智猿林', wall: '#ffd24a', wallDark: '#2b2108', floor: '#1b1507' },
    50: { name: '騎士城', wall: '#94a3b8', wallDark: '#141820', floor: '#0c1016' },
    51: { name: '枯木衛區', wall: '#78716c', wallDark: '#1c1917', floor: '#0c0a09' },
    52: { name: '雷鳴峽', wall: '#facc15', wallDark: '#2b2108', floor: '#1b1507' },
    53: { name: '異教深殿', wall: '#a855f7', wallDark: '#1b0c2c', floor: '#12081f' },
    54: { name: '幻影狼徑', wall: '#818cf8', wallDark: '#0c1428', floor: '#080e1a' },
    55: { name: '詩人之庭', wall: '#38bdf8', wallDark: '#0a1c28', floor: '#07141c' },
    56: { name: '終章餘韻', wall: '#ff9a4a', wallDark: '#2a140a', floor: '#180c08' },
};

export const DEEP_FLOOR_PORTAL_CANDIDATES = {
    6: [[87, 14], [14, 87], [90, 90]],
    7: [[18, 91], [91, 18], [85, 85]],
    8: [[90, 90], [12, 12], [88, 20]],
    9: [[8, 92], [92, 8], [50, 92]],
    10: [[86, 10], [10, 86], [92, 50]],
    11: [[88, 14], [14, 88], [90, 90]],
    12: [[90, 86], [86, 90], [12, 88]],
    13: [[14, 14], [88, 14], [14, 88]],
    14: [[90, 50], [50, 90], [12, 50]],
    15: [[86, 86], [14, 86], [86, 14]],
    16: [[12, 90], [90, 12], [88, 88]],
    17: [[90, 90], [12, 12], [50, 92]],
    18: [[90, 14], [14, 90], [50, 86]],
    19: [[88, 50], [50, 88], [12, 86]],
    20: [[86, 14], [14, 86], [90, 50]],
    21: [[90, 88], [12, 14], [50, 90]],
    22: [[12, 88], [88, 12], [90, 90]],
    23: [[14, 14], [86, 86], [50, 90]],
    24: [[90, 50], [50, 12], [12, 50]],
    25: [[86, 14], [14, 86], [88, 88]],
    26: [[12, 12], [90, 90], [50, 86]],
    27: [[88, 14], [14, 88], [90, 50]],
    28: [[90, 86], [12, 14], [50, 12]],
    29: [[14, 50], [86, 50], [88, 12]],
    30: [[12, 90], [90, 12], [50, 88]],
    31: [[90, 14], [14, 90], [86, 86]],
    32: [[12, 88], [88, 12], [90, 90]],
    33: [[14, 14], [86, 86], [50, 90]],
    34: [[90, 50], [50, 12], [12, 50]],
    35: [[86, 14], [14, 86], [88, 88]],
    36: [[12, 12], [90, 90], [50, 86]],
    37: [[88, 14], [14, 88], [90, 50]],
    38: [[90, 86], [12, 14], [50, 12]],
    39: [[14, 50], [86, 50], [88, 12]],
    40: [[12, 90], [90, 12], [50, 88]],
    41: [[90, 88], [12, 14], [50, 90]],
    42: [[12, 88], [88, 12], [90, 90]],
    43: [[14, 14], [86, 86], [50, 90]],
    44: [[90, 50], [50, 12], [12, 50]],
    45: [[86, 14], [14, 86], [88, 88]],
    46: [[12, 12], [90, 90], [50, 86]],
    47: [[88, 14], [14, 88], [90, 50]],
    48: [[90, 86], [12, 14], [50, 12]],
    49: [[14, 50], [86, 50], [88, 12]],
    50: [[12, 90], [90, 12], [50, 88]],
    51: [[90, 14], [14, 90], [86, 86]],
    52: [[12, 88], [88, 12], [90, 90]],
    53: [[14, 14], [86, 86], [50, 90]],
    54: [[90, 50], [50, 12], [12, 50]],
    55: [[86, 14], [14, 86], [88, 88]],
    56: [[12, 12], [90, 90], [50, 86]],
};

export function generateAuthoritativeLayer6() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (r % 5 === 0 && c % 7 !== 0 && c > 8 && c < 92) grid[r][c] = 1;
            if (c % 6 === 0 && r % 5 !== 0 && r > 12 && r < 88) grid[r][c] = 1;
            if ((r + c) % 13 === 0 && r > 15 && r < 85) grid[r][c] = 1;
        }
    }
    carveArena(grid, 40, 40, 58, 58);
    return grid;
}

export function generateAuthoritativeLayer7() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 6; r <= 94; r += 7) {
        for (let c = 2; c < 98; c++) grid[r][c] = 1;
    }
    for (let c = 6; c <= 94; c += 7) {
        for (let r = 2; r < 98; r++) {
            if (r % 7 !== 3) grid[r][c] = 1;
        }
    }
    for (let r = 10; r <= 90; r += 7) {
        for (let c = 10; c <= 90; c += 7) {
            if (c < 93) grid[r][c + 3] = 0;
            if (r < 93) grid[r + 3][c] = 0;
        }
    }
    return grid;
}

export function generateAuthoritativeLayer8() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (Math.abs(r - 50) + Math.abs(c - 50) === 18) grid[r][c] = 1;
            if ((r * 3 + c * 2) % 17 === 0 && r > 10 && r < 90 && c > 10 && c < 90) grid[r][c] = 1;
        }
    }
    carveArena(grid, 46, 46, 54, 54);
    return grid;
}

export function generateAuthoritativeLayer9() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (r % 4 === 0 && c % 4 === 0) {
                grid[r][c] = 1;
                if (r + 1 < H - 1) grid[r + 1][c] = 1;
                if (c + 1 < W - 1) grid[r][c + 1] = 1;
            }
            if (Math.abs(r - c) === 25 && r > 15 && r < 85) grid[r][c] = 1;
        }
    }
    return grid;
}

export function generateAuthoritativeLayer10() {
    const W = 100, H = 100;
    let grid = generateAuthoritativeLayer6();
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (Math.abs(r - c) === 12 && r > 18 && r < 82 && c > 18 && c < 82) grid[r][c] = 1;
            if ((r + c) % 9 === 0 && r % 2 !== 0 && c > 12 && c < 88) grid[r][c] = 1;
        }
    }
    carveArena(grid, 44, 44, 52, 52);
    return grid;
}

/** 11F 占位：開放式小迷宮，供 item9 傳送 */
export function generateAuthoritativeLayer11() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (r % 8 === 0 && c % 10 !== 0) grid[r][c] = 1;
            if (c % 8 === 0 && r % 10 !== 0) grid[r][c] = 1;
        }
    }
    carveArena(grid, 3, 3, 12, 12);
    return grid;
}

export function generateAuthoritativeLayer12() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (r % 9 === 0 && c % 4 !== 0) grid[r][c] = 1;
            if (c % 9 === 0 && r % 4 !== 0) grid[r][c] = 1;
            if ((r + c) % 17 === 0 && r > 10 && r < 90 && c > 10 && c < 90) grid[r][c] = 1;
        }
    }
    carveArena(grid, 3, 3, 10, 10);
    carveArena(grid, 84, 84, 92, 92);
    return grid;
}

export function generateAuthoritativeLayer13() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (Math.abs(r - 50) === 18 && c > 8 && c < 92) grid[r][c] = 1;
            if (Math.abs(c - 50) === 18 && r > 8 && r < 92) grid[r][c] = 1;
            if ((r * 5 + c * 3) % 23 === 0 && r > 12 && r < 88 && c > 12 && c < 88) grid[r][c] = 1;
        }
    }
    carveArena(grid, 47, 47, 53, 53);
    carveArena(grid, 3, 3, 10, 10);
    return grid;
}

export function generateAuthoritativeLayer14() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 5; r <= 94; r += 6) {
        for (let c = 2; c < 98; c++) {
            if ((c + r) % 5 !== 0) grid[r][c] = 1;
        }
    }
    for (let c = 5; c <= 94; c += 6) {
        for (let r = 2; r < 98; r++) {
            if ((r + c) % 5 !== 1) grid[r][c] = 1;
        }
    }
    carveArena(grid, 3, 3, 10, 10);
    carveArena(grid, 88, 46, 95, 54);
    return grid;
}

export function generateAuthoritativeLayer15() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if ((r + c) % 11 === 0 && c > 8 && c < 92) grid[r][c] = 1;
            if (Math.abs(r - c) === 20 && r > 12 && r < 88) grid[r][c] = 1;
            if (Math.abs((r + c) - 100) === 20 && r > 12 && r < 88) grid[r][c] = 1;
        }
    }
    carveArena(grid, 44, 44, 56, 56);
    carveArena(grid, 3, 3, 10, 10);
    return grid;
}

export function generateAuthoritativeLayer16() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (r % 7 === 0 && c % 3 !== 0) grid[r][c] = 1;
            if (c % 8 === 0 && r % 3 !== 1) grid[r][c] = 1;
            if ((r * c) % 29 === 0 && r > 14 && r < 86 && c > 14 && c < 86) grid[r][c] = 1;
        }
    }
    carveArena(grid, 3, 3, 10, 10);
    carveArena(grid, 84, 84, 92, 92);
    return grid;
}

export function generateAuthoritativeLayer17() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (Math.abs(r - 50) + Math.abs(c - 50) === 24) grid[r][c] = 1;
            if ((r + 2 * c) % 19 === 0 && r > 10 && r < 90 && c > 10 && c < 90) grid[r][c] = 1;
            if ((2 * r + c) % 19 === 0 && r > 10 && r < 90 && c > 10 && c < 90) grid[r][c] = 1;
        }
    }
    carveArena(grid, 46, 46, 54, 54);
    carveArena(grid, 3, 3, 10, 10);
    return grid;
}

export function generateAuthoritativeLayer18() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 4; r <= 95; r += 8) {
        for (let c = 2; c < 98; c++) grid[r][c] = 1;
    }
    for (let c = 4; c <= 95; c += 8) {
        for (let r = 2; r < 98; r++) {
            if (r % 4 !== 0) grid[r][c] = 1;
        }
    }
    for (let i = 12; i <= 88; i += 8) {
        carveArena(grid, i - 1, i - 1, i + 1, i + 1);
    }
    carveArena(grid, 3, 3, 10, 10);
    return grid;
}

export function generateAuthoritativeLayer19() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (r % 10 === 0 && c > 8 && c < 92) grid[r][c] = 1;
            if (c % 10 === 0 && r > 8 && r < 92) grid[r][c] = 1;
            if ((r + c) % 21 === 0 && r > 10 && r < 90 && c > 10 && c < 90) grid[r][c] = 1;
        }
    }
    carveArena(grid, 3, 3, 10, 10);
    carveArena(grid, 86, 46, 95, 54);
    return grid;
}

export function generateAuthoritativeLayer20() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (Math.abs(r - c) === 14 && r > 12 && r < 88) grid[r][c] = 1;
            if (Math.abs((r + c) - 100) === 14 && r > 12 && r < 88) grid[r][c] = 1;
            if ((r * 7 + c * 5) % 27 === 0 && r > 8 && r < 92 && c > 8 && c < 92) grid[r][c] = 1;
        }
    }
    carveArena(grid, 44, 44, 56, 56);
    carveArena(grid, 3, 3, 10, 10);
    return grid;
}

export function generateAuthoritativeLayer21() {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (Math.abs(r - c) === 12 && r > 10 && r < 90) grid[r][c] = 1;
            if (Math.abs((r + c) - 100) === 12 && r > 10 && r < 90) grid[r][c] = 1;
            if ((r * 5 + c * 7) % 23 === 0 && r > 8 && r < 92 && c > 8 && c < 92) grid[r][c] = 1;
            if (r % 11 === 0 && c > 10 && c < 90) grid[r][c] = 1;
        }
    }
    carveArena(grid, 42, 42, 58, 58);
    carveArena(grid, 3, 3, 10, 10);
    carveArena(grid, 86, 46, 95, 54);
    return grid;
}

function generateDeepLayerVariant(modA, modB, diagGap) {
    const W = 100, H = 100;
    const grid = makeBorderedGrid(W, H);
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (Math.abs(r - c) === diagGap && r > 10 && r < 90) grid[r][c] = 1;
            if (Math.abs((r + c) - 100) === diagGap && r > 10 && r < 90) grid[r][c] = 1;
            if ((r * modA + c * modB) % 23 === 0 && r > 8 && r < 92 && c > 8 && c < 92) grid[r][c] = 1;
            if (r % (modA + 4) === 0 && c > 10 && c < 90) grid[r][c] = 1;
        }
    }
    carveArena(grid, 42, 42, 58, 58);
    carveArena(grid, 3, 3, 10, 10);
    carveArena(grid, 86, 46, 95, 54);
    return grid;
}

export function generateAuthoritativeLayer22() { return generateDeepLayerVariant(4, 9, 11); }
export function generateAuthoritativeLayer23() { return generateDeepLayerVariant(6, 5, 13); }
export function generateAuthoritativeLayer24() { return generateDeepLayerVariant(7, 4, 10); }
export function generateAuthoritativeLayer25() { return generateDeepLayerVariant(5, 8, 14); }
export function generateAuthoritativeLayer26() { return generateDeepLayerVariant(8, 3, 12); }
export function generateAuthoritativeLayer27() { return generateDeepLayerVariant(3, 11, 9); }
export function generateAuthoritativeLayer28() { return generateDeepLayerVariant(9, 6, 15); }
export function generateAuthoritativeLayer29() { return generateDeepLayerVariant(4, 10, 11); }
export function generateAuthoritativeLayer30() { return generateDeepLayerVariant(7, 7, 13); }
export function generateAuthoritativeLayer31() { return generateDeepLayerVariant(5, 9, 10); }
export function generateAuthoritativeLayer32() { return generateDeepLayerVariant(6, 4, 12); }
export function generateAuthoritativeLayer33() { return generateDeepLayerVariant(8, 7, 11); }
export function generateAuthoritativeLayer34() { return generateDeepLayerVariant(3, 10, 14); }
export function generateAuthoritativeLayer35() { return generateDeepLayerVariant(9, 5, 13); }
export function generateAuthoritativeLayer36() { return generateDeepLayerVariant(4, 8, 10); }
export function generateAuthoritativeLayer37() { return generateDeepLayerVariant(7, 3, 15); }
export function generateAuthoritativeLayer38() { return generateDeepLayerVariant(5, 11, 9); }
export function generateAuthoritativeLayer39() { return generateDeepLayerVariant(8, 6, 12); }
export function generateAuthoritativeLayer40() { return generateDeepLayerVariant(6, 9, 11); }
export function generateAuthoritativeLayer41() { return generateDeepLayerVariant(4, 7, 13); }
export function generateAuthoritativeLayer42() { return generateDeepLayerVariant(9, 4, 10); }
export function generateAuthoritativeLayer43() { return generateDeepLayerVariant(3, 12, 14); }
export function generateAuthoritativeLayer44() { return generateDeepLayerVariant(7, 8, 11); }
export function generateAuthoritativeLayer45() { return generateDeepLayerVariant(5, 6, 15); }
export function generateAuthoritativeLayer46() { return generateDeepLayerVariant(8, 10, 9); }
export function generateAuthoritativeLayer47() { return generateDeepLayerVariant(6, 5, 12); }
export function generateAuthoritativeLayer48() { return generateDeepLayerVariant(4, 11, 13); }
export function generateAuthoritativeLayer49() { return generateDeepLayerVariant(9, 7, 10); }
export function generateAuthoritativeLayer50() { return generateDeepLayerVariant(3, 9, 14); }
export function generateAuthoritativeLayer51() { return generateDeepLayerVariant(7, 4, 11); }
export function generateAuthoritativeLayer52() { return generateDeepLayerVariant(5, 8, 12); }
export function generateAuthoritativeLayer53() { return generateDeepLayerVariant(8, 3, 15); }
export function generateAuthoritativeLayer54() { return generateDeepLayerVariant(6, 10, 9); }
export function generateAuthoritativeLayer55() { return generateDeepLayerVariant(4, 6, 13); }
export function generateAuthoritativeLayer56() { return generateDeepLayerVariant(9, 8, 11); }

const DEEP_GENERATORS = {
    6: generateAuthoritativeLayer6,
    7: generateAuthoritativeLayer7,
    8: generateAuthoritativeLayer8,
    9: generateAuthoritativeLayer9,
    10: generateAuthoritativeLayer10,
    11: generateAuthoritativeLayer11,
    12: generateAuthoritativeLayer12,
    13: generateAuthoritativeLayer13,
    14: generateAuthoritativeLayer14,
    15: generateAuthoritativeLayer15,
    16: generateAuthoritativeLayer16,
    17: generateAuthoritativeLayer17,
    18: generateAuthoritativeLayer18,
    19: generateAuthoritativeLayer19,
    20: generateAuthoritativeLayer20,
    21: generateAuthoritativeLayer21,
    22: generateAuthoritativeLayer22,
    23: generateAuthoritativeLayer23,
    24: generateAuthoritativeLayer24,
    25: generateAuthoritativeLayer25,
    26: generateAuthoritativeLayer26,
    27: generateAuthoritativeLayer27,
    28: generateAuthoritativeLayer28,
    29: generateAuthoritativeLayer29,
    30: generateAuthoritativeLayer30,
    31: generateAuthoritativeLayer31,
    32: generateAuthoritativeLayer32,
    33: generateAuthoritativeLayer33,
    34: generateAuthoritativeLayer34,
    35: generateAuthoritativeLayer35,
    36: generateAuthoritativeLayer36,
    37: generateAuthoritativeLayer37,
    38: generateAuthoritativeLayer38,
    39: generateAuthoritativeLayer39,
    40: generateAuthoritativeLayer40,
    41: generateAuthoritativeLayer41,
    42: generateAuthoritativeLayer42,
    43: generateAuthoritativeLayer43,
    44: generateAuthoritativeLayer44,
    45: generateAuthoritativeLayer45,
    46: generateAuthoritativeLayer46,
    47: generateAuthoritativeLayer47,
    48: generateAuthoritativeLayer48,
    49: generateAuthoritativeLayer49,
    50: generateAuthoritativeLayer50,
    51: generateAuthoritativeLayer51,
    52: generateAuthoritativeLayer52,
    53: generateAuthoritativeLayer53,
    54: generateAuthoritativeLayer54,
    55: generateAuthoritativeLayer55,
    56: generateAuthoritativeLayer56,
};

export function resolveDeepLayerGenerator(level) {
    return DEEP_GENERATORS[level] || null;
}

export function resolveDeepThemeIndex(level) {
    if (level >= 6 && level <= 56) return level;
    return null;
}
