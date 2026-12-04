import '../layout/measure';
import { Text } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { isNumeral, numeralFont, numeralLabel, numeralLead } from './numerals';

describe('the battle numbers', () => {
  it('takes digits after at most one sign, and nothing with a word in it', () => {
    for (const ok of ['7', '+5', '-12', '×30', '1000']) expect(isNumeral(ok)).toBe(true);
    for (const no of ['', '+', '5+', '+-5', '×', 'x3', '5 coins', '−5', '1.5']) expect(isNumeral(no)).toBe(false);
  });

  it('falls back to a canvas label where there is no canvas to draw the glyphs on', () => {
    expect(numeralFont('t', 40, { fill: 0xffffff })).toBeNull();
    const t = numeralLabel('t', 40, { fill: 0xffffff }, 2);
    expect(t).toBeInstanceOf(Text);
    expect([t.anchor.x, t.anchor.y]).toEqual([0.5, 0.5]);
    expect(numeralLead(t)).toBe(0);
  });
});
