// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'Bloqueador de anúncios ativo: sem recompensas por anúncio',
  tab: {
    elsewhere: 'O jogo está aberto em outra aba, e seu progresso é salvo lá.',
    playHere: 'Jogar aqui',
  },
  lang: { name: 'Português' },
  sound: { language: 'Idioma', settings: 'Ajustes', music: 'Música', sfx: 'Som', shake: 'Reduzir tremor', haptics: 'Vibração', hints: 'Dicas', hintsEarly: 'Sempre ativo nas primeiras {n} batalhas', on: 'LIG', off: 'DESL', privacy: 'Privacidade de anúncios', policy: 'Política de privacidade', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'Termos', imprint: 'Informações legais' },
  rotate: 'Vire o celular na vertical',
  privacy: {
    title: 'Estatísticas de jogo',
    ask: 'Podemos contar como você joga? O jogo envia dados anônimos (onda alcançada, duração das batalhas, fusões) com um ID aleatório, para equilibrá-lo. Sem nome, sem perfil de anúncios. Você pode mudar isso a qualquer momento nas Configurações.',
    allow: 'Permitir',
    decline: 'Não, obrigado',
    setting: 'Compartilhar dados',
    id: 'ID do jogador: {id}',
    noId: 'Sem ID de jogador: nada foi enviado deste aparelho.',
    idHelp: 'Para ver ou apagar seus dados, envie este ID para support@gamestao.com.',
    copy: 'Copiar',
    copied: 'Copiado',
    copyFailed: 'Falha ao copiar',
  },
  update: {
    title: 'Atualização disponível',
    body: 'Uma nova versão do jogo está pronta. O download leva um momento e depois o jogo reinicia.',
    version: 'Versão {v}',
    now: 'Atualizar',
    later: 'Depois',
    downloading: 'Baixando…',
    wait: 'Mantenha o app aberto. O jogo reinicia sozinho quando o download terminar.',
    percent: '{n}%',
    restarting: 'Reiniciando…',
    failedTitle: 'Falha no download',
    failed: 'Verifique sua conexão e tente de novo. Você pode continuar jogando a sua versão.',
    retry: 'Tentar de novo',
    close: 'Fechar',
  },
};
