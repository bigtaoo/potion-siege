// The season pass's counters read from the save (pass.json's quest counters and XP sources, but
// liveRuns, which the live record keeps): all only ever grow, but the weekly tower's and today's
// challenge's best, which the quests that use them read as reached, not gained.

import type { MetaSave } from '../metaSchema';
import type { Counters } from './pass';

const sum = (xs: Iterable<number>): number => {
  let n = 0;
  for (const x of xs) n += x;
  return n;
};

export function liveCounters(m: MetaSave): Counters {
  const st = m.achievements.stats;
  return {
    dailyDone: m.daily.done,
    dailyAllDone: m.daily.allDone,
    weekDone: m.alchemy.week.done,
    merges: st.merges,
    kills: st.kills,
    reactions: sum(Object.values(st.reactions)),
    runs: m.runs,
    stars: sum(m.stars.normal),
    hardStars: sum(m.stars.hard),
    chests: m.cards.n,
    cleared: m.cleared,
    weekBest: m.alchemy.week.best,
    challengeBest: m.challenge.best,
    heroLevels: sum(Object.values(m.heroes)),
  };
}
