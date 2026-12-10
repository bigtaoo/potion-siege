// Events that pass server/eventKeys.mjs, one of each kind, for the tests to bend.

/** A rush event playing a week from 2027-01-11, its shop worth 1060 crystals bought out. */
export const goodEvent = (over: Record<string, unknown> = {}) => ({
  id: 'ev2701gear',
  kind: 'rush',
  name: 'gearFair',
  from: '2027-01-11T00:00Z',
  to: '2027-01-18T00:00Z',
  params: { stage: 25, waves: 12 },
  earn: { perBoss: 12, clear: 30 },
  shop: [
    { item: 'crystals', n: 100, price: 60, limit: 3 },
    { item: 'shards', n: 30, price: 40, limit: 3 },
    { item: 'silver', n: 1, price: 150, limit: 1 },
    { item: 'gold', n: 1, price: 300, limit: 1 },
    { item: 'badge', n: 1, price: 200, limit: 1 },
  ],
  ...over,
});

export const lineupEvent = (over: Record<string, unknown> = {}) =>
  goodEvent({
    id: 'ev2701shelf',
    kind: 'lineup',
    name: 'guestShelf',
    params: { heroes: ['tide', 'stone', 'umbra', 'fire'], level: 12, stage: 20, waves: 10 },
    earn: { perWave: 2, clear: 20 },
    ...over,
  });

export const towerEvent = (over: Record<string, unknown> = {}) =>
  goodEvent({
    id: 'ev2701frost',
    kind: 'tower',
    name: 'frostNight',
    params: { rules: ['swift', 'ironWall'], hpScale: 1.1, floors: 20 },
    earn: { perFloor: 3, paidRuns: 2 },
    ...over,
  });
