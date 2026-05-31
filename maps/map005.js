// map004.js - 美子為主人打造的「無盡螢光綠地下城」動態配置文件中心
window.map004Config = {
    mapId: "map004",
    width: 60,
    height: 60,
    currentLevel: 1, // 當前地底層數
    
    // 螢光綠色主題色調配置 (美子特調：極致視覺壓迫感)
    theme: {
        wall: '#39ff14',      // 螢光綠（外框主色）
        wallInner: '#1d5c0b', // 暗毒綠（牆壁內襯）
        floor: '#081205',     // 漆黑綠（地板底色）
        dot: '#1f4012',       // 苔蘚綠（地板隨機裝飾點）
        border: '#39ff14'     // 畫布邊框同步螢光綠
    },

    // 實體碰撞矩陣暫存
    collisionMapData: [],

    // 寶箱與下一層傳送陣的座標暫存
    treasureChest: { gridX: 0, gridY: 0, active: false, pulse: 0 },
    nextLevelPortal: { gridX: 0, gridY: 0, active: false, pulse: 0 },

    origin_point: { gridX: 3, gridY: 3 },

    // ✨ 核心機制：動態迷宮與物件生成器
    generateLayer: function(level) {
        this.currentLevel = level;
        this.collisionMapData = [];
        
        // 1. 生成 60x60 隨機迷宮阻擋數據
        for (let r = 0; r < this.height; r++) {
            this.collisionMapData[r] = [];
            for (let c = 0; c < this.width; c++) {
                // 邊緣必定是牆壁
                if (r === 0 || r === this.height - 1 || c === 0 || c === this.width - 1) {
                    this.collisionMapData[r][c] = 1;
                } else {
                    // 隨著層數越深，牆壁密集度會有些微隨機波動 (約 24% ~ 27%)
                    let wallChance = 0.23 + (Math.random() * 0.04);
                    this.collisionMapData[r][c] = Math.random() < wallChance ? 1 : 0;
                }
            }
        }

        // 2. 開通起點安全區 (3,3) 周圍，確保玩家不會出生在牆壁內
        for (let i = 2; i < 6; i++) {
            for (let j = 2; j < 6; j++) {
                if (this.collisionMapData[i]) this.collisionMapData[i][j] = 0;
            }
        }

        // 3. 100% 必定生成一個黃金寶箱 (放置於地圖後半段)
        let chestPlaced = false;
        while (!chestPlaced) {
            let rx = Math.floor(Math.random() * (this.width - 15)) + 8;
            let ry = Math.floor(Math.random() * (this.height - 15)) + 8;
            if (this.collisionMapData[ry][rx] === 0) {
                this.treasureChest.gridX = rx;
                this.treasureChest.gridY = ry;
                this.treasureChest.active = true;
                chestPlaced = true;
            }
        }

        // 4. 100% 必定生成一個通往下一層的傳送點 (遠離起點與寶箱)
        let portalPlaced = false;
        while (!portalPlaced) {
            let rx = Math.floor(Math.random() * (this.width - 20)) + 15;
            let ry = Math.floor(Math.random() * (this.height - 20)) + 15;
            if (this.collisionMapData[ry][rx] === 0 && !(rx === this.treasureChest.gridX && ry === this.treasureChest.gridY)) {
                this.nextLevelPortal.gridX = rx;
                this.nextLevelPortal.gridY = ry;
                this.nextLevelPortal.active = true;
                portalPlaced = true;
            }
        }

        console.log(`💚 美子雷達：成功動態構建螢光綠地下城第 ${this.currentLevel} 層！`);
    }
};