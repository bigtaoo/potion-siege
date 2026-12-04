import { describe, expect, it } from 'vitest';
import { civilDate, civilDays, dateOf, two, ymd } from './calendar';

describe('calendar dates', () => {
  it('writes dates as the saves keep them', () => {
    expect(two(7)).toBe('07');
    expect(two(12)).toBe('12');
    expect(ymd(2026, 3, 9)).toBe('2026-03-09');
    expect(ymd(999, 12, 31)).toBe('0999-12-31');
    expect(dateOf(new Date(2026, 10, 2, 23, 59))).toBe('2026-11-02');
  });

  it('counts days from 1970 both ways, across leap days and centuries', () => {
    expect(civilDays(1970, 1, 1)).toBe(0);
    expect(civilDate(0)).toBe('1970-01-01');
    expect(civilDate(-1)).toBe('1969-12-31');
    expect(civilDate(civilDays(2024, 2, 29))).toBe('2024-02-29');
    expect(civilDate(civilDays(2000, 3, 1) - 1)).toBe('2000-02-29');
    expect(civilDate(civilDays(2100, 3, 1) - 1)).toBe('2100-02-28');
  });

  it('reads back every day it writes', () => {
    for (let d = -800; d < 40_000; d += 97) {
      const [y, m, dd] = civilDate(d).split('-').map(Number);
      expect(civilDays(y!, m!, dd!)).toBe(d);
    }
  });
});
