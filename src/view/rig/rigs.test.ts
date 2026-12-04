// Which enemies are rigged, one rig per look, and which clip each one is posed with: the walkers
// on legs of their own carry the whole figure, the rest only a part of theirs.

import { describe, expect, it, vi } from 'vitest';
import type { Enemy, EnemyKind } from '../../sim/types';
import { SpriteLayer } from '../art';
import type { ArtLook } from '../artLook';
import { anvilSpring, flyerBeat, stepPhase } from '../enemyGait';
import { blankTexture } from '../potionKit';
import { ANVIL_RIG, PART as ANVIL, anvilSwing } from './anvil';
import { BRUTE_RIG } from './brute';
import { CLOCK_RIG } from './clock';
import { FLYER_RIG, flyerFlap } from './flyer';
import { GEAR_CORE_RIG } from './gearCore';
import { GRUNT_RIG, gruntWalk } from './grunt';
import { type Body, Rig, type RigData } from './rig';
import { forgetRigs, rigDress, rigFor, rigSag, rigWalk, rigWalks } from './rigs';
import { RUNNER_RIG } from './runner';
import { TANK_RIG, tankRumble } from './tank';
import { PART as TRIPOD, TRIPOD_BARE_RIG, TRIPOD_RIG, tripodLift } from './tripod';
import { WINDER_RIG } from './winder';

/** Each rigged look's own cut, by the art it was cut from. */
const CUT: Partial<Record<ArtLook, RigData>> = {
  grunt: GRUNT_RIG,
  runner: RUNNER_RIG,
  brute: BRUTE_RIG,
  flyer: FLYER_RIG,
  winder: WINDER_RIG,
  boss: TANK_RIG,
  clock: CLOCK_RIG,
  tripod: TRIPOD_RIG,
  tripod_bare: TRIPOD_BARE_RIG,
  anvil: ANVIL_RIG,
  gear_core: GEAR_CORE_RIG,
};

/** A texture the shape of `look`'s art (or of the grunt's, for a look with none). */
const tex = (look: ArtLook = 'grunt') => {
  const [w, h] = (CUT[look] ?? GRUNT_RIG).size;
  return blankTexture(w, h);
};

function enemy(kind: EnemyKind, over: Partial<Enemy> = {}): Enemy {
  return { id: 4, kind, x: 300, y: 517, radius: 20, atWall: false, freezeTime: 0, ...over } as Enemy;
}

describe('rigFor', () => {
  it('rigs every look that has a cut, and leaves the gear king rolling in one picture', () => {
    for (const look of Object.keys(CUT) as ArtLook[]) expect(rigFor(look, tex(look)), look).toBeInstanceOf(Rig);
    expect(rigFor('gear', blankTexture(517, 487))).toBeUndefined();
  });

  it('cuts one rig per look and keeps it: a rig goes when its texture goes', () => {
    const grey = tex();
    const metal = tex();
    expect(rigFor('grunt', grey)).toBe(rigFor('grunt', grey));
    expect(rigFor('grunt', grey)).not.toBe(rigFor('grunt', metal));
  });

  it('cuts each look its own rig of a texture they share', () => {
    const t = tex('tripod');
    expect(rigFor('tripod', t)).toBeInstanceOf(Rig);
    expect(rigFor('tripod', t)).not.toBe(rigFor('clock', tex('clock')));
    expect(rigFor('tripod', t)?.pose).toHaveLength(4);
    expect(rigFor('anvil', tex('anvil'))?.pose).toHaveLength(11);
  });

  it('cuts no rig from art of another shape: a second look drawn with its first look\'s art', () => {
    expect(rigFor('tripod_bare', tex('tripod'))).toBeUndefined();
    expect(rigFor('gear_core', blankTexture(517, 487))).toBeUndefined();
  });

  it('takes a texture at another scale of the same art', () => {
    expect(rigFor('boss', blankTexture(258, 217.5))).toBeInstanceOf(Rig);
  });
});

describe('rigWalks', () => {
  it('lets the ones on legs carry themselves, and steps the rest whole', () => {
    const legs: ArtLook[] = ['grunt', 'runner', 'brute', 'clock', 'tripod', 'tripod_bare'];
    const whole: ArtLook[] = ['flyer', 'winder', 'boss', 'anvil', 'gear', 'gear_core'];
    expect(legs.map(rigWalks)).toEqual(legs.map(() => true));
    expect(whole.map(rigWalks)).toEqual(whole.map(() => false));
  });
});

