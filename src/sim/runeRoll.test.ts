import { describe, expect, it } from 'vitest';
import { newMeta } from './meta';
import { DISMANTLE_GIVES, dismantle, equip, refine, refineCost, REFINE_COST, rollPending, RUNE_ODDS, unequip } from './runeRoll';
import { BAG_MAX, queueRune } from './runeSave';
import { RUNE_KINDS, runeKind, runeOf, runeTier } from './runeCodes';

// S19: drops rolled at the chest odds of their row, kinds even, a full bag dismantling commons, and
// the panel's refine, dismantle, equip and unequip (ref/design/s19-runes.md §四-§六).

describe('rollPending', () => {
  it('rolls each waiting drop into the bag, the same way for the same save', () => {
    const a = newMeta();
    const b = newMeta();
    for (const m of [a, b]) [0, 1, 2, 3].forEach((r) => queueRune(m.runes, r));
    const da = rollPending(a);
    expect(da.map((d) => d.row)).toEqual([0, 1, 2, 3]);
    expect(rollPending(b)).toEqual(da);
    expect(a.runes.bag).toEqual(da.map((d) => d.rune));
    expect(a.runes.pending).toEqual([]);
    expect(a.runes.seen).toBe(true);
    expect(rollPending(a)).toEqual([]);
  });

  it('draws tiers at about the odds of the row and kinds evenly', () => {
    for (const row of [0, 3]) {
      const m = newMeta();
      const tiers = [0, 0, 0, 0];
      const kinds = Array(RUNE_KINDS.length).fill(0);
      for (let i = 0; i < 4000; i++) {
        queueRune(m.runes, row);
        const [d] = rollPending(m);
        tiers[runeTier(d.rune)]++;
        kinds[RUNE_KINDS.indexOf(runeKind(d.rune))]++;
        m.runes.bag.length = 0;
      }
      tiers.forEach((n, t) => expect(Math.abs(n / 40 - RUNE_ODDS[row][t])).toBeLessThan(2.5));
      for (const n of kinds) expect(Math.abs(n - 4000 / 6)).toBeLessThan(90);
    }
  });

  it('dismantles the oldest common for shards when the bag is full', () => {
    const m = newMeta();
    m.runes.bag = Array.from({ length: BAG_MAX }, (_, i) => (i === 5 ? runeOf(1, 0) : runeOf(1, 2)));
    m.runes.n = 0;
    let drop;
    // roll until a rare or better comes: it pushes out the common at 5
    do {
      queueRune(m.runes, 3);
      drop = rollPending(m)[0];
    } while (runeTier(drop.rune) === 0 && drop.gone === drop.rune);
    expect(drop.gone).toBe(runeOf(1, 0));
    expect(m.runes.bag).toHaveLength(BAG_MAX);
    expect(m.runes.bag[BAG_MAX - 1]).toBe(drop.rune);
  });

  it('dismantles the new rune itself when the full bag has no common', () => {
    const m = newMeta();
    m.runes.bag = Array(BAG_MAX).fill(runeOf(2, 3));
    queueRune(m.runes, 0);
    const [d] = rollPending(m);
    expect(d.gone).toBe(d.rune);
    expect(m.cards.shards).toBe(DISMANTLE_GIVES[runeTier(d.rune)]);
    expect(m.runes.bag).toEqual(Array(BAG_MAX).fill(runeOf(2, 3)));
  });
});

describe('refine and dismantle', () => {
  it('refines a tier up for shards, in the bag or on a potion, and not past legendary', () => {
    const m = newMeta();
    m.runes.bag = [runeOf(4, 0)];
    m.runes.on.fire = [runeOf(1, 2)];
    expect(refine(m, { i: 0 })).toBe(false);
    m.cards.shards = REFINE_COST[0] + REFINE_COST[2];
    expect(refine(m, { i: 0 })).toBe(true);
    expect(m.runes.bag).toEqual([runeOf(4, 1)]);
    expect(refine(m, { kind: 'fire', i: 0 })).toBe(true);
    expect(m.runes.on.fire).toEqual([runeOf(1, 3)]);
    expect(m.cards.shards).toBe(0);
    expect(refineCost(m.runes, { kind: 'fire', i: 0 })).toBeNull();
    expect(refineCost(m.runes, { i: 9 })).toBeNull();
  });

  it('dismantles a bag rune for its shards', () => {
    const m = newMeta();
    m.runes.bag = [runeOf(0, 3), runeOf(0, 1)];
    expect(dismantle(m, 1)).toBe(DISMANTLE_GIVES[1]);
    expect(dismantle(m, 4)).toBe(0);
    expect(m.runes.bag).toEqual([runeOf(0, 3)]);
    expect(m.cards.shards).toBe(DISMANTLE_GIVES[1]);
  });
});

describe('equip and unequip', () => {
  it('fills three slots, swaps a kind already on, and refuses a fourth', () => {
    const s = newMeta().runes;
    s.bag = [runeOf(0, 0), runeOf(1, 0), runeOf(2, 0), runeOf(3, 0), runeOf(0, 3)];
    for (let i = 0; i < 3; i++) expect(equip(s, 'fire', 0)).toBe(true);
    expect(s.on.fire).toEqual([runeOf(0, 0), runeOf(1, 0), runeOf(2, 0)]);
    expect(equip(s, 'fire', 0)).toBe(false);
    expect(equip(s, 'fire', 1)).toBe(true);
    expect(s.on.fire).toEqual([runeOf(0, 3), runeOf(1, 0), runeOf(2, 0)]);
    expect(s.bag).toEqual([runeOf(3, 0), runeOf(0, 0)]);
    expect(equip(s, 'fire', 7)).toBe(false);
  });

  it('takes a rune off into the bag, not into a full one', () => {
    const s = newMeta().runes;
    s.on.ice = [runeOf(5, 1)];
    s.bag = Array(BAG_MAX).fill(0);
    expect(unequip(s, 'ice', 0)).toBe(false);
    s.bag = [];
    expect(unequip(s, 'ice', 0)).toBe(true);
    expect(s.on.ice).toBeUndefined();
    expect(unequip(s, 'ice', 0)).toBe(false);
  });
});
