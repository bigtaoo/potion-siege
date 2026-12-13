// A battle's end booked: a stage's crystals and runs, a challenge attempt's tier, an endless
// run's waves and milestones, before the result screen comes up (its code is a chunk: resultLoad.ts).

import type { Game } from '../app';
import { submitScores } from './boardFlow';
import { recordChallenge } from '../sim/achievements';
import type { Battle } from '../sim/battle';
import { bookAttempt } from '../sim/challenge';
import { addProgress, rollDay } from '../sim/daily';
import { bookWeekFloor } from '../sim/week';
import { bookEndless, endlessPay } from '../sim/endless';
import { queueEndlessRunes } from '../sim/runeSave';
import { bookLoss } from '../sim/lossStreak';
import { runReward } from '../sim/meta';
import { bookReplay, shareOf } from '../sim/replayPay';
import { bookStars, hardReward, runStars } from '../sim/stars';
import { bookStuck } from '../sim/stuck';
import { nextAfterResult, showResult } from './resultLoad';
import { revealLater } from './rewardFlow';
import type { ChallengeRun, EndlessRun } from './runSession';
import { endTutorial } from './tutorialFlow';

/** What booking a battle's end uses of the game. */
export type Booking = Pick<Game, 'session' | 'save' | 'platform' | 'autoplay' | 'analytics' | 'perf' | 'store' | 'today'>;

/** The battle `b` is over: booked by its mode, then its result screen. */
export function finish(g: Game, b: Battle): void {
  const s = g.session;
  s.ended = true;
  g.flow.go('result');
  s.rewardedSinceEnd = false;
  g.platform.gameplayStop();
  // a friend duel or an event's battle books nothing here, but its run still ends in telemetry:
  // its own chunk answers the duel or pays the event's coins, and shows the result
  if (s.own) {
    s.tracker?.onEnd();
    g.perf.end();
    return s.own.end(b);
  }
  const stage = !s.challenge && !s.endless;
  if (s.challenge) bookChallenge(g, b, s.challenge);
  else if (s.endless) bookEndlessRun(g, b, s.endless);
  else {
    // the tutorial belongs to the first battle only, however far it got
    if (g.session.tutorial) endTutorial(g, true);
    bookStage(g, b);
  }
  showResult(g, b);
  if (stage && g.autoplay) setTimeout(() => nextAfterResult(g), 1500);
}

/** Books a stage's battle: the run, the loss streak, the crystals and the stars. */
export function bookStage(g: Booking, b: Battle): void {
  const day = g.today();
  rollDay(g.save, day);
  if (!g.session.revived) {
    g.save.runs++; // a revived run ending again is still one run
    if (!g.autoplay) addProgress(g.save, 'play');
  }
  if (b.result === 'won' && !g.autoplay) addProgress(g.save, 'win');
  const result = { stage: b.setup.stage, won: b.result === 'won', wave: b.wave, kills: b.kills };
  const hard = b.setup.hard === true;
  // a revived run losing again is still one loss
  if (!g.autoplay && !(g.session.revived && !result.won)) {
    bookLoss(g.save, result.stage, result.won, hard);
    bookStuck(g.save, result.stage, result.won, hard);
  }
  // the latest stage pays less from its 4th battle of the day; hard mode pays as stages on
  const share = bookReplay(g.save, result.stage, hard, day, g.session.revived);
  const reward = hard ? hardReward(g.save, result) : shareOf(runReward(g.save, result), share);
  // a revived battle ending again pays only what it earned on top
  const { crystals: gain, firstClear } = g.session.purse.settle(g.save, result, reward);
  // a potion the stage unlocked is revealed on the home screen next
  if (!g.autoplay) revealLater(g, reward.unlocked);
  if (result.won) {
    g.session.stars = bookStars(g.save, result.stage, hard, runStars(true, g.session.revived, Math.max(0, b.wall) / b.wallMax));
    g.analytics.track('stars', { stage: result.stage, hard, stars: g.session.stars.stars, before: g.session.stars.before });
  }
  g.store();
  // the portal's happytime is for rare moments: a stage beaten for the first time, not every win
  if (b.result === 'won' && firstClear && result.stage > g.save.alchemy.rebrew.peak && !g.autoplay) g.platform.celebrate();
  g.session.tracker?.onEnd();
  g.perf.end();
  g.analytics.track('crystals', { gain, total: g.save.crystals, stage: result.stage, first: firstClear, share });
}

/** Books a challenge attempt: the tier it reached pays what it adds to today's best; no
 *  campaign crystals, no revive and no ×2. */
export function bookChallenge(g: Booking, b: Battle, run: ChallengeRun): void {
  rollDay(g.save, g.today());
  g.save.runs++;
  addProgress(g.save, 'play');
  addProgress(g.save, 'challenge');
  g.save.alchemy.week.challenges = Math.min(7, g.save.alchemy.week.challenges + 1);
  if (b.result === 'won') addProgress(g.save, 'win');
  run.result = bookAttempt(g.save, b.wave);
  recordChallenge(g.save, run.result.tier);
  g.save.bestWave = Math.max(g.save.bestWave, b.wave);
  g.store();
  if (!g.autoplay) g.platform.leaderboard?.daily?.(b.wave);
  if (run.result.crystals > 0) g.platform.celebrate(); // a new best tier today
  g.session.tracker?.onEnd();
  g.perf.end();
  g.analytics.track('challenge_end', { day: run.ch.day, wave: b.wave, tier: run.result.tier, gain: run.result.crystals, attempt: g.save.challenge.attempts });
}

/** Books an endless run: the per-wave crystals through the purse (so the revive and the ×2
 *  work as after a stage), then the best wave and any milestone reached for the first time. */
export function bookEndlessRun(g: Booking, b: Battle, run: EndlessRun): void {
  rollDay(g.save, g.today());
  if (!g.session.revived) {
    g.save.runs++;
    addProgress(g.save, 'play');
    addProgress(g.save, 'endless');
  }
  const result = { stage: b.setup.stage, won: false, wave: b.wave, kills: b.kills };
  const { crystals: gain } = g.session.purse.settle(g.save, result, { crystals: endlessPay(g.save, b.wave), firstClear: false, unlocked: [] });
  const booked = bookEndless(g.save, b.wave);
  // a rune every tenth floor, a revived run's from where it stood (S19)
  queueEndlessRunes(g.save.runes, g.today(), run.result?.wave ?? 0, b.wave);
  const floor = bookWeekFloor(g.save, b.wave, run.week);
  if (floor && !g.autoplay) g.platform.leaderboard?.weekly?.(b.wave);
  // a revived run ending again: the best before the run still counts, milestones add up
  const was = run.result;
  run.result = was
    ? { ...booked, before: was.before, record: b.wave > was.before, milestones: was.milestones + booked.milestones, unlocked: [...was.unlocked, ...booked.unlocked] }
    : booked;
  // a potion the floor unlocked is revealed on the home screen next, as a stage's is
  if (!g.autoplay) revealLater(g, booked.unlocked);
  g.store();
  // a record goes to our board with its replay, which the server plays again (board/proofSend.ts)
  if ((booked.record || floor) && !g.autoplay) g.platform.leaderboard?.prove?.(b, run.week, JSON.stringify(g.save));
  if (booked.milestones > 0 || (booked.record && booked.before > 0)) g.platform.celebrate();
  if (!g.autoplay) submitScores(g);
  g.session.tracker?.onEnd();
  g.perf.end();
  g.analytics.track('endless_end', { wave: b.wave, best: g.save.endless.best, record: run.result.record, gain, milestones: booked.milestones, revived: g.session.revived });
}
