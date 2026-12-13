// Types for reportReach.mjs, for the tests.

type Event = { name: string; ts: number; uid?: string; sid?: string; props?: Record<string, unknown>; [k: string]: unknown };

export interface ReachRow {
  id: string;
  label: string;
  /** Players who reached stage 5 and used it. */
  reached: number;
  /** Every player who used it. */
  all: number;
  /** The 95% Wilson range of reached / base, whole percent. */
  range: [number, number] | null;
  /** Whether the file holds any of its events at all (older builds send none). */
  seen: boolean;
}

export interface GoalRow {
  id: string;
  /** Players who started a campaign run on a stage of this goal. */
  started: number;
  /** Of them, the players who won one. */
  won: number;
}

export interface Reach {
  base: number;
  players: number;
  rows: ReachRow[];
  goals: GoalRow[];
}

export const GOAL_STAGES: Record<number, string>;
export const SYSTEMS: { id: string; label: string; names: string[]; when?: (p: Record<string, unknown>) => boolean }[];
export function wilson(k: number, n: number): [number, number] | null;
export function reachRows(events: Event[]): Reach;
export function goalRows(events: Event[]): GoalRow[];
export function printReach(reach: Reach, log?: (line: string) => void): void;
