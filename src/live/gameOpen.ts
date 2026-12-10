// The live panels opened over the game's home screen: the events panel, whose 开始 starts the
// event's battle and shows its card after, and the pass panel. Each first asks the host's clock
// (gameHost.ts) and loads the chunk's words (open.ts).

import type { Game } from '../app';
import { eventEnd, playEvent } from './eventPlay';
import type { EventPanel } from './eventPanel';
import { readyHost } from './gameHost';
import { showEvents, showPass } from './open';
import type { PassPanel } from './passPanel';

/** The events panel; 开始 starts the event's battle. */
export async function gameEvents(g: Game, onClose: () => void = () => {}): Promise<EventPanel> {
  const h = await readyHost(g);
  return showEvents({ ...h, play: (e) => playEvent(g, h, e, (b, coins) => void eventEnd(g, e, b, coins)) }, onClose);
}

/** The pass panel. */
export async function gamePass(g: Game, onClose: () => void = () => {}): Promise<PassPanel> {
  return showPass(await readyHost(g), onClose);
}
