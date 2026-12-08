// The leaderboard scores a run sends when it ends (board/types.ts): the daily challenge's wave
// on a host with a board for it, the save's scores after an endless run, and a record run's proof
// (board/proofSend.ts), which the server's check (sim/runProof.ts) takes.
import '../view/layout/measure';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Battle } from '../sim/battle';
import { takeReplay } from '../sim/replay';
import { proveRun } from '../sim/runProof';
import { playChallenge, playEndless } from './modes';
import { englishPage, playToEnd, veteran, world } from './testWorld';

beforeAll(englishPage);

function scored() {
  const scores: [string, number][] = [];
  const proofs: { b: Battle; week: string; save: string }[] = [];
  const leaderboard = {
    prove: (b: Battle, week: string, save: string) => void proofs.push({ b, week, save }),
    submit: (s: { endless: number }) => void scores.push(['endless', s.endless]),
    top: async () => null,
    daily: (wave: number) => void scores.push(['daily_challenge', wave]),
  };
  const w = world(veteran(), (h) => Object.assign(h, { leaderboard }));
  return { w, scores, proofs };
}

describe('leaderboard scores at the end of a run', () => {
  it('sends the wave a daily challenge reached', () => {
    const { w, scores } = scored();
    playChallenge(w.game, false);
    scores.length = 0; // the home screen's own submit at boot
    playToEnd(w);
    expect(scores).toEqual([['daily_challenge', w.game['battle']!.wave]]);
  });

  it('sends the endless best', () => {
    const { w, scores } = scored();
    playEndless(w.game);
    scores.length = 0;
    playToEnd(w);
    expect(scores).toEqual([['endless', w.save().endless.best]]);
    expect(scores[0][1]).toBeGreaterThan(0);
  });

  it("proves a record run with its week and the save after it, as the server's check takes it", () => {
    const { w, proofs } = scored();
    playEndless(w.game);
    playToEnd(w);
    const b = w.game['battle']!;
    expect(proofs.map((p) => [p.b, p.week])).toEqual([[b, w.game.session.endless!.week]]);
    expect(JSON.parse(proofs[0].save)).toEqual(JSON.parse(JSON.stringify(w.save())));
    expect(proveRun(proofs[0].save, takeReplay(b), proofs[0].week)).toEqual({ ok: true, wave: b.wave, ticks: b.time });
  });
});
