// Yandex's leaderboards (ysdk.leaderboards), created in the Yandex Games console with the technical
// names in BOARD_NAMES. Only a signed-in player can be put on a board, so a guest's scores go to
// ours alone (backedBoard.ts) when our collector is on; anyone can read them. Yandex takes one score
// write a second, so the writes queue SCORE_GAP_MS apart, and 20 reads in 5 minutes, so a board read
// is kept READ_MS and no new read goes out within READ_GAP_MS of the last one (a board never read
// yet is read at once).

import type { BoardId, BoardPage, BoardRow, Leaderboard, Scores } from '../../board/types';
import { SCORE_IDS } from '../../board/types';
import type { YandexSdk } from './ysdk';

/** The boards' technical names in the Yandex console (letters and digits). */
export const BOARD_NAMES = { endless: 'endless', stars: 'stars', daily: 'dailychallenge' } as const;

/** Rows shown. */
export const ROWS = 10;
/** Yandex's limit: one setScore a second. */
export const SCORE_GAP_MS = 1100;
/** How long a board read is shown before it is read again, and the least time between two reads. */
export const READ_MS = 60_000;
export const READ_GAP_MS = 15_000;

type Sdk = Pick<YandexSdk, 'setScore' | 'entries' | 'accountId'>;

export class YandexBoard implements Leaderboard {
  private readonly sent: Scores = { endless: 0, stars: 0 };
  private chain: Promise<void> = Promise.resolve();
  private readonly kept = new Map<string, { at: number; page: BoardPage | null }>();
  private lastRead = -Infinity;

  constructor(
    private readonly sdk: Sdk,
    private readonly gap: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
    private readonly now: () => number = () => Date.now(),
  ) {}

  submit(scores: Scores): void {
    if (!this.sdk.accountId()) return;
    for (const board of SCORE_IDS) {
      if (!(scores[board] > this.sent[board])) continue;
      this.sent[board] = scores[board];
      this.write(BOARD_NAMES[board], scores[board]);
    }
  }

  daily(wave: number): void {
    if (this.sdk.accountId() && Number.isFinite(wave) && wave >= 1) this.write(BOARD_NAMES.daily, Math.floor(wave));
  }

  async top(board: BoardId): Promise<BoardPage | null> {
    if (board === 'weekly') return null;
    const name = BOARD_NAMES[board];
    const kept = this.kept.get(name);
    const t = this.now();
    if (kept && (t - kept.at < READ_MS || t - this.lastRead < READ_GAP_MS)) return kept.page;
    this.lastRead = t;
    const page = await this.read(board);
    this.kept.set(name, { at: t, page });
    return page;
  }

  private async read(board: 'endless' | 'stars'): Promise<BoardPage | null> {
    const me = this.sdk.accountId();
    const entries = await this.sdk.entries(BOARD_NAMES[board], { quantityTop: ROWS, includeUser: me !== null, quantityAround: 1 });
    if (!entries) return null;
    const all: BoardRow[] = [...entries]
      .sort((a, b) => a.rank - b.rank)
      .map((e) => ({ rank: e.rank, name: e.name || '—', score: e.score, ...(me && e.id === me ? { me: true } : {}) }));
    // the rows around this player come back too: shown only as their own row
    return { board, rows: all.filter((r) => r.rank <= ROWS).slice(0, ROWS), me: all.find((r) => r.me) ?? null };
  }

  private write(name: string, score: number): void {
    // the board changed: read it again as soon as the reads allow
    const kept = this.kept.get(name);
    if (kept) kept.at = -Infinity;
    this.chain = this.chain.then(async () => {
      await this.sdk.setScore(name, score);
      await this.gap(SCORE_GAP_MS);
    });
  }
}
