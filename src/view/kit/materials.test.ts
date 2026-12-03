import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { fillColors } from './kitTestBits';
import { brassFrame, brassRim, parchment, readout, READOUT, shade, walnut } from './materials';
import { P } from './palette';

const strokes = (g: Graphics) => g.context.instructions.filter((i) => i.action === 'stroke').map((i) => (i.data as { style: { color: number } }).style.color);

describe('materials', () => {
  it('shades each channel of a colour, white staying in range', () => {
    expect(shade(0x804020, 0.5)).toBe(0x402010);
    expect(shade(0xffffff, 2)).toBe(0xffffff);
  });

  it('lays walnut with grain strips light and dark in turn, lit above and shaded below', () => {
    const fills = fillColors(walnut(new Graphics(), 0, 0, 300, 80, 12));
    expect(fills[0]).toBe(P.wood);
    expect(fills).toContain(P.grainLight);
    expect(fills).toContain(P.grainDark);
    expect(fills.slice(-2)).toEqual([P.woodLight, P.woodDark]);
    // a board too narrow for grain is the bare wood and its two bands
    expect(fillColors(walnut(new Graphics(), 0, 0, 20, 80, 8))).toEqual([P.wood, P.woodLight, P.woodDark]);
  });

  it('rims in brass lit on top, framed in a bevel, papers in parchment, all in the dark line', () => {
    expect(strokes(brassRim(new Graphics(), 0, 0, 100, 50, 8))).toEqual([P.line, P.brassDark, P.brassLight, P.brass]);
    const frame = brassFrame(new Graphics(), 0, 0, 100, 50, 8);
    expect(fillColors(frame)).toEqual([P.brassDark, P.brass, P.brassLight]);
    expect(strokes(frame)).toEqual([P.line, P.line]);
    const paper = parchment(new Graphics(), 0, 0, 100, 50, 8);
    expect([fillColors(paper), strokes(paper)]).toEqual([[P.paperDark, P.paper], [P.line]]);
  });

  it('plates a readout in see-through walnut over its shadow, in a thin brass rim', () => {
    const g = readout(new Graphics(), 0, 0, 200, 60);
    const fills = g.context.instructions.filter((i) => i.action === 'fill').map((i) => (i.data as { style: { color: number; alpha: number } }).style);
    expect(fills[0].color).toBe(P.shade);
    expect(fills[1]).toMatchObject({ color: P.wood, alpha: READOUT.alpha });
    expect(strokes(g)).toContain(P.brass);
  });
});
