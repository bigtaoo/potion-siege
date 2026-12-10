// `npm run combos`: how strong every four-potion lineup is (ref/design/s18-units-batch1.md, section 7).
// Runs scripts/combos.test.ts in SHARDS (default 4) side by side, then ranks the lineups against
// their median and judges the campaign by section 7's rules for S18's potions:
//   1. no lineup with a new potion beats the strongest lineup of the older ones
//   2. each new potion's lineups average within ±10% of the median
//   3. (batch 2, ref/design/s18-units-batch2.md) the lineups with a new potion are over +15% no more
//      often than OVER (default 0.149, the twelve's share before batch 2)
//   and, with --talents, the same rule 1 with each new potion's Lv 20 talents forced on, on the
//   three strongest lineups it is in
// Prints the count over +15% (the older nine's own rule, the poison / vine retune's goal: at most 5%
// of the lineups, none over +25%). Not part of `npm run check` (~10 min); the table goes in the doc.
//   npm run combos [-- --endless] [-- --talents]   env passes through (SEEDS, BUDGET, STAGE, KINDS, BAL)
// The endless measure is looked at, not judged; so is --placed (batch 2's rule 5): every lineup with
// amber again, the amber stepped beside the most potions (PLACE=amber in combos.test.ts).
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** The batch being judged: NEW=tide,stone,umbra for batch 1's. */
const NEW = (process.env.NEW ?? 'amber,comet,charm').split(',');
const OVER = Number(process.env.OVER ?? 0.149);
const ENDLESS = process.argv.includes('--endless');
const TALENTS = process.argv.includes('--talents');
const PLACED = process.argv.includes('--placed');
const SHARDS = Number(process.env.SHARDS ?? 4);
const dir = mkdtempSync(join(tmpdir(), 'combos-'));

function shard(env) {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', ['vitest', 'run', '--config', 'scripts/vitest.combos.config.js'], {
      env: { ...process.env, COMBO_MODE: ENDLESS ? 'endless' : 'campaign', ...env },
      shell: true,
      stdio: ['ignore', 'ignore', 'pipe'],
    });
    let err = '';
    child.stderr.on('data', (d) => (err += d));
    child.on('exit', (code) => (code === 0 ? resolve(JSON.parse(readFileSync(env.OUT, 'utf8'))) : reject(new Error(`shard failed:\n${err}`))));
  });
}

async function play(tag, extra = {}) {
  const one = (i) => shard({ ...extra, SHARD: String(i), OF: String(SHARDS), OUT: join(dir, `${tag}-${i}.json`) });
  const parts = await Promise.all(Array.from({ length: SHARDS }, (_, i) => one(i)));
  return parts.flat();
}

const pct = (x, med) => `${x / med * 100 - 100 >= 0 ? '+' : ''}${(x / med * 100 - 100).toFixed(1)}%`;
const hasNew = (r) => r.lineup.some((k) => NEW.includes(k));

const t0 = Date.now();
const rows = (await play('all')).sort((a, b) => b.score - a.score);
const vals = rows.map((r) => r.score).sort((a, b) => a - b);
const med = vals[Math.floor((vals.length - 1) / 2)];
const old = rows.filter((r) => !hasNew(r));
const oldTop = old[0]?.score ?? Infinity;
const over = (k) => rows.filter((r) => r.score > med * k).length;
const bal = process.env.BAL ? ` (BAL=${process.env.BAL})` : '';
const mins = ((Date.now() - t0) / 60000).toFixed(1);
console.log(`# ${ENDLESS ? 'endless' : 'campaign'}${bal}: ${rows.length} lineups, median ${med.toFixed(2)}, ${mins} min\n`);
const under = rows.filter((r) => r.score < med * 0.85).length;
console.log(`- over +15%: ${over(1.15)} (${(over(1.15) / rows.length * 100).toFixed(1)}%), over +25%: ${over(1.25)}, under -15%: ${under}`);
console.log(`- strongest of the older ones: ${old[0]?.lineup.join('+')} ${pct(oldTop, med)}`);
const fails = [];
const newTop = rows.find(hasNew);
if (newTop) {
  console.log(`- strongest with a new potion: ${newTop.lineup.join('+')} ${pct(newTop.score, med)}`);
  if (newTop.score > oldTop) fails.push(`rule 1: ${newTop.lineup.join('+')} beats ${old[0].lineup.join('+')}`);
  const withNew = rows.filter(hasNew);
  const share = withNew.filter((r) => r.score > med * 1.15).length / withNew.length;
  console.log(`- with a new potion over +15%: ${(share * 100).toFixed(1)}% of ${withNew.length}`);
  if (share > OVER) fails.push(`rule 3: ${(share * 100).toFixed(1)}% of the lineups with a new potion are over +15%`);
}
console.log('\n| potion | lineups | average | vs median |\n|---|---|---|---|');
const kinds = [...new Set(rows.flatMap((r) => r.lineup))];
for (const k of kinds) {
  const mine = rows.filter((r) => r.lineup.includes(k));
  const avg = mine.reduce((a, r) => a + r.score, 0) / mine.length;
  console.log(`| ${k} | ${mine.length} | ${avg.toFixed(2)} | ${pct(avg, med)} |`);
  if (NEW.includes(k) && Math.abs(avg / med - 1) > 0.1) fails.push(`rule 2: ${k} averages ${pct(avg, med)}`);
}
if (TALENTS) {
  console.log('\n| talent forced on | lineup | score | vs median |\n|---|---|---|---|');
  for (const k of NEW.filter((n) => kinds.includes(n))) {
    const top = rows.filter((r) => r.lineup.includes(k)).slice(0, 3);
    for (const pick of [0, 1]) {
      const got = await play(`${k}${pick}`, { LINEUPS: top.map((r) => r.lineup.join('+')).join(';'), TALENT: `${k}:1:${pick}` });
      for (const r of got) {
        console.log(`| ${k} Lv 20 ${'cd'[pick]} | ${r.lineup.join('+')} | ${r.score.toFixed(2)} | ${pct(r.score, med)} |`);
        if (r.score > oldTop) fails.push(`rule 4: ${k} Lv 20 ${'cd'[pick]} lifts ${r.lineup.join('+')} past the older ones' best`);
      }
    }
  }
}
if (PLACED) {
  const mine = rows.filter((r) => r.lineup.includes('amber'));
  const got = await play('placed', { LINEUPS: mine.map((r) => r.lineup.join('+')).join(';'), PLACE: 'amber' });
  const avg = (rs) => rs.reduce((a, r) => a + r.score, 0) / rs.length;
  const top = got.sort((a, b) => b.score - a.score)[0];
  console.log(`\n- amber placed right: ${mine.length} lineups average ${pct(avg(got), med)} (as summoned ${pct(avg(mine), med)}),`);
  console.log(`  strongest ${top.lineup.join('+')} ${pct(top.score, med)}, over +15% ${got.filter((r) => r.score > med * 1.15).length}`);
}
console.log('\n| lineup | score | vs median | wins |\n|---|---|---|---|');
for (const r of rows) console.log(`| ${r.lineup.join('+')} | ${r.score.toFixed(2)} | ${pct(r.score, med)} | ${r.wins.toFixed(2)} |`);
rmSync(dir, { recursive: true, force: true });
if (ENDLESS) process.exit(0);
console.log(fails.length ? `\nFAIL\n${fails.join('\n')}` : '\nPASS (rules 1, 2, 3' + (TALENTS ? ', 4)' : ')'));
process.exit(fails.length ? 1 : 0);
