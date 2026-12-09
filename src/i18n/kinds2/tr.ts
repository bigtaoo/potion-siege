// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: 'Gelgit İksiri', stone: 'Taş İksiri', umbra: 'Gölge İksiri' },
  role: { tide: 'Dalga · ıslatır', stone: 'Deprem · sersemletir', umbra: 'Lanet · infaz eder' },
  temper: {
    tide: 'Oyuncu: baloncuklar çıkarır, kıkırdar ve üstüne su fışkırtır',
    stone: 'İnatçı: kaşlar çatık, yavaş bir baş sallama, oturmayı tercih eder',
    umbra: 'Mesafeli: gelip gider, yan bakış, yavaş bir sırıtış',
  },
  skill: {
    tideDamage: { name: 'Met', desc: 'Gelgit İksirleri +%40 hasar' },
    tideReach: { name: 'Kabarma', desc: 'Dalgalar %15 daha geniş' },
    tideSurge: { name: 'Dev Dalga', desc: 'Her 4. dalga iki kat büyük' },
    tideRiptide: { name: 'Ters Akıntı', desc: 'Islanmış düşmanlar ölünce yakınındaki her şeyi ıslatır' },
    tideStorm: { name: 'Fırtına Dalgası', desc: 'Akım bekleme süresini yok sayar ve 12 düşmana ulaşır' },
    stoneDamage: { name: 'Ana Kaya', desc: 'Taş İksirleri +%40 hasar' },
    stoneReach: { name: 'Geniş Deprem', desc: 'Depremler %15 daha geniş' },
    stoneTremor: { name: 'Titreme', desc: "Depremler patronları da 0,2 sn sersemletir (4 sn'de bir)" },
    stoneShatter: { name: 'Parçalama', desc: 'Bir deprem kaplumbağa kalkanlarını kırar; seçkinler %50 daha fazla hasar alır' },
    stoneVolcano: { name: 'Yanardağ', desc: 'Magma birikintileri %50 daha geniş ve iki kat uzun sürer' },
    umbraDamage: { name: 'Akşam Karanlığı', desc: 'Gölge İksirleri +%40 hasar' },
    umbraHex: { name: 'Derin Lanet', desc: 'Lanetli düşmanlar %4 daha fazla hasar alır' },
    umbraReap: { name: 'Biçme', desc: 'Düşmanın canının %3 daha fazlasında infaz eder' },
    umbraNight: { name: 'Gece Çökünce', desc: 'Bir infaz yakınındaki her şeyi lanetler' },
    umbraTwilight: { name: 'Alacakaranlık', desc: 'Tutulma patronları 1 sn durdurur; ışınlar lanetli düşmanları tam güçle deler' },
  },
  perk: {
    tidePlus: 'Islatma %5 daha fazla yavaşlatır',
    stonePlus: 'Sersemletme 0,1 sn daha uzun sürer',
    umbraPlus: 'Gölge İksirleri +%15 hasar',
  },
  talent: {
    tide: {
      a: { name: 'Uzak Dalga', desc: 'Dalgalar %25 daha geniş' },
      b: { name: 'Uzun Islanma', desc: 'Islanma 2 sn daha uzun sürer' },
      c: { name: 'Cezir', desc: '5 veya daha fazla düşmana çarpan dalga sur duvarını biraz onarır' },
      d: { name: 'Dip Akıntısı', desc: 'Islanmış düşmanlar bir adım geri sürüklenir' },
    },
    stone: {
      a: { name: 'Artçı', desc: 'Zemin 0,5 sn sonra %40 ile yeniden sarsılır' },
      b: { name: 'Fay Hattı', desc: 'Sersemletme 0,2 sn daha uzun sürer' },
      c: { name: 'Siper', desc: 'Surdaki bir düşmanı sarsmak sur duvarını biraz onarır' },
      d: { name: 'Yuvarlanan Taş', desc: 'Her 5. atış yolda yuvarlanan bir kayadır' },
    },
    umbra: {
      a: { name: 'Hasat', desc: 'Düşmanın canının %4 daha fazlasında infaz eder' },
      b: { name: 'Uzun Lanet', desc: 'Lanet 3 sn daha uzun sürer' },
      c: { name: 'Gece Biçicisi', desc: 'Her infaz komutanı 1 şarj eder' },
      d: { name: 'Bölünen Gölge', desc: 'Her 6. atış 3 hedefe vurur' },
    },
  },
  codex: {
    rx: {
      conduct: 'Akım',
      flashFreeze: 'Ani Donma',
      overgrow: 'Aşırı Büyüme',
      mud: 'Çamur',
      magma: 'Magma',
      sandstorm: 'Kum Fırtınası',
      eclipse: 'Tutulma',
      blight: 'Çürüme',
    },
    rxDo: {
      conduct: 'Akım suyun içinden geçer: etraftaki ıslanmış her düşman çarpılır',
      flashFreeze: 'Islanmış düşman buz keser',
      overgrow: 'Kökler su boyunca ilerler: daha uzun kökler, yakındaki ıslanmış düşmanlara geçer',
      mud: 'Yerdeki çamur birikintisi içindeki her şeyi yavaşlatır',
      magma: 'Çatlaktan magma fışkırır ve zemini yakar',
      sandstorm: 'Rüzgâr tozu savurur: etraftaki düşmanlar kör olur ve sura dokunmaz',
      eclipse: 'Işık söner: etraftaki düşmanlar kör olup durur',
      blight: 'Lanetli ve zehirli bir düşman ölürken zehrini yayar',
    },
  },
};
