// The collector's hourly chores (pruning old replays, save copies, board entries and proofs,
// writing the boards' last posts, trying held proofs again), run on a timer instead of in the
// first request of each hour: a request never waits on them. One chore runs per turn of the event
// loop (setImmediate), so requests that come in meanwhile are served between them.

/** One hour in ms. */
export const HOUR = 3_600_000;
/** How often the timer looks whether a new hour began. */
export const LOOK_MS = 60_000;

/** @typedef {[name: string, chore: (now: number) => void]} Chore */

export class Hourly {
  /** @param {Chore[]} chores run in this order @param {(line: string) => void} [log] */
  constructor(chores, log = console.log) {
    this.chores = chores;
    this.log = log;
    /** The hour (ms / HOUR) the chores last started in, -1 before the first. */
    this.hour = -1;
    /** Whether a round is still going: a new hour waits for it. */
    this.running = false;
  }

  /** Starts a round of the chores for `now` unless one already ran in its hour or is going. @param {number} now */
  due(now) {
    const hour = Math.floor(now / HOUR);
    if (hour === this.hour || this.running) return;
    this.hour = hour;
    this.running = true;
    this.step(now, 0);
  }

  /** Runs chore `i` on the next turn, then the one after. A chore that throws is logged and the rest go on.
   *  @param {number} now @param {number} i */
  step(now, i) {
    setImmediate(() => {
      const chore = this.chores[i];
      if (!chore) {
        this.running = false;
        return;
      }
      try {
        chore[1](now);
      } catch (e) {
        this.log(`collector: hourly ${chore[0]} failed: ${e instanceof Error ? e.message : e}`);
      }
      this.step(now, i + 1);
    });
  }

  /** Looks every `every` ms (a timer that does not hold the process open) and runs a first round now. */
  start(every = LOOK_MS, clock = Date.now) {
    this.due(clock());
    const timer = setInterval(() => this.due(clock()), every);
    timer.unref?.();
    return timer;
  }
}
