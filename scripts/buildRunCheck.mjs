// Builds server/runCheck.mjs, the sim the collector plays a board score's replay on
// (src/sim/runProof.ts, server/proofCheck.mjs): one ES module, no imports, built before the
// server's files go to the box (.github/workflows/ci.yml deploy-server) and before the tests that
// start a collector. Not checked in (.gitignore): the sim is the source, this is its build.
//
//   node scripts/buildRunCheck.mjs [out]      (default server/runCheck.mjs)
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = process.argv[2] ?? `${root}server/runCheck.mjs`;

await build({
  entryPoints: [`${root}src/sim/runProof.ts`],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'node22',
  outfile: out,
  banner: { js: '// Built by scripts/buildRunCheck.mjs from src/sim/runProof.ts: do not edit.' },
  legalComments: 'none',
  logLevel: 'warning',
});
