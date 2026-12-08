// The home guide's mark on a button (game/homeGuide.ts): the tutorial's hand at it and a line on
// a cream card beside the hand, with a skip link. Nothing of it takes taps but the skip link, so
// the button under the hand is still the one tapped. Both go where they cover least (hintPlace.ts).

import { Container, Graphics } from 'pixi.js';
import { lightPanel, P } from '../kit';
import type { MenuFit } from '../viewport';
import { dockCard, lineBody, NARROW, SKIP_ROW, skipLink } from './guideDock';
import { boxIn, cheapest, cost, obstacles, overlap, placeCard, type Obstacle } from './hintPlace';
import { RAIL } from './nav';
import { pointer } from './pointer';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where the hand comes from: below a button high on the page, above one low on it, and from
 *  the right of the wide page's rail of tabs; `side`, level from the right, onto a wide card's
 *  right end, and `sideLeft` from its left (the potions tab's hand, out of the screen's margin);
 *  the slanted four from over or under it, leaning off to one side, where straight
 *  over or under it would hide what the button is about (a potion's level over its price). */
export type Side = 'below' | 'above' | 'right' | 'side' | 'inside' | 'sideLeft' | 'aboveLeft' | 'aboveRight' | 'belowLeft' | 'belowRight';

export function handSide(r: Box, fit: MenuFit): Side {
  if (fit.wide && r.x + r.w <= RAIL + 10) return 'right';
  return r.y + r.h / 2 > fit.h * 0.55 ? 'above' : 'below';
}

/** The hand's fingertip and turn for a button at `r` (0 points up); `inside` a big one (a card)
 *  it rests on the card's own lower half, off what lies round it. */
export function handAt(r: Box, side: Side): { x: number; y: number; rotation: number } {
  const cx = r.x + r.w / 2;
  if (side === 'inside') return { x: cx + r.w * 0.1, y: r.y + r.h * 0.42, rotation: 0 };
  if (side === 'right') return { x: r.x + r.w * 0.7, y: r.y + r.h * 0.7, rotation: -0.6 };
  if (side === 'side') return { x: r.x + r.w - 40, y: r.y + r.h * 0.45, rotation: -Math.PI / 2 };
  if (side === 'sideLeft') return { x: r.x + 40, y: r.y + r.h * 0.45, rotation: Math.PI / 2 };
  if (side === 'above') return { x: cx + 8, y: r.y + 10, rotation: Math.PI + 0.15 };
  if (side === 'aboveLeft') return { x: r.x + r.w * 0.3, y: r.y + 12, rotation: Math.PI - SLANT };
  if (side === 'aboveRight') return { x: r.x + r.w * 0.7, y: r.y + 12, rotation: Math.PI + SLANT };
  if (side === 'belowLeft') return { x: r.x + r.w * 0.25, y: r.y + r.h - 12, rotation: SLANT };
  if (side === 'belowRight') return { x: r.x + r.w * 0.75, y: r.y + r.h - 12, rotation: -SLANT };
  return { x: cx + r.w * 0.15, y: r.y + r.h - 10, rotation: 0 };
}

/** How far a slanted hand leans off straight up or down. */
const SLANT = 0.5;

/** The card's centre for a `cw` x `ch` card: past the hand, kept on the page. */
export function cardAt(r: Box, side: Side, cw: number, ch: number, fit: MenuFit): { x: number; y: number } {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const reach = 200;
  let x = r.x + r.w / 2;
  let y: number;
  if (side === 'right' || side === 'side') {
    x = r.x + r.w + reach + cw / 2;
    y = r.y + r.h / 2;
  } else y = side.startsWith('above') ? r.y - reach - ch / 2 : r.y + r.h + reach + ch / 2;
  return { x: clamp(x, cw / 2 + 20, fit.w - cw / 2 - 20), y: clamp(y, ch / 2 + 20, fit.h - ch / 2 - 20) };
}

/** Puts the mark for `target` on `root`: the hand (unless the screen draws its own) and, when
 *  there is one, the line with the skip link (none when `onSkip` is null). A button in a panel
 *  (`inPanel`) has both from below, so the line sits past the panel's foot, not over what the
 *  panel shows. A tab of the bar with `dock` room left by the page (guideDock.ts) has its hand
 *  from the usual side and the line in that room. */
export function guideMark(
  root: Container,
  target: Container,
  text: string | null,
  hand: boolean,
  fit: MenuFit,
  onSkip: (() => void) | null,
  inPanel = false,
  dock = 0,
): void {
  const r = boxIn(root, target);
  const obs = obstacles(root, target, fit);
  const docked = dock > 0 && !!text;
  const side = docked ? handSide(r, fit) : handPick(r, fit, inPanel, obs);
  const mark = new Container();
  mark.label = 'guideMark';
  const hands = obs.filter((o) => o.weight >= 1000).map((o) => o.box);
  if (hand) {
    const at = handAt(r, side);
    const p = pointer(at.x, at.y, at.rotation, 0.8);
    const pb = p.getBounds();
    hands.push({ x: pb.x, y: pb.y, w: pb.width, h: pb.height });
    mark.addChild(glow(r), p);
  }
  if (text && docked) mark.addChildAt(dockCard(r, near(r, hands), text, fit, onSkip, dock), 0);
  else if (text) mark.addChildAt(card(r, side, text, fit, onSkip, obs, hands), 0);
  root.addChild(mark);
}

/** The hand on the button `r` (the last drawn, or the screen's own that touches it). */
function near(r: Box, hands: Box[]): Box {
  const pad: Box = { x: r.x - 20, y: r.y - 20, w: r.w + 40, h: r.h + 40 };
  return [...hands].reverse().find((h) => overlap(h, pad) > 0) ?? r;
}

/** The side the hand comes from: the usual one (below in a panel), unless another covers less
 *  of the buttons round the target or stays more on the page. */
function handPick(r: Box, fit: MenuFit, inPanel: boolean, obs: Obstacle[]): Side {
  const first = inPanel ? 'below' : handSide(r, fit);
  const sides: Side[] = [first, ...(['below', 'above', 'right', 'aboveLeft', 'aboveRight', 'belowLeft', 'belowRight'] as const).filter((s) => s !== first)];
  if (r.w >= 400) sides.push('side');
  if (r.h >= 300 && r.w >= 200) sides.push('inside');
  return leastHand(r, sides, { x: 0, y: 0, w: fit.w, h: fit.h }, obs);
}

/** Of `sides`, the hand at `r` that covers least of `obs` and stays most inside `page` (the
 *  first on a tie). */
export function leastHand(r: Box, sides: Side[], page: Box, obs: Obstacle[]): Side {
  // a hand a few units past the edge is still whole on the screen; one further off is not seen at
  // all, which is worse than any button it could cover
  const room: Box = { x: page.x - 30, y: page.y - 30, w: page.w + 60, h: page.h + 60 };
  return cheapest(sides, (s) => {
    const at = handAt(r, s);
    const probe = pointer(at.x, at.y, at.rotation, 0.8);
    const pb = probe.getBounds();
    // only measured, never drawn: the hand's art texture is shared and stays
    probe.destroy({ children: true });
    const b: Box = { x: pb.x, y: pb.y, w: pb.width, h: pb.height };
    return cost(b, obs, []) + (b.w * b.h - overlap(b, room)) * OFF_PAGE;
  });
}

/** What each unit of hand off the page counts: more than a button it would cover whole (hintPlace
 *  counts those twice their area times their weight, at most 10). */
const OFF_PAGE = 100_000;

/** The line on its card: wide with the skip link beside it, or, where every wide spot covers some
 *  button (the wide codex's two rows of claims), narrow with the link under it, whichever covers
 *  least. */
function card(r: Box, side: Side, text: string, fit: MenuFit, onSkip: (() => void) | null, obs: Obstacle[], hands: Box[]): Container {
  const wide = Math.min(fit.wide ? 760 : 820, fit.w - 80);
  const ways = [lay(wide, false), ...(wide > NARROW ? [lay(NARROW, true)] : [])].map((l) => ({ ...l, at: placeCard(r, cardAt(r, side, l.cw, l.ch, fit), l.cw, l.ch, fit, obs, hands) }));
  const { cw, ch, body, stacked, at } = cheapest(ways, (w) => w.at.cost);
  for (const w of ways) if (w.body !== body) w.body.destroy();
  const c = new Container();
  c.label = 'guideCard';
  c.eventMode = 'passive';
  c.position.set(at.x, at.y);
  const panel = lightPanel(cw, ch);
  panel.eventMode = 'none';
  body.anchor.set(0, 0.5);
  body.position.set(-cw / 2 + 40, stacked && onSkip ? -SKIP_ROW / 2 : 0);
  c.addChild(panel, body);
  if (onSkip) {
    const skip = skipLink(onSkip);
    if (stacked) skip.position.set(cw / 2 - 30 - 95, ch / 2 - 30 - 32);
    else skip.position.set(cw / 2 - 30 - 95, 0);
    c.addChild(skip);
  }
  return c;

  function lay(cw: number, stacked: boolean) {
    const body = lineBody(text, cw - (onSkip && !stacked ? 300 : 80));
    const ch = Math.max(130, body.height + 60 + (stacked && onSkip ? SKIP_ROW : 0));
    return { cw, ch, body, stacked };
  }
}

/** A thin glow round the pointed button, so the hand reads as "this one". */
export function glow(r: Box): Graphics {
  return new Graphics().roundRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16, 30).stroke({ width: 8, color: P.brassLight, alpha: 0.7 });
}
