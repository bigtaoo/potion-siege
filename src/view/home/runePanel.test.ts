// A potion's rune panel (runePanel.ts): the slots, the bag's order, what a tap on a stone offers
// and asks for, the odds in place of the bag, and the board holding all of it in German; and the
// rune button on the potion's panel (runeButton.ts) only once a rune has been held.
import '../layout/measure';
import { Container, FederatedPointerEvent } from 'pixi.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadLocale, setLocale, t } from '../../i18n';
import { texts } from '../../game/testWorld';
import { newMeta, type MetaSave } from '../../sim/meta';
import { BAG_MAX } from '../../sim/runeSave';
import { runeOf } from '../../sim/runeCodes';
import { HERO_KINDS } from '../../sim/types';
import { lightPanel } from '../kit';
import { loadRuneText, rt } from '../runes/text';
import { heroPanel } from './heroPanel';
import { boxIn } from './hintPlace';
import { loggedActions, PHONE } from './homeTestBits';
import { bagOrder, MIN_H, pctOf, resetRunePanel, runeDoes, runePanel } from './runePanel';

const tap = (b: Container) => b.emit('pointertap', { stopPropagation: () => {} } as unknown as FederatedPointerEvent);
const last = <T>(a: readonly T[]): T | undefined => a[a.length - 1];
/** The words as read, wrapped lines joined back. */
const said = (root: Container) => texts(root).map((w) => w.replace(/\s+/g, ' '));
const find = (root: Container, name: string) => root.getChildByLabel(name, true) as Container | null;

function saved(edit: (m: MetaSave) => void = () => {}): MetaSave {
  const m = newMeta();
  m.unlocked = [...HERO_KINDS];
  m.runes.seen = true;
  edit(m);
  return m;
}

/** The panel as drawn, then each tap on it redrawn the way home does (act.panel). */
function live(m: MetaSave) {
  const log = loggedActions();
  const draw = () => runePanel(m, log.act, 'fire', PHONE);
  return { log, draw };
}

beforeEach(resetRunePanel);

describe('the rune words', () => {
  it('writes a permille as a percent, one place only when it has one', () => {
    expect(pctOf(45)).toBe('4.5');
    expect(pctOf(90)).toBe('9');
    expect(runeDoes(runeOf(3, 3))).toBe(rt('hunterDo', { p: '10.5' }));
  });

  it('puts kinds the potion has not got first, then higher tiers, and keeps each rune its index', () => {
    const bag = [runeOf(0, 0), runeOf(1, 0), runeOf(1, 3), runeOf(0, 2), runeOf(2, 1)];
    // swift on the potion: keen legendary, sweep, keen common, then the swifts by tier
    expect(bagOrder(bag, [runeOf(0, 1)])).toEqual([2, 4, 1, 3, 0]);
    expect(bagOrder([], [])).toEqual([]);
  });
});

