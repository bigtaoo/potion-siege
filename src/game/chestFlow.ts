// The potion cards' chests on the home screen, a chunk of its own with the chests' draws
// (sim/chests.ts) and their show (view/reward/cardShow.ts), fetched with the first chest to open
// or the first tap that needs it: the chests a battle or a claim queued (sim/cardSave.ts) open
// as one show once the home screen has no other show up (homeScreen.ts homeFrame), the shop's
// daily ad chest, and a potion's missing cards bought with shards.

import type { Game } from '../app';
import { adChestReady, claimAdChest } from '../sim/meta';
import { fillFromShards, openPending } from '../sim/chests';
import { HERO_KINDS, type HeroKind } from '../sim/types';
import { CardShow, haulOf } from '../view/reward/cardShow';
import type { HomeTaps } from './homeActions';
import { calm, fitLayer } from './rewardFlow';

/**
 * Opens every chest waiting and plays them as one show over the home screen, its page drawn
 * again first (the piles grew). Not while another show plays (a new potion's reveal coming
 * home): the chests then wait until it is over (homeFrame). Whether a show began.
 */
export function openWaiting(g: HomeTaps): boolean {
  if (!g.flow.home || g.save.cards.pending.length === 0 || g.reward.playing) return false;
  const opens = openPending(g.save);
  g.store();
  if (opens.length === 0) return false;
  // one per chest (the report's system reach): which, its cards (those turned to shards
  // included), the shards and the pity that fired
  for (const o of opens) {
    const cards = HERO_KINDS.reduce((n, k) => n + o.cards[k] + o.burst[k], 0);
    g.analytics.track('chest_open', { id: o.id, cards, shards: o.shards, pity: o.pity, run: g.save.runs });
  }
  g.showHome(g.homeUi.panel);
  fitLayer(g);
  g.reward.play(new CardShow(haulOf(opens), calm(g)));
  return true;
}

/** The chests panel's ad: today's silver chest once it was watched to the end, opened at once.
 *  The menu takes no taps while it plays, and an ad that broke counts as not watched. */
export async function adChest(g: HomeTaps): Promise<void> {
  if (!adChestReady(g.save, g.today())) return;
  g.menu.interactiveChildren = false;
  let ok = false;
  try {
    ok = await g.platform.rewarded(() => g.mute(true));
  } catch {
    // not watched: no chest
  } finally {
    g.menu.interactiveChildren = true;
    g.mute(false);
  }
  g.analytics.track('ad_result', { placement: 'chest', ok, run: g.save.runs });
  // the watched chest is kept at once, whether its show can start now or waits (homeFrame)
  const won = ok && claimAdChest(g.save, g.today());
  if (won) g.store();
  if (won && openWaiting(g)) return;
  if (g.flow.home) g.showHome(g.homeUi.panel);
}

/** A potion's missing cards for its next level, bought with shards; its panel drawn again. */
export function fillCards(g: Pick<Game, 'save' | 'store' | 'analytics' | 'flow' | 'homeUi' | 'showHome'>, kind: HeroKind): void {
  if (!fillFromShards(g.save, kind)) return;
  g.store();
  g.analytics.track('meta_buy', { item: `cards_${kind}`, level: g.save.heroes[kind], crystals: g.save.crystals });
  if (g.flow.home) g.showHome(g.homeUi.panel);
}
