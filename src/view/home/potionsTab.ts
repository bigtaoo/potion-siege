// The home screen's potions tab: a card per potion (potionCard.ts) with its level, next milestone
// and level-up button, under the lineup strip while there is a reserve potion.

import { Container } from 'pixi.js';
import { t } from '../../i18n';
import { benched, heroUnlocked, type MetaSave } from '../../sim/meta';
import { HERO_KINDS, type HeroKind } from '../../sim/types';
import { plate } from '../kit';
import { handAt, leastHand, type Side } from './guideMark';
import { boxIn } from './hintPlace';
import { LINEUP_H, lineupStrip } from './lineup';
import { pointer } from './pointer';
import { scrollList } from '../scroll';
import { CARD_H, heroCard, LOCKED_H } from './potionCard';
import { recommendedHero } from './potionPick';
import type { Area } from './shared';
import type { HomeActions } from './types';

/** The cards' gaps, in their full-size units. */
const COL_GAP = 30;
const ROW_GAP = 40;
/** The grid the cards are scaled to fit the page's height: on a portrait page two rows of open
 *  potions over one of locked ones, as the tab was with nine; on a wide one two rows. More rows
 *  scroll rather than shrink every card. */
const FIT_H = 2 * CARD_H + LOCKED_H + 2 * ROW_GAP;
const FIT_H_WIDE = 2 * CARD_H + ROW_GAP;
/** The least the cards are scaled to on a short page: names (42) stay at the small-text floor,
 *  a little over it on a phone. */
const S_MIN = 0.8;
const S_MIN_WIDE = 0.67;
/** The window's margin over the first row and under the last, for a corner badge and the frame. */
const EDGE = 34;

/** How far down the cards are scrolled, kept over a rebuild (a level bought); null opens the tab
 *  with the hinted potion in view. */
let scrolled: number | null = null;

/** Opens the tab from the top (or at the hinted potion) next time: when another tab is shown. */
export function scrollPotions(): void {
  scrolled = null;
}

/** A card per potion: portrait, level, the next milestone and the level-up button; over
 *  them the lineup strip while there is a reserve to swap in, else the tab's name. */
export function potionsTab(root: Container, m: MetaSave, act: HomeActions, a: Area, picked: HeroKind | null, hint: HeroKind | null): void {
  const cx = a.x + a.w / 2;
  const swap = benched(m).length > 0;
  if (swap) lineupStrip(root, m, act, picked, cx, a.y + (a.wide ? 40 : 30) + LINEUP_H / 2, Math.min(1000, a.w - 80));
  else {
    const head = plate(t('potions'), 52);
    head.position.set(cx, a.y + 60);
    root.addChild(head);
  }
  // three to a row on a portrait page, on a wide one as many as fit across, the rows evened out;
  // a row of locked potions only is short (LOCKED_H). The cards are drawn at their full size and
  // scaled to the page, never by how many potions there are: the rows that don't fit scroll
  const n = HERO_KINDS.length;
  const y0 = a.y + (swap ? (a.wide ? 270 : 252) : 150);
  const bottom = a.y + a.h - 20;
  const cw = a.wide ? 300 : Math.min(380, (a.w - 60) / 3 - COL_GAP);
  const tall = Math.min(1, a.wide ? Math.max(S_MIN_WIDE, (bottom - y0) / FIT_H_WIDE) : Math.max(S_MIN, (bottom - y0) / FIT_H));
  const across = Math.max(1, Math.floor((a.w - 60) / ((cw + COL_GAP) * tall)));
  const cols = a.wide ? Math.ceil(n / Math.ceil(n / across)) : 3;
  const s = Math.min(tall, (a.w - 60) / (cols * (cw + COL_GAP)));
  const rowKinds = Array.from({ length: Math.ceil(n / cols) }, (_, r) => HERO_KINDS.slice(r * cols, (r + 1) * cols));
  const rowH = rowKinds.map((ks) => (ks.some((k) => heroUnlocked(m, k)) ? CARD_H : LOCKED_H));
  const rowY = rowH.map((_, r) => rowH.slice(0, r).reduce((sum, h) => sum + h + ROW_GAP, 0));
  const gridH = rowY[rowY.length - 1] + rowH[rowH.length - 1];
  // the window: the page's width, from over the first row (room for a corner badge and the
  // fielded frame) to the page's foot
  const top = y0 - EDGE;
  const viewH = a.y + a.h - 6 - top;
  const pick = recommendedHero(m);
  const hinted = hint ? HERO_KINDS.indexOf(hint) : -1;
  // opened with the hinted potion in view
  const start = hinted < 0 ? 0 : EDGE + (rowY[Math.floor(hinted / cols)] + rowH[Math.floor(hinted / cols)]) * s + EDGE - viewH;
  const list = scrollList(a.w, viewH, scrolled ?? start, (y) => (scrolled = y), true);
  list.view.position.set(a.x, top);
  const mid = a.w / 2;
  const cards = HERO_KINDS.map((kind, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const inRow = rowKinds[row].length;
    const card = heroCard(m, act, kind, cw, rowH[row], kind === pick);
    card.scale.set(s);
    card.position.set(mid + (col - (inRow - 1) / 2) * (cw + COL_GAP) * s, EDGE + (rowY[row] + rowH[row] / 2) * s);
    list.content.addChild(card);
    return card;
  });
  list.fill(2 * EDGE + gridH * s);
  scrolled = list.offset;
  root.addChild(list.view);
  // over all the cards: at the hinted potion's price button, up from under it while nothing lies
  // there (the wide page's one row), else level from a side: the left column's from the screen's
  // margin on the left, the others' from the right, where the glove covers the next button's gem
  // rather than its price. From under it the hand would hide the next card's name or hang over
  // the bar of tabs, from over it the level and milestone it buys
  const i = hinted;
  const price = i >= 0 ? cards[i].getChildByLabel(`price_${hint}`) : null;
  if (price) {
    // in the list's own units, so the hand scrolls with its card; the page is the window's part
    const page = { x: 0, y: list.offset, w: a.w, h: viewH };
    const r = boxIn(list.content, price);
    const level: Side = !a.wide && cards[i].x < mid - 1 ? 'sideLeft' : 'side';
    const sides: Side[] = i + cols < n ? [level] : ['below', level];
    const at = handAt(r, leastHand(r, sides, page, []));
    const p = pointer(at.x, at.y, at.rotation, 0.8);
    // the bottom row's glove hangs a little past the button: lifted off the bar of tabs, the
    // fingertip still on the button
    list.content.addChild(p);
    const b = boxIn(list.content, p);
    p.y -= Math.max(0, b.y + b.h - (page.y + page.h));
  }
}
