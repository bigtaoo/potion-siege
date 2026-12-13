// The auto-merge switch (sim/autoMerge.ts): which pair a full grid merges, when the switch opens, that
// it waits on a pick and on a hero in hand, and that a battle it merged in replays to its hash.
import '../view/layout/measure';
import { beforeAll, describe, expect, it } from 'vitest';
import { Battle, SLOT_COUNT } from '../sim/battle';
import { hashBattle } from '../sim/hash';
import { battleSetup } from '../sim/battleSetup';
import { newMeta, type MetaSave } from '../sim/meta';
import { playReplay, takeReplay } from '../sim/replay';
import { AUTO_MERGE_AFTER, autoMerge, autoMergeOpen, lowestPair } from '../sim/autoMerge';
import { englishPage, play, veteran, world } from './testWorld';

beforeAll(englishPage);

/** A battle with every cell open and filled: two fire 2★ heroes, two ice 1★, the rest all
 *  different, so the only pairs are the fire and the ice one. */
function full(): Battle {
  const b = new Battle(3);
  b.open.fill(true);
  const kinds = ['arcane', 'lightning', 'poison', 'wind', 'light', 'metal', 'vine'] as const;
  for (let s = 0; s < SLOT_COUNT; s++) b.slots[s] = { kind: kinds[s % kinds.length]!, star: 1 + Math.floor(s / kinds.length) } as never;
  const base = b.slots[0]!;
  b.slots[1] = { ...base, kind: 'fire', star: 2 };
  b.slots[4] = { ...base, kind: 'fire', star: 2 };
  b.slots[2] = { ...base, kind: 'ice', star: 1 };
  b.slots[6] = { ...base, kind: 'ice', star: 1 };
  return b;
}

function on(cleared = 19): MetaSave {
  const m = veteran();
  m.cleared = cleared;
  m.sound.autoMerge = true;
  return m;
}

describe('the pair a full grid merges', () => {
  it('is the lowest level that has one', () => {
    expect(lowestPair(full())).toEqual([2, 6]);
  });

  it('is none while a cell is free or nothing pairs up', () => {
    const b = full();
    b.slots[9] = null;
    expect(lowestPair(b)).toBeNull();
    const c = full();
    c.slots[6] = { ...c.slots[6]!, kind: 'wind', star: 9 };
    c.slots[4] = { ...c.slots[4]!, kind: 'vine', star: 9 };
    expect(lowestPair(c)).toBeNull();
  });
});

describe('the switch', () => {
  it('opens once stage AUTO_MERGE_AFTER is cleared, a rebrew climb counted', () => {
    const m = newMeta();
    m.cleared = AUTO_MERGE_AFTER - 1;
    expect(autoMergeOpen(m)).toBe(false);
    m.alchemy.rebrew.peak = AUTO_MERGE_AFTER;
    expect(autoMergeOpen(m)).toBe(true);
    m.alchemy.rebrew.peak = 0;
    m.cleared = AUTO_MERGE_AFTER;
    expect(autoMergeOpen(m)).toBe(true);
  });

  it('merges the lowest pair only when on and open, and not with a hero in hand', () => {
    expect(autoMerge({ ...on(), sound: { ...on().sound, autoMerge: false } }, full())).toBe(false);
    expect(autoMerge(on(AUTO_MERGE_AFTER - 1), full())).toBe(false);
    expect(autoMerge(on(), full(), true)).toBe(false);
    const b = full();
    expect(autoMerge(on(), b)).toBe(true);
    expect(b.slots[2]).toBeNull();
    expect(b.slots[6]!.star).toBe(2);
    expect(b.commands[b.commands.length - 1]).toMatchObject({ type: 'move', from: 2, to: 6 });
  });

  it('waits while a skill offer is open', () => {
    const b = full();
    b.choices = [];
    expect(autoMerge(on(), b)).toBe(false);
  });
});

describe('in a battle', () => {
  it('merges in the game loop once the grid fills, and waits while a hero is held', () => {
    const w = world(on(), () => {}, 'speed=1');
    play(w);
    const g = w.game;
    const b = g['battle']!;
    const f = full();
    b.open.fill(true);
    f.slots.forEach((h, s) => (b.slots[s] = h));
    g.view['dragFrom'] = 1;
    g['tick'](1 / 30);
    expect(b.slots[2]).not.toBeNull();
    g.view['dragFrom'] = null;
    g['tick'](1 / 30);
    expect(b.slots[2]).toBeNull();
  });

  it('plays a battle that merged on its own again from its replay, to the same hash', () => {
    const m = on();
    const b = new Battle(7, { ...battleSetup(m, 19), startGold: 100_000 });
    let merges = 0;
    for (let i = 0; i < 40_000 && !b.result; i++) {
      if (b.choices) b.choose(b.choices[0]!);
      if (b.catalystChoices) b.apply({ type: 'catalyst', id: b.catalystChoices[0]! });
      while (b.summon());
      if (autoMerge(m, b)) merges++;
      b.step();
    }
    expect(merges).toBeGreaterThan(3);
    const r = takeReplay(b);
    expect(hashBattle(playReplay(r))).toBe(r.hash);
  });
});
