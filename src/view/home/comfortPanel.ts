// The play and access panel, opened from the settings: auto-merge (open after stage 5), the
// colourblind marks and the large text, and on a desktop the keys a battle takes (game/keys.ts).

import { Container, Graphics } from 'pixi.js';
import { t } from '../../i18n';
import type { MetaSave } from '../../sim/meta';
import { KEY_LIST, keyCap } from '../../game/keyList';
import { fit as fitText, ink, lightTile, P } from '../kit';
import { COMFORT_SWITCHES } from '../soundSwitches';
import type { MenuFit } from '../viewport';
import { frame } from './frame';
import { switchRow } from './switchRow';
import type { HomeActions } from './types';

/** A key line's height in the keyboard tile. */
const LINE = 62;
/** The keyboard tile's height: its heading, the lines and a margin. */
const KEYS_H = 100 + KEY_LIST.length * LINE;

/** The panel; `keys` where the player has a keyboard (a desktop pointer). */
export function comfortPanel(m: MetaSave, act: HomeActions, fit: MenuFit, keys: boolean): Container {
  const h = 750 + (keys ? KEYS_H + 30 : 0);
  const { panel, box } = frame(act, t('comfort.title'), h, fit);
  const top = -h / 2 + 200;
  COMFORT_SWITCHES.forEach((which, i) => switchRow(box, m, which, top + i * 190, () => act.sound(which)));
  if (keys) box.addChild(keyTile(top + 2 * 190 + 80 + 30 + KEYS_H / 2));
  return panel;
}

/** The keys, one a line: its cap on a key and what it does. */
function keyTile(y: number): Container {
  const tile = new Container();
  tile.y = y;
  tile.addChild(lightTile(860, KEYS_H));
  const head = ink(t('comfort.keys'), 40);
  head.anchor.set(0.5);
  head.y = -KEYS_H / 2 + 50;
  tile.addChild(head);
  KEY_LIST.forEach(([cap, words], i) => {
    const ly = -KEYS_H / 2 + 100 + LINE / 2 + i * LINE;
    const text = ink(keyCap(cap), 30);
    text.anchor.set(0.5);
    fitText(text, 180);
    const w = Math.max(64, text.width + 28);
    const key = new Graphics().roundRect(-w / 2, -24, w, 48, 10).fill(P.cream).stroke({ width: 3, color: P.line });
    key.position.set(-290, ly);
    text.position.set(-290, ly - 1);
    const say = ink(t(words), 32);
    say.anchor.set(0, 0.5);
    say.position.set(-170, ly);
    fitText(say, 560);
    tile.addChild(key, text, say);
  });
  return tile;
}
