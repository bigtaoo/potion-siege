// One potion's card on the potions tab. An open potion shows its name, what it does, the bottle
// with its cards towards the next level in a bar across its foot, its level with the next
// milestone and the level-up button; the full milestone list lives on its panel (heroPanel.ts).
// A rare potion or rarer wears its rarity's colour as a ring. A locked one is an empty slot on
// the shelf: its name, a padlock and the stage that opens it. The fielded four are framed, the
// rest dimmed; the one worth levelling first wears a corner badge.

import { Container, Graphics, type Text } from 'pixi.js';
import { t } from '../../i18n';
import { heroCost, heroUnlocked, unlockFloor, unlockStage, type MetaSave } from '../../sim/meta';
import type { HeroKind } from '../../sim/types';
import { bottle, fit as fitText, ink, inkWrapped, LIGHT, lock, P, paperCard, PillButton, tappable } from '../kit';
import { HERO_COLORS, label } from '../ui';
import { perkText } from './perkText';
import { nextMilestone } from './potionPick';
import { cardsShort } from '../../sim/cards';
import { cardBar, rarityRing } from './cardBar';
import { pricedBuy } from './priced';
import type { HomeActions } from './types';

/** How a benched potion's card fades next to the fielded four. */
export const BENCH_ALPHA = 0.72;

/** The card's full height, before the tab scales the grid to fit. */
export const CARD_H = 590;
/** A locked card's height in a row with no open potion: its name, padlock and stage only. */
export const LOCKED_H = 320;

export function heroCard(m: MetaSave, act: HomeActions, kind: HeroKind, cw: number, ch: number, pick: boolean): Container {
  const c = tappable(new Container(), () => act.panel(kind));
  c.label = `hero_${kind}`;
  if (!heroUnlocked(m, kind)) return lockedCard(c, kind, cw, ch);
  const lv = m.heroes[kind];
  const fielded = m.lineup.includes(kind);
  const top = -ch / 2;
  const bottom = ch / 2;
  c.addChild(paperCard(cw, ch));
  const ring = rarityRing(kind, cw, ch);
  if (ring) c.addChild(ring);
  if (fielded) c.addChild(new Graphics().roundRect(-cw / 2 - 6, top - 6, cw + 12, ch + 12, 32).stroke({ width: 8, color: P.brass }));
  c.addChild(namePlate(cw, top, HERO_COLORS[kind]));
  const name = fitText(label(t(`hero.${kind}`), 42, { stroke: { color: P.line, width: 7 } }), cw - 40);
  name.y = top + 50;
  const role = fitText(ink(t(`role.${kind}`), 28, { fill: P.inkSoft, fontWeight: '900' }), cw - 40);
  role.y = top + 124;
  const size = Math.min(200, cw - 60);
  const glow = new Graphics().circle(0, top + 250, size * 0.48).fill({ color: HERO_COLORS[kind], alpha: 0.18 });
  const bt = bottle(kind, size);
  bt.y = top + 250;
  bt.label = 'potionBottle';
  c.addChild(name, role, glow, bt);
  // its cards towards the next level, across the bottle's foot
  const bar = cardBar(m, kind, Math.min(cw - 60, 300));
  if (bar) {
    bar.y = top + 250 + size * 0.4;
    c.addChild(bar);
  }
  // the level and the one milestone ahead, sat on the button; every milestone is on the panel.
  // A long milestone takes two lines rather than shrinking to a size nobody reads
  const next = nextMilestone(m, kind);
  let above = bottom - 140;
  if (next) {
    const what = 'perk' in next ? perkText(next.perk) : t(`skill.${next.skill}.name`);
    const text = t('nextUnlock', { n: next.level, what });
    const line = milestoneLine(text, cw - 30);
    line.anchor.set(0.5, 1);
    line.y = bottom - 106;
    line.label = 'potionNext';
    c.addChild(line);
    above = line.y - line.height;
  }
  const level = ink(t('level', { n: lv }), 50);
  level.y = above - 30;
  level.label = 'potionLevel';
  c.addChild(level);
  const cost = heroCost(lv);
  if (cost === null) {
    const max = ink(t('maxed'), 46, { fill: P.brassDark });
    max.y = bottom - 64;
    c.addChild(max);
  } else {
    const b = pricedBuy(new PillButton(String(cost), cw - 90, 84, 'purple', () => act.hero(kind), 42, true), m, cost, cardsShort(m, kind));
    b.y = bottom - 54;
    b.label = `price_${kind}`;
    c.addChild(b);
  }
  if (pick) c.addChild(pickBadge(cw, top));
  if (!fielded) c.alpha = BENCH_ALPHA;
  return c;
}

