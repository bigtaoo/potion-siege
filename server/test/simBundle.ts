// The sim bundle the collector's proofs play with (server/runCheck.mjs), built for a test as the
// deploy builds it (scripts/buildRunCheck.mjs), into a directory of the test's.

import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

/** Builds the sim bundle into `dir`: its path. */
export function buildSim(dir: string): string {
  const out = join(dir, 'runCheck.mjs');
  execFileSync(process.execPath, ['scripts/buildRunCheck.mjs', out], { stdio: 'pipe' });
  return out;
}
