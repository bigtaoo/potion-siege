// Merrick's few lines on the first battle's result (game/storyBeats.ts, docs/world.md): who he
// is, why the potions are alive and who sends the clockwork army, on a parchment note, signed.

import { Container } from 'pixi.js';
import { t } from '../../i18n';
import { ink, inkWrapped, lightTile, P } from '../kit';
import { section, type Section } from './endRows';

const SIZE = 32;
const GAP = 10;

/** The note, `cw` across. */
export function introNote(cw: number): Section {
  const c = new Container();
  const room = cw - 70;
  const lines = (['a', 'b', 'c'] as const).map((k) => inkWrapped(t(`story.intro.${k}`), SIZE, room, { lineHeight: 42 }));
  const sign = ink(t('story.intro.sign'), 30, { fill: P.inkSoft, fontStyle: 'italic' });
  const body = lines.reduce((a, l) => a + l.height, 0) + GAP * (lines.length - 1);
  const h = 40 + body + 16 + sign.height + 30;
  c.addChild(lightTile(cw, h, 24));
  let y = -h / 2 + 34;
  for (const l of lines) {
    l.anchor.set(0, 0); // ink centres its text
    l.position.set(-room / 2, y);
    c.addChild(l);
    y += l.height + GAP;
  }
  sign.anchor.set(1, 0);
  sign.position.set(room / 2, y + 6);
  c.addChild(sign);
  return section(c, h + 24);
}
