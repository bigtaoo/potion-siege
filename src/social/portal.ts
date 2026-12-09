// CrazyGames' invite links, read straight from its SDK here in the social chunk so the main chunk
// carries none of it (doc 十一 5: the owner's +0.25 KB cap). The SDK wrapper (platform/crazygames/sdk.ts)
// keeps the boot-time checks; this only asks what the portal answers, and every throw is no answer.

import type { Game } from '../app';
import type { CgGlobal } from '../platform/crazygames/sdk';

/** With no `params` the `payload` parameter the portal opened the game with, else a link carrying
 *  `params`, as the portal gives it (unchecked: social/invite.ts and open.ts check it); undefined off
 *  CrazyGames, without its SDK or when it throws. */
export function portalInvite(g: Pick<Game, 'platform'>, params?: Record<string, string>): unknown {
  if (g.platform.name !== 'crazygames') return undefined;
  try {
    const game = (globalThis as CgGlobal).CrazyGames?.SDK?.game;
    return params ? game?.inviteLink?.(params) : game?.getInviteParam?.('payload');
  } catch {
    return undefined;
  }
}
