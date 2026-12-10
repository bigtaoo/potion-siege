// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/it';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'Cristalli',
  stage: 'Livello {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Torre {n}',
  play: 'Gioca',
  potions: 'Pozioni',
  workshop: 'Bottega',
  tabs: { potions: 'Pozioni', workshop: 'Bottega', battle: 'Gioca', codex: 'Codice', shop: 'Negozio' },
  start: 'Combatti!',
  lineup: 'Squadra',
  bench: 'Riserva',
  lineupHint: 'Tocca una pozione in squadra per scambiarla con la riserva',
  lineupPick: 'Ora tocca la pozione da togliere',
  unlockAt: 'Supera il livello {n} per sbloccare',
  unlockFloor: 'Raggiungi il piano {n} della torre per sbloccare',
  rust: 'Arrugginisce le macchine: ogni carica +{p}% danni subiti da tutto, fino a {n} cariche',
  soon: 'In arrivo',
  damageNow: 'Danni +{p}%',
  heroDamage: 'Danni +{p}% per livello, ora +{n}%',
  heroNext: 'Liv. {n}: danni +{p}%',
  level: 'Liv. {n}',
  levelOf: 'Liv. {n}/{max}',
  noCrystals: 'Cristalli insufficienti',
  paceHeld: 'Altri potenziamenti dopo la prossima battaglia',
  baseCards: 'Carte abilità iniziali',
  unlockSkill: 'Sblocca la carta {name}',
  unlockRecipe: 'Sblocca la ricetta {name}',
  recipeNeeds: 'Richiede anche {with} in campo',
  perk: {
    fireBurnPlus: 'Ustione +60% danni',
    arcaneMarkPlus: 'Marchio Arcano +50% effetto',
    iceFreezePlus: 'Ogni congelamento dura il 50% in più',
    lightningStaticPlus: 'Statica +50% danni',
    poisonRustPlus: 'Ogni carica di ruggine +50% effetto',
    windPushPlus: 'Respinta +50%, il Golem Caldaia vola lontano quanto un Soldatino di Latta',
    ...potions.perk,
  },
  perkLate: { sharp: 'Danni +{p}%', deep: 'Bonus del Liv. 10 +{p}% più forte', keen: 'Danni +{p}% in più', aura: 'Ogni pozione +{p}% danni' },
  role: { arcane: 'Bersaglio singolo', fire: 'Area', ice: 'Rallenta', lightning: 'Catena', poison: 'Danni nel tempo', wind: 'Respinta', ...potions.role },
  nextUnlock: 'Liv. {n}: {what}',
  maxed: 'MAX',
  shop: {
    wall: { name: 'Mura Spesse', desc: 'PV mura +{p}%' },
    startGold: { name: 'Paghetta', desc: 'Inizi con +{n} oro' },
    crystals: { name: 'Setaccio Cristalli', desc: 'Cristalli +{p}% da ogni battaglia' },
    lab: { name: 'Laboratorio', desc: 'Ogni pozione +{p}% di danno' },
    now: 'Ora: {text}',
    next: 'Prossimo: {text}',
    none: 'nessun bonus',
  },
};
