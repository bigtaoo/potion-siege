// POST /iap (server/iap.mjs): an order granted on this device, with its host's proof, for the
// server's ledger and its check with the host. Found beside the leaderboard, like the friends
// (social/api.ts), Yandex included. No server or no save copy yet: the order waits in iap.unsent.

import { BackedBoard } from '../board/backedBoard';
import { ServerBoard } from '../board/serverBoard';
import type { Leaderboard } from '../board/types';
import type { Unsent } from '../sim/iapSave';
import type { Sent } from './ledger';

export type Fetch = (url: string, init: { method: 'POST'; body: string }) => Promise<{ status: number }>;

/** The sender for `board`'s server, or one that always waits where there is none. */
export function senderOf(board: Leaderboard | null | undefined, fetcher: Fetch = (u, i) => fetch(u, i)): (u: Unsent) => Promise<Sent> {
  const ours = board instanceof BackedBoard ? board.backup : board;
  if (!(ours instanceof ServerBoard)) return () => Promise.resolve('later');
  const url = `${ours.url.replace(/\/l$/, '')}/iap`;
  return async (u) => {
    const copy = ours.copies.copyKey();
    if (!copy) return 'later';
    const body = JSON.stringify({ id: copy.id, token: copy.token, platform: u.platform, product: u.product, order: u.id, data: u.data });
    try {
      const res = await fetcher(url, { method: 'POST', body });
      // 200: recorded (or seen before); 400/422: a proof the server will never take; else later
      if (res.status === 200) return 'ok';
      return res.status === 400 || res.status === 422 ? 'bad' : 'later';
    } catch {
      return 'later';
    }
  };
}
