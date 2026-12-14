// The tower's catalyst pick on the overlay (Overlay.showCatalysts): three cards under the brass
// plate, each picking its own, drawn again the same on a new screen size.
import '../layout/measure';
import { Container } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import type { CatalystId } from '../../sim/tower';
import { Overlay } from '../Overlay';

/** Everything under `root` a tap answers. */
function taps(root: Container): Container[] {
  const out: Container[] = [];
  const walk = (c: Container) => {
    if (c.eventMode === 'static' && c.listenerCount('pointertap') > 0) out.push(c);
    c.children.forEach((k) => walk(k as Container));
  };
  walk(root);
  return out;
}

describe('the catalyst pick', () => {
  it('shows a card for each choice, and a tap on one picks it; a new size draws it again', () => {
    const o = new Overlay();
    o.layout(1080, 1920);
    o.sound('star' as never);
    const picked: CatalystId[] = [];
    const choices: CatalystId[] = ['wide', 'potent', 'quick'];
    o.showCatalysts(choices, ['wide', 'wide'], (id) => picked.push(id));
    expect(taps(o).length).toBeGreaterThanOrEqual(choices.length);
    for (const c of taps(o)) c.emit('pointertap', {} as never);
    expect(picked).toEqual(expect.arrayContaining(choices));
    const pick = vi.fn();
    o.showCatalysts(['bounty'], [], pick);
    o.layout(1920, 1080);
    for (const c of taps(o)) c.emit('pointertap', {} as never);
    expect(pick).toHaveBeenCalledWith('bounty');
  });
});
