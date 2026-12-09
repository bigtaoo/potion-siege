// The army's words in German. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'Bohrmaulwurf',
    shield: 'Schildkröte',
    mortar: 'Stelzenmörser',
    egg: 'Messingei',
    mite: 'Zahnradmilbe',
    beacon: 'Uhrwerk-Leuchtfeuer',
  },
  codex: {
    trait: {
      mole: 'Gräbt: zwischen 30 % und 75 % des Wegs unter der Erde außer Reichweite; verlangsamt kann er nicht graben',
      shield: 'Genieteter Schild: fängt die Treffer zuerst ab; Gift, Brand, Blitz und Licht gehen daran vorbei',
      mortar: 'Beschießt die Mauer alle 4 s aus der Ferne; Wind stößt ihn von seinem Stand',
      egg: 'Zerbricht in 2 Zahnradmilben',
      mite: 'Aus einem Messingei geschlüpft: winzig und schnell',
      beacon: 'Zieht alle 8 s die Armee in der Nähe auf und schickt alle 10 s 2 Soldaten los',
    },
    tag: { mole: 'Gräbt', shield: 'Geschildet', mortar: 'Beschießt', egg: 'Brütet', mite: 'Schwärmt' },
    counter: {
      mole: 'Ein verlangsamter Maulwurf kann nicht graben',
      shield: 'Gift, Blitz und Licht gehen um den Schild herum',
      mortar: 'Wind stößt ihn von seinem Stand',
      egg: 'Feuer räumt die geschlüpften Milben auf einmal weg',
    },
  },
  goal: {
    hold: 'Durchhalten',
    escort: 'Geleitschutz',
    beacon: 'Leuchtfeuer zerstören',
    holdDo: 'Halte {time} durch',
    escortDo: 'Bring den Versorgungskarren zur Mauer',
    beaconDo: 'Zerstöre das Uhrwerk-Leuchtfeuer',
    cart: 'Versorgungskarren',
    cartLost: 'Der Versorgungskarren wurde zerstört',
  },
};
