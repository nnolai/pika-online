/** map004 encounter tiers keyed by floor level */
export const ENCOUNTER_TIERS = {
  1: { rate: 0.06, monsters: ['monster_051'], quantity: [1, 3], level: 1 },
  2: {
    rate: 0.06,
    monsters: ['monster_051', 'monster_002'],
    featuredMonster: 'monster_002',
    featuredRate: 0.8,
    quantity: [1, 3],
    level: 2,
  },
  3: {
    rate: 0.06,
    monsters: ['monster_051', 'monster_002', 'monster_017'],
    featuredMonster: 'monster_017',
    featuredRate: 0.8,
    quantity: [1, 4],
    level: 3,
  },
};

export function getTierForFloor(floor) {
  return ENCOUNTER_TIERS[floor] || ENCOUNTER_TIERS[3] || ENCOUNTER_TIERS[1];
}

export function rollEnemyCount(tier) {
  const q = tier.quantity;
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
