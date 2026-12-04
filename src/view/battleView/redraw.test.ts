// the call to tap measures its words
import '../layout/measure';
import { Container, Graphics } from 'pixi.js';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Battle } from '../../sim/battle';
import { BALANCE } from '../../sim/types';
import { SpriteLayer } from '../art';
import { fakeArt } from '../fakeArt';
import { turnView } from '../landView';
import { CommanderFloor } from './cmdFloor';
import { CommanderArt } from './commander';
import { DrawnFrom, bit } from './redraw';
import { WallTube } from './wallTube';

/** How many times `g` is drawn again while `run` runs. */
function rebuilds(g: Graphics, run: () => void): number {
  let n = 0;
  const count = () => n++;
  g.context.on('update', count);
  run();
  g.context.off('update', count);
  return n;
}

afterEach(() => turnView(new Container(), false));

describe('what a drawing was made from', () => {
  it('says changed on the first values, on a different one, and after forgetting', () => {
    const d = new DrawnFrom();
    expect(d.changed(1, 2)).toBe(true);
    expect(d.changed(1, 2)).toBe(false);
    expect(d.changed(1, 3)).toBe(true);
    d.forget();
    expect(d.changed(1, 3)).toBe(true);
    expect([bit(true), bit(false)]).toEqual([1, 0]);
  });
});

describe('the wall tube', () => {
  it('is drawn again only when the wall’s health or the star mark changes', () => {
    const t = new WallTube();
    t.show(0.8, false);
    const plain = t.context.instructions.length;
    expect(rebuilds(t, () => t.show(0.8, false))).toBe(0);
    expect(rebuilds(t, () => t.show(0.5, false))).toBeGreaterThan(0);
    t.show(0.5, true);
    expect(t.context.instructions.length).toBeGreaterThan(plain);
  });
});

describe('the commander’s floor', () => {
  it('draws its circle and shadow once where it stands, and pulses the glow only while charged', () => {
    const f = new CommanderFloor();
    f.ground(500, 1500, true, 180);
    expect([f.circle.context.instructions.length > 0, f.shadow.context.instructions.length]).toEqual([true, 1]);
    expect(rebuilds(f.circle, () => f.ground(500, 1500, true, 180))).toBe(0);
    f.ground(500, 1500, false, 180);
    expect(f.shadow.context.instructions.length).toBe(0);
    f.glowAt({ x: 500, y: 1400 }, 1);
    expect(f.glow.context.instructions.length).toBe(1);
    f.glowAt(null, 2);
    expect(f.glow.context.instructions.length).toBe(0);
    expect(rebuilds(f.glow, () => f.glowAt(null, 3))).toBe(0);
  });
});

describe('the marks over the commander', () => {
  beforeAll(fakeArt);

  const battle = (charge: number, left = 2) =>
    ({ charge, paused: false, nextCast: 'bomb', chargedFor: 0, enemies: [], wallFront: () => 0, freeSlots: () => [], summonsToNextCell: () => left }) as unknown as Battle;

  const draw = (c: CommanderArt, over: Graphics, b: Battle, t: number) => {
    const art = new SpriteLayer();
    art.begin();
    c.draw(over, art, b, 0.016, t);
    art.end();
  };

  it('are drawn again when the charge or the count changes, and every frame once charged', () => {
    const c = new CommanderArt();
    const over = new Graphics();
    draw(c, over, battle(3), 1);
    const drawn = over.context.instructions.length;
    expect(drawn).toBeGreaterThan(0);
    expect(rebuilds(over, () => draw(c, over, battle(3), 2))).toBe(0);
    expect(over.context.instructions.length).toBe(drawn);
    expect(rebuilds(over, () => draw(c, over, battle(4), 3))).toBeGreaterThan(0);
    expect(rebuilds(over, () => draw(c, over, battle(4, 1), 4))).toBeGreaterThan(0);
    const full = BALANCE.commander.charge;
    draw(c, over, battle(full), 5);
    expect(rebuilds(over, () => draw(c, over, battle(full), 6))).toBeGreaterThan(0);
  });
});
