import { describe, expect, it } from 'vitest';
import { goodEvent, lineupEvent, towerEvent } from '../../../server/test/eventFixtures';
import { afterRun, buyLine, canPlay, dayOf, endEvents, newRec, paidLeft, phaseOf, runCoins, shownEvents, tableEvents, type EvRec } from './events';
import { DAY_MS, HOUR_MS } from './liveTime';

const FROM = Date.UTC(2027, 0, 11);
const [rush] = tableEvents([goodEvent()]);
const [lineup] = tableEvents([lineupEvent()]);
const [tower] = tableEvents([towerEvent()]);
const won = { won: true, waves: 12, floors: 0, bosses: 12 };

describe('an event over time', () => {
  it('is coming a day ahead, plays its week, keeps its shop 72 hours, then is over', () => {
    expect(phaseOf(rush, FROM - DAY_MS - 1)).toBe('later');
    expect(phaseOf(rush, FROM - DAY_MS)).toBe('soon');
    expect(phaseOf(rush, FROM)).toBe('live');
    expect(phaseOf(rush, FROM + 7 * DAY_MS)).toBe('claim');
    expect(phaseOf(rush, FROM + 10 * DAY_MS - 1)).toBe('claim');
    expect(phaseOf(rush, FROM + 10 * DAY_MS)).toBe('over');
    expect(dayOf(rush, FROM - HOUR_MS)).toBe(0);
    expect(dayOf(rush, FROM + 2 * DAY_MS + 5)).toBe(2);
  });

  it('opens only to a save past its first stages, while it plays', () => {
    expect(canPlay(rush, FROM, 10)).toBe(true);
    expect(canPlay(rush, FROM, 9)).toBe(false);
    expect(canPlay(rush, FROM - HOUR_MS, 40)).toBe(false);
    expect(canPlay(rush, FROM + 7 * DAY_MS, 40)).toBe(false);
  });

  it('leaves out an event the rules refuse, and keeps the rest', () => {
    expect(tableEvents(undefined)).toEqual([]);
    expect(tableEvents([goodEvent(), { ...lineupEvent(), kind: 'raid' }]).map((e) => e.id)).toEqual(['ev2701gear']);
    expect(tableEvents('nope')).toEqual([]);
  });

  it('shows what is coming or open, earliest first, and never an event this save ended', () => {
    const later = tableEvents([lineupEvent({ from: '2027-01-20T00:00Z', to: '2027-01-27T00:00Z' })])[0];
    const both = [later, rush];
    expect(shownEvents(both, {}, [], FROM).map((s) => [s.event.id, s.phase])).toEqual([['ev2701gear', 'live']]);
    expect(shownEvents(both, {}, [], FROM + 8 * DAY_MS).map((s) => [s.event.id, s.phase])).toEqual([['ev2701gear', 'claim'], ['ev2701shelf', 'soon']]);
    expect(shownEvents(both, { ev2701gear: { ...newRec(rush), done: true } }, [], FROM)).toEqual([]);
    expect(shownEvents(both, {}, ['ev2701gear'], FROM)).toEqual([]);
  });
});

describe('coins', () => {
  it('pays each kind by its own measure', () => {
    expect(runCoins(rush, won)).toBe(12 * 12 + 30);
    expect(runCoins(rush, { ...won, won: false, bosses: 3 })).toBe(36);
    expect(runCoins(lineup, { won: true, waves: 10, floors: 0, bosses: 0 })).toBe(10 * 2 + 20);
    expect(runCoins(tower, { won: false, waves: 30, floors: 7, bosses: 0 })).toBe(21);
  });

  it('pays the first three runs of an event day, then none until the next day', () => {
    let rec = newRec(rush);
    const paid: number[] = [];
    for (let i = 0; i < 4; i++) {
      const got = afterRun(rush, rec, won, FROM + HOUR_MS);
      rec = got.rec;
      paid.push(got.coins);
    }
    expect(paid).toEqual([174, 174, 174, 0]);
    expect(rec).toMatchObject({ coins: 522, runs: 3, day: 0, best: 12 });
    expect(paidLeft(rush, rec, FROM + HOUR_MS)).toBe(0);
    expect(paidLeft(rush, rec, FROM + DAY_MS)).toBe(3);
    expect(afterRun(rush, rec, won, FROM + DAY_MS).coins).toBe(174);
    expect(paidLeft(tower, undefined, FROM)).toBe(2);
  });

  it('pays nothing again after the clock goes back a day', () => {
    let rec = newRec(rush);
    for (let i = 0; i < 3; i++) rec = afterRun(rush, rec, won, FROM + DAY_MS + HOUR_MS).rec;
    expect(rec.day).toBe(1);
    // day 2's runs done, then the clock back to day 1 (an effective time set back by hand)
    const back = afterRun(rush, rec, won, FROM + HOUR_MS);
    expect(back.coins).toBe(0);
    expect(back.rec.day).toBe(1);
    expect(paidLeft(rush, rec, FROM + HOUR_MS)).toBe(0);
  });

  it('pays nothing once the event stops playing, but keeps the best', () => {
    const got = afterRun(rush, newRec(rush), { ...won, waves: 15 }, FROM + 7 * DAY_MS);
    expect(got.coins).toBe(0);
    expect(got.rec.best).toBe(15);
  });
});

