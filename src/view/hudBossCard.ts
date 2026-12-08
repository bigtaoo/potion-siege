// The card a boss's first wave shows under the BOSS WAVE banner: its picture with the boss tag on
// the left; on the right what is new, its name, its trait and what it is weak to.

import type { Container } from 'pixi.js';
import { t } from '../i18n';
import type { BossKind } from '../sim/types';
import { bossTag, enemySprite, fit, ink, LIGHT, lightTile, P } from './kit';

const W = 900;
const LINE = 62;

/** Fills `c` (emptied first) with the card for `kind`, weak to `weak`, centred on c's origin. */
export function bossCard(c: Container, kind: BossKind, weak: string): void {
  c.removeChildren().forEach((o) => o.destroy({ children: true }));
  const tx = -W / 2 + 250;
  const room = W / 2 - 30 - tx;
  const lines = [fit(ink(t('bossNew'), 34, { fill: LIGHT.edge }), room), fit(ink(t(`enemy.${kind}`), 52), room)];
  // what it says as it comes in (i18n/story/)
  lines.push(fit(ink(t(`story.boss.${kind}`), 32, { fill: P.inkSoft, fontStyle: 'italic' }), room));
  if (kind !== 'boss') lines.push(fit(ink(t(`codex.trait.${kind}`), 34), room));
  lines.push(fit(ink(t('bossWeak', { weak }), 34, { fill: P.redInk }), room));
  const h = 64 + (lines.length - 1) * LINE;
  const art = enemySprite(kind, 200, Math.min(220, h - 30));
  art.position.set(-W / 2 + 130, 0);
  const tag = bossTag(22);
  tag.position.set(-W / 2 + 130, h / 2 - 26);
  c.addChild(lightTile(W, h, 28), art, tag);
  lines.forEach((l, i) => {
    l.anchor.set(0, 0.5);
    l.position.set(tx, -h / 2 + 36 + i * LINE);
    c.addChild(l);
  });
}
