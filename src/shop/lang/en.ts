// The shop chunk's words in English: the base every other language falls back to.

export const shop = {
  head: 'Crystal shop',
  starter: 'Apprentice kit',
  starterLine: '{c} crystals, {s} shards and the “{badge}” badge',
  badge: 'Alchemist’s Apprentice',
  gems_s: 'Crystal pouch',
  gems_m: 'Crystal chest',
  gems_l: 'Crystal vault',
  gemsLine: '{c} crystals',
  bonus: '+{n}%',
  noads: 'No ads',
  noadsLine: 'No breaks between battles; ad rewards come at once',
  owned: 'Owned ✓',
  restore: 'Restore purchases',
  gotCrystals: '+{c} crystals',
  gotBoth: '+{c} crystals, +{s} shards',
  gotNoAds: 'Ads are off. Thank you!',
  gotStarter: 'Apprentice kit is yours. Thank you!',
  gotPass: 'Paid track open: the levels you reached are paid out.',
  cancelled: 'Purchase cancelled.',
  failed: 'The purchase did not go through.',
  busy: 'One purchase at a time.',
  restored: 'Purchases restored.',
  nothing: 'Nothing to restore.',
};

export type ShopText = typeof shop;