describe('the shop', () => {
  const rich: EvRec = { ...newRec(rush), coins: 1000 };

  it('sells each line up to its limit, for coins in hand, while the event or its shop is open', () => {
    const one = buyLine(rush, rich, 0, FROM);
    if (!('rec' in one)) throw new Error('no sale');
    expect(one.line).toMatchObject({ item: 'crystals', n: 100 });
    expect(one.rec).toMatchObject({ coins: 940, buy: [1, 0, 0, 0, 0] });
    let rec = one.rec;
    for (let i = 0; i < 2; i++) rec = (buyLine(rush, rec, 0, FROM) as { rec: EvRec }).rec;
    expect(buyLine(rush, rec, 0, FROM)).toEqual({ why: 'sold' });
    // the limit holds after the clock goes back: it is kept by line, not by day
    expect(buyLine(rush, JSON.parse(JSON.stringify(rec)) as EvRec, 0, FROM - HOUR_MS)).toEqual({ why: 'closed' });
    expect(buyLine(rush, rec, 0, FROM + 8 * DAY_MS)).toEqual({ why: 'sold' });
    expect(buyLine(rush, { ...rec, coins: 10 }, 3, FROM)).toEqual({ why: 'coins' });
    expect(buyLine(rush, rec, 3, FROM + 10 * DAY_MS)).toEqual({ why: 'closed' });
    expect(buyLine(rush, rec, 9, FROM)).toEqual({ why: 'item' });
    expect(buyLine(rush, { ...rich, done: true }, 1, FROM)).toEqual({ why: 'closed' });
  });
});

describe('the end', () => {
  it('turns the coins left into crystals once, when the shop closes or the table drops the event', () => {
    const ev = { ev2701gear: { ...newRec(rush), coins: 51, buy: [1] } };
    expect(endEvents([rush], ev, FROM + 9 * DAY_MS).ended).toEqual([]);
    const over = endEvents([rush], ev, FROM + 10 * DAY_MS);
    expect(over.ended).toEqual([{ id: 'ev2701gear', coins: 51, crystals: 25 }]);
    expect(over.ev.ev2701gear).toEqual({ ...newRec(rush), coins: 0, buy: [1], done: true });
    // dropped from the table while it plays: ended at once
    expect(endEvents([], ev, FROM + HOUR_MS).ended).toEqual([{ id: 'ev2701gear', coins: 51, crystals: 25 }]);
    // put back in a later table: it stays ended, and is not paid twice
    expect(endEvents([rush], over.ev, FROM + HOUR_MS).ended).toEqual([]);
    expect(shownEvents([rush], over.ev, [], FROM + HOUR_MS)).toEqual([]);
    expect(afterRun(rush, over.ev.ev2701gear, won, FROM + HOUR_MS).coins).toBe(0);
  });

  it('ends nothing for being absent on a launch with no table in hand, but still ends on time', () => {
    const ev = { ev2701gear: { ...newRec(rush), coins: 10 } };
    expect(ev.ev2701gear.closes).toBe(FROM + 10 * DAY_MS);
    expect(endEvents(null, ev, FROM + HOUR_MS).ended).toEqual([]);
    expect(endEvents(null, ev, FROM + 10 * DAY_MS).ended).toEqual([{ id: 'ev2701gear', coins: 10, crystals: 5 }]);
  });
});
