import '../layout/measure';
import { Container, Text } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { formatAmount, t } from '../../i18n';
import { CountRoll, ROLL } from './countRoll';
import { BURST, FLIGHT, flightLength, GemFlight, gemCount, rolled, STAGGER } from './gemFlight';
import type { PurseTarget, RewardCue } from './show';

/** A page with a purse in its top corner and its count, and the target that finds them. */
function page(before = 100, after = 160) {
  const root = new Container();
  const purse = new Container();
  purse.position.set(900, 60);
  const count = new Text({ text: formatAmount(before) });
  root.addChild(purse, count);
  const target: PurseTarget = { purse: () => purse, count: () => count, before, after };
  return { root, purse, count, target };
}

const gems = (f: GemFlight) => f.children;

describe('how many crystals fly and how long', () => {
  it('flies one for each 15, never fewer than 5 or more than 12', () => {
    expect(gemCount(10)).toBe(5);
    expect(gemCount(120)).toBe(8);
    expect(gemCount(5000)).toBe(12);
    expect(flightLength(1)).toBeCloseTo(BURST + FLIGHT);
    expect(flightLength(12)).toBeCloseTo(BURST + FLIGHT + 11 * STAGGER);
  });

  it('rolls the count from before to after, slowing as it lands', () => {
    expect(rolled(100, 200, 0)).toBe(100);
    expect(rolled(100, 200, 1)).toBe(200);
    expect(rolled(100, 200, 0.5)).toBeGreaterThan(150);
    expect(rolled(100, 200, 7)).toBe(200);
    expect(rolled(100, 200, -1)).toBe(100);
  });
});

describe('the crystals in flight', () => {
  it('burst out of the point in turn, the same spread every time', () => {
    const a = new GemFlight(120, null);
    const b = new GemFlight(120, null);
    a.draw(0, { x: 500, y: 800 });
    b.draw(0, { x: 500, y: 800 });
    expect(gems(a).length).toBe(8);
    expect(gems(a).filter((g) => g.visible).length).toBe(1);
    expect([gems(a)[0].x, gems(a)[0].y]).toEqual([500, 800]);
    a.draw(BURST, { x: 500, y: 800 });
    b.draw(BURST, { x: 500, y: 800 });
    expect(gems(a).map((g) => [g.x, g.y])).toEqual(gems(b).map((g) => [g.x, g.y]));
    expect(gems(a)[0].x).not.toBe(500);
  });

  it('arc into the purse, the purse swelling and its count rolling up as they land', () => {
    const { root, purse, count, target } = page();
    const f = new GemFlight(60, target);
    root.addChild(f);
    const from = { x: 500, y: 1200 };
    f.draw(BURST + FLIGHT * 0.5, from);
    const first = gems(f)[0];
    // on its way up, above where it burst
    expect(first.y).toBeLessThan(1200);
    expect(count.text).toBe(formatAmount(100));
    f.draw(BURST + FLIGHT, from);
    expect(first.visible).toBe(false);
    expect(purse.scale.x).toBeGreaterThan(1.1);
    expect(Number(count.text)).toBeGreaterThan(100);
    expect(Number(count.text)).toBeLessThan(160);
    f.draw(f.length + 0.5, from);
    expect(count.text).toBe(formatAmount(160));
    expect(purse.scale.x).toBeCloseTo(1);
    expect(gems(f).every((g) => !g.visible)).toBe(true);
  });

  it('calm, only fade where they burst; the count still rolls', () => {
    const { root, count, target } = page();
    const f = new GemFlight(60, target, false);
    root.addChild(f);
    const from = { x: 500, y: 1200 };
    f.draw(BURST + FLIGHT * 0.5, from);
    const first = gems(f)[0];
    expect(first.y).toBeGreaterThan(1100);
    expect(first.rotation).toBe(0);
    expect(first.alpha).toBeLessThan(1);
    f.draw(f.length, from);
    expect(count.text).toBe(formatAmount(160));
  });

  it('settle at once: the gems gone, the purse at rest and the count at its new amount', () => {
    const { root, purse, count, target } = page();
    const f = new GemFlight(60, target);
    root.addChild(f);
    f.draw(BURST + FLIGHT, { x: 0, y: 0 });
    f.settle();
    expect(gems(f).every((g) => !g.visible)).toBe(true);
    expect(purse.scale.x).toBe(1);
    expect(count.text).toBe(formatAmount(160));
  });

  it('leave a purse or count the home screen pulled down alone', () => {
    const { root, purse, count, target } = page();
    const f = new GemFlight(60, target);
    root.addChild(f);
    purse.destroy();
    count.destroy();
    expect(() => {
      f.draw(1, { x: 0, y: 0 });
      f.settle();
    }).not.toThrow();
  });
});

describe('a number rolling up', () => {
  it('waits, rolls from its start to its amount with one sound, swells and comes to rest', () => {
    const text = new Text({ text: '' });
    text.scale.set(0.5);
    const roll = new CountRoll(text, 0, 300, 0.4);
    const cues: RewardCue[] = [];
    roll.sound = (c) => cues.push(c);
    expect(text.text).toBe(t('reward', { n: 0 }));
    roll.update(0.3);
    expect(cues).toEqual([]);
    roll.update(0.1 + ROLL / 2);
    expect(cues).toEqual(['count']);
    expect(text.text).not.toBe(t('reward', { n: 0 }));
    roll.update(ROLL / 2 + 0.1);
    expect(text.text).toBe(t('reward', { n: 300 }));
    expect(text.scale.x).toBeGreaterThan(0.5);
    roll.update(1);
    expect(roll.done).toBe(true);
    expect(text.scale.x).toBe(0.5);
    roll.update(1);
    expect(cues).toEqual(['count']);
  });

  it('lands at once on a skip, silent, in its own words', () => {
    const text = new Text({ text: '' });
    const roll = new CountRoll(text, 10, 20, 0, String);
    const cues: RewardCue[] = [];
    roll.sound = (c) => cues.push(c);
    roll.finish();
    expect(text.text).toBe('20');
    expect(roll.done).toBe(true);
    expect(cues).toEqual([]);
    text.destroy();
    expect(() => roll.finish()).not.toThrow();
  });
});
