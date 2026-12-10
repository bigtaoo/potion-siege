// The live chunk's clock (S20, ref/design/s20-events-pass.md §5): event windows, the event's day
// and the season all go by an effective time that only moves forward. Nothing here reads a
// clock: the game layer passes the device time, the save's high-water mark and the server time it
// got this launch (with the performance.now() reading taken then).

export const MINUTE_MS = 60_000;
export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;
/** How far the save's high-water mark may run ahead of the server's time before the server wins. */
export const SKEW_MS = 2 * DAY_MS;

/** A server time this launch: `at` (UTC ms) as read when performance.now() was `perfAt`. */
export interface ServerClock {
  at: number;
  perfAt: number;
}

/** The server's time now, `perfNow` being performance.now() now; never earlier than `at`. */
export const serverNow = (s: ServerClock, perfNow: number): number => s.at + Math.max(0, perfNow - s.perfAt);

/** The high-water mark as the server allows it: one more than SKEW_MS ahead of the server (a
 *  device clock once set forward) falls back to the server's time; claims are kept by id, so
 *  nothing is lost by it. */
export const fixHw = (hw: number, server: number): number => (hw - server > SKEW_MS ? server : hw);

/** The effective time: with a server time this launch, the server's time or the save's mark as
 *  fixHw leaves it, whichever is later (the device clock is not trusted then); without one, the
 *  device time or the save's mark. */
export function effectiveNow(device: number, hw: number, server?: ServerClock, perfNow = 0): number {
  if (!server) return Math.max(device, hw);
  const s = serverNow(server, perfNow);
  return Math.max(s, fixHw(hw, s));
}

/** The high-water mark to save after `now`, the effective time: it only moves forward, except
 *  where the server pulls a runaway mark back (fixHw). */
export function nextHw(hw: number, now: number, server?: number): number {
  return Math.max(server === undefined ? hw : fixHw(hw, server), now);
}

/** A countdown's parts: days and hours past a day, hours and minutes inside one, minutes inside
 *  an hour (at least 1 while any time is left), as §4 shows them. */
export function countdown(ms: number): { d?: number; h?: number; m?: number } {
  const left = Math.max(0, ms);
  if (left >= DAY_MS) return { d: Math.floor(left / DAY_MS), h: Math.floor((left % DAY_MS) / HOUR_MS) };
  if (left >= HOUR_MS) return { h: Math.floor(left / HOUR_MS), m: Math.floor((left % HOUR_MS) / MINUTE_MS) };
  return { m: left > 0 ? Math.max(1, Math.ceil(left / MINUTE_MS)) : 0 };
}
