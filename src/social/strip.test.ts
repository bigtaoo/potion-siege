import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDoc, type FakeEl } from '../view/feedbackDom';
import { ServerBoard } from '../board/serverBoard';
import type { Battle } from '../sim/battle';
import type { Game } from '../app';
import { applyRemote } from '../sim/remote';
import type { Answer, FriendList, SocialApi } from './api';
import { endStrip, MAX_TO, pickFriends } from './endStrip';
import { INVITE_KEY, invited, inviteAsk, resetInvite } from './invite';
import { portalInvite } from './portal';

const shared = vi.hoisted(() => ({ png: null as Blob | null, out: vi.fn((..._a: unknown[]) => Promise.resolve('shown')) }));
vi.mock('./shareCard', () => ({ factsOf: () => ({}), sharePng: () => Promise.resolve(shared.png) }));
vi.mock('./shareOut', () => ({ shareOut: shared.out }));
vi.mock('../sim/replay', () => ({ takeReplay: () => ({ v: 9 }) }));

afterEach(() => {
  shared.out.mockClear();
  resetInvite();
  vi.unstubAllGlobals();
});

const buttons = (doc: FakeDoc): FakeEl[] => doc.body.all().filter((e) => e.tagName === 'button');
const tap = (doc: FakeDoc, text: string): void => {
  const b = buttons(doc).find((e) => (e.textContent ?? '').includes(text));
  if (!b) throw new Error(`no button ${text}: ${buttons(doc).map((e) => e.textContent).join(', ')}`);
  b.onclick?.();
};
const flush = () => new Promise((r) => setTimeout(r, 0));

const board = (key = true) =>
  new ServerBoard('https://c.test/l', { copyKey: () => (key ? { id: 'i', token: 't' } : null), flush: () => {} }, { later: () => 0 }, 'web');
const battle = { wave: 12, time: 900, result: 'won', setup: { stage: 3 } } as unknown as Battle;

function game(over: { endless?: boolean; revived?: boolean; name?: string; result?: boolean; challenge?: boolean; autoplay?: boolean } = {}) {
  const tracked: string[] = [];
  const session = {
    battle,
    endless: over.endless ? { week: '2026-W50' } : null,
    revived: !!over.revived,
    stars: null,
    strip: null as { close(): void } | null,
    challenge: over.challenge ? {} : null,
  };
  const g = {
    session,
    save: { endless: { best: 14 } },
    flow: { is: (s: string) => s === 'result' && over.result !== false },
    platform: { name: over.name ?? 'web', leaderboard: board() },
    analytics: { track: (n: string) => void tracked.push(n) },
    app: { renderer: {} },
    autoplay: !!over.autoplay,
  } as unknown as Game;
  return { g, session, tracked };
}

