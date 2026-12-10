// A potion's runes (S19, sim/runeRoll.ts) in a panel of their own, opened from its potion panel
// beside the talents: its three slots along the top, each with its stone, the kind's name and
// what it does; under them the bag, kinds this potion has not got first, higher tiers first. A tap
// on a stone picks it: the buttons for what can be done with it come up (fit or swap, refine,
// dismantle; refine or take off for one on the potion). The "?" shows the odds instead of the bag.
// It grows with long words (German), so nothing runs off its board.

import '../../i18n/cardsText';
import { Container, Graphics } from 'pixi.js';
import { t } from '../../i18n';
import type { MetaSave } from '../../sim/meta';
import { refineCost, RUNE_ODDS, DISMANTLE_GIVES, type RuneAt } from '../../sim/runeRoll';
import { runeValue } from '../../sim/runeMods';
import { BAG_MAX, ENDLESS_RUNE_EVERY, RUNE_SLOTS } from '../../sim/runeSave';
import { runeKind, runeTier } from '../../sim/runeCodes';
import type { HeroKind } from '../../sim/types';
import { fit as fitText, ink, inkWrapped, lightTile, P, PillButton, tappable } from '../kit';
import type { MenuFit } from '../viewport';
import { rt } from '../runes/text';
import { runeStone, TIER_COLOR } from '../runes/stone';
import { frame } from './frame';
import type { HomeActions, RuneOp } from './types';

const TIERS = ['common', 'rare', 'epic', 'legendary'] as const;
/** The board's least height: a few bag rows and no pick, with no gap under them. */
export const MIN_H = 1000;
/** The slots' tiles: width, the gap, and the least height. */
const SW = 272;
const SG = 22;
const SH = 250;
/** The bag's grid: stones a row, the step between centres, a stone's radius. */
const COLS = 8;
const STEP = 104;
const R = 40;

/** The stone picked, on this potion's panel; the odds shown in place of the bag. */
let picked: { kind: HeroKind; at: RuneAt } | null = null;
let odds = false;

/** Forgets the pick and the odds (a test, or another potion's panel). */
export function resetRunePanel(): void {
  picked = null;
  odds = false;
}

/** "+3%" or "+2.5%": a permille as percent, one decimal when it has one. */
export function pctOf(permille: number): string {
  return permille % 10 === 0 ? String(permille / 10) : (permille / 10).toFixed(1);
}

/** What rune `code` does, in words. */
export function runeDoes(code: number): string {
  return rt(`${runeKind(code)}Do`, { p: pctOf(runeValue(code)) });
}

/** "Swift · Rare". */
const runeName = (code: number): string => `${rt(runeKind(code))} · ${t(`cards.rarity.${TIERS[runeTier(code)]}`)}`;

/** The bag's runes with their indexes, kinds not on the potion first, higher tiers first, else as held. */
export function bagOrder(bag: readonly number[], on: readonly number[]): number[] {
  const has = new Set(on.map(runeKind));
  return bag
    .map((r, i) => ({ r, i }))
    .sort(
      (a, b) =>
        Number(has.has(runeKind(a.r))) - Number(has.has(runeKind(b.r))) ||
        runeTier(b.r) - runeTier(a.r) ||
        runeKind(a.r).localeCompare(runeKind(b.r)) ||
        a.i - b.i,
    )
    .map((x) => x.i);
}

export function runePanel(m: MetaSave, act: HomeActions, kind: HeroKind, fit: MenuFit): Container {
  if (picked && picked.kind !== kind) resetRunePanel();
  const s = m.runes;
  const on = s.on[kind] ?? [];
  // a pick whose rune is gone (fitted, dismantled) is dropped
  if (picked && (picked.at.kind ? on : s.bag)[picked.at.i] === undefined) picked = null;
  const redraw = () => act.panel(`runes_${kind}`);
  const pick = (at: RuneAt) => {
    const same = picked && picked.at.kind === at.kind && picked.at.i === at.i;
    picked = same ? null : { kind, at };
    redraw();
  };
  const body = new Container();
  let y = 0;
  const hint = inkWrapped(rt('slotsHint'), 28, 840, { fill: P.inkSoft, lineHeight: 36 });
  hint.anchor.set(0.5, 0);
  body.addChild(hint);
  y += hint.height + 24;
  y = slots(body, on, kind, y, pick) + 26;
  if (picked) y = actions(body, m, act, kind, picked.at, y) + 26;
  y = bagHead(body, m, redraw, y) + 16;
  y = odds ? oddsBlock(body, y) : bag(body, s.bag, on, y, pick);
  const h = Math.max(MIN_H, Math.ceil(y + 150));
  const { panel, box } = frame(act, rt('title', { name: t(`hero.${kind}`) }), h, fit);
  body.y = -h / 2 + 110;
  box.addChild(body);
  return panel;
}

