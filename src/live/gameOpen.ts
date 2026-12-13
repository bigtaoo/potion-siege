// The live panels opened over the game's home screen: the events panel, whose 开始 starts the
// event's battle and shows its card after, and the pass panel. Each first asks the host's clock
// (gameHost.ts) and loads the chunk's words (open.ts).

import type { Game } from '../app';
import { isOn } from '../sim/killSwitch';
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

/** The pass panel; where the host sells, its paid track's price and buy come from the shop chunk. */
export async function gamePass(g: Game, onClose: () => void = () => {}): Promise<PassPanel> {
  const h = await readyHost(g);
  if (!g.platform.payments || !isOn('iap')) return showPass(h, onClose);
  const shop = () => import('../shop/entry');
  return showPass({ ...h, passPrice: async () => (await shop()).priceOf(g, 'pass'), buyPass: async () => (await shop()).buyItem(g, 'pass') }, onClose);
}
