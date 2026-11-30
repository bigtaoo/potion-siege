// How an enemy's sprite stands on the field each frame: the step of its kind (enemyGait), the
// flyer's wingbeat, the anvil's leap and slam, the winder's jolt, the bosses' tells before they
// act, its blows on the wall, and how it takes a hit, a knock back or a whirlwind (BattleView
// puts one per enemy).

import type { Texture } from 'pixi.js';
import { ticks } from '../sim/math/fixed';
import { BRAD_FULL } from '../sim/math/trig';
import { BALANCE, type Enemy } from '../sim/types';
import type { SpriteLayer } from './art';
import { artLook } from './artLook';
import { anvilSpring, bash, bashPhase, flyerBeat, type Step, standPhase, stepPhase, walk, winderJolt } from './enemyGait';
import { aside, isLand } from './landView';
import type { Body } from './rig/rig';
import { rigDress, rigFor, rigSag, rigWalk, rigWalks } from './rig/rigs';
import { ENEMY_ART } from './shapes';

/** Where an enemy's whole figure stands, as it was last drawn: what its wreck tips over as, and
 *  what the white flash of a hit is drawn from. A rigged enemy (rig.ts) is drawn in parts but
 *  stands for both of those as its art in one piece, carried along by the rig's root part. */
export interface Snapshot {
  tex: Texture;
  x: number;
  y: number;
  sx: number;
  sy: number;
  rot: number;
  tint: number;
}

/** What is happening to an enemy besides its walk, each 0 when nothing is. */
export interface Reaction {
  /** 1 as a hit lands, back to 0 over a moment. */
  hit: number;
  /** 1 as a wind hit knocks it back, down to 0 as it lands. */
  push: number;
  /** Extra turn in radians while a whirlwind has hold of it. */
  spin: number;
}
export const CALM: Reaction = { hit: 0, push: 0, spin: 0 };

/** Seconds of warning a boss gives before it acts (the clock's brood, the tripod's new jar). */
const TELL = 0.5;
/** How an enemy is drawn over its art: see through as it fades in, tinted by what is on it. */
export interface Look {
  alpha: number;
  tint: number;
}
const PLAIN: Look = { alpha: 1, tint: 0xffffff };

/** Where poseEnemy last stood an enemy: the same object each call, so copy what you keep. */
const STOOD: Snapshot = { tex: undefined as never, x: 0, y: 0, sx: 1, sy: 1, rot: 0, tint: 0xffffff };
/** Where a rig's root has carried its art in one piece (Rig.ride), reused each call. */
const RIDE = { x: 0, y: 0, rot: 0 };
/** Where a rig is drawn standing, reused each call. */
const BODY: Body = { x: 0, y: 0, h: 0, rot: 0, sx: 1, sy: 1 };

/** Puts `e` (as drawn: world units, radius included) into `layer` with `tex`, posed for battle
 *  time `t` (seconds, between ticks, so it stops with the battle and keeps its pace). Gives back
 *  where its whole figure stands (STOOD: read it or copy it before the next call). */
export function poseEnemy(layer: SpriteLayer, tex: Texture, e: Enemy, t: number, react: Reaction = CALM, look: Look = PLAIN): Snapshot {
  const h = e.radius * ENEMY_ART.height;
  // how far it reaches toward the wall, scaled to its size
  const reach = e.radius / 30;
  let up = 0;
  let fwd = 0;
  let rot = 0;
  let sx = 1;
  let sy = 1;
  const frozen = e.freezeTime > 0;
  const blows = e.atWall && !frozen && e.kind !== 'anvil';
  // A rigged enemy moves its own parts (a field on its side has art of its own, cut for no rig).
  const art = artLook(e.kind, e);
  const rig = isLand() ? undefined : rigFor(art, tex);
  if (rig) {
    if (frozen) rig.rest();
    else rigWalk(art, rig, e, t);
  }
  // A rig with legs of its own carries the whole figure. Everything else is stepped by enemyGait,
  // and so is a rig that only moves a part of one (the flyer's wings, the winder's key).
  if (!rig || !rigWalks(art)) ({ up, rot, sx, sy } = step(e, t, frozen, !!rig));
  if (!frozen) {
    const tell = bossTell(e);
    if (tell > 0) {
      sx *= 1 + 0.1 * tell;
      sy *= 1 + 0.08 * tell;
      rot += Math.sin(t * 40) * 0.05 * tell;
    }
  }
  if (blows) {
    const b = bash(bashPhase(e, t));
    // a flyer dives at the wall instead of stepping into it
    if (e.kind === 'flyer') up -= b.fwd * 0.8;
    fwd += b.fwd * reach;
    up += b.up;
    sy *= b.sy;
  }
  if (react.hit > 0) {
    // knocked back a little and squashed by the blow
    fwd -= 5 * reach * react.hit;
    sx *= 1 + 0.08 * react.hit;
    sy *= 1 - 0.1 * react.hit;
  }
  if (react.push > 0) {
    // thrown off its feet, tumbling, then down again
    const k = 1 - react.push;
    up += 14 * 4 * k * react.push;
    rot += Math.sin(k * Math.PI * 3) * 0.25 * react.push;
  }
  rot += react.spin;
  const p = aside(e.x, e.y + fwd, 0, e.radius * ENEMY_ART.feet - up);
  // its art in one piece stands where the rig's root has carried it, so the flash of a hit, the
  // wreck it leaves and an elite's core follow the body as it rises and rocks (and squashes with
  // the anvil's head as it sinks onto its spring)
  let x = p.x;
  let y = p.y;
  let whole = rot;
  let sag = 1;
  if (rig) {
    sag = rigSag(art, rig);
    rig.ride(RIDE);
    const k = h / rig.height;
    const ox = RIDE.x * k * sx;
    const oy = RIDE.y * k * sy;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    x += ox * c - oy * s;
    y += ox * s + oy * c;
    whole += RIDE.rot;
  }
  STOOD.tex = tex;
  STOOD.x = x;
  STOOD.y = y;
  STOOD.sx = (h / tex.height) * sx;
  STOOD.sy = (h / tex.height) * sy * sag;
  STOOD.rot = whole;
  STOOD.tint = look.tint;
  // Its parts overlap one another (each takes a little past its own box, and a baked look's rim
  // all round it), so a see-through figure would lay those bands over themselves and show a
  // bright seam at every joint: one still coming out of the haze (hordeFx) is drawn as its art in
  // one piece, riding the rig as above, so it does not jump as it comes clear.
  if (rig && look.alpha >= 1) {
    BODY.x = p.x;
    BODY.y = p.y;
    BODY.h = h;
    BODY.rot = rot;
    BODY.sx = sx;
    BODY.sy = sy;
    rig.draw(layer, BODY, look.alpha, look.tint);
    rigDress(art, layer, rig, BODY, e, t, look.tint, fwd);
  } else {
    const s = layer.put(tex, x, y, h);
    s.scale.x *= sx;
    s.scale.y *= sy * sag;
    s.rotation = whole;
    s.alpha = look.alpha;
    s.tint = look.tint;
  }
  return STOOD;
}

