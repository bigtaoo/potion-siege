import { Container } from 'pixi.js';
import { afterEach, describe, expect, it } from 'vitest';
import { ticks, TICK_RATE } from '../sim/math/fixed';
import { BRAD_FULL } from '../sim/math/trig';
import { BALANCE, type Enemy, type EnemyKind } from '../sim/types';
import { SpriteLayer } from './art';
import { BASH_EVERY, bash, standPhase, stepPhase, strideRate, walk } from './enemyGait';
import { bossTell, type Look, poseEnemy, type Reaction } from './enemyPose';
import { turnView } from './landView';
import { blankTexture } from './potionKit';
import { ANVIL_RIG, PART as ANVIL } from './rig/anvil';
import { Rig } from './rig/rig';
import { rigWalk } from './rig/rigs';
import { ENEMY_ART } from './shapes';

const TEX = blankTexture(50, 100);
const R = 20;
const X = 400;
const Y = 600;
/** Where its feet stand on the ground, and how tall it is drawn, before any hop. */
const GROUND = Y + R * ENEMY_ART.feet;
const TALL = R * ENEMY_ART.height;
const SIZE = TALL / 100;

function enemy(kind: EnemyKind, over: Partial<Enemy> = {}): Enemy {
  return { id: 0, kind, x: X, y: Y, radius: R, atWall: false, freezeTime: 0, ...over } as Enemy;
}

/** Where poseEnemy stands `e`, as its own copy (it hands the same object back each call). */
function pose(e: Enemy, t = 0, react?: Reaction, look?: Look) {
  const layer = new SpriteLayer();
  layer.begin();
  return { ...poseEnemy(layer, TEX, e, t, react, look) };
}

/** A figure still half in the haze: drawn as its art in one piece even when its kind is rigged
 *  (riding the rig's root, so it does not jump as it comes clear). */
const HAZY: Look = { alpha: 0.5, tint: 0xffffff };

/** How far the anvil's head has sunk onto its spring (or risen off it), as what stands in for
 *  its rigged figure squashes with it: Rig.sag. */
function anvilSag(e: Enemy): number {
  const rig = new Rig(ANVIL_RIG, TEX);
  rigWalk('anvil', rig, e, 0);
  return rig.sag(ANVIL.head);
}

/** The time `kind`'s blow `c` of the way through, for id 0. */
const bashAt = (kind: EnemyKind, c: number): number => c * BASH_EVERY[kind];

afterEach(() => turnView(new Container(), false));

