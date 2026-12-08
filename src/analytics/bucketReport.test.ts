import { describe, expect, it } from 'vitest';
import { bucketRows, printBuckets } from '../../scripts/bucketReport.mjs';

const H = 3_600_000;
const T0 = 1000 * H;

/** Session `n` (calendar day `day`) of player `uid`, `at` in seconds after `start`, every event stamped with `extra`. */
function session(uid: string, start: number, list: [number, string, Record<string, unknown>][], extra: Record<string, unknown>, n = 1, day = 0) {
  return list.map(([at, name, props]) => ({ name, uid, sid: `${uid}${n}`, session: n, day, ts: start + at * 1000, props, ...extra }));
}
const ARM = { cfg: 'ramp5:3', bucket: 3 };
const REST = { cfg: 'ramp5', bucket: 7 };

const events = [
  // A on the arm: converts, wins, two runs, back on day 1
  ...session('A', T0, [
    [0, 'session_start', {}],
    [1, 'run_start', { run: 1, stage: 1 }],
    [90, 'run_end', { run: 1, result: 'won', secs: 89 }],
    [91, 'first_win', { run: 1 }],
    [92, 'run_start', { run: 2, stage: 2 }],
    [180, 'session_end', { secs: 180, vis: 180 }],
  ], ARM),
  ...session('A', T0 + 26 * H, [[0, 'session_start', {}]], ARM, 2, 1),
  // B on the rest of the table: a short look, no return
  ...session('B', T0, [
    [0, 'session_start', {}],
    [1, 'run_start', { run: 1, stage: 1 }],
    [30, 'run_quit', { run: 1, secs: 29 }],
    [60, 'session_end', { secs: 60, vis: 60 }],
  ], REST),
  // C on the built-in numbers with no id yet, installed under a day before the newest event
  ...session('C', T0 + 20 * H, [[0, 'session_start', {}]], {}),
  // D's second session only: not a new player in this file
  ...session('D', T0, [[0, 'session_start', {}]], ARM, 4, 3),
];

describe('bucketRows', () => {
  const rows = bucketRows(events);
  const at = (cfg: string, bucket: string) => rows.find((r) => r.cfg === cfg && r.bucket === bucket);

  it('places new players by the cfg and bucket of their first session, a total per cfg, built-in last', () => {
    expect(rows.map((r) => `${r.cfg}/${r.bucket}`)).toEqual(['ramp5/7', 'ramp5/all', 'ramp5:3/3', 'ramp5:3/all', '-/-', '-/all']);
  });

  it('counts conversion, play, run 2, the first win and D1 per row', () => {
    expect(at('ramp5:3', '3')).toEqual({ cfg: 'ramp5:3', bucket: '3', players: 1, converted: 1, playMinutes: 3, run2: 1, won: 1, d1Base: 1, d1: 1 });
    expect(at('ramp5', '7')).toMatchObject({ players: 1, converted: 0, playMinutes: 1, run2: 0, won: 0, d1Base: 1, d1: 0 });
    expect(at('-', '-')).toMatchObject({ players: 1, d1Base: 0 });
  });

  it('prints one line per row, and says when there is nobody', () => {
    const lines: string[] = [];
    printBuckets(rows, (l) => lines.push(l));
    expect(lines).toHaveLength(2 + rows.length);
    expect(lines[2]).toMatch(/^ramp5\s+7\s+1\s+0%\s+1\.0m\s+0%\s+0%\s+0% \/1$/);
    const empty: string[] = [];
    printBuckets(bucketRows([]), (l) => empty.push(l));
    expect(empty[empty.length - 1]).toBe('no new players in the file');
  });
});