/** A potion not open yet: a dark slot on the shelf with its name on a grey plate, a padlock and
 *  the stage that opens it, so the page reads as the open potions and the ones still to come. */
function lockedCard(c: Container, kind: HeroKind, cw: number, ch: number): Container {
  const top = -ch / 2;
  c.addChild(
    new Graphics()
      .roundRect(-cw / 2, top, cw, ch, 26)
      .fill({ color: P.line, alpha: 0.32 })
      .stroke({ width: 4, color: P.locked, alpha: 0.7 }),
    namePlate(cw, top, P.locked),
  );
  const name = fitText(label(t(`hero.${kind}`), 42, { stroke: { color: P.line, width: 7 } }), cw - 40);
  name.y = top + 50;
  // padlock and stage (or tower floor) centred in the space under the name plate, whatever the card's height
  const mid = top + 94 + (ch - 94) / 2;
  const l = lock(P.locked, P.woodDark);
  l.scale.set(ch < CARD_H ? 1.2 : 1.5);
  l.y = mid - 20;
  const at = unlockStage(kind);
  const floor = unlockFloor(kind);
  const shut = at ? t('stage', { n: at }) : floor ? t('floor', { n: floor }) : t('codex.locked');
  const note = fitText(label(shut, 38, { fill: P.soft, stroke: { color: P.line, width: 6 } }), cw - 40);
  note.y = mid + (ch < CARD_H ? 62 : 90);
  c.addChild(name, l, note);
  return c;
}

/** The next milestone in green: one line when it fits at a readable size, otherwise two lines,
 *  wrapped wider and scaled down when a long perk (German, say) would need three. */
function milestoneLine(text: string, w: number): Text {
  const green = { fill: P.greenInk, fontWeight: '900' } as const;
  const one = ink(text, 28, green);
  if (one.width <= w / 0.85) return fitText(one, w);
  one.destroy();
  let wrap = w;
  let two = inkWrapped(text, 26, wrap, { ...green, lineHeight: 30 });
  while (two.text.split('\n').length > 2 && wrap < w * 2) {
    two.destroy();
    wrap *= 1.15;
    two = inkWrapped(text, 26, wrap, { ...green, lineHeight: 30 });
  }
  return fitText(two, w);
}

/** The coloured plate the potion's name sits on, along the top of a `cw` wide card; the guide's
 *  line keeps off it (hintPlace.ts). */
function namePlate(cw: number, top: number, color: number): Graphics {
  const g = new Graphics().roundRect(-cw / 2 + 10, top + 10, cw - 20, 84, 18).fill(color).stroke({ width: 4, color: LIGHT.edge });
  g.label = 'potionName';
  return g;
}

/** The badge on the potion worth levelling first: a green tag on the top edge of a `cw` wide
 *  card, in from its right corner so the next card or the screen's edge never cuts it. */
function pickBadge(cw: number, top: number): Container {
  const b = new Container();
  b.label = 'topPick';
  const tx = fitText(label(t('topPick'), 26, { stroke: { color: P.line, width: 5 } }), Math.min(200, cw - 60));
  const w = tx.width + 30;
  b.position.set(cw / 2 - w / 2 - 12, top + 2);
  b.rotation = 0.05;
  b.addChild(new Graphics().roundRect(-w / 2, -21, w, 42, 21).fill(P.green).stroke({ width: 4, color: P.line }), tx);
  return b;
}
