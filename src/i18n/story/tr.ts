// The story's words in Turkish. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: 'Ben Merrick, kalenin simyacısı. Bir damla yaşam iksiri döktüm ve iksirlerim canlandı!',
      b: 'Saat kulesindeki Çark Kralı, tüm dünyanın yalnızca onun ritmiyle işlemesini istiyor.',
      c: 'Kurmalı Ordusu tek dalgayla yetinmeyecek. Demle, karıştır ve suru koru!',
      sign: '— Merrick',
    },
    card: {
      foes: 'Yeni düşmanlar',
      skip: 'Geçmek için dokun',
      line: {
        outskirts: 'Teneke askerler fabrika kapılarından akın akın çıkıyor.',
        snowfield: 'Karların ortasında bir saat kulesi yürümeyi öğrendi.',
        railyard: 'Burada trenler tam vaktinde gelir, ordu da öyle.',
        foundry: 'Ordunun dövüldüğü yer. Örslere dikkat: zıplarlar.',
        clocktower: 'Çark Kralı’nın kendi kulesi. Ritmini sonsuza dek boz!',
      },
    },
    boss: {
      boss: 'Tam yol ileri! Surlar ezilmek içindir.',
      clock: 'Tik tak. Vaktin doldu.',
      tripod: 'Fanusumun altında bana hiçbir şey dokunamaz.',
      anvil: 'Çekiç ve örs, sen de ortasındasın!',
      gear: 'Her şey benim ritmimle döner!',
    },
    trait: {
      grunt: 'Kalabalık yürür: tek başına zayıf, toplu hâlde tehlikeli',
      runner: 'Hızlı: kalabalığın önüne fırlar ama kolay kırılır',
      brute: 'Dayanıklı: yavaş, çok darbe kaldırır ve sura sert vurur',
      boss: 'Buhar ve zırh: hile yok, sadece bol can ve sura ağır darbeler',
    },
  },
};
