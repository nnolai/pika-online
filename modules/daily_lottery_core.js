// modules/daily_lottery_core.js — 每日寶箱轉盤：扇區表 + 物理（server / client 共用）

const LOTTERY_QUEST_KEY = 'water_lottery';
const GUARD_KEYS = ['guard_north', 'guard_east', 'guard_south'];

/** 扇區順序（順時針，0 = 指針正上方起點）面積 = 機率% */
const LOTTERY_SEGMENTS = [
    { prizeKey: 'pet_ball', weight: 0.5, label: '龍寵寵物球', colorFrom: '#fff59d', colorTo: '#f9a825', iconItemId: 741 },
    { prizeKey: 'skill_scroll', weight: 1.5, label: '技能增加卷軸', colorFrom: '#e1bee7', colorTo: '#7b1fa2', iconItemId: 800 },
    { prizeKey: 'attr_agent', weight: 4, label: '純屬性改變劑', colorFrom: '#90caf9', colorTo: '#1565c0', iconItemId: 801 },
    { prizeKey: 'seal_ball', weight: 5, label: '封印球', colorFrom: '#80cbc4', colorTo: '#00695c', iconItemId: 34 },
    { prizeKey: 'skill_up', weight: 6, label: '寵物技能升級卷', colorFrom: '#f8bbd0', colorTo: '#c2185b', iconItemId: 191 },
    { prizeKey: 'pet_cmd', weight: 8, label: '寵物指令書', colorFrom: '#ffe0b2', colorTo: '#ef6c00', iconItemId: 105 },
    { prizeKey: 'seal_mark', weight: 14, label: '旅館印記×10', colorFrom: '#c5e1a5', colorTo: '#558b2f', iconItemId: 251 },
    { prizeKey: 'gold_500', weight: 12, label: '500G', colorFrom: '#ffe082', colorTo: '#ff8f00', iconItemId: null, goldText: '500' },
    { prizeKey: 'gold_300', weight: 15, label: '300G', colorFrom: '#fff8e1', colorTo: '#ffc107', iconItemId: null, goldText: '300' },
    { prizeKey: 'potion', weight: 16, label: '回復藥×2', colorFrom: '#f48fb1', colorTo: '#ad1457', iconItemId: 501 },
    { prizeKey: 'material', weight: 18, label: '材料×3', colorFrom: '#bcaaa4', colorTo: '#5d4037', iconItemId: 301 },
];

const LV_CURVE = [
    { lv: 1, p: 19 }, { lv: 2, p: 17 }, { lv: 3, p: 15 }, { lv: 4, p: 13 }, { lv: 5, p: 11 },
    { lv: 6, p: 9 }, { lv: 7, p: 7 }, { lv: 8, p: 5 }, { lv: 9, p: 3 }, { lv: 10, p: 1 },
];

const SEAL_MARK_POOL = [
    { itemId: 251, w: 8 }, { itemId: 202, w: 8 }, { itemId: 217, w: 8 }, { itemId: 220, w: 8 },
    { itemId: 201, w: 4 }, { itemId: 203, w: 4 },
    { itemId: 216, w: 2 }, { itemId: 219, w: 2 }, { itemId: 221, w: 2 }, { itemId: 227, w: 2 }, { itemId: 228, w: 2 },
];

/** 物理常數（client / server 必須一致） */
const PHYS = {
    FRICTION_K: 1.35,
    OMEGA_STOP: 0.08,
    MIN_DURATION: 0.2,
    MAX_DURATION: 10,
    MIN_RADIUS_NORM: 0.2,
    MAX_RADIUS_NORM: 1,
    MIN_OMEGA: 0.15,
    MAX_OMEGA: 28,
    SPEED_TO_OMEGA: 0.012,
};

function normalizeAngle(rad) {
    const tau = Math.PI * 2;
    let a = rad % tau;
    if (a < 0) a += tau;
    return a;
}

function buildSegmentRanges(segments) {
    const segs = segments || LOTTERY_SEGMENTS;
    const total = segs.reduce((s, seg) => s + seg.weight, 0);
    const ranges = [];
    let cursor = 0;
    const tau = Math.PI * 2;
    for (const seg of segs) {
        const span = (seg.weight / total) * tau;
        ranges.push({
            prizeKey: seg.prizeKey,
            weight: seg.weight,
            label: seg.label,
            colorFrom: seg.colorFrom,
            colorTo: seg.colorTo,
            iconItemId: seg.iconItemId,
            goldText: seg.goldText,
            start: cursor,
            end: cursor + span,
            mid: cursor + span / 2,
            span,
        });
        cursor += span;
    }
    return ranges;
}

const SEGMENT_RANGES = buildSegmentRanges();

function prizeKeyAtLocalAngle(localAngle, ranges) {
    const list = ranges || SEGMENT_RANGES;
    const a = normalizeAngle(localAngle);
    for (const r of list) {
        if (a >= r.start && a < r.end) return r.prizeKey;
    }
    return list[list.length - 1] ? list[list.length - 1].prizeKey : null;
}

function localAngleUnderPointer(wheelAngle) {
    return normalizeAngle(-wheelAngle);
}

function clamp(n, lo, hi) {
    return Math.max(lo, Math.min(hi, n));
}

