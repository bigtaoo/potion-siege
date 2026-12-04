// How far a board score may climb (scripts/leaderboard.mjs RISE): a forged save rises at a
// player's pace at most, and one address starts only so many new save copies a day
// (scripts/saveVault.mjs NEW_IDS), so ids cannot be minted for the boards by the thousand.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Leaderboards, RISE, rise } from '../../scripts/leaderboard.mjs';
import { NEW_IDS, SaveVault, subscriberOf } from '../../scripts/saveVault.mjs';
import { newMeta } from '../sim/meta';
import { load, NOON, request, resetState } from './collectorHarness';

vi.mock('node:http', async () => (await import('./collectorHarness')).fakeHttp);
vi.mock('node:fs', async () => (await import('./collectorHarness')).fakeFs);

const ID = 'a'.repeat(24);
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 9, 18, 12);

/** A save that cleared 40 stages in `runs` battles, with endless wave `best`. */
function save(best: number, runs = 400): string {
  const m = newMeta();
  m.runs = runs;
  m.cleared = 40;
  m.endless.best = best;
  m.endless.runs = 5;
  return JSON.stringify(m);
}

beforeEach(() => resetState());

describe('how fast a score may rise', () => {
  it('lets a new entry rise a full bucket at once, then refills it by the hour', () => {
    const { burst, hour } = RISE.endless;
    expect(rise('endless', null, 40, NOW)).toEqual({ score: 40, room: burst - 40 });
    expect(rise('endless', null, burst + 50, NOW)).toEqual({ score: burst, room: 0 });
    const was = { score: burst, at: NOW, room: 0 };
    expect(rise('endless', was, 400, NOW + HOUR / 4)).toEqual({ score: burst + hour / 4, room: 0 });
    // the bucket holds a burst at most however long the entry rested
    expect(rise('endless', was, 400, NOW + 100 * HOUR).score).toBe(2 * burst);
    // a lower claim (an older save restored) is taken as it is, and spends nothing
    expect(rise('endless', { score: 50, at: NOW, room: 10 }, 20, NOW)).toEqual({ score: 20, room: 10 });
    // an entry from before the bucket counts as full
    expect(rise('stars', { score: 10, at: NOW }, 500, NOW).score).toBe(10 + RISE.stars.burst);
  });

  it('ranks a forged jump at what the bucket allows and the rest only with time', () => {
    const b = new Leaderboards('/data/boards', () => {});
    b.post(ID, save(20), NOW);
    b.post(ID, save(500), NOW + 1000);
    const at = (): number => b.boards.endless[0].score;
    expect(at()).toBe(20 + RISE.endless.burst - 20);
    b.post(ID, save(500), NOW + 2000);
    expect(at()).toBe(RISE.endless.burst); // no time, no rise
    b.post(ID, save(500), NOW + 2000 + HOUR / 3);
    expect(at()).toBe(RISE.endless.burst + RISE.endless.hour / 3);
    // a player's pace never notices: a few waves a run, a few stars a battle
    const p = new Leaderboards('/data/boards2', () => {});
    for (let i = 0; i < 30; i++) p.post(ID, save(10 + 2 * i), NOW + i * 10 * 60_000);
    expect(p.boards.endless[0].score).toBe(68);
  });
});

describe('new save copies an address may start', () => {
  const copy = (i: number) => ({ id: i.toString(16).padStart(24, '0'), token: 'b'.repeat(32), save: '{}' });

  it(`keeps ${NEW_IDS} new copies an address a day, any copy it already has, and other addresses'`, () => {
    const v = new SaveVault('/data/saves', () => {});
    for (let i = 0; i < NEW_IDS; i++) expect(v.put(copy(i), NOW, '1.2.3.4')).toBe('kept');
    expect(v.put(copy(NEW_IDS), NOW, '1.2.3.4')).toBe('busy');
    expect(v.put(copy(0), NOW + 1, '1.2.3.4')).toBe('kept');
    expect(v.put(copy(NEW_IDS), NOW, '5.6.7.8')).toBe('kept');
    // the next UTC day starts the count over; the address itself is never kept
    expect(v.put(copy(NEW_IDS + 1), NOW + 24 * HOUR, '1.2.3.4')).toBe('kept');
    expect(JSON.stringify([...v.fresh.counts.keys()])).not.toContain('1.2.3.4');
  });

  it('counts an IPv6 address by its /64, so one home cannot walk through its addresses', () => {
    expect(subscriberOf('1.2.3.4')).toBe('1.2.3.4');
    expect(subscriberOf('::ffff:1.2.3.4')).toBe('1.2.3.4');
    expect(subscriberOf('2001:db8:0:7:1::5')).toBe('2001:db8:0:7::/64');
    expect(subscriberOf('2001:DB8::7:aa:1:1')).toBe('2001:db8:0:0::/64');
    expect(subscriberOf('2001:0db8:0000:0007:ffff:1:2:3')).toBe('2001:db8:0:7::/64');
    expect(subscriberOf('fe80::1%eth0')).toBe('fe80:0:0:0::/64');
    expect(subscriberOf('::1')).toBe('0:0:0:0::/64');
    const v = new SaveVault('/data/saves6', () => {});
    for (let i = 0; i < NEW_IDS; i++) expect(v.put(copy(i), NOW, `2001:db8:0:7::${i.toString(16)}`)).toBe('kept');
    expect(v.put(copy(NEW_IDS), NOW, '2001:db8:0:7:ffff::1')).toBe('busy');
    expect(v.put(copy(NEW_IDS), NOW, '2001:db8:0:8::1')).toBe('kept');
  });

  describe('on the collector', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(NOON);
      vi.spyOn(console, 'log').mockImplementation(() => {});
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it('answers 429 to one new copy too many from an address', async () => {
      const handler = await load();
      const from = { 'cf-connecting-ip': '9.9.9.9' };
      // a second apart, under the address's 60 save requests a minute
      const statuses = Array.from({ length: NEW_IDS + 1 }, (_, i) => {
        vi.setSystemTime(NOON + i * 1000);
        return request(handler, 'POST', '/s', JSON.stringify(copy(i)), from).res.status;
      });
      expect(statuses.slice(0, NEW_IDS).every((s) => s === 204)).toBe(true);
      expect(statuses[NEW_IDS]).toBe(429);
    });
  });
});
