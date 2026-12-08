// The feature flags the remote config can turn off, at the places the game reads them.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Game } from '../app';
import { chapterIntro, storyOnResult } from '../game/storyBeats';
import { ScreenFlow } from '../game/screen';
import type { Battle } from '../sim/battle';
import { newMeta } from '../sim/meta';
import { applyRemote } from '../sim/remote';

/** A screen flow on a run, as newBattle leaves it before the chapter card. */
function inBattle(): ScreenFlow {
  const f = new ScreenFlow(() => {});
  f.go('battle');
  return f;
}

afterEach(() => void applyRemote(null));

const off = (name: string) => applyRemote({ id: 'off', set: { [`flags.${name}`]: false } });

describe('remote feature flags', () => {
  it("storyIntro off: the first battle's result carries no story lines", () => {
    const g = { save: { runs: 1 }, autoplay: false, session: { challenge: null, endless: false } } as unknown as Game;
    expect(storyOnResult(g)).toBe(true);
    off('storyIntro');
    expect(storyOnResult(g)).toBe(false);
  });

  it('chapterCards off: no chapter card, and none marked seen, so it can come back', () => {
    const save = { ...newMeta(), runs: 1, tutorial: true };
    const showCard = vi.fn();
    const g = { save, autoplay: false, flow: inBattle(), overlay: { showCard } } as unknown as Game;
    const battle = { setup: { stage: 2, hard: false } } as unknown as Battle;
    off('chapterCards');
    chapterIntro(g, 'next', battle);
    expect(showCard).not.toHaveBeenCalled();
    expect(save.guide).not.toContain('chapter1');
    applyRemote(null);
    chapterIntro(g, 'next', battle);
    expect(showCard).toHaveBeenCalledOnce();
  });
});
