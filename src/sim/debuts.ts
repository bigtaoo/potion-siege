// The debuts: each of the first stages after the first brings in something the player has not
// met yet, early, so stage 2 does not open as stage 1 did (ref/design/live-data-2026-11.md, 九).
// Stage 2's horde sends its second rush, six seconds in, as a flock of flyers; stage 3's second
// wave brings one winder; stage 4's second wave the first gold-trimmed elites. The kinds come
// back for good on their own stages later (`flyer.stage`, `winder.stage`, the elite twists).
//
// A debut turns spawns the wave rolled anyway into the new thing, picked by their place in the
// wave, so it takes no dice and the rest of the battle rolls as before. The flock and the elites
// pay the gold the spawns they replace would have; the elites are as tough as elites always are.
// Endless runs plan as before.

import type { Debut } from './balanceSchema';
import { ticks } from './math/fixed';
import { BALANCE, type EnemyKind } from './types';
import type { Spawn } from './waves';

const D = BALANCE.debuts;
/** The debut tables by what debuts: the flock's flyers, the winder and the elites. */
const DEBUTS: Partial<Record<EnemyKind | 'elite', Debut>> = D;
const E = BALANCE.enemies;

/** The stage and wave each kind first turns up on as a debut, earlier than its own stage. */
export const DEBUT: Partial<Record<EnemyKind, { stage: number; wave: number }>> = { flyer: D.flyer, winder: D.winder };

/** Whether `kind` debuts in `wave` of `stage` (never in endless mode). */
export function debutsIn(kind: EnemyKind | 'elite', wave: number, stage: number, endless = false): boolean {
  const d = DEBUTS[kind];
  return !endless && !!d && d.stage === stage && d.wave === wave;
}

/** The flock: every one of the debut rush of stage 2's horde a flyer, its hit points those of a
 *  flyer to the grunt it was and its gold permille brought down so it pays what the grunt did. */
export function flock(spawns: Spawn[], wave: number, stage: number, endless: boolean): void {
  if (!debutsIn('flyer', wave, stage, endless)) return;
  const at = ticks(BALANCE.waves.horde.rushes[D.flyer.rush]);
  for (const s of spawns) {
    if (s.at !== at || s.kind === 'flyer') continue;
    const was = E[s.kind];
    s.hp = Math.round((s.hp * Math.round(E.flyer.hp * 1000)) / Math.round(was.hp * 1000));
    s.gold = Math.round(((s.gold ?? 1000) * was.gold) / E.flyer.gold);
    s.kind = 'flyer';
  }
}

/** The first elites: every `every`-th of the crowd of stage 4's second wave gold-trimmed, as an
 *  elite twist makes them (`elite.hp` and `elite.gold` times its own). */
export function firstElites(spawns: Spawn[], wave: number, stage: number, endless: boolean): void {
  if (!debutsIn('elite', wave, stage, endless)) return;
  const EL = BALANCE.elite;
  for (let i = D.elite.every - 1; i < spawns.length; i += D.elite.every) {
    const s = spawns[i];
    if (s.elite) continue;
    s.elite = true;
    s.hp = Math.round(s.hp * EL.hp);
    s.gold = Math.round((s.gold ?? 1000) * EL.gold);
  }
}
