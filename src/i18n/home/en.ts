// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. A part of en.ts's table; every other language's home/<lang>.ts matches it key
// for key.
import { potions } from '../potions/en';

export const home = {
  title: 'Potion Siege',
  crystals: 'Crystals',
  stage: 'Stage {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Tower {n}',
  play: 'Play',
  potions: 'Potions',
  workshop: 'Workshop',
  tabs: { potions: 'Potions', workshop: 'Workshop', battle: 'Battle', codex: 'Codex', shop: 'Shop' },
  start: 'Fight!',
  lineup: 'Lineup',
  bench: 'Reserve',
  lineupHint: 'Tap a potion in the lineup to swap it for the reserve',
  lineupPick: 'Now tap the potion to take out',
  unlockAt: 'Clear stage {n} to unlock',
  unlockFloor: 'Reach floor {n} of the tower to unlock',
  rust: 'Hits rust machines: each stack +{p}% damage taken from everything, up to {n} stacks',
  soon: 'Coming soon',
  damageNow: 'Damage +{p}%',
  heroDamage: 'Damage +{p}% per level, now +{n}%',
  heroNext: 'Lv {n}: damage +{p}%',
  /** A potion's level, on its card and in the codex; levelOf with the top level. */
  level: 'Lv {n}',
  levelOf: 'Lv {n}/{max}',
  noCrystals: 'Not enough crystals',
  paceHeld: 'More upgrades after the next battle',
  baseCards: 'Starting skill cards',
  unlockSkill: 'Unlocks the {name} card',
  unlockRecipe: 'Unlocks the {name} recipe',
  recipeNeeds: 'Needs {with} fielded too',
  perk: {
    fireBurnPlus: 'Burn +60% damage',
    arcaneMarkPlus: 'Arcane Mark +50% effect',
    iceFreezePlus: 'All freezes last 50% longer',
    lightningStaticPlus: 'Static +50% damage',
    poisonRustPlus: 'Each rust stack +50% effect',
    windPushPlus: 'Knockback +50%, the boiler golem flies as far as a tin soldier',
    ...potions.perk,
  },
  perkLate: { sharp: 'Damage +{p}%', deep: 'Lv 10 perk +{p}% stronger', keen: 'Damage +{p}% more', aura: 'Every potion +{p}% damage' },
  role: { arcane: 'Single target', fire: 'Area', ice: 'Slow', lightning: 'Chain', poison: 'Damage over time', wind: 'Knockback', ...potions.role },
  nextUnlock: 'Lv {n}: {what}',
  maxed: 'MAX',
  shop: {
    wall: { name: 'Thick Walls', desc: 'Wall HP +{p}%' },
    startGold: { name: 'Pocket Money', desc: 'Start with +{n} gold' },
    crystals: { name: 'Crystal Sieve', desc: 'Crystals +{p}% from every battle' },
    lab: { name: 'Alchemy Lab', desc: 'Every potion +{p}% damage' },
    now: 'Now: {text}',
    next: 'Next: {text}',
    none: 'no bonus yet',
  },
};
