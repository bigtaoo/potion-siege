// The limited-time events' rules (server/eventKeys.mjs), how a table carries them
// (server/remoteKeys.mjs cleanTable) and the signing script's id book (scripts/remoteConfig.mjs).

import { describe, expect, it } from 'vitest';
import { cleanEvent, cleanEvents, EVENT_HEROES, EVENT_RULES, MAX_OVERLAP, SHOP, SHOP_WORTH, spanOf, timeOf } from '../eventKeys.mjs';
import { cleanTable, openEnvelope } from '../remoteKeys.mjs';
import { checkEnvelope, eventTimes, generateKeys, newIdLines, reusedIds, signTable, usedIds } from '../../scripts/remoteConfig.mjs';
import { HERO_KINDS } from '../../src/sim/types';
import { MODIFIER_IDS } from '../../src/sim/challenge';
import { goodEvent, lineupEvent, towerEvent } from './eventFixtures';

const errorsOf = (raw: unknown) => cleanEvent(raw).errors;

describe('one event', () => {
  it('takes each kind, fills the defaults, and cleans to itself', () => {
    for (const raw of [goodEvent(), lineupEvent(), towerEvent()]) {
      const { event, errors } = cleanEvent(raw);
      expect(errors).toEqual([]);
      expect(event).toMatchObject({ claimHours: 72, minCleared: 10 });
      expect(cleanEvent(event)).toEqual({ event, errors: [] });
    }
    expect(cleanEvent(goodEvent()).event?.earn).toEqual({ perBoss: 12, clear: 30, paidRuns: 3 });
    expect(cleanEvent(towerEvent()).event?.earn).toEqual({ perFloor: 3, paidRuns: 2 });
  });

  it('refuses a bad id, kind, name, window, claim time or unlock', () => {
    expect(errorsOf(goodEvent({ id: 'Ev-1' }))[0]).toMatch(/id must be/);
    expect(errorsOf(goodEvent({ id: 'a'.repeat(17) }))).toHaveLength(1);
    expect(errorsOf(goodEvent({ kind: 'raid' }))[0]).toMatch(/kind must be/);
    expect(errorsOf(goodEvent({ name: 'frostNight' }))[0]).toMatch(/name must be one of gearFair/);
    expect(errorsOf(goodEvent({ to: '2027-01-11T12:00Z' }))[0]).toMatch(/1 to 14 days/);
    expect(errorsOf(goodEvent({ to: '2027-01-26T00:00Z' }))[0]).toMatch(/1 to 14 days/);
    expect(errorsOf(goodEvent({ from: '2027-01-11' }))[0]).toMatch(/UTC times/);
    expect(errorsOf(goodEvent({ from: '2027-01-11T00:00+01:00' }))[0]).toMatch(/UTC times/);
    expect(errorsOf(goodEvent({ claimHours: 169 }))).toHaveLength(1);
    expect(errorsOf(goodEvent({ minCleared: 4 }))).toHaveLength(1);
    expect(errorsOf(goodEvent({ extra: 1 }))).toEqual(['event: unknown field extra']);
    expect(errorsOf(null)).toEqual(['event is not an object']);
  });

  it('holds each kind to its own battle and coin fields', () => {
    expect(errorsOf(goodEvent({ params: { stage: 9, waves: 12 } }))[0]).toMatch(/stage = 9 is out of range/);
    expect(errorsOf(goodEvent({ params: { stage: 25 } }))[0]).toMatch(/waves is missing/);
    expect(errorsOf(goodEvent({ params: { stage: 25, waves: 12, heroes: [] } }))[0]).toMatch(/unknown field heroes/);
    expect(errorsOf(goodEvent({ earn: { perBoss: 21, clear: 30 } }))).toHaveLength(1);
    expect(errorsOf(goodEvent({ earn: { perBoss: 12, clear: 30, paidRuns: 6 } }))).toHaveLength(1);
    expect(errorsOf(lineupEvent({ params: { heroes: ['fire', 'fire', 'ice', 'wind'], level: 12, stage: 20, waves: 10 } }))).toHaveLength(1);
    expect(errorsOf(lineupEvent({ params: { heroes: ['fire', 'ice', 'wind'], level: 12, stage: 20, waves: 10 } }))).toHaveLength(1);
    expect(errorsOf(lineupEvent({ params: { heroes: ['fire', 'ice', 'wind', 'slime'], level: 12, stage: 20, waves: 10 } }))).toHaveLength(1);
    expect(errorsOf(lineupEvent({ params: { heroes: ['fire', 'ice', 'wind', 'tide'], level: 41, stage: 20, waves: 10 } }))).toHaveLength(1);
    expect(errorsOf(towerEvent({ params: { rules: [], hpScale: 1, floors: 20 } }))).toHaveLength(1);
    expect(errorsOf(towerEvent({ params: { rules: ['swift', 'cheap', 'solo', 'trial'], hpScale: 1, floors: 20 } }))).toHaveLength(1);
    expect(errorsOf(towerEvent({ params: { rules: ['swift'], hpScale: 1.6, floors: 20 } }))).toHaveLength(1);
  });

  it('sells only catalog items within their caps, never coins, and no more than SHOP_WORTH in all', () => {
    const line = (item: string, n: number, limit: number, price = 10) => ({ item, n, price, limit });
    expect(errorsOf(goodEvent({ shop: [line('coins', 10, 1)] }))[0]).toMatch(/item must be one of crystals/);
    expect(errorsOf(goodEvent({ shop: [line('crystals', 301, 1)] }))).toHaveLength(1);
    expect(errorsOf(goodEvent({ shop: [line('gold', 1, 2)] }))).toHaveLength(1);
    expect(errorsOf(goodEvent({ shop: [line('wood', 2, 1)] }))).toHaveLength(1);
    expect(errorsOf(goodEvent({ shop: [{ ...line('wood', 1, 1), price: 0 }] }))).toHaveLength(1);
    expect(errorsOf(goodEvent({ shop: [] }))[0]).toMatch(/1 to 8 lines/);
    expect(errorsOf(goodEvent({ shop: Array.from({ length: 9 }, () => line('pouch', 1, 1)) }))[0]).toMatch(/1 to 8 lines/);
    // 300 × 5 is SHOP_WORTH exactly; one pouch more is over
    expect(SHOP_WORTH).toBe(1500);
    expect(errorsOf(goodEvent({ shop: [line('crystals', 300, 5), line('badge', 1, 1)] }))).toEqual([]);
    expect(errorsOf(goodEvent({ shop: [line('crystals', 300, 5), line('pouch', 1, 1)] }))[0]).toMatch(/worth 1525 crystals/);
    expect(SHOP.gold.worth).toBe(600);
  });

  it('knows every potion and challenge rule the game has', () => {
    expect([...EVENT_HEROES]).toEqual([...HERO_KINDS]);
    expect([...EVENT_RULES]).toEqual([...MODIFIER_IDS]);
  });

  it('reads UTC times and puts the preview a day before and the shop close claimHours after', () => {
    expect(timeOf('2027-01-11T00:00Z')).toBe(Date.UTC(2027, 0, 11));
    expect(timeOf('2027-01-11T00:00:30Z')).toBe(Date.UTC(2027, 0, 11, 0, 0, 30));
    expect(timeOf(5)).toBeNaN();
    for (const bad of ['2027-02-29T00:00Z', '2027-13-01T00:00Z', '2027-01-00T00:00Z', '2027-01-11T24:00Z', '2027-01-11T00:60Z']) expect(timeOf(bad)).toBeNaN();
    expect(timeOf('2028-02-29T23:59:59Z')).toBe(Date.UTC(2028, 1, 29, 23, 59, 59));
    expect(timeOf('1999-12-31T12:00Z')).toBe(Date.UTC(1999, 11, 31, 12));
    const e = cleanEvent(goodEvent()).event!;
    expect(spanOf(e)).toEqual({ shown: Date.UTC(2027, 0, 10), from: Date.UTC(2027, 0, 11), to: Date.UTC(2027, 0, 18), closes: Date.UTC(2027, 0, 21) });
  });
});

