// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: 'Hadiah sambutan: satu tiap hari kamu main, total 7',
    upgrade: 'Pakai kristal untuk ramuan: serangannya lebih kuat',
    toBattle1: 'Coba tahap {n} dengan ramuan yang lebih kuat!',
    toBattle: 'Lanjut ke tahap {n}!',
    login: 'Masuk setiap hari: hari ke-7 ada hadiah besar',
    tasks: 'Selesaikan tugas harian untuk kristal',
    workshop: 'Peningkatan bengkel membantu semua ramuan',
    codex: 'Pencapaian terus memberi kristal',
    shop: 'Toko memberi peti gratis setiap hari',
    challenge: 'Tantangan harian: aturan khusus, hadiah lebih besar',
    skip: 'Lewati',
    upgrade2: 'Perkuat sekali untuk kemampuan baru',
    stars: 'Tembok 50%: 2 bintang, 80%: 3 bintang. Bintang membuka peti',
    pickTip: 'Pilihan yang disarankan paling cocok dengan ramuanmu',
    lineup: 'Ramuan baru: ketuk untuk memasukkannya ke tim',
    chapterChest: 'Bab selesai: buka petinya',
    starChest: 'Bintangmu mengisi sebuah peti: buka',
    endless: 'Mode tanpa akhir terbuka: berapa gelombang yang bisa kamu tahan?',
    hard: 'Mode sulit terbuka: tahap lebih berat, lebih banyak bintang',
    sieve: 'Ayakan Kristal: lebih banyak kristal tiap pertempuran',
    castTip: 'Seret komandan ke kerumunan untuk membidik sendiri',
    flyerTip: 'Api dan petir paling kuat melawan musuh terbang, dan angin mulai level 10',
    speedTip: 'Pernah menang di sini: ketuk ×1 untuk kecepatan 1,5×',
  },
  tutorial: {
    step: 'Panduan {n}/{total}',
    skip: 'Lewati',
    skipSure: 'Yakin? Ketuk lagi',
    summon: 'Ketuk Panggil untuk meracik ramuan',
    merge: 'Dua ramuan yang sama! Seret satu ke yang lain untuk menggabungkannya jadi ramuan yang lebih kuat',
    more: 'Belum ada pasangan: ketuk Panggil untuk satu ramuan lagi',
    upgrade: 'Emas cukup untuk memperkuat: ketuk Perkuat untuk mempelajari skill',
    pick: 'Pilih satu dari tiga kartu skill. Berlaku sepanjang pertempuran, dan memilih skill yang sama lagi akan menaikkan levelnya',
  },
};
