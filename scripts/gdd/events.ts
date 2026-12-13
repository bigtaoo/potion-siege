// The generated blocks of docs/events.md (`npm run gdd`): the collector's whitelist read from
// server/collector.mjs as text (importing it would start the server), each name with what it
// means. A name on the whitelist without a line here, or a line for a name the whitelist lacks,
// fails `npm run check:gdd`.

import { readText } from './files';
import { table } from './markdown';

/** When each event is sent and what it carries besides the common fields. */
export const EVENT_NOTES: Record<string, string> = {
  session_start: '页面启动：`loadMs`、`lang`、视口 `w`/`h`、`touch`、`device`（desktop/touch）、`gpu`（`software` 为机器人过滤依据）、平台附加字段',
  session_end: '页面隐藏或关闭：`secs`、可见秒数 `vis`、`runs`、`best`、当时所在界面 `screen`',
  alive: '心跳，页面可见时每隔一段发一次：`vis` 与所在界面',
  viewport: '启动时视口为 0（门户 iframe 还没尺寸），等到有尺寸后补报 `w`/`h`/`t`',
  first_input: '每个存档第一次点按或按键：`t`（会话秒）。机器人过滤的另一半依据',
  perf: '帧率采样，离开、结束、退出战斗时：帧时长分位、长任务等',
  anomaly: '帧率或内存异常时的快照',
  language: '玩家换语言：`lang`、`from`',
  privacy: '同意面板或设置里切换数据收集：`on`、`from`（ask/settings）',
  run_start: '开战：`run`、`cause`、`stage`、`seed`、`lineup`、`levels`',
  wave_start: '每波开始：`run`、`wave`、`boss`、城墙余量 `wall`',
  cast: '指挥官法术施放：`skill`（bomb/frost/acid）、`how`（拖/点/自动）、命中数 `hits`',
  skill_pick: '战中选技能卡：`id`、`offered`、`reason`、`upgrades`、`wave`',
  run_end: '战斗结束（胜或负）：整局摘要（stage、wave、result、wall、kills、秒数等）',
  run_quit: '战斗中途离开：整局摘要加 `giveUp`',
  run_hidden: '战斗中页面被隐藏：整局摘要，`result: hidden`',
  stuck_exit: '卡关出口被点：`kind`、`stage`、`run`',
  first_summon: '每个存档第一次召唤：`t`',
  first_merge: '第一次合成：`t`、`wave`',
  first_upgrade: '第一次出现升级卡（战中 offer 的 reason=upgrade）：`t`、`wave`',
  first_ultimate: '第一次出现终极卡（offer 的 reason=ultimate）：`t`、`wave`',
  first_win: '第一次胜利：`run`',
  'first_star<n>': '第一次合出 n 星（n ≥ 3）药水：`t`、`run`',
  tutorial_step: '教学每一步完成：`step`、出现时刻 `shownT`、完成时刻 `doneT`、等了多久 `waitS`',
  tutorial_end: '教学结束：`step`（跳过时停在哪步，否则 done）、`skipped`',
  tutorial_assist: '只有 2026-10-25 之前的版本发（教学还不暂停战斗时）；留着让缓存的旧页面还能落库',
  guide_step: '主页引导手每一步：`id`、`chapter`、`waitS`、`result`、`run`',
  idle_hint: '闲置提示：`where`（home/battle）、`target`、`result`（shown/followed…）',
  hint_upgrade_button: '第一次在药水页看到升级提示',
  hint_upgrade_tab: '第一次在别的页看到指向药水页的升级提示',
  hint_upgrade_done: '按提示升级了：`bought`',
  home_view: '进主页或切页：`tab`、`from`（enter/tab）',
  battle_start_tap: '点开战：`stage`、`from`、`run`',
  result_shown: '结算页出现：`stage`、`won`、`next`、`challenge`',
  result_action: '结算页上的选择：`action`、`tab`、停留 `secs`',
  dialog: '弹窗：`id`（login/welcome/remind…）、`action`（open/claim/yes/no）、`auto`',
  daily_claim: '领每日登录、任务、欢迎礼或扫荡（item 为 sweep / sweep_ad）：`item`、`crystals`、`total`',
  crystals: '一局结算拿到晶石：`gain`、`total`、`stage`、`first`、`share`；×2 广告时 `double`',
  stars: '关卡星级结算：`stage`、`hard`、`stars`、`before`',
  chest_open: '开一个宝箱（S17，每箱一条，开箱演出那一刻）：`id`（starter/wood/…）、`cards`（含转碎片的）、`shards`、`pity`、`run`',
  meta_buy: '工坊或药水升级花晶石：`item`、`level`、`crystals`',
  lineup: '换上阵药水：`out`、`in`',
  talent: '选天赋：`kind`、`tier`、`pick`',
  rebrew: '重酿：`essence`、`peak`、`count`',
  challenge_start: '每日挑战开始：`day`、`stage`、`mods`、`ad`、`streak`',
  challenge_end: '每日挑战结束：`day`、`wave`、`tier`、`gain`、`attempt`',
  endless_start: '无尽开始：`best`、`runs`',
  endless_end: '无尽结束：`wave`、`best`、`record`、`gain`、`milestones`、`revived`',
  ad_offer: '战中广告按钮出现：`placement`（revive/reroll/double）、`run`、`wave`',
  ad_result: '激励广告结果：`placement`（战中 revive/reroll/double，主页扫荡 sweep）、`ok`',
  ad_shop: '商店看广告领晶石：`ok`',
  ad_challenge: '看广告换挑战次数：`ok`',
  ad_midgame: '两局之间插屏广告播了',
  ad_paced: '插屏因间隔未到被跳过：`secs`',
  iap:
    '内购：iOS 去广告卡 `op`（buy/restore）、`outcome`；网页商店（S21）另有 `product`、`host`（playgama/yandex），' +
    '`op` 为 buy/settle/restore，buy 的 `outcome` 为 granted/cancelled/failed…，settle/restore 每发一件记一条 granted',
  feedback_shown: '网页版第 3 局后的一次性评分问题出现',
  feedback: '评分提交：`rating`、`text`',
  feedback_skip: '评分被关掉：`how`',
  share: '结果条分享图（S22）：`how`（shared / cancelled / shown 长按图）、`tower`、`wave`、`stage`',
  friend_add: '加好友（S22）：`how`（code 输入好友码 / invite 邀请链接）、`friends`（加后人数）',
  duel_send: '无尽结果发对决给好友（S22）：`to`（人数）、`wave`',
  duel_answer: '应战对决打完：`wave`、`secs`、`whole`（打到结束而不是中途离开）',
  rune: '回主页时一个符文掉落掷出（S19）：`rune`（编码 = 种类 × 4 + 档）、`row`（掉率行：挑战档或无尽）、`gone`（背包满时分解掉的那个，没有为 -1）、`run`',
  rune_op: '符文面板里一次操作（S19）：`op`（fit / off / refine / dismantle）、`kind`（药水）、`rune`、`shards`（操作后碎片）、`run`',
  event_open: '活动面板打开（S20），面板里每个活动一行：`ev`（活动 id）',
  event_run: '一场活动战斗结算（S20）：`ev`、`won`、`coins`（这场给的活动币，过了当天给币场次为 0）',
  event_buy: '活动商店买一件（S20）：`ev`、`item`（商品种类，如 crystals）、`n`（一份给多少）、`price`（活动币）',
  event_end: '活动结束，回主页时记一次（S20）：`ev`、`coins`（剩下的币）、`crystals`（按 2 币 = 1 晶石换成的）',
  pass_claim: '领一级通行证奖励（S20）：`lv`（1–30）、`season`（赛季号）',
};

