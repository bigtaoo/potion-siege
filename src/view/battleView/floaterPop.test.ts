import { describe, expect, it } from 'vitest';
import { CRIT, POP_SIZE, bounce, heavyFrom } from './floaterPop';
import { Floaters } from './floaters';

describe('the numbers that pop', () => {
  it('grow from half to a peak over their size, then settle back', () => {
    expect(bounce(0)).toBe(0.5);
    expect(bounce(0.1)).toBeCloseTo(1.35);
    expect(bounce(0.15)).toBeLessThan(1.35);
    expect(Math.abs(bounce(0.6) - 1)).toBeLessThan(0.02);
    expect(bounce(2)).toBeCloseTo(1);
  });

  it('pop a flask hit at half again the middle one, and nothing out of a single hit', () => {
    expect(heavyFrom([])).toBe(Infinity);
    expect(heavyFrom([40])).toBe(Infinity);
    expect(heavyFrom([10, 30])).toBe(15);
    expect(heavyFrom([30, 10, 10, 80])).toBe(15);
    expect(heavyFrom([20, 20, 20])).toBe(30);
  });

  it('bounce on the floaters as they come up, and a plain note on the same one does not', () => {
    const f = new Floaters();
    f.show('-120', 100, 100, CRIT, POP_SIZE, true);
    const [n] = f.children;
    expect(n.scale.x).toBeCloseTo(POP_SIZE * 0.5);
    f.update(0.1);
    expect(n.scale.x).toBeCloseTo(POP_SIZE * 1.35);
    f.update(0.5);
    expect(n.scale.x).toBeCloseTo(POP_SIZE, 1);
    f.hideAll();
    f.show('-5', 100, 100, CRIT, 1.3);
    expect(f.children).toHaveLength(1);
    f.update(0.1);
    expect(n.scale.x).toBe(1.3);
  });
});
