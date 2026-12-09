// A living potion. The bottle and its face are art; everything that moves is drawn over it (feet,
// arms, the flame from its neck, its lids, in potionMarks.ts) or cut from it (its neck, and for
// some its eyes and mouth: rig/bottle.ts, face.ts), so one picture gives idle, throw and merge
// motion, each kind moving in its own temper (temper.ts).

import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import type { HeroKind } from '../sim/types';
import { SpriteLayer } from './art';
import { marksRest, marksShown, newMarks, poseFace, type Marks } from './face';
import { type Face, type Feel, mood, newMood } from './mood';
import { laySurface, type Slosh, type Surface } from './potionGlass';
import { layTwinkle, SHINE } from './potionTwinkle';
import { limbFrame, markFrame, REF, restingLids } from './potionFrames';
import { drawFace, drawFeet, drawFront, drawMark, neckAt } from './potionMarks';
import { bendBottle, bottleRig, markOn } from './rig/bottle';
import { wearCrown } from './starForm';
import { type Temper, temper } from './temper';

export { INK, snowflake, star } from './potionMarks';

/** How one kind of potion looks. Positions are fractions of the body art (0,0 top left). */
export interface PotionLook {
  kind: HeroKind;
  /** How it carries itself, if not as its kind does (temper.ts). */
  temper?: Temper;
  body: Texture;
  eyes: [number, number][];
  /** Eye half-size as fractions of the art's width and height. */
  eyeSize: [number, number];
  /** Eyelids: the colour of the liquid around the eyes. */
  lid: number;
  limb: number;
  /** What rises from its neck: the element mark. */
  mark: 'flame' | 'frost' | 'spark' | 'star' | 'acid' | 'wind' | 'ray' | 'drop' | 'sprout';
  /** Outer, middle and core colour of the mark (and of its thrown vials). */
  glow: [number, number, number];
  neck: [number, number];
  /** Height relative to the other potions, so a wide bottle does not crowd its cell. */
  size?: number;
  /** Where its liquid's surface is, for the bright line on it (potionGlass.ts); none without one. */
  surface?: Surface;
}

/** Where and how a potion is drawn this frame. */
export interface PotionPose {
  x: number;
  feet: number;
  height: number;
  alpha: number;
  dim: boolean;
  phase: number;
  time: number;
  /** 0-1: how far the throwing arm is drawn back before the next throw. */
  wind: number;
  /** Seconds since its last throw. */
  since: number;
  /** Seconds since it appeared; it pops in over the first 0.4 s. */
  pop: number;
  /** It appeared out of a merge (not flown in from a summon, nor there from the start). */
  fused?: boolean;
  /** Fixed tilt in radians instead of the idle sway (pouring into another potion). */
  tilt?: number;
  /** Squash and stretch on top of the breathing: above 0 flattens it, below 0 stretches it up. */
  squash?: number;
  /** Extra turn in radians on top of the sway (wobbling as a merge lands in it). */
  spin?: number;
  /** -1 to 1: which way (left or right on the screen) it throws, so it leans that way. */
  aim?: number;
  /** 0-1: how many foes are at the wall, which some potions fret over. */
  fear?: number;
  /** The battle is won: some potions dance. */
  won?: boolean;
  /** It stands behind the others of its cell, so it is a little darker. */
  back?: boolean;
  /** Drawn once on a page that does not animate it (stillPotion): no twinkle, which would stay. */
  still?: boolean;
  /** Its level, 1-3: at two and three stars it wears a crown on its mouth (starForm.ts). */
  star?: number;
}

/** A potion behind the others of its cell is this much darker. */
const BACK_TINT = 0xdcd6d2;

/** Scale of something appearing `pop` seconds ago: grows from nothing, overshoots, settles. */
export function popScale(pop: number): number {
  if (pop >= 0.4) return 1;
  if (pop <= 0) return 0;
  const p = pop / 0.4;
  return 1 - (1 - p) ** 4 * Math.cos(p * Math.PI * 2.5);
}

/** How hard it is still recoiling from its last throw, 1 at release down to 0. */
export function recoil(since: number): number {
  return since < 0.4 ? (1 - since / 0.4) ** 2 : 0;
}

/** Where the throwing hand is at the moment of release, relative to the feet, for a potion
 *  `height` tall: thrown vials start from here. */
export function throwingHand(look: PotionLook, height: number): { x: number; y: number } {
  height *= look.size ?? 1;
  const bw = (height * look.body.width) / look.body.height;
  return { x: 0.37 * bw - 0.02 * height, y: -height * (0.1 + 0.38 + 0.36 + 0.14) };
}

/**
 * A potion's body art with its feet behind it and its mark and arms in front. In a layer it shows
 * the kept frames of its loops for its time (potionFrames.ts), scaled to its size: its feet and
 * mark always (a throw scales the mark up around the neck), its arms while it idles. Its
 * breathing, sway and hop ride on the transform. Its arms wind up, recoil and blink drawn
 * afresh; a still one draws everything afresh.
 */
