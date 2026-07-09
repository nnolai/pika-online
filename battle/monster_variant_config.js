// battle/monster_variant_config.js — Pet family variant keys, attributes, BP boost, roll helpers
// Slot metadata mirrors pet/pet_tint_registry.js (kept inline for Node + browser ESM)

export const VARIANT_SLOTS = [
    { suffix: '01', engine: 'v1', key: 'earth', label: '地', group: 'V1' },
    { suffix: '02', engine: 'v1', key: 'water', label: '水', group: 'V1' },
    { suffix: '03', engine: 'v1', key: 'fire', label: '火', group: 'V1' },
    { suffix: '04', engine: 'v1', key: 'wind', label: '風', group: 'V1' },
    { suffix: '05', engine: 'v2', key: 'earth', label: '地', group: 'V2' },
    { suffix: '06', engine: 'v2', key: 'water', label: '水', group: 'V2' },
    { suffix: '07', engine: 'v2', key: 'fire', label: '火', group: 'V2' },
    { suffix: '08', engine: 'v2', key: 'wind', label: '風', group: 'V2' },
    { suffix: '09', engine: 'v3', key: 'crimson', label: '緋紅', group: 'V3' },
    { suffix: '10', engine: 'v3', key: 'orange', label: '橙', group: 'V3' },
    { suffix: '11', engine: 'v3', key: 'gold', label: '金', group: 'V3' },
    { suffix: '12', engine: 'v3', key: 'lime', label: '黄綠', group: 'V3' },
    { suffix: '13', engine: 'v3', key: 'emerald', label: '翠', group: 'V3' },
    { suffix: '14', engine: 'v3', key: 'cyan', label: '青', group: 'V3' },
    { suffix: '15', engine: 'v3', key: 'azure', label: '天藍', group: 'V3' },
    { suffix: '16', engine: 'v3', key: 'violet', label: '紫', group: 'V3' },
    { suffix: '17', engine: 'v3', key: 'rose', label: '玫瑰', group: 'V3' },
    { suffix: '18', engine: 'v3', key: 'shadow', label: '暗影', group: 'V3' },
];

export const PET_FAMILY_MIN = 1;
export const PET_FAMILY_MAX = 56;
export const VARIANT_POOL_SIZE = 19;

/** suffix -> attributes (10 points total; shadow = empty) */
export const VARIANT_ATTRIBUTE_TABLE = {
    '01': { earth: 10 },
    '02': { water: 10 },
    '03': { fire: 10 },
    '04': { wind: 10 },
    '05': { earth: 8, wind: 2 },
    '06': { water: 8, earth: 2 },
    '07': { fire: 8, water: 2 },
    '08': { wind: 8, fire: 2 },
    '09': { fire: 7, wind: 3 },
    '10': { fire: 5, wind: 5 },
    '11': { wind: 7, fire: 3 },
    '12': { wind: 5, earth: 5 },
    '13': { earth: 7, water: 3 },
    '14': { earth: 5, water: 5 },
    '15': { water: 7, fire: 3 },
    '16': { water: 5, fire: 5 },
    '17': { fire: 7, water: 3 },
    '18': {},
};

const DISPLAY_LABEL_OVERRIDES = {
    rose: '粉紅',
};

export function isPetFamilyKey(monsterKey) {
    const m = String(monsterKey || '').match(/^monster_(\d{3})$/);
    if (!m) return false;
    const n = parseInt(m[1], 10);
    return n >= PET_FAMILY_MIN && n <= PET_FAMILY_MAX;
}

export function resolveBaseMonsterKey(monsterKey) {
    const key = String(monsterKey || '');
    const variantMatch = key.match(/^(monster_\d{3})_\d{2}$/);
    if (variantMatch) return variantMatch[1];
    return key;
}

export function hasVariantSuffix(monsterKey) {
    return /^monster_\d{3}_\d{2}$/.test(String(monsterKey || ''));
}

export function getVariantSuffix(monsterKey) {
    const m = String(monsterKey || '').match(/^monster_\d{3}_(\d{2})$/);
    return m ? m[1] : null;
}

export function getSlotMetaBySuffix(suffix) {
    return VARIANT_SLOTS.find((s) => s.suffix === suffix) || null;
}

export function buildVariantName(baseName, slotMeta) {
    if (!slotMeta) return baseName;
    const label = DISPLAY_LABEL_OVERRIDES[slotMeta.key] || slotMeta.label;
    return `${baseName}${slotMeta.group}${label}`;
}