describe('a table of events', () => {
  it('takes up to four with their own ids, at most two shown at once', () => {
    const two = cleanEvents([goodEvent(), lineupEvent({ from: '2027-01-25T00:00Z', to: '2027-02-01T00:00Z' })]);
    expect(two.errors).toEqual([]);
    expect(two.events).toHaveLength(2);
    expect(cleanEvents([goodEvent(), goodEvent()]).errors).toEqual(['events[1]: id ev2701gear is in the table twice']);
    expect(MAX_OVERLAP).toBe(2);
    const three = cleanEvents([goodEvent(), lineupEvent(), towerEvent()]);
    expect(three.errors[0]).toMatch(/3 events shown at once/);
    expect(cleanEvents(new Array(5).fill(0)).errors[0]).toMatch(/5 events, at most 4/);
    expect(cleanEvents({}).errors).toEqual(['events is not a list']);
  });

  it('passes through the main chunk unchecked, and is checked where a checker is given', () => {
    const raw = { id: 't1', set: {}, events: [{ ...goodEvent(), kind: 'raid' }] };
    expect(cleanTable(raw)).toEqual({ table: raw, errors: [] });
    expect(cleanTable(raw, cleanEvents).errors[0]).toMatch(/kind must be/);
    expect(cleanTable({ id: 't1', events: {} }).errors).toEqual(['events must be a list of at most 4']);
    expect(cleanTable({ id: 't1', events: new Array(5).fill({}) }).errors).toHaveLength(1);
  });

  it('is signed with its defaults filled in, and the game opens it as signed', async () => {
    const { privateJwk, publicJwk } = await generateKeys();
    const env = await signTable({ id: 't1', set: {}, events: [goodEvent()] }, privateJwk);
    expect(await checkEnvelope(JSON.stringify(env), publicJwk)).toEqual([]);
    const opened = openEnvelope(JSON.stringify(env));
    expect(opened.table.events).toEqual([cleanEvent(goodEvent()).event]);
    await expect(signTable({ id: 't1', set: {}, events: [goodEvent({ name: 'x' })] }, privateJwk)).rejects.toThrow(/name must be/);
  });
});

