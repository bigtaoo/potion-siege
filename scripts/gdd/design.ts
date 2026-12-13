// The generated blocks of docs/design.md (`npm run gdd`): every number read from balance.json and
// the sim's own tables (resistances, reactions, talents, stars), never copied by hand.

import { RESIST } from '../../src/sim/enemies';
import { ELEMENTS, reactionOf } from '../../src/sim/reactions';
import { STARS } from '../../src/sim/stars';
import { TALENT_LEVELS, TALENTS, type Grant } from '../../src/sim/talents';
import { BALANCE, BOSS_KINDS, ENEMY_KINDS, HERO_KINDS, type HeroKind } from '../../src/sim/types';
import { bossForStage, FIRST_STAGE } from '../../src/sim/waves';
import N from '../../src/sim/kinds2/kinds2.json';
import { pairOf } from '../../src/sim/kinds2/react';
import { cell, flatRows, num, pairs, settings, table } from './markdown';
import { unlocks } from './unlocks';

type Obj = Record<string, unknown>;
const B = BALANCE as unknown as Obj;
const pick = (o: Obj, keys: string[]): Obj => Object.fromEntries(keys.map((k) => [k, o[k]]));
const omit = (o: Obj, keys: string[]): Obj => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

function potions(): string {
  const shop = BALANCE.shop.unlock as Partial<Record<HeroKind, number>>;
  const rows = HERO_KINDS.map((k) => {
    const h = BALANCE.heroes[k] as unknown as Obj;
    const rest = omit(h, ['damage', 'interval', 'unlockStage']);
    const start = BALANCE.lineup.includes(k) ? '是' : '';
    const unlock = typeof h.unlockStage === 'number' ? h.unlockStage : '—';
    return [`\`${k}\``, start, unlock, shop[k] ?? '—', cell(h.damage), cell(h.interval), Object.keys(rest).length ? pairs(rest) : ''];
  });
  const stars = table(
    ['星级', ...BALANCE.starDamage.map((_, i) => `★${i + 1}`)],
    [
      ['伤害倍数 `starDamage`', ...BALANCE.starDamage.map(num)],
      ['攻速倍数 `starSpeed`', ...BALANCE.starSpeed.map(num)],
    ],
  );
  return `${table(['药水', '首发', '解锁关', '商店价（晶石）', '伤害', '间隔 s', '其他参数'], rows)}\n\n${stars}`;
}

function battle(): string {
  const keys = ['startGold', 'summonCostBase', 'summonCostStep', 'summonCostSquare', 'wallHp', 'maxStar', 'field', 'grid', 'upgrade'];
  const gone = keys.filter((k) => !(k in B));
  if (gone.length) throw new Error(`design battle: balance.json has no ${gone.join(', ')}; update the key list in scripts/gdd/design.ts`);
  return settings(pick(B, keys));
}

function resistText(kind: (typeof ENEMY_KINDS)[number]): string {
  const r = RESIST[kind] as Obj;
  const list = Object.entries(r).map(([el, v]) => `${el} ×${num(v as number)}`);
  return list.length ? list.join(', ') : '—';
}

function enemies(): string {
  const rows = ENEMY_KINDS.map((k) => {
    const e = BALANCE.enemies[k];
    return [`\`${k}\``, num(e.hp), num(e.speed), num(e.radius), num(e.wallDps), num(e.gold), FIRST_STAGE[k], resistText(k)];
  });
  const head = ['敌人', '血量倍数', '速度', '半径', '撞墙 /s', '金币', '最早关', '抗性（<1 抗，>1 怕）'];
  return `${table(head, rows)}\n\n精英：${pairs(BALANCE.elite as Obj)}。`;
}

function bosses(): string {
  const size = BALANCE.bosses.chapter;
  const rows = BOSS_KINDS.map((kind, i) => {
    const stage = i * size + 1;
    const rules = (BALANCE.bosses as Obj)[kind];
    const chapter = bossForStage(stage) === kind ? `${stage}–${stage + size - 1}` : '—';
    return [`\`${kind}\``, chapter, rules ? pairs(rules as Obj) : '—'];
  });
  return table(['首领', '章节关卡', '机制参数'], rows);
}

function waves(): string {
  const parts = [
    wide(BALANCE.waves as Obj),
    `登场 \`debuts\`：${pairs(BALANCE.debuts as Obj)}`,
    `飞行兵 \`flyer\`：${pairs(BALANCE.flyer as Obj)}`,
    `发条兵 \`winder\`：${pairs(BALANCE.winder as Obj)}`,
  ];
  return parts.join('\n\n');
}

function chapters(): string {
  const size = BALANCE.bosses.chapter;
  const rows = BALANCE.chapters.map((c, i) => {
    const twists = Object.entries(c.twists).map(([st, ids]) => `${st}: ${(ids as string[]).join('+')}`);
    const theme = Object.keys(c.theme).length ? pairs(c.theme as Obj) : '—';
    return [i + 1, `\`${c.id}\``, `${i * size + 1}–${(i + 1) * size}`, c.bg, theme, `\`${bossForStage(i * size + 1)}\``, twists.join('; ')];
  });
  const twistRows = Object.entries(BALANCE.twists).map(([id, t]) => [`\`${id}\``, pairs(t as Obj)]);
  return `${table(['章', 'id', '关卡', '背景', '主题', '首领', '变化（关: 变化）'], rows)}\n\n${table(['变化', '参数'], twistRows)}`;
}

