// The result screen's code (resultScreen.ts, with the board and its rows: view/overlay/endBoard.ts)
// is its own chunk, out of the main one; the boot fetches it after the first frame (prefetch.ts).
// The battle's end is booked in the main chunk (ending.ts) whatever happens to the chunk, so a
// battle that ends before the chunk is in waits for it with the field still, and one whose fetch
// failed gets a bare board (view/overlay/bareEnd.ts) that tries again or goes home.

import type { Game } from '../app';
import { lazyChunk, type Chunk } from '../core/lazyChunk';
import type { Battle } from '../sim/battle';
import { bareEnd } from '../view/overlay/bareEnd';
import { home } from './homeScreen';

type ResultCode = Pick<typeof import('./resultScreen'), 'showEnd' | 'again'>;

export const resultCode: Chunk<ResultCode> = lazyChunk(() => import('./resultScreen'));

/** Whether the game still stands on the result of `b`. */
function onResult(g: Game, b: Battle): boolean {
  return g.flow.is('result') && g.battle === b;
}

/** The result screen of `b`: at once when its code is in, else once it comes if the game is still
 *  on that result, or the bare board when it does not come. Its retry is a tap: a failure there
 *  shows the failure note (view/netNote.ts) and leaves the bare board up. `code`: the tests' chunk. */
export function showResult(g: Game, b: Battle, code = resultCode): void {
  const m = code.mod;
  if (m) return m.showEnd(g, b);
  const show = (r: ResultCode) => void (onResult(g, b) && r.showEnd(g, b));
  void code.load().then(show, () => {
    if (onResult(g, b)) bareEnd(g.overlay, () => code.use(show), () => leaveBare(g));
  });
}

/** The bot's next battle after the result (?autoplay), by the result's own way when it is in. */
export function nextAfterResult(g: Game, code = resultCode): void {
  void code.load().then(
    (m) => m.again(g),
    () => leaveBare(g),
  );
}

/** Off the bare board: home, or the bot's next battle; no midgame ad, which is in the chunk. */
export function leaveBare(g: Game): void {
  g.overlay.hide();
  if (!g.autoplay) {
    home(g);
    return;
  }
  g.newBattle('autoplay');
  g.platform.gameplayStart();
}
