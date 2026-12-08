// The card at the start of a chapter's first battle (game/storyBeats.ts, docs/world.md): the
// chapter's name on a brass plate, one line on where the clockwork army is now, the enemies the
// chapter brings in, each with its picture and name, and that a tap skips it.

import { Container, Graphics, type Text } from 'pixi.js';
import { t, type TextKey } from '../../i18n';
import { chapterInfo, chapterStages } from '../../sim/chapters';
import { ENEMY_KINDS, isBoss, type EnemyKind } from '../../sim/types';
import { FIRST_STAGE } from '../../sim/waves';
import { bossTag, enemySprite, fit, ink, inkWrapped, lightPanel, P, plate } from '../kit';

/** The card's width; its height follows the line's. */
export const CARD_W = 900;
const ART = 180;

/** The enemies a chapter brings in: the kinds whose first stage is in it (the three of stage 1 are
 *  met in the first battle, so only its boss counts there), in the order they come, the boss last. */
export function chapterFoes(chapter: number): EnemyKind[] {
  const [lo, hi] = chapterStages(chapter);
  return ENEMY_KINDS.filter((k) => (isBoss(k) || FIRST_STAGE[k] > 1) && FIRST_STAGE[k] >= lo && FIRST_STAGE[k] <= hi).sort(
    (a, b) => Number(isBoss(a)) - Number(isBoss(b)) || FIRST_STAGE[a] - FIRST_STAGE[b],
  );
}

/** The line wrapped to as few lines as at `width`, but as narrow as that allows, so the last
 *  line is not a lone word under a full one. */
function evenWrapped(text: string, width: number): Text {
  const wrap = (w: number) => inkWrapped(text, 40, w, { align: 'center', lineHeight: 54 });
  let best = wrap(width);
  const count = (l: Text) => l.text.split('\n').length;
  const lines = count(best);
  if (lines < 2) return best;
  for (let w = width - 20; w >= width / 2; w -= 20) {
    const next = wrap(w);
    if (count(next) > lines) {
      next.destroy();
      break;
    }
    best.destroy();
    best = next;
  }
  return best;
}

/** Chapter `chapter`'s card, centred on its origin, and its size. */
export function chapterCard(chapter: number): { c: Container; w: number; h: number } {
  const id = chapterInfo(chapter).id;
  const c = new Container();
  const room = CARD_W - 120;
  const line = evenWrapped(t(`story.card.line.${id}` as TextKey), room);
  line.anchor.set(0.5, 0);
  const foes = chapterFoes(chapter);
  // one enemy alone gets the whole width for its name
  const slot = foes.length > 1 ? Math.min(260, room / foes.length) : room;
  // plate 110, the line, a rule and the heading 90, the pictures with names 260, the skip 110
  // (clear of the panel's bottom lip)
  const h = 110 + line.height + 90 + ART + 80 + 110;
  const top = -h / 2;
  c.addChild(lightPanel(CARD_W, h));
  const head = plate(t('chapter.title', { n: chapter, name: t(`chapter.name.${id}` as TextKey) }), 54, 520, 'brass', CARD_W - 60);
  head.y = top + 20;
  line.y = top + 110;
  c.addChild(head, line);
  let y = line.y + line.height + 30;
  c.addChild(new Graphics().rect(-room / 2, y, room, 3).fill({ color: P.inkSoft, alpha: 0.5 }));
  const foesHead = ink(t('story.card.foes'), 34, { fill: P.inkSoft });
  foesHead.anchor.set(0.5);
  foesHead.y = y + 40;
  c.addChild(foesHead);
  y += 70;
  foes.forEach((kind, i) => {
    const x = (i - (foes.length - 1) / 2) * slot;
    const art = enemySprite(kind, ART, ART);
    art.position.set(x, y + ART / 2);
    c.addChild(art);
    if (isBoss(kind)) {
      const tag = bossTag(20);
      tag.position.set(x, y + ART - 14);
      c.addChild(tag);
    }
    const name = fit(ink(t(`enemy.${kind}`), 32), slot - 20);
    name.anchor.set(0.5);
    name.position.set(x, y + ART + 34);
    c.addChild(name);
  });
  const skip = fit(ink(t('story.card.skip'), 28, { fill: P.inkSoft }), room);
  skip.anchor.set(0.5);
  skip.y = h / 2 - 90;
  c.addChild(skip);
  return { c, w: CARD_W, h };
}
