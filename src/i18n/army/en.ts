// The words of the army of chapters 2-5 (the mole, the shield tortoise, the stilt mortar, the brass
// egg and its mites) and of the three stage goals: a part fetched with that army (i18n/army), not
// in the main table. Every other language's army/<lang>.ts matches it key for key.

export const army = {
  enemy: {
    mole: 'Drill Mole',
    shield: 'Shield Tortoise',
    mortar: 'Stilt Mortar',
    egg: 'Brass Egg',
    mite: 'Gear Mite',
    beacon: 'Clockwork Beacon',
  },
  codex: {
    trait: {
      mole: 'Digs: out of reach underground from 30% to 75% of the road; slowed, it cannot dig',
      shield: 'Riveted shield: takes the hits first; poison, burns, lightning and light go round it',
      mortar: 'Shells the wall from afar every 3.5s; wind knocks it off its stand',
      egg: 'Cracks into 3 gear mites where it breaks',
      mite: 'Hatched from a brass egg: tiny and fast',
      beacon: 'Winds up the army near it every 8s and sends out 2 soldiers every 10s',
    },
    tag: { mole: 'Digs', shield: 'Shielded', mortar: 'Shells', egg: 'Hatches', mite: 'Swarms' },
    counter: {
      mole: 'A slowed mole cannot dig',
      shield: 'Poison, lightning and light go round the shield',
      mortar: 'Wind knocks it off its stand',
      egg: 'Fire clears the hatched mites at once',
    },
  },
  goal: {
    hold: 'Hold out',
    escort: 'Escort',
    beacon: 'Break the beacon',
    holdDo: 'Hold out for {time}',
    escortDo: 'See the supply cart to the wall',
    beaconDo: 'Break the clockwork beacon',
    cart: 'Supply cart',
    cartLost: 'The supply cart was destroyed',
  },
};

export type ArmyTable = typeof army;
