// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'Reklam engelleyici açık: reklam ödülleri kapalı',
  tab: {
    elsewhere: 'Oyun başka bir sekmede açık, ilerlemen orada kaydediliyor.',
    playHere: 'Burada oyna',
  },
  lang: { name: 'Türkçe' },
  sound: { language: 'Dil', settings: 'Ayarlar', music: 'Müzik', sfx: 'Ses', shake: 'Sarsıntıyı azalt', haptics: 'Titreşim', hints: 'İpuçları', hintsEarly: 'İlk {n} savaşta hep açık', on: 'AÇIK', off: 'KAPALI', privacy: 'Reklam gizliliği seçenekleri', policy: 'Gizlilik politikası', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'Koşullar', imprint: 'Künye' },
  rotate: 'Telefonu dik tutun',
  privacy: {
    title: 'Oyun istatistikleri',
    ask: 'Nasıl oynadığını sayabilir miyiz? Oyun, dengeyi ayarlamak için anonim oyun verilerini (ulaşılan dalga, savaş süresi, birleştirmeler) rastgele bir kimlikle gönderir. İsim yok, reklam profili yok. Bunu Ayarlar’dan istediğin zaman değiştirebilirsin.',
    allow: 'İzin ver',
    decline: 'Hayır, teşekkürler',
    setting: 'Verileri paylaş',
    id: 'Oyuncu kimliği: {id}',
    noId: 'Oyuncu kimliği yok: bu cihazdan hiçbir şey gönderilmedi.',
    idHelp: 'Verilerini görmek veya sildirmek için bu kimliği support@gamestao.com adresine gönder.',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    copyFailed: 'Kopyalanamadı',
  },
  update: {
    title: 'Güncelleme var',
    body: 'Oyunun yeni sürümü hazır. İndirme kısa sürer, ardından oyun yeniden başlar.',
    version: 'Sürüm {v}',
    now: 'Güncelle',
    later: 'Sonra',
    downloading: 'İndiriliyor…',
    wait: 'Uygulamayı açık tut. İndirme bitince oyun kendiliğinden yeniden başlar.',
    percent: '%{n}',
    restarting: 'Yeniden başlatılıyor…',
    failedTitle: 'İndirme başarısız',
    failed: 'Bağlantını kontrol edip tekrar dene. Mevcut sürümle oynamaya devam edebilirsin.',
    retry: 'Tekrar dene',
    close: 'Kapat',
  },
};
