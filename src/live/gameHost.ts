// The Game as the live chunk's LiveHost (flow.ts): the save's `live` field, the clocks, the
// launch's remote table, the pass's counters, rewards into the save. The host's own server clock
// (Playgama's) is asked once a launch, before the first panel or home opening that needs it, and
// kept; /c's Date header stands in where there is none.

import type { Game } from '../app';
import { CHEST_IDS, queueChest, type ChestId } from '../sim/cardSave';
import { earnCrystals } from '../sim/economy';
import { liveCounters } from '../sim/live/counters';
import type { ServerClock } from '../sim/live/liveTime';
import type { PassReward } from '../sim/live/pass';
import { isOn } from '../sim/killSwitch';
import { flag } from '../sim/remote';
import type { LiveHost } from './flow';
import { bestClock, hostClock } from './serverTime';

/** What the live chunk needs of the game. */
export type LiveGame = Pick<Game, 'save' | 'store' | 'remote' | 'analytics'>;

let host: Promise<ServerClock | null> | null = null;
let hostNow: ServerClock | null = null;

/** Asks the host's clock once a launch (at most HOST_CLOCK_MS); later calls wait on the same ask. */
export function askHostClock(ask: () => Promise<ServerClock | null> = () => hostClock()): Promise<ServerClock | null> {
  host ??= ask().then((c) => (hostNow = c));
  return host;
}

/** For the tests: forget the host's clock. */
export function forgetHostClock(): void {
  host = null;
  hostNow = null;
}

const isChest = (id: string): id is ChestId => (CHEST_IDS as readonly string[]).includes(id);

/** Hands out one reward into the save (a badge is kept in the pass's own record). */
export function grantInto(g: Pick<LiveGame, 'save'>, r: PassReward): void {
  if (r.crystals) earnCrystals(g.save, r.crystals);
  if (r.shards) g.save.cards.shards += r.shards;
  if (r.chest && isChest(r.chest)) queueChest(g.save, r.chest);
}

/** The game as a LiveHost. */
export function gameHost(g: LiveGame): LiveHost {
  return {
    live: () => g.save.live,
    setLive: (live) => {
      g.save.live = live;
      g.store();
    },
    device: () => Date.now(),
    perf: () => performance.now(),
    clock: () => bestClock(hostNow, g.remote?.serverClock() ?? null),
    // the `events` kill switch off: no table's events, so none opens; coins in hand pay out at their close
    table: () => (isOn('events') ? { events: g.remote?.table()?.events, fresh: g.remote?.fresh() ?? false } : { events: undefined, fresh: false }),
    cleared: () => g.save.cleared,
    counters: () => liveCounters(g.save),
    passOn: () => flag('pass'),
    grant: (r) => {
      grantInto(g, r);
      g.store();
    },
    track: (name, props) => g.analytics.track(name, props),
  };
}

/** The game as a LiveHost, once the host's clock has been asked. */
export async function readyHost(g: LiveGame): Promise<LiveHost> {
  await askHostClock();
  return gameHost(g);
}
