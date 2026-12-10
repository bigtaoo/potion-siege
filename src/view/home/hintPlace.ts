// Where the guide's hand and line go (guideMark.ts): of a few places for each, the one that covers
// least of the rest of the screen. The pointed button, the hand and the line never cover each
// other, and the start button, the hard switch, the stage's name, the claim-all on the
// achievements, a panel's close, a potion card's name, bottle, level and next milestone and a
// workshop card's name and lines and the commander's head are kept clear harder than any other
// button; a potion card itself counts little, and the line keeps off the top bar and the bar of tabs.

import type { Container } from 'pixi.js';
import type { MenuFit } from '../viewport';
import type { Box } from './guideMark';
import { NAV, RAIL, TOP } from './nav';

/** Something on the screen the hand or the line should not cover, and how much it counts. */
export interface Obstacle {
  box: Box;
  weight: number;
  /** Counted by what is covered of it, never whole: a card's name, bottle or line still reads
   *  with an edge under the hand. */
  part?: boolean;
}

/** Buttons, the stage's name and the potions' names a hint never sits on if there is any other
 *  room (a potion card is too big to count whole, so its name is kept clear on its own; so are a
 *  workshop card's words, which the line had sat on whole, only the price left out). */
const CARD_FACE = new Set(['potionName', 'potionBottle', 'potionLevel', 'potionNext', 'shopName', 'shopNow', 'shopNext', 'commander']);
/** Of the commander on the battle tab only the head counts, this much of the top: the line may
 *  cover the robe, as it may any picture, but not the face. */
const HEAD = 0.55;
const KEEP_CLEAR = new Set(['start', 'hardToggle', 'panel_close', 'stagePlate', 'plateStars', 'claim_all', ...CARD_FACE]);
/** What covering a potion card counts, per unit of area, apart from what is on it: a card is
 *  mostly frame and picture, and a locked one an empty slot, so the line sits on one sooner than
 *  on a button, the top bar or the lineup. */
const CARD = 0.2;
/** What covering the pointed button or the hand counts, per unit of area. */
const HARD = 1000;
/** What each unit of distance from the pointed button counts, so the line stays near it. */
const NEAR = 40;
/** How far past its `cw` x `ch` the line's card reaches or should keep a gap. */
const EDGE = 8;

/** `c`'s bounds in `root`'s units. */
export function boxIn(root: Container, c: Container): Box {
  const b = c.getBounds();
  const a = root.toLocal({ x: b.x, y: b.y });
  const z = root.toLocal({ x: b.x + b.width, y: b.y + b.height });
  return { x: a.x, y: a.y, w: z.x - a.x, h: z.y - a.y };
}

/** `c`'s box in `root`'s units as far as it shows: cut to the window of every masked container
 *  holding it (a scrolling list), null when scrolled out of it. */
export function shownIn(root: Container, c: Container): Box | null {
  let b = boxIn(root, c);
  for (let p = c.parent; p && p !== root; p = p.parent) {
    const mask = p.mask as Container | null;
    if (!mask?.getBounds) continue;
    const m = boxIn(root, mask);
    const x = Math.max(b.x, m.x);
    const y = Math.max(b.y, m.y);
    const w = Math.min(b.x + b.w, m.x + m.w) - x;
    const h = Math.min(b.y + b.h, m.y + m.h) - y;
    if (w <= 0 || h <= 0) return null;
    b = { x, y, w, h };
  }
  return b;
}

