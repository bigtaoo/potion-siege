// The kill switches (T10): limited-time events, new web purchases, and friends with duels and the
// share picture each turn off on their own. Two places can turn one off, and either is enough:
// - the signed remote table, `flags.events` / `flags.iap` / `flags.social` set to false
//   (server/remoteKeys.mjs FLAG_DEFAULTS): no new package, from the next launch that has the table;
// - the build, `PS_OFF=events,iap,social` when it is made (scripts/buildId.mjs): off in that package
//   whatever a table says, for a host where no table reaches or one that must never show the thing.
// docs/release.md section 9 says how to flip each and what a player sees.

import { flag } from './remote';

export type Switch = 'events' | 'iap' | 'social';

/** The switches this build has off: the define, '' where a test config has none. */
const builtOff = (): string => (typeof __PS_OFF__ === 'string' ? __PS_OFF__ : '');

/** Whether `s` is on: neither the build nor the launch's remote table turned it off. */
export const isOn = (s: Switch, off = builtOff()): boolean => !off.split(',').includes(s) && flag(s);
