import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateKeys, signTable } from '../../scripts/remoteConfig.mjs';
import { Analytics } from '../analytics/analytics';
import { SafeStore } from '../platform/types';
import type { Platform } from '../platform/types';
import { applyRemote, activeRemote } from '../sim/remote';
import { BALANCE } from '../sim/types';
import { REMOTE_KEY } from './remoteBoot';
import { applyAtBoot, remoteUrl, startRemote } from './remoteStart';

const page = (over: Partial<Platform> = {}, data: Record<string, string> = {}) =>
  ({ storage: { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) }, ...over }) as Platform;
const none = new URLSearchParams();

afterEach(() => {
  applyRemote(null);
  vi.unstubAllGlobals();
});

describe('remote config in the launch', () => {
  it('asks the collector next to /e, and nowhere statistics do not go', () => {
    expect(remoteUrl(page(), none, 'https://c.example/e')).toBe('https://c.example/c');
    expect(remoteUrl(page(), none, 'https://c.example')).toBe('https://c.example/c');
    expect(remoteUrl(page(), none, 'https://c.example/e/')).toBe('https://c.example/c');
    expect(remoteUrl(page(), none, 'https://c.example/')).toBe('https://c.example/c');
    expect(remoteUrl(page(), none, undefined)).toBeNull();
    expect(remoteUrl(page({ collectorBlocked: true }), none, 'https://c.example/e')).toBeNull();
    expect(remoteUrl(page({ statsBlocked: true }), none, 'https://c.example/e')).toBeNull();
    expect(remoteUrl(page(), new URLSearchParams('autoplay'), 'https://c.example/e')).toBeNull();
  });

  it('boots on the built-in numbers without a public key, asking nothing', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const analytics = { bucket: 3, cfg: '' } as Analytics;
    const before = [...BALANCE.waves.ramp];
    await applyAtBoot(startRemote(page(), none, null), analytics);
    expect(analytics.cfg).toBe('');
    expect(activeRemote()).toBeNull();
    expect(BALANCE.waves.ramp).toEqual(before);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('puts the kept table into this launch and names it on events', async () => {
    const { privateJwk, publicJwk } = await generateKeys();
    const env = await signTable({ id: 'ramp5', set: { 'waves.ramp': [5, 7, 8, 9] } }, privateJwk);
    const analytics = { bucket: 3, cfg: '' } as Analytics;
    await applyAtBoot(startRemote(page({}, { [REMOTE_KEY]: JSON.stringify(env) }), none, publicJwk), analytics);
    expect(analytics.cfg).toBe('ramp5');
    expect(BALANCE.waves.ramp).toEqual([5, 7, 8, 9]);
    applyRemote(null);
    expect(BALANCE.waves.ramp).toEqual([6, 7, 8, 9]);
  });

  it("gives a player who has not answered the privacy question yet their bucket's arm from the first launch", async () => {
    const { privateJwk, publicJwk } = await generateKeys();
    const raw = { id: 'ab', set: {}, buckets: { '0-4': { 'flags.chapterCards': false } } };
    const env = await signTable(raw, privateJwk);
    const analytics = new Analytics(new SafeStore(null), [], '1', 'web', undefined, undefined, 'hold');
    expect(analytics.playerId).toBeNull();
    await applyAtBoot(startRemote(page({}, { [REMOTE_KEY]: JSON.stringify(env) }), none, publicJwk), analytics);
    expect(analytics.cfg).toBe(analytics.bucket <= 4 ? 'ab:0-4' : 'ab');
  });
});
