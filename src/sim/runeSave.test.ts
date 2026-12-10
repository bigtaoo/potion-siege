import { describe, expect, it } from 'vitest';
import { bookAttempt } from './challenge';
import { battleSetup, newMeta, parseMeta } from './meta';
import { BAG_MAX, battleRunes, ENDLESS_RUNES_A_DAY, newRunes, parseRunes, queueEndlessRunes, queueRune, RUNE_CODES, RUNE_TIERS } from './runeSave';
import { RUNE_KINDS, runeKind, runeOf, runeTier } from './runeCodes';

// S19 runes in the save: a broken field is an empty one, a broken rune goes alone, and drops queue
// by the daily challenge's tiers and the endless tower's tenth floors (ref/design/s19-runes.md).

describe('rune codes', () => {
  it('pack a kind and a tier into one number and back', () => {
    expect(runeOf(3, 2)).toBe(14);
    expect(runeKind(14)).toBe('hunter');
    expect(runeTier(14)).toBe(2);
    expect(RUNE_CODES).toBe(RUNE_KINDS.length * RUNE_TIERS);
  });
});

describe('parseRunes', () => {
  it('reads nothing as empty', () => {
    for (const v of [undefined, null, 5, 'x', [], [1, 2]]) expect(parseRunes(v)).toEqual(newRunes());
  });

  it('keeps a good save as it was', () => {
    const s = { bag: [0, 5, 23], on: { fire: [1, 6, 22] }, pending: [0, 3], seed: 77, n: 9, day: '2026-12-10', endless: 2, seen: true };
    expect(parseRunes(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('drops the broken runes alone', () => {
    const s = parseRunes({ bag: [0, -1, 24, 1.5, 'x', null, 7], pending: [0, 4, -1, 2, 'a'] });
    expect(s.bag).toEqual([0, 7]);
    expect(s.pending).toEqual([0, 2]);
  });

  it('keeps three runes on a potion at most, no kind twice, and no unknown potion', () => {
    const s = parseRunes({ on: { fire: [0, 1, 4, 8, 12], ice: 'x', dragon: [0], wind: [] } });
    expect(s.on).toEqual({ fire: [0, 4, 8] });
  });

  it('caps the bag, the endless count and broken numbers', () => {
    const s = parseRunes({ bag: Array(99).fill(1), endless: 99, seed: -4, n: 'x', day: 3 });
    expect(s.bag).toHaveLength(BAG_MAX);
    expect(s.endless).toBe(ENDLESS_RUNES_A_DAY);
    expect([s.seed, s.n, s.day]).toEqual([0, 0, '']);
  });

  it('keeps seen as stored (the first roll sets it, runeRoll.ts)', () => {
    expect(parseRunes({ seen: true }).seen).toBe(true);
    expect(parseRunes({ seen: 1 }).seen).toBe(false);
    expect(parseRunes({}).seen).toBe(false);
  });

  it('rides through the save', () => {
    const m = newMeta();
    m.runes.bag.push(5);
    m.runes.on.fire = [2];
    const back = parseMeta(JSON.stringify(m));
    expect(back.runes.bag).toEqual([5]);
    expect(back.runes.on).toEqual({ fire: [2] });
    expect(parseMeta(JSON.stringify({ ...m, runes: 'broken' })).runes).toEqual(newRunes());
  });
});

describe('queueing drops', () => {
  it('queues rows in range and stops at the cap', () => {
    const s = newRunes();
    queueRune(s, -2);
    queueRune(s, 9);
    expect(s.pending).toEqual([0, 3]);
    for (let i = 0; i < 50; i++) queueRune(s, 1);
    expect(s.pending).toHaveLength(32);
  });

  it('gives a challenge rune for each tier first reached today', () => {
    const m = newMeta();
    bookAttempt(m, 4);
    expect(m.runes.pending).toEqual([0]);
    bookAttempt(m, 5);
    expect(m.runes.pending).toEqual([0]);
    bookAttempt(m, 12);
    expect(m.runes.pending).toEqual([0, 1, 2]);
  });

  it('gives an endless rune every tenth floor, four a day, and none twice for a revived run', () => {
    const s = newRunes();
    expect(queueEndlessRunes(s, 'd1', 0, 9)).toBe(0);
    expect(queueEndlessRunes(s, 'd1', 0, 25)).toBe(2);
    expect(s.pending).toEqual([0, 1]);
    // revived at 25, on to 33: only floor 30 is new
    expect(queueEndlessRunes(s, 'd1', 25, 33)).toBe(1);
    expect(s.pending).toEqual([0, 1, 2]);
    expect(queueEndlessRunes(s, 'd1', 0, 60)).toBe(1);
    expect(s.pending).toEqual([0, 1, 2, 0]);
    expect(queueEndlessRunes(s, 'd1', 0, 60)).toBe(0);
    // a new day starts the count again; floors 40 and 50 are the chapter odds
    expect(queueEndlessRunes(s, 'd2', 30, 55)).toBe(2);
    expect(s.pending.slice(-2)).toEqual([3, 3]);
  });
});

describe('battleRunes', () => {
  it('takes the lineup potions only and is absent without any', () => {
    const m = newMeta();
    expect(battleSetup(m).runes).toBeUndefined();
    m.runes.on[m.lineup[0]] = [1, 5];
    m.runes.on.metal = [2];
    expect(battleRunes(m.runes, m.lineup)).toEqual({ [m.lineup[0]]: [1, 5] });
    expect(battleSetup(m).runes).toEqual({ [m.lineup[0]]: [1, 5] });
  });
});
