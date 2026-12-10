// The live chunk on the home screen (homeLive.ts): the events' pill and the pass's medal worked
// out, the home screen drawn again only when they changed, ended events paid out as a claim, the
// pill's time put right in place, and the panels opened from a tap.
import { Container, Text } from 'pixi.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { goodEvent } from '../../server/test/eventFixtures';
import type { Game } from '../app';
import { liveShown } from '../game/homeGuideLate';
import { HomeUi } from '../game/homeUi';
import { tableEvents } from '../sim/live/events';
import type { LiveSave } from '../sim/live/liveSave';
import { eventRun, type LiveHost } from './flow';
import { barNow, barOf, liveEnter, liveOpen, liveTick } from './homeLive';
import { loadLiveText } from './text';

const mocks = vi.hoisted(() => ({ host: null as unknown, claimed: vi.fn(), events: vi.fn(), pass: vi.fn() }));
vi.mock('./gameHost', () => ({ readyHost: async () => mocks.host }));
vi.mock('../game/homeActions', () => ({ claimed: mocks.claimed }));
vi.mock('./gameOpen', () => ({ gameEvents: mocks.events, gamePass: mocks.pass }));

beforeAll(() => loadLiveText('en'));
afterEach(() => vi.clearAllMocks());

const MIN = 60_000;
const FROM = Date.UTC(2027, 0, 11);
const [gear] = tableEvents([goodEvent()]);

function host(cleared = 30) {
  const s = { now: FROM + 3_600_000, live: undefined as unknown, cleared, events: [goodEvent()] as unknown[] };
  const h: LiveHost = {
    live: () => s.live,
    setLive: (l: LiveSave) => void (s.live = JSON.parse(JSON.stringify(l))),
    device: () => s.now,
    perf: () => 0,
    clock: () => undefined,
    table: () => ({ events: s.events, fresh: true }),
    cleared: () => s.cleared,
    counters: () => ({}) as ReturnType<LiveHost['counters']>,
    passOn: () => true,
    grant: () => {},
    track: () => {},
  };
  mocks.host = h;
  return { h, s };
}

function game(home = true): Game {
  return { homeUi: new HomeUi(), flow: { home }, menu: new Container(), showHome: vi.fn() } as unknown as Game;
}

describe("the live bar's parts", () => {
  it('puts the first event the player may see on the pill, its dot while a paid run is left', () => {
    const bar = barOf([{ e: gear }], FROM + 3_600_000, 30, { level: 4, claimable: 2 });
    expect(bar.pill?.text).toMatch(/^Gear Fair · /);
    expect(bar.pill?.dot).toBe(true);
    expect(bar.medal).toEqual({ name: 'Season Pass', level: 4, dot: true });
    const spent = { coins: 0, buy: [], day: 0, runs: 99, best: 0, closes: Infinity };
    expect(barOf([{ e: gear, rec: spent }], FROM + 3_600_000, 30).pill?.dot).toBe(false);
  });

  it('shows no pill below the stages an event asks for, nor a medal without the pass', () => {
    expect(barOf([{ e: gear }], FROM, gear.minCleared - 1)).toEqual({});
    expect(barOf([], FROM, 30, { level: 0, claimable: 0 }).medal?.dot).toBe(false);
  });
});

describe('the live bar on the home screen', () => {
  it('draws the home screen again with the bar, then not while nothing changed', async () => {
    host();
    const g = game();
    await liveEnter(g);
    expect(g.homeUi.live?.pill?.text).toMatch(/^Gear Fair/);
    expect(g.homeUi.live?.medal?.level).toBe(1);
    expect(liveShown).toEqual({ pass: true, events: true });
    expect(g.showHome).toHaveBeenCalledTimes(1);
    await liveEnter(g);
    expect(g.showHome).toHaveBeenCalledTimes(1);
    expect(mocks.claimed).not.toHaveBeenCalled();
  });

  it('keeps it all, but draws nothing, while away from home; nothing at all below the pass', async () => {
    host(4);
    const g = game(false);
    await liveEnter(g);
    expect(g.homeUi.live).toBeNull();
    expect(liveShown).toEqual({ pass: false, events: false });
    expect(g.showHome).not.toHaveBeenCalled();
  });

  it('pays an ended event out as a claim', async () => {
    const { h, s } = host();
    eventRun(h, gear.id, { won: true, waves: 8, floors: 0, bosses: 8 });
    s.now = FROM + 30 * 86_400_000;
    s.events = [];
    const g = game();
    await liveEnter(g);
    expect(mocks.claimed).toHaveBeenCalledWith(g, 'live_end', expect.any(Number), null);
    expect(mocks.claimed.mock.calls[0][2]).toBeGreaterThan(0);
    expect(g.homeUi.live?.pill).toBeUndefined();
  });

  it("puts the pill's time right in place each minute, and draws again once more changed", async () => {
    const { h, s } = host();
    const g = game();
    await liveEnter(g);
    const text = new Text({ text: 'old' });
    text.label = 'livePillText';
    g.menu.addChild(text);
    s.now += 61 * MIN;
    await liveTick(g);
    expect(text.text).toBe(`★ ${barNow(h).pill?.text}`);
    expect(g.homeUi.live?.pill?.text).toBe(barNow(h).pill?.text);
    expect(g.showHome).toHaveBeenCalledTimes(1);
    s.now = FROM + 9 * 86_400_000;
    await liveTick(g);
    expect(g.showHome).toHaveBeenCalledTimes(2);
  });

  it('opens the panel tapped, and works the bar out again once it closes', async () => {
    host();
    const g = game();
    await liveOpen(g, 'pass');
    await liveOpen(g, 'events');
    expect(mocks.pass).toHaveBeenCalledWith(g, expect.any(Function));
    expect(mocks.events).toHaveBeenCalledWith(g, expect.any(Function));
    mocks.pass.mock.calls[0][1]();
    await vi.waitFor(() => expect(g.homeUi.live?.medal).toBeDefined());
  });
});
