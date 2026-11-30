// The short moves a potion makes now and then (temper.ts says which, mood.ts when): each a
// function of how far through it is, starting and ending at rest, so it can be cut in anywhere.

import type { Move } from './temper';

/** The narrowest a twirl turns a bottle edge on, as a fraction of its width. */
const EDGE = 0.18;

/** A turned width `c` (-1 to 1) never narrower than EDGE: edge on, a bottle keeps a sliver of
 *  itself rather than vanish for a frame. */
function edgeOn(c: number): number {
  return c >= 0 ? Math.max(EDGE, c) : Math.min(-EDGE, c);
}

/** One frame of a move, on top of how the potion carries itself: `lift` off the ground and
 *  `rot` turn as mood.ts has them, `sq` squash (above 0 flattens, below stretches), `flip` its
 *  width turned away (1 facing out, -1 its back, as it twirls), `grow` swollen all over, its eyes
 *  moved (`gx`, `gy` of their room, up is -1), its mouth opened `mouth` wider, its lids `lid`
 *  down, one eye winked (`wink` -1 left, 1 right, 0 none), and `neck` the lean its neck is
 *  thrown aside by (rig/bottle.ts), which is what waggles a sprout on top. */
export interface Step {
  lift: number;
  rot: number;
  sq: number;
  flip: number;
  grow: number;
  gx: number;
  gy: number;
  mouth: number;
  lid: number;
  wink: number;
  neck: number;
}

export function restStep(out: Step = {} as Step): Step {
  out.lift = out.rot = out.sq = out.grow = out.gx = out.gy = out.mouth = out.lid = out.wink = out.neck = 0;
  out.flip = 1;
  return out;
}

/** `s` scaled down to `k` of itself, 0 back at rest. */
export function damp(s: Step, k: number): Step {
  s.lift *= k;
  s.rot *= k;
  s.sq *= k;
  s.grow *= k;
  s.gx *= k;
  s.gy *= k;
  s.mouth *= k;
  s.lid *= k;
  s.neck *= k;
  // a twirl eased back to face us passes edge on: it keeps its sliver there too
  if (s.flip !== 1) s.flip = edgeOn(1 + (s.flip - 1) * k);
  if (k < 0.5) s.wink = 0;
  return s;
}

/** Move `m` `f` (0-1) of the way through, `amp` big. Each starts and ends at rest. */
export function step(m: Move, f: number, amp: number, out: Step): Step {
  const env = Math.sin(Math.PI * f);
  restStep(out);
  switch (m) {
    case 'hops': {
      // two hops, leaning one way then the other, squashed where they touch down between them
      const up = Math.abs(Math.sin(f * Math.PI * 2));
      out.lift = amp * up;
      out.rot = 0.05 * Math.sin(f * Math.PI * 2);
      out.sq = (1 - up) ** 6 * amp * 0.6 * Math.sqrt(env);
      break;
    }
    case 'shiver':
      out.rot = 0.045 * amp * Math.sin(f * Math.PI * 14) * env;
      out.sq = 0.025 * amp * Math.sin(f * Math.PI * 22) * env;
      break;
    case 'stomp':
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
      break;
    case 'rock':
      out.rot = 0.08 * amp * Math.sin(f * Math.PI * 2);
      break;
    case 'twitch': {
      // three jerks from side to side, eyes snapping with them
      const s = Math.sin(f * Math.PI * 6);
      const jerk = Math.sign(s) * Math.abs(s) ** 0.3 * env;
      out.rot = 0.06 * amp * jerk;
      out.lift = 0.025 * amp * Math.abs(s) * env;
      out.gx = jerk;
      break;
    }
    case 'twirl': {
      // a hop and a full turn about its own upright, its back to us half way
      const e = (1 - Math.cos(Math.PI * f)) / 2;
      out.flip = edgeOn(Math.cos(2 * Math.PI * e));
      out.lift = amp * env;
      break;
    }
    case 'slink':
      // sinks low and leans one way then the other, eyes sliding aside, lids down
      out.sq = 0.1 * amp * env;
      out.rot = 0.07 * amp * Math.sin(f * Math.PI * 2);
      out.gx = Math.sin(f * Math.PI * 2);
      out.lid = 0.4 * env;
      break;
    case 'puff': {
      // swells its chest, chin and eyes up, and winks at the top of it
      const held = Math.sqrt(env);
      out.grow = 0.06 * amp * held;
      out.sq = -0.03 * amp * held;
      out.gy = -0.7 * held;
      out.wink = f > 0.4 && f < 0.75 ? 1 : 0;
      break;
    }
    case 'yawn':
      // stretches up, eyes shut, mouth wide, and leans back
      out.sq = -0.06 * amp * env;
      out.mouth = 1.4 * amp * env ** 1.5;
      out.lid = Math.min(1, 1.4 * env);
      out.rot = -0.03 * amp * env;
      break;
    case 'snicker': {
      // shoulders bouncing behind its hand: a quick jiggle, eyes squeezed, a sly grin
      const s = Math.sin(f * Math.PI * 10);
      out.lift = 0.012 * amp * Math.abs(s) * env;
      out.rot = 0.02 * amp * s * env;
      out.lid = 0.75 * env;
      out.mouth = 0.25 * amp * env;
      break;
    }
    case 'waggle':
      // its neck thrown from side to side, the sprout on top waving
      out.neck = 0.25 * amp * Math.sin(f * Math.PI * 8) * env;
      out.rot = 0.015 * amp * Math.sin(f * Math.PI * 4) * env;
      break;
  }
  return out;
}
