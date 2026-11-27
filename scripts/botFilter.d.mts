// Types for botFilter.mjs, for the tests.

type Event = { name: string; ts: number; uid?: string; props?: Record<string, unknown>; [k: string]: unknown };

export interface Dropped {
  events: Event[];
  /** Ids held as crawlers. */
  bots: number;
  /** Rows those ids had. */
  rows: number;
}

export function botUids(events: Event[]): Set<string>;
export function dropBots(events: Event[]): Dropped;
export function botLine(dropped: Dropped, off?: boolean): string | null;
