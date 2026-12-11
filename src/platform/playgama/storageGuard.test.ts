import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INVITE_KEY, NOTES_KEY, PROOF_KEY, REMOTE_KEY, RESTART_KEY, SAVE_KEY } from '../../core/keys';
import { ServerBoard } from '../../board/serverBoard';
import { markRestart, restartedLately } from '../../game/faultGuard';
import { pageLink } from '../../game/tabLock';
import { MIRROR_KEY } from '../../save/saveMirror';
import { FriendNotes, shelfOf } from '../../social/notes';
import { PlaygamaBridge } from './bridge';
import { KEYS, PlaygamaPlatform } from './PlaygamaPlatform';
import { fakeBridge, type FakeBridge } from './testBridge';

// Playgama's rule 3.2.1: a game keeps its data through Bridge only. With the browser's own storage
// replaced by proxies that note every touch and throw, the platform, its shelf and every side key
// the game keeps (proofs, invite answers, friend notes, the fault restart, the tab lock) stay off it.

let touched: string[] = [];

/** A storage that notes and refuses every use. */
const refusing = (name: string): Storage =>
  new Proxy({} as Storage, {
    get: (_, key) => {
      touched.push(`${name}.${String(key)}`);
      throw new Error(`${name} is off on Playgama`);
    },
  });

const page = () => ({ visibilityState: 'visible', addEventListener: () => {} });

async function platform(f: FakeBridge | null): Promise<PlaygamaPlatform> {
  const bridge = new PlaygamaBridge(f?.global ?? {}, () => new Promise<void>(() => {}));
  return PlaygamaPlatform.create(bridge, page() as unknown as Document, page() as unknown as Window);
}

const tick = () => new Promise((r) => setTimeout(r, 0));
const savedKeys = (f: FakeBridge) => f.saved.flatMap(([keys]) => keys);

beforeEach(() => {
  touched = [];
  const local = refusing('localStorage');
  const session = refusing('sessionStorage');
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);
  vi.stubGlobal('window', { localStorage: local, sessionStorage: session, addEventListener: () => {} });
  (globalThis as { location?: unknown }).location ??= { search: '' };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Playgama keeps the browser's storage untouched (3.2.1)", () => {
  it('reads every side key through Bridge in the one boot call', () => {
    for (const key of [SAVE_KEY, MIRROR_KEY, REMOTE_KEY, PROOF_KEY, INVITE_KEY, NOTES_KEY, RESTART_KEY]) expect(KEYS).toContain(key);
  });

  it('keeps the save, our copies and the side keys in Bridge', async () => {
    const f = fakeBridge({ stored: { [NOTES_KEY]: '{"notes":{"A1B2C3":"brother"}}' } });
    const p = await platform(f);
    expect(shelfOf(p)).toBe(p.shelf);
    p.storage.setItem(SAVE_KEY, '{"v":2}');
    const notes = new FriendNotes(shelfOf(p));
    expect(notes.get('A1B2C3')).toBe('brother');
    notes.set('D4E5F6', 'Anna');
    shelfOf(p)?.setItem(INVITE_KEY, 'ABCDEF');
    markRestart(p.shelf, 1000);
    expect(restartedLately(p.shelf, 2000)).toBe(true);
    await tick();
    expect(savedKeys(f)).toEqual(expect.arrayContaining([SAVE_KEY, NOTES_KEY, INVITE_KEY, RESTART_KEY]));
    expect(touched).toEqual([]);
  });

  it('plays from memory where Bridge never answers, never from the browser', async () => {
    const p = await platform(null);
    p.storage.setItem(SAVE_KEY, '{"v":3}');
    p.shelf.setItem(PROOF_KEY, '[]');
    expect([p.storage.getItem(SAVE_KEY), p.shelf.getItem(PROOF_KEY)]).toEqual(['{"v":3}', '[]']);
    expect(touched).toEqual([]);
  });

  it('sends proofs left from an earlier visit from the shelf, and an empty list waits for none', async () => {
    const f = fakeBridge({ stored: { [PROOF_KEY]: '[{"wave":4}]' } });
    const p = await platform(f);
    const copies = { copy: () => null, flush: () => {} } as unknown as ConstructorParameters<typeof ServerBoard>[1];
    const later = vi.fn();
    new ServerBoard('https://c.example/l', copies, { shelf: p.shelf, later }, 'playgama');
    expect(later).toHaveBeenCalledTimes(1);
    p.shelf.setItem(PROOF_KEY, '[]');
    new ServerBoard('https://c.example/l', copies, { shelf: p.shelf, later }, 'playgama');
    expect(later).toHaveBeenCalledTimes(1);
    expect(touched).toEqual([]);
  });

  it('never reads a save back from our server, while the boards still get theirs', async () => {
    vi.stubEnv('VITE_ANALYTICS_URL', 'https://c.example/e');
    vi.stubGlobal('location', { search: '', hostname: 'game.example', protocol: 'https:' });
    const asked: string[] = [];
    vi.stubGlobal('fetch', (url: string) => (asked.push(url), Promise.reject(new Error('offline'))));
    try {
      const p = await platform(fakeBridge({ player: { id: 'pg-1', isAuthorized: true } }));
      expect(p.leaderboard).not.toBeNull();
      expect(asked.filter((u) => u.includes('/s'))).toEqual([]);
      expect(touched).toEqual([]);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('locks tabs over a channel only: without one there is no lock, and no storage either', () => {
    const w = { localStorage: refusing('localStorage'), addEventListener: () => {} } as unknown as Window & typeof globalThis;
    expect(pageLink(w, false)).toBeNull();
    expect(touched).toEqual([]);
  });
});
