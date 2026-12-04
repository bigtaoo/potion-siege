import './layout/measure';
import { Text } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { clearWords } from './hudUpright';
import { DESIGN_W } from './viewport';

function text(words: string, x: number, ax: number, size = 56): Text {
  const t = new Text({ text: words, style: { fontSize: size } });
  t.anchor.set(ax, 0.5);
  t.position.set(x, 60);
  return t;
}

const right = (t: Text): number => t.x + t.width * (1 - t.anchor.x);
const left = (t: Text): number => t.x - t.width * t.anchor.x;

describe('clearWords', () => {
  it('leaves a short wave in the middle and the stage at full size', () => {
    const gold = text('50', 130, 0);
    const wave = text('Wave 1/6', 0, 0.5);
    const stage = text('Stage 1', 955, 1, 44);
    clearWords(gold, wave, stage, 1);
    expect(wave.x).toBe(DESIGN_W / 2);
    expect(stage.scale.x).toBe(1);
  });

  it('steps a long wave left of a long stage', () => {
    const gold = text('50', 130, 0);
    const wave = text('Wave 21', 0, 0.5);
    const stage = text('Endless Mode', 955, 1, 44);
    clearWords(gold, wave, stage, 1);
    expect(wave.x).toBeLessThan(DESIGN_W / 2);
    expect(right(wave)).toBeLessThan(left(stage));
    expect(left(wave)).toBeGreaterThan(right(gold));
    expect(stage.scale.x).toBe(1);
  });

  it('narrows the stage when the gold leaves the wave no room either', () => {
    const gold = text('123456789', 130, 0);
    const wave = text('Endless wave 210', 0, 0.5);
    const stage = text('Endless Mode', 955, 1, 44);
    clearWords(gold, wave, stage, 1);
    expect(stage.scale.x).toBeLessThan(1);
    expect(stage.scale.x).toBeGreaterThanOrEqual(0.5);
    expect(left(wave)).toBeGreaterThan(right(gold));
  });

  it('goes by the wave at rest while its bump has it bigger', () => {
    const gold = text('50', 130, 0);
    const a = text('Wave 21', 0, 0.5);
    const b = text('Wave 21', 0, 0.5);
    b.scale.set(1.3);
    const stage = text('Endless Mode', 955, 1, 44);
    clearWords(gold, a, stage, 1);
    clearWords(gold, b, stage, 1, 1, 1.3);
    expect(b.x).toBeCloseTo(a.x);
  });
});
