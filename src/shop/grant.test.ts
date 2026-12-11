import { describe, expect, it } from 'vitest';
import { liveCounters } from '../sim/live/counters';
import { parseLive } from '../sim/live/liveSave';
import { newPass, PAID_TOTAL, paidOwned } from '../sim/live/pass';
import { seasonOf } from '../sim/live/season';
import { newMeta } from '../sim/metaSchema';
import { productOf } from './catalog';
import { grant } from './grant';

const NOW = Date.UTC(2027, 2, 1); // season 3
const pass = productOf('pass')!;

describe('the pass bought', () => {
  it("opens the paid track of the season now running and pays the levels reached", () => {
    const m = newMeta();
    const s = seasonOf(NOW);
    m.live = { pass: newPass(s, liveCounters(m)) };
    const c = m.crystals;
    const got = grant(m, pass, NOW);
    expect(got.track).toBe(true);
    expect(paidOwned(parseLive(m.live).pass, s)).toBe(true);
    expect(m.crystals - c).toBe(got.crystals);
  });

  it('pays the whole track at once where there is no pass, or the track is bought already', () => {
    const m = newMeta();
    const c = m.crystals;
    const s0 = m.cards.shards;
    const got = grant(m, pass, NOW);
    expect(got).toMatchObject({ track: false, crystals: PAID_TOTAL.crystals, shards: PAID_TOTAL.shards });
    expect(m.crystals - c).toBe(PAID_TOTAL.crystals);
    expect(m.cards.shards - s0).toBe(PAID_TOTAL.shards);
    m.live = { pass: newPass(seasonOf(NOW), liveCounters(m), [], `s${seasonOf(NOW)}`) };
    expect(grant(m, pass, NOW).track).toBe(false);
  });

  it("folds where the save's pass is of a season gone", () => {
    const m = newMeta();
    m.live = { pass: newPass(seasonOf(NOW) - 1, liveCounters(m)) };
    expect(grant(m, pass, NOW).track).toBe(false);
  });
});