function simulateSpin(omega0, wheelAngle0) {
    let omega = Number(omega0) || 0;
    if (!(omega > 0)) {
        return {
            ok: false,
            reason: 'counterclockwise_or_zero',
            finalAngle: normalizeAngle(wheelAngle0),
            duration: 0,
            deltaAngle: 0,
        };
    }
    omega = clamp(omega, PHYS.MIN_OMEGA, PHYS.MAX_OMEGA);
    const k = PHYS.FRICTION_K;
    let duration = Math.log(omega / PHYS.OMEGA_STOP) / k;
    if (!Number.isFinite(duration) || duration < 0) duration = PHYS.MIN_DURATION;
    duration = clamp(duration, PHYS.MIN_DURATION, PHYS.MAX_DURATION);
    const deltaAngle = (omega / k) * (1 - Math.exp(-k * duration));
    const finalAngle = normalizeAngle((Number(wheelAngle0) || 0) + deltaAngle);
    return { ok: true, finalAngle, duration, deltaAngle, omega0: omega };
}

function omegaFromSwipe(opts) {
    const radiusNorm = opts && opts.radiusNorm;
    const tangentialSpeed = opts && opts.tangentialSpeed;
    const r = clamp(Number(radiusNorm) || 0.5, PHYS.MIN_RADIUS_NORM, PHYS.MAX_RADIUS_NORM);
    const speed = Number(tangentialSpeed) || 0;
    if (speed <= 0) return 0;
    const leverage = 0.55 + 0.45 * r;
    return speed * PHYS.SPEED_TO_OMEGA * leverage;
}

function pickWeighted(items, weightKey) {
    const key = weightKey || 'w';
    const total = items.reduce((s, it) => s + (it[key] || 0), 0);
    let roll = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
        roll -= items[i][key] || 0;
        if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
}

function rollLevelFromCurve() {
    const weighted = LV_CURVE.map((x) => ({ lv: x.lv, w: x.p }));
    return pickWeighted(weighted, 'w').lv;
}

function pickRandomInt(min, maxInclusive) {
    return min + Math.floor(Math.random() * (maxInclusive - min + 1));
}

function resolvePrize(prizeKey) {
    switch (prizeKey) {
        case 'pet_ball': {
            const itemId = 741 + pickRandomInt(0, 3);
            return { grants: [{ itemId: itemId, qty: 1 }], labelKey: 'pet_ball', itemId: itemId };
        }
        case 'skill_scroll':
            return { grants: [{ itemId: 800, qty: 1 }], labelKey: 'skill_scroll', itemId: 800 };
        case 'attr_agent': {
            const itemId = 801 + pickRandomInt(0, 3);
            return { grants: [{ itemId: itemId, qty: 1 }], labelKey: 'attr_agent', itemId: itemId };
        }
        case 'seal_ball': {
            const lv = rollLevelFromCurve();
            const itemId = 33 + lv;
            return { grants: [{ itemId: itemId, qty: 1 }], labelKey: 'seal_ball', itemId: itemId, level: lv };
        }
        case 'gold_500':
            return { gold: 500, grants: [], labelKey: 'gold_500' };
        case 'gold_300':
            return { gold: 300, grants: [], labelKey: 'gold_300' };
        case 'material': {
            const bases = [301, 311, 321, 331];
            const typeBase = bases[pickRandomInt(0, 3)];
            const lv = rollLevelFromCurve();
            const itemId = typeBase + lv - 1;
            return { grants: [{ itemId: itemId, qty: 3 }], labelKey: 'material', itemId: itemId, level: lv };
        }
        case 'potion': {
            const isHp = Math.random() < 0.5;
            const lv = rollLevelFromCurve();
            const itemId = (isHp ? 501 : 511) + lv - 1;
            return { grants: [{ itemId: itemId, qty: 2 }], labelKey: 'potion', itemId: itemId, level: lv };
        }
        case 'seal_mark': {
            const picked = pickWeighted(SEAL_MARK_POOL, 'w');
            return { grants: [{ itemId: picked.itemId, qty: 10 }], labelKey: 'seal_mark', itemId: picked.itemId };
        }
        case 'pet_cmd': {
            const itemId = 105 + pickRandomInt(0, 17);
            return { grants: [{ itemId: itemId, qty: 1 }], labelKey: 'pet_cmd', itemId: itemId };
        }
        case 'skill_up': {
            const lv = rollLevelFromCurve();
            const itemId = 190 + lv;
            return { grants: [{ itemId: itemId, qty: 1 }], labelKey: 'skill_up', itemId: itemId, level: lv };
        }
        default:
            return { gold: 300, grants: [], labelKey: 'gold_300' };
    }
}

function segmentIndexByKey(prizeKey, ranges) {
    const list = ranges || SEGMENT_RANGES;
    for (let i = 0; i < list.length; i++) {
        if (list[i].prizeKey === prizeKey) return i;
    }
    return -1;
}

const DailyLotteryCore = {
    LOTTERY_QUEST_KEY,
    GUARD_KEYS,
    LOTTERY_SEGMENTS,
    SEGMENT_RANGES,
    LV_CURVE,
    SEAL_MARK_POOL,
    PHYS,
    normalizeAngle,
    buildSegmentRanges,
    prizeKeyAtLocalAngle,
    localAngleUnderPointer,
    simulateSpin,
    omegaFromSwipe,
    resolvePrize,
    segmentIndexByKey,
    clamp,
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = DailyLotteryCore;
}

if (typeof window !== 'undefined') {
    window.DailyLotteryCore = DailyLotteryCore;
}
