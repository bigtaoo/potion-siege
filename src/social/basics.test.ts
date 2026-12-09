import { describe, expect, it } from 'vitest';
import type { Duel, Side } from './api';
import { CODE_ALPHABET, cleanCode, inviteCode, showCode } from './codes';
import { compareRuns, daysLeft, duelRows, unverified } from './duelRows';
import { FriendNotes, NOTE_MAX, NOTES_KEY } from './notes';

describe('friend codes', () => {
  it('reads a typed code the server way', () => {
    expect(cleanCode('abcd-ef12')).toBe('ABCDEF12');
    expect(cleanCode(' abcd ef12 ')).toBe('ABCDEF12');
    expect(cleanCode('OOOO-ILil')).toBe('00001111');
    expect(cleanCode('ABCDEF1')).toBeNull();
    expect(cleanCode('ABCDEFU2')).toBeNull();
    expect(cleanCode('x'.repeat(21))).toBeNull();
  });
  it('has 32 signs without I, L, O, U', () => {
    expect(new Set(CODE_ALPHABET).size).toBe(32);
    expect(CODE_ALPHABET).not.toMatch(/[ILOU]/);
  });
  it('shows a code in two halves', () => {
    expect(showCode('ABCDEF12')).toBe('ABCD-EF12');
    expect(showCode('ABC')).toBe('ABC');
  });
  it('finds the code an invite carries', () => {
    expect(inviteCode('f-ABCDEF12')).toBe('ABCDEF12');
    expect(inviteCode('f-ABCD-EF12')).toBe('ABCDEF12');
    expect(inviteCode('ABCDEF12')).toBeNull();
    expect(inviteCode('f-ABC')).toBeNull();
    expect(inviteCode(null)).toBeNull();
    expect(inviteCode(undefined)).toBeNull();
  });
});

const side = (tag: string, state: Side['state'], wave?: number, ticks?: number): Side => ({ tag, name: [1, 2, 3], state, wave, ticks });
const duel = (mine: boolean, a: Side, to: Side[], version = 9): Duel =>
  ({ cid: 'c1', mine, week: '2026-W50', seed: 7, remote: null, version, expires: 10 * 86_400_000, a, to });

describe('duel rows', () => {
  it('compares wave first, then time', () => {
    expect(compareRuns({ wave: 5, ticks: 1 }, { wave: 4, ticks: 900 })).toBe(1);
    expect(compareRuns({ wave: 5, ticks: 10 }, { wave: 5, ticks: 20 })).toBe(-1);
    expect(compareRuns({ wave: 5, ticks: 10 }, { wave: 5, ticks: 10 })).toBe(0);
    expect(compareRuns({}, {})).toBe(0);
  });
  it('a sent duel has a row per friend, each with its own standing', () => {
    const rows = duelRows(
      duel(true, side('AAAAAA', 'ok', 10, 100), [
        side('B00001', 'open'),
        side('B00002', 'ok', 12),
        side('B00003', 'ok', 8),
        side('B00004', 'proving', 30),
        side('B00005', 'bad', 40),
        side('B00006', 'expired'),
      ]),
      9,
    );
    expect(rows.map((r) => r.status)).toEqual(['open', 'lost', 'won', 'proving', 'bad', 'expired']);
    expect(rows.every((r) => !r.play)).toBe(true);
  });
  it('a received duel plays on the same version only', () => {
    const got = (v: number) => duelRows(duel(false, side('AAAAAA', 'ok', 10), [side('ME0000', 'open')], v), 9)[0];
    expect(got(9)).toMatchObject({ status: 'open', play: true, blocked: null });
    expect(got(10)).toMatchObject({ status: 'update', play: false, blocked: 'update' });
    expect(got(8)).toMatchObject({ status: 'older', play: false, blocked: 'older' });
  });
  it('an answered duel says who won, unverified runs standing', () => {
    const [r] = duelRows(duel(false, side('AAAAAA', 'unverified', 10, 50), [side('ME0000', 'ok', 10, 60)]), 9);
    expect(r).toMatchObject({ status: 'won', play: false, blocked: null });
    expect(r && unverified(r)).toBe(true);
    const [s] = duelRows(duel(false, side('AAAAAA', 'ok', 10), [side('ME0000', 'held', 11)]), 9);
    expect(s?.status).toBe('proving');
    const [t] = duelRows(duel(false, side('AAAAAA', 'bad', 10), [side('ME0000', 'ok', 11)]), 9);
    expect(t?.status).toBe('bad');
  });
  it('a received duel without this player is no row', () => {
    expect(duelRows(duel(false, side('AAAAAA', 'ok'), []), 9)).toEqual([]);
  });
  it('counts the days left, rounded up', () => {
    const d = duel(false, side('AAAAAA', 'ok'), []);
    expect(daysLeft(d, 0)).toBe(10);
    expect(daysLeft(d, 9.5 * 86_400_000)).toBe(1);
    expect(daysLeft(d, 11 * 86_400_000)).toBe(0);
  });
});

const shelf = (start: string | null = null) => {
  const m = new Map<string, string>();
  if (start !== null) m.set(NOTES_KEY, start);
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('friend notes', () => {
  it('keeps notes on this device only, trimmed and cut', () => {
    const s = shelf();
    const n = new FriendNotes(s);
    n.set('ABC123', '  my brother  ');
    n.set('DEF456', 'x'.repeat(60));
    expect(new FriendNotes(s).get('ABC123')).toBe('my brother');
    expect(new FriendNotes(s).get('DEF456')).toHaveLength(NOTE_MAX);
    n.set('ABC123', '   ');
    expect(new FriendNotes(s).get('ABC123')).toBe('');
  });
  it('drops the notes of friends gone', () => {
    const s = shelf(JSON.stringify({ notes: { ABC123: 'a', DEF456: 'b', bad: 'c', '000000': 7 } }));
    const n = new FriendNotes(s);
    expect(n.get('bad')).toBe('');
    expect(n.get('000000')).toBe('');
    n.keep(['DEF456']);
    expect(JSON.parse(s.m.get(NOTES_KEY) ?? '')).toEqual({ notes: { DEF456: 'b' } });
  });
  it('lives with a broken or missing shelf', () => {
    expect(new FriendNotes(shelf('{oops')).get('ABC123')).toBe('');
    const n = new FriendNotes(null);
    n.set('ABC123', 'x');
    expect(n.get('ABC123')).toBe('x');
    const full = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    expect(() => new FriendNotes(full).set('ABC123', 'x')).not.toThrow();
  });
});
