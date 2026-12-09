// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: 'Tonik Ombak', stone: 'Tonik Batu', umbra: 'Tonik Bayangan' },
  role: { tide: 'Ombak · membasahi', stone: 'Gempa · pingsan', umbra: 'Kutukan · eksekusi' },
  temper: {
    tide: 'Usil: bergelembung, terkikik, dan menyipratkan air padamu',
    stone: 'Keras kepala: alis turun, anggukan lambat, lebih suka duduk',
    umbra: 'Dingin: berkedip muncul dan hilang, lirikan sekilas, seringai pelan',
  },
  skill: {
    tideDamage: { name: 'Air Pasang', desc: 'Tonik Ombak +40% kerusakan' },
    tideReach: { name: 'Alun', desc: 'Ombak 15% lebih lebar' },
    tideSurge: { name: 'Gelora', desc: 'Setiap ombak ke-4 dua kali lebih besar' },
    tideRiptide: { name: 'Arus Balik', desc: 'Musuh basah membasahi semua di dekatnya saat mati' },
    tideStorm: { name: 'Badai Pasang', desc: 'Sengatan mengabaikan cooldown dan menjangkau 12 musuh' },
    stoneDamage: { name: 'Batuan Dasar', desc: 'Tonik Batu +40% kerusakan' },
    stoneReach: { name: 'Gempa Luas', desc: 'Gempa 15% lebih lebar' },
    stoneTremor: { name: 'Getaran', desc: 'Gempa juga membuat bos pingsan 0,2d (sekali tiap 4d)' },
    stoneShatter: { name: 'Remuk', desc: 'Gempa memecahkan perisai kura-kura; elit menerima 50% lebih banyak' },
    stoneVolcano: { name: 'Gunung Api', desc: 'Kubangan magma 50% lebih lebar dan bertahan dua kali lebih lama' },
    umbraDamage: { name: 'Senja', desc: 'Tonik Bayangan +40% kerusakan' },
    umbraHex: { name: 'Kutukan Dalam', desc: 'Musuh terkutuk menerima 4% lebih banyak kerusakan' },
    umbraReap: { name: 'Tuai', desc: 'Mengeksekusi musuh pada nyawa 3% lebih tinggi' },
    umbraNight: { name: 'Malam Tiba', desc: 'Eksekusi mengutuk semua yang ada di dekatnya' },
    umbraTwilight: { name: 'Remang', desc: 'Gerhana menghentikan bos 1d; sinar menembus musuh terkutuk dengan kekuatan penuh' },
  },
  perk: {
    tidePlus: 'Basah memperlambat 5% lebih banyak',
    stonePlus: 'Pingsan 0,1d lebih lama',
    umbraPlus: 'Tonik Bayangan +15% kerusakan',
  },
  talent: {
    tide: {
      a: { name: 'Ombak Jauh', desc: 'Ombak 25% lebih lebar' },
      b: { name: 'Basah Lama', desc: 'Basah bertahan 2d lebih lama' },
      c: { name: 'Air Surut', desc: 'Ombak yang mengenai 5 musuh atau lebih memulihkan tembok sedikit' },
      d: { name: 'Arus Bawah', desc: 'Musuh basah terseret mundur selangkah' },
    },
    stone: {
      a: { name: 'Gempa Susulan', desc: 'Tanah bergetar lagi 0,5d kemudian, dengan 40%' },
      b: { name: 'Patahan', desc: 'Pingsan 0,2d lebih lama' },
      c: { name: 'Benteng', desc: 'Mengguncang musuh di tembok memulihkan tembok sedikit' },
      d: { name: 'Batu Menggelinding', desc: 'Tiap lemparan ke-5 adalah batu besar yang menggelinding di jalan' },
    },
    umbra: {
      a: { name: 'Panen', desc: 'Mengeksekusi musuh pada nyawa 4% lebih tinggi' },
      b: { name: 'Kutukan Panjang', desc: 'Kutukan bertahan 3d lebih lama' },
      c: { name: 'Penuai Malam', desc: 'Tiap eksekusi mengisi komandan 1' },
      d: { name: 'Bayangan Terbelah', desc: 'Tiap lemparan ke-6 mengenai 3 sasaran' },
    },
  },
  codex: {
    rx: {
      conduct: 'Sengatan',
      flashFreeze: 'Beku Kilat',
      overgrow: 'Tumbuh Liar',
      mud: 'Lumpur',
      magma: 'Magma',
      sandstorm: 'Badai Pasir',
      eclipse: 'Gerhana',
      blight: 'Layu',
    },
    rxDo: {
      conduct: 'Arus listrik mengalir lewat air: setiap musuh basah di sekitar tersambar',
      flashFreeze: 'Musuh basah membeku keras',
      overgrow: 'Akar menjalar di sepanjang air: akar lebih panjang, menular ke musuh basah di dekatnya',
      mud: 'Kubangan lumpur di tanah memperlambat semua yang ada di dalamnya',
      magma: 'Magma menyembur dari retakan dan membakar tanah',
      sandstorm: 'Angin menerbangkan debu: musuh di sekitar buta dan membiarkan tembok',
      eclipse: 'Cahaya padam: musuh di sekitar berhenti, buta',
      blight: 'Musuh terkutuk yang keracunan menularkan racunnya saat mati',
    },
  },
};
