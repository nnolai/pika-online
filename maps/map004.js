// map004.js - 美子為主人打造的「100x100 混合式螢光綠地下城」配置文件中心

function generateAuthoritativeLayer1() {
    const W = 100, H = 100;
    let grid = Array(H).fill(0).map(() => Array(W).fill(0));
    for (let i = 0; i < W; i++) { grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1; }
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) {
            if (r % 4 === 0 && c % 6 !== 0 && c > 10 && c < 90) grid[r][c] = 1;
            if (c % 5 === 0 && r % 7 !== 0 && r > 15 && r < 85) grid[r][c] = 1;
            if ((r === 30 || r === 70) && (c > 20 && c < 80) && c % 3 !== 0) grid[r][c] = 1;
            if ((c === 40 || c === 75) && (r > 25 && r < 75) && r % 2 === 0) grid[r][c] = 1;
        }
    }
    for (let i = 1; i < 8; i++) { for (let j = 1; j < 8; j++) { grid[i][j] = 0; } }
    for (let i = 1; i < 20; i++) { grid[3][i] = 0; grid[i][3] = 0; }
    grid[50][50] = 0; grid[95][95] = 0;
    return grid;
}

export const map004Config = {
    mapId: "map004",
    width: 100,
    height: 100,
    currentLevel: 1,
    
    theme: {
        wall: '#39ff14', wallInner: '#1d5c0b', floor: '#081205', dot: '#1f4012', border: '#39ff14'
    },

    // 🚀【第一階段】遇敵系統重構：植入「遊戲設計文檔」
    encounterTiers: {
        // 層數範圍: { 詳細設定 }
        '1': {
            rate: 0.03,
            monsters: ['monster_002', 'monster_019'],
            quantity: [1, 3], // 隨機 1 到 3 隻
            level: 1
        },
        '2-5': {
            rate: 0.05,
            monsters: ['monster_02', 'monster_19', 'monster_28'],
            quantity: [1, 4],
            level: 5
        },
        '6-10': {
            rate: 0.08,
            monsters: ['monster_28', 'monster_33', 'monster_50'],
            quantity: [2, 5],
            level: 10
        },
        '11+': {
            rate: 0.12,
            monsters: ['monster_50', 'monster_71', 'monster_99'],
            quantity: [3, 5],
            level: 15
        }
    },

    collisionMapData: [],
    treasureChest: { gridX: 50, gridY: 50, active: true, pulse: 0 },
    nextLevelPortal: { gridX: 95, gridY: 95, active: true, pulse: 0 },
    origin_point: { gridX: 3, gridY: 3 },

    generateLayer: function(level) {
        this.currentLevel = level;
        if (level === 1) {
            this.collisionMapData = generateAuthoritativeLayer1();
            this.treasureChest.gridX = 50; this.treasureChest.gridY = 50; this.treasureChest.active = true;
            this.nextLevelPortal.gridX = 95; this.nextLevelPortal.gridY = 95; this.nextLevelPortal.active = true;
            console.log("💚 [美子地牢引擎] 第一層「固定 100x100 螢光綠迷宮」加載成功！");
        } else {
            this.generateRandomLayer(level);
        }
    },

    generateRandomLayer: function(level) {
        this.collisionMapData = [];
        for (let r = 0; r < this.height; r++) {
            this.collisionMapData[r] = [];
            for (let c = 0; c < this.width; c++) {
                if (r === 0 || r === this.height - 1 || c === 0 || c === this.width - 1) {
                    this.collisionMapData[r][c] = 1;
                } else {
                    this.collisionMapData[r][c] = Math.random() < (0.22 + (Math.random() * 0.03)) ? 1 : 0;
                }
            }
        }
        for (let i = 2; i < 6; i++) { for (let j = 2; j < 6; j++) { if (this.collisionMapData[i]) this.collisionMapData[i][j] = 0; } }
        
        let chestPlaced = false;
        while (!chestPlaced) {
            let rx = Math.floor(Math.random() * (this.width - 20)) + 10;
            let ry = Math.floor(Math.random() * (this.height - 20)) + 10;
            if (this.collisionMapData[ry][rx] === 0) {
                this.treasureChest.gridX = rx; this.treasureChest.gridY = ry; this.treasureChest.active = true;
                chestPlaced = true;
            }
        }

        let portalPlaced = false;
        while (!portalPlaced) {
            let rx = Math.floor(Math.random() * (this.width - 25)) + 15;
            let ry = Math.floor(Math.random() * (this.height - 25)) + 15;
            if (this.collisionMapData[ry][rx] === 0 && !(rx === this.treasureChest.gridX && ry === this.treasureChest.gridY)) {
                this.nextLevelPortal.gridX = rx;
                this.nextLevelPortal.gridY = ry; this.nextLevelPortal.active = true;
                portalPlaced = true;
            }
        }
        console.log(`💚 [美子地牢引擎] 成功動態生成第 ${level} 層無盡地下城！`);
    }
};