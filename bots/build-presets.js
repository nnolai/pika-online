export function pickBuildPreset(index) {
  return index % 2 === 0 ? 'melee' : 'magic';
}

export function defaultBpEle(preset) {
  const bp = { vit: 8, str: 8, tgh: 8, agi: 8, mag: 5 };
  const ele = { earth: 2, water: 2, fire: 3, wind: 3 };
  if (preset === 'melee') {
    bp.str = 14;
    bp.tgh = 12;
    bp.agi = 8;
    bp.mag = 2;
    bp.vit = 4;
  } else {
    bp.mag = 14;
    bp.vit = 6;
    bp.str = 4;
    bp.tgh = 6;
    bp.agi = 10;
    ele.fire = 2;
    ele.wind = 4;
  }
  return { bp, ele };
}

export function statForAddPoint(preset) {
  return preset === 'magic' ? 'mag' : 'str';
}

/** @returns {{ shop: string, skillKey: string }[]} */
export function skillWishlist(preset, variant = 0) {
  const meleeBase = [
    { shop: 'adventure', skillKey: 'life_axe_mastery' },
    { shop: 'weapon', skillKey: 'ml_v2_power_slash' },
    { shop: 'weapon', skillKey: 'ml_v2_combo' },
    { shop: 'adventure', skillKey: 'life_stamina_mastery' },
    { shop: 'adventure', skillKey: 'life_crit_refinement' },
  ];
  const magicBase = [
    { shop: 'magic', skillKey: 'ml_v2_magic_wind' },
    { shop: 'magic', skillKey: 'life_mp_recovery' },
    { shop: 'magic', skillKey: 'ml_v2_magic_fire' },
    { shop: 'magic', skillKey: 'ml_recover' },
    { shop: 'adventure', skillKey: 'life_magic_mastery' },
  ];
  const list = preset === 'magic' ? magicBase : meleeBase;
  if (variant % 2 === 1 && preset === 'melee') {
    list[2] = { shop: 'weapon', skillKey: 'ml_v2_counter_stance' };
  }
  return list;
}

export const ITEM_AXE = 5;
export const ITEM_WATER = 3;
export const WATER_PRICE = 5;

/** 50 unique starter pets for bot001–bot050 */
const BOT_PET_MONSTERS = [
  'monster_001', 'monster_002', 'monster_003', 'monster_004', 'monster_005',
  'monster_006', 'monster_007', 'monster_008', 'monster_009', 'monster_010',
  'monster_011', 'monster_012', 'monster_013', 'monster_014', 'monster_015',
  'monster_016', 'monster_017', 'monster_018', 'monster_019', 'monster_020',
  'monster_021', 'monster_022', 'monster_023', 'monster_024', 'monster_025',
  'monster_026', 'monster_027', 'monster_028', 'monster_029', 'monster_030',
  'monster_031', 'monster_032', 'monster_033', 'monster_034', 'monster_035',
  'monster_036', 'monster_037', 'monster_038', 'monster_039', 'monster_040',
  'monster_041', 'monster_042', 'monster_043', 'monster_044', 'monster_045',
  'monster_046', 'monster_047', 'monster_048', 'monster_049', 'monster_050',
];

export function petMonsterForBot(index) {
  return BOT_PET_MONSTERS[index % BOT_PET_MONSTERS.length];
}

export function petMonsterIdNumber(preferredPetId) {
  const m = String(preferredPetId || '').match(/monster_(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}

/** Pet command books by build preset */
export function petCommandBooksForPreset(preset) {
  if (preset === 'magic') return [107, 108, 109, 110];
  return [105, 106, 101];
}
