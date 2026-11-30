// Which enemies are rigged, one rig per look, and which clip each one is posed with: the minions
// on legs of their own carry the whole figure, the flyer and the winder only a part of theirs.

import { describe, expect, it } from 'vitest';
import { ENEMY_KINDS, type Enemy, type EnemyKind } from '../../sim/types';
import { flyerBeat, stepPhase } from '../enemyGait';
import { blankTexture } from '../potionKit';
import { FLYER_RIG, flyerFlap } from './flyer';
import { GRUNT_RIG, gruntWalk } from './grunt';
import { Rig } from './rig';
import { rigFor, rigWalk, rigWalks } from './rigs';

const tex = () => blankTexture(256, 333);
const MINIONS: EnemyKind[] = ['grunt', 'runner', 'brute', 'flyer', 'winder'];

function enemy(kind: EnemyKind, over: Partial<Enemy> = {}): Enemy {
  return { id: 4, kind, x: 300, y: 517, radius: 20, atWall: false, freezeTime: 0, ...over } as Enemy;
}

describe('rigFor', () => {
  it('rigs every minion and leaves the bosses to their one picture', () => {
    const t = tex();
    for (const kind of MINIONS) expect(rigFor(kind, t), kind).toBeInstanceOf(Rig);
    for (const kind of ENEMY_KINDS.filter((k) => !MINIONS.includes(k))) expect(rigFor(kind, t), kind).toBeUndefined();
  });

  it('cuts one rig per look and keeps it: a rig goes when its texture goes', () => {
    const grey = tex();
    const metal = tex();
    expect(rigFor('grunt', grey)).toBe(rigFor('grunt', grey));
    expect(rigFor('grunt', grey)).not.toBe(rigFor('grunt', metal));
  });

  it('cuts each kind its own rig of a texture they share', () => {
    const t = tex();
    expect(rigFor('runner', t)).not.toBe(rigFor('brute', t));
    expect(rigFor('runner', t)?.pose).toHaveLength(6);
    expect(rigFor('brute', t)?.pose).toHaveLength(7);
  });
});

describe('rigWalks', () => {
  it('lets the minions on legs carry themselves, and steps the flyer and the winder whole', () => {
    expect(['grunt', 'runner', 'brute'].map((k) => rigWalks(k as EnemyKind))).toEqual([true, true, true]);
    expect(['flyer', 'winder', 'boss', 'gear'].map((k) => rigWalks(k as EnemyKind))).toEqual([false, false, false, false]);
  });
});

describe('rigWalk', () => {
  it('poses each kind with its own clip', () => {
    const e = enemy('grunt');
    const got = new Rig(GRUNT_RIG, tex());
    rigWalk('grunt', got, e, 0);
    const want = new Rig(GRUNT_RIG, tex());
    gruntWalk(want, stepPhase(e));
    expect(got.pose).toEqual(want.pose);
  });

  it('beats the flyer on the clock and steps the rest on the ground they cover', () => {
    const f = enemy('flyer');
    const got = new Rig(FLYER_RIG, tex());
    rigWalk('flyer', got, f, 0.37);
    const want = new Rig(FLYER_RIG, tex());
    flyerFlap(want, flyerBeat(f, 0.37));
    expect(got.pose).toEqual(want.pose);
    // a runner standing still keeps its pose whatever the clock says
    const r = rigFor('runner', tex())!;
    rigWalk('runner', r, enemy('runner'), 0);
    const still = r.pose.map((b) => ({ ...b }));
    rigWalk('runner', r, enemy('runner'), 2.1);
    expect(r.pose).toEqual(still);
  });

  it('leaves a rig alone for a kind that has none', () => {
    const r = rigFor('grunt', tex())!;
    r.rest();
    const rest = r.pose.map((b) => ({ ...b }));
    rigWalk('boss', r, enemy('boss'), 1);
    expect(r.pose).toEqual(rest);
  });
});
