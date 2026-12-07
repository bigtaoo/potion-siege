// Fails if a file under src/, scripts/ or server/ has a line over MAX_WIDTH characters that its
// baseline does not hold (docs/plan-2026-12.md, S00). No formatter: the lines that were over the
// width as the rule came in (2026-12-07) are counted per file in scripts/lineWidthBaseline.json,
// and a file's count may only go down. `--lower` writes the lower counts back after a change has
// broken some of them; it never raises a count or adds a file.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { lowered, MAX_WIDTH, wideLines, widthErrors } from './lineWidth.mjs';
import { ROOT, sourceFiles } from './sourceFiles.mjs';

const FILE = join(ROOT, 'scripts', 'lineWidthBaseline.json');
const baseline = JSON.parse(readFileSync(FILE, 'utf8'));
const counts = [...sourceFiles()].map(([path, text]) => [path, wideLines(text)]);

if (process.argv.includes('--lower')) {
  const next = lowered(counts, baseline);
  writeFileSync(FILE, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`line width baseline: ${Object.keys(baseline).length} -> ${Object.keys(next).length} files`);
}

const errors = widthErrors(counts, JSON.parse(readFileSync(FILE, 'utf8')));
if (errors.length) {
  console.error(`Line width (max ${MAX_WIDTH} characters):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
const held = Object.values(baseline).reduce((a, b) => a + b, 0);
console.log(`line width ok (<= ${MAX_WIDTH} characters${held ? `; ${held} older lines in ${Object.keys(baseline).length} files held by the baseline` : ''})`);
