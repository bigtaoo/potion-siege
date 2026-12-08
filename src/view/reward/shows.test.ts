import '../layout/measure';
import { Container, Text } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { formatAmount, t } from '../../i18n';
import { texts } from '../../game/testWorld';
import { HERO_KINDS } from '../../sim/types';
import { CHEST, chestParts, rays } from './chestArt';
import { CALM_BEATS, CHEST_BEATS, ChestShow, chestTitle } from './chestShow';
import { GainShow } from './gainShow';
import { SHOW_MAX, type PurseTarget, type RewardCue, type Show } from './show';
import { UNLOCK_BEATS, UNLOCK_CALM, UnlockShow } from './unlockShow';

function page(before = 40, after = 100) {
  const root = new Container();
  const purse = new Container();
  purse.position.set(900, 60);
  const count = new Text({ text: formatAmount(before) });
  root.addChild(purse, count);
  const target: PurseTarget = { purse: () => purse, count: () => count, before, after };
  return { root, purse, count, target };
}

const heard = (s: Show): RewardCue[] => {
  const out: RewardCue[] = [];
  s.sound = (c) => out.push(c);
  return out;
};

/** Plays `s` frame by frame at 30 a second to its end. */
function playOut(s: Show): void {
  for (let i = 0; i < 200 && !s.done; i++) s.update(1 / 30);
}

describe('the chest art', () => {
  it('builds a chest of each kind, its lid hinged at the back and its glow unlit', () => {
    for (const kind of ['free', 'chapter', 'star'] as const) {
      const c = chestParts(kind);
      expect(c.root.children).toContain(c.body);
      expect(c.lid.y).toBe(0);
      expect(c.root.getLocalBounds().width).toBeGreaterThanOrEqual(CHEST.w);
    }
    expect(rays(8, 100).getLocalBounds().width).toBeGreaterThan(150);
  });
});

describe('the chest show', () => {
  it('names the chest it opens', () => {
    expect(chestTitle('free')).toBe(t('store.chest.name'));
    expect(chestTitle('chapter')).toBe(t('chapter.chest'));
    expect(chestTitle('star')).toBe(t('reveal.starChest'));
    expect(texts(new ChestShow('star', 80, null, false))).toEqual(expect.arrayContaining([t('reveal.starChest'), t('reveal.skip')]));
  });

  it('shakes, opens and pays out within 2.5 s, its sounds on the beats, the purse at its new count at the end', () => {
    const { root, count, target } = page();
    const s = new ChestShow('free', 60, target, false);
    root.addChild(s);
    const cues = heard(s);
    expect(s.length).toBeLessThanOrEqual(SHOW_MAX);
    expect(s.blocking).toBe(true);
    s.update(CHEST_BEATS.shake[0] + 0.2);
    expect(cues).toEqual(['chestShake']);
    s.update(CHEST_BEATS.open[1] - CHEST_BEATS.shake[0] - 0.2);
    expect(cues).toEqual(['chestShake', 'chestOpen']);
    s.update(CHEST_BEATS.fly - CHEST_BEATS.open[1] + 0.01);
    expect(cues).toEqual(['chestShake', 'chestOpen', 'gain']);
    s.update(0.6);
    expect(texts(s)).toContain(t('reward', { n: 60 }));
    playOut(s);
    expect(s.done).toBe(true);
    expect(count.text).toBe(formatAmount(100));
  });

  it('calm: shorter, no shake or its sound, nothing turning', () => {
    const { root, target } = page();
    const s = new ChestShow('chapter', 60, target, true);
    root.addChild(s);
    const cues = heard(s);
    expect(s.length).toBe(CALM_BEATS.fade[1]);
    expect(s.length).toBeLessThan(new ChestShow('chapter', 60, null, false).length);
    s.update(0.5);
    expect(cues).toEqual(['chestOpen', 'gain']);
    const turning = (c: Container): boolean => c.rotation !== 0 || c.children.some((k) => turning(k as Container));
    s.update(0.3);
    expect(turning(s)).toBe(false);
  });

  it('lands at once on a skip: the purse paid, no more sounds', () => {
    const { root, count, target } = page();
    const s = new ChestShow('star', 60, target, false);
    root.addChild(s);
    const cues = heard(s);
    s.update(0.4);
    s.finish();
    expect(cues).toEqual(['chestShake']);
    expect(count.text).toBe(formatAmount(100));
    expect(s.visible).toBe(false);
  });

  it('lays out to the page, the skip line low, clear of the tab bar', () => {
    const s = new ChestShow('free', 60, null, false);
    s.layout(800, 1500);
    const hint = s.children.find((c) => c instanceof Text && c.text === t('reveal.skip'))!;
    expect(hint.x).toBe(400);
    expect(hint.y).toBeGreaterThan(750 + 110);
    expect(hint.y).toBeLessThan(1300);
  });
});

