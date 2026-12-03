import { describe, expect, it } from 'vitest';
import { P } from '../kit/palette';
import { WIPE_TIME, Wipe } from './wipe';

describe('the doors between the home screen and the battle', () => {
  it('stay away on the first frame, whichever screen it is', () => {
    const w = new Wipe();
    w.update(0.016, true, 1080, 1920);
    expect(w.moving).toBe(false);
    expect(w.context.instructions).toHaveLength(0);
  });

  it('stand shut over the screen the frame it changes, then slide apart and go', () => {
    const w = new Wipe();
    w.update(0.016, true, 1080, 1920);
    w.update(0.016, false, 1080, 1920);
    expect(w.moving).toBe(true);
    const shut = w.getLocalBounds();
    expect(shut.x).toBeLessThanOrEqual(0);
    expect(shut.width).toBeGreaterThanOrEqual(1080);
    const colors = w.context.instructions.map((i) => (i.data as { style: { color: number } }).style.color);
    expect(colors).toEqual(expect.arrayContaining([P.brass, P.line]));
    w.update(WIPE_TIME / 2, false, 1080, 1920);
    expect(w.getLocalBounds().width).toBeGreaterThan(1080);
    w.update(WIPE_TIME / 2, false, 1080, 1920);
    expect(w.moving).toBe(false);
    expect(w.context.instructions).toHaveLength(0);
    // and back home
    w.update(0.016, true, 1080, 1920);
    expect(w.moving).toBe(true);
  });

  it('never takes a tap', () => {
    expect(new Wipe().eventMode).toBe('none');
  });
});
