// The friends panel, opened from the board panel's 好友与对决: the player's generated name, duel
// wins and friend code (copy, send, a new one), a code field to add a friend, the friends (best
// tower first) and the duels, sent and received. Its own chunk, with its words.

import type { Game } from '../app';
import { armyIn, loadArmyAll } from '../game/armyLoad';
import { t } from '../i18n';
import { isOn } from '../sim/killSwitch';
import { REPLAY_VERSION } from '../sim/replay';
import { socialOf, type Duel, type Friend, type FriendList, type Inbox, type SocialApi } from './api';
import { duelCards, friendCard } from './cards';
import { showCode } from './codes';
import { duelEnd, playDuel } from './duelPlay';
import { addFriend, whyText } from './friendAdd';
import { FriendNotes, shelfOf } from './notes';
import { portalInvite } from './portal';
import { Sheet, type Part } from './sheet';
import { loadSocialText, nameOf, st } from './text';

/** Opens the panel over the home screen (nothing while the `social` kill switch is off). */
export async function openSocial(g: Game, doc: Document = document): Promise<SocialPanel | null> {
  if (!isOn('social')) return null;
  await loadSocialText();
  const sheet = new Sheet(st('title'), () => {}, doc);
  const api = socialOf(g.platform.leaderboard, g.platform.name);
  if (!api || !api.ready()) {
    sheet.show([sheet.el('p', '', st(api ? 'noCopy' : 'offline'))]);
    return null;
  }
  const panel = new SocialPanel(g, api, sheet, new FriendNotes(shelfOf(g.platform)));
  await panel.load();
  return panel;
}

export class SocialPanel {
  list: FriendList | null = null;
  inbox: Inbox | null = null;

  constructor(
    private readonly g: Game,
    private readonly api: SocialApi,
    readonly sheet: Sheet,
    private readonly notes: FriendNotes,
    private readonly now: () => number = () => Date.now(),
  ) {}

  async load(): Promise<void> {
    this.sheet.show([this.sheet.el('p', 'ps-so-soft', '…')]);
    const [list, inbox] = await Promise.all([this.api.friends('list'), this.api.inbox()]);
    if (!list.ok) {
      this.sheet.show([this.sheet.el('p', '', whyText(list.why)), this.sheet.row('ps-so-row', this.sheet.button(st('back'), () => this.sheet.close()))]);
      return;
    }
    this.list = list.doc;
    this.inbox = inbox.ok ? inbox.doc : null;
    this.notes.keep(this.list.friends.map((f) => f.tag));
    this.render();
  }

