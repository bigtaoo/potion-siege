import { describe, expect, it } from 'vitest';
import type { Platform } from '../platform/types';
import { webAdFree } from './adFree';

function host(extra: Partial<Platform> = {}) {
  const calls: string[] = [];
  const p = {
    rewardedAvailable: () => false,
    rewardedHosted: () => false,
    rewarded: () => (calls.push('rewarded'), Promise.resolve(false)),
    midgame: () => (calls.push('midgame'), Promise.resolve()),
    payments: () => Promise.resolve(null),
    ...extra,
  } as unknown as Platform;
  return { p, calls };
}

describe('no ads on the web', () => {
  it('skips the ads and hands over the rewards while noads is owned', async () => {
    let owned = false;
    const { p, calls } = host();
    webAdFree(p, () => owned);
    expect(await p.rewarded(() => {})).toBe(false);
    await p.midgame(() => {});
    expect(calls).toEqual(['rewarded', 'midgame']);
    owned = true;
    expect(p.rewardedAvailable()).toBe(true);
    expect(p.rewardedHosted?.()).toBe(true);
    expect(await p.rewarded(() => {})).toBe(true);
    await p.midgame(() => {});
    expect(calls).toEqual(['rewarded', 'midgame']);
  });

  it('leaves iOS (its own store) and hosts that sell nothing alone', () => {
    for (const extra of [{ store: {} as Platform['store'] }, { payments: undefined }]) {
      const { p } = host(extra);
      const before = p.rewarded;
      webAdFree(p, () => true);
      expect(p.rewarded).toBe(before);
    }
  });
});