describe('the rune panel', () => {
  it('shows each slot filled or empty, and the bag with its count and the shards held', () => {
    const m = saved((s) => {
      s.runes.on.fire = [runeOf(0, 1)];
      s.runes.bag = [runeOf(1, 0), runeOf(2, 2)];
      s.cards.shards = 77;
    });
    const words = said(live(m).draw());
    expect(words).toContain(rt('swift'));
    expect(words).toContain(runeDoes(runeOf(0, 1)));
    expect(words.filter((w) => w === rt('empty'))).toHaveLength(2);
    expect(words).toContain(rt('bag', { n: 2, max: BAG_MAX }));
    expect(words).toContain(rt('shards', { n: 77 }));
    expect(words).toContain(rt('title', { name: t('hero.fire') }));
  });

  it('offers fit, refine and dismantle for a bag rune, and asks for the one tapped', () => {
    const m = saved((s) => {
      s.runes.bag = [runeOf(1, 0), runeOf(4, 1)];
      s.cards.shards = 1000;
    });
    const { log, draw } = live(m);
    // the rare bulwark is drawn first, at bag index 1
    tap(find(draw(), 'rune_bag_0')!);
    expect(last(log.calls)).toEqual(['panel', ['runes_fire']]);
    let panel = draw();
    expect(said(panel).some((w) => w.includes(runeDoes(runeOf(4, 1))))).toBe(true);
    expect(find(panel, 'rune_off')).toBeNull();
    tap(find(panel, 'rune_refine')!);
    expect(last(log.calls)).toEqual(['rune', ['fire', 'refine', { i: 1 }]]);
    // a refine keeps the pick; a fit lets it go
    panel = draw();
    tap(find(panel, 'rune_fit')!);
    expect(last(log.calls)).toEqual(['rune', ['fire', 'fit', { i: 1 }]]);
    expect(find(draw(), 'rune_fit')).toBeNull();
    tap(find(draw(), 'rune_bag_1')!);
    tap(find(draw(), 'rune_dismantle')!);
    expect(last(log.calls)).toEqual(['rune', ['fire', 'dismantle', { i: 0 }]]);
  });

  it('turns fit into swap for a kind on the potion, and holds it off when the slots are full', () => {
    const m = saved((s) => {
      s.runes.on.fire = [runeOf(0, 0), runeOf(1, 0), runeOf(2, 0)];
      s.runes.bag = [runeOf(0, 3), runeOf(5, 0)];
    });
    const { log, draw } = live(m);
    tap(find(draw(), 'rune_bag_0')!); // resonance, a kind not on fire
    expect(texts(find(draw(), 'rune_fit')!)).toEqual([rt('full')]);
    tap(find(draw(), 'rune_fit')!);
    expect(log.calls.filter(([k]) => k === 'rune')).toHaveLength(0);
    tap(find(draw(), 'rune_bag_1')!); // the legendary swift
    expect(texts(find(draw(), 'rune_fit')!)).toEqual([rt('swap')]);
  });

  it('offers refine and take off for a slot, take off held while the bag is full, refine at the top tier', () => {
    const m = saved((s) => {
      s.runes.on.fire = [runeOf(3, 3)];
      s.runes.bag = Array.from({ length: BAG_MAX }, () => runeOf(0, 0));
    });
    const { log, draw } = live(m);
    tap(find(draw(), 'rune_slot_0')!);
    const panel = draw();
    expect(texts(find(panel, 'rune_refine')!)).toEqual([rt('top')]);
    expect(texts(find(panel, 'rune_off')!)).toEqual([rt('bagFull')]);
    tap(find(panel, 'rune_off')!);
    tap(find(panel, 'rune_refine')!);
    expect(log.calls.filter(([k]) => k === 'rune')).toHaveLength(0);
    m.runes.bag.pop();
    tap(find(draw(), 'rune_off')!);
    expect(last(log.calls)).toEqual(['rune', ['fire', 'off', { kind: 'fire', i: 0 }]]);
    // an empty slot has nothing to pick
    expect(find(draw(), 'rune_slot_1')!.eventMode).not.toBe('static');
  });

  it('shows the odds and where runes come from in place of the bag, and back', () => {
    const m = saved((s) => (s.runes.bag = [runeOf(0, 0)]));
    const { draw } = live(m);
    tap(find(draw(), 'rune_odds')!);
    const words = said(draw());
    expect(words).toContain(rt('oddsTitle'));
    expect(words).toContain(rt('noPity'));
    expect(find(draw(), 'rune_bag_0')).toBeNull();
    tap(find(draw(), 'rune_odds')!);
    expect(find(draw(), 'rune_bag_0')).not.toBeNull();
  });

  it('forgets a pick made on another potion', () => {
    const m = saved((s) => (s.runes.bag = [runeOf(0, 0)]));
    const { log, draw } = live(m);
    tap(find(draw(), 'rune_bag_0')!);
    expect(find(runePanel(m, log.act, 'ice', PHONE), 'rune_fit')).toBeNull();
  });
});

describe('the rune panel in German', () => {
  beforeAll(async () => {
    expect(await loadLocale('de')).toBe(true);
    setLocale('de');
    await loadRuneText('de');
  });
  afterAll(async () => {
    setLocale('en');
    await loadRuneText('en');
  });

  /** Every word's box inside the board, with a full bag, a pick, and then the odds. */
  function inside(panel: Container): void {
    const box = panel.children[1] as Container;
    const h = box.children[0].getLocalBounds().height;
    const all: Container[] = [];
    const walk = (c: Container) => {
      if (!c.visible) return;
      all.push(c);
      for (const k of c.children) walk(k as Container);
    };
    walk(box);
    for (const c of all.filter((c) => c.label?.startsWith('rune_') || (c as { text?: string }).text !== undefined)) {
      const b = boxIn(box, c);
      expect(b.x, c.label).toBeGreaterThanOrEqual(-470);
      expect(b.x + b.w, c.label).toBeLessThanOrEqual(470);
      expect(b.y + b.h, c.label).toBeLessThanOrEqual(h / 2);
    }
  }

  it('holds the slots, a pick, the full bag and the odds on its board', () => {
    const m = saved((s) => {
      s.runes.on.fire = [runeOf(3, 3), runeOf(4, 3), runeOf(5, 3)];
      s.runes.bag = Array.from({ length: BAG_MAX }, (_, i) => runeOf(i % 6, i % 4));
      s.cards.shards = 99999;
    });
    const { draw } = live(m);
    tap(find(draw(), 'rune_bag_0')!);
    inside(draw());
    tap(find(draw(), 'rune_odds')!);
    inside(draw());
    // it has grown past its least height for all that
    expect((draw().children[1] as Container).children[0].getLocalBounds().height).toBeGreaterThan(lightPanel(940, MIN_H).getLocalBounds().height);
  });
});

describe('the rune button on a potion panel', () => {
  it('is there only from the first rune on, and opens the potion runes', () => {
    const m = saved((s) => (s.runes.seen = false));
    const { act, calls } = loggedActions();
    expect(find(heroPanel(m, act, 'fire', PHONE), 'runes_open')).toBeNull();
    m.runes.seen = true;
    const b = find(heroPanel(m, act, 'fire', PHONE), 'runes_open')!;
    expect(texts(b)).toEqual([t('alchemy.runes')]);
    tap(b);
    expect(last(calls)).toEqual(['rune', ['fire']]);
  });
});
