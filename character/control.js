// --- 👑 美子監製：全螢幕多角色動態 AI 生態系統 (迷你精緻 50% 版) 👑 ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 自動全螢幕化
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// 👑 character/ 專屬路徑資源
const modelNames = [
    'character/player_model01.webp', 'character/player_model02.webp', 
    'character/player_model03.webp', 'character/player_model04.webp', 
    'character/player_model05.webp', 'character/player_model06.webp',
    'character/player_model07.webp', 'character/player_model08.webp',
    'character/player_model09.webp', 'character/player_model10.webp'
];
const idleNames = [
    'character/player_idle01.webp', 'character/player_idle02.webp', 
    'character/player_idle03.webp', 'character/player_idle04.webp', 
    'character/player_idle05.webp', 'character/player_idle06.webp', 
    'character/player_idle07.webp', 'character/player_idle08.webp', 
    'character/player_idle09.webp', 'character/player_idle10.webp'
];

let playerImages = []; 
let idleImages = [];   
let characterList = []; 
let lastTime = performance.now();

// 八方向對應參數
const dirRowMap = {
    'UP': { row: 0, flip: false, dx: 0, dy: -1 }, 
    'DOWN_RIGHT': { row: 1, flip: false, dx: 0.7071, dy: 0.7071 },
    'DOWN_LEFT': { row: 1, flip: true, dx: -0.7071, dy: 0.7071 }, 
    'DOWN': { row: 2, flip: false, dx: 0, dy: 1 },
    'UP_RIGHT': { row: 3, flip: false, dx: 0.7071, dy: -0.7071 }, 
    'UP_LEFT': { row: 3, flip: true, dx: -0.7071, dy: -0.7071 },
    'RIGHT': { row: 4, flip: false, dx: 1, dy: 0 }, 
    'LEFT': { row: 4, flip: true, dx: -1, dy: 0 }
};
const directions = Object.keys(dirRowMap);

// 隨機勇者類別
class Character {
    constructor(isMoving) {
        this.isMoving = isMoving;
        this.modelIndex = Math.floor(Math.random() * 10); 
        this.x = Math.random() * (canvas.width - 100) + 50; 
        this.y = Math.random() * (canvas.height - 100) + 50;
        this.speed = Math.random() * 1.5 + 1.2; 
        this.currentFrame = 0;
        this.frameAccumulator = 0;
        this.currentDir = directions[Math.floor(Math.random() * directions.length)];
        this.aiTimer = Math.random() * 2000 + 1000; 
    }

    update(dt) {
        // idle=3fps | moving=6fps
        let frameDuration = this.isMoving ? (1000 / 6) : (1000 / 3);

        this.frameAccumulator += dt;
        if (this.frameAccumulator >= frameDuration) {
            this.currentFrame = (this.currentFrame + 1) % 6;
            this.frameAccumulator -= frameDuration;
        }

        if (this.isMoving) {
            let dirInfo = dirRowMap[this.currentDir];
            this.x += dirInfo.dx * this.speed;
            this.y += dirInfo.dy * this.speed;

            this.aiTimer -= dt;
            if (this.aiTimer <= 0) {
                this.currentDir = directions[Math.floor(Math.random() * directions.length)];
                this.aiTimer = Math.random() * 2000 + 1000;
            }

            // 👑 智能撞邊緣回彈：因為角色縮小咗一半（64x64），所以邊緣判定也精準縮小到 32px 唷！
            if (this.x < 32) { this.x = 32; this.currentDir = 'RIGHT'; }
            if (this.x > canvas.width - 32) { this.x = canvas.width - 32; this.currentDir = 'LEFT'; }
            if (this.y < 32) { this.y = 32; this.currentDir = 'DOWN'; }
            if (this.y > canvas.height - 32) { this.y = canvas.height - 32; this.currentDir = 'UP'; }
        }
    }

    render() {
        const config = dirRowMap[this.currentDir] || dirRowMap['DOWN'];
        let sx = this.currentFrame * 128; // 來源圖切片維持 128x128 像素不變
        let sy = this.isMoving ? (config.row * 128) : 0;
        let activeSprite = this.isMoving ? playerImages[this.modelIndex] : idleImages[this.modelIndex];

        if (activeSprite) {
            ctx.save();
            if (config.flip) {
                ctx.translate(this.x, this.y);
                ctx.scale(-1, 1);
                // 👑 核心魔法：將最後兩個繪製參數（渲染寬高）由 128 改成 64！一秒縮小一半！
                ctx.drawImage(activeSprite, sx, sy, 128, 128, -32, -32, 64, 64);
            } else {
                ctx.drawImage(activeSprite, sx, sy, 128, 128, this.x - 32, this.y - 32, 64, 64);
            }
            ctx.restore();
        }
    }
}

// 載入與生態生成
async function loadAssets() {
    const loadImage = (src) => new Promise((resolve) => {
        const img = new Image();
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => { console.error("無法載入圖片:", src); resolve(null); };
    });

    playerImages = await Promise.all(modelNames.map(src => loadImage(src)));
    idleImages = await Promise.all(idleNames.map(src => loadImage(src)));

    // 隨機 1~10 個 Moving
    const moveCount = Math.floor(Math.random() * 10) + 1;
    for (let i = 0; i < moveCount; i++) {
        characterList.push(new Character(true));
    }
    // 隨機 0~5 個 Idle
    const idleCount = Math.floor(Math.random() * 6);
    for (let i = 0; i < idleCount; i++) {
        characterList.push(new Character(false));
    }

    lastTime = performance.now();
    gameLoop();
}

function gameLoop() {
    const currentTime = performance.now();
    const dt = currentTime - lastTime;
    lastTime = currentTime;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    characterList.forEach(char => {
        char.update(dt);
        char.render();
    });

    requestAnimationFrame(gameLoop);
}

loadAssets();