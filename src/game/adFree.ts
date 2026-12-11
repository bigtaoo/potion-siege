// No ads on the web once `noads` is bought (S21 §4): no interstitials, and a rewarded ad's
// reward handed over at once (its daily caps stay). iOS keeps its own (platform/ios, StoreKit).

import type { Platform } from '../platform/types';

/** Wraps `p`'s ads so they step aside while `on()` (the save owns `noads`). */
export function webAdFree(p: Platform, on: () => boolean): void {
  if (p.store || !p.payments) return;
  const rewarded = p.rewarded.bind(p);
  const available = p.rewardedAvailable.bind(p);
  const hosted = p.rewardedHosted?.bind(p);
  const midgame = p.midgame.bind(p);
  p.rewarded = (onStart) => (on() ? Promise.resolve(true) : rewarded(onStart));
  p.rewardedAvailable = () => on() || available();
  if (hosted) p.rewardedHosted = () => on() || hosted();
  p.midgame = (onStart) => (on() ? Promise.resolve() : midgame(onStart));
}
