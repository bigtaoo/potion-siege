// `npm run runes`: S19's strength cap (ref/design/s19-runes.md section 4). Plays the 12 lineups of
// the section with every potion on legendary runes, each of the three presets, against no runes,
// through scripts/combos.test.ts (RUNES), and takes each lineup's best preset:
//   campaign (stage 40, 50000 crystals, 8 seeds): mean score ≤ +20%, no lineup over +35%
//   endless (56000 crystals, 6 seeds): mean wave ≤ +15%
// Not part of `npm run check` (~15-30 min); the table goes in the doc.
//   npm run runes [-- --campaign | --endless]   env passes through (SEEDS, BUDGET, STAGE)
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const LINEUPS = [
  'arcane+fire+ice+lightning', 'arcane+fire+ice+poison', 'ice+lightning+poison+vine', 'wind+light+metal+vine',
  'fire+ice+poison+wind', 'arcane+lightning+light+metal', 'fire+lightning+poison+metal', 'arcane+ice+wind+light',
  'ice+poison+light+vine', 'arcane+fire+metal+vine', 'lightning+wind+light+poison', 'fire+ice+lightning+metal',
];
export const PRESETS = ['swift+keen+sweep', 'swift+keen+hunter', 'swift+resonance+bulwark'];
const CAP = { campaign: { mean: 0.2, one: 0.35 }, endless: { mean: 0.15 } };
const modes = process.argv.includes('--endless') ? ['endless'] : process.argv.includes('--campaign') ? ['campaign'] : ['campaign', 'endless'];
const dir = mkdtempSync(join(tmpdir(), 'runes-'));

function run(mode, runes) {
  const out = join(dir, `${mode}-${runes || 'none'}.json`);
  return new Promise((resolve, reject) => {
    const child = spawn('npx', ['vitest', 'run', '--config', 'scripts/vitest.combos.config.js'], {
      env: { ...process.env, COMBO_MODE: mode, LINEUPS: LINEUPS.join(';'), RUNES: runes, OUT: out },
      shell: true,
      stdio: ['ignore', 'ignore', 'pipe'],
    });
    let err = '';
    child.stderr.on('data', (d) => (err += d));
    child.on('exit', (code) => (code === 0 ? resolve(JSON.parse(readFileSync(out, 'utf8'))) : reject(new Error(`${mode} ${runes} failed:\n${err}`))));
  });
}

const pct = (x) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1)}%`;
const fails = [];
for (const mode of modes) {
  const t0 = Date.now();
  const [base, ...presets] = await Promise.all(['', ...PRESETS].map((r) => run(mode, r)));
  const rows = base.map((b, i) => {
    const best = presets.map((p, j) => ({ preset: PRESETS[j], score: p[i].score })).sort((x, y) => y.score - x.score)[0];
    return { lineup: b.lineup.join('+'), base: b.score, ...best, gain: best.score / b.score - 1 };
  });
  const mean = rows.reduce((a, r) => a + r.gain, 0) / rows.length;
  const top = Math.max(...rows.map((r) => r.gain));
  console.log(`\n# ${mode}: ${rows.length} lineups, ${((Date.now() - t0) / 60000).toFixed(1)} min — mean ${pct(mean)}, highest ${pct(top)}\n`);
  console.log('| lineup | no runes | full runes | preset | gain |\n|---|---|---|---|---|');
  for (const r of rows) console.log(`| ${r.lineup} | ${r.base.toFixed(2)} | ${r.score.toFixed(2)} | ${r.preset} | ${pct(r.gain)} |`);
  const cap = CAP[mode];
  if (mean > cap.mean) fails.push(`${mode} mean ${pct(mean)} > ${pct(cap.mean)}`);
  if (cap.one && top > cap.one) fails.push(`${mode} highest ${pct(top)} > ${pct(cap.one)}`);
}
rmSync(dir, { recursive: true, force: true });
console.log(fails.length ? `\nFAIL\n${fails.join('\n')}` : '\nPASS');
process.exit(fails.length ? 1 : 0);
