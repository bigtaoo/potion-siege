// The story's beats in the flow (storyBeats.ts): the chapter card on a chapter's first battle,
// once a save, holding the battle until a tap or CARD_SECS; and which result carries Merrick's lines.
import '../view/layout/measure';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { t } from '../i18n';
import { chapterStages } from '../sim/chapters';
import { newMeta, type MetaSave } from '../sim/meta';
import type { Game } from '../app';
import type { Battle } from '../sim/battle';
import { englishPage, play, texts, world, type World } from './testWorld';
import { CARD_SECS, chapterIntro, storyOnResult } from './storyBeats';
import { ScreenFlow } from './screen';
import type { RunCause } from './runSession';

/** A screen flow on a run, as newBattle leaves it before the chapter card. */
function inBattle(): ScreenFlow {
  const f = new ScreenFlow(() => {});
  f.go('battle');
  return f;
}

beforeAll(englishPage);

/** A player past `runs` battles, on `stage`, with the home guide done. */
function save(runs: number, stage: number, guide: string[] = []): MetaSave {
  const m = newMeta();
  m.runs = runs;
  m.tutorial = true;
  m.cleared = stage - 1;
  m.stage = stage;
  m.guide = ['gift', 'upgrade', 'upgradeMore', 'upgradeLast', 'toBattle1', 'login', 'tasks', 'heroes2', 'workshop', 'toBattle2', ...guide] as MetaSave['guide'];
  return m;
}

const steps = (w: World) => w.events('guide_step').map((e) => `${String(e.id)}:${String(e.result)}`);
const line = (id: string) => t(`story.card.line.${id}` as never);
// the card's words in one line, its wrapped line unbroken
const said = (w: World) => texts(w.game['overlay']).join(' ').replace(/\n/g, ' ');

describe('the chapter card in the game', () => {
  it("comes up on battle 2 for chapter 1, holds the battle, and goes after CARD_SECS as done", () => {
    const w = world(save(1, 2));
    play(w);
    const g = w.game;
    const b = g['battle']!;
    expect(g['overlay'].visible).toBe(true);
    expect(said(w)).toContain(line('outskirts'));
    g['tick'](CARD_SECS / 2);
    expect(b.time).toBe(0);
    expect(g['overlay'].visible).toBe(true);
    g['tick'](CARD_SECS / 2 + 0.01);
    expect(g['overlay'].visible).toBe(false);
    expect(steps(w)).toEqual(['chapter1:done']);
    expect(w.save().guide).toContain('chapter1');
    g['tick'](0.1);
    expect(b.time).toBeGreaterThan(0);
  });

  it('goes at a tap anywhere as skipped, and never comes back', () => {
    const w = world(save(1, 2));
    play(w);
    const g = w.game;
    g['overlay'].children[0].emit('pointertap', { stopPropagation() {} } as never);
    expect(g['overlay'].visible).toBe(false);
    expect(steps(w)).toEqual(['chapter1:skipped']);
    const again = world(w.save());
    play(again);
    expect(again.game['overlay'].visible).toBe(false);
    expect(steps(again)).toEqual([]);
  });

  it("shows a later chapter's card on its first battle, its own line on it", () => {
    const first = chapterStages(2)[0];
    const w = world(save(first - 1, first, ['chapter1']));
    play(w);
    expect(said(w)).toContain(line('snowfield'));
  });
});

describe('chapterIntro', () => {
  function fake(m: MetaSave, autoplay = false) {
    const showCard = vi.fn();
    const g = { save: m, autoplay, flow: inBattle(), overlay: { showCard }, analytics: { track: vi.fn() }, store: vi.fn() } as unknown as Game;
    return { g, showCard };
  }
  const battle = (stage: number, hard = false) => ({ setup: { stage, hard } }) as unknown as Battle;

  it.each<[string, RunCause | null, Partial<MetaSave>, boolean, boolean]>([
    ['the first battle', 'first', { runs: 0 }, false, false],
    ['a challenge', 'challenge', {}, false, false],
    ['endless', 'endless', {}, false, false],
    ['autoplay', 'again', {}, false, true],
    ['a hard stage', 'next', {}, true, false],
    ['before the tutorial is done', 'again', { tutorial: false }, false, false],
  ])('shows nothing on %s', (_, cause, over, hard, autoplay) => {
    const { g, showCard } = fake({ ...save(1, 2), ...over }, autoplay);
    chapterIntro(g, cause, battle(2, hard));
    expect(showCard).not.toHaveBeenCalled();
  });

  it('marks the card done when it runs out and skipped when tapped', () => {
    const { g, showCard } = fake(save(1, 2));
    chapterIntro(g, 'next', battle(2));
    expect(showCard).toHaveBeenCalledOnce();
    const [, secs, close] = showCard.mock.calls[0] as [unknown, number, (tapped: boolean) => void];
    expect(secs).toBe(CARD_SECS);
    close(true);
    expect(g.save.guide).toContain('chapter1');
    chapterIntro(g, 'next', battle(3));
    expect(showCard).toHaveBeenCalledOnce();
  });
});

describe('storyOnResult', () => {
  const g = (runs: number, more: { autoplay?: boolean; challenge?: unknown; endless?: boolean } = {}) =>
    ({ save: { runs }, autoplay: more.autoplay ?? false, session: { challenge: more.challenge ?? null, endless: more.endless ?? false } }) as unknown as Game;

  it("carries Merrick's lines on the first battle's result only", () => {
    expect(storyOnResult(g(1))).toBe(true);
    expect(storyOnResult(g(2))).toBe(false);
    expect(storyOnResult(g(1, { autoplay: true }))).toBe(false);
    expect(storyOnResult(g(1, { endless: true }))).toBe(false);
    expect(storyOnResult(g(1, { challenge: {} }))).toBe(false);
  });
});
