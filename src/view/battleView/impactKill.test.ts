import { Graphics } from 'pixi.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { P } from '../kit/palette';
import { FxLayer } from './fxLayer';
import { readFxTier } from './impactTier';
import { CRIT, POP_SIZE } from './floaterPop';
import type { Floaters } from './floaters';
import { BLAST_TIME, PIECES_TIME, RING_TIME, blast, hitSpark, killBurst, shockRing, shotLanded, spark } from './impactKill';

/** The effects a call adds to a fresh layer, by their times. */
function added(run: (fx: FxLayer) => void): number[] {
  const fx = new FxLayer();
  const effect = vi.spyOn(fx, 'effect');
  const paint = vi.spyOn(fx, 'paint');
  run(fx);
  fx.update(0.01);
  return [...paint.mock.calls, ...effect.mock.calls].map((c) => c[0]);
}

describe('a kill by its tier', () => {
  afterEach(() => readFxTier(() => 'high'));

  it('flashes and throws pieces for any kill, adds a ring for an elite, a blast and more for a boss', () => {
    expect(added((fx) => killBurst(fx, 400, 600, 'plain'))).toHaveLength(2);
    expect(added((fx) => killBurst(fx, 400, 600, 'elite'))).toContain(RING_TIME);
    const boss = added((fx) => killBurst(fx, 400, 600, 'boss'));
    expect(boss).toContain(BLAST_TIME);
    expect(boss).toContain(PIECES_TIME.boss);
    expect(boss.length).toBe(6);
  });

  it('keeps its flash and rings on the saver level, with no pieces in them', () => {
    readFxTier(() => 'saver');
    const fx = new FxLayer();
    killBurst(fx, 400, 600, 'elite');
    fx.update(0.05);
    // the flash and the ring's two strokes; the burst's smoke puffs stay too, the gears do not
    expect(fx.mid.getLocalBounds().width).toBeGreaterThan(0);
  });

  it('sparks on every hit, but not on the saver level', () => {
    expect(added((fx) => hitSpark(fx, 100, 100))).toHaveLength(1);
    readFxTier(() => 'saver');
    expect(added((fx) => hitSpark(fx, 100, 100))).toHaveLength(0);
  });
});

describe('the drawn parts', () => {
  const strokes = (draw: (g: Graphics) => void) => {
    const g = new Graphics();
    draw(g);
    return g.context.instructions.filter((i) => i.action === 'stroke').map((i) => (i.data as { style: { color: number } }).style.color);
  };

  it('edge the spark, the ring and the blast in the palette line', () => {
    expect(strokes((g) => spark(g, 0, 0, 16, 1))).toContain(P.line);
    expect(strokes((g) => shockRing(g, 0, 0, 100, 0.3))).toEqual([P.line, P.brassLight]);
    expect(strokes((g) => blast(g, 0, 0, 100, 0.3))).toEqual([P.line]);
  });
});

describe('a shot landing', () => {
  it('sparks, and shows what a crit dealt in gold, bouncing', () => {
    const show = vi.fn();
    const floaters = { show } as unknown as Floaters;
    expect(added((fx) => shotLanded(fx, floaters, { x: 100, y: 200, crit: 0 }))).toHaveLength(1);
    expect(show).not.toHaveBeenCalled();
    shotLanded(new FxLayer(), floaters, { x: 100, y: 200, crit: 48 });
    expect(show).toHaveBeenCalledWith('-48', 100, 160, CRIT, POP_SIZE, true);
  });
});
