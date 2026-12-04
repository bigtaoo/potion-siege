// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: 'Presente de boas-vindas: um por dia de jogo, 7 no total',
    upgrade: 'Gaste cristais numa poção: ela bate mais forte',
    toBattle1: 'Tente a fase {n} com poções mais fortes!',
    toBattle: 'Rumo à fase {n}!',
    login: 'Entre todo dia: o dia 7 tem o grande prêmio',
    tasks: 'Complete tarefas diárias por cristais',
    workshop: 'Melhorias da oficina ajudam todas as poções',
    codex: 'Conquistas continuam dando cristais',
    shop: 'A loja dá um baú grátis todo dia',
    challenge: 'Desafio diário: regras especiais, prêmios maiores',
    skip: 'Pular',
    upgrade2: 'Melhore uma vez para ganhar uma nova habilidade',
    stars: 'Muro em 50%: 2 estrelas, em 80%: 3. Estrelas abrem baús',
    pickTip: 'A escolha recomendada combina melhor com suas poções',
    lineup: 'Uma poção nova: toque nela para colocá-la na equipe',
    chapterChest: 'Capítulo concluído: abra o baú',
    starChest: 'Suas estrelas encheram um baú: abra',
    endless: 'O modo infinito abriu: quantas ondas você aguenta?',
    hard: 'O modo difícil abriu: fases mais duras, mais estrelas',
    sieve: 'Peneira Mágica: mais cristais em cada batalha',
    castTip: 'Arraste o comandante até a multidão para mirar você mesmo',
    flyerTip: 'Fogo e raio acertam mais forte os voadores, e o vento a partir da fase 10',
    speedTip: 'Já venceu aqui: toque em ×1 para ir a 1,5×',
  },
  tutorial: {
    step: 'Tutorial {n}/{total}',
    skip: 'Pular',
    skipSure: 'Certeza? Toque de novo',
    summon: 'Toque em Invocar para preparar uma poção',
    merge: 'Duas poções iguais! Arraste uma sobre a outra para fundi-las numa mais forte',
    more: 'Ainda sem par: toque em Invocar para mais uma poção',
    upgrade: 'Ouro suficiente para melhorar: toque em Melhorar para aprender uma habilidade',
    pick: 'Escolha uma das três cartas de habilidade. Ela vale a batalha inteira, e escolher a mesma de novo sobe o nível dela',
  },
};