describe('the result strip', () => {
  it('a tower run not revived offers share and a duel', async () => {
    const doc = new FakeDoc();
    const { g, session } = game({ endless: true });
    await endStrip(g, battle, doc.asDocument());
    expect(buttons(doc).map((b) => b.textContent)).toEqual(['↗ Share', '⚔ Challenge friends']);
    expect(session.strip).not.toBeNull();
    await endStrip(g, battle, doc.asDocument());
    expect(buttons(doc)).toHaveLength(2);
    session.strip?.close();
    expect(buttons(doc)).toHaveLength(0);
    expect(session.strip).toBeNull();
  });
  it('a run sent as a duel loses its Challenge button', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve({ status: 200, json: () => Promise.resolve({ ...friends, cid: 'c' }) }));
    const doc = new FakeDoc();
    const { g } = game({ endless: true });
    await endStrip(g, battle, doc.asDocument());
    tap(doc, 'Challenge');
    await flush();
    tap(doc, 'Brave');
    tap(doc, 'Send');
    await flush();
    expect(buttons(doc).map((b) => b.textContent)).toEqual(['↗ Share']);
  });
  it('a stage, a revived run or Yandex shares only', async () => {
    for (const over of [{}, { endless: true, revived: true }, { endless: true, name: 'yandex' }]) {
      const doc = new FakeDoc();
      await endStrip(game(over).g, battle, doc.asDocument());
      expect(buttons(doc).map((b) => b.textContent)).toEqual(['↗ Share']);
    }
  });
  it('none on a lost stage, a daily challenge or autoplay', async () => {
    const lost = { ...battle, result: 'lost' } as Battle;
    for (const [over, b] of [[{}, lost], [{ challenge: true }, battle], [{ endless: true, autoplay: true }, battle]] as const) {
      const doc = new FakeDoc();
      await endStrip(game(over).g, b, doc.asDocument());
      expect(doc.body.children).toHaveLength(0);
    }
    const doc = new FakeDoc();
    const { g, session } = game({ endless: true });
    session.battle = lost;
    await endStrip(g, lost, doc.asDocument());
    expect(buttons(doc)).toHaveLength(2);
  });
  it('none while the social kill switch is off', async () => {
    applyRemote({ id: 'off', set: { 'flags.social': false } });
    try {
      const doc = new FakeDoc();
      await endStrip(game({ endless: true }).g, battle, doc.asDocument());
      expect(doc.body.children).toHaveLength(0);
    } finally {
      applyRemote(null);
    }
  });
  it('none once the result screen is gone', async () => {
    const doc = new FakeDoc();
    await endStrip(game({ result: false }).g, battle, doc.asDocument());
    expect(doc.body.children).toHaveLength(0);
  });
  it('shares the picture and counts how', async () => {
    const doc = new FakeDoc();
    const { g, tracked } = game({ endless: true });
    await endStrip(g, battle, doc.asDocument());
    tap(doc, 'Share');
    await flush();
    expect(shared.out).not.toHaveBeenCalled();
    shared.png = {} as Blob;
    tap(doc, 'Share');
    await flush();
    expect(shared.out).toHaveBeenCalledWith(shared.png, 'potion-siege.png', 'Potion Siege: Wave 12 in the tower', true);
    expect(tracked).toEqual(['share']);
  });
});

const friends: FriendList = {
  me: null,
  friends: ['A', 'B', 'C', 'D', 'E', 'F'].map((c, i) => ({ tag: `${c}00000`, name: [i, i, i], endless: 0, stars: 0, day: '' })),
};
function api(list: Answer<FriendList>, sent: Answer<{ cid: string }> = { ok: true, doc: { cid: 'c' } }) {
  const send = vi.fn((_to: readonly string[], _w: string, _r: unknown) => Promise.resolve(sent));
  return { api: { friends: () => Promise.resolve(list), send } as unknown as SocialApi, send };
}

describe('sending a duel', () => {
  it('ticks up to five friends and sends the run', async () => {
    const doc = new FakeDoc();
    const { g, tracked } = game({ endless: true });
    const { api: a, send } = api({ ok: true, doc: friends });
    const sent = vi.fn();
    const sheet = await pickFriends(g, a, battle, '2026-W50', '{"s":1}', doc.asDocument(), sent);
    expect(buttons(doc).find((b) => b.textContent === 'Send')).toMatchObject({ disabled: true });
    for (const n of ['Brave', 'Bubbly', 'Clever', 'Cosmic', 'Crimson', 'Dizzy']) tap(doc, n);
    expect(buttons(doc).filter((b) => b.textContent?.startsWith('☑'))).toHaveLength(MAX_TO);
    tap(doc, 'Bubbly');
    expect(buttons(doc).filter((b) => b.textContent?.startsWith('☑'))).toHaveLength(MAX_TO - 1);
    tap(doc, 'Send');
    await flush();
    expect(send).toHaveBeenCalledWith(['A00000', 'C00000', 'D00000', 'E00000'], '2026-W50', { save: '{"s":1}', replay: { v: 9 }, wave: 12, ticks: 900 });
    expect(tracked).toEqual(['duel_send']);
    expect(sheet.open).toBe(false);
    expect(sent).toHaveBeenCalledTimes(1);
  });
  it('says why it failed and lets the player try again', async () => {
    const doc = new FakeDoc();
    const { api: a } = api({ ok: true, doc: friends }, { ok: false, why: 'busy' });
    const sent = vi.fn();
    const sheet = await pickFriends(game().g, a, battle, 'w', '{}', doc.asDocument(), sent);
    tap(doc, 'Brave');
    tap(doc, 'Send');
    await flush();
    expect(doc.body.find('ps-so-oops')?.textContent).toBe('Too many tries today. Try again tomorrow.');
    expect(sheet.open).toBe(true);
    expect(buttons(doc).find((b) => b.textContent === 'Send')).toMatchObject({ disabled: false });
    expect(sent).not.toHaveBeenCalled();
  });
  it('with no friends, or no list', async () => {
    const doc = new FakeDoc();
    await pickFriends(game().g, api({ ok: true, doc: { me: null, friends: [] } }).api, battle, 'w', '{}', doc.asDocument());
    expect(doc.body.text()).toContain('Add friends first.');
    const doc2 = new FakeDoc();
    await pickFriends(game().g, api({ ok: false, why: 'offline' }).api, battle, 'w', '{}', doc2.asDocument());
    expect(doc2.body.text()).toContain('No connection');
  });
});

