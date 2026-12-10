// The home screen's battle tab: the stage between its arrows with its chapter, enemies and
// twist, the commander with the fielded potions, and the fight button with today's challenge and
// endless mode beside it.

import { Container, Graphics, Rectangle, Sprite } from 'pixi.js';
import { t } from '../../i18n';
import { canPlayFree, CHALLENGE_TIERS } from '../../sim/challenge';
import { CHAPTER_SIZE, chapterOf, chapterProgress, chapterStages, isFinale, stageTwists } from '../../sim/chapters';
import { endlessOpen } from '../../sim/endless';
import type { MetaSave } from '../../sim/meta';
import { stageStars, stepStage } from '../../sim/stars';
import { ENEMY_KINDS, isBoss } from '../../sim/types';
import { onStage } from '../../sim/waves';
import { commanderTexture } from '../art';
import type { HomeActions, HomeExtras, LiveBar } from './types';
import { livePill, PILL_H } from './liveBits';
import { bossTag, bottle, brassFrame, calendarIcon, enemySprite, fit as fitText, flask, infinityIcon, ink, LIGHT, medal, P, PillButton, plate, redDot, tappable } from '../kit';
import { challengeShown } from '../nudges';
import { gem, label } from '../ui';
import { hardToggle, plateStars, TOGGLE_ROOM, TOGGLE_W, toggleShown } from './hardToggle';
import { NEXT_H, nextCard, nextThing } from './nextCard';
import { weekClaimable } from '../../sim/week';
import { caption, chapterTitle, type Area } from './shared';
import { ARMY_VIEW } from '../armyView';
import { SWEEP_W, sweepButton, sweepShown } from './sweepButton';

/** The main line, top to bottom: the stage between its arrows and what it sends, the commander
 *  with the four fielded potions in front, and the big button into battle low down where a
 *  thumb reaches it, today's challenge and endless mode as round buttons beside it once they
 *  are open. A wide page stands the commander on the left of the stage and the buttons, under
 *  `lineRoom` left free over the head for the guide's line (guideDock.ts `lineRoom`). `ads`: a
 *  rewarded ad can be offered (the sweep's one more); `pill`: an event's, over the goal (liveBits.ts). */
export function battleTab(
  root: Container, m: MetaSave, act: HomeActions, a: Area, today: string, chestDot: boolean, rack?: RackView, lineRoom = 0, ads = false,
  pill?: LiveBar['pill'],
): void {
  // a wide page puts the commander on the left and the stage and the buttons on the right
  const cx = a.wide ? a.x + a.w * 0.69 : a.x + a.w / 2;
  const sy = a.y + (a.wide ? 110 : 80);
  stageCard(root, m, act, cx, sy, chestDot);
  // clear of the battle medallion that rises out of the tab bar, and of the wide page's foot
  const by = a.wide ? a.y + a.h - START_H / 2 - 70 : a.y + a.h - 50 - START_H / 2;
  const challenge = challengeShown(m);
  const endless = endlessOpen(m);
  // a wide page's narrower button keeps the round ones clear of the potions and the edge
  const sw = a.wide ? SIDE_START_W - 60 : SIDE_START_W;
  startButton(root, act, cx, by, challenge || endless ? sw : START_W);
  const off = sw / 2 + 40 + SIDE_R;
  if (challenge) challengeButton(root, m, act, today, cx - off, by);
  if (endless) endlessButton(root, act, cx + off, by);
  // the brewing rack over the round button on the right, the week's tower rule and tasks over
  // the one on the left
  const upper = [rack && rackButton(root, act, rack, cx + off, by - 2 * SIDE_R - 90), endless && weekButton(root, m, act, cx - off, by - 2 * SIDE_R - 90)];
  // the one goal worth chasing now, over the fight button
  const next = nextThing(m, today);
  const nextRoom = next ? NEXT_H + 24 : 0;
  const nextY = by - START_H / 2 - NEXT_H / 2 - 16;
  if (next) nextCard(root, next, act, cx, nextY, a.wide ? a.w * 0.6 : a.w - 60);
  // the upper round buttons' names stand clear of the pill: a long goal ran under both of them
  if (next) for (const c of upper) if (c) clearAbove(c, nextY - NEXT_H / 2 - 10);
  // the event's pill over the goal, or over the fight button
  const pillY = (next ? nextY - NEXT_H / 2 : by - START_H / 2) - 16 - PILL_H / 2;
  if (pill) livePill(root, pill, act, cx, pillY, a.wide ? a.w * 0.6 : a.w - 60);
  if (pill) for (const c of upper) if (c) clearAbove(c, pillY - PILL_H / 2 - 10);
  const pillRoom = pill ? PILL_H + 16 : 0;
  // the normal / hard switch and the sweep share a row under the stage card
  const toggle = toggleShown(m);
  const sweep = sweepShown(m);
  const rowY = sy + CARD_BOTTOM + TOGGLE_ROOM / 2 + 4;
  // side by side, 20 apart, the pair centred
  const gap = 20;
  if (toggle) hardToggle(root, m, act, sweep ? cx - (SWEEP_W + gap) / 2 : cx, rowY);
  if (sweep) sweepButton(root, m, act, today, ads, toggle ? cx + (TOGGLE_W + gap) / 2 : cx, rowY);
  if (a.wide) commander(root, m, act, a.x + a.w * 0.25, a.y + 20 + lineRoom, a.y + a.h - 40, 130);
  else commander(root, m, act, cx, sy + CARD_BOTTOM + 20 + (toggle || sweep ? TOGGLE_ROOM : 0), by - START_H / 2 - 30 - nextRoom - pillRoom);
}

