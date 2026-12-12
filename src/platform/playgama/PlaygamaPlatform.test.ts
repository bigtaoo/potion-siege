import { beforeAll, describe, expect, it, vi } from 'vitest';
import { BackedBoard, hidesOurs } from '../../board/backedBoard';
import { SAVE_KEY } from '../../core/keys';
import { MIRROR_KEY } from '../../save/saveMirror';
import { saveWith } from '../../save/testSaves';
import { statsOff } from '../types';
import { PlaygamaBridge } from './bridge';
import { KEYS, PlaygamaPlatform } from './PlaygamaPlatform';
import { fakeBridge, type FakeBridge } from './testBridge';

beforeAll(() => {
  (globalThis as { location?: unknown }).location ??= { search: '' };
});

/** Stand-ins for the page's document and window that keep their listeners. */
function page() {
  const on = new Map<string, () => void>();
  const doc = { visibilityState: 'visible', addEventListener: (e: string, fn: () => void) => void on.set(`doc:${e}`, fn) };
  const win = { addEventListener: (e: string, fn: () => void) => void on.set(`win:${e}`, fn) };
  return { doc, win, fire: (e: string) => on.get(e)?.() };
}

async function platform(f: FakeBridge | null, p = page()) {
  const bridge = new PlaygamaBridge(f?.global ?? {}, () => new Promise<void>(() => {}));
  return PlaygamaPlatform.create(bridge, p.doc as unknown as Document, p.win as unknown as Window);
}

const tick = () => new Promise((r) => setTimeout(r, 0));

