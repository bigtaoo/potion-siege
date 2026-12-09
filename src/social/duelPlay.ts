// Answering a friend's duel: one try on the challenger's seed, week rule and remote overrides,
// with the player's own potions and levels (owner's call). The overrides stay in effect for the
// whole battle (the sim reads them as it runs, as a replay does) and are put back when it ends,
// is given up or is left for a new battle; each of those answers the duel with the run as it
// stood. Nothing is booked: no crystals, no cards, no board; only a duel win counts, server side.

import type { Game } from '../app';
import { home } from '../game/homeScreen';
import type { DuelRun } from '../game/runSession';
import { Battle } from '../sim/battle';
import { endlessSetup } from '../sim/endless';
import { activeRemote, applyRemote, type RemoteInEffect } from '../sim/remote';
import { takeReplay } from '../sim/replay';
import { weekRule, weekSetup } from '../sim/week';
import type { Answer, Duel, SocialApi } from './api';
import { compareRuns } from './duelRows';
import { whyText } from './friendAdd';
import { Sheet } from './sheet';
import { nameOf, st } from './text';

/** What the duel needs of the game. */
export type DuelGame = Pick<Game, 'save' | 'newBattle' | 'platform' | 'analytics' | 'session'>;

/** Starts the battle that answers `d`. */
export function playDuel(g: DuelGame, api: SocialApi, d: Duel, ended: (b: Battle, sent: Promise<Answer<unknown>>) => void): void {
  const save = JSON.stringify(g.save);
  const was = activeRemote();
  applyRemote(d.remote as RemoteInEffect | null);
  let done = false;
  const answer = (run: Battle): Promise<Answer<unknown>> | null => {
    if (done) return null;
    done = true;
    applyRemote(was);
    g.analytics.track('duel_answer', { wave: run.wave, secs: Math.round(run.seconds), whole: !!run.result });
    return api.answer(d.cid, { save, replay: takeReplay(run), wave: run.wave, ticks: run.time });
  };
  const run: DuelRun = {
    end: (r) => {
      const sent = answer(r);
      if (sent) ended(r, sent);
    },
    left: (r) => void answer(r),
  };
  // a battle that cannot be set up or started leaves the player's own overrides in effect
  try {
    const b = new Battle(d.seed, weekSetup(endlessSetup(g.save), weekRule(d.week)));
    g.newBattle('duel', null, b, d.week);
  } catch (e) {
    applyRemote(was);
    throw e;
  }
  g.session.duel = run;
  g.platform.gameplayStart();
}

/** The card after a duel's battle: both waves, who is ahead, and whether the run went out. */
export async function duelEnd(g: Game, d: Duel, b: Battle, sent: Promise<Answer<unknown>>, doc: Document = document): Promise<Sheet> {
  const back = (): void => {
    g.overlay.hide();
    home(g);
  };
  const sheet = new Sheet(st('duels'), back, doc);
  const mine = { wave: b.wave, ticks: b.time };
  // the challenger's wave not known (yet): no verdict, as the friends panel says
  const c = d.a.wave === undefined ? null : compareRuns(mine, d.a);
  const verdict = c === null
    ? sheet.el('h3', 'ps-so-soft', st('proving'))
    : sheet.el('h3', c > 0 ? 'ps-so-good' : c < 0 ? 'ps-so-bad' : '', st(c > 0 ? 'won' : c < 0 ? 'lost' : 'draw'));
  const line = sheet.el('p', '', st('result', { a: b.wave, name: nameOf(d.a.name), b: d.a.wave ?? '–' }));
  const note = sheet.el('p', 'ps-so-soft', '…');
  sheet.show([verdict, line, note, sheet.row('ps-so-row', sheet.button(st('back'), () => sheet.close(), 'ps-so-go'))]);
  const res = await sent;
  note.textContent = res.ok ? st('answered') : whyText(res.why);
  return sheet;
}
