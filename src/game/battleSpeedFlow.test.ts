// The battle's ×1/×2/×3 (battleSpeed.ts, view/speedButton.ts) as the player meets it: a button under
// the pause button in every battle but the first, that runs two or three times the battle's steps,
// each new battle back at ×1, and a battle played at ×3 that its replay plays again tick for tick.
// The real game over a stand-in Pixi app (testWorld.ts).
import '../view/layout/measure';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Container } from 'pixi.js';
import { t } from '../i18n';
import { newMeta, type MetaSave } from '../sim/meta';
import { playChallenge, playEndless } from './modes';
import { englishPage, flush, play, playToEnd, tap, texts, veteran, world, type World } from './testWorld';
import { botAct } from '../sim/bot';
import { hashBattle } from '../sim/hash';
import { playReplay, takeReplay } from '../sim/replay';

beforeAll(englishPage);

/** A veteran (cleared 19) on `stage`, who has never merged, so the merge hint would show. */
function on(stage: number): MetaSave {
  const m = veteran();
  m.stage = stage;
  m.achievements.stats.merges = 0;
  return m;
}

const button = (w: World) => w.stage.getChildByLabel('speed', true) as Container;

/** What the speed button reads, or null while it is not on screen. */
function reads(w: World): string | null {
  w.game['tick'](0);
  const b = button(w);
  if (!b.visible || w.game['menu'].visible) return null;
  return texts(b).join();
}

/** Battle steps taken over `frames` frames of 0.1 s. */
function steps(w: World, frames: number): number {
  const b = w.game['battle']!;
  let n = 0;
  const step = b.step.bind(b);
  b.step = () => {
    n++;
    step();
  };
  for (let i = 0; i < frames; i++) w.game['tick'](0.1);
  return n;
}

describe('the speed button', () => {
  it('shows at ×1 on a stage won before, and a player who never merged still gets the merge hint', () => {
    const w = world(on(19));
    play(w);
    expect(reads(w)).toBe('×1');
    expect(w.game.hud.speed).toBe(1);
    expect(w.game.hud.hint).toBe(true);
  });

  it('shows on a new stage too', () => {
    const w = world(on(20));
    play(w);
    expect(reads(w)).toBe('×1');
  });

  it('does not show in the very first battle', () => {
    const w = world(newMeta());
    w.game.newBattle('first');
    expect(reads(w)).toBeNull();
    w.game.hud.faster();
    expect(w.game.hud.speed).toBe(1);
  });

  it('shows in endless mode and in the daily challenge', () => {
    const w = world(on(19));
    playEndless(w.game);
    expect(reads(w)).toBe('×1');
    const m = on(19);
    m.cleared = 60;
    const c = world(m);
    playChallenge(c.game, false);
    expect(c.game.session.challenge).not.toBeNull();
    expect(reads(c)).toBe('×1');
  });

  it('is not offered to the idle battle under the home screen', () => {
    const w = world(on(19));
    expect(w.game['menu'].visible).toBe(true);
    expect(w.game.session.tracker).toBeNull();
    expect(w.game.hud['hurry']).toBe(false);
  });

  it('runs twice, then three times the battle steps over the same frames, and back to ×1', () => {
    const w = world(on(19), () => {}, 'speed=1');
    play(w);
    const slow = steps(w, 10);
    tap(w.stage, '×1');
    expect(reads(w)).toBe('×2');
    expect(steps(w, 10) / slow).toBeCloseTo(2, 1);
    tap(w.stage, '×2');
    expect(reads(w)).toBe('×3');
    expect(steps(w, 10) / slow).toBeCloseTo(3, 1);
    tap(w.stage, '×3');
    expect(reads(w)).toBe('×1');
    expect(steps(w, 10)).toBe(slow);
  });

  it('hides once the battle has its result', () => {
    const w = world(on(19));
    play(w);
    tap(w.stage, '×1');
    playToEnd(w);
    expect(button(w).visible).toBe(false);
  });
});

describe('a battle at ×3', () => {
  it('plays again from its replay to the same hash: the speed is not in it', () => {
    const w = world(on(19), () => {}, 'speed=1');
    play(w);
    const g = w.game;
    g.hud.faster();
    g.hud.faster();
    expect(g.hud.speed).toBe(3);
    const b = g['battle']!;
    for (let i = 0; i < 20000 && !b.result; i++) {
      botAct(b);
      g['tick'](1 / 60);
    }
    expect(b.result).not.toBeNull();
    const r = takeReplay(b);
    expect(r.commands.length).toBeGreaterThan(0);
    expect(hashBattle(playReplay(r))).toBe(r.hash);
  });
});

describe('a new battle', () => {
  it('starts at ×1 again when played again from home', async () => {
    const w = world(on(19));
    play(w);
    tap(w.stage, '×1');
    playToEnd(w);
    tap(w.stage, t('continue'));
    await flush();
    play(w);
    expect(w.game.hud.speed).toBe(1);
    expect(reads(w)).toBe('×1');
  });

  it('starts at ×1 again on the next stage', () => {
    const w = world(on(18));
    play(w);
    tap(w.stage, '×1');
    tap(w.stage, '×2');
    w.game.newBattle('next');
    expect(w.game.hud.speed).toBe(1);
    expect(reads(w)).toBe('×1');
  });

  it('starts an endless run at ×1 after a sped-up battle', () => {
    const w = world(on(19));
    play(w);
    tap(w.stage, '×1');
    playEndless(w.game);
    expect(w.game.hud.speed).toBe(1);
  });
});
