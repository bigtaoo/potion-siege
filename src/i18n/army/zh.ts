// The army's words in Chinese. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: '钻地鼹鼠',
    shield: '盾甲龟',
    mortar: '高跷迫击炮',
    egg: '黄铜蛋',
    mite: '齿轮螨',
    beacon: '发条灯塔',
  },
  codex: {
    trait: {
      mole: '钻地：在路程 30% 到 75% 之间藏在地下打不到；被减速时钻不了地',
      shield: '铆钉铁盾：先挡下攻击；毒、灼烧、闪电和光会绕过铁盾',
      mortar: '每 4 秒从远处炮击城墙；风能把它吹下炮台',
      egg: '碎开后变成 2 只齿轮螨',
      mite: '从黄铜蛋里孵出：又小又快',
      beacon: '每 8 秒给周围的敌军上发条，每 10 秒派出 2 个士兵',
    },
    tag: { mole: '钻地', shield: '持盾', mortar: '炮击', egg: '孵化', mite: '成群' },
    counter: {
      egg: '火焰一下清光齿轮螨',
    },
  },
  goal: {
    hold: '坚守',
    escort: '护送',
    beacon: '摧毁灯塔',
    holdDo: '坚守 {time}',
    escortDo: '把补给车护送到城墙',
    beaconDo: '摧毁发条灯塔',
    cart: '补给车',
    cartLost: '补给车被摧毁了',
  },
};

// S18's potions' words ride in the same chunk.
export { kinds2 } from '../kinds2/zh';
