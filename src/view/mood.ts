// How a potion carries itself this frame, from its temperament (temper.ts) and what is happening
// to it: its idle sway, breath and bounce, its fidget every few seconds, its throw, the move it
// makes as it pops out of a merge, trembling with foes at the wall, and its dance once the battle
// is won (the moves are moves.ts); and its face to go with it (where its eyes look, its lids, brow
// and mouth). All of it is a function of its clock, so a replay or a capture draws it the same every time.

import { damp, restStep, type Step, step } from './moves';
import type { Beat, Temper } from './temper';

export { type Step, step } from './moves';

/** What is happening to a potion this frame. */
export interface Feel {
  /** Its own clock in seconds, already out of step with its neighbours. */
  t: number;
  phase: number;
  /** How far it is drawn back for the next throw, and how hard it still recoils from the last. */
  w: number;
  r: number;
  /** Seconds since it appeared, and whether out of a merge. */
  pop: number;
  fused: boolean;
  /** Pouring into another potion: it makes no move of its own. */
  pour: boolean;
  /** 0-1: how many foes are at the wall. */
  fear: number;
  /** The battle is won. */
  won: boolean;
  /** -1 to 1: which way on the screen it throws. */
  aim: number;
}

/** Its face: where its eyes look (`gx`, `gy`, -1 to 1 of the room they have to slide, up is
 *  -1), how big they are, how wide its mouth opens (1 as drawn), how far its lids are down (0-1),
 *  whether they are shut in a happy arc, one eye winked (-1 left, 1 right, 0 none), and its brow
 *  (-1 angry, 0 none, 1 worried). */
export interface Face {
  gx: number;
  gy: number;
  eye: number;
  mouth: number;
  lid: number;
  happy: boolean;
  wink: number;
  brow: number;
}

/** Its body: `lift` off the ground as a fraction of its height, `rot` its turn in radians (what a
 *  fixed tilt replaces), `turn` its lean toward its aim (on top of any tilt), `sx`, `sy` its
 *  squash and breath, `late` the lean its neck is left behind by (rig/bottle.ts), `breath` where
 *  its breath is (-1 to 1), `beat` the clock its feet, arms and mark run on. */
export interface Mood {
  lift: number;
  rot: number;
  turn: number;
  sx: number;
  sy: number;
  late: number;
  breath: number;
  beat: number;
  face: Face;
}

export function newMood(): Mood {
  return { lift: 0, rot: 0, turn: 0, sx: 1, sy: 1, late: 0, breath: 0, beat: 0, face: { gx: 0, gy: 0, eye: 1, mouth: 1, lid: 0, happy: false, wink: 0, brow: 0 } };
}

/** How far through a beat played every `every` seconds it is at `t`, or -1 between plays. Each
 *  potion plays it out of step with its neighbours (`phase`). */
export function beatAt(b: Beat, t: number, phase: number): number {
  const into = (((t + phase * 1.37) % b.every) + b.every) % b.every;
  return into < b.len ? into / b.len : -1;
}

/** Which play of `b` it is at `t`, counting from 0 (an odd one plays its `alt`). */
export function playOf(b: Beat, t: number, phase: number): number {
  return Math.abs(Math.floor((t + phase * 1.37) / b.every));
}

/** Its lids in a blink at `t`: 0 open, 1 shut. A quick blink snaps shut; a long one closes and
 *  opens slowly. */
export function blinkAt(T: Temper, t: number, phase: number): number {
  const p = t / T.blinkEvery + phase * 0.17;
  const into = (p - Math.floor(p)) * T.blinkEvery;
  if (into >= T.blinkLen) return 0;
  return T.blinkLen < 0.2 ? 1 : Math.min(1, 2.2 * Math.sin((Math.PI * into) / T.blinkLen));
}

