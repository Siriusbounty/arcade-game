// NOVA ORCHARD tuning: arena size, palette, player and enemy numbers, wave roster.
// One file holds every number a designer would tweak, so the rest of the code reads
// behaviour, never magic constants.
export const WIDTH = 1280;
export const HEIGHT = 800;
export const STEP = 1 / 60;
export const BEST_KEY = 'nova-orchard-best';

/** The Last Tree stands at the arena's heart; everything orbits it. */
export const TREE = { x: 640, y: 430, radius: 58, canopy: 148, maxHp: 120 };

export const PLAYER = {
  radius: 14,
  speed: 345,
  lives: 3,
  maxLives: 5,
  fireInterval: 0.135,
  rapidInterval: 0.075,
  bulletSpeed: 780,
  bulletRadius: 5,
  invulnerableSeconds: 2.0,
  grazeRadius: 52,
};

/** Night-garden palette: deep indigo sky, warm firefly gold, blight violet. */
export const PALETTE = {
  skyTop: '#0a0e2a',
  skyBottom: '#141b45',
  ground: '#0d1f16',
  grassRing: '#1d4d2b',
  grassRingGlow: '#2f7a44',
  treeTrunk: '#6b4a2f',
  treeTrunkDark: '#4a3220',
  leaf: '#37c978',
  leafLight: '#7fe8a4',
  leafDark: '#1d8a4a',
  bloom: '#ffd76a',
  bloomCore: '#fff3c4',
  bullet: '#ffe27a',
  bulletCore: '#ffffff',
  spore: '#b06cff',
  sporeDark: '#7a2fd6',
  beetle: '#ff5a4e',
  beetleDark: '#b3271f',
  wasp: '#ffd23e',
  waspDark: '#c78d12',
  moth: '#ff7fc0',
  mothDark: '#c23a86',
  heart: '#ff5d7e',
  rapid: '#59d8ff',
  shield: '#8ef7ff',
  hudText: '#f4f1de',
  hudDim: '#aab4d6',
  danger: '#ff5a4e',
};

/**
 * Enemy kinds. `treeDamage` is what the Last Tree loses when one reaches it;
 * beetles hunt the player instead, so they carry no tree damage.
 */
export const ENEMIES = {
  spore: { hp: 1, speed: 54, radius: 16, score: 100, treeDamage: 7, kind: 'spore' },
  beetle: { hp: 3, speed: 108, radius: 18, score: 150, treeDamage: 0, kind: 'beetle' },
  wasp: { hp: 1, speed: 168, radius: 13, score: 200, treeDamage: 6, kind: 'wasp' },
  moth: { hp: 16, speed: 44, radius: 42, score: 500, treeDamage: 18, kind: 'moth' },
};

/** Combo: each kill adds one; the multiplier climbs 0.2 per kill to a x8.0 cap. */
export const COMBO = { windowSeconds: 2.5, perKill: 0.2, cap: 8 };
export const GRAZE_SCORE = 25;
export const PICKUP_DROP_CHANCE = 0.12;
export const PICKUP = { rapidSeconds: 8, shieldSeconds: 12, magnetRadius: 110, collectRadius: 34 };

/** How many of each kind a wave fields. Waves never stop coming. */
export function waveRoster(wave) {
  const roster = [];
  const spores = 4 + 2 * wave;
  const beetles = wave >= 2 ? 1 + wave : 0;
  const wasps = wave >= 3 ? wave - 1 : 0;
  const moths = wave >= 5 ? 1 + Math.floor((wave - 5) / 2) : 0;
  for (let i = 0; i < spores; i += 1) roster.push('spore');
  for (let i = 0; i < beetles; i += 1) roster.push('beetle');
  for (let i = 0; i < wasps; i += 1) roster.push('wasp');
  for (let i = 0; i < moths; i += 1) roster.push('moth');
  return roster;
}

/** Seconds between spawns inside a wave; later waves arrive faster. */
export function spawnInterval(wave) {
  return Math.max(0.28, 0.85 - wave * 0.05);
}

/** Enemy speed grows a little each wave, so late waves feel faster, not unfair. */
export function speedScale(wave) {
  return 1 + Math.min(0.45, (wave - 1) * 0.035);
}
