// The result screen and where it leads: its ad offers (the revive, the ×2), the rating
// question, the next stage, the midgame ad between battles and the way back home. A chunk of its
// own with the board (view/overlay/endBoard.ts), out of the main one: resultLoad.ts loads it.

import type { Game } from '../app';
import { t } from '../i18n';
import type { Battle } from '../sim/battle';
import { nextMilestone } from '../sim/endless';
import { FP } from '../sim/math/fixed';
import { doublesLeft, endOffers, maxStage } from '../sim/meta';
import { replayCut } from '../sim/replayPay';
import { HERO_KINDS } from '../sim/types';
import { FEEDBACK_RUN, FeedbackAsk } from '../view/feedback';
import { showEnd as board } from '../view/overlay/endBoard';
import type { HomeTab } from '../view/Home';
import { lossStep, lossTips, offersNext, pointWait } from '../view/nudges';
import { starsTip } from './battleTips';
import { home } from './homeScreen';
import { exitsFor, takeExit } from './stuckExits';
import { storyOnResult } from './storyBeats';
import { socialQuiet } from '../social/lazy';

export function showEnd(g: Game, b: Battle): void {
  const secs = Math.round(b.seconds);
  const stats = t('stats', { wave: b.wave, kills: b.kills, time: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` });
  const run = g.session.challenge;
  const won = b.result === 'won';
  const next = !run && !g.session.endless && !b.setup.hard && won && !g.autoplay && offersNext(g.save, b.setup.stage);
  if (!g.session.resultAt) {
    g.session.resultAt = performance.now();
    g.analytics.track('result_shown', { run: g.save.runs, stage: b.setup.stage, won, next, challenge: !!run });
    // the playtest's question, once, well after the first minute and battles 1-3; the portal has its own ratings
    if (g.save.runs >= FEEDBACK_RUN && g.platform.name === 'web' && !g.autoplay && g.analytics.sending && g.analytics.first('feedback_shown', { run: g.save.runs })) {
      g.session.ask = new FeedbackAsk((name, props) => g.analytics.track(name, props), g.save.runs);
    }
    // share the result, or send a tower run to friends as a duel (social/endStrip.ts, its own chunk, which says when)
    socialQuiet((m) => m.endStrip(g, b));
  }
  if (run?.result) {
    const dealt = HERO_KINDS.flatMap((kind) => (b.dealt[kind] > 0 ? [{ kind, damage: Math.round(b.dealt[kind] / FP) }] : []));
    const reward = { crystals: run.result.crystals + run.streakBonus, firstClear: false, unlocked: [] };
    board(g.overlay, won, stats, reward, () => leaveResult(g, 'home'), null, {
      onDouble: null,
      doubled: false,
      dealt,
      onTip: null,
      challenge: { result: run.result, mods: run.ch.mods, trial: run.ch.trial, streak: g.save.challenge.streak, streakBonus: run.streakBonus },
    });
    return;
  }
  const ads = !g.autoplay && g.platform.rewardedAvailable();
  const { revive: canRevive, double: canDouble, capped } = endOffers(g.save, b.result === 'lost', g.session.revived, ads, g.session.purse);
  // an adblocker took away an offer the screen would have had: one line says why it is missing
  const missed = !ads && !g.autoplay && !!g.platform.adBlocked?.() && Object.values(endOffers(g.save, b.result === 'lost', g.session.revived, true, g.session.purse)).some(Boolean);
  if (canRevive && !g.session.offered.revive) g.session.tracker?.onReviveOffer();
  if (canDouble && !g.session.offered.double) g.session.tracker?.onDoubleOffer();
  g.session.offered.revive ||= canRevive;
  g.session.offered.double ||= canDouble;
  const dealt = HERO_KINDS.flatMap((kind) => (b.dealt[kind] > 0 ? [{ kind, damage: Math.round(b.dealt[kind] / FP) }] : []));
  board(g.overlay, won, stats, g.session.purse.reward, () => leaveResult(g, 'home'), canRevive ? () => {
    resultAction(g, 'revive');
    void revive(g, b);
  } : null, {
    onDouble: canDouble ? () => {
      resultAction(g, 'double');
      void double(g, b);
    } : null,
    doubled: g.session.purse.bonus > 0,
    doublesLeft: canDouble || capped ? doublesLeft(g.save) : undefined,
    dealt,
    // an escort lost with the wall still up: the cart was what fell
    lostAs: b.result === 'lost' && b.goal?.id === 'escort' && !b.goal.hp ? t('goal.cartLost') : undefined,
    onTip: b.result === 'lost' ? (tab) => leaveResult(g, 'tip', tab) : null,
    tipTabs: lossTips(g.save),
    ready: b.result === 'lost' ? lossStep(g.save) : null,
    onNext: next ? () => void nextStage(g, b) : null,
    endless: g.session.endless?.result ? { result: g.session.endless.result, best: g.save.endless.best, next: nextMilestone(g.save) } : undefined,
    adBlocked: missed,
    stars: g.session.stars ?? undefined,
    starsTip: starsTip(g),
    pointWait: g.autoplay ? null : pointWait(g.save, b.result === 'lost', !g.session.endless && !b.setup.hard),
    exits: g.session.endless ? undefined : exitsFor(g, b.setup.stage, b.result === 'lost', b.setup.hard === true),
    onExit: (kind) => takeExit(g, kind),
    replayCut: !g.session.endless && replayCut(g.save, b.setup.stage, b.setup.hard === true),
    intro: storyOnResult(g),
  });
}

/** `result_action`: the result screen's tap, and how long after it came up. */
export function resultAction(g: Game, action: 'next' | 'home' | 'tip' | 'revive' | 'double' | 'exit', tab?: HomeTab): void {
  const secs = Math.round((performance.now() - g.session.resultAt) / 1000);
  g.analytics.track('result_action', { action, tab: tab ?? null, secs, run: g.save.runs });
  // leaving the result screen takes the question with it (the ×2 stays on it)
  if (action !== 'double') {
    g.session.ask?.close('left');
    g.session.ask = null;
    g.session.strip?.close();
  }
}

export function leaveResult(g: Game, action: 'home' | 'tip', tab?: HomeTab): void {
  resultAction(g, action, tab);
  void again(g, tab);
}

/** From a won stage's result straight into the next stage, no home screen between. */
export async function nextStage(g: Game, b: Battle): Promise<void> {
  resultAction(g, 'next');
  g.overlay.hide();
  g.save.stage = Math.min(maxStage(g.save), b.setup.stage + 1);
  g.store();
  g.analytics.track('battle_start_tap', { stage: g.save.stage, from: 'result', run: g.save.runs + 1 });
  await breakAd(g);
  g.newBattle('next');
  g.platform.gameplayStart();
}

/** The midgame ad between battles: never after the very first one, nor right after a rewarded
 *  one, nor after a loss whose revive was on offer: an interstitial straight after the player
 *  passed on (or tried) an ad reads as a punishment for it. On top, on every host, at most one
 *  per few minutes of battle play (platform/adPacing.ts); one held back by that is `ad_paced`. */
export async function breakAd(g: Game): Promise<void> {
  try {
    if (g.save.runs > 1 && !g.session.rewardedSinceEnd && !g.session.offered.revive) {
      if (!g.pacing.due()) {
        g.analytics.track('ad_paced', { run: g.save.runs, secs: g.pacing.seconds });
        return;
      }
      await g.platform.midgame(() => g.mute(true));
      g.analytics.track('ad_midgame', { run: g.save.runs });
    }
  } catch {
    // an ad that broke is skipped: the next battle comes all the same
  } finally {
    g.mute(false);
  }
}

/** The rewarded ×2: what the battle earned, paid once more. */
export async function double(g: Game, b: Battle): Promise<void> {
  const ok = await g.watch();
  g.session.tracker?.onDoubleResult(ok);
  const bonus = g.session.purse.double(g.save, ok);
  if (bonus > 0) {
    g.store();
    g.analytics.track('crystals', { gain: bonus, total: g.save.crystals, stage: b.setup.stage, double: true });
  }
  if (g.overlay.visible) showEnd(g, b);
}

export async function revive(g: Game, b: Battle): Promise<void> {
  g.overlay.hide();
  let ok = false;
  try {
    ok = await g.platform.rewarded(() => g.mute(true));
  } catch {
    // an ad that broke counts as not watched: the result comes back up without the revive
  } finally {
    g.mute(false);
  }
  g.session.tracker?.onReviveResult(ok);
  if (ok) {
    g.session.revived = true;
    g.session.ended = false;
    g.flow.go('battle');
    b.revive();
    g.platform.gameplayStart();
  } else {
    g.session.revived = true; // one offer per battle, even when the ad failed
    showEnd(g, b);
  }
}

/** Back home (to `tab`, when a tip after a loss was tapped). */
export async function again(g: Game, tab?: HomeTab): Promise<void> {
  g.overlay.hide();
  if (tab) g.homeUi.tab = tab;
  await breakAd(g);
  if (!g.autoplay) {
    home(g);
    return;
  }
  g.newBattle('autoplay');
  g.platform.gameplayStart();
}
