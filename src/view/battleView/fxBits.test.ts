import { Graphics, Texture } from 'pixi.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emberBits, glassBits, hitFx, iceBits, killBits, sparkBits } from './fxBits';
import type { FxLayer } from './fxLayer';
import { FxParticles } from './fxParticles';
import { readFxTier } from './impactTier';
import { BITS, type Bit } from './particleAtlas';

const fakeAtlas = (): Record<Bit, Texture> => Object.fromEntries(BITS.map((b) => [b, Texture.WHITE])) as unknown as Record<Bit, Texture>;

/** The bits a call throws, by name. */
function thrown(run: (bits: FxParticles) => void): Bit[] {
  const bits = new FxParticles(fakeAtlas());
  const emit = vi.spyOn(bits, 'emit');
  run(bits);
  return emit.mock.calls.map((c) => c[0]);
}

describe('what the commonest effects throw', () => {
  afterEach(() => readFxTier(() => 'high'));

  it('sparks a landing shot with two glints, none on the saver level', () => {
    expect(thrown((b) => sparkBits(b, 10, 20))).toEqual(['spark', 'glint', 'glint']);
    readFxTier(() => 'saver');
    expect(thrown((b) => sparkBits(b, 10, 20))).toEqual(['spark']);
  });

  it('throws the same bits for the same hit', () => {
    const at = (bits: FxParticles) => (bits.layer as unknown as { particleChildren: { x: number }[] }).particleChildren.map((p) => p.x);
    const a = new FxParticles(fakeAtlas());
    const b = new FxParticles(fakeAtlas());
    sparkBits(a, 10, 20);
    sparkBits(b, 10, 20);
    a.update(0.1);
    b.update(0.1);
    expect(at(a)).toEqual(at(b));
  });

  it('breaks a wreck into three puffs and its parts, bigger for a boss', () => {
    const plain = thrown((b) => killBits(b, 0, 0, 'plain', 4, 0.6));
    expect(plain.slice(0, 3)).toEqual(['smoke', 'smoke', 'smoke']);
    expect(new Set(plain.slice(3))).toEqual(new Set(['spring', 'screw', 'brass', 'gear']));
    const size = (tier: 'plain' | 'boss') => {
      const bits = new FxParticles(fakeAtlas());
      const emit = vi.spyOn(bits, 'emit');
      killBits(bits, 0, 0, tier, 1, 0.6);
      return emit.mock.calls[0][3].size;
    };
    expect(size('boss')).toBeGreaterThan(size('plain'));
  });

  it('throws embers, ice and glass, thinned on the low level', () => {
    expect(thrown((b) => emberBits(b, 0, 0, 60, 0.5))).toEqual(Array(6).fill('ember'));
    expect(thrown((b) => iceBits(b, 0, 0, 0.5))).toEqual(Array(6).fill('shard'));
    expect(thrown((b) => glassBits(b, 0, 0))).toEqual(Array(12).fill('shard'));
    readFxTier(() => 'low');
    expect(thrown((b) => glassBits(b, 0, 0))).toEqual(Array(6).fill('shard'));
  });
});

describe('a shot\'s hit', () => {
  /** A layer whose bits are `ready` or not, its drawn effects and its thrown bits. */
  function hit(kind: 'fire' | 'ice' | 'poison', ready: boolean) {
    const bits = new FxParticles(ready ? fakeAtlas() : null);
    const emit = vi.spyOn(bits, 'emit');
    const effect = vi.fn();
    hitFx({ effect, bits } as unknown as FxLayer, kind, 300, 400, 60);
    // the drawn part draws without failing
    for (const c of effect.mock.calls) c[1](new Graphics(), 0.5);
    return { effects: effect.mock.calls.map((c) => c[2]), bits: emit.mock.calls.map((c) => c[0]) };
  }

  it('throws the fire\'s embers and the ice\'s shards as bits, the fire on the ground', () => {
    expect(hit('fire', true)).toEqual({ effects: [true], bits: Array(6).fill('ember') });
    expect(hit('ice', true)).toEqual({ effects: [false], bits: Array(6).fill('shard') });
  });

  it('draws the rest, and all of it without bits', () => {
    expect(hit('poison', true)).toEqual({ effects: [false], bits: [] });
    expect(hit('fire', false)).toEqual({ effects: [true], bits: [] });
  });
});
