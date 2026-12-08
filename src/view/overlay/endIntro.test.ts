// Merrick's note on the first battle's result (endIntro.ts).
import '../layout/measure';
import { Container, Text } from 'pixi.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import { englishPage } from '../../game/testWorld';
import { introNote } from './endIntro';

beforeAll(englishPage);

// a wrapped line breaks with a newline
const texts = (c: Container) => c.children.filter((o): o is Text => o instanceof Text).map((o) => o.text.replace(/\n/g, ' '));

describe('introNote', () => {
  it('says his three lines and signs them, all inside the note', () => {
    const s = introNote(800);
    const c = s.c.children[0] as Container;
    expect(texts(c)).toEqual([t('story.intro.a'), t('story.intro.b'), t('story.intro.c'), t('story.intro.sign')]);
    // every line inside the tile, its edge stroke aside
    for (const o of c.children.filter((k) => k instanceof Text)) {
      const b = o.getBounds();
      expect(b.x).toBeGreaterThanOrEqual(-400);
      expect(b.x + b.width).toBeLessThanOrEqual(400);
    }
    expect(s.h).toBeGreaterThan(c.getLocalBounds().height);
  });

  it('grows taller on a narrower board', () => {
    expect(introNote(500).h).toBeGreaterThan(introNote(1000).h);
  });
});
