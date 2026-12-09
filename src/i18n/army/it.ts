// The army's words in Italian. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'Talpa trivella',
    shield: 'Tartaruga scudo',
    mortar: 'Mortaio sui trampoli',
    egg: 'Uovo d’ottone',
    mite: 'Acaro d’ingranaggio',
    beacon: 'Faro a orologeria',
  },
  codex: {
    trait: {
      mole: 'Scava: irraggiungibile sottoterra dal 30% al 75% della strada; rallentata non può scavare',
      shield: 'Scudo rivettato: incassa i colpi per primo; veleno, ustioni, fulmini e luce lo aggirano',
      mortar: 'Bombarda il muro da lontano ogni 4s; il vento lo fa cadere dal suo supporto',
      egg: 'Si rompe in 2 acari d’ingranaggio',
      mite: 'Uscito da un uovo d’ottone: minuscolo e veloce',
      beacon: 'Carica l’esercito vicino ogni 8s e manda 2 soldati ogni 10s',
    },
    tag: { mole: 'Scava', shield: 'Scudato', mortar: 'Bombarda', egg: 'Si schiude', mite: 'Sciame' },
    counter: {
      mole: 'Una talpa rallentata non può scavare',
      shield: 'Veleno, fulmine e luce aggirano lo scudo',
      mortar: 'Il vento lo fa cadere dal supporto',
      egg: 'Il fuoco spazza via gli acari in un colpo',
    },
  },
  goal: {
    hold: 'Resisti',
    escort: 'Scorta',
    beacon: 'Distruggi il faro',
    holdDo: 'Resisti per {time}',
    escortDo: 'Porta il carro dei rifornimenti fino al muro',
    beaconDo: 'Distruggi il faro a orologeria',
    cart: 'Carro dei rifornimenti',
    cartLost: 'Il carro dei rifornimenti è stato distrutto',
  },
};
