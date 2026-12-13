// The auto-merge switch, once stage AUTO_MERGE_AFTER is cleared: a full grid merges its lowest pair on its own,
// so the player keeps summoning without stopping to drag. It plays as the player's own move
// command, stamped with its tick, so a battle's replay plays it again like any other.

import { SLOT_COUNT, type Battle } from './battle';
import type { MetaSave } from './meta';
import { reach } from './rebrew';

/** The stage whose first clear opens the switch. */
export const AUTO_MERGE_AFTER = 6;

/** The switch is open: stage AUTO_MERGE_AFTER cleared, now or before a rebrew poured the climb back. */
export function autoMergeOpen(m: MetaSave): boolean {
  return reach(m) >= AUTO_MERGE_AFTER;
}

/** The pair a full grid merges: the lowest level that has one, the first such pair from the
 *  front cells; into the later cell. Null while a cell is free or nothing pairs up. */
export function lowestPair(b: Battle): [number, number] | null {
  if (b.freeSlots().length > 0) return null;
  let best: [number, number] | null = null;
  for (let i = 0; i < SLOT_COUNT; i++) {
    for (let j = i + 1; j < SLOT_COUNT; j++) {
      if (b.canMerge(i, j) && (!best || b.slots[i]!.star < b.slots[best[0]]!.star)) best = [i, j];
    }
  }
  return best;
}

/** Merges the lowest pair of a full grid, when the switch is on and nothing waits on the player
 *  (a pick, the result, a hero in hand); whether it did. */
export function autoMerge(m: MetaSave, b: Battle, holding = false): boolean {
  if (!m.sound.autoMerge || !autoMergeOpen(m) || b.paused || holding) return false;
  const pair = lowestPair(b);
  return pair !== null && b.move(pair[0], pair[1]);
}
