// The battle tab's other modes started: an endless run, and today's challenge (its second go
// bought with a rewarded ad).

import type { Game } from '../app';
import { adPaid, beginAttempt, todaysChallenge } from '../sim/challenge';
import { ARMY } from '../sim/armyHooks';
import { beginEndless } from '../sim/endless';
import { loadArmyAll } from './armyLoad';

/** What starting a mode uses of the game. */
export type ModeStart = Pick<Game, 'save' | 'store' | 'analytics' | 'platform' | 'newBattle' | 'menu' | 'flow' | 'hud' | 'session' | 'today' | 'mute' | 'showHome'>;

/** Starts an endless run from the battle tab. */
export function playEndless(g: ModeStart): void {
  beginEndless(g.save);
  g.store();
  g.analytics.track('endless_start', { best: g.save.endless.best, runs: g.save.endless.runs });
  g.newBattle('endless');
  g.platform.gameplayStart();
}

/** Starts today's challenge (`ad`: the retry a rewarded ad bought). */
export function playChallenge(g: ModeStart, ad: boolean): void {
  // its stage may be past chapter 1: the go is taken and its mods shown once the army is in
  // (armyLoad.ts), not before newBattle would wait for it and start the run under them
  if (!ARMY.on) return void loadArmyAll().then(() => playChallenge(g, ad), () => {});
  const today = g.today();
  const ch = todaysChallenge(g.save, today);
  const bonus = beginAttempt(g.save, today, ad);
  if (bonus === null) return;
  g.store();
  g.analytics.track('challenge_start', { day: today, stage: ch.stage, mods: ch.mods.join(','), ad, streak: g.save.challenge.streak });
  g.newBattle('challenge', ch);
  g.hud.showMods(ch.mods, ch.trial);
  g.session.challenge = { ch, streakBonus: bonus, result: null };
  g.platform.gameplayStart();
}

/** The rewarded ad for a second go at today's challenge; the menu takes no taps while it plays.
 *  A go whose ad was watched and that was left midway starts again without one. */
export async function challengeAd(g: ModeStart): Promise<void> {
  if (adPaid(g.save, g.today())) return playChallenge(g, true);
  g.menu.interactiveChildren = false;
  let ok = false;
  try {
    ok = await g.platform.rewarded(() => g.mute(true));
  } catch {
    // not watched: no retry
  } finally {
    g.menu.interactiveChildren = true;
    g.mute(false);
  }
  g.analytics.track('ad_challenge', { ok });
  if (ok) playChallenge(g, true);
  else if (g.flow.home) g.showHome();
}