  render(): void {
    if (!this.sheet.open || !this.list) return;
    const s = this.sheet;
    const me = this.list.me;
    const parts: Part[] = [];
    const open = this.g.platform.openUrl;
    if (me) {
      parts.push(
        s.row(
          'ps-so-row',
          s.el('span', 'ps-so-grow', st('you', { name: nameOf(me.name) })),
          s.el('span', 'ps-so-soft', st('wins', { n: this.inbox?.wins ?? me.wins })),
        ),
        s.el('div', 'ps-so-soft', st('myCode')),
        s.row(
          'ps-so-row',
          s.el('span', 'ps-so-code ps-so-grow', showCode(me.code)),
          s.button(st('copy'), () => void this.copy(me.code)),
          s.button(st('sendCode'), () => void this.sendCode(me.code), 'ps-so-go'),
        ),
      );
    } else {
      // No code yet (doc 6.3): what the server will keep, then the one tap that starts it.
      parts.push(
        s.el('p', 'ps-so-soft', st('privacyNote')),
        s.row(
          'ps-so-row',
          s.button(st('getCode'), () => void this.call(this.api.friends('me')), 'ps-so-go'),
          // a link to our page only where the host allows links (Playgama's rule 1.2.6)
          ...(open ? [s.button(t('sound.policy'), () => open(t('sound.policyPage')))] : []),
        ),
      );
    }
    const input = s.input(st('addHint'), 20);
    const add = (): void => void this.add(input.value);
    input.addEventListener('keydown', (e) => {
      if ((e as unknown as KeyboardEvent).key === 'Enter') add();
    });
    parts.push(s.el('h3', '', st('addTitle')), s.row('ps-so-row', input, s.button(st('add'), add, 'ps-so-go')));
    parts.push(s.el('h3', '', st('friends')));
    if (!this.list.friends.length) parts.push(s.el('p', 'ps-so-soft', st('none')));
    const acts = {
      note: (tag: string) => this.notes.get(tag),
      setNote: (tag: string, text: string) => {
        this.notes.set(tag, text);
        this.render();
      },
      remove: (f: Friend) => this.confirm(st('removeSure', { name: nameOf(f.name) }), () => this.change('remove', f.tag)),
      block: (f: Friend) => this.confirm(st('blockSure', { name: nameOf(f.name) }), () => this.change('block', f.tag)),
    };
    for (const f of this.list.friends) parts.push(friendCard(s, f, acts));
    parts.push(s.el('h3', '', st('duels')));
    const duels = this.inbox?.duels ?? [];
    if (!duels.length) parts.push(s.el('p', 'ps-so-soft', st(this.inbox ? 'noDuels' : 'offline')));
    for (const d of duels) parts.push(...duelCards(s, d, REPLAY_VERSION, this.now(), (x) => this.play(x)));
    parts.push(
      s.row(
        'ps-so-row',
        s.button(st('rename'), () => void this.call(this.api.friends('rename'))),
        s.button(st('newCode'), () => this.confirm(st('newCodeSure'), () => void this.call(this.api.friends('reset')))),
      ),
    );
    s.show(parts);
  }

  private confirm(text: string, yes: () => void): void {
    const s = this.sheet;
    s.show([s.el('p', '', text), s.row('ps-so-row', s.button(st('yes'), yes, 'ps-so-warn'), s.button(st('cancel'), () => this.render()))]);
  }

  private change(op: 'remove' | 'block', tag: string): void {
    void this.call(this.api.friends(op, { tag }));
  }

  /** Shows the list a call answered with, or says why it failed. */
  private async call(sent: ReturnType<SocialApi['friends']>): Promise<void> {
    const res = await sent;
    if (res.ok) this.list = res.doc;
    else this.sheet.toast(whyText(res.why), true);
    this.render();
  }

  private async add(typed: string): Promise<void> {
    const ok = await addFriend(this.api, this.sheet, typed, (doc) => {
      this.list = doc;
      this.g.analytics.track('friend_add', { how: 'code', friends: doc.friends.length });
    });
    if (ok) this.render();
  }

  private async copy(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(showCode(code));
      this.sheet.toast(st('copied'));
    } catch {
      this.sheet.toast(st('failed'), true);
    }
  }

  /** The code in a line to send, with a link that asks to add (the portal's, or this page's on the web). */
  private async sendCode(code: string): Promise<void> {
    const payload = `f-${code}`;
    const portal = portalInvite(this.g, { payload });
    let link = typeof portal === 'string' && /^https:\/\//.test(portal) ? portal : null;
    if (!link && this.g.platform.name === 'web') {
      const url = new URL(location.href);
      url.search = `?payload=${payload}`;
      link = url.toString();
    }
    const text = st('codeMsg', { code: showCode(code) });
    try {
      if (navigator.share) {
        await navigator.share(link ? { text, url: link } : { text });
        return;
      }
      await navigator.clipboard.writeText(link ? `${text} ${link}` : text);
      this.sheet.toast(st('copied'));
    } catch {
      // a closed share sheet
    }
  }

  private play(d: Duel): void {
    this.sheet.close();
    const go = (): void => playDuel(this.g, this.api, d, (b, sent) => void duelEnd(this.g, d, b, sent));
    // a duel is an endless run: its battle is set up only once the army's chunk is in (game/armyLoad.ts)
    if (armyIn()) go();
    else void loadArmyAll().then(go, () => {});
  }
}