const START_H = 180;
const START_W = 720;
/** The fight button between the two round ones, and their radius. */
const SIDE_START_W = 560;
const SIDE_R = 64;

/** How far below the plate's middle the chapter line, the enemies and the twist tag reach. */
const CARD_BOTTOM = 268;
/** The radius of the parchment disc under each foe in the stage card's row. */
const CHIP = 37;

/** The stage plate between its arrows; under it one light line with the stage's chapter (its
 *  name, a pip a stage and the progress), a row of the enemies it sends and its twist as one
 *  small tag. Tapping the line or the enemies opens the chapters; `chestDot` puts the red dot
 *  of a waiting chapter chest on it. */
function stageCard(root: Container, m: MetaSave, act: HomeActions, x: number, y: number, chestDot: boolean, ax = 340): void {
  const arrow = (dx: number, text: string, on: boolean, d: number) => {
    // a grey arrow takes no tap, not even the click
    const c = on ? tappable(new Container(), () => act.stage(d)) : new Container();
    c.position.set(x + dx, y);
    // a lit brass medal with a bright arrow when there is a stage that way; a flat grey one when not
    const sign = label(text, 46, { fill: on ? P.brassLight : P.soft, stroke: { color: on ? P.line : P.offDark, width: 6 } });
    c.addChild(medal(52, P.wood, !on), sign);
    if (!on) sign.alpha = 0.7;
    root.addChild(c);
  };
  const kinds = ENEMY_KINDS.filter((k) => onStage(k, m.stage));
  const size = 66;
  const step = size + 12;
  const ch = chapterOf(m.stage);
  const hard = m.stars.hardMode;
  // on hard mode the chapter line follows the hard stages won
  const done = (stage: number) => (hard ? stageStars(m, stage, true) > 0 : stage <= m.cleared);
  const card = tappable(new Container(), () => act.panel('chapters'));
  card.label = 'stageCard';
  card.position.set(x, y);
  const cw = 2 * ax + 40;
  const ly = 100;
  card.hitArea = new Rectangle(-cw / 2, ly - 30, cw, CARD_BOTTOM - ly + 30);
  // the chapter line: its name on the left, a pip a stage, the count on the right
  card.addChild(new Graphics().roundRect(-cw / 2, ly - 28, cw, 56, 28).fill({ color: LIGHT.face, alpha: 0.92 }).stroke({ width: 3, color: LIGHT.insetEdge }));
  const [first] = chapterStages(ch);
  let won = 0;
  for (let i = 0; i < CHAPTER_SIZE; i++) if (done(first + i)) won++;
  const count = ink(t('chapter.progress', { n: hard ? won : chapterProgress(m, ch), total: CHAPTER_SIZE }), 28, { fill: P.inkSoft, fontWeight: '900' });
  count.anchor.set(1, 0.5);
  count.position.set(cw / 2 - 26, ly);
  const name = fitText(ink(chapterTitle(ch), 30, { fontWeight: '900' }), cw - 52 - count.width - 24);
  name.anchor.set(0, 0.5);
  name.position.set(-cw / 2 + 26, ly);
  card.addChild(name, count);
  const right = count.x - count.width - 24;
  const pstep = Math.min(28, (right - (name.x + name.width + 24)) / CHAPTER_SIZE);
  if (pstep >= 18) {
    const pips = new Graphics();
    for (let i = 0; i < CHAPTER_SIZE; i++) {
      const stage = first + i;
      const px = right - (CHAPTER_SIZE - 1 - i) * pstep - pstep / 2;
      pips.circle(px, ly, isFinale(stage) ? 9 : 6).fill(done(stage) ? (hard ? 0xc9463d : P.brass) : LIGHT.face).stroke({ width: stage === m.stage ? 4 : 3, color: stage === m.stage ? P.red : P.line });
    }
    card.addChild(pips);
  }
  if (chestDot) redDot(card, cw / 2 - 6, ly - 26);
  const row = new Container();
  row.position.set(0, ly + 74);
  kinds.forEach((kind, i) => {
    const s = enemySprite(kind, size);
    s.x = (i - (kinds.length - 1) / 2) * step;
    // each on a parchment disc: the dark iron of a clockwork foe was lost on the dark wall
    row.addChild(new Graphics().circle(s.x, 0, CHIP).fill({ color: LIGHT.face, alpha: 0.92 }).stroke({ width: 3, color: LIGHT.insetEdge }), s);
    if (isBoss(kind)) {
      const tag = bossTag(14);
      tag.position.set(s.x, size / 2 + 2);
      row.addChild(tag);
    }
  });
  card.addChild(row);
  const twists = stageTwists(m.stage);
  // a goal stage says its goal (view/army) in the tag, before its twists' names
  const goal = ARMY_VIEW.on?.goal(m.stage);
  if (twists.length > 0 || goal) {
    // one twist says what it does; two only name themselves, in one tag
    const one = twists.length === 1 ? `${t(`twist.${twists[0]}.name`)} · ${t(`twist.${twists[0]}.desc`)}` : twists.map((id) => t(`twist.${id}.name`)).join(' · ');
    const text = goal ? [goal, ...twists.map((id) => t(`twist.${id}.name`))].join(' · ') : one;
    const tag = twistTag(text, twists.some((id) => id === 'finale' || id === 'elite') ? P.red : P.brassDark, cw - 40);
    tag.y = CARD_BOTTOM - 20;
    card.addChild(tag);
  }
  const p = plate(t('stage', { n: m.stage }), 64, 420, hard ? 'red' : 'brass');
  p.position.set(x, y);
  p.label = 'stagePlate';
  root.addChild(card, p);
  plateStars(root, m, x, y + 50);
  arrow(-ax, '◀', stepStage(m, m.stage, -1) !== null, -1);
  arrow(ax, '▶', stepStage(m, m.stage, 1) !== null, 1);
}