/** The potion's three slots from `y`; the row's foot. */
function slots(body: Container, on: readonly number[], kind: HeroKind, y: number, pick: (at: RuneAt) => void): number {
  const tiles: { c: Container; texts: Container }[] = [];
  let tall = SH;
  for (let i = 0; i < RUNE_SLOTS; i++) {
    const code = on[i];
    const c = new Container();
    c.label = `rune_slot_${i}`;
    const texts = new Container();
    const stone = runeStone(code ?? null, 48);
    stone.y = 64;
    c.addChild(stone);
    if (code === undefined) {
      const e = fitText(ink(rt('empty'), 30, { fill: P.inkSoft }), SW - 30);
      e.y = 150;
      texts.addChild(e);
    } else {
      const n = fitText(ink(rt(runeKind(code)), 34, { fill: P.ink, fontWeight: '900' }), SW - 30);
      n.y = 140;
      const tier = fitText(ink(t(`cards.rarity.${TIERS[runeTier(code)]}`), 26, { fill: P.inkSoft }), SW - 30);
      tier.y = 176;
      const d = inkWrapped(runeDoes(code), 26, SW - 30, { fill: P.brassDark, lineHeight: 32 });
      d.anchor.set(0.5, 0);
      d.y = 198;
      texts.addChild(n, tier, d);
      tappable(c, () => pick({ kind, i }));
      tall = Math.max(tall, d.y + d.height + 20);
    }
    c.addChild(texts);
    tiles.push({ c, texts });
  }
  tiles.forEach(({ c }, i) => {
    const code = on[i];
    const tile = lightTile(SW, tall, 22);
    tile.y = tall / 2;
    c.addChildAt(tile, 0);
    if (code !== undefined && picked?.at.kind === kind && picked.at.i === i) {
      c.addChild(new Graphics().roundRect(-SW / 2 - 6, -6, SW + 12, tall + 12, 26).stroke({ width: 8, color: P.brass }));
    }
    c.position.set((i - 1) * (SW + SG), y);
    body.addChild(c);
  });
  return y + tall;
}

/** The picked rune's name and what it does, and the buttons for it, from `y`; their foot. */
function actions(body: Container, m: MetaSave, act: HomeActions, kind: HeroKind, at: RuneAt, y: number): number {
  const s = m.runes;
  const code = (at.kind ? s.on[at.kind] : s.bag)?.[at.i];
  if (code === undefined) return y;
  const tap = (op: RuneOp) => () => {
    if (op !== 'refine') picked = null;
    act.rune?.(kind, op, at);
  };
  const line = fitText(ink(`${runeName(code)}: ${runeDoes(code)}`, 30, { fill: P.ink }), 860);
  line.y = y + 20;
  body.addChild(line);
  const cost = refineCost(s, at);
  const buttons: PillButton[] = [];
  if (!at.kind) {
    const on = s.on[kind] ?? [];
    const swap = on.some((r) => runeKind(r) === runeKind(code));
    const fitB = new PillButton(swap ? rt('swap') : on.length >= RUNE_SLOTS ? rt('full') : rt('put'), 270, 96, 'green', tap('fit'), 38);
    fitB.setEnabled(swap || on.length < RUNE_SLOTS);
    fitB.label = 'rune_fit';
    buttons.push(fitB);
  }
  const ref = new PillButton(cost === null ? rt('top') : rt('refine', { n: cost }), 270, 96, 'purple', tap('refine'), 38);
  ref.setEnabled(cost !== null && m.cards.shards >= cost);
  ref.label = 'rune_refine';
  buttons.push(ref);
  if (at.kind) {
    const off = new PillButton(s.bag.length >= BAG_MAX ? rt('bagFull') : rt('takeOff'), 270, 96, 'brass', tap('off'), 38);
    off.setEnabled(s.bag.length < BAG_MAX);
    off.label = 'rune_off';
    buttons.push(off);
  } else {
    const dis = new PillButton(rt('dismantle', { n: DISMANTLE_GIVES[runeTier(code)] }), 270, 96, 'red', tap('dismantle'), 38);
    dis.label = 'rune_dismantle';
    buttons.push(dis);
  }
  buttons.forEach((b, i) => {
    b.position.set((i - (buttons.length - 1) / 2) * 290, y + 100);
    body.addChild(b);
  });
  return y + 150;
}

