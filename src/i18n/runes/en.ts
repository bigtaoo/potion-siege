// The runes (S19, sim/runeSave.ts): their panel, the drop show and the odds. Not in the main
// table: view/runes/text.ts fetches the player's language with the rune panel's first opening or
// the first drop, English underneath. Every other language's runes/<lang>.ts matches it key for key.

export const runes = {
  title: '{name}: runes',
  swift: 'Swift',
  keen: 'Keen',
  sweep: 'Sweep',
  hunter: 'Hunter',
  bulwark: 'Bulwark',
  resonance: 'Resonance',
  swiftDo: 'Attacks {p}% faster',
  keenDo: '+{p} points critical chance',
  sweepDo: '+{p}% damage to common enemies',
  hunterDo: '+{p}% damage to bosses and elites',
  bulwarkDo: '+{p}% damage to enemies at the wall',
  resonanceDo: '+{p}% power of the reactions it sets off',
  empty: 'Empty slot',
  slotsHint: 'Three slots, one rune of each kind. Tap a rune to fit, refine or take it off.',
  bag: 'Bag {n}/{max}',
  bagEmpty: 'No runes in the bag.',
  put: 'Fit',
  swap: 'Swap',
  refine: 'Refine {n}',
  top: 'Top tier',
  dismantle: 'Dismantle +{n}',
  takeOff: 'Take off',
  full: 'Slots full',
  bagFull: 'Bag full',
  shards: 'Shards {n}',
  oddsTitle: 'Where runes come from',
  from: 'Daily challenge: one rune for each tier reached (up to 3 a day). Endless tower: one each 10th floor (up to 4 a day).',
  oddsRow: 'Challenge tier {n} · floor {f}',
  oddsLast: 'Floor {f} and up',
  noPity: 'Kinds are equally likely. A full bag turns the oldest common rune into shards.',
  got: 'New rune',
  gotMany: '{n} new runes',
  gone: 'Bag full: +{n} shards',
};

export type RunesText = { [K in keyof typeof runes]: string };