/** The stage's twist: small cream words on a coloured pill, at most `max` across. */
function twistTag(text: string, color: number, max: number): Container {
  const c = new Container();
  const tx = label(text, 28, { stroke: { color: P.line, width: 4 } });
  fitText(tx, max - 36);
  const w = tx.width + 36;
  c.addChild(new Graphics().roundRect(-w / 2, -20, w, 40, 20).fill(color).stroke({ width: 3, color: P.line }), tx);
  return c;
}

/** The commander on its shadow, as tall as the room from `top` to `bottom` allows and in the
 *  middle of it, the four fielded potions (at most `most` tall) standing in front in a shallow
 *  arc. Tapping them goes to the potions tab, where the lineup is changed. */
function commander(root: Container, m: MetaSave, act: HomeActions, x: number, top: number, bottom: number, most = 150): void {
  const room = bottom - top;
  const h = Math.min(760, room * 0.84);
  // the bottles reach this far below the commander's feet
  const size = Math.max(84, Math.min(most, h * 0.22));
  const below = size * 0.45;
  const feet = top + (room - below + h) / 2;
  const tex = commanderTexture();
  if (tex && h >= 160) {
    const s = new Sprite(tex);
    // the guide's line keeps off the commander (hintPlace.ts)
    s.label = 'commander';
    s.anchor.set(0.5, 1);
    s.scale.set(h / tex.height);
    s.position.set(x, feet);
    root.addChild(spotlight(x, feet, h), s);
  }
  const team = tappable(new Container(), () => act.tab('potions'));
  team.label = 'lineupRow';
  team.position.set(x, feet);
  const gap = size * 1.12;
  m.lineup.forEach((kind, i) => {
    const off = i - (m.lineup.length - 1) / 2;
    // the outer two a step back, so the four stand around the commander's feet
    const py = Math.abs(off) > 1 ? -size * 0.2 : 0;
    team.addChild(new Graphics().ellipse(off * gap, py + size * 0.42, size * 0.32, size * 0.08).fill({ color: P.shade, alpha: 0.35 }));
    const b = bottle(kind, size);
    b.position.set(off * gap, py);
    team.addChild(b);
  });
  root.addChild(team);
}

/** The light the commander stands in: a soft cone from above onto a pool round the feet, and the
 *  shadow the feet cast on the floor, see-through layers only. */
function spotlight(x: number, feet: number, h: number): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 3; i++) {
    const k = 1 - i * 0.2;
    g.poly([x - h * 0.16 * k, feet - h * 1.1, x + h * 0.16 * k, feet - h * 1.1, x + h * 0.48 * k, feet, x - h * 0.48 * k, feet]).fill({ color: P.sunlight, alpha: 0.05 });
    g.ellipse(x, feet - 4, h * 0.5 * k, h * 0.1 * k).fill({ color: P.sunlight, alpha: 0.12 });
  }
  g.ellipse(x + h * 0.03, feet - 4, h * 0.3, h * 0.055).fill({ color: P.shade, alpha: 0.3 });
  return g.ellipse(x + h * 0.02, feet - 5, h * 0.2, h * 0.035).fill({ color: P.shade, alpha: 0.35 });
}