/** "Bag n/60" on the left, the shards held and the odds' "?" on the right, at `y`; the line's foot. */
function bagHead(body: Container, m: MetaSave, redraw: () => void, y: number): number {
  const head = fitText(ink(rt('bag', { n: m.runes.bag.length, max: BAG_MAX }), 36, { fill: P.brassDark, fontWeight: '900' }), 400);
  head.anchor.set(0, 0.5);
  head.position.set(-430, y + 30);
  const shards = fitText(ink(rt('shards', { n: m.cards.shards }), 32, { fill: P.inkSoft }), 300);
  shards.anchor.set(1, 0.5);
  shards.position.set(320, y + 30);
  const q = new PillButton(odds ? '✕' : '?', 84, 72, 'brass', () => {
    odds = !odds;
    redraw();
  }, 40);
  q.label = 'rune_odds';
  q.position.set(390, y + 30);
  body.addChild(head, shards, q);
  return y + 66;
}

/** The bag's stones in rows from `y`; the grid's foot. */
function bag(body: Container, list: readonly number[], on: readonly number[], y: number, pick: (at: RuneAt) => void): number {
  if (list.length === 0) {
    const e = inkWrapped(rt('bagEmpty'), 32, 840, { fill: P.inkSoft });
    e.anchor.set(0.5, 0);
    e.y = y + 30;
    body.addChild(e);
    return y + 30 + e.height;
  }
  const grid = new Container();
  grid.y = y;
  const order = bagOrder(list, on);
  const rows = Math.ceil(order.length / COLS);
  grid.addChild(new Graphics().roundRect(-COLS * STEP / 2 - 12, 0, COLS * STEP + 24, rows * STEP + 24, 24).fill(0xe6dac2));
  order.forEach((i, n) => {
    const c = new Container();
    c.label = `rune_bag_${n}`;
    c.position.set((n % COLS - (COLS - 1) / 2) * STEP, 12 + STEP / 2 + Math.floor(n / COLS) * STEP);
    const sel = !picked?.at.kind && picked?.at.i === i;
    if (sel) c.addChild(new Graphics().circle(0, 0, R + 12).fill({ color: P.brassLight }).stroke({ width: 6, color: P.brass }));
    c.addChild(runeStone(list[i], R));
    tappable(c, () => pick({ i }));
    grid.addChild(c);
  });
  body.addChild(grid);
  return y + rows * STEP + 24;
}

/** Where runes come from and each row's odds by tier, in the tiers' colours, from `y`; the foot. */
/** Odds columns: centred, the last one ending inside the 840 body. */
const ODDS_X = 12;
const ODDS_STEP = 112;

function oddsBlock(body: Container, y: number): number {
  const head = ink(rt('oddsTitle'), 36, { fill: P.brassDark, fontWeight: '900' });
  head.y = y + 24;
  const from = inkWrapped(rt('from'), 28, 840, { fill: P.ink, lineHeight: 36 });
  from.anchor.set(0.5, 0);
  from.y = y + 56;
  body.addChild(head, from);
  let at = from.y + from.height + 24;
  const names = new Container();
  TIERS.forEach((tier, i) => {
    const n = fitText(ink(t(`cards.rarity.${tier}`), 26, { fill: TIER_COLOR[i], fontWeight: '900' }), 104);
    n.position.set(ODDS_X + i * ODDS_STEP, at);
    names.addChild(n);
  });
  body.addChild(names);
  at += 44;
  RUNE_ODDS.forEach((row, r) => {
    const f = (r + 1) * ENDLESS_RUNE_EVERY;
    const name = fitText(ink(r < RUNE_ODDS.length - 1 ? rt('oddsRow', { n: r + 1, f }) : rt('oddsLast', { f }), 26, { fill: P.ink }), 350);
    name.anchor.set(1, 0.5);
    name.position.set(-55, at);
    body.addChild(name);
    row.forEach((p, i) => {
      const v = ink(`${p}%`, 28, { fill: P.ink });
      v.position.set(ODDS_X + i * ODDS_STEP, at);
      body.addChild(v);
    });
    at += 48;
  });
  const pity = inkWrapped(rt('noPity'), 26, 840, { fill: P.inkSoft, lineHeight: 34 });
  pity.anchor.set(0.5, 0);
  pity.y = at + 10;
  body.addChild(pity);
  return pity.y + pity.height;
}