describe('poseEnemy', () => {
  it('stands each walker drawn in one piece in the step of its kind for how far it has come', () => {
    // the tank's rig only rumbles its turret; the clock and tripod are rigged on their legs, so
    // they step whole only on a field on its side, where their art is cut for no rig
    for (const kind of ['boss', 'clock', 'tripod'] as const) {
      const land = kind !== 'boss';
      turnView(new Container(), land);
      const e = enemy(kind, { id: 3 });
      const w = walk(kind, stepPhase(e));
      const s = pose(e, 0, undefined, HAZY);
      expect(s.tex).toBe(TEX);
      if (land) expect([s.x, s.y], kind).toEqual([X + R * ENEMY_ART.feet - w.up, Y]);
      else expect([s.x, s.y], kind).toEqual([X, GROUND - w.up]);
      expect(s.rot, kind).toBeCloseTo(w.rot);
      expect(s.sx, kind).toBeCloseTo(SIZE * w.sx);
      expect(s.sy, kind).toBeCloseTo(SIZE * w.sy);
    }
    turnView(new Container(), false);
  });

  it('does not step with the clock: one standing still keeps its pose', () => {
    for (const kind of ['tripod', 'runner'] as const) {
      const e = enemy(kind, { id: 2 });
      const a = pose(e, 0);
      const b = pose(e, 1.37);
      expect([b.y, b.rot, b.sy], kind).toEqual([a.y, a.rot, a.sy]);
      // a little further on it is somewhere else in its step: lifted by another amount
      const on = pose(enemy(kind, { id: 2, y: Y + 7 }));
      expect(on.y - 7, kind).not.toBeCloseTo(a.y, 1);
    }
  });

  it('stands one frozen in its ice upright, unscaled, on the ground', () => {
    for (const kind of ['grunt', 'winder', 'anvil', 'gear', 'flyer'] as const) {
      const s = pose(enemy(kind, { id: 1, freezeTime: 5, leapTime: 4, hopTime: 3, atWall: kind === 'grunt' }), 0.3);
      const lift = kind === 'flyer' ? R * ENEMY_ART.lift : 0;
      expect(s.y, kind).toBeCloseTo(GROUND - lift);
      expect(s.rot, kind).toBe(0);
      if (kind !== 'flyer') expect(s.sy, kind).toBeCloseTo(SIZE);
    }
  });

  it('flies a flyer over its shadow, bobbing with its wings and leaning into its weave', () => {
    const s = pose(enemy('flyer'));
    expect(s.y).toBeCloseTo(GROUND - R * ENEMY_ART.lift);
    expect(s.sy).toBeCloseTo(SIZE * 0.97);
    expect(s.rot).toBeCloseTo(0.14);
    expect(pose(enemy('flyer', { phase: BRAD_FULL / 2 })).rot).toBeCloseTo(-0.14);
    const later = Math.cos(2 * BALANCE.flyer.weaveRate) * 0.14;
    expect(pose(enemy('flyer'), 2).rot).toBeCloseTo(later);
    expect(pose(enemy('flyer'), 0.1).y).toBeCloseTo(GROUND - R * ENEMY_ART.lift - Math.sin(1.4) * 6);
  });

  it('scuttles a winder low, and jolts it taller as it winds the others back', () => {
    const e = enemy('winder');
    const st = stepPhase(e);
    const s = pose(e);
    expect(s.y).toBeCloseTo(GROUND - Math.abs(Math.sin(st * 2)) * 0.35 * 8);
    expect(s.rot).toBeCloseTo(Math.sin(st * 2) * 0.03);
    expect(s.sx).toBeCloseTo(SIZE);
    const every = BALANCE.winder.every;
    expect(pose(enemy('winder', { windTime: ticks(every - 1) })).sx).toBeCloseTo(SIZE);
    expect(pose(enemy('winder', { windTime: every * TICK_RATE })).sx).toBeCloseTo(SIZE * 1.12);
    expect(pose(enemy('winder', { windTime: (every - 0.15) * TICK_RATE })).sx).toBeCloseTo(SIZE * 1.06);
  });

  it('sails an anvil up in an arc mid-leap, stretched tall', () => {
    const flight = ticks(BALANCE.bosses.anvil.leapTime);
    const mid = enemy('anvil', { leapTime: flight / 2 });
    const s = pose(mid);
    const bob = Math.abs(Math.sin(stepPhase(enemy('anvil')) * 1.5)) * 0.4 * 6;
    expect(s.y).toBeCloseTo(GROUND - 130 - bob);
    // its head rises off the spring in the air, and the flash of a hit stretches up with it
    expect(anvilSag(mid)).toBeGreaterThan(1);
    expect(s.sy).toBeCloseTo(SIZE * 1.1 * anvilSag(mid));
    expect(s.sx).toBeCloseTo(SIZE * 0.95);
    expect(s.rot).toBe(0);
    expect(pose(enemy('anvil', { leapTime: flight })).y).toBeCloseTo(GROUND - bob);
  });

  // its rig crouches it by sinking its head onto the spring (rig/anvil.ts), so only one drawn in a
  // piece, on a field on its side, is squashed whole; a rigged one's flash and wreck squash only
  // as far as its head sinks, and keep with it
  it('crouches an anvil in the last ticks before a leap', () => {
    const crouch = enemy('anvil', { hopTime: 4, leapTime: 0 });
    expect(anvilSag(crouch)).toBeLessThan(0.99);
    expect(pose(crouch).sy).toBeCloseTo(SIZE * anvilSag(crouch));
    turnView(new Container(), true);
    const s = pose(enemy('anvil', { hopTime: 4, leapTime: 0 }));
    expect(s.sy).toBeCloseTo(SIZE * 0.91);
    expect(s.sx).toBeCloseTo(SIZE * 1.05);
    for (const over of [{ hopTime: 8 }, {}]) {
      const still = pose(enemy('anvil', over));
      expect(still.sy).toBeCloseTo(SIZE);
    }
  });

  it('crouches an anvil at the wall before each slam and bounds it up after', () => {
    const every = ticks(BALANCE.bosses.anvil.slamEvery);
    const slam = enemy('anvil', { atWall: true, hopTime: 5 });
    expect(pose(slam).sy).toBeCloseTo(SIZE * anvilSag(slam));
    turnView(new Container(), true);
    const crouched = pose(enemy('anvil', { atWall: true, hopTime: 5 }));
    expect(crouched.sy).toBeCloseTo(SIZE * (1 - 0.5 * 0.22));
    expect(crouched.sx).toBeCloseTo(SIZE * 1.06);
    expect(crouched.x).toBeCloseTo(GROUND - Y + X);
    const up = pose(enemy('anvil', { atWall: true, hopTime: every - 4 }));
    expect(up.x).toBeCloseTo(GROUND - Y + X - 40);
    expect(up.sy).toBeCloseTo(SIZE * 1.08);
    turnView(new Container(), false);
    // it slams, it does not bash
    expect(pose(enemy('anvil', { atWall: true, hopTime: every / 2 }), bashAt('anvil', 0.7)).y).toBeCloseTo(GROUND);
  });

  it('rolls the gear king from side to side, and scurries its bare core smaller and quicker', () => {
    const st = stepPhase(enemy('gear'));
    const rim = pose(enemy('gear'));
    expect(rim.y).toBeCloseTo(GROUND - Math.abs(Math.sin(st)) * 4);
    expect(rim.rot).toBeCloseTo(Math.sin(st * 0.8) * 0.12);
    expect(rim.sx).toBeCloseTo(SIZE);
    const core = pose(enemy('gear', { core: true }));
    expect(core.y).toBeCloseTo(GROUND - Math.abs(Math.sin(st * 2)) * 10);
    expect(core.rot).toBeCloseTo(Math.sin(st * 2) * 0.06);
    expect(core.sx).toBeCloseTo(SIZE * 0.8);
    // with its own art the core is rigged, and the rig hops and rocks it on its planted legs:
    // what stands in for it rides the hop as the sprite in one piece did
    const art = blankTexture(475, 487);
    const layer = new SpriteLayer();
    layer.begin();
    const rigged = { ...poseEnemy(layer, art, enemy('gear', { core: true }), 0) };
    expect(rigged.y).toBeCloseTo(GROUND - Math.abs(Math.sin(st * 2)) * 18 * (TALL / 487) * 0.8, 0);
    expect(rigged.rot).toBeCloseTo(Math.sin(st * 2) * 0.06);
    expect(rigged.sx).toBeCloseTo((TALL / 487) * 0.8);
  });

  it('draws the tank in its parts and dressed when it is clear, and in one piece in the haze', () => {
    const art = blankTexture(516, 435);
    const drawn = (look?: Look) => {
      const layer = new SpriteLayer();
      layer.begin();
      poseEnemy(layer, art, enemy('boss'), 0.2, undefined, look);
      layer.end();
      return layer.children.length;
    };
    expect(drawn(HAZY)).toBe(1);
    // six parts, then its wheels' bolts, its eyes and its steam over them
    expect(drawn()).toBeGreaterThan(6 + 3 * 6);
  });

  it('beats on the wall: rears back, lunges into it scaled to its size, settles', () => {
    const e = enemy('boss', { atWall: true });
    const w = walk('boss', standPhase(e));
    for (const c of [0.3, 0.6, 0.7, 0.9]) {
      const b = bash(c);
      const s = pose(e, bashAt('boss', c));
      expect(s.y, String(c)).toBeCloseTo(GROUND + b.fwd * (R / 30) - w.up - b.up);
      expect(s.sy, String(c)).toBeCloseTo(SIZE * w.sy * b.sy);
    }
    // the lunge at the impact is the deepest
    expect(pose(e, bashAt('boss', 0.7)).y).toBeGreaterThan(pose(e, bashAt('boss', 0.3)).y);
    // one on its own legs lunges just the same, both feet down: only its step is the rig's
    const brute = enemy('brute', { atWall: true });
    const rigged = pose(brute, bashAt('brute', 0.7));
    expect(rigged.y).toBeCloseTo(GROUND + bash(0.7).fwd * (R / 30) - bash(0.7).up);
    expect(rigged.sy).toBeCloseTo(SIZE * bash(0.7).sy);
  });

  it('dives a flyer at the wall instead, held level', () => {
    const e = enemy('flyer', { atWall: true });
    const b = bash(0.7);
    const s = pose(e, bashAt('flyer', 0.7));
    expect(s.rot).toBe(0);
    expect(s.y).toBeCloseTo(GROUND + b.fwd * (R / 30) - R * ENEMY_ART.lift - Math.sin(0.7 * BASH_EVERY.flyer * 14) * 6 + b.fwd * 0.8);
  });

  it('swells a boss and shakes it in the moment before it acts', () => {
    const tell = ticks(0.5);
    expect(bossTell(enemy('clock', { broodTime: tell / 2 }))).toBeCloseTo(0.5);
    expect(bossTell(enemy('clock', { broodTime: tell }))).toBe(0);
    expect(bossTell(enemy('tripod', { shieldMax: 50, shield: 0, shieldTime: 0 }))).toBe(1);
    expect(bossTell(enemy('tripod', { shieldMax: 50, shield: 10, shieldTime: 0 }))).toBe(0);
    expect(bossTell(enemy('grunt'))).toBe(0);
    const calm = pose(enemy('clock'), 0.01);
    const s = pose(enemy('clock', { broodTime: 0 }), 0.01);
    expect(s.sx).toBeCloseTo(calm.sx * 1.1);
    expect(s.sy).toBeCloseTo(calm.sy * 1.08);
    expect(s.rot).toBeCloseTo(calm.rot + Math.sin(0.4) * 0.05);
    expect(pose(enemy('clock', { broodTime: 0, freezeTime: 3 })).sx).toBeCloseTo(SIZE);
  });

  it('knocks one hit back and squashes it', () => {
    const e = enemy('boss');
    const calm = pose(e);
    const s = pose(e, 0, { hit: 1, push: 0, spin: 0 });
    expect(s.y).toBeCloseTo(calm.y - 5 * (R / 30));
    expect(s.sx).toBeCloseTo(calm.sx * 1.08);
    expect(s.sy).toBeCloseTo(calm.sy * 0.9);
  });

  it('throws one pushed off its feet, tumbling, and turns one in a whirlwind', () => {
    const e = enemy('boss');
    const calm = pose(e);
    const s = pose(e, 0, { hit: 0, push: 0.5, spin: 0 });
    expect(s.y).toBeCloseTo(calm.y - 14);
    expect(s.rot).toBeCloseTo(calm.rot + Math.sin(Math.PI * 1.5) * 0.125);
    expect(pose(e, 0, { hit: 0, push: 1, spin: 0 }).y).toBeCloseTo(calm.y);
    expect(pose(e, 0, { hit: 0, push: 0, spin: 0.2 }).rot).toBeCloseTo(calm.rot + 0.2);
  });

  it('lifts it sideways on a field lying on its side', () => {
    turnView(new Container(), true);
    const s = pose(enemy('flyer'));
    expect(s.x).toBeCloseTo(X + R * ENEMY_ART.feet - R * ENEMY_ART.lift);
    expect(s.y).toBe(Y);
  });

  it('puts each enemy in a sprite of its own in the layer', () => {
    const layer = new SpriteLayer();
    layer.begin();
    poseEnemy(layer, TEX, enemy('gear'), 0);
    const b = poseEnemy(layer, TEX, enemy('gear', { x: 100 }), 0);
    expect(layer.children).toHaveLength(2);
    expect(layer.children.map((c) => c.x)).toEqual([X, 100]);
    expect(b.x).toBe(100);
  });

  it('draws a rigged grunt as its parts, standing where the whole figure would', () => {
    const layer = new SpriteLayer();
    layer.begin();
    const e = enemy('grunt', { id: 2 });
    const s = { ...poseEnemy(layer, TEX, e, 0, undefined, { alpha: 1, tint: 0x884422 }) };
    expect(layer.children.length).toBeGreaterThan(1);
    expect(s).toEqual(pose(e, 0, undefined, { alpha: 0.5, tint: 0x884422 }));
    expect(s.tex).toBe(TEX);
    expect(s.tint).toBe(0x884422);
    for (const part of layer.children) {
      expect(part.alpha).toBe(1);
      expect(part.tint).toBe(0x884422);
    }
    // its legs swing with how far it has come, not with the clock
    const legs = (t: number, y: number) => {
      layer.begin();
      poseEnemy(layer, TEX, enemy('grunt', { id: 2, y }), t);
      return layer.children.map((c) => c.rotation);
    };
    expect(legs(1.4, Y)).toEqual(legs(0, Y));
    expect(legs(0, Y + 11)).not.toEqual(legs(0, Y));
  });

  it('stands a minion on legs of its own where its rig carries it: the rig does the stepping', () => {
    for (const kind of ['grunt', 'runner', 'brute'] as const) {
      // a quarter of the way through a stride, the body up off its feet
      const y = Math.PI / 2 / strideRate(kind);
      const layer = new SpriteLayer();
      layer.begin();
      const s = { ...poseEnemy(layer, TEX, enemy(kind, { y }), 0) };
      expect(layer.children.length, kind).toBeGreaterThan(1);
      expect([s.sx, s.sy], kind).toEqual([SIZE, SIZE]);
      // its art in one piece (the flash of a hit, its wreck, an elite's core) rides the body up
      expect(s.y, kind).toBeLessThan(y + R * ENEMY_ART.feet - 0.5);
      expect(s.rot, kind).not.toBe(0);
      // and stands just where it does still fading in, so it does not jump as it comes clear
      expect(s, kind).toEqual(pose(enemy(kind, { y }), 0, undefined, HAZY));
    }
  });

  it('stops a minion beating on the wall with both feet down, not caught mid-stride', () => {
    for (const kind of ['grunt', 'runner', 'brute'] as const) {
      const y = Math.PI / 2 / strideRate(kind);
      const s = pose(enemy(kind, { y, atWall: true }), bashAt(kind, 0.95));
      const b = bash(0.95);
      expect(s.y, kind).toBeCloseTo(y + R * ENEMY_ART.feet + b.fwd * (R / 30) - b.up);
      expect(s.x, kind).toBeCloseTo(X);
      expect(s.rot, kind).toBeCloseTo(0);
    }
  });

  it("beats the flyer's wings and swings the winder's key on their rigs, the figure still stepped whole", () => {
    for (const kind of ['flyer', 'winder'] as const) {
      const layer = new SpriteLayer();
      layer.begin();
      const e = enemy(kind, { id: 3 });
      const s = { ...poseEnemy(layer, TEX, e, 0.2) };
      expect(layer.children.length, kind).toBeGreaterThan(1);
      // the whole figure flies or scuttles as it did in one piece
      expect(s, kind).toEqual(pose(e, 0.2, undefined, HAZY));
    }
  });

  it('draws a see-through grunt as its art in one piece, so no joint shows a seam', () => {
    const layer = new SpriteLayer();
    layer.begin();
    const s = { ...poseEnemy(layer, TEX, enemy('grunt', { id: 2 }), 0, undefined, { alpha: 0.5, tint: 0x884422 }) };
    expect(layer.children).toHaveLength(1);
    expect(layer.children[0].alpha).toBe(0.5);
    expect(layer.children[0].tint).toBe(0x884422);
    expect([s.tex, layer.children[0].x, layer.children[0].y, layer.children[0].rotation]).toEqual([TEX, s.x, s.y, s.rot]);
  });

  it('draws a grunt on a field lying on its side as one piece too', () => {
    turnView(new Container(), true);
    const layer = new SpriteLayer();
    layer.begin();
    poseEnemy(layer, TEX, enemy('grunt', { id: 2 }), 0);
    expect(layer.children).toHaveLength(1);
  });
});
