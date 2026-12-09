// A potion's cards on its card and its panel: a bar in its rarity's colour filling towards the
// next level's cards, "have/need" on it, and the rarity's colour as a ring round the card. The
// panel adds the shards button that buys the cards still missing (sim/chests.ts).

import '../../i18n/cardsText';
import { Container, Graphics } from 'pixi.js';
import { t } from '../../i18n';
import { cardsFor, RARITY, type Rarity } from '../../sim/cards';
import type { MetaSave } from '../../sim/meta';
import type { HeroKind } from '../../sim/types';
import { fit as fitText, P, PillButton } from '../kit';
import { label } from '../ui';

/** Each rarity's colour: the bar, the ring, the odds rows and the opening show. */
export const RARITY_COLOR: Record<Rarity, number> = { common: 0x9fa8b0, rare: 0x3f8cf0, epic: 0xa452e8, legendary: 0xf2a52a };

/** The bar's height. */
export const BAR_H = 44;

/** `kind`'s cards towards its next level as a `w` wide bar centred on its origin; null at the top level. */
export function cardBar(m: MetaSave, kind: HeroKind, w: number): Container | null {
  const need = cardsFor(kind, m.heroes[kind]);
  if (need === 0) return null;
  const have = m.cards.pile[kind];
  const c = new Container();
  c.label = `cards_${kind}`;
  const color = RARITY_COLOR[RARITY[kind]];
  const full = Math.min(1, have / need);
  const g = new Graphics().roundRect(-w / 2, -BAR_H / 2, w, BAR_H, BAR_H / 2).fill({ color: P.line, alpha: 0.55 });
  if (full > 0) g.roundRect(-w / 2 + 4, -BAR_H / 2 + 4, Math.max(BAR_H - 8, (w - 8) * full), BAR_H - 8, (BAR_H - 8) / 2).fill(color);
  g.roundRect(-w / 2, -BAR_H / 2, w, BAR_H, BAR_H / 2).stroke({ width: 4, color: P.line });
  // a card's corner at the bar's left end, so the bar reads as cards rather than health
  const card = new Graphics().roundRect(-15, -21, 30, 42, 6).fill(color).stroke({ width: 4, color: P.line });
  card.position.set(-w / 2 + 6, 0);
  card.rotation = -0.12;
  const text = fitText(label(`${have}/${need}`, 30, { stroke: { color: P.line, width: 6 } }), w - 60);
  text.x = 12;
  c.addChild(g, card, text);
  return c;
}

/** The ring in `kind`'s rarity colour round a `w` x `h` card centred on its origin; none for a common potion. */
export function rarityRing(kind: HeroKind, w: number, h: number): Graphics | null {
  const r = RARITY[kind];
  if (r === 'common') return null;
  return new Graphics().roundRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 22).stroke({ width: 6, color: RARITY_COLOR[r] });
}

/** The panel's button that buys the missing cards with `price` shards; off while the shards fall short. */
export function fillButton(m: MetaSave, price: number, w: number, tap: () => void): PillButton {
  const b = new PillButton(t('cards.fill', { n: price }), w, 92, 'brass', tap, 36);
  b.label = 'cards_fill';
  return b.setEnabled(price <= m.cards.shards);
}
