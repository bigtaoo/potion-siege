// One shard of `npm run combos` (scripts/combos.mjs runs four side by side and judges them): every
// lineup it is given, each on a save that spent the same budget the cheapest way first on its four
// and the workshop, played by the bot on a few seeds. A lineup's score is the wave it reached, +1
// for a win, plus the share of the wall left. Writes its rows as JSON to OUT.
//   COMBO_MODE campaign (stage STAGE, default 40) or endless; BUDGET crystals; SEEDS; MAXSEC
//   SHARD / OF: this shard's share of the lineups; KINDS (comma list) to pick the four from
//   LINEUPS (a+b+c+d;...) instead of every four; TALENT kind:tier:pick forced on for that kind;
//   BAL a JSON patch of balance.json to try a tune on; RUNES (a+b+c of runeSave's kinds) legendary on
//   every potion of the four (npm run runes); K2 a patch of src/sim/kinds2/kinds2.json (its heroes'
//   damage and interval are copied into balance.json as the chunk loads: those go in BAL); PLACE=amber:
//   after the bot, an amber steps to the free cell with the most other potions beside it
//   (ref/design/s18-units-batch2.md 七, rule 5)
// NB: not MODE, which vitest sets to "test".
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { Battle } from '../src/sim/battle';
import { botAct } from '../src/sim/bot';
import { besides } from '../src/sim/kinds2/amber';
import { N } from '../src/sim/kinds2/state';
import { TICK_RATE } from '../src/sim/math/fixed';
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

/** K2's patch, merged key by key at any depth into the live table (anything not an object replaced whole). */
function patch(into: object, from: object): void {
  for (const [k, v] of Object.entries(from)) {
    const old: unknown = Reflect.get(into, k);
    if (v && typeof v === 'object' && !Array.isArray(v) && old && typeof old === 'object') patch(old, v);
    else Reflect.set(into, k, v);
  }
}

/** Rule 5's player who places amber: one amber a tick steps to the free cell with more non-amber
 *  potions beside it than it has now (the most such). */
function placeAmber(b: Battle): void {
  const near = (s: number, from: number) => besides(s, false).filter((n) => n !== from && b.slots[n] && b.slots[n]!.kind !== 'amber').length;
  for (const a of b.slots) {
    if (!a || a.kind !== 'amber') continue;
    let to = -1;
    let most = near(a.slot, a.slot);
    for (const s of b.freeSlots()) {
      const n = near(s, a.slot);
      if (n > most) (most = n), (to = s);
    }
    if (to >= 0) return void b.move(a.slot, to);
  }
}

/** The bot's battle (bot.ts playOut), with PLACE's step after the bot's. */
function playOut(seed: number, maxSeconds: number, setup: ReturnType<typeof battleSetup>): Battle {
  const b = new Battle(seed, setup);
  for (let t = 0; t < maxSeconds * TICK_RATE && b.result === null; t++) {
    botAct(b);
    if (env.PLACE === 'amber') placeAmber(b);
    b.step();
    b.drain();
  }
  return b;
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
  if (env.K2) patch(N, JSON.parse(env.K2));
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
