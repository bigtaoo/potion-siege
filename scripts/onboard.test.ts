// `npm run onboard`: the first three battles as a new player who only does what the game points
// at. A fresh save plays battle 1 (the tutorial), then 2 and 3 from the home screen, on the real
// Game frame by frame at 30 fps. Each frame asks two things: could the player do something now (a
// summon, a 强化, a pair to fuse, a skill card to pick, a full commander charge), and does the
// game point at something (the tutorial's lesson, the HUD's hand or pulse, the card nudge, the
// full charge's glowing badge). The fake player does what is
// pointed at REACT seconds after it shows. Per battle it prints the seconds with something to do
// and nothing pointed at, the longest such stretch and how many there were, against the targets
// (docs/onboarding-plan.md): under 10 s a battle, none longer than 1.5 s. The REST_AFTER_MOVE after
// each of the player's moves, when the hands wait on purpose, is counted apart (rested s). Between battles it follows
// the home guide (onboardHome.ts). Four players: one quick to follow, a slow one (REACT 2 s), one who
// skips the tutorial at once, and one who sits out battle 2 and loses it. A report only: it fails
// on nothing.
import '../src/view/layout/measure';
import { beforeAll, it, vi } from 'vitest';
import type { Game } from '../src/app';
import { englishPage, world, type World } from '../src/game/testWorld';
import type { Battle } from '../src/sim/battle';
import { newMeta } from '../src/sim/meta';
import { mergeablePair } from '../src/sim/tutorial';
import { pickSkill } from '../src/game/skillOffer';
import { REST_AFTER_MOVE } from '../src/view/moveRest';
import { homeVisit, type Visit } from './onboardHome';

const FRAME = 1 / 30;
/** Seconds from a pointer showing to the quick player doing it; the slow one takes SLOW. */
const REACT = 0.5;
const SLOW = 2;
const TARGET = { total: 10, longest: 1.5 };

type Move = 'summon' | 'upgrade' | 'pick' | 'cast' | [number, number];

beforeAll(async () => {
  vi.stubGlobal('window', new EventTarget());
  await englishPage();
});

const hud = (g: Game) => g.hud as unknown as Record<string, { visible: boolean; x: number }>;

/** What the game points at now, or null. */
function pointed(g: Game, b: Battle): Move | null {
  if (b.choices) return g.overlay.visible && (g.lessons.visible || overlayNudge(g)) ? 'pick' : null;
  const cue = g.lessons.visible && g.session.tutorial ? g.session.tutorial.showing(b) : null;
  if (cue === 'summon' || cue === 'more' || cue === 'again') return 'summon';
  if (cue === 'upgrade') return 'upgrade';
  if (cue === 'merge') return mergeablePair(b);
  const h = hud(g);
  const { hand, arc } = g.hud.guide;
  if (hand.visible) {
    if (arc.visible) return mergeablePair(b);
    return Math.abs(hand.x - h.summonButton.x) < Math.abs(hand.x - h.upgradeButton.x) ? 'summon' : 'upgrade';
  }
  if (g.hud.pulse && b.canSummon()) return 'summon';
  return b.canCast() ? 'cast' : null;
}

function overlayNudge(g: Game): boolean {
  const n = (g.overlay as unknown as { nudge: { visible: boolean; destroyed: boolean } | null }).nudge;
  return !!n && !n.destroyed && n.visible;
}

/** Whether the player could do something now. */
function doable(g: Game, b: Battle): boolean {
  if (b.choices) return g.overlay.visible;
  return !b.paused && (b.canSummon() || b.canUpgrade() || b.canCast() || mergeablePair(b) !== null);
}

function act(g: Game, b: Battle, m: Move): void {
  if (m === 'pick') pickSkill(g, b.choices![0]);
  else if (m === 'summon') b.summon();
  else if (m === 'upgrade') b.upgrade();
  else if (m === 'cast') b.cast();
  else b.move(m[0], m[1]);
}

/** A fake player: how fast it follows, whether it skips the tutorial, and the run it sits out. */
interface Player {
  name: string;
  react: number;
  skip?: boolean;
  idleRun?: number;
}

const PLAYERS: Player[] = [
  { name: 'quick', react: REACT },
  { name: 'slow', react: SLOW },
  { name: 'skips tutorial', react: REACT, skip: true },
  { name: 'loses run 2', react: REACT, idleRun: 2 },
];

