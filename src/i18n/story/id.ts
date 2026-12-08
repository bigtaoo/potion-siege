// The story's words in Indonesian. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: 'Aku Merrick, alkemis kastel. Setetes ramuan kehidupan tumpah, dan semua botol ramuanku hidup!',
      b: 'Raja Roda Gigi di menara jam ingin seluruh dunia berdetak hanya mengikuti iramanya.',
      c: 'Pasukan Mesin Jam-nya tak akan berhenti di satu gelombang. Racik, campur, dan pertahankan tembok!',
      sign: '— Merrick',
    },
    card: {
      foes: 'Musuh baru',
      skip: 'Ketuk untuk lewati',
      line: {
        outskirts: 'Prajurit timah membanjir keluar dari gerbang pabrik.',
        snowfield: 'Di padang salju, sebuah menara jam telah belajar berjalan.',
        railyard: 'Di sini kereta selalu tepat waktu, begitu juga pasukannya.',
        foundry: 'Di sinilah pasukan ditempa. Awas paron: mereka melompat.',
        clocktower: 'Menara milik Raja Roda Gigi sendiri. Hancurkan iramanya untuk selamanya!',
      },
    },
    boss: {
      boss: 'Maju dengan tenaga penuh! Tembok itu untuk diratakan.',
      clock: 'Tik, tok. Waktumu sudah habis.',
      tripod: 'Di bawah sungkupku, tak ada yang bisa menyentuhku.',
      anvil: 'Palu dan paron, dan kau di tengahnya!',
      gear: 'Semua berputar mengikuti iramaku!',
    },
    trait: {
      grunt: 'Berbaris bergerombol: lemah sendirian, berbahaya jika banyak',
      runner: 'Cepat: melesat di depan kerumunan, tapi mudah hancur',
      brute: 'Tangguh: lambat, tahan banyak serangan, dan memukul tembok dengan keras',
      boss: 'Uap dan baja: tanpa trik, hanya HP besar dan hantaman berat ke tembok',
    },
  },
};
