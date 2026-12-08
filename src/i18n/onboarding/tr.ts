// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: 'Hoş geldin hediyesi: oynadığın her gün bir tane, toplam 7',
    upgrade: 'Kristalleri bir iksire harca: daha sert vurur',
    toBattle1: "Güçlenen iksirlerinle aşama {n}'i dene!",
    toBattle: "Aşama {n}'e devam!",
    login: 'Her gün uğra: 7. gün büyük ödül var',
    tasks: 'Kristal için günlük görevleri tamamla',
    workshop: 'Atölye geliştirmeleri her iksire yarar',
    codex: 'Başarımlar kristal vermeye devam eder',
    shop: 'Dükkân her gün bedava bir sandık verir',
    challenge: 'Günlük meydan okuma: özel kurallar, daha büyük ödül',
    skip: 'Geç',
    upgrade2: 'Bir kez güçlendir, yeni bir yetenek seç',
    stars: "Sur %50'de: 2 yıldız, %80'de: 3 yıldız. Yıldızlar sandık açar",
    pickTip: 'Önerilen seçim iksirlerine en iyi uyan',
    lineup: "Yeni iksir: kadroya almak için dokun",
    chapterChest: "Bölüm bitti: sandığını aç",
    starChest: "Yıldızların bir sandığı doldurdu: aç",
    endless: "Sonsuz mod açıldı: kaç dalga dayanırsın?",
    hard: "Zor mod açıldı: daha sert bölümler, daha çok yıldız",
    sieve: 'Kristal Eleği: her savaşta daha çok kristal',
    castTip: "Büyüyü kendin nişanlamak için komutanı kalabalığa sürükle",
    flyerTip: 'Ateş ve şimşek uçanlara en çok vurur, 10. bölümden itibaren rüzgâr da',
    speedTip: "Hızlandırmak için ×1'e dokun: ×2, sonra ×3",
  },
  tutorial: {
    step: 'Eğitim {n}/{total}',
    skip: 'Geç',
    skipSure: 'Emin misin? Tekrar dokun',
    summon: 'Bir iksir yapmak için Çağır düğmesine dokun',
    merge: 'İki aynı iksir! Daha güçlü bir iksir için birini diğerinin üstüne sürükle',
    more: 'Henüz eş yok: bir iksir daha için Çağır düğmesine dokun',
    upgrade: 'Güçlendirmeye yetecek altın var: Güçlendir düğmesine dokun ve bir yetenek öğren',
    pick: 'Üç yetenek kartından birini seç. Tüm savaş boyunca sürer; aynı yeteneği yine seçersen seviyesi artar',
  },
};
