// battle/BattleEngine.js
export class BattleEngine {
    calcStats(bp) {
        // 根據你提供嘅公式：v=體力, s=力量, t=強度, q=速度, m=魔法
        return {
            hp: Math.floor(20 + bp.vit*8 + bp.str*2 + bp.tgh*2 - bp.mag*0.3),
            atk: Math.floor(bp.str * 2.3 + bp.vit * 0.2 + bp.tgh * 0.2 - bp.mag * 0.1),
            def: Math.floor(bp.tgh * 2.3 + bp.vit * 0.2 + bp.str * 0.2 - bp.mag * 0.1),
            agi: Math.floor(bp.agi * 2 + bp.vit * 0.2 + bp.str * 0.2 + bp.tgh * 0.2)
        };
    }
}