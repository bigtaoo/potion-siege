// The server's time in a GET /c answer's headers (S20 §5.2), read by RemoteBoot from the one
// request every launch makes. Its own module so the main chunk carries only this; the rest of the
// live chunk's clock (Playgama's server time, which clock wins) is in live/serverTime.ts.

import type { ServerClock } from '../sim/live/liveTime';

/** At most this much cache age is believed (the collector caches /c for 300 s). */
const MAX_AGE_S = 3600;

/** The clock in a /c answer's headers, received at `perfAt` (performance.now()), or null. */
export function clockFromHeaders(h: Pick<Headers, 'get'> | undefined, perfAt: number): ServerClock | null {
  const date = Date.parse(h?.get('Date') ?? '');
  if (!Number.isFinite(date) || date <= 0) return null;
  const age = Math.min(MAX_AGE_S, Math.max(0, Math.floor(Number(h?.get('Age')) || 0)));
  return { at: date + age * 1000, perfAt };
}
