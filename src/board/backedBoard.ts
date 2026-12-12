// A host's own boards shown, with our server's beside them as the record of every score (Playgama:
// Bridge's boards hold its own players only; ours keep all hosts', for a backup and for analysis).

import type { Battle } from '../sim/battle';
import { BOARD_IDS, SCORE_IDS, type BoardId, type BoardPage, type Leaderboard, type Scores } from './types';

export class BackedBoard implements Leaderboard {
  constructor(
    private readonly shown: Leaderboard,
    /** Ours (social/api.ts finds the collector through it). */
    readonly backup: Leaderboard,
    readonly boards: readonly BoardId[] = BOARD_IDS,
    /** Nothing of ours is shown on the page (Playgama): no week's board, friends or duels. */
    readonly hidesOurs = false,
  ) {}

  submit(scores: Scores): void {
    this.shown.submit(scores);
    this.backup.submit(scores);
  }

  top(board: BoardId): Promise<BoardPage | null> {
    if (!this.boards.includes(board)) return Promise.resolve(null);
    // the week's board is ours alone
    return (board === 'weekly' ? this.backup : this.shown).top(board);
  }

  daily(wave: number): void {
    this.shown.daily?.(wave);
    this.backup.daily?.(wave);
  }

  weekly(floor: number): void {
    this.backup.weekly?.(floor);
  }

  prove(b: Battle, week: string, save: string): void {
    this.backup.prove?.(b, week, save);
  }
}

/** `shown` backed by `backup` when there are both; else whichever there is; else none. A backup
 *  alone is shown, so the boards stay where the host's are missing. */
export const backed = (shown: Leaderboard | null, backup: Leaderboard | null): Leaderboard | null =>
  shown && backup ? new BackedBoard(shown, backup) : (shown ?? backup);

/** A host's boards with nothing to show: the scores still go to `backup`. */
const NO_ROWS: Leaderboard = { submit: () => {}, top: () => Promise.resolve(null) };

/** Playgama (rule 1.2.5, owner 2026-12-11): ours takes every score but shows none, so nothing on
 *  the boards comes from our server; Bridge's boards show without the week's (ours alone), and
 *  without Bridge there is no board button. */
export const sendOnly = (shown: Leaderboard | null, backup: Leaderboard | null): Leaderboard | null =>
  backup ? new BackedBoard(shown ?? NO_ROWS, backup, shown ? SCORE_IDS : [], true) : shown;

/** The host shows nothing of our server's beside its own boards (sendOnly). */
export const hidesOurs = (board: Leaderboard | null | undefined): boolean => board instanceof BackedBoard && board.hidesOurs;