interface Row {
  run: number;
  /** The home screen before this battle (none before the first). */
  home: Visit | null;
  result: string;
  seconds: number;
  doable: number;
  unhinted: number;
  longest: number;
  /** Seconds with something to do inside the rest after a move, not counted as unhinted. */
  rested: number;
  /** When the longest stretch began, battle-clock seconds of real time. */
  longestAt: number;
  stretches: number;
}

function battle(w: World, run: number, react: number, idle: boolean, skip: boolean, visit: Visit | null): Row {
  const g = w.game;
  let seconds = 0;
  let can = 0;
  let blank = 0;
  let rested = 0;
  let stretch = 0;
  const stretches: { s: number; at: number }[] = [];
  let start = { at: 0 };
  let lastAct = -1;
  let seen: string | null = null;
  let since = 0;
  for (let f = 0; f < 30 * 60 * 15 && !g.session.ended; f++) {
    g['tick'](FRAME);
    // the tutorial card's skip, tapped twice on the first frame
    if (skip && f === 0) (g.lessons as unknown as { onSkip: () => void }).onSkip();
    const b = g['battle'];
    if (!b || g.session.ended) break;
    seconds += FRAME;
    const move = pointed(g, b);
    const key = move === null ? null : String(move);
    since = key !== null && key === seen ? since + FRAME : 0;
    seen = key;
    const open = doable(g, b);
    if (open) can += FRAME;
    // the hands wait out REST_AFTER_MOVE after each of the player's moves on purpose (owner 11-02)
    const resting = lastAct >= 0 && (f - lastAct) * FRAME < REST_AFTER_MOVE;
    if (open && move === null && resting) rested += FRAME;
    if (open && move === null && !resting) {
      if (stretch === 0) start = { at: seconds };
      blank += FRAME;
      stretch += FRAME;
    } else if (stretch > 0) {
      stretches.push({ s: stretch, ...start });
      stretch = 0;
    }
    if (!idle && move !== null && since >= react) {
      act(g, b, move);
      lastAct = f;
      since = 0;
      seen = null;
    }
  }
  if (stretch > 0) stretches.push({ s: stretch, ...start });
  const counted = stretches.filter((s) => s.s > FRAME * 1.5);
  const longest = stretches.reduce((a, s) => (s.s > a.s ? s : a), { s: 0, at: 0 });
  return {
    run,
    home: visit,
    result: String(g['battle']?.result ?? (g.session.ended ? 'ended' : 'timeout')),
    seconds,
    doable: can,
    unhinted: blank,
    rested,
    longest: longest.s,
    longestAt: longest.at,
    stretches: counted.length,
  };
}

it('the first three battles of each kind of new player', { timeout: 1_800_000 }, () => {
  const f = (s: number) => s.toFixed(1).padStart(6);
  for (const p of PLAYERS) {
    const rows: Row[] = [];
    const w = world(newMeta(), () => {}, '');
    for (let run = 1; run <= 3; run++) {
      const visit = run > 1 ? homeVisit(w) : null;
      rows.push(battle(w, run, p.react, p.idleRun === run, !!p.skip && run === 1, visit));
    }
    console.log(`
${p.name}: reacts after ${p.react} s${p.skip ? ', skips the tutorial' : ''}${p.idleRun ? `, does nothing in run ${p.idleRun}` : ''}; targets: unhinted < ${TARGET.total} s a battle, longest < ${TARGET.longest} s`);
    console.log(' run  home taps  steps                     result   battle s  doable s  unhinted s  longest s  (at s)  stretches  rested s  ok');
    for (const r of rows) {
      const ok = p.idleRun === r.run ? 'idle' : r.unhinted < TARGET.total && r.longest < TARGET.longest ? 'yes' : 'NO';
      const h = r.home;
      const taps = h ? `${h.taps}${h.toStart ? '' : ' !start'}${h.lost ? ` lost ${h.lost}` : ''}` : '-';
      const steps = h ? Object.entries(h.steps).map(([k, n]) => `${k} ${n}`).join(', ') || '-' : '-';
      console.log(`${String(r.run).padStart(4)}  ${taps.padEnd(9)}  ${steps.padEnd(24)}  ${r.result.padEnd(7)}${f(r.seconds)}    ${f(r.doable)}    ${f(r.unhinted)}     ${f(r.longest)}  ${f(r.longestAt)}  ${String(r.stretches).padStart(9)}  ${f(r.rested)}    ${ok}`);
    }
  }
});
