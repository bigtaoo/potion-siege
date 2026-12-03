import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { drawFace, FACES, faceColors, POOR } from './buttonFace';
import { fillColors } from './kitTestBits';
import { shade } from './materials';
import { P } from './palette';

describe('button faces', () => {
  it('colours each state: full, darkened short of gold, the locked grey-brown, the off beige', () => {
    expect(faceColors('green', 'ready')).toEqual(FACES.green);
    expect(faceColors('violet', 'poor')).toEqual([shade(P.violet, POOR), shade(P.violetDark, POOR)]);
    expect(faceColors('red', 'locked')[0]).toBe(P.locked);
    expect(faceColors('brass', 'off')).toEqual([P.off, P.offDark]);
  });

  it('glosses only a lit face', () => {
    expect(fillColors(drawFace(new Graphics(), 300, 120, 30, 'green', 'ready'))).toContain(P.gloss);
    expect(fillColors(drawFace(new Graphics(), 300, 120, 30, 'green', 'poor'))).not.toContain(P.gloss);
  });

  it('bars a locked wait by how far it has come, with no fill before it starts', () => {
    const bar = (p: number | null) => fillColors(drawFace(new Graphics(), 300, 120, 30, 'green', 'locked', p)).filter((c) => c === P.brassLight).length;
    expect([bar(null), bar(0), bar(0.5)]).toEqual([0, 0, 1]);
    expect(fillColors(drawFace(new Graphics(), 300, 120, 30, 'green', 'locked', 0))).toContain(P.line);
  });
});