describe('the crystals from a button', () => {
  it('pop "+N" over the button and fly to the purse, taking no taps, within 2.5 s', () => {
    const { root, count, target } = page();
    const s = new GainShow(60, { x: 300, y: 900 }, target, false);
    root.addChild(s);
    const cues = heard(s);
    expect(s.blocking).toBe(false);
    expect(s.eventMode).toBe('none');
    expect(s.length).toBeLessThanOrEqual(SHOW_MAX);
    s.update(0.2);
    expect(cues).toEqual(['gain']);
    const pop = s.children.find((c) => c instanceof Text)!;
    expect(pop.x).toBe(300);
    expect(pop.y).toBeLessThan(900 - 60);
    playOut(s);
    expect(count.text).toBe(formatAmount(100));
  });

  it('calm: the "+N" stays put', () => {
    const s = new GainShow(60, { x: 300, y: 900 }, null, true);
    s.update(0.2);
    const pop = s.children.find((c) => c instanceof Text)!;
    expect(pop.y).toBe(840);
    expect(pop.scale.x).toBe(1);
  });
});

describe('a new potion’s reveal', () => {
  it('shows each potion’s bottle, name and role under "New potion!" within 2.5 s', () => {
    for (const kind of HERO_KINDS) {
      const s = new UnlockShow(kind, false);
      expect(s.length).toBe(UNLOCK_BEATS.fade[1]);
      expect(s.length).toBeLessThanOrEqual(SHOW_MAX);
      expect(texts(s)).toEqual(expect.arrayContaining([t('reveal.newPotion'), t(`hero.${kind}`), t(`role.${kind}`)]));
    }
  });

  it('sounds as the bottle springs up, takes the page, and fades out', () => {
    const s = new UnlockShow('fire', false);
    const cues = heard(s);
    expect(s.blocking).toBe(true);
    s.update(UNLOCK_BEATS.bottle[0] / 2);
    expect(cues).toEqual([]);
    s.update(UNLOCK_BEATS.bottle[1]);
    expect(cues).toEqual(['unlock']);
    playOut(s);
    expect(s.done).toBe(true);
    expect(cues).toEqual(['unlock']);
  });

  it('calm: shorter, its sound at once', () => {
    const s = new UnlockShow('fire', true);
    const cues = heard(s);
    expect(s.length).toBe(UNLOCK_CALM.fade[1]);
    s.update(0.01);
    expect(cues).toEqual(['unlock']);
    s.layout(700, 1300);
    s.update(0.5);
    expect(s.done).toBe(false);
  });
});

/** The text in `root` that reads `text` (found at any depth). */
function textOf(root: Container, text: string): Text {
  const found = [...walk(root)].find((c) => c instanceof Text && c.text === text);
  if (!(found instanceof Text)) throw new Error(`no text "${text}"`);
  return found;
}

function* walk(c: Container): Generator<Container> {
  for (const x of c.children) { yield x; yield* walk(x); }
}

const LONG = 'Ein sehr langer Trankname, der auf zwei Zeilen umbricht';

describe('words that wrap', () => {
  it('push the potion’s role down under its name, and lift the chest’s title clear of the gain', () => {
    const u = new UnlockShow('fire', false);
    const name = textOf(u, t('hero.fire'));
    const role = textOf(u, t('role.fire'));
    const short = role.getBounds().top;
    name.text = LONG;
    u.layout(1080, 1920);
    playOut(u);
    expect(role.getBounds().top).toBeGreaterThan(short);
    expect(role.getBounds().top).toBeGreaterThanOrEqual(name.getBounds().bottom);

    const c = new ChestShow('chapter', 60, null, false);
    const title = textOf(c, chestTitle('chapter'));
    title.text = LONG;
    c.layout(1080, 1920);
    playOut(c);
    const gain = textOf(c, t('reward', { n: 60 }));
    expect(title.getBounds().bottom).toBeLessThanOrEqual(gain.getBounds().top);
  });
});
