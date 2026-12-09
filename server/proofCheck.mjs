// Plays a proof's replay (server/proofDesk.mjs) in a worker thread (server/proofWorker.mjs), so a
// long run (a minute of CPU at most) never holds up the collector's requests: memory capped, cut
// off after CHECK_MS. The sim is the bundle scripts/buildRunCheck.mjs builds from src/sim into
// server/runCheck.mjs (the deploy builds it; COLLECTOR_RUN_CHECK names another, the tests').

import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

/** A run of six hours (the most a replay holds) plays in about a minute; well past that is stuck. */
export const CHECK_MS = 180_000;
/** The heap a check may grow to: a long run takes a few dozen MB. */
export const CHECK_MB = 96;

/** The sim bundle a check plays with. */
export const simPath = () => process.env.COLLECTOR_RUN_CHECK || fileURLToPath(new URL('./runCheck.mjs', import.meta.url));

/**
 * What a check says: the wave the replay reached on the save, why it proves nothing (`ok: false`;
 * a run that crashes the thread, runs out of memory or of CHECK_MS is no proof either), or that
 * nothing could be played here at all (`down`: no sim bundle), which says nothing of the run.
 * @typedef {{ ok: true, wave: number, ticks: number } | { ok: false, why: string } | { down: string }} Verdict
 */

/**
 * Plays `replay` on `save` as a tower run in `week` (a duel's: on the seed and overrides `want` names).
 * @param {{ save: string, replay: unknown, week: string, want?: { seed: number, remote: unknown } }} job @param {{ sim?: string, ms?: number }} [opts]
 * @returns {Promise<Verdict>}
 */
export function checkRun({ save, replay, week, want }, { sim = simPath(), ms = CHECK_MS } = {}) {
  return new Promise((resolve) => {
    /** @type {Worker} */
    let worker;
    try {
      worker = new Worker(new URL('./proofWorker.mjs', import.meta.url), {
        workerData: { sim, save, replay, week, want },
        resourceLimits: { maxOldGenerationSizeMb: CHECK_MB },
      });
    } catch (err) {
      return resolve({ down: `no worker: ${err instanceof Error ? err.message : err}` });
    }
    let done = false;
    /** @param {Verdict} v */
    const end = (v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      void worker.terminate();
      resolve(v);
    };
    const timer = setTimeout(() => end({ ok: false, why: 'out of time' }), ms);
    worker.on('message', (/** @type {any} */ v) => {
      if (v && typeof v.down === 'string') end({ down: v.down.slice(0, 300) });
      else if (v && v.ok === true && Number.isSafeInteger(v.wave)) end({ ok: true, wave: v.wave, ticks: Number.isSafeInteger(v.ticks) ? v.ticks : 0 });
      else end({ ok: false, why: v && typeof v.why === 'string' ? v.why.slice(0, 120) : 'no verdict' });
    });
    worker.on('error', (err) => end({ ok: false, why: `crashed: ${(err instanceof Error ? err.message : String(err)).slice(0, 120)}` }));
    worker.on('exit', (code) => end({ ok: false, why: `exit ${code}` }));
  });
}
