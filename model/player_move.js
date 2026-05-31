export const heroConfig = {
    sprites: {
        side: "player_move.png",
        back: "player_move_back.png",
        front: "player_move_forward.png",
        idle: "player_idle.png"
    },
    frameData: {
        startX: 24, 
        startY: 11, 
        fW: 182, 
        fH: 273, 
        gap: 47, 
        totalFrames: 8
    },
    state: {
        x: 200, // 初始位置
        y: 200,
        speed: 3,
        scale: 0.3,
        currentView: "front",
        faceRight: true,
        frame: 0,
        lastMoveTime: Date.now()
    },
    getFrameRect: function(frameIndex) {
        return {
            x: this.frameData.startX + (frameIndex * (this.frameData.fW + this.frameData.gap)),
            y: this.frameData.startY,
            width: this.frameData.fW,
            height: this.frameData.fH
        };
    }
};

// ✨ CORE FIX: Make config globally accessible for legacy scripts.
window.heroConfig = heroConfig;