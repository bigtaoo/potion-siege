// The army's words in Portuguese. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'Toupeira broca',
    shield: 'Tartaruga escudo',
    mortar: 'Morteiro de pernas-de-pau',
    egg: 'Ovo de latão',
    mite: 'Ácaro de engrenagem',
    beacon: 'Farol de corda',
  },
  codex: {
    trait: {
      mole: 'Cava: fora de alcance debaixo da terra de 30% a 75% do caminho; lenta, não consegue cavar',
      shield: 'Escudo rebitado: leva os golpes primeiro; veneno, queimaduras, raios e luz passam por ele',
      mortar: 'Bombardeia a muralha de longe a cada 4s; o vento o derruba do apoio',
      egg: 'Quebra-se em 2 ácaros de engrenagem',
      mite: 'Saído de um ovo de latão: pequeno e rápido',
      beacon: 'Dá corda ao exército próximo a cada 8s e envia 2 soldados a cada 10s',
    },
    tag: { mole: 'Cava', shield: 'Blindada', mortar: 'Bombardeia', egg: 'Choca', mite: 'Enxame' },
    counter: {
      mole: 'Uma toupeira lenta não consegue cavar',
      shield: 'Veneno, raio e luz passam pelo escudo',
      mortar: 'O vento o derruba do apoio',
      egg: 'O fogo limpa os ácaros de uma vez',
    },
  },
  goal: {
    hold: 'Resista',
    escort: 'Escolta',
    beacon: 'Quebre o farol',
    holdDo: 'Resista por {time}',
    escortDo: 'Leve a carroça de suprimentos até a muralha',
    beaconDo: 'Quebre o farol de corda',
    cart: 'Carroça de suprimentos',
    cartLost: 'A carroça de suprimentos foi destruída',
  },
};
