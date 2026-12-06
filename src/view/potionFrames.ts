// A potion's strokes drawn once per frame of its idle loop and kept: a figure swaps in the frame
// for its time instead of tessellating its strokes again every frame. The feet and arms are kept
// over LOOP and swapped in only while the figure idles; the mark, which runs slower, over its own
// MARK_LOOP, and is always the kept one (a throw scales it up). The frames are drawn at REF body
// height and scaled to the figure, each the first time it is asked for. So are the lids a smug,
// sly or sleepy potion hangs low at rest (temper.ts droop).

import { Graphics, type GraphicsContext } from 'pixi.js';
import type { PotionLook } from './potion';
import { newMarks } from './face';
import { drawFace, drawFeet, drawFront, drawMark, LOOP, MARK_LOOP } from './potionMarks';

/** Frames in a loop: about 24 a second. */
export const FRAMES = 48;
/** Frames in the mark's loop, at the same rate. */
export const MARK_FRAMES = Math.round((FRAMES * MARK_LOOP) / LOOP);
/** The body height the frames are drawn at. */
export const REF = 100;

/** Feet and the idle arms. */
export interface LimbFrame {
  back: GraphicsContext;
  front: GraphicsContext;
}

const kept = new WeakMap<PotionLook, (LimbFrame | undefined)[]>();
const marks = new WeakMap<PotionLook, (GraphicsContext | undefined)[]>();

/** Which of `count` frames of a `loop` seconds long `t` falls in. */
function frameOf(t: number, loop: number, count: number): number {
  const k = t / loop;
  return Math.min(count - 1, Math.floor((k - Math.floor(k)) * count));
}

/** The frame of `look`'s idle loop at time `t`. */
export function limbFrame(look: PotionLook, t: number): LimbFrame {
  let frames = kept.get(look);
  if (!frames) kept.set(look, (frames = []));
  const i = frameOf(t, LOOP, FRAMES);
  let frame = frames[i];
  if (!frame) {
    const at = (i * LOOP) / FRAMES;
    const [back, front] = [new Graphics(), new Graphics()];
    drawFeet(back, look, at, REF);
    drawFront(front, look, { t: at, bh: REF, w: 0, r: 0 });
    frame = frames[i] = { back: back.context, front: front.context };
  }
  return frame;
}

/** The frame of `look`'s mark at the figure's time `t`. */
export function markFrame(look: PotionLook, t: number): GraphicsContext {
  let frames = marks.get(look);
  if (!frames) marks.set(look, (frames = []));
  const i = frameOf(t, MARK_LOOP, MARK_FRAMES);
  let frame = frames[i];
  if (!frame) {
    const g = new Graphics();
    drawMark(g, look, (i * MARK_LOOP) / MARK_FRAMES, REF);
    frame = frames[i] = g.context;
  }
  return frame;
}

const lids = new WeakMap<PotionLook, Map<number, GraphicsContext>>();

/** Its lids hung `lid` of the way down and nothing else on its face, at REF: how a smug, sly or
 *  sleepy potion rests (temper.ts droop). */
export function restingLids(look: PotionLook, lid: number): GraphicsContext {
  let byLid = lids.get(look);
  if (!byLid) lids.set(look, (byLid = new Map()));
  let ctx = byLid.get(lid);
  if (!ctx) {
    const g = new Graphics();
    drawFace(g, look, REF, { ...newMarks(), lid });
    byLid.set(lid, (ctx = g.context));
  }
  return ctx;
}
