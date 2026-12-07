// Fails if any file under src/, scripts/ or server/ is over MAX_LINES, test files included
// (CLAUDE.md "File size"). Split long files by what they do instead of raising the limit.
// Same check as D:\standing's build/checkFileLength.mjs, plus a baseline that can hold a file
// over the limit at its count while it waits to be split: such a file may shrink but never grow,
// its number goes down with every change that shortens it, and it leaves the list at MAX_LINES
// or under.
import { countLines, lengthErrors, MAX_LINES } from './fileLength.mjs';
import { sourceFiles } from './sourceFiles.mjs';

// empty since 2026-10-19, when the files that were over the limit as the rule came in were split
const BASELINE = {};

function* counts() {
  for (const [path, text] of sourceFiles()) yield [path, countLines(text)];
}

const errors = lengthErrors(counts(), BASELINE);
if (errors.length) {
  console.error(`File length (max ${MAX_LINES} lines, CLAUDE.md "File size"):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
const left = Object.keys(BASELINE).length;
console.log(`file length ok (<= ${MAX_LINES} lines${left ? `; ${left} older files held at their baseline` : ''})`);
