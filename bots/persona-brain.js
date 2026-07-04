const ARCHETYPES = [
  'grinder', 'explorer', 'merchant', 'scholar',
  'bold', 'cautious', 'social', 'wanderer',
];

const TRAITS = {
  grinder: { fleeMod: 3, encounterMod: 0.12, grindBias: 1, dwellMod: 0.6 },
  explorer: { fleeMod: 1, encounterMod: 0.04, grindBias: 0.5, dwellMod: 1.2 },
  merchant: { fleeMod: 0, encounterMod: -0.02, grindBias: 0.4, dwellMod: 1.3 },
  scholar: { fleeMod: 0, encounterMod: 0, grindBias: 0.5, dwellMod: 1.1 },
  bold: { fleeMod: 4, encounterMod: 0.06, grindBias: 0.9, dwellMod: 0.7 },
  cautious: { fleeMod: -1, encounterMod: -0.04, grindBias: 0.6, dwellMod: 1.4 },
  social: { fleeMod: 1, encounterMod: 0, grindBias: 0.3, dwellMod: 1.5 },
  wanderer: { fleeMod: 0, encounterMod: 0.02, grindBias: 0.4, dwellMod: 2 },
};

export function archetypeForIndex(index) {
  return ARCHETYPES[index % ARCHETYPES.length];
}

export function getPersona(bot) {
  const arch = bot.memory?.self?.archetype
    || bot.memory?.archetype
    || archetypeForIndex(bot.index ?? 0);
  const override = bot.memory?.self?.strategyOverride;
  const effective = override || arch;
  return { archetype: arch, effective, traits: TRAITS[effective] || TRAITS.grinder };
}

export function getFleeThreshold(bot) {
  const { effective, traits } = getPersona(bot);
  const partySize = bot.squad?.members?.length || 1;
  const base = bot.memory?.self?.strategy?.fleeBias != null
    ? 4 - Math.floor(bot.memory.self.strategy.fleeBias * 3)
    : 3;
  let fleeAt = base + (traits.fleeMod || 0) + partySize - 1;
  if (effective === 'grinder' || effective === 'bold') fleeAt = 99;
  return Math.max(2, fleeAt);
}

export function getEncounterRate(bot, baseRate) {
  const { traits } = getPersona(bot);
  const grind = bot.memory?.self?.strategy?.grindAggression ?? 0.5;
  let rate = baseRate + (traits.encounterMod || 0) + grind * 0.08;
  if (shouldHuntEncounters(bot)) rate += 0.1;
  return Math.min(0.35, Math.max(0.06, rate));
}

export function shouldHuntEncounters(bot) {
  if (bot.mode !== 'dungeon') return false;
  if (bot.floorWins < 2) return true;
  if (bot.memory?.self?.ambition?.includes('練級')) return true;
  if (bot.memory?.self?.ambition?.includes('討伐')) return true;
  const { effective } = getPersona(bot);
  return effective === 'grinder' || bot._forceGrind;
}

export function getVillageDwellMs(bot, baseMs) {
  const { traits } = getPersona(bot);
  return Math.round(baseMs * (traits.dwellMod || 1));
}

export function isScholarArchetype(bot) {
  return getPersona(bot).effective === 'scholar';
}
