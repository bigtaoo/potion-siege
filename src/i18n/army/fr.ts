// The army's words in French. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'Taupe foreuse',
    shield: 'Tortue bouclier',
    mortar: 'Mortier à échasses',
    egg: 'Œuf de laiton',
    mite: 'Mite d’engrenage',
    beacon: 'Phare mécanique',
  },
  codex: {
    trait: {
      mole: 'Creuse : hors d’atteinte sous terre de 30 % à 75 % du chemin ; ralentie, elle ne peut pas creuser',
      shield: 'Bouclier riveté : encaisse les coups en premier ; poison, brûlures, foudre et lumière le contournent',
      mortar: 'Bombarde le mur de loin toutes les 4s ; le vent le fait tomber de son affût',
      egg: 'Se brise en 2 mites d’engrenage',
      mite: 'Sortie d’un œuf de laiton : minuscule et rapide',
      beacon: 'Remonte l’armée proche toutes les 8s et envoie 2 soldats toutes les 10s',
    },
    tag: { mole: 'Creuse', shield: 'Blindée', mortar: 'Bombarde', egg: 'Éclot', mite: 'Essaim' },
    counter: {
      mole: 'Une taupe ralentie ne peut pas creuser',
      shield: 'Poison, foudre et lumière contournent le bouclier',
      mortar: 'Le vent le fait tomber de son affût',
      egg: 'Le feu balaie les mites d’un coup',
    },
  },
  goal: {
    hold: 'Tenir',
    escort: 'Escorte',
    beacon: 'Briser le phare',
    holdDo: 'Tiens {time}',
    escortDo: 'Escorte le chariot de vivres jusqu’au mur',
    beaconDo: 'Brise le phare mécanique',
    cart: 'Chariot de vivres',
    cartLost: 'Le chariot de vivres a été détruit',
  },
};
