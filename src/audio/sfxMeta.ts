// Each sound effect's name and how it is mixed, without its recipe: the page needs only these.
// The recipes (sfx.ts, sfxMore.ts, dsp.ts) render in the worker, or load in a chunk of their own
// when there is none (renderQueue.ts).

export const FIRST_SFX_IDS = [
  'tap', 'summon', 'merge', 'levelup',
  'hitArcane', 'hitFire', 'hitIce', 'hitLightning', 'hitPoison', 'hitWind',
  'kill', 'blast', 'boss', 'wallHit', 'wave', 'horde', 'win', 'lose', 'crystal', 'chest',
] as const;
/** The later ones: the light, mercury and thorn hits, and the reward sounds. */
export const MORE_SFX_IDS = ['hitLight', 'hitMetal', 'hitVine', 'chestOpen', 'upgrade', 'unlock', 'star'] as const;
/** S18 batch 2's hits: amber's resin, the comet's shell, the charm's kiss. */
export const B2_SFX_IDS = ['hitResin', 'hitComet', 'hitKiss'] as const;
/** Every effect. */
export const SFX_IDS = [...FIRST_SFX_IDS, ...MORE_SFX_IDS, ...B2_SFX_IDS] as const;
export type SfxId = (typeof SFX_IDS)[number];

export interface SfxMeta {
  /** Seconds. */
  len: number;
  /** Mix level, 0..1. */
  gain: number;
  /** At most this many playing at once; more are dropped. */
  limit: number;
  /** Minimum seconds between two starts. */
  gap: number;
  /** Random pitch spread, as a fraction (0.08: ±8 %). */
  vary: number;
}

export const SFX_META: Record<SfxId, SfxMeta> = {
  tap: { len: 0.09, gain: 0.45, limit: 2, gap: 0.04, vary: 0.04 },
  summon: { len: 0.5, gain: 0.5, limit: 2, gap: 0.06, vary: 0.03 },
  merge: { len: 0.75, gain: 0.55, limit: 2, gap: 0.08, vary: 0.04 },
  levelup: { len: 0.9, gain: 0.55, limit: 1, gap: 0.15, vary: 0 },
  hitArcane: { len: 0.16, gain: 0.2, limit: 3, gap: 0.035, vary: 0.12 },
  hitFire: { len: 0.3, gain: 0.26, limit: 3, gap: 0.05, vary: 0.12 },
  hitIce: { len: 0.3, gain: 0.2, limit: 3, gap: 0.04, vary: 0.1 },
  hitLightning: { len: 0.22, gain: 0.2, limit: 3, gap: 0.04, vary: 0.1 },
  hitPoison: { len: 0.35, gain: 0.2, limit: 3, gap: 0.05, vary: 0.12 },
  hitWind: { len: 0.45, gain: 0.24, limit: 3, gap: 0.06, vary: 0.12 },
  kill: { len: 0.45, gain: 0.32, limit: 3, gap: 0.05, vary: 0.1 },
  blast: { len: 0.9, gain: 0.62, limit: 2, gap: 0.1, vary: 0.04 },
  boss: { len: 2.2, gain: 0.6, limit: 1, gap: 1, vary: 0 },
  wallHit: { len: 0.3, gain: 0.45, limit: 2, gap: 0.12, vary: 0.08 },
  wave: { len: 1.1, gain: 0.45, limit: 1, gap: 0.5, vary: 0 },
  horde: { len: 2, gain: 0.55, limit: 1, gap: 1, vary: 0 },
  win: { len: 2.3, gain: 0.6, limit: 1, gap: 1, vary: 0 },
  lose: { len: 2, gain: 0.55, limit: 1, gap: 1, vary: 0 },
  crystal: { len: 0.8, gain: 0.45, limit: 2, gap: 0.08, vary: 0.02 },
  chest: { len: 1.3, gain: 0.55, limit: 1, gap: 0.5, vary: 0 },
  hitLight: { len: 0.32, gain: 0.19, limit: 3, gap: 0.04, vary: 0.1 },
  hitMetal: { len: 0.34, gain: 0.24, limit: 3, gap: 0.045, vary: 0.1 },
  hitVine: { len: 0.28, gain: 0.23, limit: 3, gap: 0.045, vary: 0.12 },
  chestOpen: { len: 1.9, gain: 0.6, limit: 1, gap: 0.5, vary: 0 },
  upgrade: { len: 1.1, gain: 0.55, limit: 1, gap: 0.2, vary: 0.02 },
  unlock: { len: 1.5, gain: 0.58, limit: 1, gap: 0.4, vary: 0 },
  star: { len: 0.9, gain: 0.5, limit: 2, gap: 0.12, vary: 0 },
  hitResin: { len: 0.3, gain: 0.22, limit: 3, gap: 0.045, vary: 0.12 },
  hitComet: { len: 0.5, gain: 0.3, limit: 2, gap: 0.08, vary: 0.08 },
  hitKiss: { len: 0.32, gain: 0.2, limit: 3, gap: 0.05, vary: 0.1 },
};