/** The big green fight button in a brass frame, the one thing on the page that says "go". */
function startButton(root: Container, act: HomeActions, x: number, y: number, w: number): void {
  root.addChild(brassFrame(new Graphics(), x - w / 2, y - START_H / 2, w, START_H, START_H / 2, 12));
  const b = new PillButton(t('start'), w, START_H, 'green', act.play, 86);
  b.position.set(x, y);
  b.label = 'start';
  root.addChild(b);
}

/** A round button beside the fight button: its icon on a medal, a short name on a plate below. */
function sideButton(root: Container, icon: Container, name: string, x: number, y: number, onTap: () => void): Container {
  const c = tappable(new Container(), onTap);
  c.position.set(x, y - 14);
  const cap = caption(name, 2 * SIDE_R + 40, 28);
  const pw = cap.width + 24;
  const ph = cap.height + 8;
  const capPlate = new Graphics().roundRect(-pw / 2, -ph / 2, pw, ph, 17).fill(LIGHT.face).stroke({ width: 3, color: LIGHT.edge });
  capPlate.y = cap.y = SIDE_R + 14 + Math.max(0, ph - 42) / 2;
  c.addChild(medal(SIDE_R), icon, capPlate, cap);
  root.addChild(c);
  return c;
}

/** Today's challenge as a round button that opens its details, the top reward on a badge while
 *  the free attempt is still there to win it. */
function challengeButton(root: Container, m: MetaSave, act: HomeActions, today: string, x: number, y: number): void {
  const cal = calendarIcon();
  cal.scale.set(0.8);
  const c = sideButton(root, cal, t('challenge.title'), x, y, () => act.panel('challenge'));
  c.label = 'challenge';
  if (!canPlayFree(m, today)) return;
  const n = label(String(CHALLENGE_TIERS[CHALLENGE_TIERS.length - 1].reward), 30, { stroke: { color: P.line, width: 5 } });
  const bw = n.width + 50;
  const badge = new Container();
  badge.position.set(SIDE_R * 0.55, -SIDE_R * 0.95);
  badge.addChild(new Graphics().roundRect(-bw / 2, -19, bw, 38, 19).fill(LIGHT.crystal).stroke({ width: 4, color: P.line }), gem(new Graphics(), -bw / 2 + 18, 0, 11));
  n.x = 12;
  badge.addChild(n);
  c.addChild(badge);
}

/** Endless mode as a round button straight into a run. */
function endlessButton(root: Container, act: HomeActions, x: number, y: number): void {
  const loop = infinityIcon();
  loop.scale.set(0.95);
  sideButton(root, loop, t('endless.title'), x, y, act.endless).label = 'endless';
}

type RackView = NonNullable<HomeExtras['rack']>;

/** The brewing rack: a flask on a medal, what it holds on a crystal badge, a red dot when full. */
function rackButton(root: Container, act: HomeActions, rack: RackView, x: number, y: number): Container {
  const icon = flask(new Graphics(), 0, 40, 84, 0x8f5ce0);
  const c = sideButton(root, icon, t('alchemy.rack.name'), x, y, () => act.rack(c));
  c.label = 'rack';
  if (rack.fill <= 0) return c;
  const n = label(t('alchemy.rack.claim', { n: rack.fill }), 30, { stroke: { color: P.line, width: 5 } });
  const bw = n.width + 50;
  const badge = new Container();
  badge.position.set(SIDE_R * 0.55, -SIDE_R * 0.95);
  badge.addChild(new Graphics().roundRect(-bw / 2, -19, bw, 38, 19).fill(LIGHT.crystal).stroke({ width: 4, color: P.line }), gem(new Graphics(), -bw / 2 + 18, 0, 11));
  n.x = 12;
  badge.addChild(n);
  c.addChild(badge);
  if (rack.full) redDot(c, -SIDE_R * 0.7, -SIDE_R * 0.7);
  return c;
}

/** This week's tower rule and tasks, a red dot while a task waits to be claimed. */
function weekButton(root: Container, m: MetaSave, act: HomeActions, x: number, y: number): Container {
  const cal = calendarIcon();
  cal.scale.set(0.8);
  const c = sideButton(root, cal, t('alchemy.week.button'), x, y, () => act.panel('week'));
  c.label = 'week';
  if (weekClaimable(m, true)) redDot(c, SIDE_R * 0.7, -SIDE_R * 0.7);
  return c;
}

/** Lifts a round button until its name plate's foot is at `y` or above. */
function clearAbove(c: Container, y: number): void {
  const foot = c.y + c.getLocalBounds().maxY;
  if (foot > y) c.y -= foot - y;
}
