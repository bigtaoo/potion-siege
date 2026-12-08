// The save's sweep counts (sweep.ts has the rules): kept apart so the save, which every build
// loads first, does not take the rules and what they plan with into the main chunk.

import { int } from './parse';
import { BALANCE } from './types';

export interface SweepSave {
  /** The day `used` and `ads` count for. */
  day: string;
  /** Sweeps done on `day`, free and paid by an ad alike. */
  used: number;
  /** Rewarded ads watched for a sweep on `day`. */
  ads: number;
}

export function newSweep(): SweepSave {
  return { day: '', used: 0, ads: 0 };
}

/** Reads the stored sweep counts, dropping anything that does not fit. */
export function parseSweep(v: unknown): SweepSave {
  const out = newSweep();
  if (!v || typeof v !== 'object') return out;
  const d = v as Record<string, unknown>;
  if (typeof d.day === 'string') out.day = d.day;
  out.ads = int(d.ads, 0, BALANCE.shop.sweepAds, 0);
  out.used = int(d.used, 0, BALANCE.shop.sweeps + out.ads, 0);
  return out;
}
