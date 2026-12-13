// A real tower run for the proof tests (src/sim/runProof.test.ts, server/test/*Proof*.test.ts):
// a save past chapter one, a bot climbing the tower for some ticks, the replay taken as the game
// takes it, and the save after the run booked (as the game sends it with the proof).

import { Battle } from '../../src/sim/battle';
import { botAct } from '../../src/sim/bot';
import { bookEndless } from '../../src/sim/endless';
import { newMeta, parseMeta, type MetaSave } from '../../src/sim/metaSchema';
import { applyRemote, type RemoteInEffect } from '../../src/sim/remote';
import { takeReplay, type Replay } from '../../src/sim/replay';
import { bookWeekFloor } from '../../src/sim/week';
import { towerSetup } from '../../src/sim/weekTower';

export interface TowerRun {
  /** The save after the run, as JSON. */
  save: string;
  replay: Replay;
  /** The Monday of the run's week. */
  week: string;
  wave: number;
  meta: MetaSave;
}

/** A save past the first chapter (`cleared` stages), as the game reads it back. */
export function towerSave(cleared = 12, edit: (m: MetaSave) => void = () => {}): MetaSave {
  const m = newMeta();
  m.cleared = cleared;
  m.stage = cleared + 1;
  m.runs = cleared + 3;
  edit(m);
  return parseMeta(JSON.stringify(m));
}

/** The bot climbs the tower on `day` for at most `ticks`. */
export function towerRun(opts: { ticks?: number; seed?: number; day?: string; meta?: MetaSave } = {}): TowerRun {
  const { ticks = 2400, seed = 41, day = '2026-10-18' } = opts;
  const m = opts.meta ?? towerSave();
  m.endless.runs++;
  const b = new Battle(seed, towerSetup(m, day));
  while (b.result === null && b.time < ticks) {
    botAct(b);
    b.step();
    b.drain();
  }
  const replay = takeReplay(b);
  bookEndless(m, b.wave);
  bookWeekFloor(m, b.wave);
  return { save: JSON.stringify(m), replay, week: m.alchemy.week.id, wave: b.wave, meta: m };
}

/** A tower run played under `remote`'s overrides, as a launch with that table (or a forged one) plays it. */
export function towerRunUnder(remote: RemoteInEffect, opts: Parameters<typeof towerRun>[0] = {}): TowerRun {
  applyRemote(remote);
  try {
    return towerRun(opts);
  } finally {
    applyRemote(null);
  }
}
