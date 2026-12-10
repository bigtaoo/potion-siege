// The season calendar (§3.1): built in, so the pass runs offline and with no remote table.
// Season n starts SEASON_EPOCH + n × SEASON_DAYS days, on a Monday at 00:00 UTC, the same for
// every host, the server and the report; countdowns are shown in local time.

import { civilDays } from '../calendar';
import { DAY_MS } from './liveTime';

export const SEASON_DAYS = 28;
export const SEASON_MS = SEASON_DAYS * DAY_MS;
/** 2026-11-30, a Monday, 00:00 UTC: the start of season 0. */
export const SEASON_EPOCH = civilDays(2026, 11, 30) * DAY_MS;

/** The season at `now` (effective time); 0 before the epoch. */
export const seasonOf = (now: number): number => Math.max(0, Math.floor((now - SEASON_EPOCH) / SEASON_MS));
export const seasonStart = (n: number): number => SEASON_EPOCH + n * SEASON_MS;
export const seasonEnd = (n: number): number => seasonStart(n + 1);