describe('PlaygamaPlatform', () => {
  it('counts only the portal as Playgama: a preview and the QA tool stay web', async () => {
    expect((await platform(fakeBridge())).name).toBe('playgama');
    for (const id of ['mock', 'qa_tool']) {
      const p = await platform(fakeBridge({ id }));
      expect([p.name, p.hostSink]).toEqual(['web', undefined]);
    }
    expect((await platform(null)).name).toBe('web');
  });

  it('keeps our collector out of the sandbox only', async () => {
    expect((await platform(fakeBridge({ id: 'playgama_sandbox' }))).collectorBlocked).toBe(true);
    expect((await platform(fakeBridge())).collectorBlocked).toBe(false);
  });

  it("sends none of our play statistics but keeps the uploads and only the host's boards (1.2.5)", async () => {
    vi.stubEnv('VITE_ANALYTICS_URL', 'https://c.example/e');
    vi.stubGlobal('location', { search: '', hostname: 'game.example', protocol: 'https:' });
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    try {
      const p = await platform(fakeBridge());
      expect([p.statsBlocked, statsOff(p)]).toEqual([true, true]);
      expect(hidesOurs(p.leaderboard)).toBe(true);
      expect((p.leaderboard as BackedBoard).boards).toEqual(['endless', 'stars']);
      expect(((await platform(null)).leaderboard as BackedBoard).boards).toEqual([]);
    } finally {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    }
  });

  it('reads every kept key through Bridge at boot and saves back through it', async () => {
    const f = fakeBridge({ stored: { [SAVE_KEY]: '{"v":1}' } });
    const p = await platform(f);
    expect(p.storage.getItem(SAVE_KEY)).toBe('{"v":1}');
    p.storage.setItem(SAVE_KEY, '{"v":2}');
    await tick();
    expect(f.saved).toEqual([[[SAVE_KEY], ['{"v":2}']]]);
    expect(KEYS).toContain(SAVE_KEY);
  });

  it("keeps our save copies in Bridge's store, never the browser's, and brings the save back from them", async () => {
    const touched: string[] = [];
    const spy = { getItem: (k: string) => (touched.push(k), null), setItem: (k: string) => void touched.push(k) };
    vi.stubGlobal('window', { localStorage: spy });
    try {
      const f = fakeBridge();
      const first = await platform(f);
      first.storage.setItem(SAVE_KEY, saveWith(3));
      await tick();
      const [keys, values] = f.saved[0];
      expect(keys).toEqual([SAVE_KEY, MIRROR_KEY]);
      // the portal's store comes back with our copies but no save
      const again = await platform(fakeBridge({ stored: { [MIRROR_KEY]: values[1] } }));
      expect([again.storage.getItem(SAVE_KEY), again.sessionProps().restored]).toEqual([saveWith(3), 'mirror']);
      expect(touched).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('sends a waiting save when the page hides or the platform pauses', async () => {
    const f = fakeBridge();
    const pg = page();
    const p = await platform(f, pg);
    p.storage.setItem('a', '1');
    pg.fire('win:pagehide');
    p.storage.setItem('b', '2');
    f.emit('pause_state_changed', true);
    expect(f.saved.map(([k]) => k)).toEqual([['a'], ['b']]);
  });

  it('sends game_ready once, and no gameplay_started before it', async () => {
    const f = fakeBridge();
    const p = await platform(f);
    p.gameplayStart();
    expect(f.messages).toEqual([]);
    p.loaded();
    p.loaded();
    p.gameplayStart();
    p.gameplayStop();
    p.gameplayStop();
    expect(f.messages).toEqual(['game_ready', 'gameplay_started', 'gameplay_stopped']);
  });

  it('is silent while either the sound switch is off or the platform pauses', async () => {
    const f = fakeBridge();
    const p = await platform(f);
    const muted: boolean[] = [];
    p.onHostMute((m) => muted.push(m));
    f.emit('pause_state_changed', true);
    f.emit('audio_state_changed', false);
    f.emit('pause_state_changed', false);
    f.emit('audio_state_changed', true);
    expect(muted).toEqual([false, true, true, true, false]);
  });

  it("opens the game's pause on each platform pause, not on its end", async () => {
    const f = fakeBridge();
    const p = await platform(f);
    let opened = 0;
    p.onHostPause(() => opened++);
    f.emit('pause_state_changed', true);
    f.emit('pause_state_changed', false);
    f.emit('pause_state_changed', true);
    expect(opened).toBe(2);
  });

  it('offers no rewarded ad under an adblocker', async () => {
    const p = await platform(fakeBridge({ adblock: true }));
    expect([p.rewardedAvailable(), p.adBlocked()]).toEqual([false, true]);
    const clean = await platform(fakeBridge());
    expect([clean.rewardedAvailable(), clean.adBlocked()]).toEqual([true, false]);
  });

  it('links to other sites only where the portal allows them (1.2.6)', async () => {
    expect((await platform(fakeBridge({ links: true }))).openUrl).toBeTypeOf('function');
    expect((await platform(fakeBridge({ links: false }))).openUrl).toBeUndefined();
    expect((await platform(fakeBridge())).openUrl).toBeUndefined();
    expect((await platform(null)).openUrl).toBeUndefined();
  });

  it("says there is a keyboard by Bridge's device type alone (1.4.7)", async () => {
    expect((await platform(fakeBridge())).keyboard).toBe(true);
    for (const device of ['mobile', 'tablet', 'tv']) expect((await platform(fakeBridge({ device }))).keyboard).toBe(false);
    expect((await platform(fakeBridge({ device: '' }))).keyboard).toBeUndefined();
  });

  it("takes Bridge's language alone, never the browser's (3.4.2): English without it", async () => {
    vi.stubGlobal('navigator', { ...navigator, languages: ['de-DE'], language: 'de-DE' });
    try {
      expect((await platform(fakeBridge({ language: 'tr' }))).languages()).toEqual(['tr']);
      expect((await platform(fakeBridge())).languages()).toEqual([]);
      expect((await platform(null)).languages()).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('names the platform, the script version and the sign-in for session_start', async () => {
    expect((await platform(fakeBridge({ id: 'playgama_sandbox' }))).sessionProps()).toEqual({ sdk: 'playgama_sandbox/2.9.0', signedIn: false, restored: 'none' });
    expect((await platform(null)).sessionProps()).toEqual({ sdk: 'none/?', signedIn: false, restored: 'none' });
    const signedIn = fakeBridge({ player: { id: 'u1', isAuthorized: true } });
    expect((await platform(signedIn)).sessionProps()).toMatchObject({ signedIn: true });
    // a guest's id is no account
    expect((await platform(fakeBridge({ player: { id: 'g1', isAuthorized: false } }))).sessionProps()).toMatchObject({ signedIn: false });
  });

  it("plays its ads through Bridge and tells the platform of an achievement", async () => {
    const f = fakeBridge();
    const p = await platform(f);
    let started = 0;
    const paid = p.rewarded(() => started++);
    for (const s of ['opened', 'rewarded', 'closed']) f.emit('rewarded_state_changed', s);
    expect(await paid).toBe(true);
    const mid = p.midgame(() => started++);
    for (const s of ['opened', 'closed']) f.emit('interstitial_state_changed', s);
    await mid;
    p.celebrate();
    expect([started, f.shown, f.messages]).toEqual([2, ['rewarded', 'interstitial'], ['player_got_achievement']]);
  });
});
