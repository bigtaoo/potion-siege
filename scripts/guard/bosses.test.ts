// Balance guard for the chapter bosses (`npm run check:balance:slow`, a CI step of its own):
// `npm run bosses` on three stages a chapter, each boss against the steam tank in its place,
// pinned to a344dc7 and re-pinned for the wave-1 horde: its rushes reroll every seed's enemies,
// so these twenty seeds play other battles, while on 480 seeds the clock held (43.0% -> 42.4%
// won, the tank in its place 43.5% -> 44.4%). Re-pinned for the boss hit points of balance-tune
// (bee9f41): each boss is meant to sit 5-10 points under the tank (40 seeds, `npm run bosses`).
// Re-pinned for each potion's own pick of target (src/sim/targetPick.ts) and the hero damage cut
// that came with it (ref/design/targeting-prefs.md), then for tripod hp 30 -> 28 and anvil
// 39 -> 34, which put them back 7-8 points under the tank on 40 seeds.
// Re-pinned for the player-aimed spells (docs/spells.md) and the stage 31-50 hit points that put
// chapters 4-5 back on their old curve: on 40 seeds over stages 31-40 the anvil sits where it did
// against the tank (49/51% before, 47/48% after), the gear too (37/45%, 39/47%).
// Re-pinned for the potion reactions (src/sim/reactions.ts): their splash clears the clock's mice,
// so its hit points went 42 -> 49 to put it back under the tank (it was 13 points over with 42).
// Re-pinned for the stage goals (ref/design/s16-enemies-goals.md): a chapter's fifth and ninth
// stages are goal stages now, so the guard plays its first, fourth and eighth instead.
import { describe, it } from 'vitest';
import { playOut } from '../../src/sim/bot';
import { battleSetup } from '../../src/sim/meta';
import { BALANCE, BOSS_KINDS, type BossKind } from '../../src/sim/types';
import { bossForStage, FIRST_STAGE } from '../../src/sim/waves';
import { ARRIVE, expectNear, mean, saveFor, winRate } from './saves';

describe('chapter bosses', () => {
  it('keeps each boss as hard as the steam tank give or take its pin', () => {
    // bosses.test.ts: swap the tank into the boss's slot of BOSS_KINDS and back, seeds 1+
    const slots = BOSS_KINDS as unknown as BossKind[];
    const delta: Record<string, number> = {};
    for (const kind of BOSS_KINDS.slice(1) as BossKind[]) {
      const first = FIRST_STAGE[kind];
      const idx = slots.indexOf(bossForStage(first));
      const tank: number[] = [];
      const own: number[] = [];
      // the chapter's first stage, and its fourth and eighth: its fifth and ninth are goal stages
      for (const stage of [first, first + 3, first + BALANCE.bosses.chapter - 3]) {
        const setup = battleSetup(saveFor(ARRIVE[stage]), stage);
        const wins = () => winRate(Array.from({ length: 20 }, (_, i) => playOut(i + 1, 1200, setup)));
        own.push(wins());
        slots[idx] = 'boss';
        tank.push(wins());
        slots[idx] = kind;
      }
      delta[`${kind} win %`] = 100 * mean(own);
      delta[`${kind} - tank`] = 100 * (mean(own) - mean(tank));
    }
    expectNear('boss win % and its edge over the tank (20 seeds, 3 stages)', delta, {
      'clock win %': 86.7, 'clock - tank': 1.7,
      'tripod win %': 83.3, 'tripod - tank': 15,
      'anvil win %': 73.3, 'anvil - tank': -1.7,
      'gear win %': 58.3, 'gear - tank': 5,
    }, 15);
  }, 300_000);
});
