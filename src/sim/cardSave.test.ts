import { describe, expect, it } from 'vitest';
import { cardsFor, RARITIES, RARITY, type Rarity } from './cards';
import { chestCards, grantStarter, newCardSave, queueChest } from './cardSave';
import { battleSetup, canLevel, newMeta, parseMeta, SAVE_VERSION } from './meta';
import { BALANCE, HERO_KINDS, LINEUP, type HeroKind } from './types';

// Save v2 -> v3: levels stay, each open potion below the top gets its next level's cards once
// (ref/design/s17-collection.md section 7), checked rarity by rarity and level by level.

const LEVELS = [1, 2, 5, 6, 12, 20, 33, 39, 40];
const M = BALANCE.meta;

/** A v2 save that has played, with `kind` at `level` and open or not. */
function v2(kind: HeroKind, level: number, open: boolean): string {
  const m = newMeta() as unknown as Record<string, unknown>;
  delete m.cards;
  const heroes = { ...newMeta().heroes, [kind]: level };
  return JSON.stringify({ ...m, v: 2, runs: 12, crystals: 1e6, heroes, unlocked: open && !LINEUP.includes(kind) ? [kind] : [] });
}

const sample = (r: Rarity) => HERO_KINDS.find((k) => RARITY[k] === r)!;

describe('the v2 -> v3 migration', () => {
  for (const r of RARITIES) {
    const kind = sample(r);
    for (const level of LEVELS) {
      for (const open of LINEUP.includes(kind) ? [true] : [true, false]) {
        it(`${r} (${kind}) at level ${level}, ${open ? 'open' : 'locked'}`, () => {
          const m = parseMeta(v2(kind, level, open));
          expect(m.v).toBe(SAVE_VERSION);
          expect(m.heroes[kind]).toBe(level);
          const want = open && level < M.heroMax ? cardsFor(kind, level) : 0;
          expect(m.cards.pile[kind]).toBe(want);
          expect(m.cards.shards).toBe(0);
          // the battle it fields is the same as before the update
          const plain = { ...m, cards: newCardSave() };
          expect(battleSetup(m)).toEqual(battleSetup(plain));
          // the first upgrade after the update can be bought with the crystals at hand
          expect(canLevel(m, kind)).toBe(open && level < M.heroMax);
        });
      }
    }
  }

  it('gives the doc table cards (common 1 -> 3, 12 -> 9, 33 -> 23; vine 33 -> 3)', () => {
    expect([1, 12, 33].map((l) => parseMeta(v2('fire', l, true)).cards.pile.fire)).toEqual([3, 9, 23]);
    expect([12, 33].map((l) => parseMeta(v2('poison', l, true)).cards.pile.poison)).toEqual([5, 12]);
    expect([12, 33].map((l) => parseMeta(v2('light', l, true)).cards.pile.light)).toEqual([3, 6]);
    expect([12, 33].map((l) => parseMeta(v2('vine', l, true)).cards.pile.vine)).toEqual([2, 3]);
  });

  it('gives the cards once: a v3 save read again keeps what was spent', () => {
    const m = parseMeta(v2('fire', 12, true));
    m.cards.pile.fire = 1;
    const again = parseMeta(JSON.stringify(parseMeta(JSON.stringify(m))));
    expect(again.cards.pile.fire).toBe(1);
  });

  it('reads a broken cards field in a v2 save as the migration, not as nothing', () => {
    const m = JSON.parse(v2('fire', 12, true)) as Record<string, unknown>;
    expect(parseMeta(JSON.stringify({ ...m, cards: 'garbage' })).cards.pile.fire).toBe(9);
    expect(parseMeta(JSON.stringify({ ...m, cards: [1, 2] })).cards.pile.fire).toBe(9);
  });

  it('never gives the migration again once a save is v3 or later: a lost cards field reads empty', () => {
    const m = parseMeta(v2('fire', 12, true));
    m.cards.pile.fire = 1;
    for (const v of [3, 4, SAVE_VERSION, SAVE_VERSION + 1]) {
      for (const cards of [undefined, 'garbage', [1, 2]]) {
        const back = parseMeta(JSON.stringify({ ...m, v, cards }));
        expect(back.cards.pile.fire).toBe(0);
        expect(back.cards.seed).toBe(0);
        // it has played: its starter came with its first battle and does not come again
        expect(back.cards.starter).toBe(true);
        expect(grantStarter(back)).toBe(false);
      }
    }
    // one that never played still has its starter to come
    const fresh = parseMeta(JSON.stringify({ ...newMeta(), cards: undefined }));
    expect(fresh.cards.starter).toBe(false);
  });

  it('starts a fresh save with no cards and no seed', () => {
    for (const m of [parseMeta(null), parseMeta('{}'), newMeta()]) {
      expect(Object.values(m.cards.pile).every((n) => n === 0)).toBe(true);
      expect(m.cards.seed).toBe(0);
    }
  });

  it('seeds a migrated save from what it has done', () => {
    const a = parseMeta(v2('fire', 12, true));
    const b = parseMeta(v2('fire', 12, true).replace('"crystals":1000000', '"crystals":999999'));
    expect(a.cards.seed).toBeGreaterThan(0);
    expect(parseMeta(v2('fire', 12, true)).cards.seed).toBe(a.cards.seed);
    expect(a.cards.seed === b.cards.seed).toBe(false);
  });

  it('keeps a newer build cards fields it does not know (an OTA rollback)', () => {
    const m = parseMeta(v2('fire', 12, true));
    const newer = { ...m, v: SAVE_VERSION + 1, cards: { ...m.cards, later: 5 } };
    const back = JSON.parse(JSON.stringify(parseMeta(JSON.stringify(newer)))) as { cards: Record<string, unknown> };
    expect(back.cards.later).toBe(5);
    expect(back.cards.pile).toEqual(m.cards.pile);
  });
});

