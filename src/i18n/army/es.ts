// The army's words in Spanish. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'Topo taladro',
    shield: 'Tortuga escudo',
    mortar: 'Mortero zancudo',
    egg: 'Huevo de latón',
    mite: 'Ácaro de engranaje',
    beacon: 'Faro de relojería',
  },
  codex: {
    trait: {
      mole: 'Excava: fuera de alcance bajo tierra del 30% al 75% del camino; ralentizado, no puede excavar',
      shield: 'Escudo remachado: recibe los golpes primero; veneno, quemaduras, rayos y luz lo rodean',
      mortar: 'Bombardea el muro desde lejos cada 4s; el viento lo tira de su soporte',
      egg: 'Se rompe en 2 ácaros de engranaje',
      mite: 'Salido de un huevo de latón: diminuto y rápido',
      beacon: 'Da cuerda al ejército cercano cada 8s y envía 2 soldados cada 10s',
    },
    tag: { mole: 'Excava', shield: 'Escudado', mortar: 'Bombardea', egg: 'Eclosiona', mite: 'Enjambre' },
    counter: {
      mole: 'Un topo ralentizado no puede excavar',
      shield: 'Veneno, rayo y luz rodean el escudo',
      mortar: 'El viento lo tira de su soporte',
      egg: 'El fuego acaba de golpe con los ácaros',
    },
  },
  goal: {
    hold: 'Resiste',
    escort: 'Escolta',
    beacon: 'Rompe el faro',
    holdDo: 'Resiste {time}',
    escortDo: 'Lleva el carro de suministros hasta el muro',
    beaconDo: 'Rompe el faro de relojería',
    cart: 'Carro de suministros',
    cartLost: 'El carro de suministros fue destruido',
  },
};
