import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { SAVE_KEY } from '../../game/keys';
import { MIRROR_KEY } from '../../save/saveMirror';
import { saveWith } from '../../save/testSaves';
import { fakeYsdk, type FakeOpts, type FakeYsdk } from './testYsdk';
import { COLLECTOR_ON_YANDEX, YandexPlatform } from './YandexPlatform';
import { YandexSdk } from './ysdk';

beforeAll(() => {
  (globalThis as { location?: unknown }).location ??= { search: '' };
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** Stand-ins for the page's document and window that keep their listeners. */
function page() {
  const on = new Map<string, () => void>();
  const doc = { visibilityState: 'visible', addEventListener: (e: string, fn: () => void) => void on.set(`doc:${e}`, fn) };
  const win = { addEventListener: (e: string, fn: () => void) => void on.set(`win:${e}`, fn) };
  return { doc, win, fire: (e: string) => on.get(e)?.() };
}

const YANDEX_HOST = 'app-123.games.s3.yandex.net';

async function platform(f: FakeYsdk | null, p = page(), host = YANDEX_HOST) {
  const sdk = new YandexSdk(f?.global ?? {}, () => new Promise<void>(() => {}));
  return YandexPlatform.create(sdk, p.doc as unknown as Document, p.win as unknown as Window, host);
}

/** A localStorage look-alike. */
function memory() {
  const map = new Map<string, string>();
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
}

const signedIn: FakeOpts = { player: { id: 'y1', signedIn: true } };

describe('YandexPlatform', () => {
  it('counts only the Yandex host as Yandex: the dev proxy on this machine and no SDK stay web', async () => {
    expect((await platform(fakeYsdk())).name).toBe('yandex');
    expect((await platform(fakeYsdk(), page(), 'localhost')).name).toBe('web');
    expect((await platform(null)).name).toBe('web');
  });

  it('keeps our collector off on Yandex, and offers no links out', async () => {
    expect(COLLECTOR_ON_YANDEX).toBe(false);
    const p = await platform(fakeYsdk());
    expect([p.collectorBlocked, p.openUrl]).toEqual([true, undefined]);
    expect((await platform(null)).collectorBlocked).toBe(false);
  });

  it("reads the save from the player's data at boot and writes it back when the page hides", async () => {
    const f = fakeYsdk({ stored: { [SAVE_KEY]: saveWith(2) } });
    const pg = page();
    const p = await platform(f, pg);
    expect(p.storage.getItem(SAVE_KEY)).toBe(saveWith(2));
    p.storage.setItem(SAVE_KEY, saveWith(3));
    expect(f.saved).toEqual([]);
    pg.fire('win:pagehide');
    await Promise.resolve();
    expect(f.saved.length).toBe(1);
    expect(f.saved[0][0][SAVE_KEY]).toBe(saveWith(3));
    expect(f.saved[0][1]).toBe(true);
  });

  it('gathers writes into one setData call', async () => {
    vi.useFakeTimers();
    const f = fakeYsdk();
    const p = await platform(f);
    p.storage.setItem('a', '1');
    p.storage.setItem('b', '2');
    await vi.runAllTimersAsync();
    expect(f.saved.map(([d, now]) => [d.a, d.b, now])).toEqual([['1', '2', false]]);
  });

  it("keeps the save on the device without a player, and brings it back from our copy when Yandex's data lost it", async () => {
    const local = memory();
    vi.stubGlobal('window', { localStorage: local });
    const alone = await platform(fakeYsdk({ player: null }));
    alone.storage.setItem(SAVE_KEY, saveWith(4));
    expect(local.map.get(SAVE_KEY)).toBe(saveWith(4));
    const f = fakeYsdk(signedIn);
    const first = await platform(f);
    first.storage.setItem(SAVE_KEY, saveWith(5));
    expect(local.map.has(MIRROR_KEY)).toBe(true);
    // the player's data comes back empty: the device's copy restores the save
    const again = await platform(fakeYsdk(signedIn));
    expect([again.storage.getItem(SAVE_KEY), again.sessionProps().restored]).toEqual([saveWith(5), 'mirror']);
  });

  it("uses Yandex's safe storage over the browser's when there is one", async () => {
    const browser = memory();
    vi.stubGlobal('window', { localStorage: browser });
    const safe = memory();
    const p = await platform(fakeYsdk({ player: null, storage: safe }));
    p.storage.setItem(SAVE_KEY, saveWith(6));
    expect([safe.map.get(SAVE_KEY), browser.map.size]).toEqual([saveWith(6), 0]);
    const withPlayer = await platform(fakeYsdk({ ...signedIn, storage: safe }));
    withPlayer.storage.setItem(SAVE_KEY, saveWith(7));
    expect(safe.map.has(MIRROR_KEY)).toBe(true);
    expect(browser.map.size).toBe(0);
  });

  it('sends LoadingAPI.ready once, and no gameplay start before it', async () => {
    const f = fakeYsdk();
    const p = await platform(f);
    p.gameplayStart();
    expect(f.calls).toEqual([]);
    p.loaded();
    p.loaded();
    p.gameplayStart();
    p.gameplayStop();
    p.gameplayStop();
    expect(f.calls).toEqual(['ready', 'start', 'stop']);
  });

  it("silences the game and opens its pause on the platform's pause and on a hidden tab", async () => {
    const f = fakeYsdk();
    const pg = page();
    const p = await platform(f, pg);
    const muted: boolean[] = [];
    let opened = 0;
    p.onHostMute((m) => muted.push(m));
    p.onHostPause(() => opened++);
    f.emit('game_api_pause');
    f.emit('game_api_resume');
    pg.doc.visibilityState = 'hidden';
    pg.fire('doc:visibilitychange');
    expect([muted, opened]).toEqual([[false, true, false], 2]);
  });

  it('stops gameplay for an ad of ours, silenced, without opening the pause, and starts it after', async () => {
    const f = fakeYsdk();
    const p = await platform(f);
    const muted: boolean[] = [];
    let opened = 0;
    let started = 0;
    p.onHostMute((m) => muted.push(m));
    p.onHostPause(() => opened++);
    p.loaded();
    p.gameplayStart();
    const paid = p.rewarded(() => started++);
    f.ads[0].cb.onOpen?.();
    f.emit('game_api_pause');
    f.ads[0].cb.onRewarded?.();
    f.ads[0].cb.onClose?.();
    f.emit('game_api_resume');
    expect(await paid).toBe(true);
    const mid = p.midgame(() => started++);
    f.ads[1].cb.onClose?.();
    await mid;
    expect([started, opened]).toEqual([1, 0]);
    expect(f.calls).toEqual(['ready', 'start', 'stop', 'start', 'stop', 'start']);
    expect(muted[muted.length - 1]).toBe(false);
    expect(muted).toContain(true);
  });

  it('offers rewarded ads only when the SDK can show them', async () => {
    expect((await platform(fakeYsdk())).rewardedAvailable()).toBe(true);
    expect((await platform(fakeYsdk({ noAds: true }))).rewardedAvailable()).toBe(false);
    expect((await platform(null)).rewardedAvailable()).toBe(false);
  });

  it("puts Yandex's language first", async () => {
    expect((await platform(fakeYsdk({ lang: 'tr' }))).languages()[0]).toBe('tr');
    expect((await platform(null)).languages()[0]).not.toBe('tr');
  });

  it('names the domain, the device and the sign-in for session_start', async () => {
    expect((await platform(fakeYsdk({ tld: 'com' }))).sessionProps()).toEqual({ sdk: 'yandex/com', yaDevice: 'desktop', signedIn: false, restored: 'none' });
    expect((await platform(null)).sessionProps()).toEqual({ sdk: 'yandex/none', yaDevice: '?', signedIn: false, restored: 'none' });
    expect((await platform(fakeYsdk(signedIn))).sessionProps()).toMatchObject({ signedIn: true });
  });

  it("shows Yandex's boards and puts a signed-in player's scores on them", async () => {
    const f = fakeYsdk({ ...signedIn, entries: [{ rank: 1, score: 9, player: { publicName: 'Ann', uniqueID: 'y1' } }] });
    const p = await platform(f);
    p.leaderboard?.submit({ endless: 4, stars: 0 });
    expect(await p.leaderboard?.top('endless')).toMatchObject({ rows: [{ rank: 1, name: 'Ann', score: 9, me: true }] });
    expect(f.scores).toEqual([['endless', 4]]);
    expect(await p.leaderboard?.top('weekly')).toBeNull();
    expect((await platform(null)).leaderboard).toBeNull();
  });
});
