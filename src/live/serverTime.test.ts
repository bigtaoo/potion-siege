import { describe, expect, it } from 'vitest';
import { bestClock, clockFromHeaders, hostClock } from './serverTime';

const T = Date.UTC(2027, 0, 11, 12);
const headers = (h: Record<string, string>) => new Headers(h);

describe('server time', () => {
  it('reads Date plus a believable Age, and nothing from no or a broken Date', () => {
    const date = new Date(T).toUTCString();
    expect(clockFromHeaders(headers({ Date: date }), 7)).toEqual({ at: T, perfAt: 7 });
    expect(clockFromHeaders(headers({ Date: date, Age: '300' }), 7)?.at).toBe(T + 300_000);
    expect(clockFromHeaders(headers({ Date: date, Age: '-5' }), 7)?.at).toBe(T);
    expect(clockFromHeaders(headers({ Date: date, Age: '999999' }), 7)?.at).toBe(T + 3600_000);
    expect(clockFromHeaders(headers({ Date: date, Age: 'x' }), 7)?.at).toBe(T);
    expect(clockFromHeaders(headers({}), 7)).toBeNull();
    expect(clockFromHeaders(headers({ Date: 'soon' }), 7)).toBeNull();
    expect(clockFromHeaders(undefined, 7)).toBeNull();
  });

  it("takes Playgama's server time, and goes on without it when it is missing, fails, lies or is late", async () => {
    const perf = () => 42;
    expect(await hostClock({ platform: { getServerTime: async () => T } }, perf)).toEqual({ at: T, perfAt: 42 });
    expect(await hostClock(undefined, perf)).toBeNull();
    expect(await hostClock({}, perf)).toBeNull();
    expect(await hostClock({ platform: { getServerTime: async () => Promise.reject(new Error('no')) } }, perf)).toBeNull();
    expect(await hostClock({ platform: { getServerTime: async () => 'noon' } }, perf)).toBeNull();
    expect(await hostClock({ platform: { getServerTime: () => new Promise(() => {}) } }, perf, 10)).toBeNull();
  });

  it('prefers the host clock to the one from /c', () => {
    const a = { at: 1, perfAt: 0 };
    const b = { at: 2, perfAt: 0 };
    expect(bestClock(a, b)).toBe(a);
    expect(bestClock(null, b)).toBe(b);
    expect(bestClock(null, null)).toBeUndefined();
  });
});
