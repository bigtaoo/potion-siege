import { describe, expect, it } from 'vitest';
import { fakeYsdk, type FakeOpts } from './testYsdk';
import { AD_PLAY_MS, AD_START_MS, YandexSdk, type YaGlobal } from './ysdk';

const never = () => new Promise<void>(() => {});

/** Timers a test fires by hand. */
function handTimers() {
  const pending = new Map<number, { fn: () => void; ms: number }>();
  let next = 0;
  return {
    pending,
    timers: { set: (fn: () => void, ms: number) => (pending.set(++next, { fn, ms }), next), clear: (t: unknown) => void pending.delete(t as number) },
    fire: (ms: number) => [...pending.entries()].filter(([, t]) => t.ms === ms).forEach(([id, t]) => (pending.delete(id), t.fn())),
  };
}

async function ready(opts: FakeOpts = {}, timers = handTimers().timers) {
  const f = fakeYsdk(opts);
  const sdk = new YandexSdk(f.global, never, timers);
  expect(await sdk.init()).toBe(true);
  return { f, sdk };
}

describe('YandexSdk', () => {
  it('is a no-op without the script, and false when init throws or never answers', async () => {
    const none = new YandexSdk({}, never);
    expect(await none.init()).toBe(false);
    expect([none.isReady(), none.language(), none.accountId(), none.adsHosted(), await none.rewarded()]).toEqual([false, null, null, false, false]);
    none.ready();
    none.gameplay(true);
    void none.save(new Map([['a', '1']]), true);
    expect(await none.load()).toEqual(new Map());
    expect(await none.entries('stars', { quantityTop: 1, includeUser: false, quantityAround: 1 })).toBeNull();
    const throws: YaGlobal = { YaGames: { init: () => Promise.reject(new Error('blocked')) } };
    expect(await new YandexSdk(throws, never).init()).toBe(false);
    const silent: YaGlobal = { YaGames: { init: () => new Promise(() => {}) } };
    expect(await new YandexSdk(silent, async () => {}).init()).toBe(false);
  });

  it('reads the language, the domain and the device', async () => {
    const { sdk } = await ready({ lang: 'tr', tld: 'com.tr' });
    expect([sdk.language(), sdk.tld(), sdk.appId(), sdk.deviceType()]).toEqual(['tr', 'com.tr', '123', 'desktop']);
  });

  it('stays up without a player, and names an account only when signed in', async () => {
    const lost = await ready({ player: null });
    expect([lost.sdk.isReady(), lost.sdk.hasPlayer(), lost.sdk.accountId()]).toEqual([true, false, null]);
    expect((await ready()).sdk.accountId()).toBeNull();
    expect((await ready({ player: { id: 'y1', signedIn: true } })).sdk.accountId()).toBe('y1');
  });

  it('reads the stored data as strings and writes the whole object back', async () => {
    const { f, sdk } = await ready({ stored: { 'mb.save': '{"v":1}', n: 3, gone: null } });
    expect(await sdk.load()).toEqual(new Map([['mb.save', '{"v":1}'], ['n', '3']]));
    void sdk.save(new Map([['a', '1'], ['b', '2']]), true);
    await Promise.resolve();
    expect(f.saved).toEqual([[{ a: '1', b: '2' }, true]]);
  });

  it('sends the loading and gameplay signals and hears the pause', async () => {
    const { f, sdk } = await ready();
    const seen: boolean[] = [];
    sdk.onPause((p) => seen.push(p));
    sdk.ready();
    sdk.gameplay(true);
    sdk.gameplay(false);
    f.emit('game_api_pause');
    f.emit('game_api_resume');
    expect([f.calls, seen]).toEqual([['ready', 'start', 'stop'], [true, false]]);
  });

  it('pays a rewarded video only once it rewarded and closed', async () => {
    const { f, sdk } = await ready();
    let started = 0;
    const paid = sdk.rewarded(() => started++);
    f.ads[0].cb.onOpen?.();
    f.ads[0].cb.onRewarded?.();
    f.ads[0].cb.onClose?.();
    expect([await paid, started]).toEqual([true, 1]);
    const skipped = sdk.rewarded();
    f.ads[1].cb.onOpen?.();
    f.ads[1].cb.onClose?.();
    expect(await skipped).toBe(false);
    const failed = sdk.rewarded();
    f.ads[2].cb.onError?.(new Error('no fill'));
    expect(await failed).toBe(false);
  });

  it('ends a fullscreen ad on close, error or offline', async () => {
    const { f, sdk } = await ready();
    for (const end of ['onClose', 'onError', 'onOffline'] as const) {
      const ad = sdk.interstitial();
      f.ads[f.ads.length - 1].cb[end]?.();
      await ad;
    }
    expect(f.ads.map((a) => a.kind)).toEqual(['fullscreen', 'fullscreen', 'fullscreen']);
  });

  it('gives up an ad that never opens or never closes, and an earlier one for a new one', async () => {
    const t = handTimers();
    const { f, sdk } = await ready({}, t.timers);
    const quiet = sdk.rewarded();
    t.fire(AD_START_MS);
    expect(await quiet).toBe(false);
    const stuck = sdk.rewarded();
    f.ads[1].cb.onOpen?.();
    f.ads[1].cb.onRewarded?.();
    t.fire(AD_PLAY_MS);
    expect(await stuck).toBe(false);
    const first = sdk.rewarded();
    const second = sdk.rewarded();
    expect(await first).toBe(false);
    // the first ad's late callbacks change nothing
    f.ads[2].cb.onRewarded?.();
    f.ads[2].cb.onClose?.();
    f.ads[3].cb.onClose?.();
    expect(await second).toBe(false);
    expect(t.pending.size).toBe(0);
  });

  it('fails an ad whose call throws', async () => {
    const f = fakeYsdk();
    const sdk = new YandexSdk(f.global, never, handTimers().timers);
    await sdk.init();
    const adv = (await (f.global.YaGames!.init!() as Promise<{ adv: Record<string, unknown> }>)).adv;
    adv.showRewardedVideo = () => {
      throw new Error('boom');
    };
    expect(await sdk.rewarded()).toBe(false);
  });

  it('writes and reads boards through the new API or the older one', async () => {
    for (const oldBoards of [false, true]) {
      const entries = [{ rank: 1, score: 9, player: { publicName: 'Ann', uniqueID: 'a' } }, { rank: 2, score: 'x' }, null];
      const { f, sdk } = await ready({ oldBoards, entries });
      await sdk.setScore('stars', 12);
      const opts = { quantityTop: 10, includeUser: true, quantityAround: 1 };
      expect(await sdk.entries('stars', opts)).toEqual([{ id: 'a', name: 'Ann', score: 9, rank: 1 }]);
      expect([f.scores, f.queries]).toEqual([[['stars', 12]], [['stars', opts]]]);
    }
  });
});
