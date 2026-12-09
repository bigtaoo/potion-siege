// The potion cards (sim/cards.ts, sim/chests.ts): the card bar on a potion, the shard fill, the
// chests' names, the chests panel with its odds, and the opening show. A part of en.ts's table;
// every other language's cards/<lang>.ts matches it key for key.

export const cards = {
  cards: {
    short: 'Not enough cards',
    fill: 'Fill {n}',
    shards: 'Shards {n}',
    rarity: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' },
    chest: {
      pouch: 'Card Pouch',
      wood: 'Wooden Chest',
      silver: 'Silver Chest',
      gold: 'Gold Chest',
      chapter: 'Chapter Chest',
      starter: 'Starter Cards',
    },
    panel: 'Chests',
    size: '{n} cards',
    passDown: 'No potion of a rarity yet: its share goes to the one below.',
    pityEpic: 'Epic card within {n} chests',
    pityLegend: 'Legendary card within {n} chests',
    overflow: 'Cards past the next two levels turn into shards.',
    adChest: 'Silver chest for an ad',
    adWatch: 'Watch',
    gotShards: '+{n} shards',
  },
};
