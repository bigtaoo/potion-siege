import { describe, expect, it } from 'vitest';
import { countdown, DAY_MS, effectiveNow, fixHw, HOUR_MS, MINUTE_MS, nextHw, serverNow } from './liveTime';
import { SEASON_EPOCH, SEASON_MS, seasonEnd, seasonOf, seasonStart } from './season';

const T = Date.UTC(2027, 0, 11, 12);

describe('effective time', () => {
  it('goes by the device or the save mark offline, whichever is later', () => {
    expect(effectiveNow(T, 0)).toBe(T);
    // the clock set back 30 days: the mark holds
    expect(effectiveNow(T - 30 * DAY_MS, T)).toBe(T);
  });

  it('goes by the server when there is one, and moves on with performance.now()', () => {
    const server = { at: T, perfAt: 1000 };
    expect(serverNow(server, 61_000)).toBe(T + 60_000);
    expect(serverNow(server, 0)).toBe(T);
    // a device clock set forward a year counts for nothing against the server
    expect(effectiveNow(T + 365 * DAY_MS, 0, server, 1000)).toBe(T);
    // a mark a day ahead holds; one 400 days ahead falls back to the server
    expect(effectiveNow(T, T + DAY_MS, server, 1000)).toBe(T + DAY_MS);
    expect(effectiveNow(T, T + 400 * DAY_MS, server, 1000)).toBe(T);
  });

  it('saves a mark that only moves forward unless the server pulls a runaway one back', () => {
    expect(nextHw(T, T - DAY_MS)).toBe(T);
    expect(nextHw(T, T + 5)).toBe(T + 5);
    expect(fixHw(T + 3 * DAY_MS, T)).toBe(T);
    expect(fixHw(T + DAY_MS, T)).toBe(T + DAY_MS);
    expect(nextHw(T + 400 * DAY_MS, T, T)).toBe(T);
  });

  it('counts down in days and hours, hours and minutes, or minutes', () => {
    expect(countdown(2 * DAY_MS + 5 * HOUR_MS + 59 * MINUTE_MS)).toEqual({ d: 2, h: 5 });
    expect(countdown(23 * HOUR_MS + 7 * MINUTE_MS)).toEqual({ h: 23, m: 7 });
    expect(countdown(59 * MINUTE_MS + 1)).toEqual({ m: 60 });
    expect(countdown(1)).toEqual({ m: 1 });
    expect(countdown(-5)).toEqual({ m: 0 });
  });
});

describe('season calendar', () => {
  it('starts each 28-day season on a Monday at 00:00 UTC', () => {
    expect(new Date(SEASON_EPOCH).toISOString()).toBe('2026-11-30T00:00:00.000Z');
    expect(new Date(SEASON_EPOCH).getUTCDay()).toBe(1);
    expect(SEASON_MS).toBe(28 * DAY_MS);
    for (const n of [0, 1, 7, 40]) {
      expect(new Date(seasonStart(n)).getUTCDay()).toBe(1);
      expect(seasonOf(seasonStart(n))).toBe(n);
      expect(seasonOf(seasonEnd(n) - 1)).toBe(n);
    }
    expect(seasonOf(SEASON_EPOCH - DAY_MS)).toBe(0);
    expect(seasonOf(T)).toBe(1);
  });
});
