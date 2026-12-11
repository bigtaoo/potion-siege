import { describe, expect, it } from 'vitest';
import BALANCE from '../balance.json';
import {
  claimable, claimAll, claimLevel, doneQuests, FREE, LEVELS, levelOf, newPass, paidOwned, passXp, questProgress, QUESTS, questsOf, rollSeason, XP_PER_LEVEL,
} from './pass';

const base: Record<string, number> = {
  dailyDone: 10, dailyAllDone: 3, weekDone: 2, liveRuns: 0, merges: 1000, kills: 9000, reactions: 50, runs: 30, stars: 20, hardStars: 0, chests: 12,
  cleared: 12, weekBest: 4, challengeBest: 3, heroLevels: 40,
};

describe('the free track', () => {
  it('holds the design table: 1800 crystals, 280 shards, 4 pouches, 3 wood, 3 silver, 2 gold, a badge', () => {
    expect(FREE).toHaveLength(LEVELS);
    const sum = (k: 'crystals' | 'shards') => FREE.reduce((a, r) => a + (r[k] ?? 0), 0);
    expect(sum('crystals')).toBe(1800);
    expect(sum('shards')).toBe(280);
    const chests = FREE.map((r) => r.chest).filter(Boolean);
    expect(['pouch', 'wood', 'silver', 'gold'].map((id) => chests.filter((c) => c === id).length)).toEqual([4, 3, 3, 2]);
    expect(FREE.filter((r) => r.badge)).toEqual([FREE[29]]);
    // the paid track is S21's (passPaid.test.ts)
    expect(paidOwned(newPass(3, base, [], 's3'), 3)).toBe(true);
    expect(paidOwned(newPass(3, base), 3)).toBe(false);
  });

  it('gives level 1 on unlocking, one level per 120 XP, 30 at most', () => {
    expect([0, 119, 120, 3479, 3480, 99999].map(levelOf)).toEqual([1, 1, 2, 29, 30, 30]);
    expect(XP_PER_LEVEL).toBe(120);
  });

  it('earns XP from the counters gained since the snapshot only', () => {
    const p = newPass(1, base);
    expect(passXp(p, base)).toBe(0);
    const later = { ...base, dailyDone: 13, dailyAllDone: 4, weekDone: 3, liveRuns: 2, newThing: 50 };
    expect(passXp(p, later)).toBe(3 * 25 + 25 + 60 + 2 * 20);
    // a counter that went down (a restored save) earns nothing, and takes nothing away
    expect(passXp(p, { ...base, dailyDone: 0 })).toBe(0);
  });

  it('rotates 8 of the 12 quests by season, the same for everyone', () => {
    expect(QUESTS).toHaveLength(12);
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(12);
    for (const s of [0, 1, 2, 50]) {
      const q = questsOf(s);
      expect(q).toHaveLength(8);
      expect(new Set(q.map((x) => x.id)).size).toBe(8);
      expect(questsOf(s)).toEqual(q);
    }
    const sets = new Set([0, 1, 2, 3, 4, 5].map((s) => questsOf(s).map((q) => q.id).join()));
    expect(sets.size).toBeGreaterThan(3);
  });

  it('counts a quest by gain, a weekly best by its value, and swaps new stages for hard stars at the end', () => {
    const byId = (id: string) => QUESTS.find((q) => q.id === id)!;
    expect(questProgress(byId('merges'), { ...base, merges: 1100 }, base)).toEqual({ now: 100, goal: 300 });
    expect(questProgress(byId('tower'), { ...base, weekBest: 20 }, base)).toEqual({ now: 15, goal: 15 });
    const stages = byId('stages');
    expect(stages.alt?.from).toBe(BALANCE.meta.stageCount);
    expect(questProgress(stages, { ...base, cleared: 14 }, base)).toEqual({ now: 2, goal: 3 });
    const top = { ...base, cleared: 50, hardStars: 10 };
    expect(questProgress(stages, { ...top, hardStars: 16 }, top)).toEqual({ now: 6, goal: 6 });
  });

  it('keeps a quest done once done, at 100 XP each', () => {
    const p = newPass(1, base);
    const quests = questsOf(1);
    const c = { ...base };
    for (const q of quests) c[q.counter] = base[q.counter] + q.goal;
    const bits = doneQuests(p, c);
    expect(bits).toBe(255);
    expect(passXp({ ...p, quests: bits }, base)).toBe(800);
    // a weekly best that resets leaves the quest done
    expect(doneQuests({ ...p, quests: bits }, base)).toBe(255);
    expect(doneQuests(p, base)).toBe(0);
  });
});

describe('claims', () => {
  it('claims a reached level once, whatever the clock does', () => {
    const p = newPass(1, base);
    expect(claimable(p, 3)).toEqual([1, 2, 3]);
    const one = claimLevel(p, 3, 3)!;
    expect(one.reward).toEqual({ crystals: 100 });
    expect(claimLevel(one.pass, 3, 3)).toBeNull();
    expect(claimLevel(one.pass, 4, 3)).toBeNull();
    expect(claimLevel(one.pass, 0, 3)).toBeNull();
    expect(claimable(one.pass, 3)).toEqual([1, 2]);
    // a save read back after the clock went back 30 days: still claimed (kept by bit, not date)
    expect(claimLevel(JSON.parse(JSON.stringify(one.pass)), 3, 3)).toBeNull();
  });

  it('keeps the badge of level 30, once per season', () => {
    const p = { ...newPass(4, base), got: (1 << 29) - 1 };
    const got = claimLevel(p, 30, 30)!;
    expect(got.reward).toEqual({ chest: 'gold', badge: true });
    expect(got.pass.badges).toEqual([4]);
    expect(claimAll(p, 30).rewards.map((r) => r.lv)).toEqual([30]);
  });

  it('hands out what the old season reached at its end, then starts again from the counters', () => {
    const p = claimLevel(newPass(1, base), 1, 1)!.pass;
    const c = { ...base, dailyDone: base.dailyDone + 10 }; // 250 XP: level 3
    expect(rollSeason(p, 1, c)).toEqual({ pass: p, rewards: [] });
    expect(rollSeason(p, 0, c).pass).toBe(p);
    const { pass, rewards } = rollSeason(p, 2, c);
    expect(rewards.map((r) => r.lv)).toEqual([2, 3]);
    expect(pass).toEqual(newPass(2, c));
    expect(passXp(pass, c)).toBe(0);
    // the season never goes back, so nothing is handed out twice
    expect(rollSeason(pass, 1, c).rewards).toEqual([]);
  });
});
