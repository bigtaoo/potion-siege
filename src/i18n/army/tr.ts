// The army's words in Turkish. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'Matkap Köstebek',
    shield: 'Kalkan Kaplumbağa',
    mortar: 'Ayaklı Havan',
    egg: 'Pirinç Yumurta',
    mite: 'Dişli Akar',
    beacon: 'Kurmalı Fener',
  },
  codex: {
    trait: {
      mole: 'Kazar: yolun %30 ile %75 arasında yer altında erişilmez; yavaşlatılınca kazamaz',
      shield: 'Perçinli kalkan: darbeleri önce o alır; zehir, yanık, şimşek ve ışık onu dolanır',
      mortar: 'Her 4 sn uzaktan surları bombalar; rüzgâr onu yerinden düşürür',
      egg: 'Kırılınca 2 dişli akara ayrılır',
      mite: 'Pirinç yumurtadan çıktı: minik ve hızlı',
      beacon: 'Her 8 sn yakındaki orduyu kurar ve her 10 sn 2 asker gönderir',
    },
    tag: { mole: 'Kazar', shield: 'Kalkanlı', mortar: 'Bombalar', egg: 'Kuluçka', mite: 'Sürü' },
    counter: {
      mole: 'Yavaşlatılmış köstebek kazamaz',
      shield: 'Zehir, şimşek ve ışık kalkanı dolanır',
      mortar: 'Rüzgâr onu yerinden düşürür',
      egg: 'Ateş akarları bir anda temizler',
    },
  },
  goal: {
    hold: 'Dayan',
    escort: 'Eskort',
    beacon: 'Feneri kır',
    holdDo: '{time} dayan',
    escortDo: 'Erzak arabasını surlara ulaştır',
    beaconDo: 'Kurmalı feneri kır',
    cart: 'Erzak arabası',
    cartLost: 'Erzak arabası yok edildi',
  },
};
