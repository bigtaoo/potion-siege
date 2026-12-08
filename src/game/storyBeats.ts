// The story's beats in the flow (docs/world.md): Merrick's lines on the first battle's result,
// and a chapter's card at the start of its first battle, once each. Nothing shows before or in the
// first battle's opening, so a new player's first minute stays as it was: chapter 1's card comes on
// battle 2. The words are in i18n/story/, the card in view/overlay/chapterCard.ts.

import type { Game } from '../app';
import type { Battle } from '../sim/battle';
import { chapterOf } from '../sim/chapters';
import { CHAPTER_CARDS } from '../sim/guide';
import { flag } from '../sim/remote';
import { chapterCard } from '../view/overlay/chapterCard';
import { guideMarked } from './homeGuide';
import type { RunCause } from './runSession';

/** How long a chapter card stays up untouched. */
export const CARD_SECS = 3;

/** Whether the result up is the first battle's, which carries Merrick's lines. */
export function storyOnResult(g: Game): boolean {
  return flag('storyIntro') && g.save.runs === 1 && !g.autoplay && !g.session.challenge && !g.session.endless;
}

/** The chapter card for battle `b` just set up, when it opens a chapter the save has not seen
 *  the card of: a campaign battle the player started, past the first, on a normal stage. It holds
 *  the battle until a tap or CARD_SECS, then marks the card done (left to run out) or skipped. */
export function chapterIntro(g: Game, cause: RunCause | null, b: Battle): void {
  if (!flag('chapterCards') || (cause !== 'again' && cause !== 'next') || g.autoplay || b.setup.hard || !g.save.tutorial || g.save.runs < 1) return;
  const chapter = chapterOf(b.setup.stage);
  const id = CHAPTER_CARDS[chapter - 1];
  if (!id || g.save.guide.includes(id)) return;
  g.flow.go('card');
  g.overlay.showCard(() => chapterCard(chapter), CARD_SECS, (tapped) => {
    if (g.flow.is('card')) g.flow.go('battle');
    guideMarked(g, id, tapped ? 'skipped' : 'done');
  });
}
