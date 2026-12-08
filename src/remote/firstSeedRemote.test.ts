// A remote stage-1 length against a new player's first battle (FIRST_SEED, firstSeed.ts): the seed
// was picked on the built-in 6 waves, and the allow-list (server/remoteKeys.mjs RAMP_MIN..RAMP_MAX)
// lets a table change that. Every count it allows must still be won at every bot pace the seed was
// scored on (scripts/first-seed.test.ts), or the first battle a new player meets could be lost.

import { afterEach, describe, expect, it } from 'vitest';
import { RAMP_MAX, RAMP_MIN } from '../../server/remoteKeys.mjs';
import { Battle } from '../sim/battle';
import { botAct } from '../sim/bot';
import { TICK_RATE } from '../sim/math/fixed';
import { FIRST_SEED, newMeta } from '../sim/meta';
import { applyRemote } from '../sim/remote';
import { stageSetup } from '../sim/stars';
import { BALANCE } from '../sim/types';

/** Bot paces (ticks between actions): instant, 0.5 s, 1 s, 2 s. */
const PACES = [1, 15, 30, 60];

afterEach(() => {
  applyRemote(null);
});

/** A new player's first battle played out by the bot acting every `every` ticks. */
function firstBattle(every: number): Battle {
  const b = new Battle(FIRST_SEED, stageSetup(newMeta()));
  for (let t = 0; t < 1200 * TICK_RATE && b.result === null; t++) {
    if (b.choices || t % every === 0) botAct(b);
    b.step();
    b.drain();
  }
  return b;
}

describe('a remote stage 1 length on the first battle', () => {
  it('is won at every pace for every wave count the rules allow', () => {
    const lost: string[] = [];
    for (let n = RAMP_MIN; n <= RAMP_MAX; n++) {
      applyRemote({ id: 'ramp', set: { 'waves.ramp': [n] } });
      for (const every of PACES) if (firstBattle(every).result !== 'won') lost.push(`${n} waves, every ${every}`);
    }
    expect(lost).toEqual([]);
  });

  it('is lost below RAMP_MIN, which is why the rules stop there', () => {
    // on the balance directly, as the rules refuse it
    const built = [...BALANCE.waves.ramp];
    BALANCE.waves.ramp = [RAMP_MIN - 1, ...built.slice(1)];
    try {
      expect(firstBattle(1).result).toBe('lost');
    } finally {
      BALANCE.waves.ramp = built;
    }
  });
});
