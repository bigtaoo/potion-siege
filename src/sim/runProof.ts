// What the collector runs to prove a board score (server/proofCheck.mjs, built into
// server/runCheck.mjs by scripts/buildRunCheck.mjs): an endless (tower) run's replay played again
// on the save the game sent with it. The replay must be set up the way that save sets up a tower
// run under the named week's rule (towerSetup in weekTower.ts, without rolling the save), with the
// remote overrides it names, and play back to its hash; the wave it ends on is the proven score.
// A replay set up by hand (a stronger wall, harder hits) does not match the save and proves nothing.
// Nor do overrides the server never served: a board run's remote must be none, or one of the values
// the collector's tables set for some bucket (server/remoteConfig.mjs servedSets, worked out there so
// the sim needs no rules module); a forged set (an easy endless.hpScale) proves nothing.

// the army of chapters 2-5 rides along (an endless run meets it from its second band), and S18's potions
import './army';
import './kinds2';
import { endlessSetup } from './endless';
import { hashBattle } from './hash';
import { parseMeta } from './metaSchema';
import { withRemote } from './remote';
import { playReplay, REPLAY_VERSION, type Replay } from './replay';
import { weekRule, weekSetup } from './week';

export type RunVerdict = { ok: true; wave: number; ticks: number } | { ok: false; why: string };

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown, max: number) => Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= max;

/** Whether two JSON values are the same, keys in any order. */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => sameJson(x, b[i]));
  if (!isObject(a) || !isObject(b)) return false;
  const ka = Object.keys(a).filter((k) => a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => b[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => sameJson(a[k], b[k]));
}

/** The replay's shape, before anything plays it: what the collector's own check (replayShelf.mjs) asks too. */
function shaped(r: unknown): r is Replay {
  if (!isObject(r) || !isObject(r.setup) || !Array.isArray(r.commands) || r.commands.length > 20_000) return false;
  if (!Number.isSafeInteger(r.seed) || !whole(r.ticks, 648_000) || !Number.isInteger(r.hash)) return false;
  let tick = 0;
  for (const c of r.commands) {
    if (!isObject(c) || !whole(c.tick, r.ticks as number) || (c.tick as number) < tick || typeof c.type !== 'string') return false;
    tick = c.tick as number;
  }
  return true;
}

/** What a friend duel's run must have been set on (server/duels.mjs): the challenger's seed and remote overrides. */
export interface DuelWant {
  seed: number;
  remote: unknown;
}

/** Whether `remote` (a board run's overrides) is none, or one of `served` (what the collector's tables
 *  set for some bucket, as src/remote/remoteBoot.ts inEffect records it: server/remoteConfig.mjs servedSets). */
export function servedRemote(remote: unknown, served: readonly unknown[]): boolean {
  return remote === null || remote === undefined || served.some((s) => sameJson(remote, s));
}

/**
 * Plays `replay` again on the save `saveText` (the save the run was set up from) as a tower run in `week`
 * (its Monday): the wave it reached, or why it proves nothing. A duel's run (`want`) must also be on
 * the duel's seed and remote overrides, whatever the save would set; a board run's overrides must be
 * none or one the collector serves (`served`: what its current table and the one before set, per bucket).
 */
export function proveRun(saveText: string, replay: unknown, week: string, want?: DuelWant | null, served: readonly unknown[] = []): RunVerdict {
  if (!shaped(replay)) return { ok: false, why: 'shape' };
  if (replay.version !== REPLAY_VERSION) return { ok: false, why: `version ${String(replay.version)}` };
  if (want && replay.seed !== want.seed) return { ok: false, why: 'seed' };
  if (want && !sameJson(replay.setup.remote ?? null, want.remote ?? null)) return { ok: false, why: 'remote' };
  if (!want && !servedRemote(replay.setup.remote, served)) return { ok: false, why: 'remote' };
  const m = parseMeta(saveText);
  const setup = withRemote(replay.setup.remote, () => weekSetup(endlessSetup(m), weekRule(week)));
  if (!sameJson(setup, replay.setup)) return { ok: false, why: 'setup' };
  let b;
  try {
    b = playReplay(replay);
  } catch {
    return { ok: false, why: 'desync' };
  }
  if (hashBattle(b) !== replay.hash) return { ok: false, why: 'hash' };
  return { ok: true, wave: b.wave, ticks: b.time };
}
