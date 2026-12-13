import { afterEach, describe, expect, it, vi } from 'vitest';
import { FakeDoc, type FakeEl } from '../view/feedbackDom';
import { ServerBoard } from '../board/serverBoard';
import type { Game } from '../app';
import type { Answer, Duel, FriendList, Inbox, SocialApi } from './api';
import { FriendNotes } from './notes';
import { openSocial, SocialPanel } from './open';
import { Sheet } from './sheet';
import { applyRemote } from '../sim/remote';
import { REPLAY_VERSION } from '../sim/replay';
import { ARMY_VIEW } from '../view/armyView';

const played = vi.hoisted(() => vi.fn());
vi.mock('./duelPlay', () => ({ playDuel: played, duelEnd: vi.fn() }));

afterEach(() => {
  applyRemote(null);
  played.mockReset();
  vi.unstubAllGlobals();
});

const buttons = (doc: FakeDoc): FakeEl[] => doc.body.all().filter((e) => e.tagName === 'button');
const tap = (doc: FakeDoc, text: string, nth = 0): void => {
  const b = buttons(doc).filter((e) => (e.textContent ?? '') === text)[nth];
  if (!b) throw new Error(`no button ${text}: ${buttons(doc).map((e) => e.textContent).join(', ')}`);
  b.onclick?.();
};
const flush = () => new Promise((r) => setTimeout(r, 0));

const me = { code: 'ABCDEF12', name: [2, 4, 42], wins: 3, tag: 'ME0000' };
const list = (n = 2): FriendList => ({
  me,
  friends: Array.from({ length: n }, (_, i) => ({
    ...{ tag: `F0000${i}`, name: [i, i, i], endless: 10 + i, stars: i * 5, day: i ? '2026-12-08' : '' },
    ...(i ? {} : { fresh: true as const }),
  })),
});
const duel: Duel = {
  cid: 'c1',
  mine: false,
  week: 'w',
  seed: 1,
  remote: null,
  version: REPLAY_VERSION,
  expires: 3 * 86_400_000,
  a: { tag: 'F00000', name: [0, 0, 0], state: 'ok', wave: 8 },
  to: [{ tag: 'ME0000', name: null, state: 'open' }],
};

function fake(start: Answer<FriendList> = { ok: true, doc: list() }, inbox: Answer<Inbox> = { ok: true, doc: { duels: [duel], wins: 4 } }) {
  const calls: unknown[][] = [];
  const api = {
    friends: vi.fn((op: string, more?: unknown) => {
      calls.push([op, more]);
      if (op === 'list') return Promise.resolve(start);
      if (op === 'add' && (more as { code: string }).code === 'ZZZZZZZZ') return Promise.resolve({ ok: false, why: 'notFound' });
      return Promise.resolve({ ok: true, doc: list(op === 'remove' || op === 'block' ? 1 : 3) });
    }),
    inbox: () => Promise.resolve(inbox),
  } as unknown as SocialApi;
  return { api, calls };
}

function panel(f = fake()) {
  const doc = new FakeDoc();
  const tracked: string[] = [];
  const g = {
    analytics: { track: (n: string) => void tracked.push(n) },
    platform: { name: 'crazygames' },
  } as unknown as Game;
  const store = new Map<string, string>();
  const notes = new FriendNotes({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) });
  const p = new SocialPanel(g, f.api, new Sheet('Friends', () => {}, doc.asDocument()), notes, () => 0);
  return { doc, p, tracked, store, calls: f.calls, g };
}

