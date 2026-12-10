import { beforeAll, describe, expect, it, vi } from 'vitest';
import { generateKeys, signTable } from '../../scripts/remoteConfig.mjs';
import { bucketOf } from '../../server/remoteKeys.mjs';
import type { KeyValueStore } from '../platform/types';
import { cfgOf, FETCH_MS, REMOTE_KEY, RemoteBoot } from './remoteBoot';

let keys: { privateJwk: JsonWebKey; publicJwk: JsonWebKey };
let other: { privateJwk: JsonWebKey; publicJwk: JsonWebKey };
const RAMP5 = { id: 'ramp5', set: { 'waves.ramp': [5, 7, 8, 9] } };
const URL = 'https://c.example/c';

beforeAll(async () => {
  keys = await generateKeys();
  other = await generateKeys();
});

const signed = async (raw: unknown = RAMP5, priv = keys.privateJwk) => JSON.stringify(await signTable(raw, priv));
const store = (init: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};
const answer = (status: number, text = '') => vi.fn(async () => new Response(status === 204 ? null : text, { status }));
const settled = async (b: RemoteBoot) => {
  await b.keptChecked;
  await b.fetchDone;
};

describe('remote config at boot', () => {
  it('takes a fetched table that verifies, keeps it, and asks without credentials', async () => {
    const text = await signed();
    const s = store();
    const fetch = answer(200, text);
    const b = new RemoteBoot({ storage: s, key: keys.publicJwk, url: URL, fetch });
    await settled(b);
    expect(b.inEffect()).toEqual({ id: 'ramp5', set: { 'waves.ramp': [5, 7, 8, 9] } });
    expect(s.data[REMOTE_KEY]).toBe(text);
    expect(fetch).toHaveBeenCalledWith(URL, expect.objectContaining({ credentials: 'omit' }));
  });

  it('runs on the kept table when offline, and on the built-in numbers with none kept', async () => {
    const offline = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const kept = new RemoteBoot({ storage: store({ [REMOTE_KEY]: await signed() }), key: keys.publicJwk, url: URL, fetch: offline });
    await settled(kept);
    expect(kept.table()?.id).toBe('ramp5');
    const none = new RemoteBoot({ storage: store(), key: keys.publicJwk, url: URL, fetch: offline });
    await settled(none);
    expect(none.inEffect(1)).toBeNull();
  });

  it('gives up on a slow answer after the timeout', async () => {
    vi.useFakeTimers();
    try {
      const hang = vi.fn(
        (_u: string, init: RequestInit) =>
          new Promise<Response>((_res, rej) => init.signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')))),
      );
      const b = new RemoteBoot({ storage: store(), key: keys.publicJwk, url: URL, fetch: hang });
      let done = false;
      void b.fetchDone.then(() => (done = true));
      await vi.advanceTimersByTimeAsync(FETCH_MS - 1);
      expect(done).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(done).toBe(true);
      expect(b.table()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps the old table when the fetched one does not verify or the server fails', async () => {
    const old = await signed({ id: 'old', set: { 'endless.hpScale': 1 } });
    for (const fetch of [answer(200, await signed(RAMP5, other.privateJwk)), answer(200, '{"body":"x"'), answer(500), answer(200, 'x'.repeat(17000))]) {
      const s = store({ [REMOTE_KEY]: old });
      const b = new RemoteBoot({ storage: s, key: keys.publicJwk, url: URL, fetch });
      await settled(b);
      expect(b.table()?.id).toBe('old');
      expect(s.data[REMOTE_KEY]).toBe(old);
    }
  });

  it('drops the kept table when the server has none (204)', async () => {
    const s = store({ [REMOTE_KEY]: await signed() });
    const b = new RemoteBoot({ storage: s, key: keys.publicJwk, url: URL, fetch: answer(204) });
    await settled(b);
    expect(b.table()).toBeNull();
    expect(s.data[REMOTE_KEY]).toBe('');
    expect(b.fresh()).toBe(true);
  });

  it("reads the server's time from the answer, Date plus Age, and says whether the table is fresh", async () => {
    const date = 'Mon, 11 Jan 2027 12:00:00 GMT';
    const fetch = vi.fn(async () => new Response(await signed(), { status: 200, headers: { Date: date, Age: '120' } }));
    const b = new RemoteBoot({ storage: store(), key: keys.publicJwk, url: URL, fetch });
    expect(b.serverClock()).toBeNull();
    await settled(b);
    expect(b.serverClock()?.at).toBe(Date.UTC(2027, 0, 11, 12, 2));
    expect(b.fresh()).toBe(true);
    const kept = new RemoteBoot({ storage: store({ [REMOTE_KEY]: await signed() }), key: keys.publicJwk, url: null });
    await settled(kept);
    expect(kept.table()).not.toBeNull();
    expect(kept.fresh()).toBe(false);
    expect(kept.serverClock()).toBeNull();
  });

  it('ignores a kept table signed by another key or one the rules refuse', async () => {
    const forged = new RemoteBoot({ storage: store({ [REMOTE_KEY]: await signed(RAMP5, other.privateJwk) }), key: keys.publicJwk, url: null });
    await settled(forged);
    expect(forged.table()).toBeNull();
    const env = JSON.parse(await signed());
    env.body = JSON.stringify({ id: 'bad', set: { 'heroes.fire.dmg': 99 } });
    const refused = new RemoteBoot({ storage: store({ [REMOTE_KEY]: JSON.stringify(env) }), key: keys.publicJwk, url: null });
    await settled(refused);
    expect(refused.table()).toBeNull();
  });

  it('asks for nothing without a public key or a url (no collector, or collection off)', async () => {
    const fetch = answer(200, await signed());
    const s = store({ [REMOTE_KEY]: await signed() });
    const nokey = new RemoteBoot({ storage: s, key: null, url: URL, fetch });
    await settled(nokey);
    expect(nokey.table()).toBeNull();
    const nourl = new RemoteBoot({ storage: s, key: keys.publicJwk, url: null, fetch });
    await settled(nourl);
    expect(nourl.table()?.id).toBe('ramp5');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('survives storage that throws', async () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    const b = new RemoteBoot({ storage: broken, key: keys.publicJwk, url: URL, fetch: answer(200, await signed()) });
    await settled(b);
    expect(b.table()?.id).toBe('ramp5');
  });

  it('gives a player the arm of their bucket, and no arm without one', async () => {
    const mine = bucketOf('player-7');
    const raw = { id: 'ab1', set: { 'flags.chapterCards': true }, buckets: { [String(mine)]: { 'flags.chapterCards': false } } };
    const b = new RemoteBoot({ storage: store(), key: keys.publicJwk, url: URL, fetch: answer(200, await signed(raw)) });
    await settled(b);
    const r = b.inEffect(mine);
    expect(r).toEqual({ id: 'ab1', set: { 'flags.chapterCards': false }, arm: String(mine) });
    expect(cfgOf(r)).toBe(`ab1:${mine}`);
    const plain = b.inEffect();
    expect(plain).toEqual({ id: 'ab1', set: { 'flags.chapterCards': true } });
    expect(cfgOf(plain)).toBe('ab1');
    expect(cfgOf(null)).toBe('');
  });
});