/** A number from 0 to 1 that stays put for a whole `k`. */
function held(k: number, salt: number): number {
  const v = Math.sin(k * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

const at: Step = restStep();

/** The move it is making at `t` (`ago` seconds before now) apart from throwing: its merge, its
 *  win, else its fidget (`calm` 0-1 of it: a throw stills it). Written into `at`; whether it is
 *  a happy one. */
function moving(T: Temper, f: Feel, t: number, ago: number, calm: number): boolean {
  if (f.pour) {
    restStep(at);
    return false;
  }
  const m = T.merge;
  const pop = f.pop - ago;
  if (m && f.fused && pop >= 0.4 && pop < 0.4 + m.len) {
    step(m.move, (pop - 0.4) / m.len, m.amp, at);
    return !!m.happy;
  }
  if (T.win && f.won) {
    const k = beatAt(T.win, t, f.phase);
    if (k >= 0) step(T.win.move, k, T.win.amp, at);
    else restStep(at);
    return !!T.win.happy;
  }
  const b = T.fidget;
  const k = b ? beatAt(b, t, f.phase) : -1;
  if (b && k >= 0) damp(step(b.alt && playOf(b, t, f.phase) % 2 ? b.alt : b.move, k, b.amp, at), calm);
  else restStep(at);
  return false;
}

/** Its turn `ago` seconds before now with no throw: sway, fidget and trembling. What its neck
 *  lags behind. */
function idleTurn(T: Temper, f: Feel, ago: number, calm: number): number {
  const t = f.t - ago;
  moving(T, f, t, ago, calm);
  return Math.sin(t * T.sway) * T.roll + at.rot + f.fear * T.fear.shake * Math.sin(t * 47 + f.phase);
}

/** How `T` carries itself in `f`, written into `out`. */
export function mood(T: Temper, f: Feel, out: Mood): Mood {
  const { t, w, r } = f;
  const engaged = Math.max(w, r);
  const calm = 1 - engaged;
  const th = T.throw;

  // what its neck has been left behind by: the turn it had a moment ago against the one it has
  const late = (idleTurn(T, f, T.lag, calm) - idleTurn(T, f, 0, calm)) * 6;
  const turn = idleTurn(T, f, 0, calm);
  const happy = moving(T, f, t, 0, calm);
  // floating: hangs off the ground, rising and sinking a little
  const float = T.float > 0 && !f.pour ? T.float * (1 + 0.35 * Math.sin(t * T.floatRate + f.phase)) : 0;

  const breath = Math.sin(t * T.breath);
  const bob = T.bob * (1 + f.fear * T.fear.bounce);
  const up = bob > 0 ? Math.abs(Math.sin(t * T.bobRate)) : 1;
  const touch = bob > 0 ? (1 - up) ** 8 * bob * 2 : 0;
  const sq = at.sq + touch;
  out.lift = r * 0.14 * th.hop + bob * up + float + at.lift;
  out.rot = turn - (w * 0.22 - r * 0.1) * th.lean;
  out.turn = f.aim * 0.14 * (r + w * 0.4) * th.lean;
  out.sx = (1 - breath * 0.025 * T.puff + (w * 0.16 - r * 0.08) * th.squash) * (1 + sq) * (1 + at.grow) * at.flip;
  out.sy = (1 + breath * 0.03 * T.puff + (-w * 0.2 + r * 0.16) * th.squash) * (1 - sq) * (1 + at.grow);
  out.late = late + at.neck;
  out.breath = breath;
  out.beat = t * T.beat;

  const face = out.face;
  let gx = 0;
  let gy = 0;
  if (T.gaze === 'dart') {
    // snaps to somewhere new every `glance` seconds
    const k = Math.floor(t / T.glance + f.phase * 0.3);
    gx = held(k, 1) * 2 - 1;
    gy = held(k, 2) - 0.6;
  } else if (T.gaze === 'side') {
    // a sidelong look one way or the other, now and then ahead, held a while
    const v = held(Math.floor(t / T.glance + f.phase * 0.3), 3);
    gx = v < 0.4 ? -1 : v < 0.6 ? 0 : 1;
  } else if (T.gaze === 'shy') {
    gx = 0.7 * Math.sin(t * 0.37 + f.phase);
    gy = 0.8;
  }
  gx += at.gx;
  face.gx = gx + (f.aim * T.look - gx) * engaged;
  face.gy = gy + (-0.8 * T.look - gy) * engaged + at.gy;
  face.eye = 1 + T.fear.wide * f.fear;
  face.mouth = 1 + th.shout * r + at.mouth;
  // its lids hang low (smug, sly or sleepy) until foes at the wall wake it
  const droop = T.droop * (1 - f.fear);
  face.lid = Math.max(blinkAt(T, t, f.phase), droop, th.squint * w, th.shut * r, T.fear.squint * f.fear, at.lid);
  face.happy = happy;
  face.wink = at.wink;
  const wound = th.brow * engaged;
  const scared = T.fear.brow * f.fear;
  face.brow = Math.abs(scared) > Math.abs(wound) ? scared : wound;
  return out;
}
