// BAL='{...}' for the tuning runs in scripts/: the JSON is merged into the live balance table
// before the run, objects key by key at any depth (an array's entries by index), anything else
// replaced whole. A key the table does not have is still added, as it always was (a stage's
// hit point scale, say), but named on the console, so a misspelt one does not pass unseen.

import type { BalanceOverride } from '../src/sim/balanceSchema';
// meta.ts builds the default battle setup (BASE_SETUP, battleSetup.baseSetup) as it loads: loaded
// here, before any override, a `new Battle(seed)` keeps the stock table's setup in every run, as
// it did when the sim took BASE_SETUP from meta.ts, whatever else the script loads first
import '../src/sim/meta';
import { BALANCE } from '../src/sim/types';

const isObject = (v: unknown): v is object => v !== null && typeof v === 'object';

function mergeInto(into: object, from: object, path: string): void {
  for (const [k, v] of Object.entries(from)) {
    const here = path ? `${path}.${k}` : k;
    if (!(k in into)) console.warn(`BAL: balance.json has no ${here}; added as given`);
    const old: unknown = Reflect.get(into, k);
    if (isObject(v) && !Array.isArray(v) && isObject(old)) mergeInto(old, v, here);
    else Reflect.set(into, k, v);
  }
}

/** Merges a tuning run's changes into BALANCE. */
export function overrideBalance(changes: BalanceOverride): void {
  mergeInto(BALANCE, changes, '');
}
