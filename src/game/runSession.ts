// The battle on and what the game keeps about it while it runs, ends and its result screen is up:
// the run's telemetry, the crystals it earned, the mode it is in (today's challenge, the tower),
// the revive, the stars, the result screen's ad offers. The Game owns one and starts it afresh
// with each battle (Game.newBattle); the flows in src/game/ read and write it.

import type { RunTracker } from '../analytics/runTracker';
import type { Battle } from '../sim/battle';
import type { BattleEvent } from '../sim/types';
import type { Challenge, ChallengeResult } from '../sim/challenge';
import type { EndlessResult } from '../sim/endless';
import { Purse } from '../sim/meta';
import type { StarsResult } from '../sim/stars';
import type { Tutorial, TutorialStep } from '../sim/tutorial';
import type { FeedbackAsk } from '../view/feedback';
import { FixedStep } from '../view/fixedStep';

/** What started a battle; null (no run) is the idle battle under the home screen. */
export type RunCause = 'first' | 'again' | 'next' | 'autoplay' | 'challenge' | 'endless' | 'duel' | 'event';

/** A run its own chunk books, a friend duel (social/duelPlay.ts) or an event's battle
 *  (live/eventPlay.ts), which set it on the session after `newBattle`: `end` takes over the
 *  battle's end, `left` a new battle started before it ended (both book the run as it stood), and
 *  `step` sees each frame's events before the end is looked for (an event ends its run there). */
export interface OwnRun {
  end(b: Battle): void;
  left(b: Battle): void;
  step?(b: Battle, events: BattleEvent[]): void;
}

/** Today's challenge on: which one, the streak bonus its start paid and, once it ended, what it booked. */
export interface ChallengeRun {
  ch: Challenge;
  streakBonus: number;
  result: ChallengeResult | null;
}

/** The tower run on, and the week whose rule it climbs under. */
export interface EndlessRun {
  result: EndlessResult | null;
  week: string;
}

/** The tutorial step on screen for `tutorial_step`: when it first showed (battle and session seconds). */
export interface TutorialLog {
  step: TutorialStep;
  shownT: number | null;
  shownS: number | null;
}

export class RunSession {
  battle: Battle | null = null;
  /** The run's telemetry (analytics/runTracker.ts); null for the idle battle under the home screen. */
  tracker: RunTracker | null = null;
  /** Crystals paid for the current battle: what it earned and the ×2. */
  purse = new Purse();
  challenge: ChallengeRun | null = null;
  endless: EndlessRun | null = null;
  /** Unset before the first battle (begin sets it). */
  own?: OwnRun | null;
  revived = false;
  /** The stars a won stage booked, for the result screen. */
  stars: StarsResult | null = null;
  /** The battle's end is booked: the battle stands still and is not booked again while the
   *  result screen waits on an ad (it is hidden then) until a revive brings it back. */
  ended = false;
  /** The result screen's ad offers already reported, so a screen shown again does not count
   *  twice; a revive on offer also keeps the midgame ad out of the break (resultScreen.breakAd). */
  offered = { revive: false, double: false };
  /** A rewarded ad was watched since the battle ended (the ×2): the portal wants no midgame ad
   *  chained after it in the same break. Set by Game.watch, cleared when a battle ends. */
  rewardedSinceEnd = false;
  /** When this battle's result screen first came up (ms), for `result_action`; 0 before. */
  resultAt = 0;
  /** The one-time rating question on the result screen after run 3 (web only), while it is up. */
  ask: FeedbackAsk | null = null;
  /** The share and duel strip on the result screen (social/endStrip.ts), while it is up. */
  strip?: { close(): void } | null;
  /** Turns frame time into battle ticks and says how far into the next tick the view is. */
  loop = new FixedStep();
  /** The first battle's tutorial, while it runs (game/tutorialFlow.ts), and its step's log. */
  tutorial: Tutorial | null = null;
  tutLog: TutorialLog | null = null;

  /** A new battle: the fields of the last one start over (`rewardedSinceEnd` and `ask` belong to
   *  the end and the result screen, which clear them themselves). */
  begin(battle: Battle, tracker: RunTracker | null, endless: EndlessRun | null): void {
    this.battle = battle;
    this.tracker = tracker;
    this.challenge = null;
    this.endless = endless;
    this.own = null;
    this.purse = new Purse();
    this.revived = false;
    this.stars = null;
    this.ended = false;
    this.offered = { revive: false, double: false };
    this.resultAt = 0;
    this.loop = new FixedStep();
    this.tutorial = null;
    this.tutLog = null;
  }
}
