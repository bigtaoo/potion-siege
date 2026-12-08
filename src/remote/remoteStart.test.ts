import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateKeys, signTable } from '../../scripts/remoteConfig.mjs';
import type { Analytics } from '../analytics/analytics';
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
    expect(remoteUrl(page(), none, undefined)).toBeNull();
    expect(remoteUrl(page({ collectorBlocked: true }), none, 'https://c.example/e')).toBeNull();
    expect(remoteUrl(page(), new URLSearchParams('autoplay'), 'https://c.example/e')).toBeNull();
  });

  it('boots on the built-in numbers without a public key, asking nothing', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const analytics = { playerId: 'u1', cfg: '' } as Analytics;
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
    const analytics = { playerId: null, cfg: '' } as Analytics;
    await applyAtBoot(startRemote(page({}, { [REMOTE_KEY]: JSON.stringify(env) }), none, publicJwk), analytics);
    expect(analytics.cfg).toBe('ramp5');
    expect(BALANCE.waves.ramp).toEqual([5, 7, 8, 9]);
    applyRemote(null);
    expect(BALANCE.waves.ramp).toEqual([6, 7, 8, 9]);
  });
});
