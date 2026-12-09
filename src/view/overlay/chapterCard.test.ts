// The chapter card (chapterCard.ts): which enemies each chapter brings in, and what the card says.
import '../layout/measure';
import { Container, Text } from 'pixi.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { t, type TextKey } from '../../i18n';
import { chapterInfo, CHAPTERS } from '../../sim/chapters';
import { englishPage } from '../../game/testWorld';
import { CARD_W, chapterCard, chapterFoes } from './chapterCard';

beforeAll(englishPage);

const texts = (c: Container): string[] => {
  const out: string[] = [];
  const walk = (o: Container): void => {
    if (o instanceof Text) out.push(o.text);
    o.children.forEach(walk);
  };
  walk(c);
  return out;
};

describe('chapterFoes', () => {
  it("brings in chapter 1's new kinds past the first battle's three, the boss last", () => {
    expect(chapterFoes(1)).toEqual(['flyer', 'winder', 'boss']);
  });

  it("brings in each later chapter's new kind and boss", () => {
    expect([2, 3, 4, 5].map(chapterFoes)).toEqual([['mole', 'clock'], ['shield', 'tripod'], ['mortar', 'anvil'], ['egg', 'mite', 'gear']]);
  });
});

describe('chapterCard', () => {
  it.each(CHAPTERS.map((_, i) => i + 1))('chapter %i: its title, its line, the new enemies by name and the skip', (ch) => {
    const id = chapterInfo(ch).id;
    const { c, w, h } = chapterCard(ch);
    expect(w).toBe(CARD_W);
    const words = texts(c).map((s) => s.replace(/\s+/g, ' '));
    expect(words).toContain(t('chapter.title', { n: ch, name: t(`chapter.name.${id}` as TextKey) }));
    expect(words.join(' ')).toContain(t(`story.card.line.${id}` as TextKey));
    for (const kind of chapterFoes(ch)) expect(words).toContain(t(`enemy.${kind}`));
    expect(words).toContain(t('story.card.foes'));
    expect(words).toContain(t('story.card.skip'));
    // all of it inside the room showCard gives it: the frame's edge and the plate over the top
    const b = c.getLocalBounds();
    expect(b.height).toBeLessThanOrEqual(h + 120);
    expect(b.width).toBeLessThanOrEqual(w + 40);
  });
});
