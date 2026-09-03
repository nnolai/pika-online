/**
 * map004 encounter tiers keyed by floor level
 *
 * 各層 quantity 範圍:
 *   1-2: [1, 3]
 *   3-10: [1, 4]
 *   11-14: [2, 5]
 *   15: [3, 5]
 *   16-19: [2, 6]
 *   20: [3, 6]
 *   21, 28, 31, 38, 41, 46, 51: [3, 10] (最大挑戰層)
 *   22-27, 29-30, 32-37, 39-40, 42-45, 47-50, 52-56: [3, 8]
 */
export const ENCOUNTER_TIERS = {
  1: { rate: 0.06, monsters: ['monster_051'], quantity: [1, 3], level: 1 },
  2: { rate: 0.06, monsters: ['monster_051', 'monster_002'], quantity: [1, 3], level: 2 },
  3: { rate: 0.06, monsters: ['monster_051', 'monster_002', 'monster_017'], quantity: [1, 4], level: 3 },
  4: { rate: 0.06, monsters: ['monster_051', 'monster_002', 'monster_017', 'monster_020'], quantity: [1, 4], level: 4 },
  5: { rate: 0.06, monsters: ['monster_051', 'monster_002', 'monster_017', 'monster_020'], quantity: [1, 4], level: 5 },
  6: { rate: 0.06, monsters: ['monster_051', 'monster_001', 'monster_003'], quantity: [1, 4], level: 6 },
  7: { rate: 0.06, monsters: ['monster_051', 'monster_002', 'monster_001', 'monster_003'], quantity: [1, 4], level: 7 },
  8: { rate: 0.06, monsters: ['monster_051', 'monster_002', 'monster_017', 'monster_001', 'monster_003'], quantity: [1, 4], level: 8 },
  9: { rate: 0.06, monsters: ['monster_051', 'monster_002', 'monster_017', 'monster_020', 'monster_001', 'monster_003'], quantity: [1, 4], level: 9 },
  10: { rate: 0.06, monsters: ['monster_051', 'monster_002', 'monster_017', 'monster_020', 'monster_001', 'monster_003'], quantity: [1, 4], level: 10 },
  11: { rate: 0.06, monsters: ['monster_001', 'monster_003', 'monster_021', 'monster_019'], quantity: [2, 5], level: 11 },
  12: { rate: 0.06, monsters: ['monster_003', 'monster_001', 'monster_021', 'monster_019'], quantity: [2, 5], level: 12 },
  13: { rate: 0.06, monsters: ['monster_021', 'monster_001', 'monster_003', 'monster_019'], quantity: [2, 5], level: 13 },
  14: { rate: 0.06, monsters: ['monster_019', 'monster_001', 'monster_003', 'monster_021'], quantity: [2, 5], level: 14 },
  15: { rate: 0.06, monsters: ['monster_019', 'monster_001', 'monster_003', 'monster_021'], quantity: [3, 5], level: 15 },
  16: { rate: 0.06, monsters: ['monster_027', 'monster_028', 'monster_021', 'monster_019'], quantity: [2, 6], level: 16 },
  17: { rate: 0.06, monsters: ['monster_028', 'monster_027', 'monster_021', 'monster_019'], quantity: [2, 6], level: 17 },
  18: { rate: 0.06, monsters: ['monster_028', 'monster_027', 'monster_021', 'monster_019'], quantity: [2, 6], level: 18 },
  19: { rate: 0.06, monsters: ['monster_016', 'monster_028', 'monster_027', 'monster_021', 'monster_019'], quantity: [2, 6], level: 19 },
  20: { rate: 0.06, monsters: ['monster_016', 'monster_028', 'monster_027', 'monster_021', 'monster_019'], quantity: [3, 6], level: 20 },
  21: { rate: 0.06, monsters: ['monster_029', 'monster_023', 'monster_024', 'monster_035'], quantity: [3, 10], level: 21 },
  22: { rate: 0.06, monsters: ['monster_023', 'monster_029', 'monster_024', 'monster_035'], quantity: [3, 8], level: 22 },
  23: { rate: 0.06, monsters: ['monster_024', 'monster_029', 'monster_023', 'monster_035'], quantity: [3, 8], level: 23 },
  24: { rate: 0.06, monsters: ['monster_035', 'monster_029', 'monster_023', 'monster_024'], quantity: [3, 8], level: 24 },
  25: { rate: 0.06, monsters: ['monster_029', 'monster_023', 'monster_024', 'monster_035'], quantity: [3, 8], level: 25 },
  26: { rate: 0.06, monsters: ['monster_018', 'monster_014', 'monster_030', 'monster_037'], quantity: [3, 8], level: 26 },
  27: { rate: 0.06, monsters: ['monster_014', 'monster_018', 'monster_030', 'monster_037'], quantity: [3, 8], level: 27 },
  28: { rate: 0.06, monsters: ['monster_030', 'monster_018', 'monster_014', 'monster_037'], quantity: [3, 10], level: 28 },
  29: { rate: 0.06, monsters: ['monster_037', 'monster_018', 'monster_014', 'monster_030'], quantity: [3, 8], level: 29 },
  30: { rate: 0.06, monsters: ['monster_018', 'monster_014', 'monster_030', 'monster_037'], quantity: [3, 8], level: 30 },
  31: { rate: 0.06, monsters: ['monster_015', 'monster_031', 'monster_038', 'monster_022'], quantity: [3, 10], level: 31 },
  32: { rate: 0.06, monsters: ['monster_031', 'monster_015', 'monster_038', 'monster_022'], quantity: [3, 8], level: 32 },
  33: { rate: 0.06, monsters: ['monster_038', 'monster_015', 'monster_031', 'monster_022'], quantity: [3, 8], level: 33 },
  34: { rate: 0.06, monsters: ['monster_022', 'monster_015', 'monster_031', 'monster_038'], quantity: [3, 8], level: 34 },
  35: { rate: 0.06, monsters: ['monster_015', 'monster_031', 'monster_038', 'monster_022'], quantity: [3, 8], level: 35 },
  36: { rate: 0.06, monsters: ['monster_032', 'monster_025', 'monster_033', 'monster_053'], quantity: [3, 8], level: 36 },
  37: { rate: 0.06, monsters: ['monster_025', 'monster_032', 'monster_033', 'monster_053'], quantity: [3, 8], level: 37 },
  38: { rate: 0.06, monsters: ['monster_033', 'monster_032', 'monster_025', 'monster_053'], quantity: [3, 10], level: 38 },
  39: { rate: 0.06, monsters: ['monster_053', 'monster_032', 'monster_025', 'monster_033'], quantity: [3, 8], level: 39 },
  40: { rate: 0.06, monsters: ['monster_032', 'monster_025', 'monster_033', 'monster_053'], quantity: [3, 8], level: 40 },
  41: { rate: 0.06, monsters: ['monster_026', 'monster_013', 'monster_036', 'monster_046'], quantity: [3, 10], level: 41 },
  42: { rate: 0.06, monsters: ['monster_013', 'monster_026', 'monster_036', 'monster_046'], quantity: [3, 8], level: 42 },
  43: { rate: 0.06, monsters: ['monster_036', 'monster_026', 'monster_013', 'monster_046'], quantity: [3, 8], level: 43 },
  44: { rate: 0.06, monsters: ['monster_046', 'monster_026', 'monster_013', 'monster_036'], quantity: [3, 8], level: 44 },
  45: { rate: 0.06, monsters: ['monster_026', 'monster_013', 'monster_036', 'monster_046'], quantity: [3, 8], level: 45 },
  46: { rate: 0.06, monsters: ['monster_048', 'monster_034', 'monster_047', 'monster_053', 'monster_040'], quantity: [3, 10], level: 46 },
  47: { rate: 0.06, monsters: ['monster_034', 'monster_048', 'monster_047', 'monster_053', 'monster_040'], quantity: [3, 8], level: 47 },
  48: { rate: 0.06, monsters: ['monster_047', 'monster_048', 'monster_034', 'monster_053', 'monster_040'], quantity: [3, 8], level: 48 },
  49: { rate: 0.06, monsters: ['monster_040', 'monster_048', 'monster_034', 'monster_047', 'monster_053'], quantity: [3, 8], level: 49 },
  50: { rate: 0.06, monsters: ['monster_048', 'monster_034', 'monster_047', 'monster_053', 'monster_040'], quantity: [3, 8], level: 50 },
  51: { rate: 0.06, monsters: ['monster_012', 'monster_039', 'monster_008', 'monster_052'], quantity: [3, 10], level: 51 },
  52: { rate: 0.06, monsters: ['monster_039', 'monster_012', 'monster_008', 'monster_052'], quantity: [3, 8], level: 52 },
  53: { rate: 0.06, monsters: ['monster_008', 'monster_012', 'monster_039', 'monster_052'], quantity: [3, 8], level: 53 },
  54: { rate: 0.06, monsters: ['monster_052', 'monster_012', 'monster_039', 'monster_008'], quantity: [3, 8], level: 54 },
  55: { rate: 0.06, monsters: ['monster_012', 'monster_039', 'monster_008', 'monster_052'], quantity: [3, 8], level: 55 },
  56: { rate: 0.06, monsters: ['monster_012', 'monster_039', 'monster_008', 'monster_052'], quantity: [3, 8], level: 56 },
};

export function getTierForFloor(floor) {
  const f = Number(floor) || 1;
  if (ENCOUNTER_TIERS[f]) return ENCOUNTER_TIERS[f];
  if (f > 56) return ENCOUNTER_TIERS[56];
  if (f < 1) return ENCOUNTER_TIERS[1];
  return ENCOUNTER_TIERS[f];
}

export function rollEnemyCount(tier) {
  const q = tier?.quantity;
  if (Array.isArray(q) && q.length === 2) {
    const [min, max] = q;
    return min + Math.floor(Math.random() * (max - min + 1));
  }
  return 1;
}

export function shouldFightEnemyCount(count) {
  if (count >= 3) return 'flee';
  return 'fight';
}
