import { describe, expect, it } from 'vitest';
import { Battle } from './battle';
import { botAct } from './bot';
import { hashBattle } from './hash';
import { TICK_RATE } from './math/fixed';
import { BASE_SETUP, battleSetup, newMeta, type BattleSetup } from './meta';
import { reactionPower } from './reactionPower';
import { playReplay, takeReplay } from './replay';
import { RUNE_VALUES, runeFx } from './runeMods';
import { RUNE_KINDS, runeOf } from './runeCodes';
import type { HeroKind } from './types';

// S19 runes in battle: the value table read into permille, and each kind changing a battle a bot
// plays, which a replay plays back to the same hash. Without runes a setup has no `runes` and the
// battle has no rune mods, so every battle without them plays as before.

/** A bot battle on `setup` for `seconds`. */
function play(setup: BattleSetup, seconds: number, seed = 3): Battle {
  const b = new Battle(seed, setup);
  while (b.time < seconds * TICK_RATE && b.result === null) {
    botAct(b);
    b.step();
    b.drain();
  }
  return b;
}

/** Stage 17 (chapter 2's elite stage: elites in the crowd, enemies that reach a new save's wall),
 *  with a legendary rune of `kind` on every potion. */
function withRunes(kind: number | null): BattleSetup {
  const base = battleSetup(newMeta(), 17);
  if (kind === null) return base;
  const runes: Partial<Record<HeroKind, number[]>> = {};
  for (const k of base.lineup) runes[k] = [runeOf(kind, 3)];
  return { ...base, runes };
}

describe('runeFx', () => {
  it('is absent without runes', () => {
    expect(runeFx(undefined)).toEqual({});
    expect(new Battle(1, BASE_SETUP).fixed.rune).toEqual({});
  });

  it('reads each rune as its permille and adds kinds up', () => {
    const fx = runeFx({ fire: [runeOf(0, 0), runeOf(3, 3), runeOf(5, 1)], ice: [runeOf(4, 2)] })!;
    expect(fx.fire).toEqual([14, 0, 0, 105, 0, 56]);
    expect(fx.ice).toEqual([0, 0, 0, 0, 63, 0]);
  });

  it('counts a code out of range as nothing', () => {
    expect(runeFx({ fire: [-1, 24, 99] })!.fire).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('grows with the tier, each kind', () => {
    for (const row of RUNE_VALUES) for (let t = 1; t < row.length; t++) expect(row[t]).toBeGreaterThan(row[t - 1]);
    expect(RUNE_VALUES).toHaveLength(RUNE_KINDS.length);
  });
});

describe('runes in battle', () => {
  const plain = play(withRunes(null), 150);

  it.each(RUNE_KINDS.map((k, i) => [k, i] as const))('%s changes the battle and plays back', (_, i) => {
    const b = play(withRunes(i), 150);
    expect(hashBattle(b)).not.toBe(hashBattle(plain));
    const r = JSON.parse(JSON.stringify(takeReplay(b)));
    expect(hashBattle(playReplay(r))).toBe(r.hash);
  });

  it('makes the board stronger: sweep and swift deal more by the same time', () => {
    const dealt = (b: Battle) => Object.values(b.dealt).reduce((a, x) => a + x, 0);
    // over five seeds: one battle's chance (who a shot lands on) outweighs a few percent
    const at = (s: BattleSetup) => [1, 2, 3, 4, 5].reduce((a, seed) => a + dealt(play(s, 60, seed)), 0);
    const base = at(withRunes(null));
    expect(at(withRunes(2))).toBeGreaterThan(base);
    expect(at(withRunes(0))).toBeGreaterThan(base);
  });

  it('gives resonance only to the reactions its own potion sets off', () => {
    const b = new Battle(1, { ...BASE_SETUP, runes: { fire: [runeOf(5, 3)] } });
    expect(reactionPower(b, 'steam', 'fire').power).toBeCloseTo(reactionPower(b, 'steam').power * (1 + RUNE_VALUES[5][3] / 1000));
    expect(reactionPower(b, 'steam', 'ice').power).toBe(reactionPower(b, 'steam').power);
  });
});
