import './layout/measure';
import type { Graphics } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import { HudButton } from './hudButton';
import { P } from './kit';
import { fillColors } from './kit/kitTestBits';

const tap = (b: HudButton) => b.emit('pointertap', {} as never);

describe('HudButton', () => {
  it('taps through when lit, otherwise says why', () => {
    const onTap = vi.fn();
    const onBlocked = vi.fn();
    const b = new HudButton(320, 150, 'green', onTap, 46, onBlocked);
    b.set({ caption: 'Go', price: '35', state: 'ready' });
    tap(b);
    b.set({ caption: 'Go', price: '35', state: 'poor' });
    tap(b);
    expect([onTap.mock.calls.length, onBlocked.mock.calls.length, b.enabled, b.cursor]).toEqual([1, 1, false, 'default']);
    new HudButton(320, 150, 'violet', onTap).emit('pointertap', {} as never);
  });

  it('puts a gold price beside a coin under the caption, red while short; a word alone in the middle', () => {
    const b = new HudButton(320, 150, 'green', () => {});
    b.set({ caption: 'Summon', price: '35', state: 'poor' });
    const coin = b.price.parent!.children[0];
    expect([coin.visible, b.price.style.fill, b.caption.y < 0]).toEqual([true, P.red, true]);
    b.set({ caption: 'Summon', price: 'Free', state: 'locked' });
    expect([coin.visible, b.price.style.fill]).toEqual([false, P.cream]);
    b.set({ caption: 'Merge two', price: '', state: 'locked' });
    expect([b.price.parent!.visible, b.caption.y]).toEqual([false, -6]);
  });

  it('keeps its words on the face as they grow, and bumps as it lights', () => {
    const b = new HudButton(320, 150, 'green', () => {});
    b.set({ caption: 'A very long caption indeed', price: '1234', state: 'poor' });
    b.legible(3);
    b.legible(3);
    expect(b.caption.width).toBeLessThanOrEqual(280);
    b.set({ caption: 'A very long caption indeed', price: '1234', state: 'ready' });
    b.update(0.08, 1);
    expect(b.scale.x).toBeGreaterThan(1.05);
    b.update(0.2, 0.8);
    expect(b.scale.x).toBeCloseTo(0.8);
  });

  it('redraws a locked wait only as it moves on', () => {
    const b = new HudButton(320, 150, 'green', () => {});
    b.set({ caption: 'Summon', price: 'Free', state: 'locked' });
    const bg = b.children[0] as Graphics;
    const redraw = vi.spyOn(bg, 'clear');
    b.wait(0.5);
    b.wait(0.501);
    expect(redraw).toHaveBeenCalledTimes(1);
    expect(fillColors(bg)).toContain(P.brassLight);
    b.wait(null);
    expect(fillColors(bg)).not.toContain(P.brassLight);
  });
});
