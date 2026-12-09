// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: 'Falowy Eliksir', stone: 'Kamienny Eliksir', umbra: 'Cienisty Eliksir' },
  role: { tide: 'Fala · moczy', stone: 'Wstrząs · ogłusza', umbra: 'Klątwa · egzekucja' },
  temper: {
    tide: 'Figlarny: puszcza bańki, chichocze i pryska w ciebie wodą',
    stone: 'Uparty: brwi opuszczone, powolne skinienie, woli siedzieć',
    umbra: 'Wyniosły: migocze, zerka z ukosa, powoli się uśmiecha',
  },
  skill: {
    tideDamage: { name: 'Przypływ', desc: 'Falowe Eliksiry: +40% obrażeń' },
    tideReach: { name: 'Rozlew', desc: 'Fale o 15% szersze' },
    tideSurge: { name: 'Przyboj', desc: 'Co 4. fala jest dwa razy większa' },
    tideRiptide: { name: 'Prąd Wsteczny', desc: 'Przemoczeni wrogowie po śmierci moczą wszystko wokół' },
    tideStorm: { name: 'Sztormowy Przypływ', desc: 'Wyładowanie ignoruje czas odnowienia i trafia 12 wrogów' },
    stoneDamage: { name: 'Skała Macierzysta', desc: 'Kamienne Eliksiry: +40% obrażeń' },
    stoneReach: { name: 'Szeroki Wstrząs', desc: 'Wstrząsy o 15% szersze' },
    stoneTremor: { name: 'Drżenie', desc: 'Wstrząsy ogłuszają też bossów na 0,2 s (raz na 4 s)' },
    stoneShatter: { name: 'Rozbicie', desc: 'Wstrząs rozbija tarcze żółwi; elity dostają o 50% więcej' },
    stoneVolcano: { name: 'Wulkan', desc: 'Kałuże magmy o 50% szersze i trwają dwa razy dłużej' },
    umbraDamage: { name: 'Zmierzch', desc: 'Cieniste Eliksiry: +40% obrażeń' },
    umbraHex: { name: 'Głęboka Klątwa', desc: 'Przeklęci wrogowie dostają o 4% więcej obrażeń' },
    umbraReap: { name: 'Kosa', desc: 'Dobija wrogów, którzy mają jeszcze o 3% więcej zdrowia' },
    umbraNight: { name: 'Nastanie Nocy', desc: 'Egzekucja przeklina wszystko wokół' },
    umbraTwilight: { name: 'Półmrok', desc: 'Zaćmienie zatrzymuje bossów na 1 s; promienie przebijają przeklętych z pełną siłą' },
  },
  perk: {
    tidePlus: 'Przemoczenie spowalnia o 5% mocniej',
    stonePlus: 'Ogłuszenia trwają o 0,1 s dłużej',
    umbraPlus: 'Cieniste Eliksiry: +15% obrażeń',
  },
  talent: {
    tide: {
      a: { name: 'Daleka Fala', desc: 'Fale o 25% szersze' },
      b: { name: 'Długie Moczenie', desc: 'Przemoczenie trwa o 2 s dłużej' },
      c: { name: 'Odpływ', desc: 'Fala, która trafi 5 lub więcej wrogów, trochę naprawia mur' },
      d: { name: 'Podwodny Prąd', desc: 'Przemoczeni wrogowie są odciągani o krok' },
    },
    stone: {
      a: { name: 'Wstrząs Wtórny', desc: 'Ziemia drży ponownie po 0,5 s, na 40%' },
      b: { name: 'Uskok', desc: 'Ogłuszenia trwają o 0,2 s dłużej' },
      c: { name: 'Bastion', desc: 'Wstrząs wroga przy murze trochę naprawia mur' },
      d: { name: 'Toczący się Głaz', desc: 'Co 5. rzut to głaz toczący się drogą' },
    },
    umbra: {
      a: { name: 'Plon', desc: 'Dobija wrogów, którzy mają jeszcze o 4% więcej zdrowia' },
      b: { name: 'Długa Klątwa', desc: 'Klątwa trwa o 3 s dłużej' },
      c: { name: 'Nocny Żniwiarz', desc: 'Każda egzekucja ładuje dowódcę o 1' },
      d: { name: 'Rozszczepiony Cień', desc: 'Co 6. rzut trafia 3 cele' },
    },
  },
  codex: {
    rx: {
      conduct: 'Wyładowanie',
      flashFreeze: 'Szokowe mrożenie',
      overgrow: 'Zarastanie',
      mud: 'Błoto',
      magma: 'Magma',
      sandstorm: 'Burza piaskowa',
      eclipse: 'Zaćmienie',
      blight: 'Zaraza',
    },
    rxDo: {
      conduct: 'Prąd płynie przez wodę: każdy przemoczony wróg wokół zostaje trafiony',
      flashFreeze: 'Przemoczony wróg zamarza na kość',
      overgrow: 'Korzenie biegną wzdłuż wody: dłuższe korzenie, przekazywane pobliskim przemoczonym wrogom',
      mud: 'Kałuża błota na ziemi spowalnia wszystko w środku',
      magma: 'Magma tryska ze szczeliny i wypala ziemię',
      sandstorm: 'Wiatr wzbija pył: wrogowie wokół są oślepieni i zostawiają mur w spokoju',
      eclipse: 'Światło gaśnie: wrogowie wokół stają oślepieni',
      blight: 'Przeklęty i zatruty wróg po śmierci przekazuje truciznę dalej',
    },
  },
};
