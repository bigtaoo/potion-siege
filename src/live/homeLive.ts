// The live chunk on the game's home screen: on each visit home, ended events pay out and the
// season rolls over (flow.ts openHome), then the events' pill over the goal and the pass's medal
// in the top bar are worked out and the home screen is drawn with them (view/home/liveBits.ts).
// Once a minute the pill's time is put right in place; the medal's and the pill's taps open the
// panels, and closing one works the bar out again.

import type { Game } from '../app';
import { claimed } from '../game/homeActions';
import { liveShown } from '../game/homeGuideLate';
import { canPlay, paidLeft, shownEvents, type EvRec, type LiveEvent } from '../sim/live/events';
import type { LiveBar } from '../view/home/types';
import { timeLine } from './eventPanel';
import { countersOf, eventsOf, nowOf, openHome, passView, type LiveHost } from './flow';
import { gameEvents, gamePass } from './gameOpen';
import { readyHost } from './gameHost';
import { loadLiveText, lt, type LiveKey } from './text';

type Shown = { e: LiveEvent; rec?: EvRec }[];

/** The pill and the medal for what the home screen shows: the first event the player may see. */
export function barOf(events: Shown, now: number, cleared: number, pass?: { level: number; claimable: number }): LiveBar {
  const bar: LiveBar = {};
  const first = events.find(({ e }) => cleared >= e.minCleared);
  if (first) {
    const { e, rec } = first;
    bar.pill = { text: `${lt(e.name as LiveKey)} · ${timeLine(e, now)}`, dot: canPlay(e, now, cleared) && paidLeft(e, rec, now) > 0 };
  }
  if (pass) bar.medal = { name: lt('pass'), level: pass.level, dot: pass.claimable > 0 };
  return bar;
}

/** The bar as it stands now, from the record without writing it. */
export function barNow(h: LiveHost): LiveBar {
  const { now, live } = nowOf(h);
  const events = shownEvents(eventsOf(h), live.ev, live.old, now).map(({ event: e }) => ({ e, rec: live.ev[e.id] }));
  const pass = live.pass && h.passOn() ? passView(live.pass, countersOf(h, live)) : undefined;
  return barOf(events, now, h.cleared(), pass);
}

const same = (a: LiveBar | null, b: LiveBar): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Hands the bar to the home screen, and draws it again when it changed or crystals came in. */
function put(g: Game, bar: LiveBar, crystals = 0): void {
  const changed = !same(g.homeUi.live, bar);
  g.homeUi.live = bar.pill || bar.medal ? bar : null;
  g.homeUi.liveAt = 0;
  liveShown.pass = !!bar.medal;
  liveShown.events = !!bar.pill;
  if (!g.flow.home) return;
  if (crystals > 0) claimed(g, 'live_end', crystals, g.homeUi.panel);
  else if (changed) g.showHome(g.homeUi.panel);
}

/** On each visit home: the record moved on and written once, then the bar. */
export async function liveEnter(g: Game): Promise<void> {
  const h = await readyHost(g);
  await loadLiveText();
  const home = openHome(h);
  const crystals =
    home.ended.reduce((n, x) => n + x.crystals, 0) + (home.rolled?.rewards ?? []).reduce((n, r) => n + (r.crystals ?? 0), 0);
  const bar = barOf(home.events, home.now, h.cleared(), home.pass);
  put(g, bar, crystals);
}

/** Once a minute: the pill's time put right in place, or the home screen drawn again when more changed. */
export async function liveTick(g: Game): Promise<void> {
  const h = await readyHost(g);
  await loadLiveText();
  const bar = barNow(h);
  const old = g.homeUi.live;
  const text = g.menu.getChildByLabel('livePillText', true);
  const onlyText = old?.pill && bar.pill && same({ ...old, pill: { ...old.pill, text: bar.pill.text } }, bar);
  if (onlyText && text && 'text' in text && bar.pill) {
    old.pill = bar.pill;
    text.text = `★ ${bar.pill.text}`;
    g.homeUi.liveAt = 0;
    return;
  }
  put(g, bar);
}

/** The medal's or the pill's tap: its panel, and the bar again once it closes. */
export async function liveOpen(g: Game, which: 'events' | 'pass'): Promise<void> {
  const back = (): void => void liveEnter(g);
  if (which === 'pass') await gamePass(g, back);
  else await gameEvents(g, back);
}
