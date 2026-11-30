// How a potion carries itself this frame, from its temperament (temper.ts) and what is happening
// to it: its idle sway, breath and bounce, its fidget every few seconds, its throw, the move it
// makes as it pops out of a merge, trembling with foes at the wall, and its dance once the battle
// is won; and its face to go with it (where its eyes look, its lids, brow and mouth). All of it is
// a function of its clock, so a replay or a capture draws it the same every time.

import type { Beat, Move, Temper } from './temper';

/** What is happening to a potion this frame. */
export interface Feel {
  /** Its own clock in seconds, already out of step with its neighbours. */
  t: number;
  phase: number;
  /** How far it is drawn back for the next throw, and how hard it still recoils from the last. */
  w: number;
  r: number;
  /** Seconds since it appeared. */
  pop: number;
  /** 0-1: how many foes are at the wall. */
  fear: number;
  /** The battle is won. */
  won: boolean;
  /** -1 to 1: which way on the screen it throws. */
  aim: number;
}

/** Its face: where its eyes look (`gx`, `gy`, -1 to 1 of the room they have to slide, up is
 *  -1), how big they are, how wide its mouth opens (1 as drawn), how far its lids are down (0-1),
 *  whether they are shut in a happy arc, and its brow (-1 angry, 0 none, 1 worried). */
export interface Face {
  gx: number;
  gy: number;
  eye: number;
  mouth: number;
  lid: number;
  happy: boolean;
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
  return { lift: 0, rot: 0, turn: 0, sx: 1, sy: 1, late: 0, breath: 0, beat: 0, face: { gx: 0, gy: 0, eye: 1, mouth: 1, lid: 0, happy: false, brow: 0 } };
}

/** One frame of a move: lift, turn, squash (above 0 flattens) and eyes down (`gy`). */
export interface Step {
  lift: number;
  rot: number;
  sq: number;
  gy: number;
}

/** Move `m` `f` (0-1) of the way through, `amp` big. Each starts and ends at rest. */
export function step(m: Move, f: number, amp: number, out: Step): Step {
  const env = Math.sin(Math.PI * f);
  out.lift = out.rot = out.sq = out.gy = 0;
  if (m === 'hops') {
    // two hops, leaning one way then the other, squashed where they touch down between them
    const up = Math.abs(Math.sin(f * Math.PI * 2));
    out.lift = amp * up;
    out.rot = 0.05 * Math.sin(f * Math.PI * 2);
    out.sq = (1 - up) ** 6 * amp * 0.6 * Math.sqrt(env);
  } else if (m === 'shiver') {
    out.rot = 0.045 * amp * Math.sin(f * Math.PI * 14) * env;
    out.sq = 0.025 * amp * Math.sin(f * Math.PI * 22) * env;
  } else if (m === 'stomp') {
    // rises slowly, slams down, squashes flat and nods
    if (f < 0.55) {
      out.lift = amp * Math.sin(((f / 0.55) * Math.PI) / 2);
      out.gy = -0.3 * (f / 0.55);
    } else if (f < 0.65) out.lift = amp * (1 - (f - 0.55) / 0.1);
    else {
      const k = 1 - (f - 0.65) / 0.35;
      out.sq = 2.2 * amp * k * k;
      out.gy = k;
    }
  } else {
    out.rot = 0.08 * amp * Math.sin(f * Math.PI * 2);
  }
  return out;
}

/** How far through a beat played every `every` seconds it is at `t`, or -1 between plays. Each
 *  potion plays it out of step with its neighbours (`phase`). */
