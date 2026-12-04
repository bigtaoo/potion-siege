import { describe, expect, it } from 'vitest';
import type { EntriesOpts, YaEntry } from './ysdk';
import { BOARD_NAMES, READ_GAP_MS, READ_MS, ROWS, SCORE_GAP_MS, YandexBoard } from './yandexBoard';

function sdk(account: string | null, entries: YaEntry[] | null = []) {
  const scores: [string, number][] = [];
  const queries: [string, EntriesOpts][] = [];
  return {
    scores,
    queries,
    accountId: () => account,
    setScore: async (name: string, score: number) => void scores.push([name, score]),
    entries: async (name: string, opts: EntriesOpts) => (queries.push([name, opts]), entries),
  };
}

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('YandexBoard', () => {
  it('puts only a signed-in player on the boards, and only better scores', async () => {
    const guest = sdk(null);
    new YandexBoard(guest, async () => {}).submit({ endless: 5, stars: 3 });
    const s = sdk('y1');
    const gaps: number[] = [];
    const board = new YandexBoard(s, async (ms) => void gaps.push(ms));
    board.submit({ endless: 5, stars: 3 });
    board.submit({ endless: 5, stars: 4 });
    board.daily(7.6);
    board.daily(0);
    await settle();
    expect(guest.scores).toEqual([]);
    expect(s.scores).toEqual([
      [BOARD_NAMES.endless, 5],
      [BOARD_NAMES.stars, 3],
      [BOARD_NAMES.stars, 4],
      [BOARD_NAMES.daily, 7],
    ]);
    expect(gaps).toEqual([SCORE_GAP_MS, SCORE_GAP_MS, SCORE_GAP_MS, SCORE_GAP_MS]);
  });

  it("shows the top rows and this player's own, also below them", async () => {
    const rows: YaEntry[] = Array.from({ length: ROWS }, (_, i) => ({ id: `p${i}`, name: i === 3 ? '' : `P${i}`, score: 100 - i, rank: i + 1 }));
    const s = sdk('me', [...rows, { id: 'x', name: 'X', score: 2, rank: 40 }, { id: 'me', name: 'Me', score: 1, rank: 41 }]);
    const page = await new YandexBoard(s).top('stars');
    expect(page?.rows.length).toBe(ROWS);
    expect(page?.rows[3].name).toBe('—');
    expect(page?.me).toEqual({ rank: 41, name: 'Me', score: 1, me: true });
    expect(s.queries).toEqual([[BOARD_NAMES.stars, { quantityTop: ROWS, includeUser: true, quantityAround: 1 }]]);
  });

  it("asks a guest's board without their row, and has no weekly board", async () => {
    const s = sdk(null, [{ id: 'a', name: 'A', score: 3, rank: 1 }]);
    const board = new YandexBoard(s);
    expect(await board.top('endless')).toEqual({ board: 'endless', rows: [{ rank: 1, name: 'A', score: 3 }], me: null });
    expect(s.queries[0][1].includeUser).toBe(false);
    expect(await board.top('weekly')).toBeNull();
    expect(await new YandexBoard(sdk(null, null)).top('stars')).toBeNull();
  });
});

describe('YandexBoard reads', () => {
  it('keeps a board read for READ_MS, never reads twice within READ_GAP_MS, and reads again after a write', async () => {
    const s = sdk('me', [{ id: 'me', name: 'Me', score: 3, rank: 1 }]);
    let t = 0;
    const board = new YandexBoard(s, async () => {}, () => t);
    await board.top('stars');
    // a board never read yet goes at once
    await board.top('endless');
    t = READ_GAP_MS;
    await board.top('stars');
    expect(s.queries.length).toBe(2);
    board.submit({ endless: 0, stars: 9 });
    await board.top('stars');
    t += READ_GAP_MS;
    await board.top('stars');
    t += READ_MS;
    await board.top('endless');
    expect(s.queries.map(([n]) => n)).toEqual([BOARD_NAMES.stars, BOARD_NAMES.endless, BOARD_NAMES.stars, BOARD_NAMES.endless]);
  });
});
