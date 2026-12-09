// The price buttons of the home's tabs and panels: a crystal price, and a level's buy the
// first battles' pace (sim/buyPace.ts) or a potion's missing cards (sim/cards.ts) hold back; a
// tap on one that is off says why, over its card. Only lazy tabs and panels draw them, so this
// stays out of the main chunk (shared.ts is in it).

import type { Container } from 'pixi.js';
import { t } from '../../i18n';
import '../../i18n/cardsText';
import { paceHeld } from '../../sim/buyPace';
import type { MetaSave } from '../../sim/meta';
import { refuse, type PillButton } from '../kit';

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
