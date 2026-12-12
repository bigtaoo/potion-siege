// The collector's hourly chores (server/hourly.mjs): once an hour on a timer and never twice in
// one, one chore per turn of the event loop, and a chore that throws logged without stopping the rest.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOUR, Hourly, LOOK_MS } from '../hourly.mjs';

const T0 = Date.UTC(2026, 11, 12, 10, 30);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'setImmediate'] });
  vi.setSystemTime(T0);
});
afterEach(() => vi.useRealTimers());

/** Runs the turns a round needs: an immediate queued at the last instant of a fake tick waits for the next. */
const turns = (n: number) => {
  for (let i = 0; i < n; i++) vi.advanceTimersByTime(1);
};

describe('Hourly', () => {
  it('runs its chores in order, after the call that starts them, once at start and once in each new hour', () => {
    const seen: string[] = [];
    const h = new Hourly([
      ['a', (now) => seen.push(`a ${Math.floor((now - T0) / HOUR)}`)],
      ['b', (now) => seen.push(`b ${Math.floor((now - T0) / HOUR)}`)],
    ]);
    h.start();
    // nothing runs in the call itself: a request in progress finishes first
    expect(seen).toEqual([]);
    turns(3);
    expect(seen).toEqual(['a 0', 'b 0']);
    // looks in the same hour start nothing
    vi.advanceTimersByTime(20 * LOOK_MS);
    turns(5);
    expect(seen).toHaveLength(2);
    vi.setSystemTime(T0 + HOUR);
    vi.advanceTimersByTime(LOOK_MS);
    turns(5);
    expect(seen.slice(2)).toEqual(['a 1', 'b 1']);
  });

  it('logs a chore that throws and runs the rest', () => {
    const log: string[] = [];
    const ran: string[] = [];
    new Hourly(
      [
        ['first', () => ran.push('first')],
        ['broken', () => {
          throw new Error('disk gone');
        }],
        ['last', () => ran.push('last')],
      ],
      (l) => log.push(l),
    ).start();
    turns(5);
    expect(ran).toEqual(['first', 'last']);
    expect(log).toEqual(['collector: hourly broken failed: disk gone']);
  });

  it('runs one chore per turn, and starts no second round while one is still going', () => {
    const seen: number[] = [];
    const h = new Hourly([
      ['a', (now) => seen.push(now)],
      ['b', (now) => seen.push(now)],
    ]);
    h.due(T0);
    h.due(T0 + HOUR);
    expect(vi.getTimerCount()).toBe(1); // a's turn: b is queued only once a ran
    turns(5);
    expect(seen).toEqual([T0, T0]);
    h.due(T0 + HOUR);
    turns(5);
    expect(seen).toEqual([T0, T0, T0 + HOUR, T0 + HOUR]);
  });
});