/** The area two boxes share. */
export function overlap(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Everything on `root` that takes taps, other than `target`, what holds it and what fills the
 *  whole page (a panel's shade, which also hides what is under it), and the hands already drawn
 *  (the tabs' own pointers). */
export function obstacles(root: Container, target: Container, fit: { w: number; h: number }): Obstacle[] {
  const out: Obstacle[] = [];
  const page = fit.w * fit.h;
  const walk = (c: Container) => {
    if (!c.visible || c === target) return;
    if (c.label === 'hintHand') {
      out.push({ box: boxIn(root, c), weight: HARD });
      return;
    }
    if ((c.eventMode === 'static' || KEEP_CLEAR.has(c.label)) && !holds(c, target)) {
      // a row scrolled out of its list is no obstacle
      const box = shownIn(root, c);
      if (!box) return;
      if (c.label === 'commander') box.h *= HEAD;
      if (box.w * box.h < page * 0.9) out.push({ box, weight: KEEP_CLEAR.has(c.label) ? 10 : c.label?.startsWith('hero_') ? CARD : 1, part: CARD_FACE.has(c.label) || undefined });
      // a panel's shade: what lies under it is out of play, but for the hands drawn on it
      else out.splice(0, out.length, ...out.filter((o) => o.weight >= HARD));
    }
    for (const child of c.children) walk(child as Container);
  };
  for (const child of root.children) walk(child as Container);
  return out;
}

function holds(c: Container, target: Container): boolean {
  for (let p: Container | null = target; p; p = p.parent) if (p === c) return true;
  return false;
}

/** A button up to this area (units²) is lost whole once any of it is covered, and counts twice
 *  its area: a claim button under most of the line counted less than the line sitting a little
 *  further off (wide codex), and a hidden button is worse than part of a big card. */
const WHOLE = 120_000;

/** What a box covers: the obstacles by their weight (a button counted whole once touched, a
 *  potion's face by what is covered), and `hard` boxes by far more. */
export function cost(b: Box, obs: Obstacle[], hard: Box[]): number {
  let sum = 0;
  for (const h of hard) sum += overlap(b, h) * HARD;
  for (const o of obs) {
    const area = o.box.w * o.box.h;
    const o2 = overlap(b, o.box);
    sum += (o2 > 0 && area <= WHOLE && !o.part ? area * 2 : o2) * o.weight;
  }
  return sum;
}

/** The cheapest of `options` (the first on a tie), each scored by `score`. */
export function cheapest<T>(options: T[], score: (o: T) => number): T {
  let best = options[0];
  let low = Infinity;
  for (const o of options) {
    const s = score(o);
    if (s < low) [best, low] = [o, s];
  }
  return best;
}

/** The centre for a `cw` x `ch` line pointing at `r`: past the hand (`first`), else over or
 *  under it, else anywhere on the page, wherever it covers least and stays near; never on `r`,
 *  the hands, the top bar or the bar of tabs. */
export function placeCard(r: Box, first: { x: number; y: number }, cw: number, ch: number, fit: MenuFit, obs: Obstacle[], hands: Box[]): { x: number; y: number; cost: number } {
  // off the bars: the purse and buttons along the top, the tabs down the left of a wide page or
  // along the bottom of a portrait one
  const [x0, x1] = [(fit.wide ? RAIL : 0) + cw / 2 + 20, fit.w - cw / 2 - 20];
  const [y0, y1] = [TOP + ch / 2 + 20, fit.h - (fit.wide ? 0 : NAV) - ch / 2 - 20];
  const clampX = (v: number) => Math.max(x0, Math.min(x1, v));
  const clampY = (v: number) => Math.max(y0, Math.min(y1, v));
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const spots = [first, { x: cx, y: r.y - 40 - ch / 2 }, { x: cx, y: r.y + r.h + 40 + ch / 2 }];
  if (fit.wide) spots.push({ x: r.x + r.w + 60 + cw / 2, y: cy }, { x: r.x - 60 - cw / 2, y: cy });
  const ys = spots.slice(0, 3).map((s) => s.y);
  for (let y = y0; y <= y1; y += 30) ys.push(y);
  // down the page under the button, and across it at every height: rows of buttons leave gaps
  // across too (the codex's columns of claims), and the free room may be anywhere (the empty
  // floor under the wide potions tab)
  for (const y of ys.slice(3)) spots.push({ x: cx, y });
  for (let x = x0; x <= x1; x += 40) for (const y of ys) spots.push({ x, y });
  const pad: Box = { x: r.x - 14, y: r.y - 14, w: r.w + 28, h: r.h + 28 };
  // the frame's edge stroke and a little gap past it, so the line never just touches a button
  const score = (p: { x: number; y: number }) => cost({ x: p.x - cw / 2 - EDGE, y: p.y - ch / 2 - EDGE, w: cw + 2 * EDGE, h: ch + 2 * EDGE }, obs, [pad, ...hands]) + Math.hypot(p.x - cx, p.y - cy) * NEAR;
  const best = cheapest(
    spots.map((s) => ({ x: clampX(s.x), y: clampY(s.y) })),
    score,
  );
  return { ...best, cost: score(best) };
}
