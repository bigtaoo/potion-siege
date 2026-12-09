// The army's view (ref/design/s16-enemies-goals.md, 四), a lazy chunk game/armyLoad.ts loads with
// sim/army: it fills in the battle view's hook (armyView.ts) as it loads.

import type { Graphics, Text } from 'pixi.js';
import { t } from '../../i18n';
import A from '../../sim/army/army.json';
import { GOAL_STAGES, type GoalId } from '../../sim/armyHooks';
import type { Battle } from '../../sim/battle';
import { K } from '../../sim/field';
import { FP, TICK_RATE } from '../../sim/math/fixed';
import { enemyTexture } from '../art';
import { ARMY_VIEW } from '../armyView';
import { BASH_EVERY } from '../enemyGait';
import { lerpX, lerpY } from '../fixedStep';
import { artBarTop, enemyBarBox } from '../shapes';
import { armyEvent } from './fx';
import { bar, beacon, cart, mound, plateFront } from './parts';
// S18's potions' view rides in this chunk: it fills the main tables as it loads (view/kinds2)
import '../kinds2';

/** The hold's clock turns red for its last seconds. */
const HOT = 20;
const RED = 0xff6a5a;
const WHITE = 0xffffff;

/** The battles whose goal was said, once each. */
const said = new WeakSet<Battle>();

function sayGoal(b: Battle, note: (text: string, seconds: number) => void): void {
  const g = b.goal;
  if (!g || said.has(b)) return;
  said.add(b);
  note(goalDo(g.id, b.setup.stage), 5);
}

/** What goal `id` asks on `stage`: a hold says for how long, the chapter's hold time. */
function goalDo(id: GoalId, stage: number): string {
  const time = clock(A.hold.time[Math.min(5, Math.ceil(stage / 10)) - 1] ?? 0);
  return t(id === 'hold' ? 'goal.holdDo' : id === 'escort' ? 'goal.escortDo' : 'goal.beaconDo', { time });
}

/** A goal stage's name and what it asks, for the stage card; null on a stage without one. */
export function goal(stage: number): string | null {
  const id = GOAL_STAGES[stage];
  return id ? `${t(`goal.${id}`)} · ${goalDo(id, stage)}` : null;
}

/** `s` seconds as m:ss. */
export function clock(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function wave(b: Battle, text: Text, note: (text: string, seconds: number) => void): boolean {
  sayGoal(b, note);
  const g = b.goal;
  if (g?.id !== 'hold') {
    if (text.tint !== WHITE) text.tint = WHITE;
    return false;
  }
  const s = Math.max(0, Math.ceil(g.left / TICK_RATE));
  const line = clock(s);
  if (text.text !== line) text.text = line;
  text.tint = s <= HOT ? RED : WHITE;
  return true;
}

function draw(b: Battle, alpha: number, now: number, w: Graphics, u: Graphics): void {
  for (const e of b.enemies) {
    if (e.under) {
      mound(u, lerpX(e, alpha), lerpY(e, alpha), e.radius / FP, now + e.id);
      continue;
    }
    if (e.kind === 'beacon') {
      const x = e.x / FP;
      const y = e.y / FP;
      const r = e.radius / FP;
      beacon(w, x, y, r, now, (b.time % (A.beacon.pulseEvery * TICK_RATE)) / (A.beacon.pulseEvery * TICK_RATE));
      // its bar under its feet: over it, it stands under the top bar of the screen
      bar(w, x, y + r * 1.05, 260, e.hp / e.maxHp, 0xe5484d, 16);
      continue;
    }
    if (!e.plateMax || !e.plate) continue;
    const o = { ...e, x: lerpX(e, alpha), y: lerpY(e, alpha), radius: e.radius / FP };
    plateFront(w, o.x, o.y, o.radius, e.plate / e.plateMax);
    if (e.plate >= e.plateMax) continue;
    // its bar goes over the hp bar, as the tripod's jar's does
    const box = enemyBarBox(o, enemyTexture(e.kind, e) ? artBarTop(o) : o.y - o.radius - 22);
    bar(w, box.x, box.top - 16, box.w, e.plate / e.plateMax, 0xc8d2da, 8);
  }
  const g = b.goal;
  if (g?.id === 'escort') {
    const y = g.y! / FP;
    cart(w, g.x! / FP, y, y - K.top / FP);
    bar(w, g.x! / FP, y - 160, 200, g.hp! / g.max!, 0x7ed957, 14);
  }
}

Object.assign(BASH_EVERY, { mole: 0.75, shield: 1, mortar: 1.2, egg: 1.1, mite: 0.45, beacon: 1 });
ARMY_VIEW.on = { event: armyEvent, draw, wave, goal };
