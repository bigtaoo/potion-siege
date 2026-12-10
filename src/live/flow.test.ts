import { describe, expect, it } from 'vitest';
import { goodEvent } from '../../server/test/eventFixtures';
import type { LiveSave } from '../sim/live/liveSave';
import { FREE, UNLOCK_CLEARED, XP_PER_LEVEL, type PassReward } from '../sim/live/pass';
import { seasonOf, seasonStart } from '../sim/live/season';
import { buy, claimPass, eventRun, lineRewards, nowOf, openHome, type LiveHost } from './flow';

const DAY = 86_400_000;
const FROM = Date.UTC(2027, 0, 11);

/** A host over plain fields, recording what it hands out. */
function host(over: Partial<{ now: number; events: unknown[]; fresh: boolean; cleared: number; counters: Record<string, number> }> = {}) {
  const s = { now: FROM + DAY, events: [goodEvent()] as unknown[], fresh: true, cleared: 10, counters: {} as Record<string, number>, ...over };
  const out = { live: undefined as unknown, grants: [] as PassReward[], tracks: [] as [string, Record<string, unknown>][], s };
  const h: LiveHost = {
    live: () => out.live,
    setLive: (l: LiveSave) => {
      out.live = JSON.parse(JSON.stringify(l));
    },
    device: () => s.now,
    perf: () => 0,
    clock: () => undefined,
    table: () => ({ events: s.events, fresh: s.fresh }),
    cleared: () => s.cleared,
    counters: () => s.counters,
    passOn: () => true,
    grant: (r) => out.grants.push(r),
    track: (name, props) => out.tracks.push([name, props]),
  };
  return { h, out, live: () => out.live as LiveSave };
}

const win = { won: true, waves: 12, floors: 0, bosses: 12 };

describe('the live flow', () => {
  it('pays an event battle, then buys from the shop with the coins', () => {
    const { h, out, live } = host();
    expect(eventRun(h, 'ev2701gear', win)).toBe(12 * 12 + 30);
    expect(live().runs).toBe(1);
    expect(buy(h, 'ev2701gear', 0)).toEqual({ line: goodEvent().shop[0] });
    expect(out.grants).toEqual([{ crystals: 100 }]);
    expect(live().ev.ev2701gear.coins).toBe(174 - 60);
    expect(buy(h, 'ev2701gear', 3)).toEqual({ why: 'coins' });
    expect(buy(h, 'nope', 0)).toEqual({ why: 'gone' });
    expect(eventRun(h, 'nope', win)).toBe(0);
    expect(out.tracks.map((x) => x[0])).toEqual(['event_run', 'event_buy']);
  });

  it('marks a bought badge and queues chests one by one', () => {
    const { h, out, live } = host();
    for (let i = 0; i < 4; i++) eventRun(h, 'ev2701gear', win);
    expect(live().runs).toBe(3);
    expect(buy(h, 'ev2701gear', 4)).toEqual({ line: goodEvent().shop[4] });
    expect(live().marks).toEqual(['ev2701gear']);
    expect(out.grants).toEqual([]);
    expect(lineRewards({ item: 'wood', n: 2, price: 1, limit: 1 })).toEqual([{ chest: 'wood' }, { chest: 'wood' }]);
    expect(lineRewards({ item: 'shards', n: 9, price: 1, limit: 1 })).toEqual([{ shards: 9 }]);
  });

  it('ends an event past its shop, once, its coins turned into crystals', () => {
    const { h, out, live } = host();
    eventRun(h, 'ev2701gear', win);
    out.s.now = FROM + 7 * DAY + 73 * 3_600_000;
    const home = openHome(h);
    expect(home.ended).toEqual([{ id: 'ev2701gear', coins: 174, crystals: 87 }]);
    expect(out.grants).toEqual([{ crystals: 87 }]);
    expect(live().ev.ev2701gear.done).toBe(true);
    expect(home.events).toEqual([]);
    expect(openHome(h).ended).toEqual([]);
  });

  it('ends an event gone from a fresh table at once, but not from a kept one', () => {
    const { h, out, live } = host();
    eventRun(h, 'ev2701gear', win);
    out.s.events = [];
    out.s.fresh = false;
    expect(openHome(h).ended).toEqual([]);
    expect(live().ev.ev2701gear.done).toBeUndefined();
    out.s.fresh = true;
    expect(openHome(h).ended).toEqual([{ id: 'ev2701gear', coins: 174, crystals: 87 }]);
  });

  it('shows the event from a day before it starts, and never moves time back', () => {
    const { h, out } = host({ now: FROM - 3_600_000 });
    expect(openHome(h).events.map((x) => x.e.id)).toEqual(['ev2701gear']);
    out.s.now = FROM + DAY;
    openHome(h);
    out.s.now = FROM - 5 * DAY;
    expect(nowOf(h).now).toBe(FROM + DAY);
  });

  it('unlocks the pass at its stage, rolls it into the next season with what was reached', () => {
    const { h, out, live } = host({ cleared: UNLOCK_CLEARED - 1, now: seasonStart(3) + DAY, counters: { dailyAllDone: 0 } });
    expect(openHome(h).pass).toBeUndefined();
    out.s.cleared = UNLOCK_CLEARED;
    const home = openHome(h);
    expect(home.pass).toMatchObject({ level: 1, claimable: 1, xp: 0 });
    expect(live().pass?.season).toBe(3);
    out.s.counters = { dailyAllDone: Math.ceil((2 * XP_PER_LEVEL) / 25) };
    expect(claimPass(h, 1)).toEqual([FREE[0]]);
    expect(claimPass(h, 1)).toEqual([]);
    expect(claimPass(h, 0)).toEqual([FREE[1], FREE[2]]);
    expect(out.tracks.filter((x) => x[0] === 'pass_claim')).toHaveLength(3);
    out.s.counters = { dailyAllDone: Math.ceil((4 * XP_PER_LEVEL) / 25) };
    out.grants.length = 0;
    out.s.now = seasonStart(4) + DAY;
    const next = openHome(h);
    expect(seasonOf(next.now)).toBe(4);
    expect(next.rolled).toEqual({ season: 3, rewards: [FREE[3], FREE[4]] });
    expect(out.grants).toEqual([FREE[3], FREE[4]]);
    expect(next.pass).toMatchObject({ level: 1, xp: 0 });
  });
});