describe('an invite link', () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  });
  const portal = (param: string | null) => vi.stubGlobal('CrazyGames', { SDK: { game: { getInviteParam: () => param } } });
  const host = (param: string | null) => {
    portal(param);
    return { platform: { name: 'crazygames' } } as unknown as Game;
  };
  const invite = (g: Game, param = 'f-ABCDEF12') => {
    (g.platform as { name: string }).name = 'crazygames';
    portal(param);
  };
  it('reads the web address first, then the portal', () => {
    expect(invited(host(null), '?payload=f-ABCDEF12')).toBe('ABCDEF12');
    expect(invited(host('f-ZZZZ1234'), '')).toBe('ZZZZ1234');
    expect(invited(host('nope'), '?payload=x')).toBeNull();
    expect(invited({ platform: {} } as unknown as Game, '')).toBeNull();
  });
  it('asks the portal only on CrazyGames, and a throw is no answer', () => {
    vi.stubGlobal('CrazyGames', { SDK: { game: { getInviteParam: () => 'f-ZZZZ1234', inviteLink: () => { throw new Error('off'); } } } });
    const on = { platform: { name: 'crazygames' } } as unknown as Game;
    expect(portalInvite({ platform: { name: 'web' } } as unknown as Game)).toBeUndefined();
    expect(portalInvite(on)).toBe('f-ZZZZ1234');
    expect(portalInvite(on, { payload: 'f-A' })).toBeUndefined();
  });
  it('asks before it adds, once a page', async () => {
    const doc = new FakeDoc();
    const add = vi.fn(() => Promise.resolve({ status: 200, json: () => Promise.resolve({ me: null, friends: [] }) }));
    vi.stubGlobal('fetch', add);
    const { g, tracked } = game();
    invite(g);
    await inviteAsk(g, doc.asDocument());
    expect(doc.body.text()).toContain('Add the player with friend code ABCD-EF12?');
    expect(add).not.toHaveBeenCalled();
    tap(doc, 'Add');
    await flush();
    await flush();
    expect(add).toHaveBeenCalledTimes(1);
    expect(tracked).toEqual(['friend_add']);
    await inviteAsk(g, new FakeDoc().asDocument());
    expect(add).toHaveBeenCalledTimes(1);
  });
  it('a code answered is not asked again on a later visit (the portal keeps its parameter)', async () => {
    const { g } = game();
    invite(g);
    const doc = new FakeDoc();
    await inviteAsk(g, doc.asDocument());
    tap(doc, 'Cancel');
    expect(kept.get(INVITE_KEY)).toBe('ABCDEF12');
    resetInvite(); // a new page
    const again = new FakeDoc();
    await inviteAsk(g, again.asDocument());
    expect(again.body.children).toHaveLength(0);
    // another friend's code is asked
    invite(g, 'f-ZZZZ1234');
    await inviteAsk(g, again.asDocument());
    expect(again.body.text()).toContain('ZZZZ-1234');
  });
  it('waits for a saved copy and a real player', async () => {
    const doc = new FakeDoc();
    const { g } = game();
    invite(g);
    (g.platform as { leaderboard: unknown }).leaderboard = board(false);
    await inviteAsk(g, doc.asDocument());
    expect(doc.body.children).toHaveLength(0);
    (g.platform as { leaderboard: unknown }).leaderboard = board();
    (g as { autoplay: boolean }).autoplay = true;
    await inviteAsk(g, doc.asDocument());
    expect(doc.body.children).toHaveLength(0);
  });
  it('asks nothing while the social kill switch is off', async () => {
    applyRemote({ id: 'off', set: { 'flags.social': false } });
    try {
      const doc = new FakeDoc();
      const { g } = game();
      invite(g);
      await inviteAsk(g, doc.asDocument());
      expect(doc.body.children).toHaveLength(0);
    } finally {
      applyRemote(null);
    }
  });
});
