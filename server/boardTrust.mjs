// How far the collector's leaderboards (server/leaderboard.mjs) trust a save's own numbers. A save
// is the player's file, so on the endless and weekly boards a score past the top PROVE_ROWS has to
// come with a replay the server played again (server/proofDesk.mjs): an unproven claim is ranked
// just below the PROVE_ROWS-th entry at most, and only a proven run lifts it into the rows the
// boards show. On the stars board a jump the save's runs cannot explain (more than 3 stars a
// battle, battles faster than one each MIN_RUN_MS) is held: the entry stays as it was and the
// claim is logged (boards/held.json) until later posts make it plausible.

/** The rows a board shows at most (MAX_ROWS in leaderboard.mjs): any of them needs a proof. */
export const PROVE_ROWS = 50;
/** The boards whose scores a replay proves. @type {readonly string[]} */
export const PROVED = ['endless', 'weekly'];
/** The shortest battle a run counts for (a tower run ended early is still one). */
export const MIN_RUN_MS = 20_000;

/** @typedef {{ id: string, score: number, platform?: string, day?: string }} Ranked */

/**
 * The highest score `id` may hold on a board without a proof: one below the PROVE_ROWS-th of the
 * other entries (of `day`'s, on a dated board), and of `platform`'s alone when one is named, since
 * a board reads per platform too; 0 while there are fewer others than that.
 * @param {readonly Ranked[]} list the board, highest first @param {string} id @param {{ day?: string, platform?: string }} [on]
 */
export function openTo(list, id, { day = '', platform = '' } = {}) {
  let all = 0;
  let mine = 0;
  let open = Infinity;
  for (const e of list) {
    if (e.id === id || (day && e.day !== day)) continue;
    if (++all === PROVE_ROWS) open = Math.min(open, e.score - 1);
    if (platform && e.platform === platform && ++mine === PROVE_ROWS) open = Math.min(open, e.score - 1);
  }
  if (all < PROVE_ROWS || (platform && mine < PROVE_ROWS)) return 0;
  return Math.max(0, open);
}

/**
 * The score a claim may be ranked at: as claimed when a proof covers it, else no higher than the
 * proven score or the open rows below the top (openTo), whichever is more; `proven` says the
 * proof covers what is ranked, so its rise spends no bucket.
 * @param {number} claim @param {number} proof @param {number} open
 */
export function capClaim(claim, proof, open) {
  const score = Math.min(claim, Math.max(proof, open));
  return { score, proven: proof > 0 && score <= proof };
}

/**
 * Why a stars post over the entry `was` is held, or null when it is plausible: stars rising while
 * runs fell, more than 3 stars a battle since `was`, or more battles than the time since allows.
 * An entry from before runs were kept takes the post as it is.
 * @param {{ score: number, at: number, runs?: number } | null} was @param {number} stars @param {number} runs @param {number} now
 * @returns {string | null}
 */
export function starsHeld(was, stars, runs, now) {
  if (!was || stars <= was.score || !Number.isSafeInteger(was.runs)) return null;
  const ran = runs - /** @type {number} */ (was.runs);
  if (ran < 0) return 'runs fell';
  if (stars - was.score > 3 * ran) return 'stars over runs';
  if (ran > Math.ceil(Math.max(0, now - was.at) / MIN_RUN_MS) + 1) return 'runs too fast';
  return null;
}
