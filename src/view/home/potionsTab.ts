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
import { CARD_H, heroCard, LOCKED_H } from './potionCard';
import { recommendedHero } from './potionPick';
import type { Area } from './shared';
import type { HomeActions } from './types';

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
  // one row on a wide page, three to a row on a portrait one; a row of locked potions only is
  // short (LOCKED_H). The cards are drawn at their full size and scaled down together until the
  // grid fits the page
  const n = HERO_KINDS.length;
  const cols = a.wide ? n : 3;
  const rowKinds = Array.from({ length: Math.ceil(n / cols) }, (_, r) => HERO_KINDS.slice(r * cols, (r + 1) * cols));
  const rowH = rowKinds.map((ks) => (ks.some((k) => heroUnlocked(m, k)) ? CARD_H : LOCKED_H));
  const rowY = rowH.map((_, r) => rowH.slice(0, r).reduce((sum, h) => sum + h + 40, 0));
  const gridH = rowY[rowY.length - 1] + rowH[rowH.length - 1];
  const cw = a.wide ? 300 : Math.min(380, (a.w - 60) / cols - 30);
  const y0 = a.y + (swap ? (a.wide ? 270 : 252) : 150);
  const s = Math.min(1, (a.w - 60) / (cols * (cw + 30)), (a.y + a.h - 20 - y0) / gridH);
  const pick = recommendedHero(m);
  const cards = HERO_KINDS.map((kind, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const inRow = rowKinds[row].length;
    const card = heroCard(m, act, kind, cw, rowH[row], kind === pick);
    card.scale.set(s);
    card.position.set(cx + (col - (inRow - 1) / 2) * (cw + 30) * s, y0 + (rowY[row] + rowH[row] / 2) * s);
    root.addChild(card);
    return card;
  });
  // over all the cards: at the hinted potion's price button, up from under it while nothing lies
  // there (the wide page's one row), else level from a side: the left column's from the screen's
  // margin on the left, the others' from the right, where the glove covers the next button's gem
  // rather than its price. From under it the hand would hide the next card's name or hang over
  // the bar of tabs, from over it the level and milestone it buys
  const i = hint ? HERO_KINDS.indexOf(hint) : -1;
  const price = i >= 0 ? cards[i].getChildByLabel(`price_${hint}`) : null;
  if (price) {
    const r = boxIn(root, price);
    const level: Side = !a.wide && cards[i].x < cx - 1 ? 'sideLeft' : 'side';
    const sides: Side[] = i + cols < n ? [level] : ['below', level];
    const at = handAt(r, leastHand(r, sides, { x: a.x, y: a.y, w: a.w, h: a.h }, []));
    const p = pointer(at.x, at.y, at.rotation, 0.8);
    // the bottom row's glove hangs a little past the button: lifted off the bar of tabs, the
    // fingertip still on the button
    const b = p.getBounds();
    p.y -= Math.max(0, b.y + b.height - (a.y + a.h));
    root.addChild(p);
  }
}
