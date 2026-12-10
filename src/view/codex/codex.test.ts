// The codex's taps: a tab turns the page (and the page stays turned for the next build), and an
// enemy card asks for that enemy's panel. What fits where is layout.test.ts's job.
import '../layout/measure';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { Text, type Container } from 'pixi.js';
import { t } from '../../i18n';
import { REACTION_MASTERY } from '../../sim/achievements';
import { newMeta, type MetaSave } from '../../sim/meta';
import { BALANCE, ENEMY_KINDS, HERO_KINDS, LINEUP, REACTION_IDS, type EnemyKind } from '../../sim/types';
import { fakeArt } from '../fakeArt';
import { buildCodex, isEnemy, setCodexPage } from '.';
import { masteryStars, REACTION_PAIRS } from './reactions';

const AREA = { x: 0, y: 150, w: 1080, h: 1978, wide: false };

/** Everything under `c` that answers a tap, in drawing order. */
function taps(c: Container): Container[] {
  const out: Container[] = [];
  const walk = (n: Container): void => {
    if (n.listenerCount('pointertap') > 0) out.push(n);
    for (const k of n.children) walk(k);
  };
  walk(c);
  return out;
}

const tap = (c: Container): void => void c.emit('pointertap', {} as never);
const page = (root: Container): Container => root.children[0];
const tabs = (root: Container): Container => root.children[1];

afterEach(() => setCodexPage('potions'));

describe('codex', () => {
  it('turns to the tapped page and stays there', async () => {
    const root = buildCodex(newMeta(), AREA, () => {}, () => {});
    // the open page's tab takes no tap: potions is lit, enemies, reactions and achievements are not
    expect(taps(tabs(root))).toHaveLength(3);
    tap(taps(tabs(root))[0]);
    await Promise.resolve();
    expect(taps(page(root)).length).toBe(ENEMY_KINDS.length);
    const again = buildCodex(newMeta(), AREA, () => {}, () => {});
    expect(taps(page(again)).length).toBe(ENEMY_KINDS.length);
  });

  it('opens the tapped enemy', () => {
    setCodexPage('enemies');
    const opened: EnemyKind[] = [];
    const root = buildCodex(newMeta(), AREA, () => {}, (k) => opened.push(k));
    for (const card of taps(page(root))) tap(card);
    expect(new Set(opened)).toEqual(new Set(ENEMY_KINDS));
  });

  it('tells an enemy panel from the others', () => {
    expect(ENEMY_KINDS.every(isEnemy)).toBe(true);
    expect(isEnemy('fire')).toBe(false);
    expect(isEnemy('settings')).toBe(false);
    expect(isEnemy(null)).toBe(false);
  });
});

describe('the potions page', () => {
  afterAll(() => vi.unstubAllGlobals());

  /** Every potion's row, in the list scrolling over the board's foot (the board's last child). */
  const allRows = (): Container[] => {
    const board = page(buildCodex(newMeta(), AREA, () => {}, () => {})).children[0] as Container;
    return (board.children[board.children.length - 1] as Container).children[0].children as Container[];
  };
  /** Each open potion's row: the potions standing in its forms below the ultimate. */
  const rows = (): Container[] => allRows().filter((_, i) => LINEUP.includes(HERO_KINDS[i]));
  const standing = (r: Container): Container[] => r.children[r.children.length - 2].children as Container[];

  it('stands one painted potion in each form once the art is in, taller and crowned with each star', async () => {
    expect(rows().map((r) => standing(r).length)).toEqual(LINEUP.map(() => 0));
    await fakeArt();
    for (const r of rows()) {
      const forms = standing(r);
      expect(forms).toHaveLength(BALANCE.maxStar - 1);
      const tall = forms.map((p) => p.getLocalBounds().height);
      expect(tall[1]).toBeGreaterThan(tall[0]);
      expect(tall[2]).toBeGreaterThan(tall[1]);
      // the crown is the figure's eighth part, as on the field
      expect(forms.map((p) => p.children[7].visible)).toEqual([false, true, true]);
    }
  });

  it('keeps every row readable however many potions there are, the rest scrolling under the stars', () => {
    const ys = allRows().map((r) => r.y);
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(150);
    const board = page(buildCodex(newMeta(), AREA, () => {}, () => {})).children[0] as Container;
    expect(board.getBounds().y + board.getBounds().height).toBeLessThanOrEqual(AREA.y + AREA.h);
  });

  it("writes each potion's temperament under its forms", () => {
    const words = allRows().map((r) =>
      r.children.filter((c): c is Text => c instanceof Text).map((c) => c.text),
    );
    HERO_KINDS.forEach((kind, i) => expect(words[i]).toContain(t(`temper.${kind}`)));
  });

  it("keeps the wide page's tabs in the top bar's row while they fit there, else gives them a row", () => {
    const wide = { x: 230, y: 170, w: 1690, h: 910, wide: true };
    // four tabs: room for them in the row when the medals end early
    const roomy = buildCodex(newMeta(), { ...wide, bar: 600 }, () => {}, () => {});
    expect(tabs(roomy).children[0].y).toBe(70);
    // a top bar of five medals leaves too little room
    const full = buildCodex(newMeta(), { ...wide, bar: 1140 }, () => {}, () => {});
    expect(tabs(full).children[0].y).toBe(wide.y + 58);
    expect(page(full).getBounds().y).toBeGreaterThan(page(roomy).getBounds().y);
  });
});

describe('the reactions page', () => {
  /** Each row's name, top to bottom. */
  const names = (m: MetaSave): string[] => {
    setCodexPage('reactions');
    const board = page(buildCodex(m, AREA, () => {}, () => {})).children[0] as Container;
    return (board.children.slice(-REACTION_IDS.length) as Container[]).map((r) => (r.children.find((c) => c instanceof Text && c.anchor.x === 0) as Text).text);
  };

  it('hides a reaction never set off, its pair shown as the hint, and names it once it went off', () => {
    const m = newMeta();
    expect(names(m)).toEqual(REACTION_IDS.map(() => '? ? ?'));
    m.achievements.stats.reactions.blizzard = REACTION_MASTERY[1];
    expect(names(m)[REACTION_IDS.indexOf('blizzard')]).toBe(t('codex.rx.blizzard'));
    expect(masteryStars(REACTION_MASTERY[1])).toBe(2);
    expect(masteryStars(REACTION_MASTERY[0] - 1)).toBe(0);
    expect(Object.keys(REACTION_PAIRS)).toEqual([...REACTION_IDS]);
  });
});
