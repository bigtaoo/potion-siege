// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'Bloqueador de anuncios activo: sin recompensas por anuncios',
  tab: {
    elsewhere: 'El juego está abierto en otra pestaña y tu progreso se guarda allí.',
    playHere: 'Jugar aquí',
  },
  lang: { name: 'Español' },
  sound: { language: 'Idioma', settings: 'Ajustes', music: 'Música', sfx: 'Sonido', shake: 'Reducir temblor', haptics: 'Vibración', hints: 'Pistas', hintsEarly: 'Siempre activo en las primeras {n} batallas', on: 'SÍ', off: 'NO', privacy: 'Privacidad de anuncios', policy: 'Política de privacidad', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'Términos', imprint: 'Aviso legal' },
  rotate: 'Pon el móvil en vertical',
  privacy: {
    title: 'Estadísticas de juego',
    ask: '¿Podemos contar cómo juegas? El juego envía datos anónimos (oleada alcanzada, duración de las batallas, fusiones) con un ID aleatorio, para equilibrarlo. Sin nombre ni perfil publicitario. Puedes cambiarlo cuando quieras en Ajustes.',
    allow: 'Permitir',
    decline: 'No, gracias',
    setting: 'Compartir datos',
    id: 'ID de jugador: {id}',
    noId: 'Sin ID de jugador: este dispositivo no ha enviado nada.',
    idHelp: 'Para ver o borrar tus datos, envía este ID a support@gamestao.com.',
    copy: 'Copiar',
    copied: 'Copiado',
    copyFailed: 'Error al copiar',
  },
  update: {
    title: 'Actualización disponible',
    body: 'Hay una nueva versión del juego lista. La descarga tarda un momento y luego el juego se reinicia.',
    version: 'Versión {v}',
    now: 'Actualizar',
    later: 'Más tarde',
    downloading: 'Descargando…',
    wait: 'Mantén la app abierta. El juego se reinicia solo al terminar la descarga.',
    percent: '{n} %',
    restarting: 'Reiniciando…',
    failedTitle: 'Error en la descarga',
    failed: 'Revisa tu conexión e inténtalo de nuevo. Puedes seguir jugando con tu versión.',
    retry: 'Reintentar',
    close: 'Cerrar',
  },
};
