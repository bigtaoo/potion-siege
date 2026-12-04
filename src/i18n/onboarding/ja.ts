// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: 'ウェルカムギフト：遊んだ日ごとに1つ、全7つ',
    upgrade: 'クリスタルでポーションを強化：ダメージアップ',
    toBattle1: '強くなったポーションでステージ {n} に挑戦！',
    toBattle: 'ステージ {n} へ！',
    login: '毎日ログイン：7日目に大きな報酬',
    tasks: 'デイリー任務を達成してクリスタルを獲得',
    workshop: '工房の強化はすべてのポーションに効きます',
    codex: '実績はずっとクリスタルをくれます',
    shop: 'ショップでは毎日無料の宝箱がもらえます',
    challenge: 'デイリーチャレンジ：特別ルールで報酬アップ',
    skip: 'スキップ',
    upgrade2: '強化すると新しいスキルを1つ選べます',
    stars: '城壁50%で星2つ、80%で星3つ。星で宝箱が開きます',
    pickTip: 'おすすめは今のポーションに一番合う選択です',
    lineup: '新しいポーション：タップして編成に入れよう',
    chapterChest: '章クリア：宝箱を開けよう',
    starChest: '星で宝箱がいっぱいに：開けよう',
    endless: 'エンドレスモード解放：何ウェーブ守れる？',
    hard: 'ハードモード解放：手強いステージ、もっと星を',
    sieve: 'クリスタルふるい：毎バトルのクリスタルが増える',
    castTip: '司令官を敵の群れへドラッグして自分で狙おう',
    flyerTip: '飛行敵には火・雷がよく効く。ステージ10からは風も',
    speedTip: 'クリア済み：×1 をタップで1.5倍速',
  },
  tutorial: {
    step: 'チュートリアル {n}/{total}',
    skip: 'スキップ',
    skipSure: '本当に？もう一度タップ',
    summon: '「召喚」をタップしてポーションを作ろう',
    merge: '同じポーションが2つ！片方をもう片方に重ねて、より強いポーションに合成しよう',
    more: 'まだ同じペアがないよ：もう一度「召喚」をタップしよう',
    upgrade: 'ゴールドがたまった：「強化」をタップしてスキルを覚えよう',
    pick: 'スキルカードを3枚から1枚選ぼう。効果はバトル中ずっと続き、同じスキルをまた選ぶとレベルアップ',
  },
};