/** Where a figure enemyGait steps stands mid-step: the flyer's wingbeat, the winder's scuttle
 *  and the jolt of its wind, the anvil's leap and slam, the gear king's roll, and the walk of
 *  everything else. `rigged` when a rig is drawn as well, one that shows a crouch of its own. */
function step(e: Enemy, t: number, frozen: boolean, rigged: boolean): Step {
  if (e.kind === 'flyer') {
    // up in the air over its shadow: it bobs with the wingbeat and leans into its swing
    const beat = frozen ? 0 : Math.sin(flyerBeat(e, t));
    const weave = Math.cos(((e.phase ?? 0) / BRAD_FULL) * 2 * Math.PI + t * BALANCE.flyer.weaveRate);
    return { up: e.radius * ENEMY_ART.lift + beat * 6, rot: e.atWall || frozen ? 0 : weave * 0.14, sx: 1, sy: 0.97 + beat * 0.03 };
  }
  // stuck fast in its block of ice
  if (frozen) return { up: 0, rot: 0, sx: 1, sy: 1 };
  if (e.kind === 'winder') {
    // eight legs: a quick low scuttle, and a jolt each time it winds the others back
    const s = stepPhase(e);
    const k = 1 + winderJolt(e) * 0.12;
    return { up: Math.abs(Math.sin(s * 2)) * 0.35 * 8, rot: Math.sin(s * 2) * 0.03, sx: k, sy: k };
  }
  if (e.kind === 'anvil') return { ...anvil(e, rigged), rot: 0 };
  if (e.kind === 'gear') {
    // the cog rolls from side to side; the bare core scurries on its legs, which its rig (when it
    // has one) hops and rocks it on itself, its legs planted (rig/gearCore.ts)
    const s = stepPhase(e);
    const core = !!e.core;
    const k = core ? 0.8 : 1;
    if (core && rigged) return { up: 0, rot: 0, sx: k, sy: k };
    return { up: Math.abs(Math.sin(s * (core ? 2 : 1))) * (core ? 10 : 4), rot: core ? Math.sin(s * 2) * 0.06 : Math.sin(s * 0.8) * 0.12, sx: k, sy: k };
  }
  return walk(e.kind, standPhase(e));
}

/** The anvil on its spring: it crouches before a leap, sails up in an arc, squashes as it lands;
 *  at the wall it crouches before each slam and bounds up as it comes down. Its rig, when it has
 *  one, crouches it by sinking its head onto the spring, so it is not squashed whole as well (what
 *  stands in for it squashes with the head: rigSag). */
function anvil(e: Enemy, rigged: boolean): { up: number; sx: number; sy: number } {
  const spring = anvilSpring(e);
  const { air, leap } = spring;
  const crouch = rigged ? 0 : spring.crouch;
  if (!leap) return { up: air * 40, sx: 1 + crouch * 0.12, sy: 1 - crouch * 0.22 + air * 0.08 };
  const bob = Math.abs(Math.sin(stepPhase(e) * 1.5)) * 0.4;
  return { up: air * 130 + bob * 6, sx: 1 + crouch * 0.1 - air * 0.05, sy: 1 - crouch * 0.18 + air * 0.1 };
}

/** 0-1: how close a boss is to acting, over its last TELL seconds (the clock opening its door on
 *  a brood, the bare tripod growing its jar back). */
export function bossTell(e: Enemy): number {
  const tell = ticks(TELL);
  if (e.kind === 'clock' && e.broodTime !== undefined && e.broodTime < tell) return 1 - e.broodTime / tell;
  if (e.kind === 'tripod' && e.shieldMax && !e.shield && e.shieldTime !== undefined && e.shieldTime < tell) return 1 - e.shieldTime / tell;
  return 0;
}
