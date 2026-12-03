import { describe, expect, it } from 'vitest';
import { fillColors as fills } from './kitTestBits';
import { P } from './palette';
import { shade } from './materials';
import { roomFocus, workshopRoom } from './room';

describe('workshopRoom', () => {
  it('covers the whole page in dark planks, a window, shelves of bottles and a lit floor', () => {
    const g = workshopRoom(1080, 1920);
    const b = g.getLocalBounds();
    expect(b.minX).toBeLessThanOrEqual(0);
    expect(b.maxX).toBeGreaterThanOrEqual(1080);
    expect(b.maxY).toBeGreaterThanOrEqual(1920);
    const c = fills(g);
    expect(c[0]).toBe(P.woodDark);
    for (const k of [P.pane, P.sunlight, shade(P.glassBlue, 0.7), shade(P.violet, 0.7), P.brassDark]) expect(c).toContain(k);
  });

  it('stands its light where the commander stands, on a wide page right of the rail', () => {
    expect(roomFocus(1080, 1920, 0)).toEqual({ x: 540, floor: Math.round(1920 * 0.66) });
    const wide = roomFocus(1920, 1080, 230);
    expect(wide.x).toBeCloseTo(230 + (1920 - 230) * 0.25);
    expect(wide.floor).toBe(864);
  });

  it('keeps a wide page\'s right side clear of shelves, where its buttons are', () => {
    const tall = fills(workshopRoom(1080, 1920)).filter((c) => c === shade(P.glassBlue, 0.7)).length;
    const wide = fills(workshopRoom(1920, 1080, 230)).filter((c) => c === shade(P.glassBlue, 0.7)).length;
    expect(wide).toBeGreaterThan(0);
    expect(wide).toBeLessThan(tall);
  });
});
