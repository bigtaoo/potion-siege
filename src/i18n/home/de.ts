// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/de';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'Kristalle',
  stage: 'Level {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Turm {n}',
  play: 'Spielen',
  potions: 'Tränke',
  workshop: 'Werkstatt',
  tabs: { potions: 'Tränke', workshop: 'Werkstatt', battle: 'Kampf', codex: 'Kodex', shop: 'Laden' },
  start: 'Kämpfen!',
  lineup: 'Team',
  bench: 'Ersatz',
  lineupHint: 'Tippe einen Trank im Team an, um ihn gegen einen Ersatz zu tauschen',
  lineupPick: 'Tippe jetzt den Trank an, der raus soll',
  unlockAt: 'Schaffe Level {n} zum Freischalten',
  unlockFloor: 'Erreiche Turm-Stockwerk {n} zum Freischalten',
  rust: 'Treffer lassen Maschinen rosten: je Schicht +{p}% erlittener Schaden von allem, bis zu {n} Schichten',
  soon: 'Demnächst',
  damageNow: 'Schaden +{p}%',
  heroDamage: 'Schaden +{p}% pro Stufe, jetzt +{n}%',
  heroNext: 'Lv {n}: Schaden +{p}%',
  level: 'Lv {n}',
  levelOf: 'Lv {n}/{max}',
  noCrystals: 'Nicht genug Kristalle',
  paceHeld: 'Mehr Upgrades nach dem nächsten Kampf',
  baseCards: 'Startkarten',
  unlockSkill: 'Schaltet die Karte „{name}“ frei',
  unlockRecipe: 'Schaltet das Rezept „{name}“ frei',
  recipeNeeds: 'Braucht auch {with} im Team',
  perk: {
    fireBurnPlus: 'Brand +60% Schaden',
    arcaneMarkPlus: 'Arkanzeichen +50% Wirkung',
    iceFreezePlus: 'Jedes Einfrieren hält 50% länger',
    lightningStaticPlus: 'Ladung +50% Schaden',
    poisonRustPlus: 'Jede Rostschicht +50% Wirkung',
    windPushPlus: 'Rückstoß +50%, der Kesselgolem fliegt so weit wie ein Zinnsoldat',
    ...potions.perk,
  },
  perkLate: { sharp: 'Schaden +{p} %', deep: 'Stufe-10-Bonus +{p} % stärker', keen: 'Noch mal +{p} % Schaden', aura: 'Jeder Trank +{p} % Schaden' },
  role: { arcane: 'Einzelziel', fire: 'Fläche', ice: 'Verlangsamt', lightning: 'Kette', poison: 'Schaden über Zeit', wind: 'Rückstoß', ...potions.role },
  nextUnlock: 'Lv {n}: {what}',
  maxed: 'MAX',
  shop: {
    wall: { name: 'Dicke Mauern', desc: 'Mauer-LP +{p}%' },
    startGold: { name: 'Taschengeld', desc: 'Start mit +{n} Gold' },
    crystals: { name: 'Kristallsieb', desc: 'Kristalle +{p}% aus jedem Kampf' },
    lab: { name: 'Alchemielabor', desc: 'Jeder Trank +{p}% Schaden' },
    now: 'Jetzt: {text}',
    next: 'Danach: {text}',
    none: 'noch kein Bonus',
  },
};
