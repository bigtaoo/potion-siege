// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: '潮ポーション', stone: '岩ポーション', umbra: '影ポーション' },
  role: { tide: '波・ずぶ濡れ', stone: '震動・スタン', umbra: '呪い・処刑' },
  temper: {
    tide: 'いたずら好き：ぶくぶく泡を立て、くすくす笑って、きみに水をはじく',
    stone: 'がんこ：眉を下げて、ゆっくりうなずく。座っていたい派',
    umbra: 'そっけない：ちらちら出たり消えたり、横目でゆっくりニヤリ',
  },
  skill: {
    tideDamage: { name: '満潮', desc: '潮ポーションのダメージ +40%' },
    tideReach: { name: 'うねり', desc: '波の幅 +15%' },
    tideSurge: { name: '大波', desc: '4回に1回の波が2倍の大きさに' },
    tideRiptide: { name: '離岸流', desc: '濡れた敵は倒れたとき、近くのすべてを濡らす' },
    tideStorm: { name: '高潮', desc: '通電はクールダウンを無視し、12体に届く' },
    stoneDamage: { name: '岩盤', desc: '岩ポーションのダメージ +40%' },
    stoneReach: { name: '広域震動', desc: '震動の幅 +15%' },
    stoneTremor: { name: '地鳴り', desc: '震動がボスにも0.2秒スタン（4秒に1回）' },
    stoneShatter: { name: '粉砕', desc: '震動で盾ガメの盾が砕ける。エリートへのダメージ +50%' },
    stoneVolcano: { name: '火山', desc: 'マグマだまりの幅 +50%、持続時間2倍' },
    umbraDamage: { name: '黄昏', desc: '影ポーションのダメージ +40%' },
    umbraHex: { name: '深き呪い', desc: '呪われた敵の被ダメージ +4%' },
    umbraReap: { name: '刈り取り', desc: '処刑ラインが敵のHPの3%分上がる' },
    umbraNight: { name: '夜の帳', desc: '処刑すると、近くのすべてを呪う' },
    umbraTwilight: { name: '薄暮', desc: '日食がボスを1秒止める。ビームは呪われた敵を全威力で貫通' },
  },
  perk: {
    tidePlus: '濡れの減速 +5%',
    stonePlus: 'スタン時間 +0.1秒',
    umbraPlus: '影ポーションのダメージ +15%',
  },
  talent: {
    tide: {
      a: { name: '遠浪', desc: '波の幅 +25%' },
      b: { name: '長い湿り', desc: '濡れ時間 +2秒' },
      c: { name: '引き潮', desc: '5体以上に当たった波は城壁を少し回復' },
      d: { name: '底流', desc: '濡れた敵は1歩ぶん引きずり戻される' },
    },
    stone: {
      a: { name: '余震', desc: '0.5秒後に地面がもう一度揺れる（威力40%）' },
      b: { name: '断層', desc: 'スタン時間 +0.2秒' },
      c: { name: '防壁', desc: '城壁際の敵を震わせると城壁が少し回復' },
      d: { name: '転がる岩', desc: '5投ごとに、道を転がり落ちる大岩になる' },
    },
    umbra: {
      a: { name: '収穫', desc: '処刑ラインが敵のHPの4%分上がる' },
      b: { name: '長き呪い', desc: '呪い時間 +3秒' },
      c: { name: '夜の刈り手', desc: '処刑するたび、指揮官のチャージ +1' },
      d: { name: '分かれ影', desc: '6投ごとに3体へ命中' },
    },
  },
  codex: {
    rx: {
      conduct: '通電',
      flashFreeze: '瞬間冷凍',
      overgrow: '繁茂',
      mud: '泥沼',
      magma: 'マグマ',
      sandstorm: '砂嵐',
      eclipse: '日食',
      blight: '立ち枯れ',
    },
    rxDo: {
      conduct: '電流が水を走る：周囲の濡れた敵すべてに命中',
      flashFreeze: '濡れた敵がカチカチに凍る',
      overgrow: '根が水沿いに伸びる：根が長くなり、近くの濡れた敵にも伝わる',
      mud: '地面にできた泥だまりが、中の敵すべてを減速',
      magma: '裂け目からマグマが噴き出し、地面を焼く',
      sandstorm: '風が砂ぼこりを巻き上げる：周囲の敵は目がくらみ、城壁を攻撃しなくなる',
      eclipse: '光が消える：周囲の敵は目がくらみ、動きを止める',
      blight: '呪われて毒を受けた敵は、倒れるときに毒を広げる',
    },
  },
};