describe('the id book', () => {
  it('refuses an id signed before for another start, and lets the same event be signed again', () => {
    const used = usedIds('ev2701gear 2027-01-11T00:00Z\n\nold1 2026-12-01T00:00Z\n');
    const same = cleanEvent(goodEvent()).event!;
    expect(reusedIds([same], used)).toEqual([]);
    expect(newIdLines([same], used)).toBe('');
    const moved = cleanEvent(goodEvent({ from: '2027-02-01T00:00Z', to: '2027-02-08T00:00Z' })).event!;
    expect(reusedIds([moved], used)[0]).toMatch(/ev2701gear was used for the event from 2027-01-11T00:00Z/);
    const fresh = cleanEvent(towerEvent()).event!;
    expect(newIdLines([fresh, same], used)).toBe('ev2701frost 2027-01-11T00:00Z\n');
  });

  it('prints each event in UTC and Beijing time', () => {
    const [line] = eventTimes([cleanEvent(goodEvent()).event!]);
    expect(line).toBe(
      'ev2701gear (rush gearFair): shown 2027-01-10T00:00Z / 2027-01-10 08:00 北京, plays 2027-01-11T00:00Z / 2027-01-11 08:00 北京 ' +
        'to 2027-01-18T00:00Z / 2027-01-18 08:00 北京, shop closes 2027-01-21T00:00Z / 2027-01-21 08:00 北京',
    );
  });
});
