// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: 'Tônico de Maré', stone: 'Tônico de Pedra', umbra: 'Tônico de Sombra' },
  role: { tide: 'Onda · encharca', stone: 'Tremor · atordoa', umbra: 'Maldição · executa' },
  temper: {
    tide: 'Brincalhão: faz bolhas, dá risadinhas e joga água em você',
    stone: 'Teimoso: sobrancelhas baixas, um aceno lento, prefere ficar sentado',
    umbra: 'Distante: pisca entrando e saindo, olhar de lado, um sorriso lento',
  },
  skill: {
    tideDamage: { name: 'Maré Cheia', desc: 'Tônicos de Maré +40% de dano' },
    tideReach: { name: 'Ondulação', desc: 'Ondas 15% mais largas' },
    tideSurge: { name: 'Vagalhão', desc: 'Toda 4ª onda é duas vezes maior' },
    tideRiptide: { name: 'Correnteza', desc: 'Inimigos encharcados encharcam tudo por perto ao morrer' },
    tideStorm: { name: 'Maré de Tempestade', desc: 'Descarga ignora o tempo de recarga e atinge 12 inimigos' },
    stoneDamage: { name: 'Rocha Mãe', desc: 'Tônicos de Pedra +40% de dano' },
    stoneReach: { name: 'Tremor Largo', desc: 'Tremores 15% mais largos' },
    stoneTremor: { name: 'Abalo', desc: 'Tremores também atordoam chefes, por 0,2s (uma vez a cada 4s)' },
    stoneShatter: { name: 'Estilhaço', desc: 'Um tremor quebra os escudos das tartarugas; elites recebem 50% mais' },
    stoneVolcano: { name: 'Vulcão', desc: 'Poças de magma 50% mais largas e duram o dobro' },
    umbraDamage: { name: 'Ocaso', desc: 'Tônicos de Sombra +40% de dano' },
    umbraHex: { name: 'Maldição Profunda', desc: 'Inimigos amaldiçoados recebem 4% mais dano' },
    umbraReap: { name: 'Ceifa', desc: 'Executa 3% a mais da vida de um inimigo' },
    umbraNight: { name: 'Anoitecer', desc: 'Uma execução amaldiçoa tudo por perto' },
    umbraTwilight: { name: 'Crepúsculo', desc: 'O eclipse para chefes por 1s; feixes atravessam amaldiçoados com força total' },
  },
  perk: {
    tidePlus: 'O encharcamento desacelera 5% mais',
    stonePlus: 'Atordoamentos duram 0,1s mais',
    umbraPlus: 'Tônicos de Sombra +15% de dano',
  },
  talent: {
    tide: {
      a: { name: 'Onda Distante', desc: 'Ondas 25% mais largas' },
      b: { name: 'Longo Encharque', desc: 'O encharcamento dura 2s mais' },
      c: { name: 'Maré Baixa', desc: 'Uma onda que atinge 5 ou mais inimigos conserta um pouco a muralha' },
      d: { name: 'Ressaca', desc: 'Inimigos encharcados são arrastados um passo para trás' },
    },
    stone: {
      a: { name: 'Réplica', desc: 'O chão treme de novo 0,5s depois, a 40%' },
      b: { name: 'Falha', desc: 'Atordoamentos duram 0,2s mais' },
      c: { name: 'Baluarte', desc: 'Sacudir um inimigo na muralha conserta um pouco a muralha' },
      d: { name: 'Pedra Rolante', desc: 'Todo 5º arremesso é um pedregulho rolando pela estrada' },
    },
    umbra: {
      a: { name: 'Colheita', desc: 'Executa 4% a mais da vida de um inimigo' },
      b: { name: 'Maldição Longa', desc: 'A maldição dura 3s mais' },
      c: { name: 'Ceifador Noturno', desc: 'Cada execução carrega o comandante em 1' },
      d: { name: 'Sombra Partida', desc: 'Todo 6º arremesso atinge 3 alvos' },
    },
  },
  codex: {
    rx: {
      conduct: 'Descarga',
      flashFreeze: 'Congelamento súbito',
      overgrow: 'Proliferação',
      mud: 'Lama',
      magma: 'Magma',
      sandstorm: 'Tempestade de areia',
      eclipse: 'Eclipse',
      blight: 'Murchamento',
    },
    rxDo: {
      conduct: 'A corrente percorre a água: todo inimigo encharcado ao redor é atingido',
      flashFreeze: 'O inimigo encharcado congela por completo',
      overgrow: 'Raízes correm pela água: mais longas, e passam para inimigos encharcados por perto',
      mud: 'Uma poça de lama no chão desacelera tudo que estiver nela',
      magma: 'O magma jorra da fenda e queima o chão',
      sandstorm: 'O vento levanta poeira: inimigos ao redor ficam cegos e deixam a muralha em paz',
      eclipse: 'A luz se apaga: inimigos ao redor param, cegos',
      blight: 'Um inimigo amaldiçoado e envenenado passa seu veneno ao morrer',
    },
  },
};
