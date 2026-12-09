// A friend's invite: a link with ?payload=f-CODE (the web build) or the portal's invite parameter
// (CrazyGames), which asks before it adds (owner's call: a link alone never adds anyone). Asked
// once a page: the answer, or a closed card, takes the parameter off the address.

import type { Game } from '../app';
import { socialOf } from './api';
import { inviteCode, showCode } from './codes';
import { addFriend } from './friendAdd';
import { portalInvite } from './portal';
import { Sheet } from './sheet';
import { loadSocialText, st } from './text';

let asked = false;

/** The friend code the game was opened with, if any. */
export function invited(g: Pick<Game, 'platform'>, search: string): string | null {
  const web = new URLSearchParams(search).get('payload');
  return inviteCode(web) ?? inviteCode(portalInvite(g));
}

/** Asks to add the inviting friend, once a page, when the home screen is up and the save has a copy. */
export async function inviteAsk(g: Game, doc: Document = document): Promise<void> {
  const code = invited(g, globalThis.location?.search ?? '');
  const api = socialOf(g.platform.leaderboard, g.platform.name);
  if (asked || !code || !api || g.autoplay || !api.ready()) return;
  asked = true;
  await loadSocialText();
  const forget = (): void => {
    try {
      const url = new URL(location.href);
      url.searchParams.delete('payload');
      history.replaceState(history.state, '', url.toString());
    } catch {
      // the address stays; `asked` still holds for this page
    }
  };
  const sheet = new Sheet(st('addTitle'), forget, doc);
  const yes = sheet.button(st('add'), () => {
    void addFriend(api, sheet, code, (doc) => g.analytics.track('friend_add', { how: 'invite', friends: doc.friends.length })).then((ok) => {
      if (ok) sheet.close();
    });
  }, 'ps-so-go');
  sheet.show([sheet.el('p', '', st('inviteAsk', { code: showCode(code) })), sheet.row('ps-so-row', yes, sheet.button(st('cancel'), () => sheet.close()))]);
}

/** For the tests: asks again. */
export const resetInvite = (): void => {
  asked = false;
};
