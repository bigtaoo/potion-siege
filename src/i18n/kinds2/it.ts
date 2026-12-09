// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: 'Tonico di Marea', stone: 'Tonico di Pietra', umbra: 'Tonico d’Ombra' },
  role: { tide: 'Onda · inzuppa', stone: 'Sisma · stordisce', umbra: 'Maleficio · giustizia' },
  temper: {
    tide: 'Giocherellone: fa bolle, ridacchia e ti schizza acqua',
    stone: 'Testardo: sopracciglia aggrottate, un lento cenno, preferisce stare seduto',
    umbra: 'Distaccato: sfarfalla dentro e fuori, uno sguardo di sbieco, un sorriso lento',
  },
  skill: {
    tideDamage: { name: 'Alta marea', desc: 'Tonici di Marea +40% danni' },
    tideReach: { name: 'Onda lunga', desc: 'Onde il 15% più larghe' },
    tideSurge: { name: 'Mareggiata', desc: 'Un’onda su 4 è grande il doppio' },
    tideRiptide: { name: 'Risacca', desc: 'I nemici inzuppati inzuppano tutto ciò che hanno vicino quando muoiono' },
    tideStorm: { name: 'Onda di tempesta', desc: 'Scarica ignora il ricarico e colpisce 12 nemici' },
    stoneDamage: { name: 'Roccia madre', desc: 'Tonici di Pietra +40% danni' },
    stoneReach: { name: 'Sisma ampio', desc: 'Sismi il 15% più larghi' },
    stoneTremor: { name: 'Tremore', desc: 'I sismi stordiscono anche i boss, per 0,2s (una volta ogni 4s)' },
    stoneShatter: { name: 'Frantumazione', desc: 'Un sisma rompe gli scudi delle tartarughe; le élite subiscono il 50% in più' },
    stoneVolcano: { name: 'Vulcano', desc: 'Le pozze di magma sono il 50% più larghe e durano il doppio' },
    umbraDamage: { name: 'Crepuscolo', desc: 'Tonici d’Ombra +40% danni' },
    umbraHex: { name: 'Maleficio profondo', desc: 'I nemici maledetti subiscono il 4% di danni in più' },
    umbraReap: { name: 'Mietitura', desc: 'Giustizia il 3% in più della salute di un nemico' },
    umbraNight: { name: 'Calar della notte', desc: 'Un’esecuzione maledice tutto ciò che è vicino' },
    umbraTwilight: { name: 'Penombra', desc: 'L’eclissi ferma i boss per 1s; i raggi trapassano i maledetti a piena potenza' },
  },
  perk: {
    tidePlus: 'L’inzuppamento rallenta il 5% in più',
    stonePlus: 'Gli stordimenti durano 0,1s in più',
    umbraPlus: 'Tonici d’Ombra +15% danni',
  },
  talent: {
    tide: {
      a: { name: 'Onda lontana', desc: 'Onde il 25% più larghe' },
      b: { name: 'Lunga inzuppata', desc: 'L’inzuppamento dura 2s in più' },
      c: { name: 'Bassa marea', desc: 'Un’onda che colpisce 5 o più nemici ripara un poco le mura' },
      d: { name: 'Risucchio', desc: 'I nemici inzuppati vengono trascinati indietro di un passo' },
    },
    stone: {
      a: { name: 'Scossa di assestamento', desc: 'Il suolo trema di nuovo 0,5s dopo, al 40%' },
      b: { name: 'Faglia', desc: 'Gli stordimenti durano 0,2s in più' },
      c: { name: 'Baluardo', desc: 'Scuotere un nemico alle mura ripara un poco le mura' },
      d: { name: 'Pietra rotolante', desc: 'Un lancio su 5 è un masso che rotola lungo la strada' },
    },
    umbra: {
      a: { name: 'Raccolto', desc: 'Giustizia il 4% in più della salute di un nemico' },
      b: { name: 'Maleficio lungo', desc: 'Il maleficio dura 3s in più' },
      c: { name: 'Mietitore notturno', desc: 'Ogni esecuzione carica il comandante di 1' },
      d: { name: 'Ombra divisa', desc: 'Un lancio su 6 colpisce 3 bersagli' },
    },
  },
  codex: {
    rx: {
      conduct: 'Scarica',
      flashFreeze: 'Gelo istantaneo',
      overgrow: 'Sovracrescita',
      mud: 'Fango',
      magma: 'Magma',
      sandstorm: 'Tempesta di sabbia',
      eclipse: 'Eclissi',
      blight: 'Avvizzimento',
    },
    rxDo: {
      conduct: 'La corrente corre nell’acqua: ogni nemico inzuppato intorno viene colpito',
      flashFreeze: 'Il nemico inzuppato si congela di colpo',
      overgrow: 'Le radici corrono lungo l’acqua: più lunghe, e passano ai nemici inzuppati vicini',
      mud: 'Una pozza di fango sul terreno rallenta tutto ciò che c’è dentro',
      magma: 'Il magma sgorga dalla crepa e brucia il terreno',
      sandstorm: 'Il vento solleva la polvere: i nemici intorno sono accecati e lasciano in pace le mura',
      eclipse: 'La luce si spegne: i nemici intorno si fermano, accecati',
      blight: 'Un nemico maledetto e avvelenato passa il suo veleno quando muore',
    },
  },
};
