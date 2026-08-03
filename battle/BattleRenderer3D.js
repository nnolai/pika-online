// battle/BattleRenderer3D.js
// 全 3D 渲染器：40 格連號站位 (1-40)、緊湊戰場、自帶 5 組純淨隨機開場分鏡（已剔除浮點數 Bug）、Touch 原位煞停
// 🌟 萬能拍檔極致融合版：出手攻擊時換上你指定的 2 幕精確追蹤特寫！
// 🌟 原生 3D 震屏 ＋ Canvas 2D 特效動態投影，打擊感爽快度直接拉滿！

import { PetRenderer, resolvePetSkin } from '../pet/pet_renderer.js';
import { MonsterDB } from './MonsterDB.js';
import { AttackEffects } from './attack_effects.js';
import { WeaponHitEffects } from './weapon_hit_fx.js';
import { CounterGatherFX } from './counter_effects.js';
import { SpeechBubbleFX } from './speech_bubble.js';
import { SkillParticleEngine } from './skill_particle_effects.js';
import { V2SkillParticleEngine } from './skill_v2_effects.js';
import { HERO_SCALE } from '../modules/config.js';
import { ensureWitchSprites, drawWitchAnim } from '../character/witch_sprite.js';
import {
    countGroupMagicHits,
    countGroupHealHits,
    getGroupMagicSplashSlots,
    resolveGroupMagicAxis,
    resolveGroupMagicTargetAnchor,
    resolveGroupHealTargetAnchor,
} from './BattleEngine.js';

const COUNTER_STRIKE_TAU = Math.PI * 2;

function getBattlePlaybackSpeed() {
    if (typeof window.getBattlePlaybackSpeed === 'function') {
        return window.getBattlePlaybackSpeed();
    }
    const n = Number(window.battlePlaybackSpeed);
    if (!Number.isFinite(n)) return 1;
    return Math.max(1, Math.min(3, Math.floor(n)));
}

/** 反擊命中 — 紅色斬擊 + 衝擊閃光（打中敵人後才扣血） */
class CounterStrikeHitFX {
    constructor(screenX, screenY, fxScale = 1, options = {}) {
        this.x = screenX;
        this.y = screenY - 22 * fxScale;
        this.fx = fxScale * (1 + ((options.level ?? 1) - 1) * 0.08);
        this.isCrit = !!options.isCrit;
        this.elapsed = 0;
        this.duration = this.isCrit ? 560 : 460;
        this.flash = 1;
        const slashCount = this.isCrit ? 5 : 4;
        this.slashes = [];
        for (let i = 0; i < slashCount; i++) {
            const base = -Math.PI * 0.75 + (i / (slashCount - 1 || 1)) * Math.PI * 0.9;
            this.slashes.push({
                angle: base + (Math.random() - 0.5) * 0.25,
                len: (48 + i * 6) * this.fx,
                width: (3.2 + (this.isCrit ? 1.2 : 0)) * this.fx,
                delay: i * 42,
                life: 0,
                maxLife: 240 + i * 18,
            });
        }
        this.sparks = [];
        for (let i = 0; i < 10 + (this.isCrit ? 6 : 0); i++) {
            const a = Math.random() * COUNTER_STRIKE_TAU;
            const spd = (2.5 + Math.random() * 4) * this.fx;
            this.sparks.push({
                x: this.x,
                y: this.y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd - 1.2,
                life: 0,
                maxLife: 180 + Math.random() * 120,
                size: (2 + Math.random() * 2.5) * this.fx,
            });
        }
    }

    tick(dtMs) {
        this.elapsed += dtMs;
        this.flash = Math.max(0, 1 - this.elapsed / 120);
        this.slashes.forEach(s => {
            if (this.elapsed >= s.delay) s.life += dtMs;
        });
        this.sparks.forEach(p => {
            if (this.elapsed >= 60) {
                p.life += dtMs;
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.08;
            }
        });
    }

    get done() {
        return this.elapsed >= this.duration;
    }

