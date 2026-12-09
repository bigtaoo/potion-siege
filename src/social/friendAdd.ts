// Adding a friend by code, typed or from an invite: both players have each other at once (owner's
// call), and what went wrong is said in a line at the top.

import type { FriendList, SocialApi, Why } from './api';
import { cleanCode } from './codes';
import type { Sheet } from './sheet';
import { st } from './text';

/** The line for a failed call. */
export const whyText = (why: Why): string => st(why === 'answered' || why === 'expired' || why === 'version' ? 'failed' : why);

/** Adds the friend with `typed` (a code as typed); true when added. */
export async function addFriend(api: SocialApi, sheet: Sheet, typed: string, added: (doc: FriendList) => void): Promise<boolean> {
  const code = cleanCode(typed);
  if (!code) {
    sheet.toast(st('badCode'), true);
    return false;
  }
  const res = await api.friends('add', { code });
  if (!res.ok) {
    sheet.toast(whyText(res.why), true);
    return false;
  }
  sheet.toast(st('added'));
  added(res.doc);
  return true;
}
