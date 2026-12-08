// A skill card's picture (skillCard.ts cardIcon): the drawn medal or the potions it belongs to
// until the art is in, then its painted icon; and its rarity frame.
import '../layout/measure';
import { Sprite } from 'pixi.js';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { englishPage } from '../../game/testWorld';
import { fakeArt } from '../fakeArt';
import { cardIcon, ICON_SIZE } from './skillCard';

afterAll(() => vi.unstubAllGlobals());

const sprites = (id: Parameters<typeof cardIcon>[0], hero?: Parameters<typeof cardIcon>[1], other?: Parameters<typeof cardIcon>[2]) =>
  cardIcon(id, hero, other)!.children.filter((c): c is Sprite => c instanceof Sprite);

describe('a skill card picture', () => {
  it('is a drawn medal without art, and nothing for a skill with no drawing', () => {
    const drawn = cardIcon('allDamage')!;
    expect(drawn.children.length).toBe(2);
    expect(drawn.children.some((c) => c instanceof Sprite)).toBe(false);
    expect(cardIcon('crit')).toBeNull();
    expect(cardIcon('arcanePower', 'arcane')!.children).toHaveLength(0);
  });

  it('shows the painted icon once the art is in, for every card, the hero ones and recipes too', async () => {
    await fakeArt();
    for (const [id, hero, other] of [['crit'], ['arcanePower', 'arcane'], ['fireArcane', 'fire', 'arcane']] as const) {
      const [icon, ...rest] = sprites(id, hero, other);
      expect(rest).toHaveLength(0);
      expect([icon.scale.x, icon.x, icon.y]).toEqual([ICON_SIZE, 0, 0]);
    }
  });
});

describe('a skill card frame', () => {
  it('is coloured by rarity: white common, blue rare, purple epic, gold recipe', async () => {
    await englishPage();
    const { RARITY_COLORS, skillCard } = await import('./skillCard');
    const rim = (id: Parameters<typeof skillCard>[0]) => skillCard(id, 0).children.find((c) => c.label.startsWith('rarity_'))?.label;
    expect([rim('allDamage'), rim('crit'), rim('fireChain'), rim('fireArcane')]).toEqual(['rarity_common', 'rarity_rare', 'rarity_epic', 'rarity_legend']);
    expect(new Set(Object.values(RARITY_COLORS)).size).toBe(4);
  });
});
