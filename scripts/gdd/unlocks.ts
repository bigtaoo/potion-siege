// docs/design.md's unlock schedule (`npm run gdd`): what a player first meets at each stage, read
// from the constants the game's own gates check, so the table moves when a gate does.
//
// Two kinds of first meeting: on the home screen once a stage is cleared (the gate is `cleared` or
// `reach(m)` ≥ N: shown in the row of stage N), and inside a battle of a given stage (a new enemy,
// the boss card, a goal). A gate on something other than stages (runs, stars, tower floors) is
// listed apart, under the table.

import { AUTO_MERGE_AFTER } from '../../src/sim/autoMerge';
import { GOAL_STAGES } from '../../src/sim/armyHooks';
import { PREP_FROM } from '../../src/sim/bossPrep';
import { CHAPTER_SIZE } from '../../src/sim/chapters';
import { ENDLESS_UNLOCK } from '../../src/sim/endless';
import { GUIDE_CHAPTERS } from '../../src/sim/guide';
import { ENDLESS_RUNE_EVERY } from '../../src/sim/runeSave';
import { STAR_CHESTS } from '../../src/sim/starChest';
import { FIRST_STAGE } from '../../src/sim/waves';
import { UNLOCK_CLEARED } from '../../src/sim/live/pass';
import { STARS } from '../../src/sim/stars';
import { BALANCE, HERO_KINDS, LINEUP } from '../../src/sim/types';
import { LIVE_FROM } from '../../src/live/lazy';
import { STARTER_AFTER } from '../../src/shop/catalog';
import { CHALLENGE_AFTER, CHALLENGE_TASK_AFTER, LOGIN_AFTER_RUNS, NEXT_UNTIL } from '../../src/view/nudges';
import { NEXT_FROM } from '../../src/view/home/nextCard';
import { table } from './markdown';

type At = [stage: number, what: string];

/** Home-screen systems, by the stage whose first clear opens them. */
function home(): At[] {
  const out: At[] = [
    [CHALLENGE_AFTER, `每日挑战（\`CHALLENGE_AFTER\`；任务要它时 ${CHALLENGE_TASK_AFTER} 关起就出横幅），符文从它掉`],
    [BALANCE.alchemy.rack.from, '酿造架（`alchemy.rack.from`）'],
    [UNLOCK_CLEARED, '赛季通行证（`pass.json unlockCleared`）'],
    [LIVE_FROM, `live 块开始加载（\`LIVE_FROM\`）；限时活动看远程表的 \`minCleared\`（默认 10，最少 ${LIVE_FROM}）`],
    [AUTO_MERGE_AFTER, '自动合成开关（`AUTO_MERGE_AFTER`）'],
    [STARTER_AFTER, '新手包上架（`STARTER_AFTER`，只在卖内购的平台）'],
    [ENDLESS_UNLOCK, `无尽塔和每周塔按钮（\`endless.unlock\`），每 ${ENDLESS_RUNE_EVERY} 层一枚符文`],
    [CHAPTER_SIZE, '第 1 章宝箱；这一章的困难模式开关（星数够时）'],
    [NEXT_FROM, '主页「下一件事」一行（`NEXT_FROM`）'],
    [BALANCE.meta.workshop.lab.from, '工坊实验室（`workshop.lab.from`）'],
    [BALANCE.alchemy.rebrew.from, '重酿（`alchemy.rebrew.from`）'],
  ];
  for (const k of HERO_KINDS) {
    const s = LINEUP.includes(k) ? undefined : BALANCE.heroes[k].unlockStage;
    if (typeof s === 'number') out.push([s, `药水 \`${k}\` 解锁`]);
  }
  return out;
}

/** Battle novelties, by the stage they first come in. */
function battle(): At[] {
  const out: At[] = [];
  for (const [kind, s] of Object.entries(FIRST_STAGE)) if (s > 1) out.push([s, `\`${kind}\` 登场`]);
  for (const [kind, d] of Object.entries(BALANCE.debuts)) if (!(kind in FIRST_STAGE)) out.push([d.stage, `\`${kind}\` 登场（\`debuts\`）`]);
  out.push([PREP_FROM, '首领波前的备战卡（`PREP_FROM`）']);
  for (const [s, goal] of Object.entries(GOAL_STAGES)) out.push([Number(s), `目标关 \`${goal}\``]);
  return out;
}

const byStage = (list: At[]) => {
  const m = new Map<number, string[]>();
  for (const [s, what] of list) m.set(s, [...(m.get(s) ?? []), what]);
  return m;
};

/** The unlock schedule block. */
export function unlocks(): string {
  const h = byStage(home());
  const b = byStage(battle());
  const stages = [...new Set([...h.keys(), ...b.keys()])].sort((x, y) => x - y);
  const rows = stages.map((s) => [s, (b.get(s) ?? []).join('<br>') || '—', (h.get(s) ?? []).join('<br>') || '—', (h.get(s) ?? []).length]);
  const other = [
    `按场数：第 ${LOGIN_AFTER_RUNS} 场起每日登录自己弹出；前 ${NEXT_UNTIL} 场赢了直接给「下一关」。`,
    `按场数：第 ${GUIDE_CHAPTERS.length} 场回主页走引导第 3 章（${GUIDE_CHAPTERS[2].join('、')}），` +
      '赢家那时正好打通第 3 关；速度按钮第 2 场起。',
    `按星数：每章 ${STAR_CHESTS.map((c) => c.stars).join('/')} 星各一个星星宝箱；` +
      `一章普通关 ${STARS.unlock} 星且全通，开这一章的困难模式；三星关可以扫荡。`,
  ];
  return `${table(['关', '这一关战斗里第一次见', '打通这一关后主页出现', '主页新东西数'], rows)}\n\n${other.join('\n')}`;
}
