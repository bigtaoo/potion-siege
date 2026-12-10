// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/fr';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'Cristaux',
  stage: 'Étape {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Tour {n}',
  play: 'Jouer',
  potions: 'Potions',
  workshop: 'Atelier',
  tabs: { potions: 'Potions', workshop: 'Atelier', battle: 'Combat', codex: 'Codex', shop: 'Boutique' },
  start: 'Au combat !',
  lineup: 'Équipe',
  bench: 'Réserve',
  lineupHint: 'Touche une potion de l’équipe pour l’échanger avec la réserve',
  lineupPick: 'Touche maintenant la potion à retirer',
  unlockAt: 'Termine l’étape {n} pour débloquer',
  unlockFloor: 'Atteins l’étage {n} de la tour pour débloquer',
  rust: 'Rouille les machines : chaque couche +{p}% de dégâts subis de toute source, jusqu’à {n} couches',
  soon: 'Bientôt',
  damageNow: 'Dégâts +{p}%',
  heroDamage: 'Dégâts +{p}% par niveau, actuellement +{n}%',
  heroNext: 'Niv. {n} : dégâts +{p}%',
  level: 'Niv. {n}',
  levelOf: 'Niv. {n}/{max}',
  noCrystals: 'Pas assez de cristaux',
  paceHeld: 'D’autres améliorations après la prochaine bataille',
  baseCards: 'Cartes de départ',
  unlockSkill: 'Débloque la carte « {name} »',
  unlockRecipe: 'Débloque la recette « {name} »',
  recipeNeeds: 'Requiert aussi {with} en jeu',
  perk: {
    fireBurnPlus: 'Brûlure +60% de dégâts',
    arcaneMarkPlus: 'Marque arcanique +50% d’effet',
    iceFreezePlus: 'Tous les gels durent 50% plus longtemps',
    lightningStaticPlus: 'Statique +50% de dégâts',
    poisonRustPlus: 'Chaque couche de rouille +50% d’effet',
    windPushPlus: 'Recul +50% : le golem-chaudière vole aussi loin qu’un soldat de plomb',
    ...potions.perk,
  },
  perkLate: { sharp: 'Dégâts +{p} %', deep: 'Bonus du Niv. 10 +{p} % plus fort', keen: 'Encore +{p} % de dégâts', aura: 'Chaque potion +{p} % de dégâts' },
  role: { arcane: 'Cible unique', fire: 'Zone', ice: 'Ralentit', lightning: 'Chaîne', poison: 'Dégâts sur la durée', wind: 'Recul', ...potions.role },
  nextUnlock: 'Niv. {n} : {what}',
  maxed: 'MAX',
  shop: {
    wall: { name: 'Murs épais', desc: 'PV du mur +{p}%' },
    startGold: { name: 'Argent de poche', desc: 'Commence avec +{n} or' },
    crystals: { name: 'Tamis à cristaux', desc: 'Cristaux +{p}% à chaque combat' },
    lab: { name: 'Labo d\'alchimie', desc: 'Toutes les potions +{p}% de dégâts' },
    now: 'Actuel : {text}',
    next: 'Suivant : {text}',
    none: 'aucun bonus',
  },
};
