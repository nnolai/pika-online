// --- 遊戲核心設定 ---
export const GRID_SIZE = 2048 / 50; // map003 的格子大小
export const WORLD_SIZE = 2048;       // map003 的世界大小
export const MOVE_DURATION = 350;     // 角色移動動畫時間 (ms)
export const PARTY_FOLLOW_DURATION = 280; // 隊員落後補位（略快於正常步但唔會太突兀）
export const MAX_PLAYER_PETS = 5;

// --- 3D 透視參數 ---
export const CAMERA = {
    z: 440,      // 相機高度
    fov: 260,    // 視野 (Field of View)
    horizon: 95, // Mode7 透視地平線（影響地面/人物角度，勿亂改）
    skyExtent: 172, // 天空視覺高度（約 54% 畫面，與 horizon 分離）
};

// --- 角色視覺設定 ---
export const HERO_SCALE = 0.22; // 英雄的基礎縮放比例
export const NPC_SPRITE_SCALE = 0.85; // NPC 圖示相對基礎高度的縮放


// ============================================================================
// 🔒 舊有戰鬥安全鎖：完整保留！供舊有戰鬥畫面讀取 model/ 資料夾，保證唔會死 code！
// ============================================================================
export const skinMap = {
    0: "model/",
    1: "model2/",
    2: "model3/",
    3: "model4/"
};


// ============================================================================
// 🎀 美子監製：全新 10 大角色 WebP 高畫質外觀設定 (移動多圖 + 發呆總圖大流)
// 💡 運作邏輯：
//    - move: 每個角色獨立一張大圖 (內含該角色的八方向移動動畫)
//    - idle: 全員共用同一張大圖，用 skin_id 作為行數 (Row) 切出各自的發呆狀態！
// ============================================================================
export const skinWebPMap = {
    // 統一指定全局唯一的發呆大圖
    globalIdleSrc: "character/idle.webp",
    
    // 獨立的移動 Spritesheet 路徑
    models: {
        0: "character/player_model01.webp",
        1: "character/player_model02.webp",
        2: "character/player_model03.webp",
        3: "character/player_model04.webp",
        4: "character/player_model05.webp",
        5: "character/player_model06.webp",
        6: "character/player_model07.webp",
        7: "character/player_model08.webp",
        8: "character/player_model09.webp",
        9: "character/player_model10.webp"
    }
};


// --- NPC 資料 ---
export const npcs = [
    { id: "村長", gx: 27, gy: 23, icon_id: 24, flipX: true, color: "#e91e63", msg: "", msgTime: 0, action: "random_pet", lines: ["皮卡村仲係公測階段呀～", "隨便送隻寵物你試下啦！"] },
    { id: "神秘商人", gx: 23, gy: 24, color: "#9c27b0", msg: "", msgTime: 0, lines: ["想買啲稀有道具嗎？"] },
    { id: "教練", gx: 25, gy: 21, color: "#4caf50", msg: "", msgTime: 0, lines: ["你想學習亂射技能嗎？(答 yes)"] },
    { id: "賣井水的丫蒙", gx: 34, gy: 22, icon_id: 55, flipX: true, color: "#0288d1", msg: "", msgTime: 0, action: "well_shop", lines: ["要買啲犘拉村井水嗎？每樽 5G～"] },
    { id: "北門守衛丫義", gx: 26, gy: 2, icon_id: 3, flipX: true, color: "#546e7a", msg: "", msgTime: 0, action: "guard_water", questKey: "guard_north" },
    { id: "東門守衛丫勇", gx: 48, gy: 24, icon_id: 3, flipX: true, color: "#455a64", msg: "", msgTime: 0, action: "guard_water", questKey: "guard_east" },
    { id: "南門守衛丫軍", gx: 1, gy: 47, icon_id: 3, flipX: false, color: "#607d8b", msg: "", msgTime: 0, action: "guard_water", questKey: "guard_south" },
    { id: "組隊解說員", gx: 29, gy: 24, icon_id: 69, flipX: true, color: "#e91e63", msg: "", msgTime: 0, lines: [
        "喂！想組隊打怪？",
        "聽我講清楚先～",
        "【尾刀機制】每隻怪嘅 EXP，",
        "只會俾最後一擊嘅角色或寵物，唔係平均分！",
        "所以隊友要分工～",
        "有人專尾刀，有人打輔助都得！",
        "【組隊加成】打贏之後，",
        "所有參戰角色同寵物都會額外獲得加成！",
        "1 人 10%，2 人 15%，3 人 20%，",
        "4 人 25%，5 人最高 30%！",
        "加成按全場擊殺 EXP 總和計～",
        "四捨五入至整數！",
        "人越多升級越快～",
        "快啲搵朋友一齊冒險啦！"
    ] }
];