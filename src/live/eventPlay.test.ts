import { afterEach, describe, expect, it, vi } from 'vitest';
import { goodEvent, towerEvent } from '../../server/test/eventFixtures';
import type { Game } from '../app';
import { loadArmyAll } from '../game/armyLoad';
import type { OwnRun } from '../game/runSession';
import type { Battle } from '../sim/battle';
import { tableEvents } from '../sim/live/events';
import { parseLive, type LiveSave } from '../sim/live/liveSave';
import { parseMeta } from '../sim/metaSchema';
import type { BattleEvent } from '../sim/types';
import { FakeDoc } from '../view/feedbackDom';
import { eventEnd, eventRunOf, playEvent, resultOf, type EventGame } from './eventPlay';
import type { LiveHost } from './flow';

const home = vi.hoisted(() => vi.fn());
vi.mock('../game/homeScreen', () => ({ home }));

afterEach(() => home.mockReset());

const FROM = Date.UTC(2027, 0, 11);
const [rush, tower] = tableEvents([goodEvent(), towerEvent()]);

function host() {
  const out = { live: undefined as unknown, tracked: [] as [string, unknown][] };
  const h: LiveHost = {
    live: () => out.live,
    setLive: (l: LiveSave) => void (out.live = JSON.parse(JSON.stringify(l))),
    device: () => FROM + 3_600_000,
    perf: () => 0,
    clock: () => undefined,
    table: () => ({ events: [goodEvent(), towerEvent()], fresh: true }),
    cleared: () => 30,
    counters: () => ({}) as ReturnType<LiveHost['counters']>,
    passOn: () => true,
    grant: () => {},
    track: (n, p) => void out.tracked.push([n, p]),
  };
  return { h, out };
}

const fake = (wave: number, result: Battle['result'] = null) => ({ wave, result }) as Battle;
const boss = (on: boolean): BattleEvent => ({ type: 'kill', kind: on ? 'boss' : 'grunt', x: 0, y: 0, gold: 1, boss: on });

describe("an event battle's run", () => {
  it('counts the waves cleared, the whole cap once won, and the tower in floors', () => {
    expect(resultOf(rush, fake(5), 3)).toEqual({ won: false, waves: 4, floors: 0, bosses: 3 });
    expect(resultOf(rush, fake(9, 'won'), 8)).toEqual({ won: true, waves: 8, floors: 0, bosses: 8 });
    expect(resultOf(tower, fake(7, 'lost'), 1)).toEqual({ won: false, waves: 6, floors: 6, bosses: 1 });
    expect(resultOf(rush, fake(0), 0).waves).toBe(0);
  });

  it('is won as the wave after its cap starts, bosses counted, and pays once', () => {
    const { h, out } = host();
    const paid = vi.fn();
    const run = eventRunOf(h, rush, paid);
    const b = fake(8);
    const events = [boss(true), boss(false), boss(true)];
    run.step?.(b, events);
    expect(b.result).toBeNull();
    b.wave = 9;
    const next: BattleEvent[] = [];
    run.step?.(b, next);
    expect(b.result).toBe('won');
    expect(next).toEqual([{ type: 'end', won: true }]);
    run.end(b);
    run.left(b);
    expect(paid).toHaveBeenCalledTimes(1);
    const [, coins] = paid.mock.calls[0] as [Battle, number];
    expect(coins).toBeGreaterThan(0);
    expect(out.tracked.filter(([n]) => n === 'event_run')).toEqual([['event_run', { ev: rush.id, won: true, coins }]]);
    expect(parseLive(out.live).ev[rush.id]?.coins).toBe(coins);
  });

  it('a run left for another battle pays as it stood, with no card', () => {
    const { h, out } = host();
    const paid = vi.fn();
    const run = eventRunOf(h, rush, paid);
    run.left(fake(3));
    run.end(fake(3, 'lost'));
    expect(paid).not.toHaveBeenCalled();
    expect(out.tracked).toEqual([['event_run', { ev: rush.id, won: false, coins: expect.any(Number) }]]);
  });

  it('starts as an event run once the army is in', async () => {
    await loadArmyAll();
    const { h } = host();
    const started: unknown[] = [];
    const g = {
      save: parseMeta(null),
      newBattle: (cause: unknown, _ch: unknown, b: Battle) => void started.push([cause, b.setup.stage]),
      platform: { gameplayStart: vi.fn() },
      session: {},
    } as unknown as EventGame;
    playEvent(g, h, rush, () => {});
    expect(started).toEqual([['event', 25]]);
    expect((g.session.own as OwnRun).step).toBeTypeOf('function');
    expect(g.platform.gameplayStart).toHaveBeenCalled();
  });
});

describe('the event result card', () => {
  it('says how far and the coins, and goes home on close', () => {
    const doc = new FakeDoc();
    const g = { overlay: { hide: vi.fn() } } as unknown as Game;
    const sheet = eventEnd(g, rush, fake(9, 'won'), 52, doc.asDocument());
    expect(doc.body.text()).toContain('Event cleared!');
    expect(doc.body.text()).toContain('Waves cleared: 8');
    expect(doc.body.text()).toContain('+52 event coins');
    sheet.close();
    expect(home).toHaveBeenCalledWith(g);
    const doc2 = new FakeDoc();
    eventEnd(g, tower, fake(5, 'lost'), 0, doc2.asDocument());
    expect(doc2.body.text()).toContain('Run over');
    expect(doc2.body.text()).toContain('Floors climbed: 4');
  });
});
