// The files the size checks walk (scripts/checkFileLength.mjs, scripts/checkLineWidth.mjs): every
// source file under src/, scripts/ and server/, as [path with forward slashes, text] pairs.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIRS = ['src', 'scripts', 'server'];
const EXTS = ['.ts', '.mts', '.mjs', '.js', '.py', '.sh', '.css', '.html'];
/** Built, not written: the sim bundle the collector proves scores with (scripts/buildRunCheck.mjs). */
const BUILT = ['server/runCheck.mjs'];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (EXTS.some((e) => name.endsWith(e))) yield p;
  }
}

export function* sourceFiles() {
  for (const d of DIRS) {
    for (const file of walk(join(ROOT, d))) {
      const path = relative(ROOT, file).split(sep).join('/');
      if (!BUILT.includes(path)) yield [path, readFileSync(file, 'utf8')];
    }
  }
}
