import { afterEach, describe, expect, it, vi } from 'vitest';
import { goodEvent, lineupEvent, towerEvent } from '../../server/test/eventFixtures';
import { tableEvents } from '../sim/live/events';
import type { LiveSave } from '../sim/live/liveSave';
import { FREE, UNLOCK_CLEARED, XP_PER_LEVEL, type PassReward } from '../sim/live/pass';
import { seasonStart } from '../sim/live/season';
import { Sheet } from '../social/sheet';
import { FakeDoc, type FakeEl } from '../view/feedbackDom';
import { eventRun } from './flow';
import { kindLine, lineName, openEventPanel, timeLine, type EventPanelHost } from './eventPanel';
import { live as en } from './lang/en';
import { openPassPanel, passMedal, rewardName } from './passPanel';
import { useLiveText } from './text';

const DAY = 86_400_000;
const FROM = Date.UTC(2027, 0, 11);

afterEach(() => useLiveText(en));

function host(now: number, cleared = 10) {
  const out = { live: undefined as unknown, grants: [] as PassReward[], played: [] as string[], now, counters: {} as Record<string, number> };
  const h: EventPanelHost = {
    live: () => out.live,
    setLive: (l: LiveSave) => {
      out.live = JSON.parse(JSON.stringify(l));
    },
    device: () => out.now,
    perf: () => 0,
    clock: () => undefined,
    table: () => ({ events: [goodEvent()], fresh: true }),
    cleared: () => cleared,
    counters: () => out.counters,
    passOn: () => true,
    grant: (r) => out.grants.push(r),
    track: () => {},
    play: (e) => out.played.push(e.id),
  };
  return { h, out };
}

const buttons = (doc: FakeDoc): FakeEl[] => doc.body.all().filter((e) => e.tagName === 'button');
const button = (doc: FakeDoc, text: string): FakeEl & { disabled?: boolean } => {
  const b = buttons(doc).find((e) => e.textContent === text);
  if (!b) throw new Error(`no button ${text}: ${buttons(doc).map((e) => e.textContent).join(', ')}`);
  return b;
};

describe('the events panel', () => {
  it('says what kind of battle and when, in words', () => {
    const [rush, lineup, tower] = tableEvents([goodEvent(), lineupEvent(), towerEvent()]);
    expect(kindLine(rush)).toBe('Boss rush: 12 waves of bosses');
    expect(kindLine(lineup)).toMatch(/^Fixed lineup: these four potions, at level 12: .+ · .+ · .+ · .+$/);
    expect(kindLine(tower)).toMatch(/^Tower with rules: climb 20 floors: .+ · .+$/);
    expect(timeLine(rush, FROM - 3 * 3_600_000)).toBe('Starts in 3h 0m');
    expect(timeLine(rush, FROM + DAY)).toBe('6d 0h left');
    expect(timeLine(rush, FROM + 7 * DAY + 60_000)).toBe('Shop only · 2d 23h');
    expect(lineName({ item: 'crystals', n: 100, price: 1, limit: 1 })).toBe('100 crystals');
    expect(lineName({ item: 'badge', n: 1, price: 1, limit: 1 })).toBe('Event badge');
    expect(lineName({ item: 'wood', n: 2, price: 1, limit: 1 })).toMatch(/ ×2$/);
  });

  it('starts a battle, buys what the coins reach and closes with no event left', () => {
    vi.useFakeTimers();
    const { h, out } = host(FROM + DAY);
    const doc = new FakeDoc();
    const sheet = new Sheet('', () => {}, doc.asDocument());
    eventRun(h, 'ev2701gear', { won: true, waves: 12, floors: 0, bosses: 12 });
    openEventPanel(h, sheet);
    expect(doc.body.text()).toContain('Gear Fair');
    expect(doc.body.text()).toContain('174 coins');
    expect(doc.body.text()).toContain('Coins from 2 more battles today');
    expect(button(doc, '300 coins').disabled).toBe(true);
    button(doc, '60 coins').onclick?.();
    expect(out.grants).toEqual([{ crystals: 100 }]);
    expect(doc.body.text()).toContain('114 coins');
    button(doc, 'Start').onclick?.();
    expect(out.played).toEqual(['ev2701gear']);
    expect(sheet.open).toBe(false);
    out.now = FROM + 30 * DAY;
    const again = new Sheet('', () => {}, doc.asDocument());
    openEventPanel(h, again);
    expect(again.open).toBe(false);
    expect(out.grants).toContainEqual({ crystals: 57 });
    vi.useRealTimers();
  });

  it('keeps the start button off below the event stage', () => {
    const { h } = host(FROM + DAY, 3);
    const doc = new FakeDoc();
    openEventPanel(h, new Sheet('', () => {}, doc.asDocument()));
    expect(button(doc, 'Start').disabled).toBe(true);
    expect(doc.body.text()).toContain('Clear stage 10 to play');
  });
});

describe('the pass panel', () => {
  it('waits for its stage', () => {
    const { h } = host(seasonStart(2), UNLOCK_CLEARED - 1);
    const doc = new FakeDoc();
    openPassPanel(h, new Sheet('', () => {}, doc.asDocument()));
    expect(doc.body.text()).toContain(`Opens after stage ${UNLOCK_CLEARED}`);
    expect(passMedal(h)).toBeNull();
  });

  it('shows the level, claims one level and then all, with the quests below', () => {
    vi.useFakeTimers();
    const { h, out } = host(seasonStart(2) + DAY);
    out.counters = { dailyAllDone: 0 };
    const doc = new FakeDoc();
    const first = new Sheet('', () => {}, doc.asDocument());
    openPassPanel(h, first);
    expect(doc.body.text()).toContain('Season 3');
    expect(doc.body.text()).toContain('Level 1');
    expect(passMedal(h)).toEqual({ level: 1, claimable: 1 });
    first.close();
    out.counters = { dailyAllDone: Math.ceil((3 * XP_PER_LEVEL) / 25) };
    openPassPanel(h, new Sheet('', () => {}, doc.asDocument()));
    expect(doc.body.text()).toContain('Level 4');
    expect(buttons(doc).filter((b) => b.textContent === 'Claim')).toHaveLength(4);
    const claims = buttons(doc).filter((b) => b.textContent === 'Claim');
    claims[claims.length - 1].onclick?.();
    expect(out.grants).toEqual([FREE[3]]);
    button(doc, 'Claim all').onclick?.();
    expect(out.grants).toEqual([FREE[3], FREE[0], FREE[1], FREE[2]]);
    expect(passMedal(h)).toEqual({ level: 4, claimable: 0 });
    expect(doc.body.text()).toContain('Season quests');
    vi.useRealTimers();
  });

  it('names a reward in words', () => {
    expect(rewardName({ crystals: 100 })).toBe('100 crystals');
    expect(rewardName({ chest: 'gold', badge: true })).toMatch(/\+ Season badge$/);
  });
});

describe('opening the panels', () => {
  it('loads the words, then opens each panel in its own sheet', async () => {
    const { live } = await import('./lazy');
    const m = await new Promise<typeof import('./entry')>((done) => live(done));
    const { h } = host(FROM + DAY);
    const doc = new FakeDoc();
    const events = await m.showEvents(h, () => {}, doc.asDocument());
    expect(events.sheet.open).toBe(true);
    expect(doc.body.text()).toContain('Gear Fair');
    const pass = await m.showPass(h, () => {}, doc.asDocument());
    expect(pass.sheet.open).toBe(true);
    expect(doc.body.text()).toContain('Season');
  });
});
