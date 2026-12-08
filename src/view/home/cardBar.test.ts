// A potion's cards on its card and panel (cardBar.ts) and the buy button held back by missing cards.
import '../layout/measure';
import { Container, FederatedPointerEvent } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import { texts } from '../../game/testWorld';
import { cardsFor } from '../../sim/cards';
import { fillPrice } from '../../sim/chests';
import { newMeta } from '../../sim/meta';
import { HERO_KINDS } from '../../sim/types';
import { PillButton } from '../kit';
import { cardBar, fillButton, rarityRing } from './cardBar';
import { heroPanel } from './heroPanel';
import { loggedActions, PHONE } from './homeTestBits';
import { pricedBuy } from './shared';

const tap = (b: Container) => b.emit('pointertap', { stopPropagation: () => {} } as unknown as FederatedPointerEvent);

describe('the cards bar', () => {
  it('shows the cards held over those the next level needs', () => {
    const m = newMeta();
    m.heroes.fire = 3;
    m.cards.pile.fire = 2;
    const bar = cardBar(m, 'fire', 300)!;
    expect(bar.label).toBe('cards_fire');
    expect(texts(bar)).toContain(`2/${cardsFor('fire', 3)}`);
  });

  it('is gone at the top level', () => {
    const m = newMeta();
    m.heroes.fire = 40;
    expect(cardBar(m, 'fire', 300)).toBeNull();
  });

  it('rings every potion but the common ones in its rarity colour', () => {
    expect(rarityRing('fire', 300, 400)).toBeNull();
    expect(rarityRing('poison', 300, 400)).not.toBeNull();
    expect(rarityRing('vine', 300, 400)).not.toBeNull();
  });
});

describe('the shards fill button', () => {
  it('is off while the shards fall short and taps through once they do not', () => {
    const m = newMeta();
    let tapped = 0;
    m.cards.shards = 3;
    expect(fillButton(m, 4, 300, () => tapped++)['enabled']).toBe(false);
    const b = fillButton(m, 3, 300, () => tapped++);
    expect(b['enabled']).toBe(true);
    expect(texts(b)).toContain(t('cards.fill', { n: 3 }));
    tap(b);
    expect(tapped).toBe(1);
  });
});

describe('a buy button short of cards', () => {
  it('is off and says so when tapped', () => {
    const m = newMeta();
    m.crystals = 10_000;
    const b = pricedBuy(new PillButton('buy', 300, 90, 'green', () => {}), m, 10, 2);
    expect(b['enabled']).toBe(false);
    const page = new Container();
    page.addChild(b);
    tap(b);
    expect(texts(page)).toContain(t('cards.short'));
  });

  it('stays on with the cards there', () => {
    const m = newMeta();
    m.crystals = 10_000;
    expect(pricedBuy(new PillButton('buy', 300, 90, 'green', () => {}), m, 10, 0)['enabled']).toBe(true);
  });
});

describe('the potion panel', () => {
  it('shows the cards bar, and the fill button only while cards are missing', () => {
    const m = newMeta();
    m.unlocked = [...HERO_KINDS];
    m.heroes.fire = 2;
    m.cards.pile.fire = 0;
    m.cards.shards = 100;
    expect(fillPrice(m, 'fire')).toBeGreaterThan(0);
    const { act, calls } = loggedActions();
    const panel = heroPanel(m, act, 'fire', PHONE);
    expect(panel.getChildByLabel('cards_fire', true)).not.toBeNull();
    const fill = panel.getChildByLabel('cards_fill', true) as PillButton;
    expect(fill['enabled']).toBe(true);
    tap(fill);
    expect(calls.map((c) => c[0])).toEqual(['fillCards', 'panel']);
    m.cards.pile.fire = cardsFor('fire', 2);
    expect(heroPanel(m, act, 'fire', PHONE).getChildByLabel('cards_fill', true)).toBeNull();
  });
});
