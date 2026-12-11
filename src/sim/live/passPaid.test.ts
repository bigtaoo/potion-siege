import { describe, expect, it } from 'vitest';
import { parseLive } from './liveSave';
import { buyPaid, claimable, claimAll, claimLevel, FREE, LEVELS, newPass, PAID, PAID_TOTAL, rollSeason } from './pass';

const c: Record<string, number> = { dailyDone: 0, cleared: 12 };

describe('the paid track (S21)', () => {
  it('pays 180 crystals a level, 100 shards every fifth, the frame on the last: 5,400 and 600 in all', () => {
    expect(PAID).toHaveLength(LEVELS);
    expect(PAID_TOTAL).toEqual({ crystals: 5400, shards: 600 });
    expect(PAID.filter((r) => r.frame)).toEqual([PAID[29]]);
    expect(PAID[4]).toEqual({ crystals: 180, shards: 100 });
  });

  it('is bought once a season, and its levels reached then claim free and paid together', () => {
    const p = claimLevel(newPass(2, c), 1, 3)!.pass;
    const bought = buyPaid(p)!.pass;
    expect(bought.paid).toBe('s2');
    expect(buyPaid(bought)).toBeNull();
    // level 1's free reward was claimed before: its paid one is still open
    expect(claimable(bought, 3)).toEqual([1, 2, 3]);
    const one = claimLevel(bought, 1, 3)!;
    expect(one.reward).toEqual(PAID[0]);
    const two = claimLevel(one.pass, 2, 3)!;
    expect(two.reward.crystals).toBe((FREE[1].crystals ?? 0) + 180);
    expect(claimable(two.pass, 3)).toEqual([3]);
  });

  it('hands out the paid rewards of the levels reached when bought, and leaves the free ones', () => {
    const got = buyPaid(newPass(0, c), 30)!;
    expect(got.reward).toEqual({ crystals: 5400, shards: 600, frame: true });
    expect(got.pass.frames).toEqual([0]);
    expect(claimable(got.pass, 30)).toHaveLength(30);
    expect(claimLevel(got.pass, 30, 30)!.reward).toEqual(FREE[29]);
    expect(buyPaid(newPass(0, c), 2)!.reward).toEqual({ crystals: 360 });
  });

  it('keeps the frame of the season it was earned in, over the season end', () => {
    const p = buyPaid(newPass(4, c))!.pass;
    const all = claimAll(p, 30);
    expect(all.pass.frames).toEqual([4]);
    expect(all.rewards.reduce((n, r) => n + (r.reward.shards ?? 0), 0)).toBe(600 + FREE.reduce((n, r) => n + (r.shards ?? 0), 0));
    const next = rollSeason(all.pass, 5, c).pass;
    expect(next.frames).toEqual([4]);
    expect(next.paid).toBeUndefined();
  });

  it('hands out the paid levels of the season bought at its end', () => {
    const p = buyPaid(newPass(1, { ...c, dailyDone: 0 }))!.pass;
    const { rewards } = rollSeason(p, 2, { ...c, dailyDone: 10 });
    expect(rewards[0].reward.crystals).toBe((FREE[0].crystals ?? 0) + 180);
  });

  it('reads back from the save, a paid bitmap only beside a paid season', () => {
    const p = claimLevel(buyPaid(newPass(3, c))!.pass, 1, 1)!.pass;
    const back = parseLive(JSON.parse(JSON.stringify({ pass: p }))).pass!;
    expect(back.paid).toBe('s3');
    expect(back.pgot).toBe(1);
    const free = parseLive({ pass: { ...p, paid: undefined, frames: [2, 2, 'x'] } }).pass!;
    expect(free.pgot).toBeUndefined();
    expect(free.frames).toEqual([2]);
  });
});
