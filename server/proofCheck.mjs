// Plays a proof's replay (server/proofDesk.mjs) in a worker thread (server/proofWorker.mjs), so a
// long run (a few seconds of CPU at most) never holds up the collector's requests: memory capped, cut
// off after CHECK_MS. The sim is the bundle scripts/buildRunCheck.mjs builds from src/sim into
// server/runCheck.mjs (the deploy builds it; COLLECTOR_RUN_CHECK names another, the tests').

import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

/** The longest legal tower run (2026-12-12: a maxed save, the bot on a wall 30 times as strong,
 *  falls on wave 75 after 55k ticks, as the waves outgrow any wall) plays back in 0.6 s on a
 *  desktop; a slow box at a quarter of that speed needs under 3 s, and this is about twice it with
 *  the thread's start. A check past it is stuck or a replay no player could have played. */
export const CHECK_MS = 10_000;
/** The heap a check may grow to: that longest run plays within 24 MB (the collector has 128 MB). */
export const CHECK_MB = 48;

/** The sim bundle a check plays with. */
export const simPath = () => process.env.COLLECTOR_RUN_CHECK || fileURLToPath(new URL('./runCheck.mjs', import.meta.url));

/**
 * What a check says: the wave the replay reached on the save, why it proves nothing (`ok: false`;
 * a run that crashes the thread, runs out of memory or of CHECK_MS is no proof either), or that
 * nothing could be played here at all (`down`: no sim bundle), which says nothing of the run.
 * @typedef {{ ok: true, wave: number, ticks: number } | { ok: false, why: string } | { down: string }} Verdict
 */

/**
 * Plays `replay` on `save` as a tower run in `week` (a duel's: on the seed and overrides `want` names;
 * a board run's: on no overrides or one of `served`, remoteConfig.mjs servedSets).
 * @param {{ save: string, replay: unknown, week: string, want?: { seed: number, remote: unknown }, served?: unknown[] }} job
 * @param {{ sim?: string, ms?: number }} [opts]
 * @returns {Promise<Verdict>}
 */
export function checkRun({ save, replay, week, want, served = [] }, { sim = simPath(), ms = CHECK_MS } = {}) {
  return new Promise((resolve) => {
    /** @type {Worker} */
    let worker;
    try {
      worker = new Worker(new URL('./proofWorker.mjs', import.meta.url), {
        workerData: { sim, save, replay, week, want, served },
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
