// The server's time for the live chunk's effective time (S20 §5.2): Playgama's own server clock
// where the bridge has one, else GET /c's Date header plus Age (the cache's age: a cached answer
// is that much older than now), read by RemoteBoot from the one request every launch makes, else
// none (device time and the save's high-water mark only). Exact to the second plus the cache's
// rounding, which is enough for windows counted in hours.

import type { ServerClock } from '../sim/live/liveTime';

/** At most this much cache age is believed (the collector caches /c for 300 s). */
const MAX_AGE_S = 3600;
/** How long the host's clock may take before the chunk goes on without it. */
export const HOST_CLOCK_MS = 3000;

/** The clock in a /c answer's headers, received at `perfAt` (performance.now()), or null. */
export function clockFromHeaders(h: Pick<Headers, 'get'> | undefined, perfAt: number): ServerClock | null {
  const date = Date.parse(h?.get('Date') ?? '');
  if (!Number.isFinite(date) || date <= 0) return null;
  const age = Math.min(MAX_AGE_S, Math.max(0, Math.floor(Number(h?.get('Age')) || 0)));
  return { at: date + age * 1000, perfAt };
}

interface BridgeClock {
  platform?: { getServerTime?: () => Promise<unknown> };
}

/** Playgama's server time (bridge.platform.getServerTime, UTC ms), or null where there is no
 *  bridge, it fails or it takes over HOST_CLOCK_MS. Never throws. */
export async function hostClock(
  bridge: BridgeClock | undefined = (globalThis as { bridge?: BridgeClock }).bridge,
  perf: () => number = () => performance.now(),
  ms = HOST_CLOCK_MS,
): Promise<ServerClock | null> {
  const ask = bridge?.platform?.getServerTime;
  if (typeof ask !== 'function') return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const late = new Promise<null>((done) => (timer = setTimeout(() => done(null), ms)));
    const at = await Promise.race([ask.call(bridge?.platform), late]);
    return typeof at === 'number' && Number.isFinite(at) && at > 0 ? { at, perfAt: perf() } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The clock to go by: the host's own, else the one /c brought, else none. */
export const bestClock = (host: ServerClock | null, fromConfig: ServerClock | null): ServerClock | undefined => host ?? fromConfig ?? undefined;
