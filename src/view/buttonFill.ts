// What a 召唤 or 强化 button waits for, as a bar: the first battle's next free summon counting
// down (on the locked button's face, hudButton.ts), and in a player's first battles the gold
// coming in toward the price (drawFill, just under the darkened button), so a button that cannot
// be pressed yet says how long until it lights.
import type { Graphics } from 'pixi.js';
import { GIFT_EVERY, type Battle } from '../sim/battle';
import { P } from './kit';

/** How full the bar is, 0 to 1, or null when the button has none: it can be used, or the wait is
 *  not one the bar shows. */
export function buttonFill(b: Battle, which: 'summon' | 'upgrade', early: boolean): number | null {
  if (b.paused || b.result) return null;
  if (which === 'upgrade') return early && !b.canUpgrade() ? Math.min(1, b.gold / b.upgradeCost()) : null;
  const gift = b.giftLeft();
  if (gift > 0) return 1 - gift / GIFT_EVERY;
  const cost = b.summonCost();
  return early && !b.canSummon() && cost > 0 && b.freeSlots().length > 0 ? Math.min(1, b.gold / cost) : null;
}

/** What each bar was last drawn at, so one that has not moved is not drawn again. */
const drawn = new WeakMap<Graphics, string>();

/** The bar just under a `w` x `h` button centred on the origin, `fill` of the way along, or
 *  nothing: a dark track in the line colour with the brass filling it. */
export function drawFill(g: Graphics, fill: number | null, w: number, h: number): void {
  const key = fill === null ? '' : `${Math.round(fill * 200)} ${w} ${h}`;
  if (drawn.get(g) === key) return;
  drawn.set(g, key);
  g.clear();
  if (fill === null) return;
  const x = -w / 2 + 22;
  const y = h / 2 + 12;
  const room = w - 44;
  g.roundRect(x, y, room, 16, 8).fill({ color: P.line, alpha: 0.55 });
  if (fill > 0) g.roundRect(x, y, Math.max(16, room * fill), 16, 8).fill(P.brassLight);
}
