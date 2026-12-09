// The army's words in Indonesian. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'Tikus Tanah Bor',
    shield: 'Kura-kura Perisai',
    mortar: 'Mortir Egrang',
    egg: 'Telur Kuningan',
    mite: 'Tungau Gerigi',
    beacon: 'Mercusuar Jam',
  },
  codex: {
    trait: {
      mole: 'Menggali: tak terjangkau di bawah tanah dari 30% sampai 75% jalan; saat diperlambat tak bisa menggali',
      shield: 'Perisai berpaku: menahan serangan lebih dulu; racun, bakar, petir, dan cahaya melewatinya',
      mortar: 'Menembaki tembok dari jauh tiap 4d; angin menjatuhkannya dari dudukannya',
      egg: 'Pecah menjadi 2 tungau gerigi',
      mite: 'Menetas dari telur kuningan: kecil dan cepat',
      beacon: 'Tiap 8d memutar pasukan di dekatnya dan tiap 10d mengirim 2 prajurit',
    },
    tag: { mole: 'Menggali', shield: 'Berperisai', mortar: 'Menembak', egg: 'Menetas', mite: 'Gerombolan' },
    counter: {
      mole: 'Tikus tanah yang diperlambat tak bisa menggali',
      shield: 'Racun, petir, dan cahaya melewati perisai',
      mortar: 'Angin menjatuhkannya dari dudukannya',
      egg: 'Api membersihkan tungau sekaligus',
    },
  },
  goal: {
    hold: 'Bertahan',
    escort: 'Kawal',
    beacon: 'Hancurkan mercusuar',
    holdDo: 'Bertahan {time}',
    escortDo: 'Antar gerobak perbekalan ke tembok',
    beaconDo: 'Hancurkan mercusuar jam',
    cart: 'Gerobak perbekalan',
    cartLost: 'Gerobak perbekalan hancur',
  },
};