export function beatAt(b: Beat, t: number, phase: number): number {
  const into = (((t + phase * 1.37) % b.every) + b.every) % b.every;
  return into < b.len ? into / b.len : -1;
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

const at: Step = { lift: 0, rot: 0, sq: 0, gy: 0 };

/** The move it is making at `t` apart from throwing: its merge, its win, else its fidget
 *  (`calm` 0-1 of it: a throw stills it). Written into `at`; whether it is a happy one. */
function moving(T: Temper, f: Feel, t: number, calm: number): boolean {
  const m = T.merge;
  if (m && f.pop >= 0.4 && f.pop < 0.4 + m.len) {
    step(m.move, (f.pop - 0.4) / m.len, m.amp, at);
    return !!m.happy;
  }
  if (T.win && f.won) {
    const k = beatAt(T.win, t, f.phase);
    if (k >= 0) step(T.win.move, k, T.win.amp, at);
    else at.lift = at.rot = at.sq = at.gy = 0;
    return !!T.win.happy;
  }
  const k = T.fidget ? beatAt(T.fidget, t, f.phase) : -1;
  if (T.fidget && k >= 0) {
    step(T.fidget.move, k, T.fidget.amp * calm, at);
    at.rot *= calm;
    at.sq *= calm;
  } else at.lift = at.rot = at.sq = at.gy = 0;
  return false;
}

/** Its turn at `t` with no throw: sway, fidget and trembling. What its neck lags behind. */
function idleTurn(T: Temper, f: Feel, t: number, calm: number): number {
  moving(T, f, t, calm);
  return Math.sin(t * T.sway) * T.roll + at.rot + f.fear * T.fear.shake * Math.sin(t * 47 + f.phase);
}

/** How `T` carries itself in `f`, written into `out`. */
export function mood(T: Temper, f: Feel, out: Mood): Mood {
  const { t, w, r } = f;
  const engaged = Math.max(w, r);
  const calm = 1 - engaged;
  const th = T.throw;

  // what its neck has been left behind by: the turn it had a moment ago against the one it has
  const late = (idleTurn(T, f, t - T.lag, calm) - idleTurn(T, f, t, calm)) * 6;
  const turn = idleTurn(T, f, t, calm);
  const happy = moving(T, f, t, calm);

  const breath = Math.sin(t * T.breath);
  const bob = T.bob * (1 + f.fear * T.fear.bounce);
  const up = bob > 0 ? Math.abs(Math.sin(t * T.bobRate)) : 1;
  const touch = bob > 0 ? (1 - up) ** 8 * bob * 2 : 0;
  const sq = at.sq + touch;
  out.lift = r * 0.14 * th.hop + bob * up + at.lift;
  out.rot = turn - (w * 0.22 - r * 0.1) * th.lean;
  out.turn = f.aim * 0.14 * (r + w * 0.4) * th.lean;
  out.sx = (1 - breath * 0.025 * T.puff + (w * 0.16 - r * 0.08) * th.squash) * (1 + sq);
  out.sy = (1 + breath * 0.03 * T.puff + (-w * 0.2 + r * 0.16) * th.squash) * (1 - sq);
  out.late = late;
  out.breath = breath;
  out.beat = t * T.beat;

  const face = out.face;
  let gx = 0;
  let gy = 0;
  if (T.gaze === 'dart') {
    // snaps to somewhere new every 0.7 s
    const k = Math.floor(t / 0.7 + f.phase * 0.3);
    gx = held(k, 1) * 2 - 1;
    gy = held(k, 2) - 0.6;
  } else if (T.gaze === 'shy') {
    gx = 0.7 * Math.sin(t * 0.37 + f.phase);
    gy = 0.8;
  }
  face.gx = gx + (f.aim * T.look - gx) * engaged;
  face.gy = gy + (-0.8 * T.look - gy) * engaged + at.gy;
  face.eye = 1 + T.fear.wide * f.fear;
  face.mouth = 1 + th.shout * r;
  face.lid = Math.max(blinkAt(T, t, f.phase), th.squint * w, th.shut * r, T.fear.squint * f.fear);
  face.happy = happy;
  const wound = th.brow * engaged;
  const scared = T.fear.brow * f.fear;
  face.brow = Math.abs(scared) > Math.abs(wound) ? scared : wound;
  return out;
}
