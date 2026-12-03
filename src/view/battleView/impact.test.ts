import { afterEach, describe, expect, it } from 'vitest';
import { HITSTOP, Impact, SHAKE_MAX, SHAKE_TIME, SLOW_PACE, SLOW_TIME } from './impact';
import { particles, readFxTier, trims } from './impactTier';

describe('the shake', () => {
  it('moves the screen at most SHAKE_MAX for SHAKE_TIME, dying away, then holds it still', () => {
    const im = new Impact();
    im.shake(40);
    const peak = im.update(0.001, () => 1).x;
    expect(peak).toBeLessThanOrEqual(SHAKE_MAX);
    expect(peak).toBeGreaterThan(SHAKE_MAX * 0.9);
    const later = im.update(SHAKE_TIME / 2, () => 1).x;
    expect(later).toBeLessThan(peak);
    expect(im.update(SHAKE_TIME, () => 1)).toEqual({ x: 0, y: 0 });
  });

  it('keeps the stronger of two shakes and does not shake when the player stilled it', () => {
    const im = new Impact();
    im.shake(5);
    im.shake(2);
    expect(im.update(0, () => 1).x).toBe(5);
    im.clear();
    im.still = () => true;
    im.shake(5);
    expect(im.update(0, () => 1)).toEqual({ x: 0, y: 0 });
  });
});

describe('the hitstop and the slow-mo', () => {
  it('neither holds nor slows the battle when the player stilled the shake', () => {
    const im = new Impact();
    im.still = () => true;
    im.hitstop(HITSTOP.boss);
    im.slowmo();
    expect(im.warp).toBe(1);
  });

  it('holds the battle 40-70 ms, then slows it for SLOW_TIME after a boss, then lets it run', () => {
    const im = new Impact();
    expect(im.warp).toBe(1);
    im.hitstop(1);
    im.slowmo();
    expect(im.warp).toBe(0);
    im.update(HITSTOP.boss - 0.001);
    expect(im.warp).toBe(0);
    im.update(0.002);
    expect(im.warp).toBe(SLOW_PACE);
    im.update(SLOW_TIME);
    expect(im.warp).toBe(1);
    im.hitstop(0);
    im.update(0.039);
    expect(im.warp).toBe(0);
  });
});

describe('the particles by quality level', () => {
  afterEach(() => readFxTier(() => 'high'));

  it('throws them all on high, half on low and none on saver', () => {
    let level = 'high';
    readFxTier(() => level);
    expect(particles(9)).toBe(9);
    level = 'low';
    expect(particles(9)).toBe(5);
    level = 'saver';
    expect(particles(9)).toBe(0);
  });

  it('draws the small trims on high only', () => {
    let level = 'high';
    readFxTier(() => level);
    expect(trims()).toBe(true);
    level = 'low';
    expect(trims()).toBe(false);
    level = 'saver';
    expect(trims()).toBe(false);
  });
});