    draw(ctx) {
        if (this.flash > 0) {
            const r = 38 * this.fx * (1 + (1 - this.flash) * 0.45);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
            g.addColorStop(0, `rgba(255,255,255,${this.flash * 0.85})`);
            g.addColorStop(0.35, `rgba(255,120,80,${this.flash * 0.55})`);
            g.addColorStop(1, 'rgba(255,40,20,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(this.x, this.y, r, 0, COUNTER_STRIKE_TAU);
            ctx.fill();
            ctx.restore();
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (const s of this.slashes) {
            if (s.life <= 0 || s.life > s.maxLife) continue;
            const t = s.life / s.maxLife;
            const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
            const len = s.len * (0.55 + Math.min(1, t * 2.2) * 0.45);
            const ex = this.x + Math.cos(s.angle) * len;
            const ey = this.y + Math.sin(s.angle) * len * 0.55;
            ctx.strokeStyle = `rgba(255,${Math.floor(180 - t * 80)},${Math.floor(60 - t * 40)},${alpha * 0.95})`;
            ctx.lineWidth = s.width * (1 - t * 0.35);
            ctx.shadowColor = 'rgba(255,80,40,0.9)';
            ctx.shadowBlur = 8 * this.fx;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
        for (const p of this.sparks) {
            if (p.life <= 0 || p.life > p.maxLife) continue;
            const a = 1 - p.life / p.maxLife;
            ctx.fillStyle = `rgba(255,${120 + Math.floor(a * 80)},60,${a * 0.9})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * a, 0, COUNTER_STRIKE_TAU);
            ctx.fill();
        }
        ctx.restore();
    }
}

const CHARACTER_MOVE_URLS = [
    'character/player_model01.webp', 'character/player_model02.webp',
    'character/player_model03.webp', 'character/player_model04.webp',
    'character/player_model05.webp', 'character/player_model06.webp',
    'character/player_model07.webp', 'character/player_model08.webp',
    'character/player_model09.webp', 'character/player_model10.webp'
];

const BATTLE_DIR_ROWS = [
    { row: 2, flip: false }, // 0: front
    { row: 1, flip: false }, // 1: front-right
    { row: 4, flip: false }, // 2: right
    { row: 3, flip: false }, // 3: up-right
    { row: 0, flip: false }, // 4: back
    { row: 3, flip: true  }, // 5: back-left
    { row: 4, flip: true  }, // 6: left
    { row: 1, flip: true  }, // 7: down-left
];

export const BATTLE_VISUAL_SCALE = 2.0;
const UNIT_CANVAS_SIZE = 256;
const UNIT_ANCHOR_X = UNIT_CANVAS_SIZE / 2;
const UNIT_ANCHOR_Y = UNIT_CANVAS_SIZE * 0.86;
// Three.js sprite.center.y：0=底邊、1=頂邊；腳掌在 canvas 86% 處 = 距底邊 14%
const SPRITE_FEET_ANCHOR_Y = 1 - (UNIT_ANCHOR_Y / UNIT_CANVAS_SIZE);
const BATTLE_SPRITE_SCALE = 2.8 * BATTLE_VISUAL_SCALE;
const BATTLE_SPRITE_HOVER = 3.1 * BATTLE_VISUAL_SCALE;
const PET_DRAW_SCALE = 0.5 * BATTLE_VISUAL_SCALE;

function resolveUnitRenderScale(u) {
    const base = Math.max(0.3, Math.min(2.5, Number(u?.renderScale) || 1));
    if (u?._captureVisualScale != null) {
        return Math.max(0, base * Number(u._captureVisualScale));
    }
    return base;
}

// 攻擊回合分鏡（玩家調校）：look 以戰場中心偏移
const BATTLE_ATTACK_CAMERA_SEQUENCE_BASE = [
  {
    "cam": {
      "x": -15.703817695888878,
      "y": 11.230797465854229,
      "z": 12.176177481264334
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2
  },
  {
    "cam": {
      "x": -10.818730362099632,
      "y": 12.548353422698229,
      "z": 15.700124194771224
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 3
  },
  {
    "cam": {
      "x": -1.3830932774862739,
      "y": 13.62474778207852,
      "z": 18.26070373398896
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 3
  },
  {
    "cam": {
      "x": 7.595595191734416,
      "y": 14.766963573089775,
      "z": 15.660259273535047
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 3
  },
  {
    "cam": {
      "x": 12.608268960382194,
      "y": 13.994139449264027,
      "z": 12.891687821895779
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 3
  },
  {
    "cam": {
      "x": 18.69124733303962,
      "y": 10.55208149349974,
      "z": 7.764718236335469
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2
  }
];

// 全場反手橫移：用你原版相反方向，由右往左掃
const BATTLE_ATTACK_CAMERA_SEQUENCE_COUNTER_SWEEP = [
  {
    "cam": {
      "x": 16.751224924965605,
      "y": 10.620463286820202,
      "z": 11.296115398070054
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2.7
  },
  {
    "cam": {
      "x": 10.290113174029758,
      "y": 10.413995759643687,
      "z": 17.51177498667058
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 1.93
  },
  {
    "cam": {
      "x": 4.303147584651769,
      "y": 12.354646237506865,
      "z": 18.704160959817525
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 1.35
  },
  {
    "cam": {
      "x": -0.08007310373114467,
      "y": 11.896876179686883,
      "z": 19.479679809053778
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 4.13
  },
  {
    "cam": {
      "x": -12.972204377976114,
      "y": 11.499297688582844,
      "z": 14.848840569060275
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 3.06
  },
  {
    "cam": {
      "x": -18.636927243195935,
      "y": 11.504208128776787,
      "z": 6.427918657046487
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 1.83
  },
  {
    "cam": {
      "x": -19.712088795921243,
      "y": 11.49882973967391,
      "z": 0.4587700074170042
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2
  }
];

// 高空全景側切：全程高位，先右後左，保持全員入鏡
const BATTLE_ATTACK_CAMERA_SEQUENCE_HIGH_WIDE = [
  {
    "cam": {
      "x": 0.11473872910205163,
      "y": 13.060932214152208,
      "z": 18.718944540795103
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2.43
  },
  {
    "cam": {
      "x": 0.14094801400906082,
      "y": 16.03539839522681,
      "z": 22.981952743147
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2.57
  },
  {
    "cam": {
      "x": 0.11919981790916721,
      "y": 20.206772565009256,
      "z": 19.41638879487991
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 3.5
  },
  {
    "cam": {
      "x": -0.053963053792291514,
      "y": 24.62181292671496,
      "z": 13.382355402365322
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2.54
  },
  {
    "cam": {
      "x": -0.03884451382923792,
      "y": 20.680975604775302,
      "z": 9.658971950390637
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 3.96
  },
  {
    "cam": {
      "x": 0.14281218008989624,
      "y": 14.113125207073109,
      "z": 15.005234347409996
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2
  }
];

// 包圍式弧線：前高後低再回拉，戰場完整且有推進感
const BATTLE_ATTACK_CAMERA_SEQUENCE_ORBIT_PUSH = [
  {
    "cam": {
      "x": 0.15824064275974503,
      "y": 15.637811863792912,
      "z": 16.626298445883634
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2.69
  },
  {
    "cam": {
      "x": 10.323959516903782,
      "y": 16.93259363057266,
      "z": 11.30058108396277
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 3.18
  },
  {
    "cam": {
      "x": 17.69553514038962,
      "y": 14.417431773402384,
      "z": 0.07547949735374805
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2.74
  },
  {
    "cam": {
      "x": 13.768508436315638,
      "y": 14.477593777800262,
      "z": -11.03754745602939
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 3.31
  },
  {
    "cam": {
      "x": 0.3034342898530426,
      "y": 17.835882620807265,
      "z": -14.240407956534238
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 3.07
  },
  {
    "cam": {
      "x": -12.254740094918025,
      "y": 16.138639433143943,
      "z": -10.50550629208213
    },
    "look": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "duration": 2
  }
];

const BATTLE_ATTACK_CAMERA_POOLS = [
    { name: '玩家原版', shots: BATTLE_ATTACK_CAMERA_SEQUENCE_BASE },
    { name: '反手橫移', shots: BATTLE_ATTACK_CAMERA_SEQUENCE_COUNTER_SWEEP },
    { name: '高空全景', shots: BATTLE_ATTACK_CAMERA_SEQUENCE_HIGH_WIDE },
    { name: '包圍推進', shots: BATTLE_ATTACK_CAMERA_SEQUENCE_ORBIT_PUSH },
];
const ENTRY_ORBIT_TEMPLATES = [
    { name: '開場環繞-逆時針', kind: 'entry_orbit', clockwise: false, durationSec: 20, segments: 24 },
    { name: '開場環繞-順時針', kind: 'entry_orbit', clockwise: true, durationSec: 20, segments: 24 },
];
const BATTLE_CINEMATIC_POOLS = [
    ...BATTLE_ATTACK_CAMERA_POOLS.map(pool => ({ ...pool, kind: 'attack' })),
    ...ENTRY_ORBIT_TEMPLATES,
];
const POST_BATTLE_FOLLOWUP_POOLS = [...ENTRY_ORBIT_TEMPLATES];
const CAMERA_PULLBACK_DISTANCE = 2.2;
const CAMERA_PULLBACK_HEIGHT = 0.7;
const CAMERA_SMOOTH_TRANSITION_SEC = 0.2;
const ENTRY_ORBIT_FIXED_RADIUS = 22;
const ENTRY_ORBIT_FIXED_HEIGHT = 12;

// 5 大不同風格開場電影分鏡數據庫（拍檔已將所有小數點完美修正，剔除極端殘留值）[cite: 4]
const BATTLE_ENTRANCE_POOLS = [
    // 【風格一：經典史詩環繞】[cite: 4]
    [
        { "cam": { "x": -8.72, "y": 7.38, "z": 9.96 }, "look": { "x": -3.99, "y": 1.38, "z": 3.43 }, "duration": 1.8 },
        { "cam": { "x": -0.21, "y": 7.57, "z": 12.78 }, "look": { "x": -0.06, "y": 0.76, "z": 4.69 }, "duration": 2.79 },
        { "cam": { "x": 13.24, "y": 8.66, "z": 9.47 }, "look": { "x": 7.18, "y": 0.64, "z": 2.32 }, "duration": 3.44 },
        { "cam": { "x": 14.06, "y": 4.36, "z": -7.08 }, "look": { "x": 8.44, "y": 1.02, "z": -4.55 }, "duration": 2.32 },
        { "cam": { "x": 4.88, "y": 6.03, "z": -13.90 }, "look": { "x": 2.91, "y": 2.44, "z": -8.65 }, "duration": 2.63 },
        { "cam": { "x": -8.20, "y": 6.26, "z": -13.89 }, "look": { "x": -6.53, "y": 1.90, "z": -7.67 }, "duration": 2.02 },
        { "cam": { "x": -15.30, "y": 4.45, "z": -6.97 }, "look": { "x": -10.39, "y": 1.63, "z": -4.12 }, "duration": 4.0 },
        { "cam": { "x": -9.03, "y": 5.46, "z": 12.94 }, "look": { "x": -6.64, "y": 1.74, "z": 7.03 }, "duration": 3.0 },
        { "cam": { "x": 0.29, "y": 3.63, "z": 11.16 }, "look": { "x": 0.32, "y": 3.21, "z": 9.72 }, "duration": 3.0 },
        { "cam": { "x": 0.29, "y": 6.44, "z": 23.41 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 2.0 }
    ],
    // 【風格二：勇者無畏 - 藍方後排低角度平行衝刺切入】[cite: 4]
    [
        { "cam": { "x": -3.58, "y": 1.97, "z": 3.88 }, "look": { "x": -4.43, "y": 1.53, "z": 2.94 }, "duration": 2.28 },
        { "cam": { "x": -2.17, "y": 2.69, "z": 5.43 }, "look": { "x": -4.43, "y": 1.53, "z": 2.94 }, "duration": 4.65 },
        { "cam": { "x": 0.70, "y": 4.18, "z": 8.61 }, "look": { "x": -4.43, "y": 1.53, "z": 2.94 }, "duration": 2.99 },
        { "cam": { "x": 2.55, "y": 5.13, "z": 10.66 }, "look": { "x": -4.43, "y": 1.53, "z": 2.94 }, "duration": 9.18 },
        { "cam": { "x": -2.93, "y": 2.35, "z": 4.15 }, "look": { "x": -2.91, "y": 2.35, "z": 4.14 }, "duration": 5.89 },
        { "cam": { "x": 1.56, "y": 2.86, "z": 7.70 }, "look": { "x": 2.50, "y": 2.21, "z": 6.39 }, "duration": 2.0 }
    ],
    // 【風格三：大限臨頭 - 紅方Boss混沌視角高空俯瞰拉近】[cite: 4]
    [
        { "cam": { "x": 2.28, "y": 5.66, "z": 8.85 }, "look": { "x": 4.82, "y": -1.46, "z": -0.43 }, "duration": 1.87 },
        { "cam": { "x": 2.75, "y": 4.34, "z": 7.13 }, "look": { "x": 4.82, "y": -1.46, "z": -0.43 }, "duration": 2.42 },
        { "cam": { "x": 3.33, "y": 3.81, "z": 9.88 }, "look": { "x": 4.34, "y": -1.63, "z": -0.05 }, "duration": 4.03 },
        { "cam": { "x": 1.83, "y": 2.38, "z": 5.57 }, "look": { "x": 5.35, "y": -0.10, "z": 0.30 }, "duration": 1.42 },
        { "cam": { "x": 1.26, "y": 1.48, "z": 6.88 }, "look": { "x": 4.55, "y": -0.34, "z": -0.12 }, "duration": 5.43 },
        { "cam": { "x": 5.73, "y": 3.80, "z": 10.91 }, "look": { "x": 1.47, "y": -0.10, "z": 1.11 }, "duration": 3.54 },
        { "cam": { "x": 6.76, "y": 4.58, "z": 14.91 }, "look": { "x": 0.97, "y": -0.71, "z": 1.57 }, "duration": 6.29 },
        { "cam": { "x": -0.13, "y": 7.45, "z": 15.12 }, "look": { "x": 0.18, "y": -0.41, "z": 1.80 }, "duration": 2.0 }
    ],
    // 【風格四：修羅戰場 - 中央中線橫向平移切入】[cite: 4]
    [
        { "cam": { "x": -0.03, "y": 2.73, "z": 3.47 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 2.0 },
        { "cam": { "x": -0.13, "y": 6.94, "z": 23 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 10.0 },
        { "cam": { "x": -0.13, "y": 6.94, "z": 19 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 2.0 },
        { "cam": { "x": 1.62, "y": 3.73, "z": 7.41 }, "look": { "x": -2.45, "y": 0.85, "z": 1.44 }, "duration": 4.0 },
        { "cam": { "x": 2.63, "y": 7.09, "z": 10.74 }, "look": { "x": 0.03, "y": 0.10, "z": 0.12 }, "duration": 4.0 },
        { "cam": { "x": -0.07, "y": 4.57, "z": 7.93 }, "look": { "x": 3.26, "y": 0.61, "z": 1.59 }, "duration": 3.0 },
        { "cam": { "x": 1.93, "y": 3.41, "z": 7.57 }, "look": { "x": 4.70, "y": 1.20, "z": 2.32 }, "duration": 2.0 }
    ],
    // 【風格五：神之視角 - 全戰場法陣九十度垂直俯瞰大旋轉】[cite: 4]
    [
        { "cam": { "x": -0.06, "y": 8.73, "z": 8.53 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 2.25 },
        { "cam": { "x": -9.96, "y": 9.01, "z": 9.76 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 1.74 },
        { "cam": { "x": -16.15, "y": 9.32, "z": 5.20 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 3.97 },
        { "cam": { "x": -11.15, "y": 10.78, "z": -11.59 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 4.65 },
        { "cam": { "x": 9.41, "y": 11.43, "z": -12.48 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 2.35 },
        { "cam": { "x": 15.38, "y": 9.13, "z": -4.28 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 4.42 },
        { "cam": { "x": 10.33, "y": 5.31, "z": 14.26 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 2.46 },
        { "cam": { "x": -0.05, "y": 7.06, "z": 16.98 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 2.16 },
        { "cam": { "x": 0.23, "y": 14.62, "z": 11.16 }, "look": { "x": 0.0, "y": 0.0, "z": 0.0 }, "duration": 2.0 }
    ]
];

const ATTACK_TARGET_START_SHOT = {
    cam: { x: -6.469059710936422, y: 7.812740744085844, z: -0.11537190363204315 },
    look: { x: 1.8043431851500995, y: 2.5369280898875877, z: -0.13799310198200487 },
    duration: 0.6,
};

const ATTACK_TARGET_CAMERA_SEQUENCE = [
    { cam: { x: -6.469059710936422, y: 7.812740744085844, z: -0.11537190363204315 }, look: { x: 1.8043431851500995, y: 2.5369280898875877, z: -0.13799310198200487 }, duration: 3.49 },
    { cam: { x: -4.597474371427551, y: 6.619226804790205, z: -0.12065767823407123 }, look: { x: 1.804343224432218, y: 2.5369281454747976, z: -0.13799314657130043 }, duration: 1.64 },
    { cam: { x: -5.110026728192819, y: 5.710672560350875, z: -0.08547293233227868 }, look: { x: 1.6726356703543028, y: 2.29835885224288, z: -0.1038396893585865 }, duration: 2.08 },
    { cam: { x: -5.473184931042174, y: 4.811932922415195, z: 0.8117694218565602 }, look: { x: 1.6352512183466157, y: 2.198882391965757, z: 0.27247930665786246 }, duration: 4.24 },
    { cam: { x: -4.115749294822334, y: 3.848003942403712, z: 2.9373707220281 }, look: { x: 1.808729875308442, y: 2.028153313982025, z: 0.9459377694255916 }, duration: 2.25 },
    { cam: { x: -3.7153560275570467, y: 3.4581821949081064, z: 4.255767536272838 }, look: { x: 2.021580872814145, y: 1.8936363190010042, z: 1.6068307391535157 }, duration: 1.77 },
    { cam: { x: -3.2194307314547292, y: 3.32861905246991, z: 5.256036413008125 }, look: { x: 2.3372274128243036, y: 1.8712392932100497, z: 2.193895094141771 }, duration: 6.06 },
    { cam: { x: -0.6997177428252446, y: 3.23814183918456, z: 8.169815075297857 }, look: { x: 3.505477026843546, y: 1.7592955865680668, z: 3.4257170933771808 }, duration: 2.48 },
    { cam: { x: 0.6622395104385008, y: 3.0705392705237036, z: 7.395605259245593 }, look: { x: 3.828255883918586, y: 1.9262362307646053, z: 3.648652500530533 }, duration: 2 },
];

function mirrorCameraShot(shot) {
    return {
        cam: { ...shot.cam, x: -shot.cam.x },
        look: { ...shot.look, x: -shot.look.x },
        duration: shot.duration,
    };
}

function mirrorCameraSequence(sequence) {
    return sequence.map(mirrorCameraShot);
}

export class BattleRenderer3D {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);

        this.BATTLE_LAYOUT = {
            totalRows: 8,
            cols: 5,
            slotCount: 40,
            blueSlots: 20,
            redSlotsStart: 21,
            colSpacing: 2.0,
            rowSpacing: 2.2,
            frontGap: 1.8
        };

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x07070c);
        this.scene.fog = new THREE.FogExp2(0x07070c, 0.04);

        this.camera = new THREE.PerspectiveCamera(45, this.canvas.width / this.canvas.height, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
        this.renderer.setSize(this.canvas.width, this.canvas.height);

        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.08;
        this.controlsLockedByUI = false;

        // 🌟 滑鼠按鍵映射分配：左鍵旋轉、中鍵縮放、右鍵平移[cite: 4]
        this.controls.mouseButtons = {
            LEFT: THREE.MOUSE.ROTATE,
            MIDDLE: THREE.MOUSE.DOLLY, 
            RIGHT: THREE.MOUSE.PAN   
        };

        this.camera.position.set(-15, 10, 14);
        this.controls.target.set(0, 0, 0);

        this.scene.add(new THREE.AmbientLight(0xffffff, 1.4));

        this.gridHelper = new THREE.GridHelper(18, 18, 0x30363d, 0x21262d);
        this.gridHelper.position.y = 0;
        this.scene.add(this.gridHelper);
        this.battleGroundMesh = null;

        this.raycaster = new THREE.Raycaster();
        this.mouse3D = new THREE.Vector2();

        this.gridGroup = new THREE.Group();
        this.scene.add(this.gridGroup);

        this.build3DPositionGridObjects();

        this.petRenderer = new PetRenderer();
        this.flashes = [];
        this.characterMoveImages = [];
        for (let i = 0; i < 10; i++) {
            this.characterMoveImages[i] = new Image();
            this.characterMoveImages[i].src = CHARACTER_MOVE_URLS[i];
        }

        this.unitSpritesMap = new Map();
        
        // 核心運鏡狀態
        this.cameraTimeline = { isPlaying: false, shots: [], currentSegment: 0, progress: 0, onComplete: null };
        this.hoveredUnitId = null;
        this.hoveredSlotKey = null;
        this.groupMagicPreviewSlots = new Set();
        this.groupMagicPreviewAnchor = null;
        this.groupMagicPreviewHitCount = 0;
        this.groupMagicPreviewSnapped = false;
        this.groupSlotPreviewMode = 'enemy';
        this._touchAimingGroupMagic = false;
        this._battleGroundPlane = null;
        this._groundHitTarget = new THREE.Vector3();

        this.entranceInitializedTime = Date.now();
        this.internalClock = new THREE.Clock();

        // 🌟 核心標記：記錄玩家在本回合是否有手動微調過角度[cite: 4]
        this.hasUserManipulatedCamera = false;
        this.gamePhase = 'intro';

        // 🌟 萬能拍檔建立：「動態記憶體畫布」與 2D 特效實例化
        this.effectCanvas = document.createElement('canvas');
        this.effectCanvas.width = this.canvas.width;
        this.effectCanvas.height = this.canvas.height;
        this.effectCtx = this.effectCanvas.getContext('2d');
        this.attackEffects = new AttackEffects(this.effectCtx, this.effectCanvas);
        this.weaponHitFx = new WeaponHitEffects(this.effectCtx, this.effectCanvas);
        this.counterGathers = [];
        this.counterStrikeHits = [];
        this.speechBubbles = [];
        this._counterTintAlpha = 0;

        // 🌟 萬能拍檔終極修正：確保 2D 特效層 100% 完美覆蓋喺 3D 畫布正上方
this.overlayCanvas = document.createElement('canvas');
this.overlayCanvas.width = this.canvas.width;   // 精確對齊 3D 畫布寬度
this.overlayCanvas.height = this.canvas.height; // 精確對齊 3D 畫布高度[cite: 8]

// 透過最高權限的的 CSS Style，強行將 2D 畫布壓在 3D Canvas 正上方
this.overlayCanvas.style.position = 'absolute';
this.overlayCanvas.style.left = this.canvas.offsetLeft + 'px';
this.overlayCanvas.style.top = this.canvas.offsetTop + 'px';
this.overlayCanvas.style.width = this.canvas.offsetWidth + 'px';
this.overlayCanvas.style.height = this.canvas.offsetHeight + 'px';
this.overlayCanvas.style.zIndex = '99999';       // 確保層級最高，絕對不會被 3D Fog 或模型遮擋！
this.overlayCanvas.style.pointerEvents = 'none';
this.overlayCanvas.style.background = 'transparent';

// 插入到 3D Canvas 的同級節點環境中
this.canvas.parentNode.appendChild(this.overlayCanvas); //[cite: 8]
this.overlayCtx = this.overlayCanvas.getContext('2d', { alpha: true });

        this.skillFx = new SkillParticleEngine(this.effectCtx, this.canvas.width, this.canvas.height);
        this.skillFxV2 = new V2SkillParticleEngine(this.effectCtx, this.canvas.width, this.canvas.height);
        this.skillFx.drawBattleFloor = false;

        // 註冊滑鼠/觸控微調事件與監聽[cite: 4]
        this.setupTouchStopListener();
    }

    _pullBackShot(shot, distance = CAMERA_PULLBACK_DISTANCE, height = CAMERA_PULLBACK_HEIGHT) {
        const dx = shot.cam.x - shot.look.x;
        const dz = shot.cam.z - shot.look.z;
        const len = Math.hypot(dx, dz) || 1;
        const scale = (len + distance) / len;
        return {
            cam: {
                x: shot.look.x + dx * scale,
                y: Math.max(2.4, shot.cam.y + height),
                z: shot.look.z + dz * scale,
            },
            look: { ...shot.look },
            duration: shot.duration,
        };
    }

    _buildPulledBackSequence(sequence, distance = CAMERA_PULLBACK_DISTANCE, height = CAMERA_PULLBACK_HEIGHT) {
        return JSON.parse(JSON.stringify(sequence || [])).map(shot => this._pullBackShot(shot, distance, height));
    }

    _prependTransitionShot(sequence, duration = CAMERA_SMOOTH_TRANSITION_SEC) {
        if (!sequence || sequence.length === 0) return sequence;
        const currentShot = {
            cam: { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z },
            look: { x: this.controls.target.x, y: this.controls.target.y, z: this.controls.target.z },
            duration,
        };
        return [currentShot, ...sequence];
    }

    _smoothStep(t) {
        return t * t * (3 - 2 * t);
    }

    _resolveHeroLeftEndAngle(units = null, center = { x: 0, z: 0 }) {
        const alive = (units || []).filter(u => u?.alive);
        const hero = alive.find(u => u.id === 'player-main')
            || alive.find(u => u.side === 'blue' && u.isHero)
            || alive.find(u => u.side === 'blue')
            || null;
        if (!hero) return -Math.PI / 2;
        const heroPos = hero.pos3D || this.getSlot3D(hero.slotNumber);
        if (!heroPos) return -Math.PI / 2;
        const heroAngle = Math.atan2(heroPos.z - center.z, heroPos.x - center.x);
        return heroAngle - Math.PI / 2;
    }

    _buildEntryOrbitSequence(units = null, totalDurationSec = 20, segments = 24, clockwise = false) {
        const overview = this.computeBattleOverviewShot(units || []);
        const center = overview.look;
        // 全域固定半徑/高度，確保各情境抽到同模板時距離一致
        const radius = ENTRY_ORBIT_FIXED_RADIUS;
        const y = ENTRY_ORBIT_FIXED_HEIGHT;
        const fullTurn = Math.PI * 2;
        const stepCount = Math.max(16, segments);
        const endAngle = this._resolveHeroLeftEndAngle(units, center);
        const dir = clockwise ? -1 : 1;
        const startAngle = endAngle - dir * fullTurn; // 強制完整一圈並落在主角左側構圖
        const shotDuration = totalDurationSec / stepCount;
        const shots = [];
        for (let i = 0; i <= stepCount; i++) {
            const t = i / stepCount;
            const easedT = this._smoothStep(t);
            const angle = startAngle + dir * fullTurn * easedT;
            shots.push({
                cam: {
                    x: center.x + Math.cos(angle) * radius,
                    y,
                    z: center.z + Math.sin(angle) * radius,
                },
                // 鎖定戰場中心，確保沿圓周完整環繞
                look: { x: center.x, y: center.y, z: center.z },
                duration: shotDuration,
            });
        }
        return shots;
    }

    _buildDecisionArcSequence(units = null, totalDurationSec = 2.2, segments = 5) {
        const overview = this.computeBattleOverviewShot(units || []);
        const center = overview.look;
        const currentRadius = Math.hypot(this.camera.position.x - center.x, this.camera.position.z - center.z);
        const baseRadius = Math.hypot(overview.cam.x - center.x, overview.cam.z - center.z);
        const radius = Math.max(11.5, currentRadius || baseRadius) + CAMERA_PULLBACK_DISTANCE;
        const y = Math.max(6.5, Math.min(12, overview.cam.y + CAMERA_PULLBACK_HEIGHT));
        const startAngle = Math.atan2(this.camera.position.z - center.z, this.camera.position.x - center.x);
        const arc = Math.PI * 0.95;
        const shotDuration = totalDurationSec / segments;
        const shots = [];
        for (let i = 0; i <= segments; i++) {
            const angle = startAngle + (arc * i) / segments;
            shots.push({
                cam: {
                    x: center.x + Math.cos(angle) * radius,
                    y,
                    z: center.z + Math.sin(angle) * radius,
                },
                look: { x: center.x, y: center.y, z: center.z },
                duration: shotDuration,
            });
        }
        return shots;
    }

    _pickCameraPool(poolList = []) {
        if (!Array.isArray(poolList) || poolList.length === 0) return null;
        return poolList[Math.floor(Math.random() * poolList.length)];
    }

    _resolveCameraShotIndex(setting) {
        if (setting === 'shot1') return 0;
        if (setting === 'shot2') return 1;
        if (setting === 'shot3') return 2;
        return null;
    }

    _getOpeningEntrancePool() {
        const idx = this._resolveCameraShotIndex(window.PlayerSettings?.opening_camera);
        if (idx != null && BATTLE_ENTRANCE_POOLS[idx]) {
            return JSON.parse(JSON.stringify(BATTLE_ENTRANCE_POOLS[idx]));
        }
        const randomIndex = Math.floor(Math.random() * BATTLE_ENTRANCE_POOLS.length);
        return JSON.parse(JSON.stringify(BATTLE_ENTRANCE_POOLS[randomIndex]));
    }

    _buildFollowupPool() {
        return [...POST_BATTLE_FOLLOWUP_POOLS];
    }

    _buildEntryRandomPool() {
        const idx = this._resolveCameraShotIndex(window.PlayerSettings?.opening_camera);
        if (idx != null && BATTLE_ENTRANCE_POOLS[idx]) {
            return [{
                name: `開場分鏡 shot${idx + 1}`,
                kind: 'entrance_sequence',
                shots: BATTLE_ENTRANCE_POOLS[idx],
            }];
        }
        return [...ENTRY_ORBIT_TEMPLATES];
    }

    _buildBattleCinematicPool() {
        const idx = this._resolveCameraShotIndex(window.PlayerSettings?.battle_camera);
        if (idx != null && BATTLE_ATTACK_CAMERA_POOLS[idx]) {
            return [{ ...BATTLE_ATTACK_CAMERA_POOLS[idx], kind: 'attack' }];
        }
        return [...BATTLE_CINEMATIC_POOLS];
    }

    _buildSequenceFromPoolPick(pick, units = null, fallback = []) {
        if (!pick) return fallback;
        if (pick.kind === 'entry_orbit') {
            return this._buildEntryOrbitSequence(
                units,
                pick.durationSec ?? 20,
                pick.segments ?? 24,
                !!pick.clockwise,
            );
        }
        if (pick.kind === 'entrance_sequence' && Array.isArray(pick.shots)) {
            return this._buildEntranceCameraSequence(units, pick.shots);
        }
        if (pick.kind === 'decision_arc') {
            return this._buildDecisionArcSequence(units, 2.2, 5);
        }
        if (pick.kind === 'attack' && pick.shots) {
            return this._buildAttackCameraSequence(units, pick.shots);
        }
        return fallback;
    }

    // 每回合重新播放開場電影分鏡[cite: 4]
    playDefaultEntrance(units = null) {
        const entryPick = this._pickCameraPool(this._buildEntryRandomPool());
        const orbitShots = this._buildSequenceFromPoolPick(
            entryPick,
            units,
            this._buildEntryOrbitSequence(units, 20, 24, false),
        );
        console.log(`🎬 [3D渲染器] 入場環繞分鏡抽樣：pool=entry kind=${entryPick?.kind || 'fallback'} name=${entryPick?.name || '開場環繞-逆時針'}`);
        this.hasUserManipulatedCamera = false;
        this.internalClock.getDelta();
        this.playCameraSequence(this._prependTransitionShot(orbitShots), () => {
            this.playDecisionWaitCamera(units, null, CAMERA_SMOOTH_TRANSITION_SEC);
        });
    }

    resetCameraManipulationFlag() {
        this.hasUserManipulatedCamera = false;
    }

    _prepareGroundTextureCanvas(snapshotCanvas) {
        const c = document.createElement('canvas');
        c.width = snapshotCanvas.width;
        c.height = snapshotCanvas.height;
        const ctx = c.getContext('2d');
        ctx.translate(c.width / 2, c.height / 2);
        ctx.rotate(Math.PI);
        ctx.filter = 'saturate(0.82) brightness(0.95)';
        ctx.drawImage(snapshotCanvas, -c.width / 2, -c.height / 2);
        return c;
    }

    applyBattleGroundSnapshot(snapshotCanvas) {
        if (!snapshotCanvas) return;

        if (this.battleGroundMesh) {
            this.scene.remove(this.battleGroundMesh);
            if (this.battleGroundMesh.geometry) this.battleGroundMesh.geometry.dispose();
            if (this.battleGroundMesh.material) {
                if (this.battleGroundMesh.material.map) this.battleGroundMesh.material.map.dispose();
                this.battleGroundMesh.material.dispose();
            }
            this.battleGroundMesh = null;
        }

        const prepared = this._prepareGroundTextureCanvas(snapshotCanvas);
        const texture = new THREE.CanvasTexture(prepared);
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.flipY = false;
        texture.needsUpdate = true;

        const mat = new THREE.MeshBasicMaterial({
            map: texture,
            fog: false,
            color: 0xf2f6f2,
            transparent: true,
            opacity: 0.48,
            depthWrite: false,
            toneMapped: false
        });
        const geo = new THREE.PlaneGeometry(36, 36);
        this.battleGroundMesh = new THREE.Mesh(geo, mat);
        this.battleGroundMesh.rotation.x = -Math.PI / 2;
        this.battleGroundMesh.position.y = 0.01;
        this.battleGroundMesh.renderOrder = -10;
        this.scene.add(this.battleGroundMesh);

        if (this.gridHelper) {
            this.gridHelper.visible = true;
            this.gridHelper.position.y = 0.03;
        }
        if (this.scene.fog) this.scene.fog.density = 0.012;
        this.scene.background = new THREE.Color(0x07070c);
    }

    // 🆕 建立操作判定監聽：不鎖死滑鼠，一旦控制軌跡被滑鼠滑動、推中鍵或按右鍵時觸發[cite: 4]
    setupTouchStopListener() {
        const stopSequence = () => {
            if (Date.now() - this.entranceInitializedTime < 300) return;

            if (this.cameraTimeline.isPlaying) {
                this.cameraTimeline.isPlaying = false;
                this.controls.target.copy(this.controls.target);
                if (!this.controlsLockedByUI) {
                    this.controls.enabled = true;
                }
                this.controls.update();
                console.log("🎬 [3D渲染器] 玩家操作滑鼠（左/中/右鍵），鏡頭原地煞停並解鎖！");
            }

            if (this.gamePhase === 'decision' && !this.controlsLockedByUI) {
                this.hasUserManipulatedCamera = true;
            }
        };

        // 監聽 OrbitControls 的動作開始信號[cite: 4]
        this.controls.addEventListener('start', stopSequence);

        // 網頁原生 DOM 事件備用雙重防護
        this.canvas.addEventListener('mousedown', stopSequence);
        this.canvas.addEventListener('touchstart', stopSequence);
    }

    /** 同 trigger3DAttackParticle：3D 站位 → 攻擊特效 canvas 像素 */
    project3DToScreen(position3D) {
        if (!position3D) return { x: 0, y: 0 };
        const vector = new THREE.Vector3(position3D.x, (position3D.y ?? 0) + 1.0, position3D.z);
        vector.project(this.camera);
        const w = this.effectCanvas.width;
        const h = this.effectCanvas.height;
        return {
            x: (vector.x * 0.5 + 0.5) * w,
            y: (-(vector.y * 0.5) + 0.5) * h,
        };
    }

    /** 站位地面黃圈高度（y+0）→ 螢幕；唱吟圈對位用 */
    project3DGroundToScreen(position3D) {
        if (!position3D) return { x: 0, y: 0 };
        const vector = new THREE.Vector3(position3D.x, position3D.y ?? 0, position3D.z);
        vector.project(this.camera);
        const w = this.effectCanvas.width;
        const h = this.effectCanvas.height;
        return {
            x: (vector.x * 0.5 + 0.5) * w,
            y: (-(vector.y * 0.5) + 0.5) * h,
        };
    }

    /** 人物中心高度（y+0.72）→ 螢幕；鬥技原位儲氣用 */
    project3DCenterToScreen(position3D) {
        if (!position3D) return { x: 0, y: 0 };
        const vector = new THREE.Vector3(position3D.x, (position3D.y ?? 0) + 0.72, position3D.z);
        vector.project(this.camera);
        const w = this.effectCanvas.width;
        const h = this.effectCanvas.height;
        return {
            x: (vector.x * 0.5 + 0.5) * w,
            y: (-(vector.y * 0.5) + 0.5) * h,
        };
    }

    /** 頭頂高度（y+1.14）→ 螢幕；對話泡泡錨點 */
    project3DHeadTopToScreen(position3D) {
        if (!position3D) return { x: 0, y: 0 };
        const vector = new THREE.Vector3(position3D.x, (position3D.y ?? 0) + 1.14, position3D.z);
        vector.project(this.camera);
        const w = this.effectCanvas.width;
        const h = this.effectCanvas.height;
        return {
            x: (vector.x * 0.5 + 0.5) * w,
            y: (-(vector.y * 0.5) + 0.5) * h,
        };
    }

    getBattleFxScale() {
        const h = this.overlayCanvas?.height || this.canvas?.height || 600;
        return Math.max(0.5, Math.min(0.64, (h / 700) * 0.56));
    }

    // 🌟 核心新增：供外部 main.js 出手時調用的 3D 坐標投影投影及粒子觸發方法
    trigger3DAttackParticle(position3D, amount) {
        const { x, y } = this.project3DToScreen(position3D);
        if (this.attackEffects) {
            this.attackEffects.handleAttack(x, y, amount);
        }
    }

    /**
     * 武器命中特效。bow 回傳 Promise（箭到達後 resolve）。
     * 支援 resolveCaster / resolveTarget（每幀 3D→螢幕重投影，跟連擊／鏡頭對位）。
     */
    playWeaponHitFx(weaponClass, casterPos3D, targetPos3D, opts = {}) {
        if (!this.weaponHitFx) return Promise.resolve();
        const project = (pos) => this.project3DToScreen(pos);
        const resolveCaster = opts.resolveCaster
            || (casterPos3D ? () => casterPos3D : null);
        const resolveTarget = opts.resolveTarget
            || (targetPos3D ? () => targetPos3D : null);
        const caster3D = resolveCaster?.() || casterPos3D;
        const target3D = resolveTarget?.() || targetPos3D;
        const target = project(target3D);
        const caster = caster3D
            ? project(caster3D)
            : { x: target.x - 100, y: target.y };
        const extraTargets = (opts.extraTargets3D || []).map(t => ({
            x: project(t.pos3D).x,
            y: project(t.pos3D).y,
            amount: t.amount,
        }));
        return this.weaponHitFx.playWeaponHit(weaponClass, caster, target, {
            amount: opts.amount ?? 0,
            missed: !!opts.missed,
            extraTargets,
            resolveCaster,
            resolveTarget,
            project,
        });
    }

    trigger3DHealParticle(position3D, amount) {
        const { x, y } = this.project3DToScreen(position3D);
        if (this.attackEffects?.handleHeal) {
            this.attackEffects.handleHeal(x, y, amount);
        }
    }

    trigger3DDamageNumber(position3D, amount) {
        const { x, y } = this.project3DToScreen(position3D);
        if (this.attackEffects?.handleDamageNumber) {
            this.attackEffects.handleDamageNumber(x, y, amount);
        }
    }

    trigger3DMissParticle(position3D) {
        const { x, y } = this.project3DToScreen(position3D);
        if (this.attackEffects) {
            this.attackEffects.handleMiss(x, y);
        }
    }

    trigger3DDodgeGhost(position3D) {
        const { x, y } = this.project3DToScreen(position3D);
        if (this.attackEffects?.handleDodgeGhost) {
            this.attackEffects.handleDodgeGhost(x, y);
        }
    }

    trigger3DLabelText(position3D, text, color = '#FFB300', fontSize = 36) {
        const pos = { ...position3D, y: (position3D?.y ?? 0) + 1.2 };
        const { x, y } = this.project3DToScreen(pos);
        if (this.attackEffects?.handleLabelText) {
            this.attackEffects.handleLabelText(x, y, text, { color, fontSize });
        }
    }

    trigger3DCritAttack(position3D, amount) {
        const { x, y } = this.project3DToScreen(position3D);
        if (this.attackEffects?.handleCritAttack) {
            this.attackEffects.handleCritAttack(x, y, amount);
        }
    }

    syncOverlayLayout() {
        if (!this.overlayCanvas || !this.canvas) return;
        const w = this.canvas.width;
        const h = this.canvas.height;
        if (this.effectCanvas.width !== w || this.effectCanvas.height !== h) {
            this.effectCanvas.width = w;
            this.effectCanvas.height = h;
            this.overlayCanvas.width = w;
            this.overlayCanvas.height = h;
            if (this.attackEffects) {
                this.attackEffects.canvas = this.effectCanvas;
                this.attackEffects.ctx = this.effectCtx;
            }
            if (this.weaponHitFx) {
                this.weaponHitFx.canvas = this.effectCanvas;
                this.weaponHitFx.ctx = this.effectCtx;
            }
        }
        this.overlayCanvas.style.left = `${this.canvas.offsetLeft}px`;
        this.overlayCanvas.style.top = `${this.canvas.offsetTop}px`;
        this.overlayCanvas.style.width = `${this.canvas.offsetWidth}px`;
        this.overlayCanvas.style.height = `${this.canvas.offsetHeight}px`;
    }

    _speechBubbleAnchorFrom3D(position3D) {
        const headTop = this.project3DHeadTopToScreen(position3D);
        return { x: headTop.x, y: headTop.y - 22 };
    }

    showUnitSpeechBubble(position3D, text, durationMs = 800) {
        this.syncOverlayLayout();
        const anchor = this._speechBubbleAnchorFrom3D(position3D);
        const bubble = new SpeechBubbleFX(anchor.x, anchor.y, text, durationMs);
        this.speechBubbles.push(bubble);
        return new Promise(resolve => setTimeout(resolve, durationMs));
    }

    /** 跟隨單位頭頂（戰鬥聊天用） */
    showUnitTrackedSpeechBubble(unit, text, durationMs = 4000) {
        if (!unit) return Promise.resolve();
        this.syncOverlayLayout();
        const resolvePos = () => {
            const pos = unit.pos3D || this.getSlot3D(unit.slotNumber);
            return pos ? this._speechBubbleAnchorFrom3D(pos) : null;
        };
        const init = resolvePos() || { x: 0, y: 0 };
        const bubble = new SpeechBubbleFX(init.x, init.y, text, durationMs, { resolvePos });
        this.speechBubbles.push(bubble);
        return new Promise(resolve => setTimeout(resolve, durationMs));
    }

    playCounterGatherEffect(position3D, options = {}) {
        const ground = this.project3DGroundToScreen(position3D);
        const fx = this.getBattleFxScale();
        const gather = new CounterGatherFX(ground.x, ground.y, fx, options);
        this.counterGathers.push(gather);
        const waitMs = Math.ceil(gather.duration * (options.durationMult ?? 1) / getBattlePlaybackSpeed());
        return new Promise(resolve => setTimeout(resolve, Math.max(1, waitMs)));
    }

    playCounterStrikeHit(position3D, options = {}) {
        const center = this.project3DCenterToScreen(position3D);
        const fx = this.getBattleFxScale();
        const hit = new CounterStrikeHitFX(center.x, center.y, fx, options);
        this.counterStrikeHits.push(hit);
        return new Promise(resolve => setTimeout(resolve, Math.max(1, hit.duration / getBattlePlaybackSpeed())));
    }

    trigger3DCounterTint() {
        this._counterTintAlpha = 0.22;
    }

    triggerLootDrop(from3D, to3D, itemId) {
        const from = this.project3DToScreen(from3D);
        const to = this.project3DToScreen(to3D);
        if (this.attackEffects && typeof this.attackEffects.playLootDrop === 'function') {
            return this.attackEffects.playLootDrop(from.x, from.y, to.x, to.y, itemId);
        }
        return Promise.resolve();
    }

    /** 播放魔力寶貝技能粒子（方案 B）；ml_v2_* / ml_item_* / capture_* 用 V2 引擎 */
    playSkillEffect(effectId, targetPos3D, casterPos3D = null, fxOpts = {}) {
        return new Promise(resolve => {
            if (!effectId) {
                resolve();
                return;
            }
            const engine = (
                effectId.startsWith('ml_v2_')
                || effectId.startsWith('ml_item_')
                || effectId.startsWith('capture_')
                || effectId === 'ml_heal_all'
            )
                ? this.skillFxV2 : this.skillFx;
            if (!engine) {
                resolve();
                return;
            }
            const resolveTarget = fxOpts.resolveTarget || (() => targetPos3D);
            const resolveCaster = fxOpts.resolveCaster || (() => casterPos3D);
            const useGroundTarget = !!fxOpts.projectGround
                || (typeof effectId === 'string' && effectId.startsWith('capture_'));
            const projectTargetPos = useGroundTarget
                ? (pos) => this.project3DGroundToScreen(pos)
                : (pos) => this.project3DToScreen(pos);
            const targetScreen = projectTargetPos(resolveTarget());
            const caster3D = resolveCaster();
            const casterScreen = caster3D ? this.project3DToScreen(caster3D) : null;
            const useCasterCenter = !!fxOpts.gatherOnly;
            const projectCasterPos = useCasterCenter
                ? (pos) => this.project3DCenterToScreen(pos)
                : (pos) => this.project3DGroundToScreen(pos);
            const casterAnchorScreen = caster3D ? projectCasterPos(caster3D) : null;
            const fxScale = fxOpts.fxScale ?? this.getBattleFxScale();
            const finished = () => resolve();
            const ok = engine.play(effectId, targetScreen.x, targetScreen.y, finished, {
                drawBattleFloor: false,
                battleDriven: true,
                groundY: targetScreen.y,
                targetX: targetScreen.x,
                casterX: casterAnchorScreen?.x ?? casterScreen?.x ?? targetScreen.x,
                casterY: casterScreen?.y ?? targetScreen.y,
                casterGroundY: casterAnchorScreen?.y ?? casterScreen?.y ?? targetScreen.y,
                skipTechCharge: !!fxOpts.skipTechCharge,
                strikeOnly: !!fxOpts.strikeOnly,
                gatherOnly: !!fxOpts.gatherOnly,
                rangedRelease: !!fxOpts.rangedRelease,
                magicChantOnly: !!fxOpts.magicChantOnly,
                magicImpactOnly: !!fxOpts.magicImpactOnly,
                multiImpactAnchors: fxOpts.multiImpactAnchors,
                fxScale,
                level: fxOpts.level ?? 1,
                hitCount: fxOpts.hitCount,
                advantage: !!fxOpts.advantage,
                onStrike: fxOpts.onStrike,
                battleAnchor: {
                    target: resolveTarget,
                    caster: resolveCaster,
                    project: projectTargetPos,
                    projectGround: (pos) => this.project3DGroundToScreen(pos),
                    projectCenter: (pos) => this.project3DCenterToScreen(pos),
                    casterProject: projectCasterPos,
                },
            });
            if (fxOpts.fireAndForget) {
                resolve();
            } else if (!ok) {
                finished();
            }
        });
    }

    stopSkillEffect() {
        if (this.skillFx) this.skillFx.stop();
        if (this.skillFxV2) this.skillFxV2.stop();
        if (this.overlayCtx) {
            this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
        }
    }

    /** 攻擊回合分鏡：套用指定模板，並偏移至當前戰場中心 */
    _buildAttackCameraSequence(units, template = BATTLE_ATTACK_CAMERA_SEQUENCE_BASE) {
        const overview = this.computeBattleOverviewShot(units || []);
        const ox = overview.look.x;
        const oy = overview.look.y;
        const oz = overview.look.z;
        return JSON.parse(JSON.stringify(template)).map(shot => ({
            cam: {
                x: shot.cam.x + ox,
                y: shot.cam.y,
                z: shot.cam.z + oz,
            },
            look: {
                x: shot.look.x + ox,
                y: shot.look.y + oy,
                z: shot.look.z + oz,
            },
            duration: shot.duration,
        }));
    }

    _buildEntranceCameraSequence(units, templateShots = []) {
        const overview = this.computeBattleOverviewShot(units || []);
        const ox = overview.look.x;
        const oy = overview.look.y;
        const oz = overview.look.z;
        return JSON.parse(JSON.stringify(templateShots || [])).map(shot => ({
            cam: {
                x: shot.cam.x + ox,
                y: shot.cam.y,
                z: shot.cam.z + oz,
            },
            look: {
                x: shot.look.x + ox,
                y: shot.look.y + oy,
                z: shot.look.z + oz,
            },
            duration: shot.duration,
        }));
    }

    playDecisionWaitCamera(units = null, onComplete = null, transitionSec = CAMERA_SMOOTH_TRANSITION_SEC) {
        const followupPick = this._pickCameraPool(this._buildFollowupPool());
        const arcSequence = this._buildSequenceFromPoolPick(
            followupPick,
            units,
            this._buildDecisionArcSequence(units, 2.2, 5),
        );
        console.log(`🎬 [3D渲染器] 後續分鏡抽樣：pool=followup kind=${followupPick?.kind || 'fallback'} name=${followupPick?.name || '等待弧線'}`);
        this.internalClock.getDelta();
        this.playCameraSequence(this._prependTransitionShot(arcSequence, transitionSec), onComplete);
    }

    playRealAttackCamera(units = null, onComplete = null, _strikeContext = null) {
        const pick = this._pickCameraPool(this._buildBattleCinematicPool());
        const attackSequence = this._buildSequenceFromPoolPick(
            pick,
            units,
            this._buildAttackCameraSequence(units, BATTLE_ATTACK_CAMERA_SEQUENCE_BASE),
        );
        const currentShot = {
            cam: { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z },
            look: { x: this.controls.target.x, y: this.controls.target.y, z: this.controls.target.z },
            duration: 0.1,
        };
        const cinematicSequence = [currentShot, ...attackSequence];
        console.log(`⚔️ [3D渲染器] 戰鬥分鏡抽樣：pool=battle kind=${pick?.kind || 'fallback'} name=${pick?.name || '玩家原版'}`);
        this.internalClock.getDelta();
        this.playCameraSequence(cinematicSequence, onComplete);
    }

    /** 儲氣／唱吟：立即停止運鏡並定格於攻擊分鏡首格 */
    snapBattleChargeCamera(units = null) {
        this.cameraTimeline.isPlaying = false;
        this.cameraTimeline.currentSegment = 0;
        this.cameraTimeline.progress = 0;
        this.cameraTimeline.onComplete = null;
        const firstShot = this._buildAttackCameraSequence(units)[0];
        if (firstShot) {
            this.camera.position.set(firstShot.cam.x, firstShot.cam.y, firstShot.cam.z);
            this.controls.target.set(firstShot.look.x, firstShot.look.y, firstShot.look.z);
        } else {
            const overview = this.computeBattleOverviewShot(units || []);
            this.camera.position.set(overview.cam.x, overview.cam.y, overview.cam.z);
            this.controls.target.set(overview.look.x, overview.look.y, overview.look.z);
        }
        this.camera.lookAt(this.controls.target);
        if (!this.controlsLockedByUI) {
            this.controls.enabled = true;
        }
    }

    getSideFromSlot(slotNumber) {
        return slotNumber <= this.BATTLE_LAYOUT.blueSlots ? 'blue' : 'red';
    }

    getCol(slotNumber) {
        return (slotNumber - 1) % this.BATTLE_LAYOUT.cols;
    }

    getRawTeamRow(slotNumber) {
        const blueSlot = this.getBlueEquivalentSlot(slotNumber);
        return Math.floor((blueSlot - 1) / this.BATTLE_LAYOUT.cols);
    }

    getTeamRow(slotNumber) {
        const maxRow = this.BATTLE_LAYOUT.blueSlots / this.BATTLE_LAYOUT.cols - 1;
        return maxRow - this.getRawTeamRow(slotNumber);
    }

    getBlueEquivalentSlot(slotNumber) {
        return slotNumber <= this.BATTLE_LAYOUT.blueSlots
            ? slotNumber
            : slotNumber - this.BATTLE_LAYOUT.blueSlots;
    }

    getMirrorSlotNumber(blueSlotNumber) {
        return blueSlotNumber + this.BATTLE_LAYOUT.blueSlots;
    }

    getSlot3D(slotNumber) {
        const { colSpacing, rowSpacing, frontGap } = this.BATTLE_LAYOUT;
        const blueSlot = this.getBlueEquivalentSlot(slotNumber);
        const idx = blueSlot - 1;
        const col = idx % this.BATTLE_LAYOUT.cols;
        const side = slotNumber <= this.BATTLE_LAYOUT.blueSlots ? 'blue' : 'red';
        const z = (col - 2) * colSpacing;
        const depthRow = this.getTeamRow(slotNumber);
        const depth = frontGap + depthRow * rowSpacing;
        const x = side === 'blue' ? -depth : depth;
        return { x, y: 0, z, side };
    }

    /** 戰場方格外緣（槽心 ± 半格）— 打飛桌球反彈邊界 */
    getBattleGridBounceBounds() {
        const { colSpacing, rowSpacing, frontGap, cols, blueSlots } = this.BATTLE_LAYOUT;
        const maxDepthRow = blueSlots / cols - 1;
        const maxDepth = frontGap + maxDepthRow * rowSpacing;
        const maxColOffset = 2 * colSpacing;
        return {
            minX: -(maxDepth + rowSpacing * 0.5),
            maxX: maxDepth + rowSpacing * 0.5,
            minZ: -(maxColOffset + colSpacing * 0.5),
            maxZ: maxColOffset + colSpacing * 0.5,
        };
    }

    getOffScreen3D(slotNumber, offset = 12) {
        const home = this.getSlot3D(slotNumber);
        return {
            x: home.x + (home.side === 'blue' ? -offset : offset),
            y: home.y,
            z: home.z
        };
    }

    setControlsLocked(locked) {
        this.controlsLockedByUI = locked;
        this.controls.enabled = !locked; // 動態分鏡時允許控制器的滑鼠與滾輪信報輸入[cite: 4]
    }

    _setMouseNDC(mousePos) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse3D.x = (mousePos.x / rect.width) * 2 - 1;
        this.mouse3D.y = -(mousePos.y / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.mouse3D, this.camera);
    }

    build3DPositionGridObjects() {
        const size = 128;

        const canvasBlue = document.createElement('canvas');
        canvasBlue.width = size;
        canvasBlue.height = size;
        const ctxB = canvasBlue.getContext('2d');
        ctxB.strokeStyle = '#ffd700';
        ctxB.lineWidth = 6;
        ctxB.setLineDash([8, 8]);
        ctxB.beginPath();
        ctxB.arc(size / 2, size / 2, size / 2 - 8, 0, Math.PI * 2);
        ctxB.stroke();
        const textureBlue = new THREE.CanvasTexture(canvasBlue);

        const canvasRed = document.createElement('canvas');
        canvasRed.width = size;
        canvasRed.height = size;
        const ctxR = canvasRed.getContext('2d');
        ctxR.strokeStyle = '#ff3b30';
        ctxR.lineWidth = 6;
        ctxR.setLineDash([8, 8]);
        ctxR.beginPath();
        ctxR.arc(size / 2, size / 2, size / 2 - 8, 0, Math.PI * 2);
        ctxR.stroke();
        const textureRed = new THREE.CanvasTexture(canvasRed);

        const ringGeo = new THREE.PlaneGeometry(1.2, 1.2);
        const hitGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.4, 16);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });

        for (let slotNumber = 1; slotNumber <= this.BATTLE_LAYOUT.slotCount; slotNumber++) {
            const side = this.getSideFromSlot(slotNumber);
            const isRed = side === 'red';

            const ringMat = new THREE.MeshBasicMaterial({
                map: isRed ? textureRed : textureBlue,
                transparent: true,
                opacity: 0.8,
                side: THREE.DoubleSide,
                blending: THREE.AdditiveBlending
            });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.02;

            const hitbox = new THREE.Mesh(hitGeo, hitMat.clone());
            hitbox.position.y = 0.2;

            const pos3D = this.getSlot3D(slotNumber);
            ring.position.x = pos3D.x;
            ring.position.z = pos3D.z;
            hitbox.position.x = pos3D.x;
            hitbox.position.z = pos3D.z;

            ring.visible = false;
            hitbox.visible = false;

            ring.userData = { slotNumber, side, isRing: true, hitbox };
            hitbox.userData = { slotNumber, side, isSlotHitbox: true, ring };

            this.gridGroup.add(ring);
            this.gridGroup.add(hitbox);
        }
    }

    getUnitIntersects(mousePos, units, targetSide = null) {
        this._setMouseNDC(mousePos);
        const targets = [];
        const hitboxToUnit = new Map();

        units.forEach(u => {
            if (!u.alive) return;
            if (targetSide != null && u.side !== targetSide) return;
            const cache = this.unitSpritesMap.get(u.id);
            if (cache && cache.hitbox) {
                targets.push(cache.hitbox);
                hitboxToUnit.set(cache.hitbox, u);
            }
        });

        const intersects = this.raycaster.intersectObjects(targets);
        if (intersects.length > 0) return hitboxToUnit.get(intersects[0].object);
        return null;
    }

    get3DIntersectedUnit(mousePos, units, targetSide = null) {
        return this.getUnitIntersects(mousePos, units, targetSide);
    }

    get3DIntersectedSlot(mousePos) {
        this._setMouseNDC(mousePos);
        const activeHitboxes = this.gridGroup.children.filter(
            mesh => mesh.userData.isSlotHitbox && mesh.visible
        );
        const intersects = this.raycaster.intersectObjects(activeHitboxes);
        if (intersects.length > 0) {
            const hit = intersects[0].object;
            return { side: hit.userData.side, slotNumber: hit.userData.slotNumber };
        }
        return null;
    }

    /** 射線與戰場地面 (y=0) 交點，供群體魔法智能選位 */
    raycastBattleGround(mousePos) {
        this._setMouseNDC(mousePos);
        if (!this._battleGroundPlane) {
            this._battleGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        }
        const hit = this.raycaster.ray.intersectPlane(this._battleGroundPlane, this._groundHitTarget);
        if (!hit) return null;
        return { x: hit.x, y: hit.y, z: hit.z };
    }

    _resolveGroupMagicHoverAnchor(mousePos, units) {
        const isGroupHeal = this.groupSlotPreviewMode === 'ally';
        let explicitSlot = null;
        const slot = this.get3DIntersectedSlot(mousePos);
        if (isGroupHeal) {
            if (slot?.side === 'blue') {
                explicitSlot = slot.slotNumber;
            } else {
                const unit = this.get3DIntersectedUnit(mousePos, units, 'blue');
                if (unit?.alive && unit.slotNumber <= this.BATTLE_LAYOUT.blueSlots) {
                    explicitSlot = unit.slotNumber;
                }
            }
        } else if (slot?.side === 'red') {
            explicitSlot = slot.slotNumber;
        } else {
            const unit = this.get3DIntersectedUnit(mousePos, units, 'red');
            if (unit?.alive && unit.slotNumber >= this.BATTLE_LAYOUT.redSlotsStart) {
                explicitSlot = unit.slotNumber;
            }
        }

        const ground = this.raycastBattleGround(mousePos);
        const axis = resolveGroupMagicAxis(this.camera.position, this.controls.target);
        const resolveOpts = {
            explicitSlot,
            point3D: ground,
            axis,
            units,
            slotToPos3D: (s) => this.getSlot3D(s),
        };
        if (isGroupHeal) {
            const { anchorSlot, snappedToAlly } = resolveGroupHealTargetAnchor(resolveOpts);
            this.groupMagicPreviewSnapped = snappedToAlly;
            return anchorSlot;
        }
        const { anchorSlot, snappedToEnemy } = resolveGroupMagicTargetAnchor(resolveOpts);
        this.groupMagicPreviewSnapped = snappedToEnemy;
        return anchorSlot;
    }

    _drawGroupMagicPreview2D(mousePos) {
        if (!this.groupMagicPreviewAnchor || !this.effectCtx) return;

        const ctx = this.effectCtx;
        const pulse = 0.75 + Math.sin(Date.now() / 100) * 0.25;
        const slots = [...this.groupMagicPreviewSlots];
        const isGroupHeal = this.groupSlotPreviewMode === 'ally';

        for (const slotNum of slots) {
            const pos3D = this.getSlot3D(slotNum);
            const screen = this.project3DGroundToScreen(pos3D);
            const isAnchor = slotNum === this.groupMagicPreviewAnchor;
            const r = isAnchor ? 48 : 38;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            if (isGroupHeal) {
                ctx.fillStyle = isAnchor
                    ? `rgba(120, 255, 140, ${pulse * 0.35})`
                    : `rgba(80, 220, 120, ${pulse * 0.28})`;
            } else {
                ctx.fillStyle = isAnchor
                    ? `rgba(255, 220, 60, ${pulse * 0.35})`
                    : `rgba(255, 90, 40, ${pulse * 0.28})`;
            }
            ctx.beginPath();
            ctx.arc(screen.x, screen.y, r, 0, Math.PI * 2);
            ctx.fill();
            if (isGroupHeal) {
                ctx.strokeStyle = isAnchor
                    ? `rgba(180, 255, 200, ${Math.min(1, pulse + 0.15)})`
                    : `rgba(100, 240, 150, ${pulse})`;
            } else {
                ctx.strokeStyle = isAnchor
                    ? `rgba(255, 245, 120, ${Math.min(1, pulse + 0.15)})`
                    : `rgba(255, 120, 50, ${pulse})`;
            }
            ctx.lineWidth = isAnchor ? 6 : 4;
            ctx.stroke();
            if (isAnchor) {
                ctx.strokeStyle = `rgba(255, 255, 255, ${pulse * 0.85})`;
                ctx.lineWidth = 2;
                ctx.stroke();
            }
            ctx.restore();
        }

        const anchorScreen = this.project3DGroundToScreen(this.getSlot3D(this.groupMagicPreviewAnchor));
        const hits = this.groupMagicPreviewHitCount;
        const label = hits > 0
            ? `×${hits}`
            : (this.groupMagicPreviewSnapped ? (isGroupHeal ? '最近友' : '最近敵') : '×0');
        ctx.save();
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(label).width + 20;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(anchorScreen.x - tw / 2, anchorScreen.y - 58, tw, 30);
        ctx.fillStyle = hits > 0 ? (isGroupHeal ? '#a5f5a5' : '#ffeb3b') : (isGroupHeal ? '#81c784' : '#ffb74d');
        ctx.fillText(label, anchorScreen.x, anchorScreen.y - 43);
        ctx.restore();

        if (this._touchAimingGroupMagic && mousePos?.x != null) {
            const tx = mousePos.x;
            const ty = mousePos.y;
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.95)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(tx, ty, 22, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(tx - 28, ty);
            ctx.lineTo(tx + 28, ty);
            ctx.moveTo(tx, ty - 28);
            ctx.lineTo(tx, ty + 28);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.15)';
            ctx.fill();
            ctx.restore();
        }
    }

    _updateGroupMagicPreview(phase, mousePos, units) {
        this.groupMagicPreviewSlots = new Set();
        this.groupMagicPreviewAnchor = null;
        this.groupMagicPreviewHitCount = 0;

        if (phase !== 'select_skill_slot') return;

        const anchorSlot = this._resolveGroupMagicHoverAnchor(mousePos, units);
        if (!anchorSlot) return;

        const axis = resolveGroupMagicAxis(this.camera.position, this.controls.target);
        const splash = getGroupMagicSplashSlots(anchorSlot, axis);
        this.groupMagicPreviewSlots = new Set(splash);
        this.groupMagicPreviewAnchor = anchorSlot;
        this.groupMagicPreviewHitCount = this.groupSlotPreviewMode === 'ally'
            ? countGroupHealHits(anchorSlot, axis, units)
            : countGroupMagicHits(anchorSlot, axis, units);
        this.hoveredSlotKey = `${this.groupSlotPreviewMode === 'ally' ? 'blue' : 'red'}-${anchorSlot}`;
    }

    updateHoverFeedback(phase, mousePos, units, skillTargetSide = null, attackTargetSide = null) {
        this.hoveredUnitId = null;
        this.hoveredSlotKey = null;

        if (phase === 'select_target') {
            const unit = this.get3DIntersectedUnit(mousePos, units, attackTargetSide);
            if (unit) this.hoveredUnitId = unit.id;
        } else if (phase === 'select_skill_target') {
            const unit = this.get3DIntersectedUnit(mousePos, units, skillTargetSide);
            if (unit) this.hoveredUnitId = unit.id;
        } else if (phase === 'select_skill_slot') {
            this._updateGroupMagicPreview(phase, mousePos, units);
        } else if (phase === 'select_position') {
            const slot = this.get3DIntersectedSlot(mousePos);
            if (slot) this.hoveredSlotKey = `${slot.side}-${slot.slotNumber}`;
        }

        const scaleById = new Map((units || []).map((u) => [u.id, resolveUnitRenderScale(u)]));
        this.unitSpritesMap.forEach((cache, unitId) => {
            if (!cache.sprite) return;
            const hovered = (phase === 'select_target' || phase === 'select_skill_target') && unitId === this.hoveredUnitId;
            const rs = scaleById.get(unitId) ?? 1;
            const base = (hovered ? BATTLE_SPRITE_HOVER : BATTLE_SPRITE_SCALE) * rs;
            cache.sprite.scale.set(base, base, 1);
        });
    }

    playCancelMenuTransition(onTransitionComplete) {
        const currentCam = { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z };
        const currentLook = { x: this.controls.target.x, y: this.controls.target.y, z: this.controls.target.z };
        
        const selectedEntrancePool = this._getOpeningEntrancePool();
        const targetStartShot = selectedEntrancePool[0];
        const openingSetting = window.PlayerSettings?.opening_camera || 'default';
        
        console.log(`🎬 [3D渲染器] 按下取消：觸發 0.6 秒鏡頭拉回開場運鏡（opening_camera=${openingSetting}）！`);
        
        this.hasUserManipulatedCamera = false; 

        const transitionShots = [
            { "cam": currentCam, "look": currentLook, "duration": 0.6 },
            { "cam": targetStartShot.cam, "look": targetStartShot.look, "duration": 0.6 }
        ];
        
        this.internalClock.getDelta(); 
        this.playCameraSequence(transitionShots, () => {
            console.log("🎬 [3D渲染器] 0.6秒回歸完成，繼續循環播放該組開場環繞動畫！");
            this.playCameraSequence(selectedEntrancePool, onTransitionComplete);
        });
    }

    computeBattleOverviewShot(units) {
        const alive = (units || []).filter(u => u.alive);
        if (alive.length === 0) {
            return {
                cam: { x: 0, y: 12, z: 14 },
                look: { x: 0, y: 1.5, z: 0 }
            };
        }

        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        alive.forEach(u => {
            const p = u.pos3D || this.getSlot3D(u.slotNumber);
            minX = Math.min(minX, p.x);
            maxX = Math.max(maxX, p.x);
            minZ = Math.min(minZ, p.z);
            maxZ = Math.max(maxZ, p.z);
        });

        const centerX = (minX + maxX) / 2;
        const centerZ = (minZ + maxZ) / 2;
        const lookY = 1.5;
        const span = Math.max(maxX - minX, maxZ - minZ, 6) + 2 * BATTLE_VISUAL_SCALE;

        const fovRad = (this.camera.fov * Math.PI) / 180;
        const horizDist = (span / 2) / Math.tan(fovRad / 2) + 4;
        const camY = horizDist + lookY;

        return {
            cam: { x: centerX, y: camY, z: centerZ + horizDist },
            look: { x: centerX, y: lookY, z: centerZ }
        };
    }

    playFleeMenuTransition(units, onTransitionComplete) {
        const currentCam = { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z };
        const currentLook = { x: this.controls.target.x, y: this.controls.target.y, z: this.controls.target.z };
        const overview = this.computeBattleOverviewShot(units);
        const pullBackCam = {
            x: overview.cam.x,
            y: overview.cam.y + 3,
            z: overview.cam.z + 6,
        };

        console.log('💨 [3D渲染器] 按下逃跑：觸發戰鬥全景撤退分鏡！');
        this.hasUserManipulatedCamera = false;

        this.playCameraSequence([
            { cam: currentCam, look: currentLook, duration: 0.5 },
            { cam: pullBackCam, look: overview.look, duration: 0.9 },
        ], () => {
            if (onTransitionComplete) onTransitionComplete();
        });
    }

    _playTargetMenuTransition(units, sequence, logLabel, onTransitionComplete, options = {}) {
        if (this.hasUserManipulatedCamera) {
            console.log(`🎬 [3D渲染器] 玩家在此回合手動控制過鏡頭，原位鎖定不觸發${logLabel}運鏡！`);
            if (onTransitionComplete) onTransitionComplete();
            return;
        }

        const currentCam = { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z };
        const currentLook = { x: this.controls.target.x, y: this.controls.target.y, z: this.controls.target.z };
        const targetStartShot = sequence[0] || ATTACK_TARGET_START_SHOT;
        const transitionShots = [
            { cam: currentCam, look: currentLook, duration: 0.6 },
            { cam: targetStartShot.cam, look: targetStartShot.look, duration: 0.6 },
        ];

        console.log(`🎬 [3D渲染器] ${logLabel}：觸發 0.6 秒前置過渡！`);

        this.playCameraSequence(transitionShots, () => {
            if (options.quickConfirm) {
                if (onTransitionComplete) onTransitionComplete();
                return;
            }
            this.playCameraSequence(sequence, onTransitionComplete);
        });
    }

    haltMenuCameraTransition() {
        this.cameraTimeline.isPlaying = false;
        this.cameraTimeline.onComplete = null;
    }

    playAttackMenuTransition(units, onTransitionComplete, options = {}) {
        if (window.PlayerSettings?.enemy_select_camera === 'off') {
            console.log('🎬 [3D渲染器] enemy_select_camera=off：跳過選敵運鏡');
            if (onTransitionComplete) onTransitionComplete();
            return;
        }
        this._playTargetMenuTransition(
            units,
            ATTACK_TARGET_CAMERA_SEQUENCE,
            '點擊攻擊鍵',
            onTransitionComplete,
            options,
        );
    }

    playAllyMenuTransition(units, onTransitionComplete, options = {}) {
        this._playTargetMenuTransition(
            units,
            mirrorCameraSequence(ATTACK_TARGET_CAMERA_SEQUENCE),
            '選我方分鏡',
            onTransitionComplete,
            options,
        );
    }

    updatePositionGridVisibility(phase, units, availableSlots = []) {
        const isEntrancePlaying = this.cameraTimeline.isPlaying;
        const isSelectBlue = phase === 'select_position';
        const isSelectRed = phase === 'select_red_position';
        const isSelectGroupSlot = phase === 'select_skill_slot';
        const isGroupHealAim = isSelectGroupSlot && this.groupSlotPreviewMode === 'ally';

        if (!isSelectBlue && !isSelectRed && !isSelectGroupSlot && !isEntrancePlaying) {
            this.gridGroup.children.forEach(mesh => { mesh.visible = false; });
            return;
        }

        const now = Date.now();
        const pulseOpacity = 0.5 + Math.sin(now / 150) * 0.3;
        const rotationAngle = (now / 400) % (Math.PI * 2);

        const occupied = units.filter(u => u.alive).map(u => u.slotNumber);
        const allowedBlue = isSelectBlue && availableSlots.length > 0
            ? availableSlots
            : Array.from({ length: this.BATTLE_LAYOUT.blueSlots }, (_, i) => i + 1)
                .filter(n => !occupied.includes(n));

        this.gridGroup.children.forEach(mesh => {
            if (!mesh.userData.isRing && !mesh.userData.isSlotHitbox) return;

            const side = mesh.userData.side;
            const slotNumber = mesh.userData.slotNumber;
            const ring = mesh.userData.isRing ? mesh : mesh.userData.ring;
            const hitbox = mesh.userData.isSlotHitbox ? mesh : mesh.userData.hitbox;

            let shouldShow = false;
            
            if (isEntrancePlaying) {
                shouldShow = true;
            } else if (isSelectBlue && side === 'blue' && slotNumber <= this.BATTLE_LAYOUT.blueSlots) {
                shouldShow = allowedBlue.includes(slotNumber);
            } else if (isSelectRed && side === 'red' && slotNumber >= this.BATTLE_LAYOUT.redSlotsStart) {
                shouldShow = !occupied.includes(slotNumber);
            } else if (isSelectGroupSlot && side === 'red' && slotNumber >= this.BATTLE_LAYOUT.redSlotsStart
                && this.groupSlotPreviewMode === 'enemy') {
                shouldShow = true;
            } else if (isGroupHealAim && side === 'blue' && slotNumber <= this.BATTLE_LAYOUT.blueSlots) {
                shouldShow = true;
            }

            if (shouldShow) {
                const pos3D = this.getSlot3D(slotNumber);
                ring.position.x = pos3D.x;
                ring.position.z = pos3D.z;
                hitbox.position.x = pos3D.x;
                hitbox.position.z = pos3D.z;

                const slotKey = `${side}-${slotNumber}`;
                const hovered = this.hoveredSlotKey === slotKey;
                const inSplash = isSelectGroupSlot && this.groupMagicPreviewSlots?.has(slotNumber);
                const isAnchor = isSelectGroupSlot && slotNumber === this.groupMagicPreviewAnchor;

                ring.visible = true;
                const slotSelectHitbox = isSelectGroupSlot && shouldShow;
                hitbox.visible = shouldShow && (!isEntrancePlaying || slotSelectHitbox);
                if (slotSelectHitbox) {
                    hitbox.scale.set(2.4, 1, 2.4);
                } else {
                    hitbox.scale.set(1, 1, 1);
                }

                if (inSplash) {
                    const splashScale = isAnchor ? 1.58 : 1.42;
                    ring.scale.set(splashScale, splashScale, 1);
                    ring.material.opacity = isAnchor
                        ? Math.min(1, 0.88 + pulseOpacity * 0.12)
                        : Math.min(1, 0.72 + pulseOpacity * 0.2);
                } else if (isSelectGroupSlot) {
                    ring.scale.set(1, 1, 1);
                    ring.material.opacity = 0.22;
                } else {
                    ring.scale.set(1, 1, 1);
                    ring.material.opacity = hovered ? Math.min(1, pulseOpacity + 0.3) : pulseOpacity;
                }
                ring.rotation.z = rotationAngle;
            } else {
                ring.visible = false;
                hitbox.visible = false;
            }
        });
    }

    playCameraSequence(shots, onComplete = null) {
        if (!shots || shots.length < 2) return;
        this.cameraTimeline.shots = shots;
        this.cameraTimeline.currentSegment = 0;
        this.cameraTimeline.progress = 0;
        this.cameraTimeline.isPlaying = true;
        this.cameraTimeline.onComplete = onComplete;
        this.controls.enabled = !this.controlsLockedByUI; // 🌟 核心調整：分鏡動畫時不關死 controls[cite: 4]
    }

    updateCamera(delta) {
        if (!this.cameraTimeline.isPlaying) {
            if (!this.controlsLockedByUI) {
                this.controls.enabled = true;
            }
            this.controls.update();
            return;
        }

        // 🌟 核心更新：允許 OrbitControls 在背景刷新（以捕捉滑鼠平移與滾輪縮放）
        this.controls.update();

        let safeDelta = delta;
        if (safeDelta <= 0 || safeDelta > 0.1) {
            safeDelta = 1 / 60;
        }

        const tl = this.cameraTimeline;
        const startShot = tl.shots[tl.currentSegment];
        const endShot = tl.shots[tl.currentSegment + 1];
        const dur = startShot.duration > 0 ? startShot.duration : 0.1;
        
        tl.progress += safeDelta * (1 / dur);
        const t = Math.min(tl.progress, 1.0);

        this.camera.position.lerpVectors(
            new THREE.Vector3(startShot.cam.x, startShot.cam.y, startShot.cam.z),
            new THREE.Vector3(endShot.cam.x, endShot.cam.y, endShot.cam.z),
            t
        );
        this.controls.target.lerpVectors(
            new THREE.Vector3(startShot.look.x, startShot.look.y, startShot.look.z),
            new THREE.Vector3(endShot.look.x, endShot.look.y, endShot.look.z),
            t
        );
        this.camera.lookAt(this.controls.target);

        if (tl.progress >= 1.0) {
            tl.progress = 0;
            tl.currentSegment++;
            if (tl.currentSegment >= tl.shots.length - 1) {
                tl.isPlaying = false;
                if (!this.controlsLockedByUI) {
                    this.controls.enabled = true;
                }
                if (tl.onComplete) tl.onComplete();
            }
        }
    }

    getUnitForward(u) {
        if (u.moving && u.facingX != null && u.facingZ != null) {
            return { x: u.facingX, z: u.facingZ };
        }
        let x = u.side === 'blue' ? 1 : -1;
        let z = 0;
        if (u.isFleeing) x = -x;
        return { x, z };
    }

    getCameraRelativeDirection(u, charPos) {
        const { x: forwardX, z: forwardZ } = this.getUnitForward(u);

        const dx = this.camera.position.x - charPos.x;
        const dz = this.camera.position.z - charPos.z;
        const len = Math.hypot(dx, dz);
        if (len < 0.001) return BATTLE_DIR_ROWS[0];

        const toCamX = dx / len;
        const toCamZ = dz / len;
        const fwdAngle = Math.atan2(forwardZ, forwardX);
        const camAngle = Math.atan2(toCamZ, toCamX);
        let relAngle = camAngle - fwdAngle;
        while (relAngle > Math.PI) relAngle -= 2 * Math.PI;
        while (relAngle < -Math.PI) relAngle += 2 * Math.PI;

        const sector = ((Math.round(relAngle / (Math.PI / 4)) % 8) + 8) % 8;
        return BATTLE_DIR_ROWS[sector];
    }

    getPetFlip(u, charPos) {
        const { x: fx, z: fz } = this.getUnitForward(u);
        const dx = charPos.x - this.camera.position.x;
        const dz = charPos.z - this.camera.position.z;
        const len = Math.hypot(dx, dz) || 1;
        const dotRight = (fx * dz - fz * dx) / len;
        return dotRight > 0;
    }

    drawHero(targetCtx, u, sx, animType = 'IDLE') {
        const skinIdx = Math.min(Math.max(parseInt(u.skin) || 0, 0), 9);
        const img = this.characterMoveImages[skinIdx];
        if (!img || !img.complete || img.naturalWidth === 0) return;

        const isAttack = animType === 'ATTACK';
        const isFast = animType === 'RUN' || u.moving || u.isFleeing;

        let frame = 0;
        if (u.dying && u.deathFx && u.deathFx.freezeFrame != null) {
            frame = u.deathFx.freezeFrame;
        } else if (!isAttack) {
            const runMs = isFast ? 150 : 333;
            frame = Math.floor(Date.now() / runMs) % 6;
        }

        const charPos = u.pos3D || this.getSlot3D(u.slotNumber);
        const { row, flip } = this.getCameraRelativeDirection(u, charPos);

        const sx_src = frame * 128;
        const sy_src = row * 128;
        const dW = 128 * HERO_SCALE * 2.1 * BATTLE_VISUAL_SCALE;
        const dH = dW;

        targetCtx.save();
        targetCtx.globalAlpha = 1.0;
        targetCtx.translate(UNIT_ANCHOR_X + sx, UNIT_ANCHOR_Y);
        const spin = u.critSpinAngle || u.deathTiltAngle || 0;
        if (spin) targetCtx.rotate(spin);
        if (flip) targetCtx.scale(-1, 1);
        targetCtx.drawImage(img, sx_src, sy_src, 128, 128, -dW / 2, -dH, dW, dH);
        targetCtx.restore();
    }

    drawUnit(targetCanvas, targetCtx, u) {
        let sx = (u.shake > 0 && !u.critSpinAngle && !u.dying ? (Math.random() * 6 - 3) * BATTLE_VISUAL_SCALE : 0) + (u.knockback || 0);
        if (u.shake > 0 && !u.dying) u.shake--;
        if (u.evadeShift > 0) {
            sx += (u.evadeDir || 1) * u.evadeShift * BATTLE_VISUAL_SCALE;
            u.evadeShift -= 1.2;
            if (u.evadeShift < 0) u.evadeShift = 0;
        }

        targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);

        const dying = !!u.dying && u.deathFx;
        let deathAlpha = 1;
        if (dying) {
            const elapsed = Date.now() - (u.deathFx.start || Date.now());
            const t = Math.min(1, elapsed / Math.max(1, u.deathFx.duration || 1500));
            const flash = 0.42 + 0.48 * Math.abs(Math.sin(Date.now() / 90));
            deathAlpha = flash * (1 - t * 0.2);
            targetCtx.filter = 'grayscale(100%)';
        }

        targetCtx.fillStyle = u.side === 'blue' ? "rgba(33,150,243,0.35)" : "rgba(255,0,0,0.25)";
        targetCtx.beginPath();
        targetCtx.ellipse(UNIT_ANCHOR_X + sx, UNIT_ANCHOR_Y, 12 * BATTLE_VISUAL_SCALE, 4 * BATTLE_VISUAL_SCALE, 0, 0, Math.PI * 2);
        targetCtx.globalAlpha = dying ? deathAlpha * 0.55 : 1;
        targetCtx.fill();
        targetCtx.globalAlpha = dying ? deathAlpha : 1;

        if (u.isHero) {
            let animType = 'IDLE';
            if (!dying) {
                if (u.isFleeing || u.moving) {
                    animType = 'RUN';
                } else if (u.isAttacking) {
                    animType = 'ATTACK';
                }
            }
            this.drawHero(targetCtx, u, sx, animType);
        } else if (u.usePlayerModel || u.monsterKey === 'witch_mystery') {
            targetCtx.save();
            targetCtx.translate(UNIT_ANCHOR_X + sx, UNIT_ANCHOR_Y);
            const spin = u.critSpinAngle || u.deathTiltAngle || 0;
            if (spin) targetCtx.rotate(spin);
            let animType = 'IDLE';
            if (!dying) {
                if (u.moving || u.isFleeing) animType = 'RUN';
                else if (u.isAttacking) animType = 'ATTACK';
            }
            const charPos = u.pos3D || this.getSlot3D(u.slotNumber);
            const petFlip = this.getPetFlip(u, charPos);
            ensureWitchSprites(u.playerModelTint || 'cyan');
            if (!drawWitchAnim(targetCtx, animType, PET_DRAW_SCALE, petFlip)) {
                targetCtx.fillStyle = '#485868';
                targetCtx.fillRect(-40, -100, 80, 100);
            }
            targetCtx.restore();
        } else {
            targetCtx.save();
            targetCtx.translate(UNIT_ANCHOR_X + sx, UNIT_ANCHOR_Y);
            const spin = u.critSpinAngle || u.deathTiltAngle || 0;
            if (spin) targetCtx.rotate(spin);
            let petAnim = 'IDLE';
            if (!dying) {
                if (u.moving || u.isFleeing) petAnim = 'RUN';
                else if (u.isAttacking) petAnim = 'ATTACK';
            }
            const charPos = u.pos3D || this.getSlot3D(u.slotNumber);
            const petFlip = this.getPetFlip(u, charPos);
            const petAnimSpeed = dying ? 1e9 : ((u.moving || u.isFleeing) ? 1 : (u.combatSlowMove ? 2 : 1));
            const petSkin = resolvePetSkin(u.monsterKey || (u.pet_id ? `monster_${String(u.pet_id).padStart(3, '0')}` : null), MonsterDB);
            const tintOpts = u.monsterKey ? { monsterKey: u.monsterKey, monsterDb: MonsterDB } : {};
            if (dying && typeof this.petRenderer.drawStaticFrame === 'function') {
                this.petRenderer.drawStaticFrame(targetCtx, petSkin, PET_DRAW_SCALE, petFlip, tintOpts);
            } else {
                this.petRenderer.draw(targetCtx, petSkin, petAnim, PET_DRAW_SCALE, petFlip, petAnimSpeed, tintOpts);
            }
            targetCtx.restore();
        }

        if (dying) {
            targetCtx.filter = 'none';
            targetCtx.globalAlpha = 1;
        }

        if (!dying) {
            if (u.isDefending) this.drawDefenseShield(targetCtx, sx);
            this.drawHPBar(targetCtx, u, sx);
        }
    }

    drawDefenseShield(targetCtx, sx) {
        const shieldX = UNIT_ANCHOR_X + sx + 16 * BATTLE_VISUAL_SCALE;
        const shieldY = 70 * BATTLE_VISUAL_SCALE;
        const scale = (1 + Math.sin(Date.now() / 250) * 0.08) * BATTLE_VISUAL_SCALE;

        targetCtx.save();
        targetCtx.globalAlpha = 0.95;
        targetCtx.translate(shieldX, shieldY);
        targetCtx.scale(scale, scale);

        const gradient = targetCtx.createLinearGradient(-10, -12, 10, 15);
        gradient.addColorStop(0, '#64b5f6');
        gradient.addColorStop(0.5, '#1e88e5');
        gradient.addColorStop(1, '#0d47a1');

        targetCtx.fillStyle = gradient;
        targetCtx.strokeStyle = '#e3f2fd';
        targetCtx.lineWidth = 1.5;
        targetCtx.beginPath();
        targetCtx.moveTo(-9, -11);
        targetCtx.lineTo(9, -11);
        targetCtx.lineTo(9, 6);
        targetCtx.quadraticCurveTo(0, 13, -9, 6);
        targetCtx.closePath();
        targetCtx.fill();
        targetCtx.stroke();
        targetCtx.restore();
    }

    drawHPBar(targetCtx, u, sx) {
        const bx = UNIT_ANCHOR_X - 15 * BATTLE_VISUAL_SCALE + sx;
        const by = 55 * BATTLE_VISUAL_SCALE;
        const bw = 30 * BATTLE_VISUAL_SCALE;
        const bh = 5 * BATTLE_VISUAL_SCALE;

        targetCtx.fillStyle = "#111";
        targetCtx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        targetCtx.fillStyle = "#2d1f10";
        targetCtx.fillRect(bx, by, bw, bh);

        const displayHp = u.displayHp ?? u.curHp;
        const hpPercent = Math.max(0, displayHp / u.maxHp);
        if (hpPercent > 0) {
            let colorStart, colorEnd;
            if (hpPercent > 0.5) { colorStart = "#81c784"; colorEnd = "#2e7d32"; }
            else if (hpPercent > 0.2) { colorStart = "#fff176"; colorEnd = "#f57f17"; }
            else { colorStart = "#e57373"; colorEnd = "#c62828"; }

            const hpGrad = targetCtx.createLinearGradient(bx, by, bx, by + bh);
            hpGrad.addColorStop(0, colorStart);
            hpGrad.addColorStop(1, colorEnd);
            targetCtx.fillStyle = hpGrad;
            targetCtx.fillRect(bx, by, bw * hpPercent, bh);
        }
    }

    _removeUnitVisual(id) {
        const cache = this.unitSpritesMap.get(id);
        if (!cache) return;
        if (cache.sprite) this.scene.remove(cache.sprite);
        if (cache.hitbox) this.scene.remove(cache.hitbox);
        this.unitSpritesMap.delete(id);
    }

    render(units, gameState, delta) {
        this.gamePhase = gameState.phase;
        this.updateCamera(delta);
        this.updateHoverFeedback(
            gameState.phase,
            gameState.mousePos,
            units,
            gameState.skillTargetSide,
            gameState.attackTargetSide,
        );
        this.updatePositionGridVisibility(gameState.phase, units, gameState.availableSlots);

        // 🌟 萬能強大連動：當發生擊中震撼時，帶動 Three.js 原生 3D 相機位置隨機抖動
        if (this.attackEffects && this.attackEffects.screenShake > 0) {
            const factor = this.attackEffects.screenShake * 0.02;
            this.camera.position.x += (Math.random() - 0.5) * factor;
            this.camera.position.y += (Math.random() - 0.5) * factor;
            this.camera.position.z += (Math.random() - 0.5) * factor;
        }

        units.forEach(u => {
            if (!u.alive && !u.dying) {
                this._removeUnitVisual(u.id);
                return;
            }

            const pos = u.pos3D || this.getSlot3D(u.slotNumber);
            let cache = this.unitSpritesMap.get(u.id);

            if (!cache) {
                const individualCanvas = document.createElement('canvas');
                individualCanvas.width = UNIT_CANVAS_SIZE;
                individualCanvas.height = UNIT_CANVAS_SIZE;
                const individualCtx = individualCanvas.getContext('2d');

                this.drawUnit(individualCanvas, individualCtx, u);

                const texture = new THREE.CanvasTexture(individualCanvas);
                texture.minFilter = THREE.NearestFilter;
                texture.magFilter = THREE.NearestFilter;

                const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, fog: false });
                const sprite = new THREE.Sprite(mat);
                sprite.scale.set(BATTLE_SPRITE_SCALE, BATTLE_SPRITE_SCALE, 1);
                sprite.center.set(0.5, SPRITE_FEET_ANCHOR_Y);

                const hitbox = new THREE.Mesh(
                    new THREE.BoxGeometry(1.8, 2.5, 1.8),
                    new THREE.MeshBasicMaterial({ visible: false })
                );
                hitbox.userData.unitId = u.id;

                this.scene.add(sprite);
                this.scene.add(hitbox);

                cache = { sprite, texture, canvas: individualCanvas, ctx: individualCtx, hitbox };
                this.unitSpritesMap.set(u.id, cache);
            }

            this.drawUnit(cache.canvas, cache.ctx, u);
            cache.texture.needsUpdate = true;

            const rs = resolveUnitRenderScale(u);
            const baseScale = BATTLE_SPRITE_SCALE * rs;
            cache.sprite.center.set(0.5, SPRITE_FEET_ANCHOR_Y);
            if (cache.sprite.material) cache.sprite.material.fog = false;
            cache.sprite.scale.set(baseScale, baseScale, 1);
            if (u._captureVisualScale != null) {
                cache.sprite.visible = Number(u._captureVisualScale) > 0.02;
            } else {
                cache.sprite.visible = u.alive !== false || !!u.dying;
            }
            // pos.y 斧跳砍拋物線（必須寫入 sprite，否則畫面只見水平移動）
            const py = Number(pos.y) || 0;
            cache.sprite.position.set(pos.x, py, pos.z);
            cache.hitbox.position.set(pos.x, py + 1.2, pos.z);
        });

        // WebGL 3D 場景繪製
        this.renderer.render(this.scene, this.camera);

        // 🌟 萬能畫布更新：清空動態記憶體畫布，跑你原生的 update & draw 邏輯[cite: 7]
        if (this.attackEffects && this.overlayCtx) {
            this.syncOverlayLayout();
            const fxDt = (delta > 0 && delta <= 0.1) ? delta : (1 / 60);
            const combatFxDt = fxDt * getBattlePlaybackSpeed();
            this.effectCtx.clearRect(0, 0, this.effectCanvas.width, this.effectCanvas.height);
            this.attackEffects.update();
            this.attackEffects.draw();
            if (this.weaponHitFx) {
                this.weaponHitFx.ctx = this.effectCtx;
                this.weaponHitFx.canvas = this.effectCanvas;
                this.weaponHitFx.update(combatFxDt);
                this.weaponHitFx.draw();
            }
            if (this.counterGathers.length) {
                const dtMs = combatFxDt * 1000;
                this.counterGathers.forEach(g => {
                    g.tick(dtMs);
                    g.draw(this.effectCtx);
                });
                this.counterGathers = this.counterGathers.filter(g => !g.done);
            }
            if (this.counterStrikeHits.length) {
                const dtMs = combatFxDt * 1000;
                this.counterStrikeHits.forEach(h => {
                    h.tick(dtMs);
                    h.draw(this.effectCtx);
                });
                this.counterStrikeHits = this.counterStrikeHits.filter(h => !h.done);
            }
            if (this.speechBubbles.length) {
                const dtMs = fxDt * 1000;
                this.speechBubbles.forEach(b => {
                    b.tick(dtMs);
                    b.draw(this.effectCtx);
                });
                this.speechBubbles = this.speechBubbles.filter(b => !b.done);
            }
            if (this.skillFxV2?.active) {
                this.skillFxV2.tickBattle(fxDt);
            }
            if (this._counterTintAlpha > 0.002) {
                this.effectCtx.save();
                this.effectCtx.fillStyle = `rgba(255,50,30,${this._counterTintAlpha})`;
                this.effectCtx.fillRect(0, 0, this.effectCanvas.width, this.effectCanvas.height);
                this.effectCtx.restore();
                this._counterTintAlpha *= 0.82;
            }
            if (gameState.phase === 'select_skill_slot') {
                this._drawGroupMagicPreview2D(gameState.mousePos);
            }
            this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
            this.overlayCtx.drawImage(this.effectCanvas, 0, 0);
        }
    }
}