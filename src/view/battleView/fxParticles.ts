// The battle's flying bits (sparks, glints, smoke, the clockwork's parts, shards, embers, chips) as
// particles of one baked atlas (particleAtlas.ts) in one ParticleContainer: thrown, falling, spun
// and faded each frame by number alone, all drawn in one batch and counted as one display object.
// Kept particles go back to a pool. Where there is no atlas (the tests) `ready` is false and the
// effects draw their shapes instead.

import { Container, Particle, ParticleContainer } from 'pixi.js';
import { type Bit, CELL, particleAtlas } from './particleAtlas';

/** How one bit flies: everything but where it starts has a default. */
export interface Throw {
  /** Speed across and down, in design pixels a second. */
  vx?: number;
  vy?: number;
  /** Pull down, in design pixels a second squared. */
  fall?: number;
  /** Turns a second, and the turn it starts at. */
  spin?: number;
  turn?: number;
  /** Seconds it lasts. */
  life: number;
  /** How wide it is at the start and at the end, in design pixels. */
  size: number;
  end?: number;
  tint?: number;
  /** Its opacity at full strength; it fades over the last 40% of its life. */
  alpha?: number;
  /** Share of its speed kept each second (1: none lost). */
  drag?: number;
}

interface Mote {
  p: Particle;
  vx: number;
  vy: number;
  fall: number;
  spin: number;
  t: number;
  life: number;
  s0: number;
  s1: number;
  a: number;
  drag: number;
}

/** Bits in the air at most: past it a new one takes the oldest one's place. */
export const MAX_MOTES = 400;

export class FxParticles {
  /** What goes into the view where they fly: their one container, or an empty one without an atlas. */
  readonly layer: Container;
  private readonly box: ParticleContainer | null;
  private readonly motes: Mote[] = [];
  private readonly spare: Particle[] = [];

  constructor(private readonly atlas = particleAtlas()) {
    this.box = atlas
      ? new ParticleContainer({ texture: atlas.spark, dynamicProperties: { position: true, rotation: true, vertex: true, color: true, uvs: true } })
      : null;
    this.layer = this.box ?? new Container();
    this.layer.label = 'particles';
  }

  /** Whether bits can be thrown (else the effects draw shapes). */
  get ready(): boolean {
    return this.box !== null;
  }

  /** How many are in the air. */
  get count(): number {
    return this.motes.length;
  }

  /** Throws a `bit` from (x, y) as `how` says. */
  emit(bit: Bit, x: number, y: number, how: Throw): void {
    const { box, atlas } = this;
    if (!box || !atlas) return;
    if (this.motes.length >= MAX_MOTES) this.drop(0);
    const p = this.spare.pop() ?? new Particle({ texture: atlas[bit], anchorX: 0.5, anchorY: 0.5 });
    p.texture = atlas[bit];
    p.x = x;
    p.y = y;
    p.rotation = how.turn ?? 0;
    p.tint = how.tint ?? 0xffffff;
    p.alpha = how.alpha ?? 1;
    p.scaleX = p.scaleY = how.size / CELL;
    box.addParticle(p);
    this.motes.push({
      p,
      vx: how.vx ?? 0,
      vy: how.vy ?? 0,
      fall: how.fall ?? 0,
      spin: how.spin ?? 0,
      t: 0,
      life: how.life,
      s0: how.size / CELL,
      s1: (how.end ?? how.size) / CELL,
      a: how.alpha ?? 1,
      drag: how.drag ?? 1,
    });
  }

  /** Moves every bit on by `dt` seconds and lets go of the ones that are over. */
  update(dt: number): void {
    const box = this.box;
    if (!box) return;
    const motes = this.motes;
    let n = 0;
    for (const m of motes) {
      m.t += dt;
      if (m.t >= m.life) {
        box.removeParticle(m.p);
        this.spare.push(m.p);
        continue;
      }
      motes[n++] = m;
      const k = m.drag === 1 ? 1 : Math.pow(m.drag, dt);
      m.vx *= k;
      m.vy = m.vy * k + m.fall * dt;
      const p = m.p;
      p.x += m.vx * dt;
      p.y += m.vy * dt;
      p.rotation += m.spin * dt;
      const q = m.t / m.life;
      p.scaleX = p.scaleY = m.s0 + (m.s1 - m.s0) * q;
      p.alpha = m.a * (q < 0.6 ? 1 : (1 - q) / 0.4);
    }
    motes.length = n;
  }

  /** Lets go of every bit (a new battle). */
  clear(): void {
    while (this.motes.length) this.drop(this.motes.length - 1);
  }

  private drop(i: number): void {
    const [m] = this.motes.splice(i, 1);
    this.box?.removeParticle(m.p);
    this.spare.push(m.p);
  }
}

/** A small deterministic run of numbers 0..1 from a start, so the same hit throws the same bits
 *  (the shots and the visual baselines stay still); nothing in the battle's logic reads it. */
export function dice(seed: number): () => number {
  let a = Math.floor(seed * 9973) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