describe('the stored cards', () => {
  it('drop what does not fit', () => {
    const m = newMeta();
    const pending = [{ id: 'gold', n: 50 }, { id: 'box', n: 3 }, { id: 'wood', n: 0 }, null];
    const raw = { ...m, runs: 3, cards: { pile: { fire: -4, ice: 'x', arcane: 7.9 }, shards: 1e12, pending, adDay: 4 } };
    const c = parseMeta(JSON.stringify(raw)).cards;
    expect([c.pile.fire, c.pile.ice, c.pile.arcane]).toEqual([0, 0, 7]);
    expect(c.shards).toBe(1e9);
    expect(c.pending).toEqual([{ id: 'gold', n: 50 }]);
    expect(c.adDay).toBe('');
  });

  it('queue chests in order, pouches adding up in one', () => {
    const m = newMeta();
    queueChest(m, 'pouch', 2);
    queueChest(m, 'wood');
    queueChest(m, 'pouch', 3);
    queueChest(m, 'gold', 0);
    expect(m.cards.pending).toEqual([
      { id: 'pouch', n: 5 },
      { id: 'wood', n: 8 },
    ]);
  });

  it('size a pouch by the stage: 2 cards on stages 1-10, 6 on 41-50', () => {
    expect([1, 10, 11, 20, 41, 50].map((s) => chestCards('pouch', s))).toEqual([2, 2, 3, 3, 6, 6]);
    expect(['wood', 'silver', 'gold', 'chapter'].map((id) => chestCards(id as 'wood'))).toEqual([8, 20, 50, 100]);
  });

  it('read a v3 save from before S18 with tide, stone and umbra locked at level 1 and no cards', () => {
    const m = newMeta() as unknown as { heroes: Record<string, number>; cards: { pile: Record<string, number>; paid: Record<string, number> } };
    for (const k of ['tide', 'stone', 'umbra']) {
      delete m.heroes[k];
      delete m.cards.pile[k];
      delete m.cards.paid[k];
    }
    const back = parseMeta(JSON.stringify({ ...m, cleared: 12, runs: 30 }));
    for (const k of ['tide', 'stone', 'umbra'] as const) {
      expect(back.unlocked).not.toContain(k);
      expect(back.heroes[k]).toBe(1);
      expect(back.cards.pile[k]).toBe(0);
    }
  });

  it('put the starter cards in the starting four piles at once, enough for each one level', () => {
    const m = newMeta();
    m.crystals = 1e4;
    grantStarter(m);
    for (const k of LINEUP) expect(canLevel(m, k)).toBe(true);
    expect(m.cards.pending).toEqual([{ id: 'starter', n: 3 }]);
  });
});
