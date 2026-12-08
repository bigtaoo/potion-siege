// The story's words in Japanese. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: 'わしは城の錬金術師メリック。命の霊薬を一滴こぼしたら、薬瓶たちが目を覚ましたのじゃ！',
      b: '時計塔の歯車王は、世界じゅうを自分の拍子だけで動かそうとしておる。',
      c: 'ゼンマイ軍団は一波では終わらんぞ。召喚して、合成して、城壁を守り抜け！',
      sign: '——メリック',
    },
    card: {
      foes: '新たな敵',
      skip: 'タップでスキップ',
      line: {
        outskirts: 'ブリキ兵が工場の門から次々とあふれ出す。',
        snowfield: '雪原では、時計塔が歩くことを覚えた。',
        railyard: 'ここでは列車も軍団も、時間ぴったりにやって来る。',
        foundry: '軍団が鍛えられる場所。金床に注意：跳んでくる。',
        clocktower: '歯車王の時計塔。その拍子を打ち砕け！',
      },
    },
    boss: {
      boss: '全速前進！城壁なんぞ踏みつぶしてやる。',
      clock: 'チクタク、チクタク。お前たちの時間は終わりだ。',
      tripod: 'ガラスの鐘の中なら、何も届かん。',
      anvil: 'ハンマーと金床、その間にお前たちだ！',
      gear: '万物はわが拍子で回るのだ！',
    },
    trait: {
      grunt: '群れで行進：一体は弱いが、数が増えると危険',
      runner: '素早い：群れの先頭に飛び出すが、もろい',
      brute: 'タフ：遅いが打たれ強く、城壁を強く叩く',
      boss: '蒸気と装甲：小細工なし、HPが多く城壁への一撃が重い',
    },
  },
};
