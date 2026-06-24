import { allPlayers, myId, getRemotePlayerInterpolation, getRemotePlayersForRender, sendPartyJoin, sendPartyEncounter } from '../modules/network.js';

const MAP004_MOVE_STRAIGHT_MS = 500;
const MAP004_MOVE_DIAG_MS = 707;
const MAP004_MIN_CATCHUP_MS = 130;
const MAP004_MAX_CATCHUP_FACTOR = 3;
const MAP004_IDLE_DELAY_MS = 300;
const MAP004_NAME_COLOR_SELF = '#00FF00';
const MAP004_NAME_COLOR_OTHER = '#ffffff';

function getMap004StepDuration(fromX, fromY, toX, toY) {
    const dx = Math.abs(toX - fromX);
    const dy = Math.abs(toY - fromY);
    return (dx && dy) ? MAP004_MOVE_DIAG_MS : MAP004_MOVE_STRAIGHT_MS;
}

function computeMap004CatchUpDuration(fromX, fromY, toX, toY, lagSteps, frontRemainingMs = null) {
    const base = getMap004StepDuration(fromX, fromY, toX, toY);
    if (lagSteps > 1) {
        return Math.max(MAP004_MIN_CATCHUP_MS, base / Math.min(lagSteps, MAP004_MAX_CATCHUP_FACTOR));
    }
    if (frontRemainingMs != null && frontRemainingMs > 0) {
        return Math.max(MAP004_MIN_CATCHUP_MS, Math.min(base, frontRemainingMs));
    }
    return base;
}

function smoothstep(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
}

function viewFromGridDelta(dx, dy, fallbackFace = 1) {
    const map = {
        "0,-1": "UP", "1,-1": "UP_RIGHT", "-1,-1": "UP_LEFT",
        "0,1": "DOWN", "1,1": "DOWN_RIGHT", "-1,1": "DOWN_LEFT",
        "1,0": "RIGHT", "-1,0": "LEFT"
    };
    const key = `${Math.sign(dx) || 0},${Math.sign(dy) || 0}`;
    const currentView = map[key] || "DOWN";
    const face = dx !== 0 ? (dx > 0 ? 1 : -1) : fallbackFace;
    return { currentView, face };
}

const MAP004_SCREEN_VIEWS = {
    "0,-1": "UP", "1,-1": "UP_RIGHT", "-1,-1": "UP_LEFT",
    "0,1": "DOWN", "1,1": "DOWN_RIGHT", "-1,1": "DOWN_LEFT",
    "1,0": "RIGHT", "-1,0": "LEFT"
};

/** 鏡頭輸入 → 世界格座標（同本地玩家移動邏輯） */
function screenInputToWorldGrid(rx, ry, cameraAngleX) {
    const ang = cameraAngleX;
    const cfX = Math.sin(ang), cfZ = Math.cos(ang);
    const crX = Math.sin(ang + Math.PI / 2), crZ = Math.cos(ang + Math.PI / 2);
    const wDX = cfX * ry + crX * rx;
    const wDZ = cfZ * ry + crZ * rx;
    let jX = 0, jY = 0;
    if (Math.abs(wDX) > 0.4) jX = wDX > 0 ? 1 : -1;
    if (Math.abs(wDZ) > 0.4) jY = wDZ > 0 ? 1 : -1;
    if (jX === 0 && jY === 0) {
        if (Math.abs(wDX) > Math.abs(wDZ)) jX = wDX > 0 ? 1 : -1;
        else jY = wDZ > 0 ? 1 : -1;
    }
    return { jX, jY };
}

/** 世界格加減 → 觀察者鏡頭下應播放嘅方向動畫 */
function worldGridDeltaToScreenView(worldDX, worldDY, cameraAngleX, fallbackFace = 1) {
    const targetX = Math.sign(worldDX) || 0;
    const targetY = Math.sign(worldDY) || 0;
    if (targetX === 0 && targetY === 0) {
        return { currentView: "DOWN", face: fallbackFace };
    }

    const screenDirs = [
        { rx: 0, ry: -1 }, { rx: 0, ry: 1 }, { rx: 1, ry: 0 }, { rx: -1, ry: 0 },
        { rx: 1, ry: -1 }, { rx: -1, ry: -1 }, { rx: 1, ry: 1 }, { rx: -1, ry: 1 },
    ];

    let bestView = "DOWN";
    let bestRx = 0;
    let bestScore = -999;
    for (const { rx, ry } of screenDirs) {
        const { jX, jY } = screenInputToWorldGrid(rx, ry, cameraAngleX);
        let score = 0;
        if (targetX !== 0) score += jX === targetX ? 3 : jX === -targetX ? -3 : 0;
        if (targetY !== 0) score += jY === targetY ? 3 : jY === -targetY ? -3 : 0;
        if (score > bestScore) {
            bestScore = score;
            bestView = MAP004_SCREEN_VIEWS[`${rx},${ry}`] || "DOWN";
            bestRx = rx;
        }
    }
    return {
        currentView: bestView,
        face: bestRx !== 0 ? (bestRx > 0 ? 1 : -1) : fallbackFace
    };
}

function screenInputToView(rx, ry, fallbackFace = 1) {
    return {
        currentView: MAP004_SCREEN_VIEWS[`${rx},${ry}`] || "DOWN",
        face: rx !== 0 ? (rx > 0 ? 1 : -1) : fallbackFace
    };
}

function createMap004LabelMaterial(texture) {
    return new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        alphaTest: 0.05
    });
}

function paintMap004ChatBubble(ctx, width, height, msg) {
    ctx.clearRect(0, 0, width, height);
    if (!msg) return;
    ctx.font = "bold 20px sans-serif";
    const tw = ctx.measureText(msg).width;
    const bw = Math.min(tw + 20, width - 16);
    const bx = (width - bw) / 2;
    ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
    ctx.strokeStyle = "#3e2723";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, 10, bw, 40, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(width / 2 - 6, 50);
    ctx.lineTo(width / 2, 56);
    ctx.lineTo(width / 2 + 6, 50);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#3e2723";
    ctx.textAlign = "center";
    ctx.fillText(msg, width / 2, 36);
}

function paintMap004BattleBubble(ctx, width, height) {
    ctx.clearRect(0, 0, width, height);
    ctx.font = "bold 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tw = ctx.measureText("⚔️").width;
    const bw = tw + 14;
    const bh = 38;
    const bx = (width - bw) / 2;
    const by = 6;
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.strokeStyle = "#8b0000";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(width / 2 - 7, by + bh);
    ctx.lineTo(width / 2, by + bh + 8);
    ctx.lineTo(width / 2 + 7, by + bh);
    ctx.fill();
    ctx.stroke();
    ctx.fillText("⚔️", width / 2, by + bh / 2);
}

const MAP004_CHAT_BUBBLE_SCALE = { x: 3.5, y: 0.85 };
const MAP004_BATTLE_BUBBLE_SCALE = { x: 3.8, y: 0.95 };

function paintMap004NameLabel(ctx, width, height, name, color = MAP004_NAME_COLOR_OTHER) {
    ctx.clearRect(0, 0, width, height);
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.lineWidth = 3;
    ctx.strokeText(name, width / 2, height - 8);
    ctx.fillStyle = color;
    ctx.fillText(name, width / 2, height - 8);
}

// ============================================================================
// maps/map004.js - 魔力寶貝風：純 3D 優化完全體
// ============================================================================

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
    return grid;
}

function generateAuthoritativeLayer2() {
    const W = 100, H = 100;
    let grid = Array(H).fill(0).map(() => Array(W).fill(0));
    for (let i = 0; i < W; i++) { grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1; }
    for (let i = 8; i <= 92; i += 8) {
        for (let j = 2; j < 98; j++) { grid[i][j] = 1; grid[j][i] = 1; }
    }
    for (let r = 8; r <= 92; r += 8) {
        for (let c = 8; c <= 92; c += 8) {
            if (c < 92) grid[r - 4][c] = 0;
            if (r < 92) grid[r][c - 4] = 0;
        }
    }
    return grid;
}

function generateAuthoritativeLayer3() {
    const W = 100, H = 100; let grid = Array(H).fill(0).map(() => Array(W).fill(0));
    for (let i = 0; i < W; i++) { grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1; }
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) { if (r % 5 === 0 && c % 5 === 0) { grid[r][c] = 1; grid[r+1][c] = 1; } }
    }
    return grid;
}
function generateAuthoritativeLayer4() {
    const W = 100, H = 100; let grid = Array(H).fill(0).map(() => Array(W).fill(0));
    for (let i = 0; i < W; i++) { grid[0][i] = 1; grid[H - 1][i] = 1; grid[i][0] = 1; grid[i][W - 1] = 1; }
    for (let r = 2; r < H - 2; r++) {
        for (let c = 2; c < W - 2; c++) { if (Math.abs(r - c) === 20 || r % 6 === 0) grid[r][c] = 1; }
    }
    return grid;
}

