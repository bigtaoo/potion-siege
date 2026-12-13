// The chests panel, from the shop's daily board: every chest with its cards and the odds of each
// rarity as they stand for this save (a rarity with no open potion passes its share down), the
// chests left to each pity, the shards held and what makes them, and the day's rewarded ad for a
// silver chest. The odds are always on show, never behind a tap of their own.

import '../../i18n/cardsText';
import { Container, Graphics } from 'pixi.js';
import { t } from '../../i18n';
import { RARITIES } from '../../sim/cards';
import { chestCards } from '../../sim/cardSave';
import { oddsNow, openOf, pityLeft } from '../../sim/chests';
import { adChestReady, type MetaSave } from '../../sim/meta';
import { fit as fitText, ink, inkWrapped, lightTile, P, PillButton } from '../kit';
import { adButton } from '../overlay/adButton';
import { chestParts } from '../reward/chestArt';
import { CHEST_LOOK } from '../reward/cardShow';
import type { MenuFit } from '../viewport';
import { RARITY_COLOR } from './cardBar';
import { frame } from './frame';
import type { HomeActions } from './types';

/** The chests on the panel, smallest first. */
export const PANEL_CHESTS = ['pouch', 'wood', 'silver', 'gold', 'chapter'] as const;

/** A share as the panel writes it: whole numbers, one place under 10. */
export function oddsText(v: number): string {
  return `${v > 0 && v < 10 ? Math.round(v * 10) / 10 : Math.round(v)}%`;
}

const ROW_H = 126;
const CELL = 104;
/** The odds cells' centres, from the row's middle. */
const cellX = (i: number): number => 40 + i * (CELL + 8);

/** `ads`: a rewarded ad can be played now; `hosted`: the host has rewarded ads at all. */
export function chestsPanel(m: MetaSave, act: HomeActions, today: string, ads: boolean, hosted: boolean, fit: MenuFit): Container {
  const pity = pityLeft(m);
  const locked = RARITIES.some((r) => openOf(m, r).length === 0);
  const notes = [
    ...(locked ? [t('cards.passDown')] : []),
    ...(pity.epic !== null ? [t('cards.pityEpic', { n: pity.epic })] : []),
    ...(pity.legendary !== null ? [t('cards.pityLegend', { n: pity.legendary })] : []),
    t('cards.overflow'),
  ];
  const adRow = hosted && !!act.adChest;
  const h = 300 + PANEL_CHESTS.length * (ROW_H + 14) + notes.length * 64 + (adRow ? 170 : 0);
  const { panel, box } = frame(act, t('cards.panel'), h, fit);
  const table = oddsTable(m);
  table.y = -h / 2 + 130;
  box.addChild(table);
  let y = table.y + ODDS_H + 30;
  for (const n of notes) {
    const line = inkWrapped(`· ${n}`, 28, 840, { fill: P.inkSoft, align: 'left', lineHeight: 32 });
    line.anchor.set(0, 0);
    line.position.set(-420, y);
    fitText(line, 840);
    box.addChild(line);
    y += 64;
  }
  const shards = ink(t('cards.shards', { n: m.cards.shards }), 36, { fill: P.brassDark, fontWeight: '900' });
  shards.y = y + 20;
  box.addChild(shards);
  if (adRow) box.addChild(adChestRow(m, act, today, ads, h / 2 - 110));
  return panel;
}

/** How far the odds table reaches below its rarity heads' middle, its last row's foot. */
export const ODDS_H = 30 + PANEL_CHESTS.length * (ROW_H + 14) - 14;
/** Half the width of the odds table. */
export const ODDS_HALF_W = 430;

/** Every chest's row under the rarity heads, the heads' middle at y 0. */
export function oddsTable(m: MetaSave): Container {
  const c = new Container();
  // the rarities over their columns
  RARITIES.forEach((r, i) => {
    const head = fitText(ink(t(`cards.rarity.${r}`), 26, { fill: P.inkSoft, fontWeight: '900' }), CELL + 4);
    head.x = cellX(i);
    c.addChild(head);
  });
  PANEL_CHESTS.forEach((id, k) => {
    const row = chestRow(m, id);
    row.y = 30 + k * (ROW_H + 14) + ROW_H / 2;
    c.addChild(row);
  });
  return c;
}

/** One chest: its art, name and cards on the left, its four odds in rarity colours on the right. */
function chestRow(m: MetaSave, id: (typeof PANEL_CHESTS)[number]): Container {
  const r = new Container();
  r.label = `odds_${id}`;
  r.addChild(lightTile(860, ROW_H, 22));
  const art = chestParts(CHEST_LOOK[id]).root;
  art.scale.set(id === 'pouch' ? 0.24 : 0.3);
  art.position.set(-370, -6);
  const name = fitText(ink(t(`cards.chest.${id}`), 34), 260);
  name.anchor.set(0, 0.5);
  name.position.set(-310, -20);
  // a pouch grows with the furthest stage open
  const n = id === 'pouch' ? chestCards('pouch', m.cleared + 1) : chestCards(id);
  const size = fitText(ink(t('cards.size', { n }), 28, { fill: P.inkSoft }), 260);
  size.anchor.set(0, 0.5);
  size.position.set(-310, 24);
  r.addChild(art, name, size);
  oddsNow(m, id).forEach((v, i) => {
    const cell = new Graphics().roundRect(cellX(i) - CELL / 2, -36, CELL, 72, 16).fill({ color: RARITY_COLOR[RARITIES[i]], alpha: v > 0 ? 1 : 0.25 });
    const text = ink(oddsText(v), 30, { fill: v > 0 ? P.cream : P.inkSoft, fontWeight: '900', stroke: v > 0 ? { color: P.line, width: 5 } : undefined });
    text.x = cellX(i);
    r.addChild(cell, text);
  });
  return r;
}

/** The day's ad for a silver chest: the offer and its button, or tomorrow once watched. */
function adChestRow(m: MetaSave, act: HomeActions, today: string, ads: boolean, y: number): Container {
  const r = new Container();
  r.y = y;
  r.label = 'adChest';
  r.addChild(lightTile(860, 130, 22));
  const art = chestParts(CHEST_LOOK.silver).root;
  art.scale.set(0.3);
  art.position.set(-370, -6);
  const what = fitText(ink(t('cards.adChest'), 34), 420);
  what.anchor.set(0, 0.5);
  what.x = -310;
  const ready = adChestReady(m, today);
  const go = () => act.adChest?.();
  const b = !ready
    ? new PillButton(t('tomorrow'), 260, 96, 'green', go, 34).setEnabled(false)
    : ads
      ? adButton(t('cards.adWatch'), 260, 96, 'green', go, 40)
      : new PillButton(t('cards.adWatch'), 260, 96, 'green', go, 40).setEnabled(false);
  b.x = 280;
  r.addChild(art, what, b);
  return r;
}
