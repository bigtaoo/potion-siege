// The colourblind marks (kindMarks.ts) and where the battle draws them (heroCells.ts): a shape of
// its own for each kind, on the cells only with the switch on, drawn again when a kind changes.
import { Container, Graphics } from 'pixi.js';
import { afterEach, describe, expect, it } from 'vitest';
import { Battle } from '../sim/battle';
import { battleSetup, newMeta } from '../sim/meta';
import { BALANCE, HERO_KINDS, type HeroKind } from '../sim/types';
import { access, applyAccess, textSize, BIG_TEXT_UNDER } from './access';
import { badgeKeys, KEY_BASE, KIND_SPAN } from './battleView/heroCells';
import { kindMark } from './kindMarks';
import { label } from './ui';

afterEach(() => applyAccess({ colorblind: false, bigText: false }));

/** The drawing a mark leaves: its instructions' kinds and the points of its paths. */
function shape(kind: HeroKind): string {
  const g = new Graphics();
  kindMark(g, kind, 0, 0, 20);
  return JSON.stringify(g.context.instructions.map((i) => [i.action, 'path' in i.data ? i.data.path.instructions : null]));
}

/** A battle with every cell open and a level 1 hero of `kind` in each. */
function full(kind: HeroKind = 'fire'): Battle {
  const b = new Battle(1, battleSetup(newMeta(), 1));
  b.isOpen = () => true;
  for (let s = 0; s < b.slots.length; s++) b.slots[s] = { id: s + 1, kind, star: 1, slot: s, cooldown: 0 };
  return b;
}

describe('the colourblind marks', () => {
  it('draws each of the nine kinds differently', () => {
    const drawn = new Set(HERO_KINDS.map(shape));
    expect(drawn.size).toBe(HERO_KINDS.length);
  });

  it('draws the cell badges again when a kind changes only with the marks on', () => {
    const b = full();
    const off = [...badgeKeys(b)];
    b.slots[b.slots.length - 1]!.kind = 'ice';
    expect([...badgeKeys(b)]).toEqual(off);
    applyAccess({ colorblind: true, bigText: false });
    const on = [...badgeKeys(b)];
    expect(on).not.toEqual(off);
    b.slots[b.slots.length - 1]!.kind = 'vine';
    expect([...badgeKeys(b)]).not.toEqual(on);
  });

  it('keeps every cell of a full grid within the numbers a key holds exactly', () => {
    applyAccess({ colorblind: true, bigText: false });
    const b = full('vine');
    for (const h of b.slots) h!.star = 5;
    for (const k of badgeKeys(b)) expect(Number.isSafeInteger(k)).toBe(true);
  });

  it('packs no level and kind into the same cell as another, at every level a hero reaches', () => {
    expect((BALANCE.maxStar + 1) * KIND_SPAN).toBeLessThanOrEqual(KEY_BASE);
  });
});

describe('the large text', () => {
  it('draws the small words bigger and leaves the headings', () => {
    expect(textSize(30)).toBe(30);
    applyAccess({ colorblind: false, bigText: true });
    expect(access.bigText).toBe(true);
    expect(textSize(30)).toBe(36);
    expect(textSize(40)).toBe(BIG_TEXT_UNDER);
    expect(textSize(60)).toBe(60);
    expect(label('Hi', 30).style.fontSize).toBe(36);
  });

  it('redraws the words already on screen when the switch flips, but not a size their owner set', () => {
    const root = new Container();
    const small = label('Hi', 30);
    const heading = label('Hi', 60);
    const fitted = label('Hi', 30);
    fitted.style.fontSize = 24;
    const inner = new Container();
    inner.addChild(small);
    root.addChild(inner, heading, fitted);
    applyAccess({ colorblind: false, bigText: true }, root);
    expect([small.style.fontSize, heading.style.fontSize, fitted.style.fontSize]).toEqual([36, 60, 24]);
    applyAccess({ colorblind: false, bigText: false }, root);
    expect(small.style.fontSize).toBe(30);
  });
});