export function applyVariantBpBoost(baseBp, attributes) {
    const bp = {
        v: baseBp?.v ?? 0,
        s: baseBp?.s ?? 0,
        t: baseBp?.t ?? 0,
        q: baseBp?.q ?? 0,
        m: baseBp?.m ?? 0,
    };
    const attrs = attributes || {};
    const totalPts = Object.values(attrs).reduce((sum, n) => sum + n, 0);

    if (totalPts === 0) {
        bp.v += 2;
        bp.s += 2;
        bp.t += 2;
        bp.q += 2;
        bp.m += 2;
        return bp;
    }

    if (attrs.earth) bp.v += attrs.earth;
    if (attrs.water) bp.t += attrs.water;
    if (attrs.fire) bp.s += attrs.fire;
    if (attrs.wind) bp.q += attrs.wind;

    return bp;
}

export function buildVariantMonsterEntry(baseKey, baseEntry, suffix) {
    const slotMeta = getSlotMetaBySuffix(suffix);
    if (!slotMeta) return null;

    const attributes = { ...VARIANT_ATTRIBUTE_TABLE[suffix] };
    const variantKey = `${baseKey}_${suffix}`;

    const entry = {
        id: baseEntry.id,
        baseMonsterKey: baseKey,
        variantSuffix: suffix,
        tintEngine: slotMeta.engine,
        tintKey: slotMeta.key,
        name: buildVariantName(baseEntry.name, slotMeta),
        race: baseEntry.race,
        attributes,
        bp: applyVariantBpBoost(baseEntry.bp, attributes),
        skillSlot: baseEntry.skillSlot,
    };

    if (baseEntry.combatTrait) entry.combatTrait = baseEntry.combatTrait;
    if (baseEntry.ai_commands) entry.ai_commands = baseEntry.ai_commands;
    if (baseEntry.drops) entry.drops = baseEntry.drops.map((d) => ({ ...d }));

    return { key: variantKey, entry };
}

export function listVariantKeysForBase(baseKey) {
    if (!isPetFamilyKey(baseKey)) return [baseKey];
    return VARIANT_SLOTS.map((s) => `${baseKey}_${s.suffix}`);
}

export function pickRandomVariantKey(baseKey, rng = Math.random) {
    if (!isPetFamilyKey(baseKey)) return baseKey;
    const pool = [baseKey, ...VARIANT_SLOTS.map((s) => `${baseKey}_${s.suffix}`)];
    return pool[Math.floor(rng() * pool.length)];
}

export function parseVariantFromKey(monsterKey, monsterDb) {
    const key = String(monsterKey || '');
    const entry = monsterDb?.[key];
    if (entry?.variantSuffix) {
        return {
            baseKey: entry.baseMonsterKey || resolveBaseMonsterKey(key),
            suffix: entry.variantSuffix,
            tintEngine: entry.tintEngine || null,
            tintKey: entry.tintKey || null,
        };
    }
    const suffix = getVariantSuffix(key);
    if (!suffix) {
        return { baseKey: resolveBaseMonsterKey(key), suffix: null, tintEngine: null, tintKey: null };
    }
    const slotMeta = getSlotMetaBySuffix(suffix);
    return {
        baseKey: resolveBaseMonsterKey(key),
        suffix,
        tintEngine: slotMeta?.engine || null,
        tintKey: slotMeta?.key || null,
    };
}

export function pickEncounterMonsterWithVariant(tierInfo, monsterDb, rng = Math.random) {
    const baseKey = pickEncounterMonsterFromTier(tierInfo, rng);
    return pickRandomVariantKey(baseKey, rng);
}

/** Inline tier pick (avoids circular import with BattleEngine) */
function pickEncounterMonsterFromTier(tierInfo, rng = Math.random) {
    const list = Array.isArray(tierInfo?.monsters)
        ? tierInfo.monsters
        : [tierInfo?.monsters || 'monster_001'];
    if (!list.length) return 'monster_001';

    if (tierInfo?.monsterWeights && typeof tierInfo.monsterWeights === 'object') {
        const entries = list.map((key) => [key, tierInfo.monsterWeights[key] ?? 1]);
        const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
        let roll = rng() * total;
        for (const [key, weight] of entries) {
            roll -= weight;
            if (roll < 0) return key;
        }
        return entries[entries.length - 1][0];
    }

    const featured = tierInfo?.featuredMonster;
    const featuredRate = tierInfo?.featuredRate ?? 0;
    if (featured && featuredRate > 0 && list.includes(featured)) {
        if (rng() < featuredRate) return featured;
        const pool = list.filter((m) => m !== featured);
        if (pool.length) return pool[Math.floor(rng() * pool.length)];
        return featured;
    }

    return list[Math.floor(rng() * list.length)];
}

export function resolveEncounterMonsterKey(monsterKey, rng = Math.random) {
    const key = String(monsterKey || '');
    if (!key || hasVariantSuffix(key) || !isPetFamilyKey(key)) return key;
    return pickRandomVariantKey(key, rng);
}

export function resolveMonsterDropsKey(monsterKey, monsterDb) {
    const key = String(monsterKey || '');
    const entry = monsterDb?.[key];
    if (entry?.baseMonsterKey) return entry.baseMonsterKey;
    return resolveBaseMonsterKey(key);
}
