// The words of the note a chunk that did not load shows (view/netNote.ts), in every language. They
// sit in the main bundle on their own, as the failure note cannot wait for a chunk of words.

import type { Locale } from './index';

export interface NetNoteText {
  /** Offline, or the fetch failed some other way: try again later. */
  slow: string;
  /** Online, yet a part of the game was not there: a new version went up; a tap loads it. */
  fresh: string;
}

export const NET_NOTE: Record<Locale, NetNoteText> = {
  en: { slow: 'Poor connection: that did not load. Try again in a moment.', fresh: 'The game was updated. Tap here to reload.' },
  zh: { slow: '网络不佳，没能加载。请稍后再试。', fresh: '游戏已更新。点这里重新加载。' },
  de: { slow: 'Schlechte Verbindung: Das hat nicht geladen. Versuche es gleich noch mal.', fresh: 'Das Spiel wurde aktualisiert. Hier tippen zum Neuladen.' },
  fr: { slow: 'Connexion faible : le chargement a échoué. Réessaie dans un instant.', fresh: 'Le jeu a été mis à jour. Touche ici pour recharger.' },
  es: { slow: 'Conexión débil: no se pudo cargar. Inténtalo de nuevo en un momento.', fresh: 'El juego se actualizó. Toca aquí para recargar.' },
  it: { slow: 'Connessione debole: caricamento non riuscito. Riprova tra poco.', fresh: 'Il gioco è stato aggiornato. Tocca qui per ricaricare.' },
  pt: { slow: 'Conexão fraca: não carregou. Tente de novo daqui a pouco.', fresh: 'O jogo foi atualizado. Toque aqui para recarregar.' },
  pl: { slow: 'Słabe połączenie: nie udało się wczytać. Spróbuj za chwilę.', fresh: 'Gra została zaktualizowana. Dotknij tutaj, aby wczytać ponownie.' },
  ru: { slow: 'Плохое соединение: не загрузилось. Попробуйте чуть позже.', fresh: 'Игра обновилась. Нажмите здесь, чтобы перезагрузить.' },
  ja: { slow: '通信が不安定で読み込めませんでした。少ししてからもう一度お試しください。', fresh: 'ゲームが更新されました。ここをタップして再読み込み。' },
  ko: { slow: '연결이 불안정해 불러오지 못했어요. 잠시 후 다시 시도해 주세요.', fresh: '게임이 업데이트되었어요. 여기를 눌러 다시 불러오세요.' },
  vi: { slow: 'Kết nối yếu: không tải được. Hãy thử lại sau giây lát.', fresh: 'Trò chơi đã được cập nhật. Chạm vào đây để tải lại.' },
  tr: { slow: 'Bağlantı zayıf: yüklenemedi. Birazdan tekrar dene.', fresh: 'Oyun güncellendi. Yeniden yüklemek için buraya dokun.' },
  th: { slow: 'สัญญาณไม่ดี โหลดไม่สำเร็จ ลองใหม่อีกครั้งในอีกสักครู่', fresh: 'เกมอัปเดตแล้ว แตะที่นี่เพื่อโหลดใหม่' },
  id: { slow: 'Koneksi lemah: gagal dimuat. Coba lagi sebentar lagi.', fresh: 'Game telah diperbarui. Ketuk di sini untuk memuat ulang.' },
};
