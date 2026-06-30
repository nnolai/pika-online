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
};

export const DEEP_FLOOR_PORTAL_CANDIDATES = {
    6: [[87, 14], [14, 87], [90, 90]],
    7: [[18, 91], [91, 18], [85, 85]],
    8: [[90, 90], [12, 12], [88, 20]],
    9: [[8, 92], [92, 8], [50, 92]],
    10: [[86, 10], [10, 86], [92, 50]],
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

const DEEP_GENERATORS = {
    6: generateAuthoritativeLayer6,
    7: generateAuthoritativeLayer7,
    8: generateAuthoritativeLayer8,
    9: generateAuthoritativeLayer9,
    10: generateAuthoritativeLayer10,
    11: generateAuthoritativeLayer11,
};

export function resolveDeepLayerGenerator(level) {
    return DEEP_GENERATORS[level] || null;
}

export function resolveDeepThemeIndex(level) {
    if (level >= 6 && level <= 11) return level;
    return null;
}
