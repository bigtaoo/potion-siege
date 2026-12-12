// One proof played in a thread of its own (server/proofCheck.mjs starts it): the sim bundle
// (server/runCheck.mjs, built from src/sim/runProof.ts) plays the replay on the save and the
// verdict goes back as the thread's one message.

import { parentPort, workerData } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';

/** @typedef {{ sim: string, save: string, replay: unknown, week: string, want?: unknown, served?: unknown[] }} Job */
const { sim, save, replay, week, want, served } = /** @type {Job} */ (workerData);
/** @type {{ proveRun: (save: string, replay: unknown, week: string, want?: unknown, served?: unknown[]) => unknown } | null} */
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
    verdict = mod.proveRun(save, replay, week, want ?? null, served ?? []);
  } catch (err) {
    verdict = { ok: false, why: `threw: ${err instanceof Error ? err.message : err}` };
  }
  parentPort?.postMessage(verdict);
}
