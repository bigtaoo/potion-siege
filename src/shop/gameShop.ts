// The Game as the shop chunk's ShopHost (ledger.ts): the save, its store, the host's payments,
// the clock and the sender to our server.

import type { Game } from '../app';
import type { Payments } from '../platform/types';
import type { ShopHost } from './ledger';
import { senderOf } from './send';

/** What the shop chunk needs of the game. */
export type ShopGame = Pick<Game, 'save' | 'store' | 'platform' | 'analytics' | 'homeUi' | 'refresh' | 'now' | 'menu' | 'flow'>;

export function hostOf(g: ShopGame, pay: Payments): ShopHost {
  return {
    save: () => g.save,
    store: () => g.store(),
    pay,
    now: () => g.now().getTime(),
    send: senderOf(g.platform.leaderboard),
  };
}
