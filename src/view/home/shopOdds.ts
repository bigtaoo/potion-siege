// The chests' odds on the shop tab once every potion is owned: the table of the chests panel
// (chestsPanel.ts) on a board of its own under (or beside) the daily freebies, where the unlock
// cards stood, so the page does not end in an empty board. A tap on it opens the chests panel.

import type { Container } from 'pixi.js';
import { t } from '../../i18n';
import type { MetaSave } from '../../sim/meta';
import { redDot, tappable } from '../kit';
import { ODDS_H, ODDS_HALF_W, oddsTable } from './chestsPanel';
import { titledPanel } from './shopTab';
import type { HomeActions } from './types';

/** Over the table the board's title plate, and a margin under it. */
const HEAD = 120;
const FOOT = 40;
/** The board at full size; below LEAST high it is not drawn. */
export const ODDS_BOARD_H = HEAD + 15 + ODDS_H + FOOT;
export const ODDS_LEAST_H = 520;

/** The odds board centred on (x, y), `w` by `h`, its table shrunk to fit; `dot` puts the red dot
 *  of the chests' button (shopTab.ts chestsDot) on its title plate. */
export function oddsBoard(root: Container, m: MetaSave, act: HomeActions, dot: boolean, x: number, y: number, w: number, h: number): void {
  const c = titledPanel(root, t('cards.panel'), x, y, w, h);
  c.label = 'shopOdds';
  const plate = c.children[1];
  if (dot && plate) redDot(c, plate.width / 2 - 6, -h / 2 + 4 - plate.height / 2 + 6);
  const table = oddsTable(m);
  const k = Math.min(1, (w - 70) / (ODDS_HALF_W * 2), (h - HEAD - FOOT) / (ODDS_H + 15));
  table.scale.set(k);
  // the table's middle in the room under the plate
  table.y = -h / 2 + HEAD + (h - HEAD - FOOT - (ODDS_H + 15) * k) / 2 + 15 * k;
  c.addChild(table);
  tappable(c, () => act.panel('chests'));
}
