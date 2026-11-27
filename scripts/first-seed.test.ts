// `npx vitest run --config scripts/vitest.seed.config.js`: scores seeds for the new player's first
// battle (FIRST_SEED in src/sim/firstSeed.ts) on the stage 1 base setup. SEEDS=2000 sets how many,
// ONLY=1764 scores that one seed alone, TOP=n prints n lines instead of 25.
// The opening is what every new player sees the same: the first three summons (taken one at a
// time as gold allows, before any shot rolls a crit) and wave 1's spawn places. The rest of the
// battle depends on the player, so it is judged by the bot at four paces.
import { it } from 'vitest';
import { Battle } from '../src/sim/battle';
import { botAct } from '../src/sim/bot';
import { TICK_RATE } from '../src/sim/math/fixed';
import { BASE_SETUP } from '../src/sim/meta';
import { BALANCE } from '../src/sim/types';
import { mergeablePair } from '../src/sim/tutorial';

const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const N = Number(env.SEEDS ?? 2000);
/** Bot paces (ticks between actions): instant, 0.5 s, 1 s, 2 s. */
const PACES = [1, 15, 30, 60];
/** Summons the opening is read over: the three the tutorial walks a new player through, and the
 *  free ones it gives while the gold for 强化 comes in, which show where the later ones land. */
const OPENING_SUMMONS = 5;
/** The wall the first battle should end on: grazed, so the finale had a stake. */
const WALL_WANT = 75;

/** The bot acting every `every` ticks (a skill pick at once): a slower player. */
function play(seed: number, every: number): Battle {
  const b = new Battle(seed, BASE_SETUP);
  for (let t = 0; t < 1200 * TICK_RATE && b.result === null; t++) {
    if (b.choices || t % every === 0) botAct(b);
    b.step();
    b.drain();
  }
  return b;
}

/** Columns no button's hand covers on a tall screen: 强化 sits over 0-1, 召唤 over 5-6. */
const clear = (slot: number) => {
  const col = slot % BALANCE.grid.cols;
  return col >= 2 && col <= 4;
};

const wallPct = (b: Battle) => Math.round((100 * Math.max(0, b.wall)) / b.wallMax);

it('scores first-battle seeds', () => {
  const all: { seed: number; score: number; wins: number; line: string }[] = [];
  const only = env.ONLY ? Number(env.ONLY) : 0;
  for (let seed = only || 1; seed <= (only || N); seed++) {
    const b = new Battle(seed, BASE_SETUP);
    const kinds: string[] = [];
    const slots: number[] = [];
    let pairAt = 0;
    const xs: number[] = [];
    const seen = new Set<number>();
    for (let t = 0; t < 30 * TICK_RATE; t++) {
      if (slots.length < OPENING_SUMMONS && b.summon()) {
        const h = b.slots.find((s) => s && !slots.includes(s.slot))!;
        if (kinds.length < 3) kinds.push(h.kind);
        slots.push(h.slot);
        if (!pairAt && mergeablePair(b)) pairAt = kinds.length;
      }
      b.step();
      b.drain();
      for (const e of b.enemies) if (b.wave === 1 && !seen.has(e.id)) (seen.add(e.id), xs.push(e.x));
    }
    // wave 1: how evenly it comes down the two halves of the field
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    const left = xs.filter((x) => x < mid).length;
    const balance = Math.min(left, xs.length - left) / Math.max(1, xs.length);
    const runs = PACES.map((every) => play(seed, every));
    const wins = runs.filter((r) => r.result === 'won').length;
    const walls = runs.map(wallPct);
    const gap = pairAt === 2 ? Math.abs(slots[0] - slots[1]) : 9;
    // a pair from the first two summons, side by side, so the merge step is one short drag
    let score = pairAt === 2 ? 3 + (gap === 1 ? 1 : 0) : pairAt === 3 ? 1 : 0;
    // ...and clear of the hands on 召唤 and 强化, which the tutorial points at while they stand there
    if (pairAt === 2 && clear(slots[0]) && clear(slots[1])) score += 2;
    // all three clear of the hands, not just the pair: the third stands there through 强化's
    // wait, and a potion under a hand fails src/game/tutorialHands.test.ts
    const allClear = slots.slice(0, 3).every(clear);
    if (allClear) score += 1.5;
    score += balance * 4; // up to 2
    // the wall should be grazed, not spotless. Every one of the 20 live players who walked away in
    // November left with the wall at 100%: a first battle that shows no danger shows no reason to
    // play a second one (ref/design/live-data-2026-11.md). Worth up to 2 around `WALL_WANT`, nothing
    // for an untouched wall or a close call; `wins` still weighs far more, so a seed that
    // loses at any pace is out of the running whatever its wall did. In seeds 1-2000 nothing both
    // opens well and bleeds: the bot defends stage 1 too well for that, and the term only picks
    // the one with some tension in it among those that open the same.
    const avgWall = walls.reduce((a, w) => a + w, 0) / PACES.length;
    score += wins * 1.5 + 2 * Math.max(0, 1 - Math.abs(avgWall - WALL_WANT) / 50);
    const line = `${seed}\tpair@${pairAt} gap ${gap}\t${kinds.join(',')}\tslots ${slots.join(',')}\tw1 n=${xs.length} bal=${balance.toFixed(2)}\twins ${wins}/${PACES.length} walls ${walls.join(',')}\tscore ${score.toFixed(2)}`;
    all.push({ seed, score, wins, line });
  }
  console.log(`seeds ${all.length}: won at every pace ${all.filter((r) => r.wins === PACES.length).length}, mean wins ${(all.reduce((a, r) => a + r.wins, 0) / all.length).toFixed(2)}/${PACES.length}`);
  all.sort((a, b) => b.score - a.score || a.seed - b.seed);
  for (const r of all.slice(0, Number(env.TOP ?? 25))) console.log(r.line);
});
