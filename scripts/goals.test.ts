// `npm run goals`: the goal stages (hold, escort, beacon; src/sim/goals) against the stages on
// either side of them, at the arrival save, as ref/design/s16-enemies-goals.md tunes them: each
// goal stage's first-try win rate within 10 points of its neighbours' mean, and a hold or beacon
// stage 0.7-1.1 times as long as they are. Prints a table; SEEDS=n for more or fewer seeds.
import { it } from 'vitest';
import { GOAL_STAGES } from '../src/sim/armyHooks';
import { playOut } from '../src/sim/bot';
import { battleSetup } from '../src/sim/meta';
import { ARRIVE, saveFor } from './guard/saves';

const SEEDS = Number(process.env.SEEDS ?? 40);

/** Win %, mean battle seconds and carts lost on `stage`, seeds 9000+. */
function play(stage: number): { win: number; secs: number; carts: number } {
  const setup = battleSetup(saveFor(ARRIVE[stage]), stage);
  let won = 0;
  let ticks = 0;
  let carts = 0;
  for (let i = 0; i < SEEDS; i++) {
    const b = playOut(9000 + i, 1200, setup);
    if (b.result === 'won') won++;
    ticks += b.time;
    if (b.goal?.id === 'escort' && (b.goal.hp ?? 1) <= 0) carts++;
  }
  return { win: (100 * won) / SEEDS, secs: ticks / SEEDS / 30, carts };
}

it('prints each goal stage against its neighbours', () => {
  const rows = ['| stage | goal | win % | neighbours | gap | s | neighbours s | × | carts lost |', '|---|---|---|---|---|---|---|---|---|'];
  for (const [at, id] of Object.entries(GOAL_STAGES)) {
    const stage = Number(at);
    const own = play(stage);
    const side = [play(stage - 1), play(stage + 1)];
    const win = (side[0].win + side[1].win) / 2;
    const secs = (side[0].secs + side[1].secs) / 2;
    const f = (n: number) => n.toFixed(1);
    const cells = [stage, id, f(own.win), f(win), f(own.win - win), f(own.secs), f(secs), (own.secs / secs).toFixed(2), own.carts];
    rows.push(`| ${cells.join(' | ')} |`);
  }
  console.log(`\n${SEEDS} seeds a stage, the arrival save (scripts/guard/saves.ts)\n\n${rows.join('\n')}\n`);
}, 0);
