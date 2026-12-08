// The room a portrait page leaves by the bar for the guide's line (guideDock.ts): every line the
// guide has, in the longest languages, at every tab of the bar, fits the strip dockRoom kept, so it
// never rises over the page. On a wide page the line shrinks rather than lie on the hand.
import '../layout/measure';
import type { Container } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { guideText } from '../../game/homeGuide';
import { loadLocale, setLocale, type Locale } from '../../i18n';
import { GUIDE_CHAPTERS, GUIDE_LATER } from '../../sim/guide';
import { fitMenu, type MenuFit } from '../viewport';
import { dockCard, dockRoom } from './guideDock';
import { handAt, type Box } from './guideMark';
import { boxIn } from './hintPlace';
import { NAV, RAIL } from './nav';
import { pointer } from './pointer';

const STEPS = [...GUIDE_CHAPTERS.flat(), ...GUIDE_LATER];

/** The hand on `r` from its usual side, as guideMark draws it, measured. */
function handOn(r: Box, side: 'above' | 'right'): Box {
  const at = handAt(r, side);
  const p = pointer(at.x, at.y, at.rotation, 0.8);
  const b = p.getBounds();
  p.destroy({ children: true });
  return { x: b.x, y: b.y, w: b.width, h: b.height };
}

/** The line's card, drawn at `r` with `room`, in page units. */
function cardAt(r: Box, hand: Box, text: string, fit: MenuFit, room: number): Box {
  const root = dockCard(r, hand, text, fit, () => {}, room) as Container;
  const box = boxIn(root, root.getChildByLabel('guideCard', true)!);
  root.destroy({ children: true });
  return box;
}

describe('the docked line', () => {
  it('fits the strip kept over a portrait bar, at every tab, in every guide line', async () => {
    const bad: string[] = [];
    for (const lang of ['en', 'de', 'ru', 'fr'] as Locale[]) {
      await loadLocale(lang);
      setLocale(lang);
      for (const [width, height] of [[360, 640], [390, 844], [768, 1024]]) {
        const fit = fitMenu(width, height);
        for (const step of STEPS) {
          const text = guideText(step, 12);
          if (!text) continue;
          const room = dockRoom(text, fit);
          const top = fit.h - NAV - room;
          for (let i = 0; i < 5; i++) {
            const r = { x: (i * fit.w) / 5, y: fit.h - NAV, w: fit.w / 5, h: NAV };
            const card = cardAt(r, handOn(r, 'above'), text, fit, room);
            if (card.y < top - 1) bad.push(`${lang} ${width}x${height} ${step} tab ${i}: card top ${Math.round(card.y)} over strip ${Math.round(top)}`);
          }
        }
      }
    }
    setLocale('en');
    expect(bad).toEqual([]);
  });

  it('shrinks the line rather than lay it over the hand, wherever the rail’s tab is', async () => {
    await loadLocale('de');
    setLocale('de');
    const fit = fitMenu(1920, 1080);
    const bad: string[] = [];
    for (const step of STEPS) {
      const text = guideText(step, 12);
      if (!text) continue;
      // a tab of the rail from near the top to near the foot: half way down, little room either side
      for (let y = 200; y < 1000; y += 20) {
        const r = { x: 0, y, w: RAIL, h: 150 };
        const hand = handOn(r, 'right');
        const card = cardAt(r, hand, text, fit, dockRoom(text, fit));
        if (Math.min(card.y + card.h, hand.y + hand.h) - Math.max(card.y, hand.y) > 1) bad.push(`${step} at ${y}`);
      }
    }
    setLocale('en');
    expect(bad).toEqual([]);
  });
});
