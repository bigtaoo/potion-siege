// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: '広告ブロッカーが有効：広告報酬は使えません',
  tab: {
    elsewhere: 'ゲームは別のタブで開いています。進行状況はそちらに保存されます。',
    playHere: 'ここでプレイ',
  },
  lang: { name: '日本語' },
  sound: { language: '言語', settings: '設定', music: '音楽', sfx: '効果音', shake: '揺れを減らす', haptics: '振動', hints: 'ヒント', hintsEarly: '最初の{n}戦は常にオン', on: 'オン', off: 'オフ', privacy: '広告のプライバシー設定', policy: 'プライバシーポリシー', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: '利用規約', imprint: '運営者情報' },
  rotate: 'スマホを縦向きにしてください',
  privacy: {
    title: 'プレイ統計',
    ask: 'プレイ状況を集計してもよいですか？ゲームバランス調整のため、匿名のプレイデータ（到達ウェーブ、バトル時間、合成回数）をランダムなIDとともに送信します。名前や広告用プロフィールは含みません。設定でいつでも変更できます。',
    allow: '許可する',
    decline: '許可しない',
    setting: '統計を送信',
    id: 'プレイヤーID：{id}',
    noId: 'プレイヤーIDなし：この端末からは何も送信されていません。',
    idHelp: 'データの確認・削除は、このIDを support@gamestao.com までお送りください。',
    copy: 'コピー',
    copied: 'コピー済み',
    copyFailed: 'コピー失敗',
  },
  update: {
    title: 'アップデートがあります',
    body: 'ゲームの新しいバージョンの準備ができました。ダウンロードはすぐに終わり、その後ゲームが再起動します。',
    version: 'バージョン {v}',
    now: 'アップデート',
    later: 'あとで',
    downloading: 'ダウンロード中…',
    wait: 'アプリを開いたままにしてください。ダウンロードが終わるとゲームが自動で再起動します。',
    percent: '{n}%',
    restarting: '再起動中…',
    failedTitle: 'ダウンロードに失敗しました',
    failed: '接続を確認してもう一度お試しください。今のバージョンのまま遊ぶこともできます。',
    retry: '再試行',
    close: '閉じる',
  },
};