/** `body` (the inside of an array literal) without its line and block comments. */
const uncommented = (body: string): string => body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

/** The collector's whitelist as its source spells it, and the families its `knownName` also takes. */
export function whitelist(source: string): string[] {
  const m = /const EVENTS = new Set\(\[([\s\S]*?)^\]\);/m.exec(source);
  if (!m) throw new Error('server/collector.mjs: no `const EVENTS = new Set([...])` closed by `]);` at a line start');
  const names = [...uncommented(m[1]).matchAll(/'([a-z0-9_]+)'/g)].map((x) => x[1]);
  if (/first_star\\d/.test(source)) names.push('first_star<n>');
  return names.sort();
}

/** Names on one side only: on the whitelist without a note, or with a note but off the list. */
export function eventGaps(names: string[]): { undescribed: string[]; unknown: string[] } {
  return {
    undescribed: names.filter((n) => !(n in EVENT_NOTES)),
    unknown: Object.keys(EVENT_NOTES).filter((n) => !names.includes(n)),
  };
}

/** The strings of the array `const NAME = [...];` in the collector's source. */
export function listOf(source: string, name: string): string[] {
  const m = new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`).exec(source);
  if (!m) throw new Error(`server/collector.mjs: no \`const ${name} = [...];\``);
  return [...uncommented(m[1]).matchAll(/'([\w-]+)'/g)].map((x) => x[1]);
}

/** The beacon steps and hosts `GET /b` takes, read from the collector's source. */
function beacons(source: string): string {
  const code = (list: string[]) => list.map((s) => `\`${s}\``).join('、');
  return `信标步骤：${code(listOf(source, 'BEACONS'))}；宿主：${code(listOf(source, 'HOSTS'))}。`;
}

/** Every block of docs/events.md, by name. */
export function eventBlocks(collectorPath: string): Record<string, string> {
  const source = readText(collectorPath);
  const names = whitelist(source);
  const gaps = eventGaps(names);
  if (gaps.undescribed.length) throw new Error(`events without a line in scripts/gdd/events.ts: ${gaps.undescribed.join(', ')}`);
  if (gaps.unknown.length) throw new Error(`scripts/gdd/events.ts describes events the collector drops: ${gaps.unknown.join(', ')}`);
  return {
    events: table(['事件', '何时发、带什么'], names.map((n) => [`\`${n}\``, EVENT_NOTES[n]])),
    beacons: beacons(source),
  };
}
