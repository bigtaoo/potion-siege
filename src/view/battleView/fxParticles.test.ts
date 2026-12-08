import { Container, type Particle, type ParticleContainer, Texture } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { FxParticles, MAX_MOTES, dice } from './fxParticles';
import { BITS, type Bit, CELL } from './particleAtlas';

/** An atlas of plain white frames, as the baked one is all of one texture. */
const fakeAtlas = (): Record<Bit, Texture> => Object.fromEntries(BITS.map((b) => [b, Texture.WHITE])) as unknown as Record<Bit, Texture>;

const box = (bits: FxParticles) => (bits.layer as ParticleContainer).particleChildren as Particle[];

describe('the battle\'s flying bits', () => {
  it('throws nothing without an atlas, into an empty layer', () => {
    const bits = new FxParticles(null);
    expect(bits.ready).toBe(false);
    bits.emit('spark', 1, 2, { life: 1, size: 10 });
    bits.update(0.1);
    expect(bits.count).toBe(0);
    expect(bits.layer).toBeInstanceOf(Container);
    expect(bits.layer.label).toBe('particles');
  });

  it('throws a bit where it starts, its size a share of the frame, as one container', () => {
    const bits = new FxParticles(fakeAtlas());
    expect(bits.ready).toBe(true);
    bits.emit('gear', 100, 200, { life: 1, size: CELL / 2, tint: 0xff0000, alpha: 0.5, turn: 1 });
    const [p] = box(bits);
    expect(bits.count).toBe(1);
    expect([p.x, p.y, p.scaleX, p.tint, p.alpha, p.rotation]).toEqual([100, 200, 0.5, 0xff0000, 0.5, 1]);
  });

  it('flies, falls, spins, grows to its end size and fades over the last of its life', () => {
    const bits = new FxParticles(fakeAtlas());
    bits.emit('smoke', 0, 0, { vx: 100, vy: -100, fall: 200, spin: 2, life: 1, size: CELL, end: 0 });
    bits.update(0.5);
    const [p] = box(bits);
    expect(p.x).toBeCloseTo(50);
    expect(p.y).toBeCloseTo(0);
    expect(p.rotation).toBeCloseTo(1);
    expect(p.scaleX).toBeCloseTo(0.5);
    expect(p.alpha).toBe(1);
    bits.update(0.3);
    expect(p.alpha).toBeCloseTo(0.5);
  });

  it('loses speed to drag', () => {
    const bits = new FxParticles(fakeAtlas());
    bits.emit('ember', 0, 0, { vx: 100, drag: 0.25, life: 2, size: 10 });
    bits.update(0.5);
    // half of a second keeps half of the speed: 50 a second over it
    expect(box(bits)[0].x).toBeCloseTo(25);
  });

  it('lets go of a bit when its life is over and throws the next on it', () => {
    const bits = new FxParticles(fakeAtlas());
    bits.emit('spark', 0, 0, { life: 0.1, size: 10 });
    const [p] = box(bits);
    bits.update(0.2);
    expect(bits.count).toBe(0);
    expect(box(bits)).toHaveLength(0);
    bits.emit('chip', 5, 5, { life: 1, size: 10 });
    expect(box(bits)[0]).toBe(p);
    expect(p.texture).toBe(Texture.WHITE);
  });

  it('keeps at most so many in the air, the oldest giving way', () => {
    const bits = new FxParticles(fakeAtlas());
    for (let i = 0; i <= MAX_MOTES; i++) bits.emit('spark', i, 0, { life: 1, size: 10 });
    expect(bits.count).toBe(MAX_MOTES);
    expect(box(bits)[0].x).toBe(1);
    bits.clear();
    expect(bits.count).toBe(0);
    expect(box(bits)).toHaveLength(0);
  });

  it('rolls the same numbers from the same start, all from 0 to 1', () => {
    const a = dice(12.5);
    const b = dice(12.5);
    const run = Array.from({ length: 50 }, () => a());
    expect(run).toEqual(Array.from({ length: 50 }, () => b()));
    expect(Math.min(...run)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...run)).toBeLessThan(1);
    expect(dice(3)()).not.toBe(dice(4)());
  });
});
