// A friend's invite: a link with ?payload=f-CODE (the web build) or the portal's invite parameter
// (CrazyGames), which asks before it adds (owner's call: a link alone never adds anyone). Asked
// once a page: the answer, or a closed card, takes the parameter off the address. The portal's
// parameter cannot be taken off, so the code answered is also kept (ps.invite, on the platform's
// shelf: notes.ts shelfOf) and not asked again on later visits.

import type { Game } from '../app';
import { isOn } from '../sim/killSwitch';
import { socialOf } from './api';
import { inviteCode, showCode } from './codes';
import { INVITE_KEY } from '../core/keys';
import { addFriend } from './friendAdd';
import { shelfOf } from './notes';
import { portalInvite } from './portal';
import { Sheet } from './sheet';
import { loadSocialText, st } from './text';

let asked = false;

/** Where the last invite code answered is kept. */
export { INVITE_KEY };

const answered = (g: Pick<Game, 'platform'>, code: string): boolean => {
  try {
    return shelfOf(g.platform)?.getItem(INVITE_KEY) === code;
  } catch {
    return false;
  }
};

/** The friend code the game was opened with, if any. */
export function invited(g: Pick<Game, 'platform'>, search: string): string | null {
  const web = new URLSearchParams(search).get('payload');
  return inviteCode(web) ?? inviteCode(portalInvite(g));
}

/** Asks to add the inviting friend, once a page, when the home screen is up and the save has a copy. */
export async function inviteAsk(g: Game, doc: Document = document): Promise<void> {
  const code = invited(g, globalThis.location?.search ?? '');
  const api = socialOf(g.platform.leaderboard, g.platform.name);
  if (asked || !isOn('social') || !code || !api || g.autoplay || !api.ready() || answered(g, code)) return;
  asked = true;
  await loadSocialText();
  const forget = (): void => {
    try {
      shelfOf(g.platform)?.setItem(INVITE_KEY, code);
    } catch {
      // a full or blocked shelf: asked again on the next visit
    }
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
