// The guide's line when its hand points at a tab of the bar (a later pointer sending the player
// from another tab: "open the chapter chest" seen from the workshop): not on the open page,
// where every spot had covered a card, a row or a picture, but in room the page leaves free by
// the bar while the guide waits. A portrait page ends that much higher over its bar of tabs, a
// wide page starts that much further right of its rail; the hand points at the tab and the line
// sits beside the hand in that room, with the skip link on the hand's other side where it fits.

import { Container, type Text } from 'pixi.js';
import { t } from '../../i18n';
import { balanced, fit as fitText, ink, LIGHT, lightPanel, lightTile, P, tappable } from '../kit';
import type { MenuFit } from '../viewport';
import type { Box } from './guideMark';
import { NAV, RAIL, TOP } from './nav';
import { pointer } from './pointer';

/** The gap between the line, the hand, the bar and the page. */
const GAP = 24;
/** The wide page's line: this wide, in a column right of the rail. */
const COLUMN = 420;
/** The skip link's tile. */
const SKIP_W = 190;
const SKIP_H = 64;
/** The row the skip link takes under the line when no room by the hand has it. */
export const SKIP_ROW = 80;
/** The widest the line gets. */
const MOST = 820;
/** How far over the portrait bar's top the hand at the big battle tab starts: that tab stands
 *  this much taller than the bar, and the fingertip rests a little inside it. */
const TIP = 11;

/** Whether the guide's line at `target` goes into the room by the bar: a line at a tab, with no
 *  panel over the page. */
export function docks(target: string | null | undefined, text: string | null | undefined, panel: unknown): boolean {
  return !!text && !!target?.startsWith('tab_') && !panel;
}

/** The line, set as on every guide card. */
export function lineBody(text: string, width: number): Text {
  // left aligned like where it stands: label() centres lines, which set a short second line in
  return balanced(text, 44, width, { fill: LIGHT.edge, lineHeight: 58, align: 'left' });
}

/** The skip link's tile, which takes the tap. */
export function skipLink(onSkip: () => void): Container {
  const skip = new Container();
  const word = fitText(ink(`${t('guide.skip')} ›`, 32, { fill: P.inkSoft }), SKIP_W - 20);
  skip.addChild(lightTile(SKIP_W, SKIP_H), word);
  skip.label = 'guideSkip';
  return tappable(skip, onSkip);
}

/** The hand's box at a tab of the bar, relative to its fingertip: from above on a portrait page,
 *  from the right of a wide page's rail. Only measured, never drawn: the art is shared. */
function handReach(wide: boolean): Box {
  const probe = pointer(0, 0, wide ? -0.6 : Math.PI + 0.15, 0.8);
  const b = probe.getBounds();
  probe.destroy({ children: true });
  return { x: b.x, y: b.y, w: b.width, h: b.height };
}

/** The room the page leaves for `text` (units): the strip's height over a portrait bar, the
 *  column's width right of a wide page's rail. The strip is the tallest card any tab sets: the
 *  middle one's narrowest line, and an end tab's, whose skip link has no room by the hand and
 *  sits in the line (under it, or beside it on a card 600 wide, where the line is narrower). */
export function dockRoom(text: string, fit: MenuFit): number {
  if (fit.wide) return COLUMN + 2 * GAP;
  const hand = handReach(false);
  const mid = Math.min(MOST, (fit.w - hand.w) / 2 - 2 * GAP - 20);
  // the middle tab has as much room on the hand's other side as on this one: the skip link fits there
  // unless the line's side is too narrow for it; an end tab's line, at least 600 wide, holds it beside
  const ch = Math.max(cardHeight(text, mid, mid < SKIP_W), cardHeight(text, Math.max(600, mid), true));
  return Math.max(ch + GAP, -hand.y - TIP) + GAP;
}

/** The line at the tab `r`, the hand on it at `hand`, in the `room` the page left. */
export function dockCard(r: Box, hand: Box, text: string, fit: MenuFit, onSkip: (() => void) | null, room: number): Container {
  const c = new Container();
  c.label = 'guideDock';
  c.eventMode = 'passive';
  if (fit.wide) wideLine(c, hand, text, fit, onSkip, room);
  else tallLine(c, r, hand, text, fit, onSkip);
  return c;
}

/** A portrait page: the line on the wider side of the hand, its foot on the bar; the skip link on
 *  the other side if there is room there, else in the line. */
