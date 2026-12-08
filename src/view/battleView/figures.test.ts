import { Container, Graphics, type Sprite } from 'pixi.js';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { BALANCE, type HeroKind } from '../../sim/types';
import { SpriteLayer } from '../art';
import { fakeArt } from '../fakeArt';
import { turnView } from '../landView';
import { PotionLayer } from '../potion';
import { drawCell, STILL, type FigureAnim } from './figures';
import { SHADOW, SHADOW_ALPHA } from './footShadow';
import { RAYS } from './ultRays';
import { TWINKLE, TWINKLE_TINT } from '../potionTwinkle';
import { COLORS } from '../ui';

const TOP = BALANCE.maxStar;

function cell() {
  const c = { under: new Graphics(), over: new Graphics(), art: new SpriteLayer(), potions: new PotionLayer() };
  const draw = (star: number, o: { x?: number; y?: number; size?: number; dim?: boolean; anim?: (i: number) => FigureAnim; kind?: HeroKind; time?: number; alpha?: number } = {}) => {
    c.art.begin();
    c.potions.begin();
    drawCell(o.time ?? 1, c.under.clear(), c.over.clear(), c.art, c.potions, o.kind ?? 'fire', star, o.x ?? 500, o.y ?? 1000, o.size ?? 1, o.alpha ?? 1, 0, o.dim, o.anim);
    c.art.end();
    c.potions.end();
  };
  const sprites = () => c.art.children.filter((s) => s.visible) as Sprite[];
  const shown = () => ({
    art: sprites().filter((s) => s.tint !== SHADOW && s.tint !== COLORS.gold && s.tint !== TWINKLE_TINT),
    twinkles: sprites().filter((s) => s.tint === TWINKLE_TINT),
    shadows: sprites().filter((s) => s.tint === SHADOW),
    rays: sprites().filter((s) => s.tint === COLORS.gold),
    potions: c.potions.children.filter((p) => p.visible),
  });
  return { ...c, draw, shown };
}