class PotionFigure extends Container {
  private readonly back = new Graphics();
  private readonly body = new Sprite();
  /** The bottle cut into parts, for a kind whose bottle bends (rig/bottle.ts). */
  private readonly bend = new SpriteLayer();
  /** The bright line on its liquid, kept level as it sways. */
  private readonly surface = new Sprite();
  private readonly slosh: Slosh = { t: 0, w: 0, r: 0, turn: 0, flip: 1 };
  /** The crown of a two or three star one, on its mouth: the foot of its mark rises out of it. */
  private readonly crown = new Graphics();
  private readonly mark = new Graphics();
  /** Its lids, brows and happy squint, moved along as its eyes slide. */
  private readonly lids = new Graphics();
  private readonly front = new Graphics();
  /** A glint now and then on its glass (potionTwinkle.ts), over all the rest. */
  private readonly twinkle = new Sprite();
  /** The contexts it draws its own strokes into; the kept frames are swapped in over them. */
  private readonly own = { back: this.back.context, mark: this.mark.context, lids: this.lids.context, front: this.front.context };
  private readonly feel: Feel = { t: 0, phase: 0, w: 0, r: 0, pop: 0, fused: false, pour: false, fear: 0, won: false, aim: 0 };
  private readonly mood = newMood();
  private readonly marks = newMarks();
  private readonly slid = { x: 0, y: 0 };
  /** What its own lids context holds: the potion, height and marks last drawn into it. */
  private readonly drawnLids: { look: PotionLook | null; bh: number; marks: Marks } = { look: null, bh: 0, marks: newMarks() };

  constructor() {
    super();
    this.body.anchor.set(0.5, 1);
    this.addChild(this.back, this.body, this.bend, this.surface, this.mark, this.lids, this.front, this.crown, this.twinkle);
  }

  /** `kept`: whether it may show the kept frames. */
  draw(look: PotionLook, pose: PotionPose, kept = false): void {
    const t = pose.time + pose.phase * 0.77;
    const bh = pose.height * (look.size ?? 1);
    const lift = bh * 0.1;
    const w = pose.wind;
    const r = recoil(pose.since);

    // its breathing, sway, fidgets and throw, each kind in its own temper (mood.ts): drawing back
    // squashes and leans away, the release hops and stretches up
    const f = this.feel;
    f.t = t;
    f.phase = pose.phase;
    f.w = w;
    f.r = r;
    f.pop = pose.pop;
    f.fused = pose.fused ?? false;
    // pouring into another potion it makes no move of its own
    f.pour = pose.tilt !== undefined;
    f.fear = pose.fear ?? 0;
    f.won = pose.won ?? false;
    f.aim = pose.aim ?? 0;
    const T = look.temper ?? temper(look.kind);
    const m = mood(T, f, this.mood);
    // the feet, arms and mark keep its beat
    const beat = m.beat;
    const grow = popScale(pose.pop);
    const jiggle = pose.pop < 0.4 ? 1 + 0.1 * (1 - pose.pop / 0.4) * Math.sin(pose.pop * 40) : 1;
    this.position.set(pose.x, pose.feet - m.lift * bh);
    const sq = pose.squash ?? 0;
    this.scale.set(grow * jiggle * (1 + sq) * m.sx, (grow / jiggle) * (1 - sq) * m.sy);
    this.rotation = (pose.tilt ?? m.rot) + (pose.spin ?? 0) + m.turn;
    this.alpha = pose.alpha;
    this.tint = pose.dim ? 0x5a5a5a : pose.back ? BACK_TINT : 0xffffff;

    // The bottle: one picture, or its parts bent about their joints so its neck lags its bulb.
    // The parts overlap where the neck meets the bulb and the lip the neck, so a see-through
    // bottle (the ghost left where a drag began, a pair fading out of a merge) would show those
    // bands laid over themselves: that one is drawn as the one picture it was cut from.
    const rig = pose.alpha < 1 ? undefined : bottleRig(look.kind, look.body);
    this.body.visible = !rig;
    this.bend.visible = rig !== undefined;
    const slid = this.slid;
    slid.x = slid.y = 0;
    if (rig) {
      bendBottle(rig, { t, w, r, late: m.late, breath: m.breath });
      poseFace(rig, m.face, slid);
      this.bend.begin();
      rig.draw(this.bend, { x: 0, y: -lift, h: bh, rot: 0, sx: 1, sy: 1 });
      this.bend.end();
    } else {
      this.body.texture = look.body;
      this.body.position.set(0, -lift);
      this.body.scale.set(bh / look.body.height);
    }

    // the liquid keeps level and sloshes; it has run out of a pouring potion
    const sf = look.surface;
    this.surface.visible = sf !== undefined && pose.tilt === undefined;
    if (sf && this.surface.visible) {
      const sl = this.slosh;
      sl.t = t;
      sl.w = w;
      sl.r = r;
      sl.turn = this.rotation;
      sl.flip = Math.sign(this.scale.x || 1);
      laySurface(this.surface, sf, rig, rig ?? look.body, bh, lift, look.glow[2], sl);
    }

    // not on a dimmed, see-through or pouring one, nor on a bottle whose window isn't measured
    const shine = SHINE[look.kind];
    if (shine && !pose.still && !pose.dim && pose.alpha === 1 && pose.tilt === undefined) layTwinkle(this.twinkle, shine, rig, rig ?? look.body, bh, lift, t, pose.phase);
    else this.twinkle.visible = false;

    const frame = kept ? limbFrame(look, beat) : null;
    const size = frame ? bh / REF : 1;
    this.face(look, T.droop, m.face, pose.dim, rig ? bh / rig.height : 0, bh, frame ? size : 0);
    this.back.scale.set(size);
    if (frame) this.back.context = frame.back;
    else {
      this.back.context = this.own.back;
      drawFeet(this.back, look, beat, bh);
    }

    // the mark out of the neck flares up with a throw and stays upright as a flame or a wind
    // would; it goes out while pouring. A crown sits on the neck under it.
    this.mark.visible = pose.tilt === undefined;
    const crowned = (pose.star ?? 1) > 1;
    const [nx, ny] = this.mark.visible || crowned ? (rig ? markOn(rig, look.neck, bh, lift) : neckAt(look, bh)) : [0, 0];
    wearCrown(this.crown, look.kind, pose.star ?? 1, nx, ny, (bh * look.body.width) / look.body.height);
    if (this.mark.visible) {
      this.mark.position.set(nx, ny - r * bh * 0.07);
      this.mark.scale.set(size * (1 + 0.45 * r + 0.2 * w));
      // mirrored half way through a twirl, it turns the other way to stay upright
      this.mark.rotation = look.mark === 'flame' || look.mark === 'wind' ? -this.rotation * Math.sign(this.scale.x || 1) : 0;
      if (frame) this.mark.context = markFrame(look, beat);
      else {
        this.mark.context = this.own.mark;
        drawMark(this.mark, look, beat, bh);
      }
    }

    if (frame && w === 0 && r === 0) {
      this.front.context = frame.front;
      this.front.scale.set(size);
      return;
    }
    this.front.context = this.own.front;
    this.front.scale.set(1);
    drawFront(this.front, look, { t: beat, bh, w, r });
  }

