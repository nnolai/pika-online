// pet/pet_tint_registry.js — Combined variant slots (001 + 001_01 … 001_18)

import { PALETTE_SWATCH } from './pet_palette_tint_v3.js';

export const TOTAL_VARIANT_SLOTS = 18;

const ELEMENT_SWATCH = {
    earth: '#5cb85c',
    water: '#5bc0de',
    fire: '#d9534f',
    wind: '#f0e68c',
};

/** slotIndex 0 = original; 1–18 = VARIANT_SLOTS[slotIndex - 1] */
export const ORIGINAL_SLOT = {
    slotIndex: 0,
    suffix: null,
    engine: null,
    key: 'original',
    label: '原色',
    group: null,
    swatch: '#cccccc',
};

export const VARIANT_SLOTS = [
    { slotIndex: 1, suffix: '01', engine: 'v1', key: 'earth', label: '地', group: 'V1', swatch: ELEMENT_SWATCH.earth },
    { slotIndex: 2, suffix: '02', engine: 'v1', key: 'water', label: '水', group: 'V1', swatch: ELEMENT_SWATCH.water },
    { slotIndex: 3, suffix: '03', engine: 'v1', key: 'fire', label: '火', group: 'V1', swatch: ELEMENT_SWATCH.fire },
    { slotIndex: 4, suffix: '04', engine: 'v1', key: 'wind', label: '風', group: 'V1', swatch: ELEMENT_SWATCH.wind },
    { slotIndex: 5, suffix: '05', engine: 'v2', key: 'earth', label: '地', group: 'V2', swatch: ELEMENT_SWATCH.earth },
    { slotIndex: 6, suffix: '06', engine: 'v2', key: 'water', label: '水', group: 'V2', swatch: ELEMENT_SWATCH.water },
    { slotIndex: 7, suffix: '07', engine: 'v2', key: 'fire', label: '火', group: 'V2', swatch: ELEMENT_SWATCH.fire },
    { slotIndex: 8, suffix: '08', engine: 'v2', key: 'wind', label: '風', group: 'V2', swatch: ELEMENT_SWATCH.wind },
    { slotIndex: 9, suffix: '09', engine: 'v3', key: 'crimson', label: '緋紅', group: 'V3', swatch: PALETTE_SWATCH.crimson },
    { slotIndex: 10, suffix: '10', engine: 'v3', key: 'orange', label: '橙', group: 'V3', swatch: PALETTE_SWATCH.orange },
    { slotIndex: 11, suffix: '11', engine: 'v3', key: 'gold', label: '金', group: 'V3', swatch: PALETTE_SWATCH.gold },
    { slotIndex: 12, suffix: '12', engine: 'v3', key: 'lime', label: '黄綠', group: 'V3', swatch: PALETTE_SWATCH.lime },
    { slotIndex: 13, suffix: '13', engine: 'v3', key: 'emerald', label: '翠', group: 'V3', swatch: PALETTE_SWATCH.emerald },
    { slotIndex: 14, suffix: '14', engine: 'v3', key: 'cyan', label: '青', group: 'V3', swatch: PALETTE_SWATCH.cyan },
    { slotIndex: 15, suffix: '15', engine: 'v3', key: 'azure', label: '天藍', group: 'V3', swatch: PALETTE_SWATCH.azure },
    { slotIndex: 16, suffix: '16', engine: 'v3', key: 'violet', label: '紫', group: 'V3', swatch: PALETTE_SWATCH.violet },
    { slotIndex: 17, suffix: '17', engine: 'v3', key: 'rose', label: '玫瑰', group: 'V3', swatch: PALETTE_SWATCH.rose },
    { slotIndex: 18, suffix: '18', engine: 'v3', key: 'shadow', label: '暗影', group: 'V3', swatch: PALETTE_SWATCH.shadow },
];

export const ALL_SLOTS = [ORIGINAL_SLOT, ...VARIANT_SLOTS];

export function formatDisplayId(monsterRow, slotIndex) {
    const base = String(monsterRow + 1).padStart(3, '0');
    if (slotIndex === 0) return base;
    const slot = VARIANT_SLOTS[slotIndex - 1];
    return slot ? `${base}_${slot.suffix}` : base;
}

export function getSlotMeta(slotIndex) {
    if (slotIndex === 0) return ORIGINAL_SLOT;
    return VARIANT_SLOTS[slotIndex - 1] || null;
}

export function getTotalDisplayColumns() {
    return 1 + TOTAL_VARIANT_SLOTS;
}
