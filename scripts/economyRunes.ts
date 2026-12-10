// The economy bot's runes (S19, ref/design/s19-runes.md section 9): after the daily challenge has
// queued its drops, the bot rolls them, puts the best of swift, keen and sweep it holds on each
// of the fielded four, and refines what is on them, cheapest first, with the shards the cards do
// not need (a fielded potion short of cards for its next level keeps that much back). RUNES=0
// plays without, for a baseline; RUNE_SCALE=0.7 plays every rune value × 0.7 and REFINE_SCALE=2 every
// refine cost × 2 (retunes to try).
import { cardsShort } from '../src/sim/cards';
import { fillPrice } from '../src/sim/chests';
import type { MetaSave } from '../src/sim/metaSchema';
import { RUNE_VALUES } from '../src/sim/runeMods';
import { equip, REFINE_COST, refine, refineCost, rollPending, type RuneAt } from '../src/sim/runeRoll';
import { runeKind, runeTier } from '../src/sim/runeCodes';

const WANT = ['swift', 'keen', 'sweep'] as const;

const SCALE = Number(process.env.RUNE_SCALE ?? 1);
if (SCALE !== 1) for (const row of RUNE_VALUES as number[][]) row.forEach((v, i) => (row[i] = Math.round(v * SCALE)));
const COST_SCALE = Number(process.env.REFINE_SCALE ?? 1);
if (COST_SCALE !== 1) (REFINE_COST as unknown as number[]).forEach((v, i, a) => (a[i] = Math.round(v * COST_SCALE)));

/** Rolls, fits and refines the save's runes; the runes rolled. */
export function tendRunes(m: MetaSave): number {
  const rolled = rollPending(m).length;
  for (const k of m.lineup) {
    for (const want of WANT) {
      const on = m.runes.on[k]?.find((r) => runeKind(r) === want);
      let best = -1;
      let tier = on === undefined ? -1 : runeTier(on);
      m.runes.bag.forEach((r, i) => {
        if (runeKind(r) === want && runeTier(r) > tier) [best, tier] = [i, runeTier(r)];
      });
      if (best >= 0) equip(m.runes, k, best);
    }
  }
  const keep = m.lineup.reduce((a, k) => a + (cardsShort(m, k) > 0 ? fillPrice(m, k) : 0), 0);
  for (;;) {
    let pick: { at: RuneAt; cost: number } | null = null;
    for (const kind of m.lineup) {
      const on = m.runes.on[kind] ?? [];
      for (let i = 0; i < on.length; i++) {
        const cost = refineCost(m.runes, { kind, i });
        if (cost !== null && (!pick || cost < pick.cost)) pick = { at: { kind, i }, cost };
      }
    }
    if (!pick || m.cards.shards - pick.cost < keep || !refine(m, pick.at)) break;
  }
  return rolled;
}

/** The fielded four's runes as one line for the report: each tier's count. */
export function runeTally(m: MetaSave): number[] {
  const n = [0, 0, 0, 0];
  for (const k of m.lineup) for (const r of m.runes.on[k] ?? []) n[runeTier(r)]++;
  return n;
}
