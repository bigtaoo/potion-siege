// The words of the screen a failed start shows (src/bootFail.ts), in every language. They sit in
// the main bundle on their own: when the game cannot start, the other languages' chunks (more.ts)
// may well not load either.

import type { Locale } from './index';

export interface BootFailText {
  title: string;
  body: string;
  retry: string;
}

export const BOOT_FAIL: Record<Locale, BootFailText> = {
  en: { title: "The game couldn't start", body: 'Something went wrong while loading. Check your connection and try again.', retry: 'Retry' },
  zh: { title: '游戏没能启动', body: '加载时出了问题。请检查网络连接，然后重试。', retry: '重试' },
  de: {
    title: 'Das Spiel konnte nicht starten',
    body: 'Beim Laden ist etwas schiefgegangen. Prüfe deine Verbindung und versuche es erneut.',
    retry: 'Erneut versuchen',
  },
  fr: {
    title: "Le jeu n'a pas pu démarrer",
    body: 'Un problème est survenu pendant le chargement. Vérifie ta connexion et réessaie.',
    retry: 'Réessayer',
  },
  es: { title: 'No se pudo iniciar el juego', body: 'Algo falló durante la carga. Revisa tu conexión e inténtalo de nuevo.', retry: 'Reintentar' },
  it: {
    title: 'Impossibile avviare il gioco',
    body: 'Qualcosa è andato storto durante il caricamento. Controlla la connessione e riprova.',
    retry: 'Riprova',
  },
  pt: { title: 'Não foi possível iniciar o jogo', body: 'Algo deu errado ao carregar. Verifique sua conexão e tente de novo.', retry: 'Tentar de novo' },
  pl: { title: 'Nie udało się uruchomić gry', body: 'Coś poszło nie tak podczas ładowania. Sprawdź połączenie i spróbuj ponownie.', retry: 'Spróbuj ponownie' },
  ru: { title: 'Не удалось запустить игру', body: 'При загрузке что-то пошло не так. Проверьте подключение и попробуйте снова.', retry: 'Повторить' },
  ja: { title: 'ゲームを起動できませんでした', body: '読み込み中に問題が発生しました。接続を確認して、もう一度お試しください。', retry: '再試行' },
  ko: { title: '게임을 시작하지 못했어요', body: '불러오는 중에 문제가 생겼어요. 연결을 확인하고 다시 시도해 주세요.', retry: '다시 시도' },
  vi: { title: 'Không thể khởi động trò chơi', body: 'Đã có lỗi khi tải. Hãy kiểm tra kết nối rồi thử lại.', retry: 'Thử lại' },
  tr: { title: 'Oyun başlatılamadı', body: 'Yüklenirken bir sorun oluştu. Bağlantını kontrol edip tekrar dene.', retry: 'Tekrar dene' },
  th: { title: 'เริ่มเกมไม่ได้', body: 'เกิดปัญหาระหว่างโหลด ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง', retry: 'ลองอีกครั้ง' },
  id: { title: 'Game gagal dimulai', body: 'Ada masalah saat memuat. Periksa koneksimu, lalu coba lagi.', retry: 'Coba lagi' },
};
