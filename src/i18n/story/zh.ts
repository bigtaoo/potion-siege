// The story's words in Chinese. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: '我是城堡的炼金师墨里克。一滴生命药剂洒进药柜，药水瓶全活了！',
      b: '钟楼里的齿轮王，要世间万物只按他的节拍走。',
      c: '他的发条军团不会只来一波。召唤、合成，守住城墙！',
      sign: '——墨里克',
    },
    card: {
      foes: '新敌人',
      skip: '点击跳过',
      line: {
        outskirts: '锡兵从工厂大门源源不断地开出来。',
        snowfield: '雪原上，一座落地钟学会了走路。',
        railyard: '货场的火车分秒不差，军队也是。',
        foundry: '发条军团在这里铸成。小心铁砧：它们会跳。',
        clocktower: '齿轮王自己的钟楼。彻底打乱他的节拍！',
      },
    },
    boss: {
      boss: '全速前进！城墙就是用来压平的。',
      clock: '嘀嗒，嘀嗒。你们的时间到了。',
      tripod: '罩在玻璃里，谁也碰不到我。',
      anvil: '锤子和铁砧，你们正好夹在中间！',
      gear: '万物都要按我的节拍转！',
    },
    trait: {
      grunt: '成群行进：单个很弱，数量一多就危险',
      runner: '速度快：冲在队伍前面，但一打就碎',
      brute: '皮糙肉厚：走得慢，扛得多，撞墙很重',
      boss: '蒸汽加装甲：没有花招，就是血厚、撞墙狠',
    },
  },
};
