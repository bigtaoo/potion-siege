// The remote config in the sim: the overrides a signed table (src/remote/) sets on the balance
// for this launch, and the feature flags. Applied once at boot, before the first battle, so the
// numbers never change mid-battle; every battle's setup records the overrides in effect
// (battleSetup.ts), and a replay plays with its own (replay.ts withRemote), so a battle from a
// launch with other numbers, or from before the remote config, re-runs the same.
//
// Only the keys server/remoteKeys.mjs allows are touched, and only the values it allows: a
// replay's set is checked again here, as replays come from outside (the collector's shelf).
// Going back to no overrides puts back the balance as it was when the first override went on,
// so a tuning run's BAL overrides (scripts/balOverride.ts) and the tests' own changes survive.

import { cleanSet, FLAG_DEFAULTS, type RemoteSet } from '../../server/remoteKeys.mjs';
import { BALANCE } from './types';

/** The overrides a launch runs with: the table's id, the set for this player, and the bucket range
 *  (arm) that added to it, if any. */
export interface RemoteInEffect {
  id: string;
  set: RemoteSet;
  arm?: string;
}

export type FlagName = keyof typeof FLAG_DEFAULTS;

/** The parts of the balance a set can change, as they were before it did. */
interface Base {
  ramp: number[];
  stageHpScale: Record<string, number>;
  reward: Record<string, number>;
  endlessHp: number;
}

let base: Base | null = null;
let active: RemoteInEffect | null = null;

const scaleMap = () => BALANCE.meta.stageHpScale as Record<string, number>;
const rewards = () => BALANCE.meta.reward as unknown as Record<string, number>;

function snapshot(): Base {
  return { ramp: [...BALANCE.waves.ramp], stageHpScale: { ...scaleMap() }, reward: { ...rewards() }, endlessHp: BALANCE.endless.hpScale };
}

function restore(b: Base): void {
  BALANCE.waves.ramp = [...b.ramp];
  const scale = scaleMap();
  for (const k of Object.keys(scale)) delete scale[k];
  Object.assign(scale, b.stageHpScale);
  Object.assign(rewards(), b.reward);
  BALANCE.endless.hpScale = b.endlessHp;
}

/** Puts one allowed key's value on the balance (flags stay in the set: flag()). */
function put(key: string, v: RemoteSet[string]): void {
  // index by index over the built-in ramp, so [5] changes stage 1 and leaves stages 2-4 as they are
  if (key === 'waves.ramp' && Array.isArray(v)) BALANCE.waves.ramp = Object.assign([...BALANCE.waves.ramp], v);
  else if (key === 'endless.hpScale' && typeof v === 'number') BALANCE.endless.hpScale = v;
  else if (key.startsWith('meta.reward.') && typeof v === 'number') rewards()[key.slice('meta.reward.'.length)] = v;
  else if (key.startsWith('meta.stageHpScale.') && typeof v === 'number') scaleMap()[key.slice('meta.stageHpScale.'.length)] = v;
}

/** `r` with only what the rules allow in it, or null when nothing of it is left to apply. */
function clean(r: RemoteInEffect | null | undefined): RemoteInEffect | null {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id) return null;
  const { set } = cleanSet(r.set);
  return { id: r.id.slice(0, 40), set, ...(typeof r.arm === 'string' && r.arm && { arm: r.arm.slice(0, 5) }) };
}

/** Runs the launch (or, inside withRemote, a replay) with `r`'s overrides, or the built-in numbers
 *  for null. Returns what is now in effect. */
export function applyRemote(r: RemoteInEffect | null | undefined): RemoteInEffect | null {
  const next = clean(r);
  if (active && base) restore(base);
  else if (next) base = snapshot();
  active = next;
  if (next) for (const [k, v] of Object.entries(next.set)) put(k, v);
  return active;
}

/** The overrides in effect, for a battle's setup; null when the game runs on its built-in numbers. */
export function activeRemote(): RemoteInEffect | null {
  return active;
}

/** Runs `fn` with `r`'s overrides (a replay's), then puts back the ones that were in effect. */
export function withRemote<T>(r: RemoteInEffect | null | undefined, fn: () => T): T {
  if (!r && !active) return fn();
  const was = active;
  applyRemote(r);
  try {
    return fn();
  } finally {
    applyRemote(was);
  }
}

/** A feature flag: the table's value, or the built-in one. */
export function flag(name: FlagName): boolean {
  const v = active?.set[`flags.${name}`];
  return typeof v === 'boolean' ? v : FLAG_DEFAULTS[name];
}
