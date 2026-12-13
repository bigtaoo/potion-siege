import { describe, expect, it } from 'vitest';
import { GOAL_STAGES, goalRows, printReach, reachRows, SYSTEMS, wilson } from '../../scripts/reportReach.mjs';
import { EVENT_NOTES } from '../../scripts/gdd/events';
import { GOAL_STAGES as SIM_GOALS } from '../sim/armyHooks';

const ev = (uid: string, name: string, props: Record<string, unknown> = {}) => ({ name, ts: 0, uid, props });
const start = (uid: string, stage: number, cause = 'next', extra: Record<string, unknown> = {}) => ev(uid, 'run_start', { stage, cause, ...extra });

describe('the system reach table in the report', () => {
  it('reads only events the collector takes and the docs describe', () => {
    for (const s of SYSTEMS) for (const n of s.names) expect(EVENT_NOTES, n).toHaveProperty(n);
  });

  it("names goal stages as the sim's table does", () => {
    expect(GOAL_STAGES).toEqual(SIM_GOALS);
  });

  it('counts the players who started and won each goal, on the campaign only', () => {
    const end = (uid: string, run: number, result: string) => ev(uid, 'run_end', { run, result });
    expect(
      goalRows([
        start('a', 15, 'next', { run: 3 }),
        end('a', 3, 'lost'),
        start('a', 15, 'again', { run: 4 }),
        end('a', 4, 'lost'),
        end('a', 4, 'won'), // revived: the last report wins
        start('b', 19, 'next', { run: 9 }),
        ev('b', 'run_quit', { run: 9, result: 'quit' }),
        start('c', 25, 'challenge', { run: 2 }), // not the campaign
        end('c', 2, 'won'),
        start('d', 14, 'next', { run: 5 }),
        end('d', 5, 'won'),
      ]),
    ).toEqual([
      { id: 'hold', started: 1, won: 1 },
      { id: 'escort', started: 1, won: 0 },
      { id: 'beacon', started: 0, won: 0 },
    ]);
  });

  it('gives the 95% Wilson range data-check quotes', () => {
    expect(wilson(10, 20)).toEqual([30, 70]);
    expect(wilson(4, 20)).toEqual([8, 42]);
    expect(wilson(2, 20)).toEqual([3, 30]);
    expect(wilson(16, 20)).toEqual([58, 92]);
    expect(wilson(0, 0)).toBeNull();
  });

  it('counts, of the players whose campaign reached stage 5, who used each system', () => {
    const r = reachRows([
      start('a', 5),
      start('b', 7, 'again'),
      start('c', 4),
      start('d', 9, 'endless'), // not the campaign
      ev('a', 'pass_claim', { lv: 1 }),
      ev('a', 'pass_claim', { lv: 2 }),
      ev('b', 'rune_op', { op: 'refine' }),
      ev('a', 'rune_op', { op: 'fit' }),
      ev('a', 'chest_open', { id: 'wood' }),
      ev('c', 'chest_open', { id: 'pouch' }),
      ev('b', 'chest_open', { id: 'starter' }), // everyone's first gift: not counted
      ev('b', 'home_view', { tab: 'shop' }),
      ev('a', 'home_view', { tab: 'potions' }),
      ev('b', 'iap', { outcome: 'cancelled' }),
      ev('b', 'duel_answer'),
      start('b', 15),
    ]);
    expect(r.base).toBe(2);
    expect(r.players).toBe(4);
    const by = Object.fromEntries(r.rows.map((x) => [x.id, x]));
    expect(by.pass).toMatchObject({ reached: 1, all: 1, seen: true });
    expect(by.runes).toMatchObject({ reached: 1, all: 1 });
    expect(by.chests).toMatchObject({ reached: 1, all: 2 });
    expect(by.shop).toMatchObject({ reached: 1, all: 1 });
    expect(by.bought).toMatchObject({ reached: 0, all: 0, seen: true });
    expect(by.duels).toMatchObject({ reached: 1 });
    expect(by.goal).toMatchObject({ reached: 1, all: 1 });
    expect(by.friends).toMatchObject({ reached: 0, seen: false });
    expect(by.pass.range).toEqual(wilson(1, 2));
  });

  it('prints a row per system and how to read a small count', () => {
    const lines: string[] = [];
    printReach(reachRows([start('a', 6), ev('a', 'share')]), (l) => lines.push(l));
    expect(lines[0]).toContain('reached stage 5: 1 of 1');
    expect(lines).toHaveLength(2 + SYSTEMS.length + 3);
    expect(lines[lines.length - 3]).toBe('  goal stages, players started / won: hold 0/0, escort 0/0, beacon 0/0');
    expect(lines.find((l) => l.startsWith('shared'))).toMatch(/^shared\s+1\s+100%\s+21-100%\s+1$/);
    expect(lines.find((l) => l.startsWith('pass claimed'))).toContain('(no such event in this file)');
    expect(lines[lines.length - 2]).toContain('read the counts');

    const none: string[] = [];
    printReach(reachRows([]), (l) => none.push(l));
    expect(none.find((l) => l.startsWith('goal stage'))).toMatch(/0\s+-\s+-/);
  });
});
