// One proof played in a thread of its own (server/proofCheck.mjs starts it): the sim bundle
// (server/runCheck.mjs, built from src/sim/runProof.ts) plays the replay on the save and the
// verdict goes back as the thread's one message.

import { parentPort, workerData } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';

const { sim, save, replay, week, want } = /** @type {{ sim: string, save: string, replay: unknown, week: string, want?: unknown }} */ (workerData);
/** @type {{ proveRun: (save: string, replay: unknown, week: string, want?: unknown) => unknown } | null} */
let mod = null;
try {
  mod = await import(pathToFileURL(sim).href);
} catch (err) {
  // no bundle here (not built): nothing is said of the run
  parentPort?.postMessage({ down: `no sim at ${sim}: ${err instanceof Error ? err.message : err}` });
}
if (mod) {
  let verdict;
  try {
    verdict = want ? mod.proveRun(save, replay, week, want) : mod.proveRun(save, replay, week);
  } catch (err) {
    verdict = { ok: false, why: `threw: ${err instanceof Error ? err.message : err}` };
  }
  parentPort?.postMessage(verdict);
}
