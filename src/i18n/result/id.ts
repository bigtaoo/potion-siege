// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: 'Menang!',
  lost: 'Tembok telah runtuh',
  stats: 'Gelombang {wave}   Tumbang {kills}   Waktu {time}',
  revive: 'Bangkit: tembok penuh',
  reward: '+{n}',
  earned: 'Didapat',
  firstClear: 'Tahap tamat! Tahap berikutnya terbuka',
  unlockHero: '{name} terbuka!',
  doubled: '×2',
  doublesLeft: 'Sisa {n}/{total} hari ini',
  mvp: 'MVP',
  tips: 'Cara jadi lebih kuat',
  tip: {
    potions: { name: 'Naikkan level ramuan', desc: 'Tiap level menambah kerusakan' },
    workshop: { name: 'Bengkel', desc: 'Tembok lebih tebal, emas awal lebih banyak' },
    stage: { name: 'Ganti tahap', desc: 'Kumpulkan kristal di tahap yang lebih mudah' },
    now: 'Coba ini',
  },
  continue: 'Lanjut',
  feedback: { ask: 'Suka Potion Siege sejauh ini?', note: 'Ada yang mau disampaikan? (opsional)', send: 'Kirim', thanks: 'Terima kasih!', skip: 'Nanti saja' },
  nextStage: 'Tahap Berikut',
  back: 'Beranda',
};
