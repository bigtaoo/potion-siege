// The first battle's tutorial as the game runs it: begun and ended, moved on each frame, the
// battle held short of the wall while a step waits for the player, its steps logged, and the page rect each step
// points at, each no sooner than REST_AFTER_MOVE after the player's last move.

import type { Game } from '../app';
import { slotCenter, type Battle } from '../sim/battle';
import { mergeablePair, Tutorial } from '../sim/tutorial';
import { BALANCE, type BattleEvent } from '../sim/types';
import { SKILL_BOX } from '../view/Overlay';
import type { Lesson, Rect } from '../view/Tutorial';
import { isLand } from '../view/landView';
import { DESIGN_H, DESIGN_W, type MenuFit } from '../view/viewport';
import { LAND } from '../view/wideLayout';
import { battleTips } from './battleTips';
import { idlePulse } from './idlePulse';

/** The tutorial starts with the first battle of stage 1 on a save that has not seen it. */
export function beginTutorial(g: Game): void {
  if (g.autoplay || g.save.tutorial || g.battle?.setup.stage !== 1) return;
  g.session.tutorial = new Tutorial();
  g.session.tutLog = { step: 'summon', shownT: null, shownS: null };
  g.hud.hint = false;
  g.hud.nudge = false;
}

/** The battle's speed before its next tick: 0 while a tutorial step waits for the player (see
 *  Tutorial.pace), else 1. While the next step's hand waits out REST_AFTER_MOVE the crowd walks on
 *  to the wall's edge: with nothing pointed at, a standing crowd read as the game hanging (owner 11-02). */
export function pace(g: Game, b: Battle): number {
  return g.autoplay || !g.session.tutorial ? 1 : g.session.tutorial.pace(b, g.hud.guide.lessonRest.resting(b));
}

/** Done or skipped: never again on this save. */
export function endTutorial(g: Game, skipped: boolean): void {
  const tut = g.session.tutorial;
  if (!tut) return;
  g.analytics.track('tutorial_end', { step: skipped ? (tut.step ?? 'done') : 'done', skipped });
  g.session.tutorial = null;
  g.hud.hint = g.save.achievements.stats.merges === 0;
  g.hud.nudge = true;
  g.save.tutorial = true;
  g.store();
}

/** Moves the tutorial on and points at what its step needs, in page units. */
export function lesson(g: Game, b: Battle | null, events: BattleEvent[], m: MenuFit, dt: number): void {
  const tut = g.session.tutorial;
  if (tut && b) {
    tut.update(b, events);
    logStep(g, tut, b);
    if (tut.done) endTutorial(g, false);
  }
  battleTips(g, b, events);
  // the player's last move, which the next step waits out
  const rested = b !== null && g.hud.guide.lessonRest.rested(b, dt);
  const step = g.session.tutorial && b && rested && g.root.visible ? g.session.tutorial.showing(b) : null;
  // the pick shows over the skill cards, every other step over the battle itself
  const up = step === 'pick' ? g.overlay.visible : !g.overlay.visible;
  g.hud.pulse = up && (step === 'summon' || step === 'more' || step === 'again');
  // not while 强化 waits for its gold: a paid summon then spends it (a quick player met 强化 at 59 s)
  if (idlePulse(b, g.root.visible ? dt : 0) && g.session.tutorial?.step !== 'upgrade') g.hud.pulse = true;
  g.lessons.scale.set(m.scale);
  const shown = step && up && b ? lessonFor(g, step, b, m) : null;
  const hands = g.hud.guide.handOff;
  hands.lesson = shown !== null;
  // one hand at a time: the commander's waits while the board's or a step's is up
  g.view.handHeld(hands.board || hands.lesson);
  g.lessons.show(shown && g.session.tutorial?.step ? { ...shown, of: g.session.tutorial.step } : shown, m.w, m.h, m.wide, dt);
}

/** `tutorial_step` once a step is done: when it first showed and was done (battle seconds, the
 *  same while the battle stood still for it) and how long the player took over it (`waitS`, session
 *  seconds). */
export function logStep(g: Game, tut: Tutorial, b: Battle): void {
  const log = g.session.tutLog;
  if (!log) return;
  if (log.shownT === null && tut.showing(b) === log.step) {
    log.shownT = Math.round(b.seconds);
    log.shownS = g.analytics.sessionSeconds;
  }
  if (tut.step === log.step) return;
  const waitS = log.shownS === null ? null : Math.round(g.analytics.sessionSeconds - log.shownS);
  g.analytics.track('tutorial_step', { step: log.step, shownT: log.shownT, doneT: Math.round(b.seconds), waitS });
  g.session.tutLog = tut.step ? { step: tut.step, shownT: null, shownS: null } : null;
}

export function lessonFor(g: Game, step: NonNullable<ReturnType<Tutorial['showing']>>, b: Battle, m: MenuFit): Lesson {
  // the board's design units to page units
  const k = g.root.scale.x / m.scale;
  const ox = g.root.x / m.scale;
  const oy = g.root.y / m.scale;
  const page = (r: Rect): Rect => ({ x: ox + r.x * k, y: oy + r.y * k, w: r.w * k, h: r.h * k });
  const land = isLand();
  const board = page(land ? { x: 0, y: 0, w: LAND.w, h: LAND.field + LAND.band } : { x: 0, y: 0, w: DESIGN_W, h: DESIGN_H });
  const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  if (step === 'pick') {
    const s = Math.min(1, (m.w - 40) / SKILL_BOX.w, (m.h - 40) / SKILL_BOX.h);
    const box = { x: m.w / 2 - (SKILL_BOX.w * s) / 2, y: m.h / 2 - (SKILL_BOX.h * s) / 2, w: SKILL_BOX.w * s, h: SKILL_BOX.h * s };
    return { step, holes: [], from: center(box), clear: box };
  }
  const cell = (slot: number): Rect => {
    // the cell where it lies on the board: on a field turned on its side, turned with it
    const c = land ? g.root.toLocal(g.view.toGlobal(slotCenter(slot))) : slotCenter(slot);
    const w = land ? BALANCE.grid.cellH : BALANCE.grid.cellW;
    const h = land ? BALANCE.grid.cellW : BALANCE.grid.cellH;
    return page({ x: c.x - w / 2, y: c.y - h / 2, w, h });
  };
  if (step === 'merge') {
    const holes = mergeablePair(b)!.map(cell);
    return { step, holes, from: center(holes[0]), to: center(holes[1]), clear: board };
  }
  const r = page(g.hud.buttonRect(step === 'more' || step === 'again' ? 'summon' : step));
  const keep = b.slots.flatMap((hero, slot) => (hero ? [cell(slot)] : []));
  return { step, holes: [r], from: { x: r.x + r.w / 2, y: r.y + 8 }, clear: board, keep };
}
