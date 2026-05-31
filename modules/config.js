
// --- 遊戲核心設定 ---
export const GRID_SIZE = 2048 / 50; // map003 的格子大小
export const WORLD_SIZE = 2048;       // map003 的世界大小
export const MOVE_DURATION = 350;     // 角色移動動畫時間 (ms)

// --- 3D 透視參數 ---
export const CAMERA = {
    z: 440,      // 相機高度
    fov: 260,    // 視野 (Field of View)
    horizon: 95, // 地平線高度
};

// --- 角色視覺設定 ---
export const HERO_SCALE = 0.22; // 英雄的基礎縮放比例

// --- 皮膚資源路徑 ---
export const skinMap = {
    0: "model/",
    1: "model2/",
    2: "model3/",
    3: "model4/"
};

// --- NPC 資料 ---
export const npcs = [
    { id: "村長", gx: 27, gy: 25, color: "#ff9800", msg: "", msgTime: 0, lines: ["你好啊！歡迎嚟到皮卡村。"] },
    { id: "神秘商人", gx: 23, gy: 24, color: "#9c27b0", msg: "", msgTime: 0, lines: ["想買啲稀有道具嗎？"] },
    { id: "教練", gx: 25, gy: 21, color: "#4caf50", msg: "", msgTime: 0, lines: ["你想學習亂射技能嗎？(答 yes)"] }
];
