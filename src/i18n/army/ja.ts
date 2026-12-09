// The army's words in Japanese. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'ドリルモグラ',
    shield: '盾ガメ',
    mortar: '竹馬迫撃砲',
    egg: '真鍮のタマゴ',
    mite: '歯車ダニ',
    beacon: 'ぜんまい灯台',
  },
  codex: {
    trait: {
      mole: '掘る：道の30%〜75%は地中にいて攻撃が届かない。減速中は掘れない',
      shield: 'リベット盾：先に攻撃を受け止める。毒・炎上・雷・光は盾を回り込む',
      mortar: '4秒ごとに遠くから城壁を砲撃。風で台から落とせる',
      egg: '割れると歯車ダニ2匹になる',
      mite: '真鍮のタマゴから生まれた：小さくて速い',
      beacon: '8秒ごとに周りの軍勢のぜんまいを巻き、10秒ごとに兵を2体送り出す',
    },
    tag: { mole: '掘る', shield: '盾', mortar: '砲撃', egg: '孵化', mite: '群れ' },
    counter: {
      egg: '炎で歯車ダニを一掃',
    },
  },
  goal: {
    hold: '耐え抜け',
    escort: '護衛',
    beacon: '灯台を壊せ',
    holdDo: '{time}耐え抜け',
    escortDo: '補給車を城壁まで送り届けろ',
    beaconDo: 'ぜんまい灯台を壊せ',
    cart: '補給車',
    cartLost: '補給車が壊された',
  },
};

// S18's potions' words ride in the same chunk.
export { kinds2 } from '../kinds2/ja';