export const map004Config = {
    mapId: "map004",
    width: 100,
    height: 100,
    currentLevel: 1,
    unitSize: 2,
    wallHeight: 2,
    pRadius: 0.35,
    theme: { wall: "#39ff14", wallInner: "#091706", floor: "#0c140a", dot: "#1f4012", border: "#39ff14" },
    elementThemes: {
        1: { name: "地元素", wall: "#39ff14", wallDark: "#091706", floor: "#0c140a" },
        2: { name: "水元素", wall: "#00eeff", wallDark: "#02121c", floor: "#05111a" },
        3: { name: "火元素", wall: "#ff3333", wallDark: "#1c0505", floor: "#140707" },
        4: { name: "風元素", wall: "#ffea00", wallDark: "#1a1a02", floor: "#141407" }
    },
    collisionMapData: [],
    wallSeedData: [],
    treasureChest: { gridX: 50, gridY: 50 },
    nextLevelPortal: { gridX: 95, gridY: 95 },
    origin_point: { gridX: 3, gridY: 3 },
    encounterTiers: { '1': { rate: 0.03, monsters: ['monster_002'], quantity: [1, 3], level: 1 } },
    three: {
        scene: null, camera: null, renderer: null, wallGroup: null, floorGroup: null, playerBillboard: null, playerSprite: null, bodyCanvas: null, bodyTexture: null, portalMesh: null, chatBillboard: null, chatTexture: null, lastRenderedMsg: "", keys: {},
        remotePlayerSprites: {},
        cameraAngleX: 0, cameraAngleY: 0.8, cameraDistance: 6.5, isViewDragging: false, lastTouchX: 0, lastTouchY: 0, activeViewTouches: {}, startTouchDist: 0, isPinchZooming: false,
        px: 3, py: 3, lastSentGridX: 3, lastSentGridY: 3,
        isMovingState: false, startX: 3, startY: 3, targetGridX: 3, targetGridY: 3, moveProgress: 0, moveStartTime: 0, moveDurationMs: MAP004_MOVE_STRAIGHT_MS, moveFromParty: false, visualX: 3.5, visualY: 3.5,
        safeStepsRemaining: 5, lastMoveActiveTime: 0,
        partyTrain: { frontId: null, lastFrontGrid: null }
    },

    generateLayer: function(level) {
        this.currentLevel = level;
        let themeIndex = ((level - 1) % 4) + 1;
        this.currentTheme = this.elementThemes[themeIndex];
        this.theme.wall = this.currentTheme.wall;
        this.theme.wallInner = this.currentTheme.wallDark;
        this.theme.floor = this.currentTheme.floor;
        this.theme.border = this.currentTheme.wall;
        this.wallSeedData = [];
        for (let r = 0; r < this.height; r++) {
            this.wallSeedData[r] = [];
            for (let c = 0; c < this.width; c++) {
                this.wallSeedData[r][c] = Math.floor(Math.random() * 5);
            }
        }

        if (themeIndex === 1) this.collisionMapData = generateAuthoritativeLayer1();
        else if (themeIndex === 2) this.collisionMapData = generateAuthoritativeLayer2();
        else if (themeIndex === 3) this.collisionMapData = generateAuthoritativeLayer3();
        else if (themeIndex === 4) this.collisionMapData = generateAuthoritativeLayer4();

        this.ensureNodeSafety(this.origin_point.gridX, this.origin_point.gridY);
        this.ensureNodeSafety(this.nextLevelPortal.gridX, this.nextLevelPortal.gridY);

        if (this.three.scene) this.build3DBlocks();
    },

    createWallMaterials3D: function() {
        let glowColor = this.theme.wall, darkBg = this.theme.wallInner, wallMaterialsMap = {};
        let sideCanvas = document.createElement('canvas');
        sideCanvas.width = 64; sideCanvas.height = 64;
        let sCtx = sideCanvas.getContext('2d');
        sCtx.fillStyle = darkBg; sCtx.fillRect(0, 0, 64, 64);
        sCtx.strokeStyle = glowColor; sCtx.lineWidth = 1.5;
        sCtx.beginPath();
        for (let h = 0; h <= 64; h += 16) { sCtx.moveTo(0, h); sCtx.lineTo(64, h); }
        sCtx.stroke();
        sCtx.beginPath();
        for (let h = 0; h < 64; h += 16) {
            if ((h / 16) % 2 === 1) {
                sCtx.moveTo(32, h); sCtx.lineTo(32, h + 16);
                sCtx.moveTo(0, h); sCtx.lineTo(0, h + 16);
                sCtx.moveTo(64, h); sCtx.lineTo(64, h + 16);
            } else {
                sCtx.moveTo(16, h); sCtx.lineTo(16, h + 16);
                sCtx.moveTo(48, h); sCtx.lineTo(48, h + 16);
            }
        }
        sCtx.stroke();
        let sideTex = new THREE.CanvasTexture(sideCanvas);
        const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.5, emissive: new THREE.Color(glowColor), emissiveIntensity: 0.25 });
        for (let i = 0; i < 5; i++) {
            let topCanvas = document.createElement('canvas');
            topCanvas.width = 32; topCanvas.height = 32;
            let tCtx = topCanvas.getContext('2d');
            tCtx.fillStyle = darkBg; tCtx.fillRect(0, 0, 32, 32);
            tCtx.fillStyle = glowColor + "33";
            let density = 25 + i * 12;
            for (let p = 0; p < density; p++) tCtx.fillRect(Math.floor(Math.random() * 28) + 2, Math.floor(Math.random() * 28) + 2, Math.random() * 3 + 1, Math.random() * 3 + 1);
            tCtx.strokeStyle = "rgba(0, 0, 0, 0.85)"; tCtx.lineWidth = 1.3;
            for (let c = 0; c < 3; c++) {
                tCtx.beginPath();
                let sx = Math.random() * 32, sy = Math.random() * 32;
                tCtx.moveTo(sx, sy);
                tCtx.lineTo(sx + (Math.random() * 12 - 6), sy + (Math.random() * 12 - 6));
                tCtx.stroke();
            }
            let topTex = new THREE.CanvasTexture(topCanvas);
            const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.6 });
            wallMaterialsMap[i] = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
        }
        return wallMaterialsMap;
    },

    generateSingleRandomFloorMaterial: function() {
        let canvas = document.createElement('canvas');
        canvas.width = 64; canvas.height = 64;
        let fCtx = canvas.getContext('2d');
        fCtx.fillStyle = this.theme.floor; fCtx.fillRect(0, 0, 64, 64);
        let brownTones = ["#4a3319", "#5c401f", "#3d2510", "#8b5a2b"];
        for (let i = 0; i < 4; i++) {
            fCtx.fillStyle = brownTones[Math.floor(Math.random() * brownTones.length)] + "66";
            fCtx.fillRect(Math.random() * 64, Math.random() * 64, Math.random() * 24 + 6, Math.random() * 24 + 6);
        }
        fCtx.strokeStyle = "rgba(0, 0, 0, 0.9)"; fCtx.lineWidth = 2.5;
        fCtx.strokeRect(0, 0, 64, 64);
        fCtx.beginPath(); fCtx.moveTo(0, 32); fCtx.lineTo(64, 32); fCtx.moveTo(32, 0); fCtx.lineTo(32, 64); fCtx.stroke();
        let floorTex = new THREE.CanvasTexture(canvas);
        return new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7 });
    },

    initThreeJS: function() {
        const container = document.getElementById('gameCanvas-container');
        if (!container) return;
        if (this.three.renderer) this.three.renderer.domElement.remove();

        this.three.scene = new THREE.Scene();
        this.three.scene.background = new THREE.Color(this.theme.floor);
        this.three.scene.fog = new THREE.FogExp2(this.theme.floor, 0.04);

        this.three.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
        this.three.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        this.three.renderer.setSize(320, 320);
        this.three.renderer.domElement.style.cssText = `border: 2px solid ${this.theme.wall}; border-radius: 4px; position: absolute; top: 0; left: 0; z-index: 1`;
        container.appendChild(this.three.renderer.domElement);

        this.setupMap3D2TouchAndMouseControls(this.three.renderer.domElement);
        this.three.scene.add(new THREE.AmbientLight(0xaaaaaa));
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.4);
        dirLight.position.set(10, 20, 10);
        this.three.scene.add(dirLight);

        this.three.wallGroup = new THREE.Group();
        this.three.floorGroup = new THREE.Group();
        this.three.scene.add(this.three.wallGroup);
        this.three.scene.add(this.three.floorGroup);
        this.build3DBlocks();

        this.three.bodyCanvas = document.createElement('canvas');
        this.three.bodyCanvas.width = 128; this.three.bodyCanvas.height = 128;
        this.three.bodyTexture = new THREE.CanvasTexture(this.three.bodyCanvas);
        this.three.bodyTexture.magFilter = THREE.NearestFilter; this.three.bodyTexture.minFilter = THREE.NearestFilter;

        this.three.playerSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.three.bodyTexture, transparent: true, depthTest: true }));
        this.three.playerSprite.scale.set(1.8, 1.8, 1);
        this.three.playerSprite.renderOrder = 999;
        if (this.three.playerSprite.center) this.three.playerSprite.center.set(0.5, 0);
        this.three.scene.add(this.three.playerSprite);

        const nameCanvas = document.createElement('canvas');
        nameCanvas.width = 128; nameCanvas.height = 32;
        const nCtx = nameCanvas.getContext('2d');
        paintMap004NameLabel(nCtx, nameCanvas.width, nameCanvas.height, window.player ? window.player.name : "Hero", MAP004_NAME_COLOR_SELF);
        const txtTexture = new THREE.CanvasTexture(nameCanvas);
        txtTexture.magFilter = THREE.NearestFilter;
        txtTexture.minFilter = THREE.NearestFilter;
        this.three.nameCanvas = nameCanvas;
        this.three.nameTexture = txtTexture;
        this.three.lastLocalName = window.player ? window.player.name : "Hero";
        this.three.playerBillboard = new THREE.Sprite(createMap004LabelMaterial(txtTexture));
        this.three.playerBillboard.scale.set(2, 0.5, 1);
        this.three.playerBillboard.renderOrder = 1100;
        this.three.scene.add(this.three.playerBillboard);

        const cCanvas = document.createElement('canvas');
        cCanvas.width = 256; cCanvas.height = 64;
        this.three.chatTexture = new THREE.CanvasTexture(cCanvas);
        this.three.chatBillboard = new THREE.Sprite(createMap004LabelMaterial(this.three.chatTexture));
        this.three.chatBillboard.scale.set(3.5, 0.85, 1);
        this.three.chatBillboard.visible = false;
        this.three.chatBillboard.renderOrder = 1200;
        this.three.scene.add(this.three.chatBillboard);

        this.setupKeyboardOverride();
        this.setupPartyJoinControls(this.three.renderer.domElement);

        if (!window.playerImages || window.playerImages.length === 0) {
            const modelNames = ['character/player_model01.webp','character/player_model02.webp','character/player_model03.webp','character/player_model04.webp','character/player_model05.webp','character/player_model06.webp','character/player_model07.webp','character/player_model08.webp','character/player_model09.webp','character/player_model10.webp'];
            const idleNames = ['character/player_idle01.webp','character/player_idle02.webp','character/player_idle03.webp','character/player_idle04.webp','character/player_idle05.webp','character/player_idle06.webp','character/player_idle07.webp','character/player_idle08.webp','character/player_idle09.webp','character/player_idle10.webp'];
            const loadImg = src => new Promise(res => { const img = new Image(); img.src = src; img.onload = () => res(img); });
            Promise.all(modelNames.map(loadImg)).then(res => { window.playerImages = res; });
            Promise.all(idleNames.map(loadImg)).then(res => { window.idleImages = res; });
        }

        if (window.player) {
            this.three.px = Math.floor(window.player.gridX); this.three.py = Math.floor(window.player.gridY);
            this.three.startX = this.three.px; this.three.startY = this.three.py;
            this.three.targetGridX = this.three.px; this.three.targetGridY = this.three.py;
            this.three.lastSentGridX = this.three.px; this.three.lastSentGridY = this.three.py;
            this.three.visualX = this.three.px + 0.5; this.three.visualY = this.three.py + 0.5;
        }

        const self = this;
        function renderLoop3D() {
            if (window.currentMapConfig && window.currentMapConfig.mapId === 'map004') {
                requestAnimationFrame(renderLoop3D);
                self.update3DPlayerMovementTick();
                if (window.player && self.three.playerSprite) {
                    const battling = !!window.isBattling;
                    if (self.three.playerSprite) self.three.playerSprite.visible = !battling;
                    if (self.three.playerBillboard) self.three.playerBillboard.visible = !battling;
                    if (self.three.chatBillboard && battling) self.three.chatBillboard.visible = false;

                    if (!battling) {
                        const tx = self.three.visualX * self.unitSize, tz = self.three.visualY * self.unitSize;
                        self.three.playerSprite.position.set(tx, 0.02, tz);
                        self.three.camera.position.x = tx + self.three.cameraDistance * Math.sin(self.three.cameraAngleX) * Math.cos(self.three.cameraAngleY);
                        self.three.camera.position.z = tz + self.three.cameraDistance * Math.cos(self.three.cameraAngleX) * Math.cos(self.three.cameraAngleY);
                        self.three.camera.position.y = self.three.cameraDistance * Math.sin(self.three.cameraAngleY);
                        self.three.camera.lookAt(tx, 0.3, tz);
                        const vOffset = new THREE.Vector3(0, 2, 0);
                        vOffset.applyQuaternion(self.three.camera.quaternion);
                        const headPos = (new THREE.Vector3(tx, 0, tz)).add(vOffset);
                        if (self.three.playerBillboard) {
                            self.updateLocalPlayerNameLabel();
                            self.three.playerBillboard.position.copy(headPos);
                        }
                        self.update3DChatBubbleTick(headPos);
                        self.updatePlayerSpriteTexture();
                        self.updateRemotePlayers3D();
                        const posEl = document.getElementById('pos');
                        if (posEl) posEl.innerText = `${Math.floor(window.player.gridX)}, ${Math.floor(window.player.gridY)}`;
                    } else {
                        self.updateRemotePlayers3D();
                    }
                }
                self.three.renderer.render(self.three.scene, self.three.camera);
            }
        }
        renderLoop3D();
    },

    refreshRemotePlayersAfterBattle: function() {
        if (!this.three?.remotePlayerSprites) return;
        for (const id of Object.keys(this.three.remotePlayerSprites)) {
            this.removeRemotePlayer3D(id);
        }
    },

    updateRemotePlayers3D: function() {
        if (!allPlayers || !this.three.scene) return;
        const now = performance.now();
        const renderSet = new Set(getRemotePlayersForRender('map004'));
        const activeIds = new Set();

        for (const id in allPlayers) {
            if (id === myId) continue;
            const p = allPlayers[id];
            if (!renderSet.has(p)) continue;

            if (p.currentMapId !== 'map004') {
                this.removeRemotePlayer3D(id);
                continue;
            }

            if (p.isBattling) {
                this.removeRemotePlayer3D(id);
                continue;
            }

            activeIds.add(id);

            let remote = this.three.remotePlayerSprites[id];
            if (!remote) {
                remote = this.createRemotePlayer3D(p);
                this.three.remotePlayerSprites[id] = remote;
            }

            let tx, tz;
            let useTrainVisual = false;

            if (this.shouldUsePartyTrainVisual(p)) {
                const leader = this.getPartyLeaderRef(p);
                const slotsBack = this.getPlayerSlotsBehindLeader(p);
                const ideal = leader ? this.getLeaderTrailSlot(leader, slotsBack, now) : null;
                if (ideal) {
                    remote.trainVisual = this.tickPartyTrainVisual(remote.trainVisual, ideal.gx, ideal.gy, now);
                    const v = remote.trainVisual;
                    tx = v.visualX * this.unitSize;
                    tz = v.visualY * this.unitSize;
                    p._isActuallyMoving3D = !!v.isMoving;
                    p._trainVisualDir = v.isMoving
                        ? { dx: v.toX - v.fromX, dy: v.toY - v.fromY }
                        : null;
                    useTrainVisual = true;
                }
            }

            if (!useTrainVisual) {
                delete remote.trainVisual;
                delete p._trainVisualDir;
                const interp = getRemotePlayerInterpolation(p, now);
                if (interp) {
                    tx = (interp.fromX + (interp.toX - interp.fromX) * interp.prog + 0.5) * this.unitSize;
                    tz = (interp.fromY + (interp.toY - interp.fromY) * interp.prog + 0.5) * this.unitSize;
                    const sliding = interp.prog < 1 && (interp.fromX !== interp.toX || interp.fromY !== interp.toY);
                    p._isActuallyMoving3D = sliding;
                } else {
                    const gx = (p.isMoving && p.targetGridX != null) ? p.targetGridX : p.gridX;
                    const gy = (p.isMoving && p.targetGridY != null) ? p.targetGridY : p.gridY;
                    tx = (gx + 0.5) * this.unitSize;
                    tz = (gy + 0.5) * this.unitSize;
                    p._isActuallyMoving3D = false;
                }
            }
            remote.sprite.position.set(tx, 0.02, tz);
            const vOffset = new THREE.Vector3(0, 2, 0);
            vOffset.applyQuaternion(this.three.camera.quaternion);
            const headPos = (new THREE.Vector3(tx, 0, tz)).add(vOffset);
            remote.billboard.position.copy(headPos);
            this.updateRemotePlayerNameLabel(remote, p);
            this.updateRemotePlayerChatBubble(remote, p, headPos);
            this.updateOtherPlayerSpriteTexture(id, p);
        }
        for (const id in this.three.remotePlayerSprites) {
            if (!activeIds.has(id)) this.removeRemotePlayer3D(id);
        }
    },

    createRemotePlayer3D: function(p) {
        const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
        const texture = new THREE.CanvasTexture(canvas); texture.magFilter = THREE.NearestFilter; texture.minFilter = THREE.NearestFilter;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true }));
        sprite.scale.set(1.8, 1.8, 1);
        sprite.renderOrder = 1000;
        if (sprite.center) sprite.center.set(0.5, 0);
        this.three.scene.add(sprite);

        const nameCanvas = document.createElement('canvas'); nameCanvas.width = 128; nameCanvas.height = 32;
        const nCtx = nameCanvas.getContext('2d');
        paintMap004NameLabel(nCtx, nameCanvas.width, nameCanvas.height, p.name || p.char_name || "Player", MAP004_NAME_COLOR_OTHER);
        const nameTexture = new THREE.CanvasTexture(nameCanvas);
        nameTexture.magFilter = THREE.NearestFilter;
        nameTexture.minFilter = THREE.NearestFilter;
        const billboard = new THREE.Sprite(createMap004LabelMaterial(nameTexture));
        billboard.scale.set(2, 0.5, 1);
        billboard.renderOrder = 1100;
        this.three.scene.add(billboard);

        const chatCanvas = document.createElement('canvas');
        chatCanvas.width = 256;
        chatCanvas.height = 64;
        const chatTexture = new THREE.CanvasTexture(chatCanvas);
        const chatBillboard = new THREE.Sprite(createMap004LabelMaterial(chatTexture));
        chatBillboard.scale.set(3.5, 0.85, 1);
        chatBillboard.visible = false;
        chatBillboard.renderOrder = 1200;
        this.three.scene.add(chatBillboard);

        sprite.userData.playerId = p.id || null;
        billboard.userData.playerId = p.id || null;
        return {
            sprite,
            billboard,
            texture,
            canvas,
            nameCanvas,
            nameTexture,
            chatCanvas,
            chatTexture,
            chatBillboard,
            lastName: p.name || p.char_name || "Player",
            lastRenderedMsg: "",
            lastBubbleMode: null
        };
    },

    removeRemotePlayer3D: function(id) {
        const remote = this.three.remotePlayerSprites[id];
        if (remote) {
            this.three.scene.remove(remote.sprite);
            this.three.scene.remove(remote.billboard);
            if (remote.chatBillboard) this.three.scene.remove(remote.chatBillboard);
            remote.texture?.dispose();
            remote.nameTexture?.dispose();
            remote.chatTexture?.dispose();
            remote.billboard?.material?.dispose();
            remote.chatBillboard?.material?.dispose();
            delete this.three.remotePlayerSprites[id];
        }
    },

    updateOtherPlayerSpriteTexture: function(id, p) {
        const remote = this.three.remotePlayerSprites[id];
        if (!remote) return;
        const bCtx = remote.canvas.getContext('2d');
        bCtx.clearRect(0, 0, 128, 128);
        const now = performance.now();
        const interp = getRemotePlayerInterpolation(p, now);
        const cameraAngleX = this.three.cameraAngleX || 0;

        let worldDX = 0;
        let worldDY = 0;
        if (p._trainVisualDir) {
            worldDX = p._trainVisualDir.dx;
            worldDY = p._trainVisualDir.dy;
        } else if (interp) {
            worldDX = interp.toX - interp.fromX;
            worldDY = interp.toY - interp.fromY;
        }

        let curV = p.currentView || p.view || "DOWN";
        let drawFace = p.face || 1;
        if (worldDX !== 0 || worldDY !== 0) {
            const screenView = worldGridDeltaToScreenView(worldDX, worldDY, cameraAngleX, p.face || 1);
            curV = screenView.currentView;
            drawFace = screenView.face;
            remote.lastScreenView = curV;
            remote.lastDrawFace = drawFace;
        } else if (remote.lastScreenView) {
            curV = remote.lastScreenView;
            drawFace = remote.lastDrawFace ?? drawFace;
        }

        const interpSliding = !!(interp && interp.prog < 1 && (interp.toX !== interp.fromX || interp.toY !== interp.fromY));
        const trainSliding = !!(remote.trainVisual && remote.trainVisual.isMoving);
        const activelyMoving = interpSliding || trainSliding;

        if (activelyMoving) {
            remote.lastMoveActiveTime = now;
        }

        const useWalkAnim = activelyMoving ||
            (remote.lastMoveActiveTime != null && (now - remote.lastMoveActiveTime) < MAP004_IDLE_DELAY_MS);

        const modelIdx = Math.min(Math.max(parseInt(p.skin_id) || 0, 0), 9);
        let img = window.playerImages && window.playerImages[modelIdx]?.complete && window.idleImages && window.idleImages[modelIdx]?.complete ? (useWalkAnim ? window.playerImages[modelIdx] : window.idleImages[modelIdx]) : null;
        if (!img) {
            bCtx.fillStyle = "#ff0000"; bCtx.fillRect(48, 48, 32, 32);
            remote.texture.needsUpdate = true;
            return;
        }
        const directionRows3D = { UP: { row: 0, flip: false }, back: { row: 0, flip: false }, DOWN_RIGHT: { row: 1, flip: false }, "down-right": { row: 1, flip: false }, DOWN_LEFT: { row: 1, flip: true }, "down-left": { row: 1, flip: true }, DOWN: { row: 2, flip: false }, front: { row: 2, flip: false }, UP_RIGHT: { row: 3, flip: false }, "up-right": { row: 3, flip: false }, UP_LEFT: { row: 3, flip: true }, "up-left": { row: 3, flip: true }, RIGHT: { row: 4, flip: false }, side: { row: 4, flip: drawFace === -1 }, LEFT: { row: 4, flip: true } };
        let dirConfig = directionRows3D[curV] || directionRows3D.DOWN;
        let f = Math.floor(Date.now() / (useWalkAnim ? 150 : 333)) % 6;
        bCtx.save();
        if (dirConfig.flip) {
            bCtx.translate(64, 64);
            bCtx.scale(-1, 1);
            bCtx.drawImage(img, f * 128, useWalkAnim ? dirConfig.row * 128 : 0, 128, 128, -64, -64, 128, 128);
        } else {
            bCtx.drawImage(img, f * 128, useWalkAnim ? dirConfig.row * 128 : 0, 128, 128, 0, 0, 128, 128);
        }
        bCtx.restore();
        remote.texture.needsUpdate = true;
    },

    updateLocalPlayerNameLabel: function() {
        if (!this.three.nameCanvas || !this.three.nameTexture || !window.player) return;
        const displayName = window.player.name || window.player.char_name || 'Hero';
        if (this.three.lastLocalName === displayName) return;
        this.three.lastLocalName = displayName;
        const ctx = this.three.nameCanvas.getContext('2d');
        paintMap004NameLabel(ctx, this.three.nameCanvas.width, this.three.nameCanvas.height, displayName, MAP004_NAME_COLOR_SELF);
        this.three.nameTexture.needsUpdate = true;
    },

    updateRemotePlayerNameLabel: function(remote, p) {
        const displayName = p.name || p.char_name || 'Player';
        if (remote.lastName === displayName) return;
        remote.lastName = displayName;
        const ctx = remote.nameCanvas.getContext('2d');
        paintMap004NameLabel(ctx, remote.nameCanvas.width, remote.nameCanvas.height, displayName, MAP004_NAME_COLOR_OTHER);
        remote.nameTexture.needsUpdate = true;
    },

    updateRemotePlayerChatBubble: function(remote, p, headPos) {
        if (!remote.chatBillboard || !remote.chatCanvas) return;
        const msg = p.msg || "";
        const mt = p.msgTime || 0;
        const now = Date.now();
        const chatActive = !!(msg && mt && now - mt <= 4000);
        const battleActive = !!p.isBattling;

        remote.billboard.visible = !chatActive && !battleActive;

        if (battleActive) {
            remote.chatBillboard.scale.set(MAP004_BATTLE_BUBBLE_SCALE.x, MAP004_BATTLE_BUBBLE_SCALE.y, 1);
            remote.chatBillboard.position.copy(headPos);
            remote.chatBillboard.visible = true;
            if (remote.lastBubbleMode !== 'battle') {
                remote.lastBubbleMode = 'battle';
                remote.lastRenderedMsg = '';
                const ctx = remote.chatCanvas.getContext('2d');
                paintMap004BattleBubble(ctx, remote.chatCanvas.width, remote.chatCanvas.height);
                remote.chatTexture.needsUpdate = true;
            }
            return;
        }

        remote.chatBillboard.scale.set(MAP004_CHAT_BUBBLE_SCALE.x, MAP004_CHAT_BUBBLE_SCALE.y, 1);

        if (!chatActive) {
            remote.chatBillboard.visible = false;
            remote.lastBubbleMode = null;
            return;
        }

        remote.lastBubbleMode = 'chat';
        remote.chatBillboard.position.copy(headPos);
        remote.chatBillboard.visible = true;
        if (remote.lastRenderedMsg === msg) return;
        remote.lastRenderedMsg = msg;
        const ctx = remote.chatCanvas.getContext('2d');
        paintMap004ChatBubble(ctx, remote.chatCanvas.width, remote.chatCanvas.height, msg);
        remote.chatTexture.needsUpdate = true;
    },

    update3DChatBubbleTick: function(headPos) {
        if (!window.player || !this.three.chatBillboard) return;
        const msg = window.player.msg || "";
        const mt = window.player.msgTime || 0;
        const now = Date.now();
        const chatActive = !!(msg && mt && now - mt <= 4000);
        if (this.three.playerBillboard) {
            this.three.playerBillboard.visible = !chatActive;
        }
        if (!chatActive) {
            this.three.chatBillboard.visible = false;
            return;
        }
        this.three.chatBillboard.position.copy(headPos);
        this.three.chatBillboard.visible = true;
        if (this.three.lastRenderedMsg === msg) return;
        this.three.lastRenderedMsg = msg;
        const ctx = this.three.chatTexture.image.getContext('2d');
        paintMap004ChatBubble(ctx, 256, 64, msg);
        this.three.chatTexture.needsUpdate = true;
    },

    setupMap3D2TouchAndMouseControls: function(element) {
        const self = this;
        element.addEventListener('mousedown', e => { self.three.isViewDragging = true; self.three.lastTouchX = e.clientX; self.three.lastTouchY = e.clientY; });
        window.addEventListener('mousemove', e => {
            if (self.three.isViewDragging) {
                let dx = e.clientX - self.three.lastTouchX, dy = e.clientY - self.three.lastTouchY;
                self.three.cameraAngleX -= dx * 0.007;
                self.three.cameraAngleY += dy * 0.007;
                self.three.cameraAngleY = Math.max(0.2, Math.min(1.4, self.three.cameraAngleY));
                self.three.lastTouchX = e.clientX; self.three.lastTouchY = e.clientY;
            }
        });
        window.addEventListener('mouseup', () => self.three.isViewDragging = false);
        element.addEventListener('wheel', e => { e.preventDefault(); self.three.cameraDistance = Math.max(2.5, Math.min(15, self.three.cameraDistance + e.deltaY * 0.005)); }, { passive: false });
        element.addEventListener('touchstart', e => {
            e.preventDefault();
            for (let i = 0; i < e.changedTouches.length; i++) {
                let t = e.changedTouches[i];
                self.three.activeViewTouches[t.identifier] = { x: t.clientX, y: t.clientY };
            }
            let keys = Object.keys(self.three.activeViewTouches);
            if (keys.length === 1) {
                self.three.isViewDragging = true;
                let t = self.three.activeViewTouches[keys[0]];
                self.three.lastTouchX = t.x; self.three.lastTouchY = t.y;
            } else if (keys.length >= 2) {
                self.three.isViewDragging = false;
                let t1 = self.three.activeViewTouches[keys[0]], t2 = self.three.activeViewTouches[keys[1]];
                self.three.startTouchDist = Math.sqrt((t1.x - t2.x) ** 2 + (t1.y - t2.y) ** 2);
            }
        }, { passive: false });
        window.addEventListener('touchmove', e => {
            for (let i = 0; i < e.touches.length; i++) {
                let t = e.touches[i];
                if (self.three.activeViewTouches[t.identifier]) {
                    self.three.activeViewTouches[t.identifier].x = t.clientX;
                    self.three.activeViewTouches[t.identifier].y = t.clientY;
                }
            }
            let keys = Object.keys(self.three.activeViewTouches);
            if (self.three.isViewDragging && keys.length === 1) {
                let t = self.three.activeViewTouches[keys[0]], dx = t.x - self.three.lastTouchX, dy = t.y - self.three.lastTouchY;
                self.three.cameraAngleX -= dx * 0.01;
                self.three.cameraAngleY += dy * 0.01;
                self.three.cameraAngleY = Math.max(0.2, Math.min(1.4, self.three.cameraAngleY));
                self.three.lastTouchX = t.x; self.three.lastTouchY = t.y;
            } else if (keys.length >= 2) {
                let t1 = self.three.activeViewTouches[keys[0]], t2 = self.three.activeViewTouches[keys[1]], d = Math.sqrt((t1.x - t2.x) ** 2 + (t1.y - t2.y) ** 2);
                self.three.cameraDistance = Math.max(2.5, Math.min(15, self.three.cameraDistance + (self.three.startTouchDist - d) * 0.015));
                self.three.startTouchDist = d;
            }
        }, { passive: false });
        window.addEventListener('touchend', e => {
            for (let i = 0; i < e.changedTouches.length; i++) delete self.three.activeViewTouches[e.changedTouches[i].identifier];
            if (Object.keys(self.three.activeViewTouches).length === 0) self.three.isViewDragging = false;
        });
    },

    setupKeyboardOverride: function() {
        this.three.keys = {};
        window.addEventListener('keydown', e => {
            if (window.currentMapConfig?.mapId === 'map004') {
                this.three.keys[e.code] = true;
                if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyS", "KeyA", "KeyD"].includes(e.code)) e.preventDefault();
            }
        });
        window.addEventListener('keyup', e => this.three.keys[e.code] = false);
    },

    setupPartyJoinControls: function(element) {
        const handlePick = async (clientX, clientY) => {
            if (window.isTradeMode && !window.isBattling && !window.isInTrade) {
                const targetId = this.pickPartyTargetFromPointer(clientX, clientY);
                if (!targetId) {
                    alert('請點擊附近的其他玩家');
                    return;
                }
                if (typeof window.setTradeMode === 'function') window.setTradeMode(false);
                if (window.ActionSystem && typeof window.ActionSystem.startTrade === 'function') {
                    window.ActionSystem.startTrade(targetId, allPlayers[targetId]?.char_id);
                }
                return;
            }
            if (window.isFriendMode && !window.isBattling) {
                const targetId = this.pickPartyTargetFromPointer(clientX, clientY);
                if (!targetId) {
                    alert('請點擊附近的其他玩家');
                    return;
                }
                const { handleFriendModeClick } = await import('../modules/friends.js');
                await handleFriendModeClick(targetId);
                return;
            }
            if (!window.isJoinMode || window.isBattling) return;
            const targetId = this.pickPartyTargetFromPointer(clientX, clientY);
            if (!targetId) {
                alert('請點擊附近的其他玩家');
                return;
            }
            if (typeof window.setJoinMode === 'function') window.setJoinMode(false);
            else window.isJoinMode = false;
            sendPartyJoin(targetId);
        };

        element.addEventListener('click', e => handlePick(e.clientX, e.clientY));
        element.addEventListener('touchend', e => {
            if (!e.changedTouches || e.changedTouches.length === 0) return;
            const t = e.changedTouches[0];
            handlePick(t.clientX, t.clientY);
        }, { passive: true });
    },

    pickPartyTargetFromPointer: function(clientX, clientY) {
        if (!this.three.camera || !this.three.renderer) return null;

        const rect = this.three.renderer.domElement.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;

        const mouse = new THREE.Vector2(
            ((clientX - rect.left) / rect.width) * 2 - 1,
            -(((clientY - rect.top) / rect.height) * 2 - 1)
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, this.three.camera);

        const pickables = [];
        for (const id in this.three.remotePlayerSprites) {
            if (!allPlayers[id] || allPlayers[id].currentMapId !== 'map004') continue;
            const remote = this.three.remotePlayerSprites[id];
            if (remote?.sprite) {
                remote.sprite.userData.playerId = id;
                pickables.push(remote.sprite);
            }
            if (remote?.billboard) {
                remote.billboard.userData.playerId = id;
                pickables.push(remote.billboard);
            }
        }

        const hits = raycaster.intersectObjects(pickables, true);
        if (!hits.length) return null;
        return hits[0].object?.userData?.playerId || null;
    },

    getPartySlotGrid: function(leaderGx, leaderGy, slotIndex, face, view) {
        let x = leaderGx;
        let y = leaderGy;
        for (let s = 0; s < slotIndex; s++) {
            if (view === 'back' || view === 'DOWN') y += 1;
            else if (view === 'front' || view === 'UP') y -= 1;
            else x -= face || 1;
        }
        return { x, y };
    },

    syncPartyMapWithLeader: function(party, leader) {
        if (!party || !leader?.currentMapId) return;
        const chain = [party.leader, ...(party.members || [])];
        const myIdx = Math.max(0, chain.indexOf(myId));
        const slot = this.getPartySlotGrid(
            leader.gridX,
            leader.gridY,
            myIdx,
            leader.face ?? 1,
            leader.currentView || leader.view || 'front'
        );
        this.resetPartyTrainState();
        this.three.partyTrain.frontId = party.leader;
        this.three.partyTrain.lastFrontGrid = [leader.gridX, leader.gridY];
        if (typeof window.executeMapTransition === 'function') {
            window.executeMapTransition(leader.currentMapId, slot.x, slot.y);
        }
    },

    resetPartyTrainState: function() {
        this.three.partyTrain = { frontId: null, lastFrontGrid: null };
    },

    syncLocalPlayerFromGrid: function(gx, gy) {
        this.three.px = gx;
        this.three.py = gy;
        this.three.startX = gx;
        this.three.startY = gy;
        this.three.targetGridX = gx;
        this.three.targetGridY = gy;
        this.three.lastSentGridX = gx;
        this.three.lastSentGridY = gy;
        this.three.visualX = gx + 0.5;
        this.three.visualY = gy + 0.5;
        this.three.isMovingState = false;
        this.three.moveProgress = 0;
        this.three.moveStartTime = 0;
        if (window.player) {
            window.player.gridX = gx;
            window.player.gridY = gy;
            window.player.targetGridX = gx;
            window.player.targetGridY = gy;
            window.player.isMoving = false;
            window.player.positionHistory = Array.from({ length: 2 }, () => [gx, gy]);
        }
    },

    isLocalPartyMember: function() {
        const party = window.myCurrentParty;
        return !!(party && party.leader && party.leader !== myId && party.members && party.members.length > 0);
    },

    getPartyFrontPlayerId: function() {
        const party = window.myCurrentParty;
        if (!party) return null;
        const chain = [party.leader, ...(party.members || [])];
        const idx = chain.indexOf(myId);
        if (idx <= 0) return null;
        return chain[idx - 1];
    },

    getPartyFrontPlayer: function(frontId) {
        if (frontId === myId) return window.player;
        return allPlayers[frontId] || null;
    },

    getPartyBehindGrid: function(frontP) {
        if (!frontP) return null;
        if (frontP.positionHistory && frontP.positionHistory.length > 1) {
            const [gx, gy] = frontP.positionHistory[1];
            return { x: gx, y: gy };
        }
        const face = frontP.face || 1;
        const view = frontP.currentView || frontP.view || 'front';
        let x = frontP.gridX;
        let y = frontP.gridY;
        if (view === 'back' || view === 'DOWN') y += 1;
        else if (view === 'front' || view === 'UP') y -= 1;
        else x -= face;
        return { x, y };
    },

    isPartyTrainMember: function(p) {
        if (!p?.partyChain || p.partyChain.length < 2) return false;
        const idx = p.partyChain.indexOf(p.id);
        return idx > 0;
    },

    /** 只有隊長自己嘅畫面先用火車視覺，避免覆蓋真實 network 位置 */
    shouldUsePartyTrainVisual: function(p) {
        if (!this.isPartyTrainMember(p)) return false;
        const party = window.myCurrentParty;
        if (!party || party.leader !== myId) return false;
        return p.partyChain?.[0] === party.leader;
    },

    getPlayerSlotsBehindLeader: function(p) {
        if (!this.isPartyTrainMember(p)) return 0;
        return p.partyChain.indexOf(p.id);
    },

    getPartyLeaderRef: function(p) {
        if (!p?.partyChain?.length) return null;
        const leaderId = p.partyChain[0];
        if (leaderId === myId) return window.player;
        return allPlayers[leaderId] || null;
    },

    isLeaderMoving3D: function(leader, now) {
        if (!leader) return false;
        if (leader === window.player || leader.id === myId) {
            return !!this.three.isMovingState;
        }
        return !!(leader.isMoving || leader._visualMoving || getRemotePlayerInterpolation(leader, now));
    },

    /** 隊長路徑上落後 N 格的理想格子（隊長視覺火車位） */
    getLeaderTrailSlot: function(leader, slotsBack, now) {
        if (!leader || slotsBack <= 0) return null;
        const hist = Array.isArray(leader.positionHistory) ? leader.positionHistory : [];
        const moving = this.isLeaderMoving3D(leader, now);

        if (moving) {
            if (slotsBack === 1) {
                return { gx: leader.gridX, gy: leader.gridY };
            }
            const idx = slotsBack - 1;
            if (hist.length > idx) {
                return { gx: hist[idx][0], gy: hist[idx][1] };
            }
        } else if (hist.length > slotsBack) {
            return { gx: hist[slotsBack][0], gy: hist[slotsBack][1] };
        }

        let x = leader.gridX;
        let y = leader.gridY;
        const face = leader.face || 1;
        const view = leader.currentView || leader.view || 'front';
        for (let s = 0; s < slotsBack; s++) {
            if (view === 'back' || view === 'DOWN') y += 1;
            else if (view === 'front' || view === 'UP') y -= 1;
            else x -= face;
        }
        return { gx: x, gy: y };
    },

    tickPartyTrainVisual: function(visual, idealGx, idealGy, now) {
        if (!visual) {
            return {
                gx: idealGx,
                gy: idealGy,
                visualX: idealGx + 0.5,
                visualY: idealGy + 0.5,
                isMoving: false
            };
        }

        const lagSteps = Math.abs(idealGx - visual.gx) + Math.abs(idealGy - visual.gy);
        if (lagSteps >= 5) {
            return {
                gx: idealGx,
                gy: idealGy,
                visualX: idealGx + 0.5,
                visualY: idealGy + 0.5,
                isMoving: false
            };
        }

        if (visual.gx === idealGx && visual.gy === idealGy) {
            visual.isMoving = false;
            visual.visualX = idealGx + 0.5;
            visual.visualY = idealGy + 0.5;
            return visual;
        }

        if (!visual.isMoving) {
            const dx = idealGx - visual.gx;
            const dy = idealGy - visual.gy;
            let stepX = 0;
            let stepY = 0;
            if (Math.abs(dx) + Math.abs(dy) === 1) {
                stepX = dx;
                stepY = dy;
            } else {
                stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
                stepY = stepX === 0 ? Math.sign(dy) : 0;
            }
            visual.fromX = visual.gx;
            visual.fromY = visual.gy;
            visual.toX = visual.gx + stepX;
            visual.toY = visual.gy + stepY;
            visual.moveStartTime = now;
            visual.moveDurationMs = computeMap004CatchUpDuration(
                visual.gx, visual.gy, visual.toX, visual.toY, lagSteps, null
            );
            visual.isMoving = true;
        }

        if (visual.isMoving) {
            const rawProg = Math.min((now - visual.moveStartTime) / visual.moveDurationMs, 1);
            visual.visualX = visual.fromX + 0.5 + (visual.toX - visual.fromX) * rawProg;
            visual.visualY = visual.fromY + 0.5 + (visual.toY - visual.fromY) * rawProg;
            if (rawProg >= 1) {
                visual.gx = visual.toX;
                visual.gy = visual.toY;
                visual.isMoving = false;
            }
        }

        return visual;
    },

    computePartyFollowTarget: function(front) {
        const train = this.three.partyTrain;
        if (front.isMoving) {
            return { x: front.gridX, y: front.gridY };
        }

        const fg = front.gridX;
        const fy = front.gridY;
        const last = train.lastFrontGrid;

        if (!last) {
            train.lastFrontGrid = [fg, fy];
            return this.getPartyBehindGrid(front);
        }

        const [lastGx, lastGy] = last;
        if (fg === lastGx && fy === lastGy) {
            return this.getPartyBehindGrid(front);
        }

        train.lastFrontGrid = [fg, fy];
        return { x: lastGx, y: lastGy };
    },

    snapThreeToGrid: function(gx, gy, notify = true) {
        this.syncLocalPlayerFromGrid(gx, gy);
        if (notify && typeof window.sendPlayerState === 'function') {
            window.sendPlayerState(window.player);
        }
    },

    begin3DMoveTo: function(nGX, nGY, durationMs, opts = {}) {
        if (this.three.isMovingState) return false;
        if (!this.collisionMapData[nGY] || this.collisionMapData[nGY][nGX] !== 0) return false;

        const dx = nGX - this.three.px;
        const dy = nGY - this.three.py;
        const stepView = opts.currentView
            ? { currentView: opts.currentView, face: opts.face ?? window.player?.face ?? 1 }
            : worldGridDeltaToScreenView(dx, dy, this.three.cameraAngleX || 0, window.player?.face ?? 1);

        this.three.startX = this.three.px;
        this.three.startY = this.three.py;
        this.three.targetGridX = nGX;
        this.three.targetGridY = nGY;
        this.three.moveView = stepView.currentView;
        this.three.moveFace = stepView.face;
        this.three.isMovingState = true;
        this.three.moveProgress = 0;
        this.three.moveStartTime = performance.now();
        this.three.moveDurationMs = durationMs || getMap004StepDuration(this.three.px, this.three.py, nGX, nGY);
        this.three.moveFromParty = !!opts.fromParty;

        if (window.player) {
            if (!opts.fromParty && (!window.player.positionHistory || window.player.positionHistory.length === 0)) {
                window.player.positionHistory = [[this.three.px, this.three.py], [this.three.px, this.three.py]];
            }
            window.player.currentView = stepView.currentView;
            window.player.face = stepView.face;
            window.player.isMoving = true;
            window.player.gridX = this.three.startX;
            window.player.gridY = this.three.startY;
            window.player.targetGridX = nGX;
            window.player.targetGridY = nGY;
            if (typeof window.sendMove === 'function') {
                window.sendMove(window.player);
            }
        }
        return true;
    },

    advance3DMove: function() {
        const now = performance.now();
        const moveDuration = this.three.moveDurationMs || MAP004_MOVE_STRAIGHT_MS;
        const startTime = this.three.moveStartTime || now;
        const rawProg = Math.min((now - startTime) / moveDuration, 1);
        this.three.moveProgress = rawProg;

        if (rawProg >= 1) {
            this.three.px = this.three.targetGridX;
            this.three.py = this.three.targetGridY;
            this.three.visualX = this.three.px + 0.5;
            this.three.visualY = this.three.py + 0.5;
            this.three.isMovingState = false;
            this.three.moveProgress = 0;
            this.three.moveStartTime = 0;
            const fromParty = this.three.moveFromParty;
            this.three.moveFromParty = false;
            window.player.isMoving = false;
            window.player.gridX = this.three.px;
            window.player.gridY = this.three.py;

            if (!window.player.positionHistory) window.player.positionHistory = [];
            window.player.positionHistory.unshift([this.three.px, this.three.py]);
            if (window.player.positionHistory.length > 10) window.player.positionHistory.pop();

            if (this.three.lastSentGridX !== this.three.px || this.three.lastSentGridY !== this.three.py) {
                this.three.lastSentGridX = this.three.px;
                this.three.lastSentGridY = this.three.py;
                if (typeof window.sendPlayerState === 'function') {
                    window.sendPlayerState(window.player);
                }
                if (!fromParty) {
                    this.checkPortalTrigger(this.three.px, this.three.py);
                    this.checkRandomEncounter();
                } else if (this.isLocalPartyMember()) {
                    this.update3DPartyFollowTick();
                }
            }
        } else {
            this.three.visualX = (this.three.startX + 0.5) + (this.three.targetGridX - this.three.startX) * this.three.moveProgress;
            this.three.visualY = (this.three.startY + 0.5) + (this.three.targetGridY - this.three.startY) * this.three.moveProgress;
            window.player.isMoving = true;
        }
    },

    update3DPartyFollowTick: function() {
        const now = performance.now();
        const party = window.myCurrentParty;
        if (!party || !this.isLocalPartyMember()) return;

        const frontId = this.getPartyFrontPlayerId();
        if (!frontId) return;

        const leader = allPlayers[party.leader] || (party.leader === myId ? window.player : null);
        const leaderMapId = leader?.currentMapId;
        if (leaderMapId && window.player?.currentMapId && leaderMapId !== window.player.currentMapId) {
            this.syncPartyMapWithLeader(party, leader);
            return;
        }

        const front = this.getPartyFrontPlayer(frontId);
        if (!front) return;
        if (front.currentMapId && window.player?.currentMapId && front.currentMapId !== window.player.currentMapId) return;

        const train = this.three.partyTrain;
        if (train.frontId !== frontId) {
            train.frontId = frontId;
            train.lastFrontGrid = [front.gridX, front.gridY];
        }

        const target = this.computePartyFollowTarget(front);
        if (!target) return;
        if (this.three.px === target.x && this.three.py === target.y) return;

        const lagSteps = Math.abs(target.x - this.three.px) + Math.abs(target.y - this.three.py);
        if (lagSteps >= 5) {
            this.snapThreeToGrid(target.x, target.y);
            return;
        }

        const dx = target.x - this.three.px;
        const dy = target.y - this.three.py;
        let stepX = 0;
        let stepY = 0;
        if (Math.abs(dx) + Math.abs(dy) === 1) {
            stepX = dx;
            stepY = dy;
        } else {
            stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
            stepY = stepX === 0 ? Math.sign(dy) : 0;
        }
        if (stepX === 0 && stepY === 0) return;

        const nGX = this.three.px + stepX;
        const nGY = this.three.py + stepY;
        let duration = computeMap004CatchUpDuration(this.three.px, this.three.py, nGX, nGY, lagSteps, null);
        let viewOpts = worldGridDeltaToScreenView(stepX, stepY, this.three.cameraAngleX || 0, front.face || 1);

        if (front.isMoving) {
            const frontFromX = front.gridX;
            const frontFromY = front.gridY;
            const frontToX = front.targetGridX ?? front.gridX;
            const frontToY = front.targetGridY ?? front.gridY;
            const frontDur = (front === window.player || front.id === myId)
                ? (this.three.moveDurationMs || getMap004StepDuration(frontFromX, frontFromY, frontToX, frontToY))
                : (front._moveDuration3D || getMap004StepDuration(frontFromX, frontFromY, frontToX, frontToY));
            const frontStart = (front === window.player || front.id === myId)
                ? (this.three.moveStartTime || now)
                : (front.localMoveStartTime || now);
            const frontRemaining = frontDur * (1 - Math.min((now - frontStart) / frontDur, 1));
            duration = computeMap004CatchUpDuration(
                this.three.px, this.three.py, nGX, nGY, lagSteps, frontRemaining
            );
            const fdx = frontToX - frontFromX;
            const fdy = frontToY - frontFromY;
            if (fdx !== 0 || fdy !== 0) {
                viewOpts = worldGridDeltaToScreenView(fdx, fdy, this.three.cameraAngleX || 0, front.face || 1);
            } else if (front.currentView || front.view) {
                viewOpts = { currentView: front.currentView || front.view, face: front.face || 1 };
            }
        }

        this.begin3DMoveTo(nGX, nGY, duration, {
            fromParty: true,
            currentView: viewOpts.currentView,
            face: viewOpts.face
        });
    },

    resolveEncounterTier: function() {
        const level = this.currentLevel;
        for (const key in this.encounterTiers) {
            if (key.includes('-')) {
                const [min, max] = key.split('-').map(Number);
                if (level >= min && level <= max) return this.encounterTiers[key];
            } else if (key.includes('+')) {
                const min = Number(key.replace('+', ''));
                if (level >= min) return this.encounterTiers[key];
            } else if (Number(key) === level) {
                return this.encounterTiers[key];
            }
        }
        return null;
    },

    update3DPlayerMovementTick: function() {
        if (!window.player || window.isBattling || window.isInTrade) return;

        if (this.three.isMovingState) {
            this.advance3DMove();
            return;
        }

        if (this.isLocalPartyMember()) {
            window.player.isMoving = false;
            this.update3DPartyFollowTick();
            return;
        }

        let rx = 0, ry = 0;
        if (window.joyStickInputActive === true && (Math.abs(window.joyInputX) > 0.3 || Math.abs(window.joyInputY) > 0.3)) {
            if (window.joyInputX > 0.3) rx = 1; else if (window.joyInputX < -0.3) rx = -1;
            if (window.joyInputY > 0.3) ry = 1; else if (window.joyInputY < -0.3) ry = -1;
        } else {
            const k = this.three.keys || {};
            if (k.KeyW || k.ArrowUp) ry = -1;
            if (k.KeyS || k.ArrowDown) ry = 1;
            if (k.KeyA || k.ArrowLeft) rx = -1;
            if (k.KeyD || k.ArrowRight) rx = 1;
        }

        if (rx !== 0 || ry !== 0) {
            window.player.face = rx !== 0 ? (rx > 0 ? 1 : -1) : window.player.face;

            let ang = this.three.cameraAngleX, cfX = Math.sin(ang), cfZ = Math.cos(ang), crX = Math.sin(ang + Math.PI / 2), crZ = Math.cos(ang + Math.PI / 2);
            let wDX = cfX * ry + crX * rx, wDZ = cfZ * ry + crZ * rx, jX = 0, jY = 0;
            if (Math.abs(wDX) > 0.4) jX = wDX > 0 ? 1 : -1;
            if (Math.abs(wDZ) > 0.4) jY = wDZ > 0 ? 1 : -1;
            if (jX === 0 && jY === 0) {
                if (Math.abs(wDX) > Math.abs(wDZ)) jX = wDX > 0 ? 1 : -1;
                else jY = wDZ > 0 ? 1 : -1;
            }

            let nGX = this.three.px + jX, nGY = this.three.py + jY;
            const stepView = screenInputToView(rx, ry, window.player.face);
            this.begin3DMoveTo(nGX, nGY, getMap004StepDuration(this.three.px, this.three.py, nGX, nGY), {
                currentView: stepView.currentView,
                face: stepView.face
            });
        } else {
            window.player.isMoving = false;
        }
    },
    
    checkRandomEncounter: function() {
        if (this.three.safeStepsRemaining > 0) {
            this.three.safeStepsRemaining--;
            return;
        }

        const tierInfo = this.resolveEncounterTier();
        if (!tierInfo || Math.random() >= tierInfo.rate) return;

        const party = window.myCurrentParty;
        if (party && party.leader && party.leader !== myId) return;

        if (party && party.leader === myId && typeof sendPartyEncounter === 'function') {
            this.three.isMovingState = false;
            window.player.isMoving = false;
            sendPartyEncounter(tierInfo);
            return;
        }

        if (typeof window.startEncounterBattle === 'function') {
            this.three.isMovingState = false;
            window.player.isMoving = false;
            window.startEncounterBattle(tierInfo);
        }
    },

    updatePlayerSpriteTexture: function() {
        const bCtx = this.three.bodyCanvas.getContext('2d');
        bCtx.clearRect(0, 0, 128, 128);
        const now = Date.now();
        const isMovingNow = !!this.three.isMovingState;
        if (isMovingNow) {
            this.three.lastMoveActiveTime = now;
        }
        const isWalking = isMovingNow ||
            (this.three.lastMoveActiveTime > 0 && (now - this.three.lastMoveActiveTime) < MAP004_IDLE_DELAY_MS);

        let modelIdx = Math.min(Math.max(parseInt(window.player.skin_id) || 0, 0), 9);
        let img = window.playerImages && window.playerImages[modelIdx]?.complete && window.idleImages && window.idleImages[modelIdx]?.complete ? (isWalking ? window.playerImages[modelIdx] : window.idleImages[modelIdx]) : null;

        if (!img) {
            bCtx.fillStyle = this.theme.wall;
            bCtx.fillRect(32, 32, 64, 64);
            this.three.bodyTexture.needsUpdate = true;
            return;
        }

        const drawFace = isMovingNow
            ? (this.three.moveFace ?? window.player.face ?? 1)
            : (window.player.face ?? 1);
        const directionRows3D = { UP: { row: 0, flip: false }, back: { row: 0, flip: false }, DOWN_RIGHT: { row: 1, flip: false }, "down-right": { row: 1, flip: false }, DOWN_LEFT: { row: 1, flip: true }, "down-left": { row: 1, flip: true }, DOWN: { row: 2, flip: false }, front: { row: 2, flip: false }, UP_RIGHT: { row: 3, flip: false }, "up-right": { row: 3, flip: false }, UP_LEFT: { row: 3, flip: true }, "up-left": { row: 3, flip: true }, RIGHT: { row: 4, flip: false }, side: { row: 4, flip: drawFace === -1 }, LEFT: { row: 4, flip: true } };
        const curV = isMovingNow && this.three.moveView
            ? this.three.moveView
            : (window.player.currentView || "DOWN");
        let dir = directionRows3D[curV] || directionRows3D.DOWN;
        let f = Math.floor(now / (isWalking ? 150 : 333)) % 6;

        bCtx.save();
        if (dir.flip) {
            bCtx.translate(64, 64);
            bCtx.scale(-1, 1);
            bCtx.drawImage(img, f * 128, isWalking ? dir.row * 128 : 0, 128, 128, -64, -64, 128, 128);
        } else {
            bCtx.drawImage(img, f * 128, isWalking ? dir.row * 128 : 0, 128, 128, 0, 0, 128, 128);
        }
        bCtx.restore();
        this.three.bodyTexture.needsUpdate = true;
    },

    build3DBlocks: function() {
        this.three.wallGroup.clear();
        this.three.floorGroup.clear();
        if (this.three.portalMesh) this.three.scene.remove(this.three.portalMesh);

        let mats = this.createWallMaterials3D();
        const wallGeo = new THREE.BoxGeometry(this.unitSize, this.wallHeight, this.unitSize);
        const floorGeo = new THREE.PlaneGeometry(this.unitSize, this.unitSize);

        for (let r = 0; r < this.height; r++) {
            for (let c = 0; c < this.width; c++) {
                let x = (c + 0.5) * this.unitSize, z = (r + 0.5) * this.unitSize;
                if (this.collisionMapData[r]?.[c] === 1) {
                    const b = new THREE.Mesh(wallGeo, mats[this.wallSeedData[r][c] % 5]);
                    b.position.set(x, this.wallHeight / 2, z);
                    this.three.wallGroup.add(b);
                } else {
                    const t = new THREE.Mesh(floorGeo, this.generateSingleRandomFloorMaterial());
                    t.rotation.x = -Math.PI / 2;
                    t.position.set(x, 0, z);
                    this.three.floorGroup.add(t);
                    if (c === this.nextLevelPortal.gridX && r === this.nextLevelPortal.gridY) {
                        this.three.portalMesh = new THREE.Mesh(new THREE.RingGeometry(0, 0.6, 32), new THREE.MeshBasicMaterial({ color: 0x00eeff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
                        this.three.portalMesh.rotation.x = -Math.PI / 2;
                        this.three.portalMesh.position.set(x, 0.02, z);
                        this.three.scene.add(this.three.portalMesh);
                    }
                }
            }
        }
    },

    checkPortalTrigger: function(x, y) {
        if (x === this.nextLevelPortal.gridX && y === this.nextLevelPortal.gridY) {
            if (this.currentLevel < 4) {
                this.generateLayer(this.currentLevel + 1);
                this.three.px = this.three.startX = this.three.targetGridX = this.three.lastSentGridX = this.origin_point.gridX;
                this.three.py = this.three.startY = this.three.targetGridY = this.three.lastSentGridY = this.origin_point.gridY;
                this.three.visualX = this.origin_point.gridX + 0.5;
                this.three.visualY = this.origin_point.gridY + 0.5;
                if (typeof window.sendPlayerState === 'function') window.sendPlayerState(window.player);
                alert(`成功進入【${this.currentTheme.name}】第 ${this.currentLevel} 層！`);
            } else {
                alert("🎉 恭喜征服迷宮！返去安全村莊！");
                if (typeof window.executeMapTransition === 'function') window.executeMapTransition('map003', 48, 26);
            }
        }
    },

    ensureNodeSafety: function(gx, gy) {
        if (this.collisionMapData[gy]) this.collisionMapData[gy][gx] = 0;
    },

    _isSnapshotMostlyBlank: function(canvas) {
        const ctx = canvas.getContext('2d');
        const points = [[80, 80], [160, 160], [240, 240], [40, 200], [280, 120]];
        let dark = 0;
        for (const [x, y] of points) {
            const p = ctx.getImageData(x, y, 1, 1).data;
            if (p[0] + p[1] + p[2] < 36) dark++;
        }
        return dark === points.length;
    },

    _captureSceneToCanvas: function(renderer, scene, camera) {
        const size = 320;
        renderer.render(scene, camera);

        const off = document.createElement('canvas');
        off.width = size;
        off.height = size;
        const ctx = off.getContext('2d');
        ctx.drawImage(renderer.domElement, 0, 0, size, size);
        if (!this._isSnapshotMostlyBlank(off)) return off;

        const rt = new THREE.WebGLRenderTarget(size, size);
        const prevTarget = renderer.getRenderTarget();
        renderer.setRenderTarget(rt);
        renderer.render(scene, camera);
        renderer.setRenderTarget(prevTarget);

        const pixels = new Uint8Array(size * size * 4);
        renderer.readRenderTargetPixels(rt, 0, 0, size, size, pixels);
        rt.dispose();

        const imageData = ctx.createImageData(size, size);
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const srcIdx = ((size - 1 - y) * size + x) * 4;
                const dstIdx = (y * size + x) * 4;
                imageData.data[dstIdx] = pixels[srcIdx];
                imageData.data[dstIdx + 1] = pixels[srcIdx + 1];
                imageData.data[dstIdx + 2] = pixels[srcIdx + 2];
                imageData.data[dstIdx + 3] = pixels[srcIdx + 3];
            }
        }
        ctx.putImageData(imageData, 0, 0);
        return off;
    },

    captureBackgroundWithoutUnits: function() {
        const t = this.three;
        if (!t.renderer || !t.scene || !t.camera) return null;

        if (typeof this.update3DPlayerMovementTick === 'function') {
            this.update3DPlayerMovementTick();
        }
        if (window.player) {
            const tx = (t.visualX ?? window.player.gridX + 0.5) * this.unitSize;
            const tz = (t.visualY ?? window.player.gridY + 0.5) * this.unitSize;
            t.camera.position.x = tx + t.cameraDistance * Math.sin(t.cameraAngleX) * Math.cos(t.cameraAngleY);
            t.camera.position.z = tz + t.cameraDistance * Math.cos(t.cameraAngleX) * Math.cos(t.cameraAngleY);
            t.camera.position.y = t.cameraDistance * Math.sin(t.cameraAngleY);
            t.camera.lookAt(tx, 0.3, tz);
        }

        const visStates = [];
        const hide = (obj) => {
            if (!obj) return;
            visStates.push({ obj, was: obj.visible });
            obj.visible = false;
        };

        hide(t.playerSprite);
        hide(t.playerBillboard);
        hide(t.chatBillboard);
        for (const id in t.remotePlayerSprites) {
            const r = t.remotePlayerSprites[id];
            hide(r.sprite);
            hide(r.billboard);
            hide(r.chatBillboard);
        }

        const off = this._captureSceneToCanvas(t.renderer, t.scene, t.camera);

        visStates.forEach(({ obj, was }) => { obj.visible = was; });

        if (this._isSnapshotMostlyBlank(off)) {
            console.warn('[map004] 戰鬥背景快照擷取失敗：畫面過暗');
            return null;
        }
        return off;
    }
};

window.resetMap004SafeSteps = () => {
    if (window.currentMapConfig?.mapId === 'map004') window.currentMapConfig.three.safeStepsRemaining = 5;
};