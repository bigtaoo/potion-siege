// Small pieces more than one home tab or panel draws: the area a tab fills, the tick, the
// crystal-price button (and the buy button the first battles' pace holds back), the rewarded-ad icon, a chapter's title, the countdown to midnight and a
// round button's caption.

import { Container, Graphics, type Text } from 'pixi.js';
import { t, type TextKey } from '../../i18n';
import { msToTomorrow } from '../../sim/challenge';
import { paceHeld } from '../../sim/buyPace';
import { two } from '../../sim/calendar';
import { chapterInfo } from '../../sim/chapters';
import type { MetaSave } from '../../sim/meta';
import { fit, ink, inkWrapped, LIGHT, P, refuse, type PillButton } from '../kit';
import { label } from '../ui';

/** The part of the page a tab fills. */
export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
  wide: boolean;
}

/** A green tick in a circle, for something done or owned. */
export function tick(r: number): Container {
  const c = new Container();
  c.addChild(new Graphics().circle(0, 0, r).fill(P.green).stroke({ width: 4, color: LIGHT.edge }), label('✓', r * 1.25, { stroke: { color: LIGHT.edge, width: 5 } }));
  return c;
}

/** A day's gift tile once claimed, sunk into the panel and tinted green, so it reads as done
 *  at a glance next to the raised tiles still to come. */
export function claimedTile(w: number, h: number): Graphics {
  const x = -w / 2;
  const y = -h / 2 + 6;
  return new Graphics()
    .roundRect(x, y, w, h - 6, 24)
    .fill(LIGHT.tileLip)
    .roundRect(x, y, w, h - 6, 24)
    .fill({ color: P.green, alpha: 0.28 })
    .stroke({ width: 5, color: P.greenDark });
}

/** Marks a claimed tile: what it gave faded under a big tick, and `Claimed` in place of
 *  `amount` (what the tile gave, at its foot). */
export function markClaimed(tile: Container, amount: Text): void {
  for (const c of tile.children.slice(1)) c.alpha = 0.3;
  amount.visible = false;
  const done = tick(46);
  done.position.set(0, -6);
  const word = ink(t('claimed'), 32, { fill: P.greenInk });
  word.position.set(0, 74);
  tile.addChild(done, word);
}

/** A crystal-price button, off while the crystals fall short; a tap on it then says so. */
export function priced(b: PillButton, affordable: boolean): PillButton {
  return b.setPoor(!affordable).whenOff(() => refuseOver(b, t('noCrystals')));
}

/** A level's buy button priced `cost`: off while the crystals fall short, and while the first
 *  battles' pace has no buy left (sim/buyPace.ts); a tap on it then says which. */
export function pricedBuy(b: PillButton, m: MetaSave, cost: number, short = 0): PillButton {
  if (m.crystals < cost) return priced(b, false);
  // a potion's level also needs its cards (sim/cards.ts): `short` of them still missing
  if (short > 0) return b.setEnabled(false).whenOff(() => refuseOver(b, t('cards.short')));
  const held = paceHeld(m);
  return b.setPoor(held).whenOff(() => refuseOver(b, t(held ? 'paceHeld' : 'noCrystals')));
}

/** Says why `b` is off, its card first raised over its neighbours (never over a pointing
 *  hand), so a note wider than the card is not cut off by the next one in the row, and the note
 *  slid in over the card, so one on a button at the card's edge does not run off a card at the
 *  screen's; a note wider than its card stays inside the row, shrunk if it is wider still. */
function refuseOver(b: PillButton, text: string): void {
  const card = b.parent;
  const row = card?.parent;
  if (card && row) raise(row, card);
  const box = card?.getLocalBounds().rectangle.clone();
  const room = card && row ? span(card, row) : null;
  refuse(b, text);
  const note = card?.children.find((c) => c.label === 'refuse');
  if (!box || !note) return;
  if (!room || note.width <= box.width) {
    note.x = within(note.x, note.width, box.x, box.x + box.width);
    return;
  }
  if (note.width > room[1] - room[0]) note.scale.set((room[1] - room[0]) / note.width);
  note.x = within(note.x, note.width, room[0], room[1]);
}

/** Puts `card` on top of `row`, but under the row's pointing hand if it has one above it. */
function raise(row: Container, card: Container): void {
  const kids = row.children;
  const hand = kids.findIndex((c) => c.label === 'hintHand');
  const at = kids.indexOf(card);
  row.setChildIndex(card, hand < 0 || at > hand ? kids.length - 1 : hand - 1);
}

/** The row's left and right edges in the card's own units. */
function span(card: Container, row: Container): [number, number] {
  const r = row.getLocalBounds().rectangle;
  return [card.toLocal({ x: r.x, y: 0 }, row).x, card.toLocal({ x: r.x + r.width, y: 0 }, row).x];
}

/** `x`, the middle of something `w` wide, moved the least that keeps it between `lo` and `hi`
 *  (centred between them when it is wider). */
export function within(x: number, w: number, lo: number, hi: number): number {
  if (w >= hi - lo) return (lo + hi) / 2;
  return Math.min(hi - w / 2, Math.max(lo + w / 2, x));
}

/** A little screen with a play sign: the rewarded ad. */
export function adIcon(): Graphics {
  return new Graphics()
    .rect(-14, 34, 28, 12)
    .fill(P.brassDark)
    .roundRect(-30, 42, 60, 12, 5)
    .fill(P.brass)
    .stroke({ width: 3, color: LIGHT.edge })
    .roundRect(-52, -38, 104, 76, 14)
    .fill(P.woodLight)
    .stroke({ width: 5, color: LIGHT.edge })
    .roundRect(-42, -28, 84, 56, 8)
    .fill(0xbfe3f2)
    .poly([-12, -16, 18, 0, -12, 16])
    .fill(P.cream)
    .stroke({ width: 4, color: LIGHT.edge, join: 'round' });
}

export function chapterTitle(ch: number): string {
  return t('chapter.title', { n: ch, name: t(`chapter.name.${chapterInfo(ch).id}` as TextKey) });
}

/** A line counting down to local midnight, when the tasks and the challenge are new: `key`
 *  with the time left as hh:mm:ss. */
export function untilMidnight(key: TextKey, size: number): Text {
  const left = ink('', size, { fill: P.inkSoft });
  let shown = '';
  left.onRender = () => {
    const secs = Math.ceil(msToTomorrow(new Date()) / 1000);
    const text = t(key, { time: `${two(Math.floor(secs / 3600))}:${two(Math.floor(secs / 60) % 60)}:${two(secs % 60)}` });
    if (text !== shown) left.text = shown = text;
  };
  return left;
}

/** The least a caption's one line shrinks before it takes two. */
const CAP_MIN = 0.85;

/** A round button's caption, at most `max` across: one line at `size`, shrunk at most a little;
 *  past that two lines a little smaller (where it has a space to break at), and only then shrunk
 *  to fit. */
export function caption(text: string, max = 128, size = 30): Text {
  const one = ink(text, size);
  if (one.width * CAP_MIN <= max || !text.includes(' ')) return fit(one, max);
  one.destroy();
  return fit(inkWrapped(text, size - 4, max, { lineHeight: size - 2, align: 'center' }), max);
}