function tallLine(c: Container, r: Box, hand: Box, text: string, fit: MenuFit, onSkip: (() => void) | null): void {
  const bar = fit.h - NAV - GAP / 2;
  const left = { x0: 20, x1: Math.min(hand.x, r.x) - GAP };
  const right = { x0: Math.max(hand.x + hand.w, r.x + r.w) + GAP, x1: fit.w - 20 };
  const leftWider = left.x1 - left.x0 > right.x1 - right.x0;
  const [big, small] = leftWider ? [left, right] : [right, left];
  const cw = Math.min(MOST, big.x1 - big.x0);
  const outside = !!onSkip && small.x1 - small.x0 >= SKIP_W;
  const { card, ch } = lineCard(text, cw, outside ? null : onSkip);
  card.position.set(leftWider ? big.x1 - cw / 2 : big.x0 + cw / 2, bar - ch / 2);
  c.addChild(card);
  if (outside && onSkip) {
    const skip = skipLink(onSkip);
    skip.position.set(leftWider ? small.x0 + SKIP_W / 2 : small.x1 - SKIP_W / 2, bar - SKIP_H / 2);
    c.addChild(skip);
  }
}

/** A wide page: the line in the column right of the rail, over or under the hand, whichever has
 *  more room; the skip link on the hand's other side if it fits there, else in the line. */
function wideLine(c: Container, hand: Box, text: string, fit: MenuFit, onSkip: (() => void) | null, room: number): void {
  const cw = room - 2 * GAP;
  const x = RAIL + GAP + cw / 2;
  const over = { y0: TOP + 20 + GAP, y1: hand.y - GAP };
  const under = { y0: hand.y + hand.h + GAP, y1: fit.h - GAP };
  const up = over.y1 - over.y0 > under.y1 - under.y0;
  const small = up ? under : over;
  const outside = !!onSkip && small.y1 - small.y0 >= SKIP_H;
  const { card, ch: full } = lineCard(text, cw, outside ? null : onSkip);
  // a short window whose side has less room than the card: the card shrinks into it, clear of the hand
  const side = up ? over : under;
  card.scale.set(Math.max(0.5, Math.min(1, (side.y1 - side.y0) / full)));
  const ch = full * card.scale.y;
  const y = up ? Math.max(over.y0 + ch / 2, over.y1 - ch / 2) : Math.min(under.y1 - ch / 2, under.y0 + ch / 2);
  card.position.set(x, y);
  c.addChild(card);
  if (outside && onSkip) {
    const skip = skipLink(onSkip);
    skip.position.set(RAIL + GAP + SKIP_W / 2, up ? small.y0 + SKIP_H / 2 : small.y1 - SKIP_H / 2);
    c.addChild(skip);
  }
}

/** The narrow guide card's width (guideMark.ts), with the skip link under the line. */
export const NARROW = 520;

/** The room a wide battle tab leaves over the commander for the guide's `text`: a narrow card's
 *  height and a gap. The page is full round the stage and the buttons, and the line had sat on
 *  the commander's face or a round button. */
export function lineRoom(text: string): number {
  const body = lineBody(text, NARROW - 80);
  const ch = Math.max(130, body.height + 60 + SKIP_ROW);
  body.destroy();
  return ch + GAP;
}

/** Where a card `cw` wide puts a skip link it holds: beside the line on a wide card, under it on a narrow one. */
function skipIn(cw: number, skip: boolean): { under: boolean; lineW: number } {
  const beside = skip && cw >= 600;
  return { under: skip && !beside, lineW: cw - (beside ? 300 : 80) };
}

/** A card's height, `cw` wide, for `text`, with or without the skip link in it. Only measured. */
function cardHeight(text: string, cw: number, skip: boolean): number {
  const { under, lineW } = skipIn(cw, skip);
  const body = lineBody(text, lineW);
  const ch = Math.max(130, body.height + 60 + (under ? SKIP_ROW : 0));
  body.destroy();
  return ch;
}

/** The line on its card, `cw` wide, centred on its position; the skip link in it, beside the line
 *  on a wide card and under it on a narrow one, when it has no room of its own. */
function lineCard(text: string, cw: number, onSkip: (() => void) | null): { card: Container; ch: number } {
  const { under, lineW } = skipIn(cw, !!onSkip);
  const body = lineBody(text, lineW);
  const ch = Math.max(130, body.height + 60 + (under ? SKIP_ROW : 0));
  const c = new Container();
  c.label = 'guideCard';
  const panel = lightPanel(cw, ch);
  panel.eventMode = 'none';
  body.anchor.set(0, 0.5);
  body.position.set(-cw / 2 + 40, under ? -SKIP_ROW / 2 : 0);
  c.addChild(panel, body);
  if (onSkip) {
    const skip = skipLink(onSkip);
    skip.position.set(cw / 2 - 30 - SKIP_W / 2, under ? ch / 2 - 30 - SKIP_H / 2 : 0);
    c.addChild(skip);
  }
  return { card: c, ch };
}
