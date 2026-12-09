import { afterEach, describe, expect, it, vi } from 'vitest';
import { FakeDoc } from '../view/feedbackDom';
import { Battle } from '../sim/battle';
import { parseMeta } from '../sim/metaSchema';
import { activeRemote, applyRemote } from '../sim/remote';
import type { Answer, Duel, SocialApi } from './api';
import { duelEnd, playDuel, type DuelGame } from './duelPlay';
import type { DuelRun } from '../game/runSession';
import type { Game } from '../app';
import { REPLAY_VERSION } from '../sim/replay';

const home = vi.hoisted(() => vi.fn());
vi.mock('../game/homeScreen', () => ({ home }));

afterEach(() => {
  applyRemote(null);
  home.mockReset();
});

const theirs = { id: 'theirs', set: { 'waves.ramp': [6] } };
const duel = (over: Partial<Duel> = {}): Duel => ({
  cid: 'c1',
  mine: false,
  week: '2026-W50',
  seed: 4242,
  remote: theirs,
  version: REPLAY_VERSION,
  expires: 0,
  a: { tag: 'AAAAAA', name: [0, 0, 7], state: 'ok', wave: 6, ticks: 500 },
  to: [{ tag: 'ME0000', name: [1, 1, 1], state: 'open' }],
  ...over,
});

function game() {
  const started: { cause: unknown; b: Battle; week: unknown }[] = [];
  const tracked: [string, unknown][] = [];
  const g = {
    save: parseMeta(null),
    newBattle: (cause: unknown, _ch: unknown, b: Battle, week: unknown) => void started.push({ cause, b, week }),
    platform: { gameplayStart: vi.fn() },
    analytics: { track: (n: string, p: unknown) => void tracked.push([n, p]) },
    session: {},
  } as unknown as DuelGame;
  // the run the duel set on the session, with its battle
  const duelOf = (): { run: DuelRun; b: Battle } | undefined => started[0] && { run: g.session.duel as DuelRun, b: started[0].b };
  return { g, started, tracked, duelOf };
}

function api(res: Answer<unknown> = { ok: true, doc: {} }) {
  const answer = vi.fn((_cid: string, _run: unknown) => Promise.resolve(res));
  return { api: { answer } as unknown as SocialApi, answer };
}

describe('answering a duel', () => {
  it('plays on the challenger seed and overrides, then puts the player’s own back', () => {
    const mine = applyRemote({ id: 'mine', set: { 'waves.ramp': [9] } });
    const { g, started, duelOf } = game();
    const { api: a, answer } = api();
    const ended = vi.fn();
    playDuel(g, a, duel(), ended);
    expect(started).toHaveLength(1);
    expect(started[0]?.cause).toBe('duel');
    expect(started[0]?.week).toBe('2026-W50');
    const d = duelOf();
    expect(d?.b.seed).toBe(4242);
    expect(activeRemote()?.id).toBe('theirs');
    expect(g.platform.gameplayStart).toHaveBeenCalled();
    d?.run.end(d.b);
    expect(activeRemote()).toEqual(mine);
    expect(answer).toHaveBeenCalledTimes(1);
    expect(answer.mock.calls[0]?.[0]).toBe('c1');
    expect(answer.mock.calls[0]?.[1]).toMatchObject({ wave: d?.b.wave, ticks: d?.b.time, save: JSON.stringify(g.save) });
    expect(ended).toHaveBeenCalledTimes(1);
    // left afterwards (the home screen) sends nothing more
    d?.run.left(d.b);
    d?.run.end(d.b);
    expect(answer).toHaveBeenCalledTimes(1);
    expect(ended).toHaveBeenCalledTimes(1);
  });
  it('a run given up is answered as it stood, with no result card', () => {
    const { g, tracked, duelOf } = game();
    const { api: a, answer } = api();
    const ended = vi.fn();
    playDuel(g, a, duel({ remote: null }), ended);
    const d = duelOf();
    d?.run.left(d.b);
    expect(answer).toHaveBeenCalledTimes(1);
    expect(ended).not.toHaveBeenCalled();
    expect(activeRemote()).toBeNull();
    expect(tracked[0]?.[0]).toBe('duel_answer');
  });
  it('a battle that cannot be set up leaves the overrides as they were', () => {
    const { g } = game();
    (g as { save: unknown }).save = null;
    expect(() => playDuel(g, api().api, duel(), () => {})).toThrow();
    expect(activeRemote()).toBeNull();
  });
  it('a battle that cannot be started puts the player’s own overrides back too', () => {
    const mine = applyRemote({ id: 'mine', set: { 'waves.ramp': [9] } });
    const { g } = game();
    (g as { newBattle: unknown }).newBattle = () => {
      throw new Error('no view');
    };
    expect(() => playDuel(g, api().api, duel(), () => {})).toThrow('no view');
    expect(activeRemote()).toEqual(mine);
    expect(g.session.duel).toBeUndefined();
    expect(g.platform.gameplayStart).not.toHaveBeenCalled();
  });
});

describe('the duel result card', () => {
  const b = (wave: number, time: number) => ({ wave, time }) as unknown as Battle;
  const g = () => ({ overlay: { hide: vi.fn() } }) as unknown as Game;

  it('says who is ahead and that the run went out', async () => {
    const doc = new FakeDoc();
    const gg = g();
    const sheet = await duelEnd(gg, duel(), b(7, 10), Promise.resolve({ ok: true, doc: {} }), doc.asDocument());
    expect(doc.body.text()).toContain('You won');
    expect(doc.body.text()).toContain('You reached wave 7. Brave Alembic 7 reached wave 6.');
    expect(doc.body.text()).toContain('Your run is sent');
    sheet.close();
    expect(gg.overlay.hide).toHaveBeenCalled();
    expect(home).toHaveBeenCalledWith(gg);
  });
  it('a lost, drawn or unsent run', async () => {
    const doc = new FakeDoc();
    await duelEnd(g(), duel(), b(5, 10), Promise.resolve({ ok: false, why: 'offline' }), doc.asDocument());
    expect(doc.body.text()).toContain('You lost');
    expect(doc.body.text()).toContain('No connection');
    const doc2 = new FakeDoc();
    await duelEnd(g(), duel(), b(6, 500), Promise.resolve({ ok: false, why: 'version' }), doc2.asDocument());
    expect(doc2.body.text()).toContain('Draw');
    expect(doc2.body.text()).toContain('did not work');
  });
  it('no verdict while the challenger’s wave is not known', async () => {
    const doc = new FakeDoc();
    const d = duel({ a: { tag: 'AAAAAA', name: [0, 0, 7], state: 'proving' } });
    await duelEnd(g(), d, b(7, 10), Promise.resolve({ ok: true, doc: {} }), doc.asDocument());
    expect(doc.body.text()).toContain('Checking');
    expect(doc.body.text()).not.toContain('You won');
    expect(doc.body.text()).toContain('reached wave –.');
  });
});
