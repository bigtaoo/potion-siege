import { describe, expect, it } from 'vitest';
import { lowered, MAX_WIDTH, wideLines, widthErrors } from '../../scripts/lineWidth.mjs';

// The line-width rule (scripts/checkLineWidth.mjs): the count of over-wide lines per file and the
// ratchet scripts/lineWidthBaseline.json puts on the files that had them when the rule came in.

const where = 'scripts/lineWidthBaseline.json (npm run check:linewidth -- --lower)';

describe('wideLines', () => {
  it('counts the lines over the width, in characters, not bytes', () => {
    expect(MAX_WIDTH).toBe(160);
    const at = 'a'.repeat(160);
    expect(wideLines(`${at}\n${at}a\nb\n`)).toBe(1);
    expect(wideLines(`${'汉'.repeat(160)}\n`)).toBe(0);
    expect(wideLines(`${at}\r\n${at}\r\n`)).toBe(0);
    expect(wideLines('abcd\nab', 3)).toBe(1);
  });
});

describe('widthErrors', () => {
  it('passes files with no wide line and fails new ones', () => {
    expect(widthErrors([['src/a.ts', 0]], {})).toEqual([]);
    expect(widthErrors([['src/a.ts', 1], ['src/b.ts', 2]], {})).toEqual([
      'src/a.ts: 1 line over 160 characters; break it',
      'src/b.ts: 2 lines over 160 characters; break them',
    ]);
  });

  it('holds a baseline file at its count: never more, and the cap follows it down', () => {
    const baseline = { 'src/old.ts': 3 };
    expect(widthErrors([['src/old.ts', 3]], baseline)).toEqual([]);
    expect(widthErrors([['src/old.ts', 4]], baseline)).toEqual(['src/old.ts: 4 lines over 160 characters, more than its 3; break the new ones']);
    expect(widthErrors([['src/old.ts', 1]], baseline)).toEqual([`src/old.ts: down to 1 lines over 160; lower it from 3 to 1 in ${where}`]);
  });

  it('wants a baseline file off the list once it has no wide line, or is gone', () => {
    expect(widthErrors([['src/old.ts', 0]], { 'src/old.ts': 2, 'src/gone.ts': 1 })).toEqual([
      `src/old.ts: no line over 160 left; take it out of ${where}`,
      `src/gone.ts: gone; take it out of ${where}`,
    ]);
  });
});

describe('lowered', () => {
  it('only ever lowers or drops an entry, never raises one or adds a file', () => {
    const counts: [string, number][] = [['src/a.ts', 1], ['src/b.ts', 5], ['src/c.ts', 0], ['src/new.ts', 2]];
    expect(lowered(counts, { 'src/a.ts': 3, 'src/b.ts': 4, 'src/c.ts': 2, 'src/gone.ts': 1 })).toEqual({ 'src/a.ts': 1, 'src/b.ts': 4 });
  });
});