describe('the friends panel', () => {
  it('opens nothing while the social kill switch is off', async () => {
    applyRemote({ id: 'off', set: { 'flags.social': false } });
    const doc = new FakeDoc();
    expect(await openSocial({ platform: { name: 'crazygames', leaderboard: null } } as unknown as Game, doc.asDocument())).toBeNull();
    expect(doc.body.children).toHaveLength(0);
  });
  it('shows the player, the friends and the duels', async () => {
    const { doc, p } = panel();
    await p.load();
    const text = doc.body.text();
    expect(text).toContain('You: Clever Beaker 42');
    expect(text).toContain('Duel wins: 4');
    expect(text).toContain('ABCD-EF12');
    expect(text).toContain('Brave Alembic 0');
    expect(text).toContain('New');
    expect(text).toContain('Tower wave 11 · 5★ · Last played 2026-12-08');
    expect(text).toContain('From Brave Alembic 0');
    expect(text).toContain('Days left: 3');
    tap(doc, 'Play');
    expect(played).toHaveBeenCalledTimes(1);
    expect(p.sheet.open).toBe(false);
  });
  it('sets a duel up only once the army is in', async () => {
    const { doc, p } = panel();
    await p.load();
    const was = ARMY_VIEW.on;
    ARMY_VIEW.on = null;
    try {
      tap(doc, 'Play');
      expect(played).not.toHaveBeenCalled();
    } finally {
      ARMY_VIEW.on = was;
    }
    await vi.waitFor(() => expect(played).toHaveBeenCalledTimes(1));
  });
  it('adds by code, and says when a code is wrong', async () => {
    const { doc, p, tracked, calls } = panel();
    await p.load();
    const input = doc.body.all().find((e) => e.tagName === 'input' && e.placeholder === 'Friend code');
    if (!input) throw new Error('no input');
    input.value = 'abc';
    tap(doc, 'Add');
    await flush();
    expect(doc.body.find('ps-so-oops')?.textContent).toContain('8 letters');
    input.value = 'zzzz-zzzz';
    tap(doc, 'Add');
    await flush();
    expect(doc.body.text()).toContain('No player has this code.');
    const again = doc.body.all().find((e) => e.tagName === 'input' && e.placeholder === 'Friend code');
    if (!again) throw new Error('no input');
    again.value = 'qqqq-1234';
    (again.listeners.get('keydown') ?? []).forEach((fn) => fn({ key: 'Enter', stopPropagation: () => {} } as never));
    await flush();
    expect(calls).toContainEqual(['add', { code: 'QQQQ1234' }]);
    expect(tracked).toEqual(['friend_add']);
    expect(p.list?.friends).toHaveLength(3);
  });
  it('removes and blocks after asking', async () => {
    const { doc, p, calls } = panel();
    await p.load();
    tap(doc, 'Remove', 1);
    expect(doc.body.text()).toContain('Remove Bubbly Amber 1?');
    tap(doc, 'Cancel');
    expect(calls.some((c) => c[0] === 'remove')).toBe(false);
    tap(doc, 'Block');
    tap(doc, 'Yes');
    await flush();
    expect(calls).toContainEqual(['block', { tag: 'F00000' }]);
    expect(p.list?.friends).toHaveLength(1);
  });
  it('keeps a note on the platform shelf', async () => {
    const { doc, p, store } = panel();
    await p.load();
    tap(doc, '✎');
    const input = doc.body.all().find((e) => e.tagName === 'input' && e.placeholder === 'Note (only you see it)');
    if (!input) throw new Error('no note');
    input.value = 'my brother';
    tap(doc, '✓');
    expect(doc.body.text()).toContain('Brave Alembic 0 · my brother');
    expect(store.get('ps.social')).toContain('my brother');
  });
  it('a new code after asking, and a new name', async () => {
    const { doc, p, calls } = panel();
    await p.load();
    tap(doc, 'New code');
    tap(doc, 'Yes');
    await flush();
    tap(doc, 'New name');
    await flush();
    expect(calls.map((c) => c[0])).toEqual(['list', 'reset', 'rename']);
  });
  it('copies and sends the code with the portal invite', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('CrazyGames', { SDK: { game: { inviteLink: () => 'https://cg.test/?f' } } });
    const { doc, p } = panel();
    await p.load();
    tap(doc, 'Copy');
    await flush();
    expect(writeText).toHaveBeenCalledWith('ABCD-EF12');
    tap(doc, 'Send code');
    await flush();
    expect(writeText).toHaveBeenLastCalledWith('Add me in Potion Siege! My friend code: ABCD-EF12 https://cg.test/?f');
    vi.stubGlobal('navigator', { share, clipboard: { writeText: () => Promise.reject(new Error('no')) } });
    tap(doc, 'Send code');
    await flush();
    expect(share).toHaveBeenCalledWith({ text: 'Add me in Potion Siege! My friend code: ABCD-EF12', url: 'https://cg.test/?f' });
    tap(doc, 'Copy');
    await flush();
    expect(doc.body.find('ps-so-oops')?.textContent).toBe('That did not work. Try again later.');
  });
  it('with no list, no inbox, no friends', async () => {
    const a = panel(fake({ ok: false, why: 'offline' }));
    await a.p.load();
    expect(a.doc.body.text()).toContain('No connection');
    const b = panel(fake({ ok: true, doc: { me: null, friends: [] } }, { ok: false, why: 'offline' }));
    await b.p.load();
    expect(b.doc.body.text()).toContain('No friends yet');
    expect(b.doc.body.text()).toContain('No connection');
  });
  it('says what it keeps before the first code', async () => {
    const { doc, p, calls, g } = panel(fake({ ok: true, doc: { me: null, friends: [] } }));
    const opened: string[] = [];
    (g.platform as { openUrl?: (u: string) => void }).openUrl = (u) => void opened.push(u);
    await p.load();
    expect(doc.body.text()).toContain('Friends keeps your friend code');
    tap(doc, 'Privacy policy');
    expect(opened).toEqual(['https://p.gamestao.com/privacy']);
    tap(doc, 'Get my friend code');
    await flush();
    expect(calls.map((c) => c[0])).toEqual(['list', 'me']);
    expect(doc.body.text()).toContain('ABCD-EF12');
    expect(doc.body.text()).not.toContain('Friends keeps');
  });
  it('shows no policy link where the host allows none (Playgama 1.2.6)', async () => {
    const { doc, p } = panel(fake({ ok: true, doc: { me: null, friends: [] } }));
    await p.load();
    expect(doc.body.text()).toContain('Friends keeps your friend code');
    expect(buttons(doc).map((b) => b.textContent)).not.toContain('Privacy policy');
  });
  it('opens only where the save has a copy on our server', async () => {
    const doc = new FakeDoc();
    const g = (leaderboard: unknown) => ({ platform: { name: 'web', leaderboard } }) as unknown as Game;
    expect(await openSocial(g(null), doc.asDocument())).toBeNull();
    expect(doc.body.text()).toContain('No connection');
    const none = new ServerBoard('https://c.test/l', { copyKey: () => null, flush: () => {} }, { later: () => 0 });
    const doc2 = new FakeDoc();
    expect(await openSocial(g(none), doc2.asDocument())).toBeNull();
    expect(doc2.body.text()).toContain('Play a battle first');
  });
});
