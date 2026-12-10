// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/pl';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'Kryształy',
  stage: 'Etap {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Wieża {n}',
  play: 'Graj',
  potions: 'Mikstury',
  workshop: 'Warsztat',
  tabs: { potions: 'Mikstury', workshop: 'Warsztat', battle: 'Walka', codex: 'Kodeks', shop: 'Sklep' },
  start: 'Do boju!',
  lineup: 'Skład',
  bench: 'Rezerwa',
  lineupHint: 'Dotknij mikstury w składzie, by zamienić ją z rezerwą',
  lineupPick: 'Teraz dotknij mikstury, która ma zejść',
  unlockAt: 'Ukończ etap {n}, by odblokować',
  unlockFloor: 'Dotrzyj na piętro {n} wieży, by odblokować',
  rust: 'Trafienia wywołują rdzę na maszynach: każda warstwa to +{p}% obrażeń od wszystkiego, maks. warstw: {n}',
  soon: 'Wkrótce',
  damageNow: 'Obrażenia +{p}%',
  heroDamage: 'Obrażenia +{p}% na poziom, teraz +{n}%',
  heroNext: 'Poz. {n}: obrażenia +{p}%',
  level: 'Poz. {n}',
  levelOf: 'Poz. {n}/{max}',
  noCrystals: 'Za mało kryształów',
  paceHeld: 'Więcej ulepszeń po następnej bitwie',
  baseCards: 'Startowe karty umiejętności',
  unlockSkill: 'Odblokowuje kartę „{name}”',
  unlockRecipe: 'Odblokowuje recepturę „{name}”',
  recipeNeeds: 'Wymaga też w walce: {with}',
  perk: {
    fireBurnPlus: 'Żar +60% obrażeń',
    arcaneMarkPlus: 'Tajemny Znak +50% efektu',
    iceFreezePlus: 'Wszystkie zamrożenia trwają o 50% dłużej',
    lightningStaticPlus: 'Ładunek +50% obrażeń',
    poisonRustPlus: 'Każda warstwa rdzy +50% efektu',
    windPushPlus: 'Odrzut +50%, kotłowy golem leci tak daleko jak cynowy żołnierz',
    ...potions.perk,
  },
  perkLate: { sharp: 'Obrażenia +{p}%', deep: 'Bonus z Poz. 10 +{p}% silniejszy', keen: 'Obrażenia jeszcze +{p}%', aura: 'Każdy eliksir +{p}% obrażeń' },
  role: { arcane: 'Pojedynczy cel', fire: 'Obszar', ice: 'Spowalnia', lightning: 'Łańcuch', poison: 'Obrażenia w czasie', wind: 'Odrzut', ...potions.role },
  nextUnlock: 'Poz. {n}: {what}',
  maxed: 'MAKS',
  shop: {
    wall: { name: 'Grube mury', desc: 'PŻ muru +{p}%' },
    startGold: { name: 'Kieszonkowe', desc: '+{n} złota na start' },
    crystals: { name: 'Sito kryształów', desc: 'Kryształy +{p}% z każdej bitwy' },
    lab: { name: 'Laboratorium', desc: 'Każda mikstura +{p}% obrażeń' },
    now: 'Teraz: {text}',
    next: 'Następny: {text}',
    none: 'brak bonusu',
  },
};
