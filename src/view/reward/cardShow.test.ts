// The opening of a row of card chests (cardShow.ts): one show for all of them, the rarest cards
// first, its sounds on the beats, inside SHOW_MAX.
import '../layout/measure';
import { describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import { texts } from '../../game/testWorld';
import type { ChestOpen } from '../../sim/chests';
import { HERO_KINDS, type HeroKind } from '../../sim/types';
import { CardShow, CHEST_LOOK, haulOf } from './cardShow';
import { CHEST, chestParts } from './chestArt';
import { SHOW_MAX, type RewardCue } from './show';

const none = (): Record<HeroKind, number> => Object.fromEntries(HERO_KINDS.map((k) => [k, 0])) as Record<HeroKind, number>;

function opened(id: ChestOpen['id'], cards: Partial<Record<HeroKind, number>>, burst: Partial<Record<HeroKind, number>> = {}, shards = 0): ChestOpen {
  return { id, cards: { ...none(), ...cards }, burst: { ...none(), ...burst }, shards, pity: null };
}

function playOut(s: CardShow): RewardCue[] {
  const out: RewardCue[] = [];
  s.sound = (c) => out.push(c);
  for (let i = 0; i < 200 && !s.done; i++) s.update(1 / 30);
  return out;
}

describe('the card chests art', () => {
  it('builds the pouch, silver and gold chests', () => {
    for (const id of ['pouch', 'silver', 'gold'] as const) {
      const c = chestParts(CHEST_LOOK[id]);
      expect(c.root.children).toContain(c.body);
      expect(c.root.getLocalBounds().width).toBeGreaterThanOrEqual(CHEST.w);
    }
    expect(CHEST_LOOK.starter).toBe('free');
  });
});

describe('a haul of chests', () => {
  it('names the biggest chest, adds each potion up with its burst cards, rarest first', () => {
    const h = haulOf([opened('pouch', { fire: 2 }), opened('silver', { fire: 5, poison: 3, vine: 1 }, { fire: 1 }, 4)]);
    expect(h.id).toBe('silver');
    expect(h.cards).toEqual([
      { kind: 'vine', n: 1 },
      { kind: 'poison', n: 3 },
      { kind: 'fire', n: 8 },
    ]);
    expect(h.shards).toBe(4);
  });
});

describe('the card show', () => {
  it('takes the page, titles the chest and shows a card per potion and the shards', () => {
    const s = new CardShow(haulOf([opened('gold', { fire: 10, ice: 6, metal: 2 }, {}, 5)]), false);
    expect(s.blocking).toBe(true);
    expect(s.length).toBeLessThanOrEqual(SHOW_MAX);
    s.update(1.5);
    const words = texts(s);
    expect(words).toEqual(expect.arrayContaining([t('cards.chest.gold'), t('cards.gotShards', { n: 5 }), '×10', '×6', '×2']));
    expect(['card_metal', 'card_fire', 'card_ice'].every((l) => s.getChildByLabel(l, true))).toBe(true);
  });

  it('shakes, opens and sounds a rare find for an epic card', () => {
    const s = new CardShow(haulOf([opened('wood', { light: 1, fire: 7 })]), false);
    expect(playOut(s)).toEqual(['chestShake', 'chestOpen', 'unlock']);
    expect(s.done).toBe(true);
    expect(s.visible).toBe(false);
  });

  it('counts plain cards, and only opens when calm', () => {
    expect(playOut(new CardShow(haulOf([opened('wood', { fire: 8 })]), false))).toEqual(['chestShake', 'chestOpen', 'count']);
    const calm = new CardShow(haulOf([opened('wood', { fire: 8 })]), true);
    expect(calm.length).toBeLessThanOrEqual(SHOW_MAX);
    expect(playOut(calm)).toEqual(['chestOpen']);
  });

  it('lays out on a wide page and ends at once on a skip', () => {
    const s = new CardShow(haulOf([opened('chapter', Object.fromEntries(HERO_KINDS.map((k) => [k, 11])))]), false);
    s.layout(1920, 1080);
    s.update(1.5);
    // the title and the last row of cards stay on the page
    const title = s.getChildByLabel('cardTitle', true)!.getBounds();
    const last = s.getChildByLabel('card_vine', true)!.getBounds();
    const low = Math.max(...HERO_KINDS.map((k) => s.getChildByLabel(`card_${k}`, true)!.getBounds()).map((b) => b.y + b.height));
    expect(title.y).toBeGreaterThanOrEqual(0);
    expect(last.y).toBeGreaterThan(title.y);
    expect(low).toBeLessThanOrEqual(1080);
    s.finish();
    expect(s.done).toBe(true);
  });
});