  /** Its lids, brows and happy squint over its eyes, wherever they have slid (`kp` art pixels to
   *  the figure's), none dimmed. Lids hung `droop` at rest are a kept frame `size` times REF, if
   *  it may show one (`size` above 0). */
  private face(look: PotionLook, droop: number, face: Face, dim: boolean, kp: number, bh: number, size: number): void {
    const marks = this.marks;
    marks.lid = dim ? 0 : face.lid;
    marks.happy = !dim && face.happy;
    marks.wink = dim ? 0 : face.wink;
    marks.brow = dim ? 0 : face.brow;
    // only cut eyes swell: over the one picture its lids keep to the eyes as drawn
    marks.eye = kp > 0 ? Math.max(1, face.eye) : 1;
    const lids = this.lids;
    lids.visible = marksShown(marks);
    if (!lids.visible) return;
    lids.position.set(this.slid.x * kp, this.slid.y * kp);
    if (size > 0 && marksRest(marks, droop)) {
      lids.context = restingLids(look, droop);
      lids.scale.set(size);
      return;
    }
    lids.context = this.own.lids;
    lids.scale.set(1);
    // its own lids hold the last ones drawn: the same again is left as it is, not tessellated anew
    const had = this.drawnLids;
    if (had.look === look && had.bh === bh && sameMarks(had.marks, marks)) return;
    had.look = look;
    had.bh = bh;
    Object.assign(had.marks, marks);
    drawFace(lids, look, bh, marks);
  }
}

function sameMarks(a: Marks, b: Marks): boolean {
  return a.lid === b.lid && a.happy === b.happy && a.wink === b.wink && a.brow === b.brow && a.eye === b.eye && a.dx === b.dx && a.dy === b.dy;
}

/** One potion drawn once in a pose, for a page that does not animate it: with no twinkle, which
 *  would stay open there. */
export function stillPotion(look: PotionLook, pose: PotionPose): Container {
  const p = new PotionFigure();
  p.draw(look, { ...pose, still: true });
  return p;
}

/** Potions reused frame to frame: begin(), put() each one, end(). */
export class PotionLayer extends Container {
  private used = 0;

  begin(): void {
    this.used = 0;
  }

  put(look: PotionLook, pose: PotionPose): void {
    let p = this.children[this.used] as PotionFigure | undefined;
    if (!p) {
      p = new PotionFigure();
      this.addChild(p);
    }
    this.used++;
    p.visible = true;
    p.draw(look, pose, true);
  }

  end(): void {
    for (let i = this.used; i < this.children.length; i++) this.children[i].visible = false;
  }
}
