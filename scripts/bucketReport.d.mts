// Types for bucketReport.mjs, for the tests.

export interface BucketRow {
  cfg: string;
  bucket: string;
  players: number;
  converted: number;
  playMinutes: number;
  run2: number;
  won: number;
  d1Base: number;
  d1: number;
}

type Event = {
  name: string;
  ts: number;
  uid?: string;
  sid?: string;
  session?: number;
  day?: number;
  cfg?: string;
  bucket?: number;
  props?: Record<string, unknown>;
  [k: string]: unknown;
};

export function bucketRows(events: Event[]): BucketRow[];
export function printBuckets(rows: BucketRow[], log?: (line: string) => void): void;