describe('the heroes of a cell', () => {
  it('stands in as shapes while there is no art', () => {
    const c = cell();
    c.draw(2);
    expect(c.over.bounds.width).toBeGreaterThan(0);
    expect(c.shown().potions.length).toBe(0);
    c.draw(TOP);
    expect(c.under.bounds.width).toBeGreaterThan(0);
    expect(c.shown().art.length).toBe(0);
  });

  describe('with the art', () => {
    beforeAll(fakeArt);
    afterEach(() => turnView(new Container(), false));

    it('shows one potion at levels 1-3, and one big hero at the top level', () => {
      const c = cell();
      for (let star = 1; star < TOP; star++) {
        c.draw(star);
        expect([c.shown().potions.length, c.shown().art.length]).toEqual([1, 0]);
      }
      c.draw(TOP);
      expect([c.shown().potions.length, c.shown().art.length]).toEqual([0, 1]);
    });

    it('leaves out a figure that is still fusing', () => {
      const c = cell();
      c.draw(3, { anim: () => ({ ...STILL, pop: -1 }) });
      expect(c.shown().potions.length).toBe(0);
      expect(c.under.bounds.width).toBe(0);
      c.draw(TOP, { anim: () => ({ ...STILL, pop: -0.1 }) });
      expect(c.shown().art.length).toBe(0);
      expect(c.under.bounds.width).toBe(0);
    });

    it('turns the big hero as it dives and spins, and greys it while dimmed', () => {
      const c = cell();
      c.draw(TOP, { anim: () => ({ ...STILL, tilt: 1, spin: 0.25 }) });
      expect(c.shown().art[0].rotation).toBeCloseTo(1.25);
      const bright = c.shown().art[0].tint;
      c.draw(TOP, { dim: true });
      expect(c.shown().art[0].rotation).toBe(0);
      expect(c.shown().art[0].tint).not.toBe(bright);
    });

    it('leans the big hero the way it throws', () => {
      const c = cell();
      c.draw(TOP, { anim: () => ({ ...STILL, since: 0, aim: 1 }) });
      expect(c.shown().art[0].rotation).toBeCloseTo(0.14);
      c.draw(TOP, { anim: () => ({ ...STILL, wind: 1, aim: -1 }) });
      expect(c.shown().art[0].rotation).toBeCloseTo(-0.14 * 0.4);
    });

    it('squashes the big hero as a merge lands in it, and grows it as it pops in', () => {
      const c = cell();
      c.draw(TOP);
      const still = c.shown().art[0].scale.clone();
      c.draw(TOP, { anim: () => ({ ...STILL, squash: 0.3 }) });
      const s = c.shown().art[0].scale;
      expect(s.x).toBeGreaterThan(still.x);
      expect(s.y).toBeLessThan(still.y);
      c.draw(TOP, { anim: () => ({ ...STILL, pop: 0 }) });
      expect(c.shown().art[0].scale.x).toBeLessThan(still.x);
    });

    it('puts the feet below the cell\'s middle on the screen, upright and on a field on its side', () => {
      const c = cell();
      c.draw(TOP, { size: 0.5 });
      expect(c.shown().art[0].position).toMatchObject({ x: 500, y: 1025 });
      turnView(new Container(), true);
      c.draw(TOP, { size: 0.5 });
      expect(c.shown().art[0].position).toMatchObject({ x: 525, y: 1000 });
    });

    it("stands the potion below the cell's middle on the screen, upright and on a field on its side", () => {
      const c = cell();
      c.draw(2, { kind: 'vine' });
      expect(c.shown().potions[0].position).toMatchObject({ x: 500, y: 1050 });
      turnView(new Container(), true);
      c.draw(2, { kind: 'vine' });
      expect(c.shown().potions[0].position).toMatchObject({ x: 550, y: 1000 });
    });

    it('stands the potion taller with each star, crowned at two and three', () => {
      const c = cell();
      const tall: number[] = [];
      const crowns: boolean[] = [];
      for (let star = 1; star < TOP; star++) {
        c.draw(star, { kind: 'vine' });
        const p = c.shown().potions[0] as Container;
        tall.push((p.children[2] as Container).getLocalBounds().height);
        crowns.push(p.children[7].visible);
      }
      expect(tall[1] / tall[0]).toBeGreaterThan(1.1);
      expect(tall[2] / tall[1]).toBeGreaterThan(1.1);
      expect(crowns).toEqual([false, true, true]);
    });

    it('glows round the potion from two stars, brighter at three, but not while dimmed', () => {
      const c = cell();
      const glow = () => c.under.context.instructions.filter((i) => i.action === 'fill').length;
      c.draw(1, { kind: 'vine' });
      expect(glow()).toBe(0);
      c.draw(2, { kind: 'vine' });
      const two = glow();
      expect(two).toBeGreaterThan(0);
      c.draw(3, { kind: 'vine' });
      expect(glow()).toBeGreaterThan(two);
      c.draw(3, { kind: 'vine', dim: true });
      expect(glow()).toBe(0);
    });

    it('lays a flat warm shadow down and right of each figure, under it and level on the screen', () => {
      const c = cell();
      c.draw(1, { kind: 'vine' });
      const [sh] = c.shown().shadows;
      const [p] = c.shown().potions;
      expect(sh.alpha).toBeCloseTo(SHADOW_ALPHA);
      expect(sh.height / sh.width).toBeCloseTo(0.22);
      expect(sh.x).toBeGreaterThan(p.x);
      expect(sh.y).toBeGreaterThan(p.y);
      expect(sh.rotation).toBe(0);
      c.draw(3);
      expect(c.shown().shadows.length).toBe(1);
      c.draw(TOP);
      expect(c.shown().shadows.length).toBe(1);
      turnView(new Container(), true);
      c.draw(1, { kind: 'vine' });
      expect(c.shown().shadows[0].rotation).toBeCloseTo(-Math.PI / 2);
    });

    it('turns a ring of gold rays slowly behind the big hero, over its aura', () => {
      const c = cell();
      c.draw(2);
      expect(c.shown().rays.length).toBe(0);
      c.draw(TOP);
      const [r] = c.shown().rays;
      const hero = c.shown().art[0];
      expect(c.art.children.indexOf(r)).toBeLessThan(c.art.children.indexOf(hero));
      expect(r.width).toBeCloseTo(2 * 64 * RAYS.reach);
      expect(r.alpha).toBeCloseTo(RAYS.alpha);
      expect(r.rotation).toBeCloseTo(RAYS.turn);
      c.draw(TOP, { anim: () => ({ ...STILL, pop: 0 }) });
      expect(c.shown().rays.length).toBe(0);
      // a dimmed one steps back without them
      c.draw(TOP, { dim: true });
      expect(c.shown().rays.length).toBe(0);
    });

    it('twinkles now and then on the big hero\'s glass, over it, but not on a dimmed, see-through or diving one, nor the clay pot', () => {
      const c = cell();
      const peak = TWINKLE.life / 2;
      c.draw(TOP);
      expect(c.shown().twinkles.length).toBe(0);
      c.draw(TOP, { time: peak });
      const [t] = c.shown().twinkles;
      expect(c.art.children.indexOf(t)).toBeGreaterThan(c.art.children.indexOf(c.shown().art[0]));
      expect(t.alpha).toBeCloseTo(TWINKLE.alpha);
      c.draw(TOP, { time: peak, dim: true });
      expect(c.shown().twinkles.length).toBe(0);
      c.draw(TOP, { time: peak, alpha: 0.35 });
      expect(c.shown().twinkles.length).toBe(0);
      c.draw(TOP, { time: peak, anim: () => ({ ...STILL, tilt: 1 }) });
      expect(c.shown().twinkles.length).toBe(0);
      c.draw(TOP, { time: peak, kind: 'vine' });
      expect(c.shown().twinkles.length).toBe(0);
    });
  });
});