describe('rigWalk', () => {
  it('poses each look with its own clip', () => {
    const e = enemy('grunt');
    const got = new Rig(GRUNT_RIG, tex());
    rigWalk('grunt', got, e, 0);
    const want = new Rig(GRUNT_RIG, tex());
    gruntWalk(want, stepPhase(e));
    expect(got.pose).toEqual(want.pose);
  });

  it('beats the flyer on the clock and steps the rest on the ground they cover', () => {
    const f = enemy('flyer');
    const got = new Rig(FLYER_RIG, tex('flyer'));
    rigWalk('flyer', got, f, 0.37);
    const want = new Rig(FLYER_RIG, tex('flyer'));
    flyerFlap(want, flyerBeat(f, 0.37));
    expect(got.pose).toEqual(want.pose);
    // a runner standing still keeps its pose whatever the clock says
    const r = rigFor('runner', tex('runner'))!;
    rigWalk('runner', r, enemy('runner'), 0);
    const still = r.pose.map((b) => ({ ...b }));
    rigWalk('runner', r, enemy('runner'), 2.1);
    expect(r.pose).toEqual(still);
  });

  it('chugs the tank on the clock even standing still', () => {
    const e = enemy('boss');
    const got = new Rig(TANK_RIG, tex('boss'));
    rigWalk('boss', got, e, 0.8);
    const want = new Rig(TANK_RIG, tex('boss'));
    tankRumble(want, stepPhase(e), 0.8);
    expect(got.pose).toEqual(want.pose);
  });

  it('swings the anvil by where it is on its spring', () => {
    const e = enemy('anvil', { hopTime: 4 });
    const got = new Rig(ANVIL_RIG, tex('anvil'));
    rigWalk('anvil', got, e, 0);
    const want = new Rig(ANVIL_RIG, tex('anvil'));
    const { crouch, air } = anvilSpring(e);
    anvilSwing(want, stepPhase(e), crouch, air);
    expect(crouch).toBeGreaterThan(0);
    expect(got.pose).toEqual(want.pose);
  });

  it('stands a tripod at the wall on all three legs, wherever its stride stopped', () => {
    for (const look of ['tripod', 'tripod_bare'] as const) {
      for (const y of [400, 517, 611]) {
        const r = rigFor(look, tex(look))!;
        rigWalk(look, r, enemy('tripod', { y, atWall: true }), 0);
        for (const leg of [TRIPOD.legL, TRIPOD.legM, TRIPOD.legR]) expect(r.pose[leg].y + r.pose[TRIPOD.top].y, `${look} ${y}`).toBeCloseTo(0, 6);
      }
    }
    // and walking, one is up somewhere in its stride
    const s = stepPhase(enemy('tripod'));
    expect(Math.max(tripodLift(s, 0), tripodLift(s, 1), tripodLift(s, 2), tripodLift(s + 1, 0), tripodLift(s + 1, 1), tripodLift(s + 1, 2))).toBeGreaterThan(0);
  });

  it('walks the clock with its own clip', () => {
    const r = rigFor('clock', tex('clock'))!;
    r.rest();
    rigWalk('clock', r, enemy('clock', { y: 530 }), 0);
    expect(r.pose.some((b) => b.y !== 0 || b.rot !== 0)).toBe(true);
    expect(new Rig(CLOCK_RIG, tex('clock')).pose).toHaveLength(3);
  });

  it('leaves a rig alone for a look that has none', () => {
    const r = rigFor('grunt', tex())!;
    r.rest();
    const rest = r.pose.map((b) => ({ ...b }));
    rigWalk('gear', r, enemy('gear'), 1);
    expect(r.pose).toEqual(rest);
  });
});

describe('rigSag', () => {
  it('squashes the anvil with its head as it sinks onto the spring, and nothing else', () => {
    const anvil = new Rig(ANVIL_RIG, tex('anvil'));
    anvilSwing(anvil, 0, 1, 0);
    expect(rigSag('anvil', anvil)).toBeCloseTo(anvil.sag(ANVIL.head), 9);
    expect(rigSag('anvil', anvil)).toBeLessThan(0.99);
    const grunt = new Rig(GRUNT_RIG, tex());
    grunt.pose[0].y = 30;
    expect(rigSag('grunt', grunt)).toBe(1);
  });
});

describe('rigDress', () => {
  const body: Body = { x: 500, y: 900, h: 400, rot: 0, sx: 1, sy: 1 };
  /** How many sprites `look` puts over its rig. */
  function over(look: ArtLook, kind: EnemyKind): number {
    const r = rigFor(look, tex(look))!;
    const layer = new SpriteLayer();
    layer.begin();
    r.draw(layer, body);
    const parts = layer.children.length;
    rigDress(look, layer, r, body, enemy(kind), 0.3, 0xffffff);
    layer.end();
    return layer.children.length - parts;
  }

  it('dresses the tank over its rig, and nothing else', () => {
    expect(over('boss', 'boss')).toBeGreaterThan(0);
    expect(over('grunt', 'grunt')).toBe(0);
    expect(over('clock', 'clock')).toBe(0);
  });
});

describe('forgetRigs', () => {
  it('frees the rigs cut from a texture that goes, leaving the texture to its owner', () => {
    const t = tex();
    const rig = rigFor('grunt', t) as Rig;
    const kill = vi.spyOn(rig, 'destroy');
    const source = vi.spyOn(t.source, 'destroy');
    forgetRigs(t);
    expect(kill).toHaveBeenCalled();
    expect(source).not.toHaveBeenCalled();
    expect(rigFor('grunt', t)).not.toBe(rig);
  });
});
