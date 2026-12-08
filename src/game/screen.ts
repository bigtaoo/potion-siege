// Which screen the game is on, one at a time, and where each may go next. The Game owns one
// (Game.flow); the flows in src/game/ move it, and the frame loop, the pause, the keys and the
// telemetry ask it instead of putting the screen together from the layers' flags.
//
//   boot    loading is over, nothing shown yet
//   home    the home screen, no panel open
//   panel   the home screen with a panel over it (settings, the login reward, the challenge…)
//   battle  a run on and moving
//   card    a chapter's card over a run that has just started, holding it
//   offer   the skill or catalyst pick over the run
//   paused  the pause panel over the run
//   result  the run is over and booked: its result screen (or the ad it waits on)
//
// The home screen comes up from anywhere: Give up, a fault in a frame (faultRecover.ts) and the
// result screen's Home all go there, and so may the auto-opening panels.

export type Screen = 'boot' | 'home' | 'panel' | 'battle' | 'card' | 'offer' | 'paused' | 'result';

export const SCREENS: readonly Screen[] = ['boot', 'home', 'panel', 'battle', 'card', 'offer', 'paused', 'result'];

/** Where each screen may go next. */
export const MOVES: Readonly<Record<Screen, readonly Screen[]>> = {
  boot: ['home', 'panel', 'battle'],
  // the home screen built again, a panel opened, a run started from the battle tab or a panel
  home: ['home', 'panel', 'battle'],
  panel: ['home', 'panel', 'battle'],
  // a new battle can start straight over the one on (the bot's, a test's)
  battle: ['home', 'panel', 'battle', 'card', 'offer', 'paused', 'result'],
  // the card closes on a tap or its time; under the card, the offer and the pause a fault in a
  // frame books the run as lost (faultRecover.ts) before it goes home
  card: ['home', 'panel', 'battle', 'result'],
  // a pick plays on; a reroll is the offer again
  offer: ['home', 'panel', 'battle', 'offer', 'result'],
  paused: ['home', 'panel', 'battle', 'result'],
  // a revive or the next stage (or the bot's next battle)
  result: ['home', 'panel', 'battle'],
};

export class ScreenFlow {
  private at: Screen = 'boot';

  /** `enter` runs on every move, once the new screen is set. */
  constructor(private readonly enter: () => void) {}

  get now(): Screen {
    return this.at;
  }

  is(...screens: Screen[]): boolean {
    return screens.includes(this.at);
  }

  /** The home screen, with a panel over it or not. */
  get home(): boolean {
    return this.at === 'home' || this.at === 'panel';
  }

  /** Moves to `to`. A move the table does not have throws in development and the tests; a
   *  release build makes it all the same, as the game did before it had the table. */
  go(to: Screen): void {
    const from = this.at;
    if (import.meta.env.DEV && !MOVES[from].includes(to)) throw new Error(`screen: ${from} -> ${to}`);
    this.at = to;
    this.enter();
  }
}
