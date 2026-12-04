// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: 'Zafer!',
  lost: 'Sur yıkıldı',
  stats: 'Dalga {wave}   Öldürme {kills}   Süre {time}',
  revive: 'Diril: duvar tam',
  reward: '+{n}',
  earned: 'Kazanılan',
  firstClear: 'Aşama geçildi! Sıradaki açıldı',
  unlockHero: '{name} açıldı!',
  doubled: '×2',
  doublesLeft: 'Bugün {n}/{total} kaldı',
  mvp: 'MVP',
  tips: 'Nasıl güçlenirsin?',
  tip: {
    potions: { name: 'İksirleri geliştir', desc: 'Her seviye hasar katar' },
    workshop: { name: 'Atölye', desc: 'Daha kalın sur, daha çok başlangıç altını' },
    stage: { name: 'Aşama değiştir', desc: 'Daha kolay bir aşamada kristal topla' },
    now: 'Önce bu',
  },
  continue: 'Devam',
  feedback: { ask: 'Potion Siege hoşuna gidiyor mu?', note: 'Bize söylemek istediğin bir şey var mı? (isteğe bağlı)', send: 'Gönder', thanks: 'Teşekkürler!', skip: 'Şimdi değil' },
  nextStage: 'Sonraki Aşama',
  back: 'Geri',
};
