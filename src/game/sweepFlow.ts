// The battle tab's sweep tap (sim/sweep.ts), loaded with the first tap: one of today's free
// sweeps of the chosen stage, or, once those are used, the rewarded ad for one more. The menu
// takes no taps while the ad plays, and an ad that broke counts as not watched.

import type { Container } from 'pixi.js';
import { sweep, sweepAdOffered, sweepByAd, sweepsLeft } from '../sim/sweep';
import { claimed, type HomeTaps } from './homeActions';

export async function sweepTap(g: HomeTaps, at: Container): Promise<void> {
  const m = g.save;
  const stage = m.stage;
  if (sweepsLeft(m, g.today()) > 0) {
    const n = sweep(m, stage, g.today());
    if (n > 0) claimed(g, 'sweep', n, null, at);
    return;
  }
  if (!sweepAdOffered(m, g.today())) return;
  g.menu.interactiveChildren = false;
  let ok = false;
  try {
    ok = await g.platform.rewarded(() => g.mute(true));
  } catch {
    // not watched: nothing paid
  } finally {
    g.menu.interactiveChildren = true;
    g.mute(false);
  }
  g.analytics.track('ad_result', { placement: 'sweep', ok, stage });
  const n = ok ? sweepByAd(m, stage, g.today()) : 0;
  if (n > 0) claimed(g, 'sweep_ad', n, null, at);
  else if (g.menu.visible) g.showHome();
}
