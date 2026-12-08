// Which loop is likely next after each one (rendered ahead, kept while it may be wanted), and
// how one loop hands over to the next: how fast the old one fades, when the new one starts and
// how fast it comes in. Plain data, no Web Audio.

import type { TrackId } from './tracks';

/** The loops that may follow each one, most likely first. */
export const FOLLOWS: Record<TrackId, readonly TrackId[]> = {
  workshop: ['battle', 'battle2'],
  workshop2: ['battle', 'battle2'],
  battle: ['boss', 'victory', 'defeat'],
  battle2: ['boss', 'victory', 'defeat'],
  boss: ['victory', 'defeat', 'battle', 'battle2'],
  victory: ['workshop', 'workshop2', 'battle', 'battle2'],
  defeat: ['workshop', 'workshop2', 'battle', 'battle2'],
};

export interface Handover {
  /** Seconds the old loop takes to fall silent. */
  out: number;
  /** Seconds before the new loop starts, so a sting (win, lose) is heard alone. */
  wait: number;
  /** Seconds the new loop takes to come in. */
  in: number;
}

/** Seconds the two loops overlap in an ordinary change. */
export const FADE = 1.6;

/** How the music changes to `to`; `from` is null when nothing was playing. */
export function handover(from: TrackId | null, to: TrackId | null): Handover {
  if (!to) return { out: FADE, wait: 0, in: 0 };
  // the first loop of the session comes in at twice the pace
  if (!from) return { out: 0, wait: 0, in: FADE / 2 };
  // the boss cuts in: the march drops away fast and the boss loop is up in under a second
  if (to === 'boss') return { out: 0.8, wait: 0, in: 0.6 };
  // the end of a battle: the loop drops under the win or lose sting, the ending follows it
  if (to === 'victory' || to === 'defeat') return { out: 0.5, wait: 1.7, in: 1 };
  return { out: FADE, wait: 0, in: FADE };
}

/** The loops worth keeping in memory now: the wanted one, the playing one and what may follow. */
export function keepNow(want: TrackId | null, playing: TrackId | null): Set<TrackId> {
  const keep = new Set<TrackId>();
  for (const id of [want, playing]) {
    if (!id) continue;
    keep.add(id);
    for (const f of FOLLOWS[id]) keep.add(f);
  }
  return keep;
}

/** At most this many loops are held at once (each is 1-4 MB); the rest are rendered again if wanted. */
export const KEEP_MAX = 5;

/** Which of the held loops to let go: none while there are KEEP_MAX or fewer, else the ones not
 *  in `keep`, oldest first, until the count is down to the cap (or nothing is left to drop). */
export function spare(held: readonly TrackId[], keep: Set<TrackId>): TrackId[] {
  const drop: TrackId[] = [];
  let n = held.length;
  for (const id of held) {
    if (n <= KEEP_MAX) break;
    if (keep.has(id)) continue;
    drop.push(id);
    n--;
  }
  return drop;
}
