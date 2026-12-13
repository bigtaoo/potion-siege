// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'Pemblokir iklan aktif: hadiah dari iklan tidak tersedia',
  tab: {
    elsewhere: 'Game sedang terbuka di tab lain, dan progresmu disimpan di sana.',
    playHere: 'Main di sini',
  },
  lang: { name: 'Bahasa Indonesia' },
  sound: { language: 'Bahasa', settings: 'Pengaturan', music: 'Musik', sfx: 'Suara', shake: 'Kurangi getar layar', haptics: 'Getaran', hints: 'Petunjuk', hintsEarly: 'Selalu aktif di {n} pertempuran pertama', on: 'AKTIF', off: 'MATI', privacy: 'Pilihan privasi iklan', policy: 'Kebijakan privasi', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'Ketentuan', imprint: 'Info pengelola' },
  rotate: 'Putar ponsel ke posisi tegak',
  privacy: {
    title: 'Statistik permainan',
    ask: 'Bolehkah kami menghitung cara kamu bermain? Game mengirim data anonim (gelombang yang dicapai, durasi pertempuran, penggabungan) dengan ID acak, untuk menyeimbangkan game. Tanpa nama, tanpa profil iklan. Kamu bisa mengubahnya kapan saja di Pengaturan.',
    allow: 'Izinkan',
    decline: 'Tidak, terima kasih',
    setting: 'Bagikan data',
    id: 'ID pemain: {id}',
    noId: 'Tidak ada ID pemain: tidak ada yang dikirim dari perangkat ini.',
    idHelp: 'Untuk melihat atau menghapus datamu, kirim ID ini ke support@gamestao.com.',
    copy: 'Salin',
    copied: 'Disalin',
    copyFailed: 'Gagal menyalin',
  },
  update: {
    title: 'Pembaruan tersedia',
    body: 'Versi baru game sudah siap. Unduhannya sebentar, lalu game akan dimulai ulang.',
    version: 'Versi {v}',
    now: 'Perbarui',
    later: 'Nanti',
    downloading: 'Mengunduh…',
    wait: 'Biarkan aplikasi tetap terbuka. Game dimulai ulang sendiri setelah unduhan selesai.',
    percent: '{n}%',
    restarting: 'Memulai ulang…',
    failedTitle: 'Unduhan gagal',
    failed: 'Periksa koneksimu lalu coba lagi. Kamu tetap bisa main versi yang sekarang.',
    retry: 'Coba lagi',
    close: 'Tutup',
  },
};
