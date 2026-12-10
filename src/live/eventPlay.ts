// An event's battle (S20 §2.2): set up from the event's template (sim/live/eventSetup.ts), run as
// the session's own run, as a duel is (game/runSession.ts OwnRun): nothing booked by the stage's
// rules, no crystals, stars or boards. Each frame counts the bosses down and ends the run won once
// the wave after its cap has started; its end, or leaving it for any new battle, pays the event's
// coins (flow.ts eventRun) once; its end shows them on a card over the field.

import type { Game } from '../app';
import { armyIn, loadArmyAll } from '../game/armyLoad';
import { home } from '../game/homeScreen';
import type { OwnRun } from '../game/runSession';
import { Battle } from '../sim/battle';
import type { EventResult, LiveEvent } from '../sim/live/events';
import { capOf, eventSetup } from '../sim/live/eventSetup';
import type { BattleEvent } from '../sim/types';
import { Sheet } from '../social/sheet';
import { eventRun, type LiveHost } from './flow';
import { lt, type LiveKey } from './text';

/** What an event battle needs of the game. */
export type EventGame = Pick<Game, 'save' | 'newBattle' | 'platform' | 'session'>;

/** What a run of `e` came to, as it stands: a run that has not ended counts its started waves but the last. */
export function resultOf(e: LiveEvent, b: Pick<Battle, 'wave' | 'result'>, bosses: number): EventResult {
  const cap = capOf(e);
  const won = b.result === 'won';
  const waves = won ? cap : Math.max(0, Math.min(cap, b.wave - 1));
  return { won, waves, floors: e.kind === 'tower' ? waves : 0, bosses };
}

/** The run's own hooks: bosses counted, the cap's win, the coins once. */
export function eventRunOf(h: LiveHost, e: LiveEvent, paid: (b: Battle, coins: number) => void): OwnRun {
  const cap = capOf(e);
  let bosses = 0;
  let done = false;
  const pay = (b: Battle): number | null => {
    if (done) return null;
    done = true;
    return eventRun(h, e.id, resultOf(e, b, bosses));
  };
  return {
    step: (b: Battle, events: BattleEvent[]) => {
      for (const ev of events) if (ev.type === 'kill' && ev.boss) bosses++;
      if (b.result === null && b.wave > cap) {
        b.result = 'won';
        events.push({ type: 'end', won: true });
      }
    },
    end: (b) => {
      const coins = pay(b);
      if (coins !== null) paid(b, coins);
    },
    left: (b) => void pay(b),
  };
}

/** Starts `e`'s battle (once the army's chunk is in, where its enemies or potions need it). */
export function playEvent(g: EventGame, h: LiveHost, e: LiveEvent, paid: (b: Battle, coins: number) => void): void {
  const setup = eventSetup(g.save, e);
  const go = (): void => {
    const b = new Battle((Math.random() * 2 ** 32) >>> 0, setup);
    g.newBattle('event', null, b);
    g.session.own = eventRunOf(h, e, paid);
    g.platform.gameplayStart();
  };
  // the lineup's potions or the tower's enemies may be in the army's chunk: an event waits for it as a duel does
  if (armyIn()) go();
  else void loadArmyAll().then(go, () => {});
}

/** The card after an event's battle: won or not, how far, the coins. */
export function eventEnd(g: Game, e: LiveEvent, b: Battle, coins: number, doc: Document = document): Sheet {
  const back = (): void => {
    g.overlay.hide();
    home(g);
  };
  const sheet = new Sheet(lt(e.name as LiveKey), back, doc);
  const won = b.result === 'won';
  const n = resultOf(e, b, 0).waves;
  const how = lt(e.kind === 'tower' ? 'runFloors' : 'runWaves', { n });
  sheet.show([
    sheet.el('h3', won ? 'ps-so-good' : '', lt(won ? 'runWon' : 'runOver')),
    sheet.el('p', '', how),
    sheet.el('p', coins > 0 ? 'ps-so-good' : 'ps-so-soft', lt('runCoins', { n: coins })),
    sheet.row('ps-so-row', sheet.button(lt('back'), () => sheet.close(), 'ps-so-go')),
  ]);
  return sheet;
}
