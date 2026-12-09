import { describe, expect, it, vi } from 'vitest';
import type { Game } from '../app';
import type { Battle } from '../sim/battle';
import { finish } from './ending';

describe('a friend duel ending', () => {
  it('books nothing, ends the run in telemetry and hands the battle to the duel', () => {
    const b = { wave: 7, result: 'lost' } as unknown as Battle;
    const end = vi.fn();
    const onEnd = vi.fn();
    const g = {
      session: { duel: { end, left: vi.fn() }, tracker: { onEnd }, ended: false, rewardedSinceEnd: true },
      flow: { go: vi.fn() },
      platform: { gameplayStop: vi.fn() },
      perf: { end: vi.fn() },
      save: { runs: 3 },
    } as unknown as Game;
    finish(g, b);
    expect(g.flow.go).toHaveBeenCalledWith('result');
    expect(g.platform.gameplayStop).toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(g.perf.end).toHaveBeenCalledTimes(1);
    expect(end).toHaveBeenCalledWith(b);
    expect(g.session.ended).toBe(true);
    expect(g.save.runs).toBe(3);
  });
});
