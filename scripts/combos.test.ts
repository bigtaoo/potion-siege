// One shard of `npm run combos` (scripts/combos.mjs runs four side by side and judges them): every
// lineup it is given, each on a save that spent the same budget the cheapest way first on its four
// and the workshop, played by the bot on a few seeds. A lineup's score is the wave it reached, +1
// for a win, plus the share of the wall left. Writes its rows as JSON to OUT.
//   COMBO_MODE campaign (stage STAGE, default 40) or endless; BUDGET crystals; SEEDS; MAXSEC
//   SHARD / OF: this shard's share of the lineups; KINDS (comma list) to pick the four from
//   LINEUPS (a+b+c+d;...) instead of every four; TALENT kind:tier:pick forced on for that kind;
//   BAL a JSON patch of balance.json to try a tune on; RUNES (a+b+c of runeSave's kinds) legendary on
//   every potion of the four (npm run runes)
// NB: not MODE, which vitest sets to "test".
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { playOut } from '../src/sim/bot';
import { endlessSetup } from '../src/sim/endless';
import { battleSetup, buyWorkshop, heroCost, newMeta, raiseHero, workshopCost, type MetaSave, type WorkshopId } from '../src/sim/meta';
import { RUNE_KINDS, runeOf, type RuneKind } from '../src/sim/runeCodes';
import type { TalentPick } from '../src/sim/talents';
import { HERO_KINDS, LINEUP, type HeroKind } from '../src/sim/types';
import { overrideBalance } from './balOverride';

const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const ENDLESS = env.COMBO_MODE === 'endless';
const SEEDS = Number(env.SEEDS ?? (ENDLESS ? 6 : 8));
const BUDGET = Number(env.BUDGET ?? (ENDLESS ? 56000 : 50000));
const STAGE = Number(env.STAGE ?? 40);
const MAXSEC = Number(env.MAXSEC ?? 2400);

/** A save past the campaign whose `budget` went, cheapest buy first, on `lineup` and the workshop. */
export function comboSave(budget: number, lineup: readonly HeroKind[]): MetaSave {
  const m = newMeta();
  m.lineup = [...lineup];
  m.unlocked = lineup.filter((k) => !LINEUP.includes(k));
  m.cleared = 50;
  m.crystals = budget;
  for (;;) {
    let best: { cost: number; buy: () => boolean } | null = null;
    for (const k of m.lineup) {
      const c = heroCost(m.heroes[k]);
      if (c !== null && (!best || c < best.cost)) best = { cost: c, buy: () => raiseHero(m, k) };
    }
    for (const id of ['wall', 'startGold', 'crystals'] as WorkshopId[]) {
      const c = workshopCost(id, m.workshop[id]);
      if (c !== null && (!best || c < best.cost)) best = { cost: c, buy: () => buyWorkshop(m, id) };
    }
    if (!best || m.crystals < best.cost || !best.buy()) break;
  }
  m.crystals = 0;
  return m;
}

/** Every way to pick `n` of `from`, in order. */
export function fours(n: number, from: readonly HeroKind[]): HeroKind[][] {
  if (n === 0) return [[]];
  const out: HeroKind[][] = [];
  from.forEach((k, i) => {
    for (const rest of fours(n - 1, from.slice(i + 1))) out.push([k, ...rest]);
  });
  return out;
}

it('plays its share of the lineups', () => {
  if (env.BAL) overrideBalance(JSON.parse(env.BAL));
  const kinds = (env.KINDS ? env.KINDS.split(',') : [...HERO_KINDS]) as HeroKind[];
  const every = env.LINEUPS ? env.LINEUPS.split(';').map((l) => l.split('+') as HeroKind[]) : fours(4, kinds);
  const of = Number(env.OF ?? 1);
  const mine = every.filter((_, i) => i % of === Number(env.SHARD ?? 0));
  const [tk, tier, pick] = env.TALENT ? env.TALENT.split(':') : [];
  const rows = mine.map((lineup) => {
    const setup = ENDLESS ? endlessSetup(comboSave(BUDGET, lineup)) : battleSetup(comboSave(BUDGET, lineup), STAGE);
    if (tk) {
      // the talent on whatever level the budget bought: the check is what it adds, not when it opens
      const p: TalentPick[] = [-1, -1, -1];
      p[Number(tier)] = Number(pick) as TalentPick;
      setup.talents = { ...setup.talents, [tk]: p };
    }
    const runes = env.RUNES ? env.RUNES.split('+').map((r) => runeOf(RUNE_KINDS.indexOf(r as RuneKind), 3)) : null;
    if (runes) setup.runes = Object.fromEntries(lineup.map((k) => [k, runes]));
    let sum = 0;
    let wins = 0;
    for (let s = 0; s < SEEDS; s++) {
      const b = playOut(5000 + s, MAXSEC, setup);
      sum += b.wave + (b.result === 'won' ? 1 : 0) + Math.max(0, b.wall) / b.wallMax;
      if (b.result === 'won') wins++;
    }
    return { lineup, score: sum / SEEDS, wins: wins / SEEDS };
  });
  writeFileSync(env.OUT ?? 'combos.json', JSON.stringify(rows));
});
