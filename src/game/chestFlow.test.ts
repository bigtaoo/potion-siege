// The card chests as the player meets them (chestFlow.ts): the chests waiting open as one show
// coming home, the chests panel's daily ad chest, and the shards' fill on a potion's panel; the
// real game over a stand-in Pixi app and a host whose ads answer as each test scripts them.
import '../view/layout/measure';
import { beforeAll, describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { queueChest } from '../sim/cardSave';
import { gameDay } from '../sim/daily';
import { cardsShort } from '../sim/cards';
import { fillPrice } from '../sim/chests';
import type { MetaSave } from '../sim/meta';
import { HERO_KINDS } from '../sim/types';
import { CardShow } from '../view/reward/cardShow';
import { adChest, fillCards, openWaiting } from './chestFlow';
import { home } from './homeScreen';
import { englishPage, flush, veteran, world, type Host, type World } from './testWorld';

beforeAll(englishPage);

/** A veteran home on the battle tab, the login put away, `edit` applied to the save first. */
async function homeWith(edit: (m: MetaSave) => void = () => {}, setup?: (h: Host) => void): Promise<World> {
  const m = veteran();
  m.daily.lastClaim = gameDay(m, new Date());
  edit(m);
  const w = world(m, setup);
  w.game.homeUi.tab = 'battle';
  home(w.game);
  for (let i = 0; i < 5; i++) await flush();
  return w;
}

const pileSum = (m: MetaSave) => HERO_KINDS.reduce((a, k) => a + m.cards.pile[k], 0);
const playing = (w: World) => w.game['reward'].playing;

describe('the card chests', () => {
  it('opens every chest waiting as one show coming home, and keeps the cards in the save', async () => {
    const w = await homeWith((m) => {
      queueChest(m, 'pouch', 3);
      queueChest(m, 'wood');
    });
    const before = pileSum(veteran());
    expect(playing(w)).toBeInstanceOf(CardShow);
    expect((playing(w) as CardShow).haul.id).toBe('wood');
    const m = w.save();
    expect(m.cards.pending).toEqual([]);
    expect(pileSum(m) + m.cards.shards).toBeGreaterThan(before);
    expect(m.cards.n).toBe(2);
  });

  it('leaves the chests for the next visit while a potion is revealed', async () => {
    const w = await homeWith((m) => {
      m.unlocked.push('poison');
      m.reveal = ['poison'];
      queueChest(m, 'wood');
    });
    expect(playing(w)).not.toBeInstanceOf(CardShow);
    expect(w.save().cards.pending).toHaveLength(1);
    w.game['reward'].skip();
    expect(openWaiting(w.game)).toBe(true);
    expect(playing(w)).toBeInstanceOf(CardShow);
  });

  it('plays nothing with no chest waiting, or away from home', async () => {
    const w = await homeWith();
    expect(playing(w)).toBeNull();
    expect(openWaiting(w.game)).toBe(false);
    queueChest(w.game.save, 'wood');
    w.game.newBattle('again');
    expect(openWaiting(w.game)).toBe(false);
    expect(w.game.save.cards.pending).toHaveLength(1);
  });

  it("opens the ad's silver chest once watched, once a day, from the chests panel", async () => {
    const w = await homeWith(undefined, (h) => (h.answers = ['closed', 'watched']));
    home(w.game, 'chests');
    await adChest(w.game);
    expect(w.save().cards.adDay).toBe('');
    expect(playing(w)).toBeNull();
    expect(w.game.homeUi.panel).toBe('chests');
    await adChest(w.game);
    expect(w.save().cards.adDay).toBe(w.game.today());
    expect((playing(w) as CardShow).haul.id).toBe('silver');
    expect(w.game.homeUi.panel).toBe('chests');
    expect(w.events('ad_result')).toEqual([
      { placement: 'chest', ok: false },
      { placement: 'chest', ok: true },
    ]);
    // today's is opened: no more ads asked for
    await adChest(w.game);
    expect(w.host.rewardedCalls).toBe(2);
  });

  it('takes no taps while the ad plays, and an ad that broke opens nothing', async () => {
    const w = await homeWith(undefined, (h) => (h.answers = ['broke']));
    const ad = adChest(w.game);
    expect(w.game['menu'].interactiveChildren).toBe(false);
    await ad;
    expect(w.game['menu'].interactiveChildren).toBe(true);
    expect(w.save().cards.adDay).toBe('');
  });

  it("buys a potion's missing cards with shards from its panel, and says so", async () => {
    const w = await homeWith((m) => {
      m.cards.pile.fire = 0;
      m.cards.shards = 500;
    });
    home(w.game, 'fire');
    const price = fillPrice(w.game.save, 'fire');
    expect(price).toBeGreaterThan(0);
    fillCards(w.game, 'fire');
    const m = w.save();
    expect(m.cards.shards).toBe(500 - price);
    expect(cardsShort(m, 'fire')).toBe(0);
    expect(w.game.homeUi.panel).toBe('fire');
    expect(w.events('meta_buy')).toEqual([{ item: 'cards_fire', level: m.heroes.fire, crystals: m.crystals }]);
    // nothing to fill now: nothing bought
    fillCards(w.game, 'fire');
    expect(w.events('meta_buy')).toHaveLength(1);
  });

  it('wires the panel taps to the flow, fetched with the first one', async () => {
    const w = await homeWith((m) => {
      m.cards.pile.fire = 0;
      m.cards.shards = 500;
    });
    home(w.game, 'fire');
    const fill = w.stage.getChildByLabel('cards_fill', true)!;
    fill.emit('pointertap', { stopPropagation() {} } as never);
    for (let i = 0; i < 5; i++) await flush();
    expect(cardsShort(w.save(), 'fire')).toBe(0);
    expect(w.stage.getChildByLabel('cards_fill', true)).toBeNull();
    expect(t('cards.fill', { n: 1 })).not.toContain('undefined');
  });
});
