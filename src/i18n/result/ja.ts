// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: '勝利！',
  lost: '城壁が破られた',
  stats: 'ウェーブ {wave}   撃破 {kills}   時間 {time}',
  revive: '復活：城壁全回復',
  reward: '+{n}',
  earned: '獲得',
  firstClear: 'ステージクリア！次のステージが開いた',
  unlockHero: '{name}を解放！',
  doubled: '×2',
  doublesLeft: '今日はあと {n}/{total} 回',
  mvp: 'MVP',
  tips: '強くなるには',
  tip: {
    potions: { name: 'ポーションを育てる', desc: 'レベルごとにダメージアップ' },
    workshop: { name: '工房', desc: '厚い城壁、多めの初期ゴールド' },
    stage: { name: 'ステージを変える', desc: '簡単なステージでクリスタル集め' },
    now: 'まずこれ',
  },
  continue: '続ける',
  feedback: { ask: 'ポーションシージ、楽しんでる？', note: '何か伝えたいことは？（任意）', send: '送信', thanks: 'ありがとう！', skip: 'また今度' },
  nextStage: '次のステージ',
  back: 'ホーム',
};
