// The Hud's rarer paths: a boss card drawn over the last one, and the pointer at a pair on
// a field turned on its side and with the painted glove (boardNudge.ts). Its own file: fakeArt is global.
import './layout/measure';
import { Container, Sprite, type Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { Battle } from '../sim/battle';
import { endlessSetup } from '../sim/endless';
import { battleSetup, newMeta } from '../sim/meta';
import { BALANCE, HERO_KINDS, type BattleEvent } from '../sim/types';
import { endlessBoss } from '../sim/waves';
import { t } from '../i18n';
import { fakeArt } from './fakeArt';
import { Hud } from './Hud';
import type { HudButton } from './hudButton';
import { IDLE_AFTER } from './nextMove';

function hud(b: Battle) {
  const h = new Hud(() => {}, () => {}, () => {});
  h.attach(b);
  return h;
}

/** A full grid with a pair to fuse in its first two open cells, and gold for a summon. */
function fullWithPair(b: Battle): void {
  const open = b.slots.map((_, i) => i).filter((i) => b.isOpen(i));
  open.forEach((slot, i) => {
    const kind = i < 2 ? HERO_KINDS[0] : HERO_KINDS[i % HERO_KINDS.length];
    const star = i < 2 ? 1 : 2 + Math.floor(i / HERO_KINDS.length);
    b.slots[slot] = { id: 100 + i, kind, star, slot, cooldown: 0 } as Battle['slots'][number];
  });
  b.gold = b.summonCost() * 10;
}

describe('the boss card', () => {
  it('draws afresh for the next endless visitor, clearing the last one', () => {
    const count = BALANCE.waves.count;
    const every = BALANCE.endless.bossEvery;
    const h = hud(new Battle(1, endlessSetup(newMeta())));
    const card = h['news'].bossCard;
    h.react([{ type: 'wave', wave: count + every, boss: true } as BattleEvent]);
    const first = card.children[0];
    h.react([{ type: 'wave', wave: count + every * 2, boss: true } as BattleEvent]);
    expect(endlessBoss(count + every * 2)).not.toBe(endlessBoss(count + every));
    expect(first.destroyed).toBe(true);
    expect(card.children.length).toBeGreaterThan(3);
  });
});

describe('the pointer at a pair', () => {
  it('rings the cells where they lie on a field turned on its side', () => {
    const upright = hud(new Battle(1, battleSetup(newMeta(), 1)));
    fullWithPair(upright['battle']!);
    upright.update(2.1);
    const turned = hud(new Battle(1, battleSetup(newMeta(), 1)));
    const field = new Container();
    field.rotation = Math.PI / 2;
    field.position.set(1000, 0);
    turned.field = field;
    turned.place(700);
    fullWithPair(turned['battle']!);
    turned.update(2.1);
    const rings = (h: Hud) => h.guide.rings.bounds;
    expect(turned.guide.hand.visible).toBe(true);
    expect(rings(turned).width).not.toBeCloseTo(rings(upright).width);
  });

  it('fades the hand out at the end of each drag, and wears the painted glove once it is in', async () => {
    const h = hud(new Battle(1, battleSetup(newMeta(), 1)));
    fullWithPair(h['battle']!);
    const hand = h.guide.hand;
    h.update(2.1);
    expect(hand.children[0]).not.toBeInstanceOf(Sprite);
    h.update(1.4);
    expect(hand.alpha).toBeGreaterThan(0);
    expect(hand.alpha).toBeLessThan(1);
    await fakeArt();
    h.update(0.1);
    const glove = hand.children[0];
    expect(glove).toBeInstanceOf(Sprite);
    h.update(0.1);
    expect(hand.children[0]).toBe(glove);
  });
});

describe('the pointer at a pair for a veteran', () => {
  it('comes by itself after 5 s rather than 2, and takes the hand from the commander meanwhile', () => {
    const h = hud(new Battle(1, battleSetup(newMeta(), 1)));
    h.veteran = true;
    h.hint = false;
    fullWithPair(h['battle']!);
    const arc = h.guide.arc;
    h.update(2.1);
    expect(arc.visible).toBe(false);
    expect(h.guide.handOff.board).toBe(false);
    h.update(3);
    expect(arc.visible).toBe(true);
    expect(h.guide.handOff.board).toBe(true);
    expect((h['hintBox'] as Container).visible).toBe(false);
    h['battle']!.gold = 0;
    h.update(0.01);
    expect(h.guide.handOff.board).toBe(false);
  });
});

describe('召唤 pulsing again after the tutorial', () => {
  const scale = (h: Hud) => (h['summonButton'] as Container).scale.x;
  /** A battle with gold for a summon and cells free, its clock at `secs` idle. */
  function idle(secs: number, over: Partial<Hud> = {}) {
    const h = hud(new Battle(1, battleSetup(newMeta(), 1)));
    Object.assign(h, over);
    h['battle']!.gold = h['battle']!.summonCost() * 3;
    h.update(secs);
    h.update(0.3);
    return h;
  }

  it('swells once a player could summon for IDLE_AFTER and has not', () => {
    expect(scale(idle(IDLE_AFTER - 0.5))).toBe(1);
    expect(scale(idle(IDLE_AFTER))).toBeGreaterThan(1);
  });

  it('starts the wait over at each summon', () => {
    const h = idle(IDLE_AFTER);
    const b = h['battle']!;
    b.summon();
    h.update(0.3);
    expect(scale(h)).toBe(1);
    h.update(IDLE_AFTER - 0.5);
    expect(scale(h)).toBe(1);
  });

  it('swells for a veteran too, and stays still with hints off, during the tutorial and with no gold for a summon', () => {
    expect(scale(idle(IDLE_AFTER, { veteran: true }))).toBeGreaterThan(1);
    expect(scale(idle(IDLE_AFTER, { hints: false }))).toBe(1);
    expect(scale(idle(IDLE_AFTER, { nudge: false }))).toBe(1);
    const h = hud(new Battle(1, battleSetup(newMeta(), 1)));
    h['battle']!.gold = 0;
    h.update(IDLE_AFTER);
    h.update(0.3);
    expect(scale(h)).toBe(1);
  });
});

describe('the hand on 召唤 after the tutorial', () => {
  const hand = (h: Hud) => h.guide.hand;
  function idle(secs: number, over: Partial<Hud> = {}) {
    const h = hud(new Battle(1, battleSetup(newMeta(), 1)));
    Object.assign(h, over);
    h['battle']!.gold = h['battle']!.summonCost() * 3;
    h.update(secs);
    h.update(0.3);
    return h;
  }

  it('taps the button alone, with no rings, arc or merge hint, once a player idles IDLE_AFTER', () => {
    expect(hand(idle(IDLE_AFTER - 0.5)).visible).toBe(false);
    const h = idle(IDLE_AFTER);
    const button = h['summonButton'] as Container;
    expect(hand(h).visible).toBe(true);
    expect(h.guide.rings.visible).toBe(false);
    expect(h.guide.arc.visible).toBe(false);
    expect(h['hintBox'].words.text).not.toBe(t('full.hint'));
    const tap = (button as HudButton).tapPoint;
    expect(Math.hypot(hand(h).x - tap.x, hand(h).y - tap.y)).toBeLessThanOrEqual(26);
    // on the coin beside the price, left and below the middle: the caption stays to read
    expect(tap.x).toBeLessThan(button.x);
    expect(tap.y).toBeGreaterThan(button.y);
    expect(h.children.indexOf(hand(h))).toBeGreaterThan(h.children.indexOf(button));
  });

  it('goes at a summon and stays away with hints off or during the tutorial, not for a veteran', () => {
    const h = idle(IDLE_AFTER);
    h['battle']!.summon();
    h.update(0.3);
    expect(hand(h).visible).toBe(false);
    expect(hand(idle(IDLE_AFTER, { veteran: true })).visible).toBe(true);
    expect(hand(idle(IDLE_AFTER, { hints: false })).visible).toBe(false);
    expect(hand(idle(IDLE_AFTER, { nudge: false })).visible).toBe(false);
  });
});

describe('the idle hand picks the next move', () => {
  const hand = (h: Hud) => h.guide.hand;
  const scale = (h: Hud) => (h['summonButton'] as Container).scale.x;
  /** A pair of the first hero kind in the first two open cells, the rest of the grid free. */
  function pairOnly(b: Battle): void {
    const [a, c] = b.slots.map((_, i) => i).filter((i) => b.isOpen(i));
    for (const [n, slot] of [a, c].entries())
      b.slots[slot] = { id: 100 + n, kind: HERO_KINDS[0], star: 1, slot, cooldown: 0 } as Battle['slots'][number];
  }

  it('drags between a pair on a grid with room, with the opening words rather than "no room left"', () => {
    const b = new Battle(1, battleSetup(newMeta(), 1));
    pairOnly(b);
    b.gold = b.summonCost() * 3;
    const h = hud(b);
    h.update(IDLE_AFTER);
    h.update(0.3);
    expect(h.guide.arc.visible).toBe(true);
    expect(h['hintBox'].words.text).toBe(t('hint'));
    expect(scale(h)).toBe(1);
  });

  it('taps 强化 once there is gold for it and no pair, and starts over when the player acts', () => {
    const h = hud(new Battle(1, battleSetup(newMeta(), 1)));
    const b = h['battle']!;
    b.gold = b.upgradeCost();
    h.update(IDLE_AFTER);
    h.update(0.3);
    const button = h['upgradeButton'] as Container;
    expect(hand(h).visible).toBe(true);
    expect(h.guide.arc.visible).toBe(false);
    const tap = (button as HudButton).tapPoint;
    expect(Math.hypot(hand(h).x - tap.x, hand(h).y - tap.y)).toBeLessThanOrEqual(26);
    b.summon();
    h.update(0.3);
    expect(hand(h).visible).toBe(false);
  });
});

describe('the hand in the first battles', () => {
  it('points at 召唤 well before the idle hand would, and draws the bar toward 强化', () => {
    const h = hud(new Battle(1, battleSetup(newMeta(), 1)));
    h.offerSpeed(false, true);
    h.update(0);
    h.update(0.7);
    expect(h.guide.hand.visible).toBe(true);
    expect((h['upgradeFill'] as Graphics).context.instructions.length).toBeGreaterThan(0);
    h.offerSpeed(false);
    h.update(0.1);
    expect((h['upgradeFill'] as Graphics).context.instructions).toHaveLength(0);
  });
});
