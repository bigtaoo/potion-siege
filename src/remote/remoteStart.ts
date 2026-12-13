// Where the game wires the remote config into its launch (boot.ts): the request starts with the
// launch, and what is in hand when the game is built applies to the whole launch.

import type { Analytics } from '../analytics/analytics';
import type { Platform } from '../platform/types';
import { applyRemote } from '../sim/remote';
import { REMOTE_PUBLIC_KEY } from './publicKey';
import { cfgOf, RemoteBoot } from './remoteBoot';

/** GET /c on the collector, or null where play statistics do not go (no collector, an autoplay
 *  run, a host that blocks our collector such as Yandex, or one that takes only uploads such as
 *  Playgama): the same rule as the events'. */
export function remoteUrl(platform: Platform, params: URLSearchParams, url = import.meta.env.VITE_ANALYTICS_URL as string | undefined): string | null {
  if (!url || params.has('autoplay') || platform.collectorBlocked || platform.statsBlocked) return null;
  return `${url.replace(/\/+$/, '').replace(/\/e$/, '')}/c`;
}

/** Whether the launch reads the table shipped in the package (bundled.json) for want of GET /c:
 *  on a host that blocks our collector or takes no statistics (Playgama's site, Yandex). */
export const shipsTable = (platform: Platform, params: URLSearchParams): boolean =>
  !params.has('autoplay') && !!(platform.collectorBlocked || platform.statsBlocked);

/** The signed envelope in the package, from a chunk of its own; `null` there when none is shipped. */
const loadShipped = (): Promise<string> => import('./bundled.json?raw').then((m) => m.default);

export function startRemote(platform: Platform, params: URLSearchParams, key = REMOTE_PUBLIC_KEY, packed = loadShipped): RemoteBoot {
  const url = remoteUrl(platform, params);
  return new RemoteBoot({ storage: platform.storage, key, url, ...(!url && shipsTable(platform, params) && { packed }) });
}

/** Puts the freshest table in hand into the numbers for this launch, with the arm of the player's
 *  bucket (there from the first launch, before any consent), and names it on every event. Waits
 *  only for the kept and shipped tables' checks, not for the network. */
export async function applyAtBoot(remote: RemoteBoot, analytics: Analytics): Promise<void> {
  await remote.inHand;
  analytics.cfg = cfgOf(applyRemote(remote.inEffect(analytics.bucket)));
}