function reactions(): string {
  const R = BALANCE.reactions as Obj;
  const rows: string[][] = [];
  const kinds = HERO_KINDS.filter((k) => k !== 'arcane');
  for (let i = 0; i < kinds.length; i++) {
    for (let j = i + 1; j < kinds.length; j++) {
      const [a, b] = [kinds[i], kinds[j]];
      const id = (ELEMENTS as readonly string[]).includes(b) ? reactionOf(a, b as never) : reactionOf(b, a as never);
      if (!id) continue;
      rows.push([`${a} + ${b}`, `\`${id}\``, R[id] ? pairs(R[id] as Obj) : '—']);
    }
  }
  type Mine = 'water' | 'earth' | 'hex' | 'resin' | 'dust' | 'charm';
  const NEW: Partial<Record<HeroKind, Mine>> = { tide: 'water', stone: 'earth', umbra: 'hex', amber: 'resin', comet: 'dust', charm: 'charm' };
  const X = N.reactions as Record<string, Obj>;
  const seen = new Set<string>();
  for (const a of HERO_KINDS) {
    if (!NEW[a]) continue;
    for (const b of kinds) {
      const id = pairOf(a, (NEW[b] ?? b) as never);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      rows.push([`${a} + ${b}`, `\`${id}\``, X[id] ? pairs(X[id]) : '—']);
    }
  }
  rows.push(['arcane + 任一元素', '`resonance`', pairs(R.resonance as Obj)]);
  const general = Object.fromEntries(Object.entries(R).filter(([, v]) => typeof v !== 'object'));
  return `${table(['相遇的两种药水', '反应', '参数'], rows)}\n\n通用：${pairs(general)}。留下元素的药水：${ELEMENTS.join(', ')}。`;
}

/** S18's potions' talents are effects, not cards: the kinds2.json `talents` keys each pick reads
 *  (Lv 10 甲, 乙, Lv 20 甲, 乙), as `talent(b, kind, tier, opt)` in src/sim/kinds2 tests them. A pick
 *  with no number of its own goes by name: amber's aura on the diagonals too, the charm passed on. */
const EFFECTS: Partial<Record<HeroKind, string[][]>> = {
  tide: [['farWave'], ['longSoak'], ['ebbHeal', 'ebbMin'], ['undertow']],
  stone: [['aftershock', 'aftershockPower'], ['fault'], ['guardHeal'], ['boulderEvery', 'boulderLane']],
  umbra: [['reap'], ['longHex'], ['nightCharge'], ['splitEvery', 'splitTargets']],
  amber: [['diagonals'], ['thickAura'], ['tune'], ['sealEvery', 'sealTime']],
  comet: [['farFall'], ['longDust'], ['twinStarEvery'], ['fallKills', 'fallCharge']],
  charm: [['longCharm'], ['eliteCharm'], ['fondBump'], ['passOn']],
};

function talents(): string {
  const grant = (g: Grant) => g.map(([id, n]) => `${id} ×${n}`).join(' + ');
  const T = N.talents as Record<string, number>;
  const rows = HERO_KINDS.map((k) => {
    const effects = EFFECTS[k];
    if (effects) return [`\`${k}\``, ...effects.map((keys) => keys.map((key) => (key in T ? `${key} ${num(T[key])}` : key)).join(', '))];
    const [t10, t20] = TALENTS[k];
    return [`\`${k}\``, grant(t10[0]), grant(t10[1]), grant(t20[0]), grant(t20[1])];
  });
  const [l10, l20, l30] = TALENT_LEVELS;
  const note = `Lv ${l30} 取 Lv ${l10} 的两个或 Lv ${l20} 的两个。`;
  return `${table(['药水', `Lv ${l10} 甲`, `Lv ${l10} 乙`, `Lv ${l20} 甲`, `Lv ${l20} 乙`], rows)}\n\n${note}`;
}

/** `o`'s leaves three `key | value` pairs to a row, for the long flat lists. */
function wide(o: Obj): string {
  const rows = flatRows(o);
  const out: string[][] = [];
  for (let i = 0; i < rows.length; i += 3) out.push([0, 1, 2].flatMap((j) => rows[i + j] ?? ['', '']));
  return table(['键', '值', '键', '值', '键', '值'], out);
}

function stars(): string {
  return settings(STARS as unknown as Obj);
}

const BLOCKS: Record<string, () => string> = {
  potions,
  battle,
  commander: () => wide(BALANCE.commander as Obj),
  skills: () => wide(BALANCE.skills as unknown as Obj),
  enemies,
  bosses,
  waves,
  chapters,
  reactions,
  talents,
  stars,
  challenge: () => wide(BALANCE.challenge as Obj),
  endless: () => wide(BALANCE.endless as Obj),
  daily: () => wide(BALANCE.daily as Obj),
  alchemy: () => wide(BALANCE.alchemy as Obj),
  meta: () => wide(omit(BALANCE.meta as Obj, ['stageHpScale'])),
  stageScale: () => cell(Object.entries(BALANCE.meta.stageHpScale).map(([s, v]) => `${s}: ${num(v as number)}`)),
  shop: () => settings({ shop: BALANCE.shop, welcome: BALANCE.welcome, reminders: BALANCE.reminders }),
  unlocks,
};

/** Every block of docs/design.md, by name. */
export function designBlocks(): Record<string, string> {
  return Object.fromEntries(Object.entries(BLOCKS).map(([name, make]) => [name, make()]));
}
