import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import bundled from './bundled.json?raw';
import { generateKeys, signTable } from '../../scripts/remoteConfig.mjs';
import { cleanEvents } from '../../server/eventKeys.mjs';
import { openEnvelope, verifyEnvelope } from '../../server/remoteKeys.mjs';
import type { Analytics } from '../analytics/analytics';
import type { Platform } from '../platform/types';
import { applyRemote } from '../sim/remote';
import { BALANCE } from '../sim/types';
import { REMOTE_PUBLIC_KEY } from './publicKey';
import { FETCH_MS, REMOTE_KEY, RemoteBoot } from './remoteBoot';
import { applyAtBoot, shipsTable, startRemote } from './remoteStart';

let keys: { privateJwk: JsonWebKey; publicJwk: JsonWebKey };
let other: { privateJwk: JsonWebKey; publicJwk: JsonWebKey };
const RAMP5 = { id: 'ramp5', set: { 'waves.ramp': [5, 7, 8, 9] } };
const OLD = { id: 'old', set: { 'endless.hpScale': 1 } };

beforeAll(async () => {
  keys = await generateKeys();
  other = await generateKeys();
});
afterEach(() => {
  applyRemote(null);
  vi.unstubAllGlobals();
});

const signed = async (raw: unknown = RAMP5, priv = keys.privateJwk) => JSON.stringify(await signTable(raw, priv));
const store = (init: Record<string, string> = {}) => {
  const data: Record<string, string> = { ...init };
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) };
};
const page = (over: Partial<Platform> = {}, data: Record<string, string> = {}) => ({ storage: store(data), ...over }) as Platform;
const none = new URLSearchParams();

describe('the table shipped in the package', () => {
  it('is read only where the game asks no server for one: a blocked collector or no statistics', () => {
    expect(shipsTable(page({ statsBlocked: true }), none)).toBe(true);
    expect(shipsTable(page({ collectorBlocked: true }), none)).toBe(true);
    expect(shipsTable(page(), none)).toBe(false);
    expect(shipsTable(page({ statsBlocked: true }), new URLSearchParams('autoplay'))).toBe(false);
  });

  it('is checked as a fetched one: taken when it verifies, over a kept table, and never stored', async () => {
    const s = store({ [REMOTE_KEY]: await signed(OLD) });
    const b = new RemoteBoot({ storage: s, key: keys.publicJwk, url: null, packed: async () => `${await signed()}\n` });
    await b.inHand;
    expect(b.table()?.id).toBe('ramp5');
    expect(b.fresh()).toBe(false);
    expect(b.serverClock()).toBeNull();
    expect(JSON.parse(s.data[REMOTE_KEY] ?? '').body).toContain('old');
  });

  it('is ignored when another key signed it, the rules refuse it, none is shipped or the chunk fails', async () => {
    const env = JSON.parse(await signed());
    env.body = JSON.stringify({ id: 'bad', set: { 'heroes.fire.dmg': 99 } });
    const loads = [
      async () => signed(RAMP5, other.privateJwk),
      async () => JSON.stringify(env),
      async () => 'null\n',
      async () => Promise.reject(new TypeError('Failed to fetch dynamically imported module')),
    ];
    for (const packed of loads) {
      const b = new RemoteBoot({ storage: store({ [REMOTE_KEY]: await signed(OLD) }), key: keys.publicJwk, url: null, packed });
      await b.inHand;
      expect(b.table()?.id).toBe('old');
    }
  });

  it('loads nothing without a public key, and stops waiting for a slow chunk after the timeout', async () => {
    const packed = vi.fn(async () => signed());
    const nokey = new RemoteBoot({ storage: store(), key: null, url: null, packed });
    await nokey.inHand;
    expect(packed).not.toHaveBeenCalled();
    expect(nokey.table()).toBeNull();
    vi.useFakeTimers();
    try {
      const slow = new RemoteBoot({ storage: store(), key: keys.publicJwk, url: null, packed: () => new Promise<string>(() => {}) });
      let done = false;
      void slow.inHand.then(() => (done = true));
      await vi.advanceTimersByTimeAsync(FETCH_MS - 1);
      expect(done).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(done).toBe(true);
      expect(slow.table()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('goes into the launch on Playgama and Yandex, while other hosts fetch and leave the package alone', async () => {
    const fetch = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    const packed = vi.fn(async () => signed());
    const analytics = { bucket: 3, cfg: '' } as Analytics;
    await applyAtBoot(startRemote(page({ statsBlocked: true }), none, keys.publicJwk, packed), analytics);
    expect(analytics.cfg).toBe('ramp5');
    expect(BALANCE.waves.ramp).toEqual([5, 7, 8, 9]);
    expect(fetch).not.toHaveBeenCalled();
    applyRemote(null);
    const web = startRemote(page(), none, keys.publicJwk, packed);
    await web.inHand;
    expect(packed).toHaveBeenCalledOnce();
    expect(web.table()).toBeNull();
  });

  it('is committed as null or as an envelope the rules allow, signed by the key built into the game once there is one', async () => {
    const text = bundled.trim();
    if (text === 'null') return;
    const env = openEnvelope(text, cleanEvents);
    expect(env.errors).toEqual([]);
    if (REMOTE_PUBLIC_KEY) expect(await verifyEnvelope(env, REMOTE_PUBLIC_KEY)).toBe(true);
  });
});
