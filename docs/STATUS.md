# 现状表

**常青，每次合并或上线后更新。** 最后核对：2026-12-12（Playgama 规则审计第八节 A1/B/C 合并后），本地 `main` 上 S00～S23 和 Playgama 规则修改都已合并；
`origin/main` = d0710e9（2026-12-07），本地 `main` 比它多 232 个提交，**一个都没推送**。

这张表取代散落在各份报告里的「还没做」「未合并」清单。规则：

- **已做** = 代码在本地 `main` 上，写合并提交号。推送了才写「已推」。
- **已上线**只写能从仓库、`ref/design/` 报告、平台控制台或 git 历史查实的。线上那份构建里有没有某个系统，
  按文件判断：`git cat-file -e <构建提交>:<文件>`。
- 查不实的不猜。2026-12-11 起每一行都写成能查实的状态（例如「本地 main 8a616a1，未推」「仓库里没有上传记录」），
  不再写「未知」；以后真查不实，写清楚缺的是哪条证据。
- **未做**指向 [plan-2026-12.md](plan-2026-12.md) 里的会话编号。S00～S23 已全部做完。

## 1. 平台

| 平台 | 状态 | 证据 |
|---|---|---|
| Playgama 目录 | **在线**，构建 da29a68（0.0.1+da29a68），2026-12-03 12:33 UTC 起 | Playgama 控制台、收集器里第一条 da29a68 事件；[CHANGELOG.md](../CHANGELOG.md)「Live now」。1.0.0 的包本次（S23）已打好、打了本地标签 `playgama-v1.0.0`，**未上传** |
| Playgama 沙盒 | c5f65df，2026-10-28 起 | 控制台 `get_publications` |
| 网页 p.gamestao.com | **在线**，0.0.1+89daf9f，2026-12-07 起 | 线上页面信标的 `b=`。之后 `origin/main` 只多了 d0710e9（纯文档，`deployNeeded` 不部署），所以没有新部署 |
| 遥测和存档服务器 ps.gamestao.com | **在线**，机器上的文件 = `origin/main`（12-04 加固 16c315b 手装后核对过哈希） | S03 以来的服务器改动（备份、恢复、部署核对、远程配置 `/c`、回放证明 `/p`、好友 `/f`、对决 `/d`、内购 `/iap`、`android` 主机）都只在本地 `main`，**没装**。手装清单见 [release.md](release.md) 第 7 节 |
| CrazyGames | **未上线**：2026-11-04 提交 Basic Launch，11-05 以「quality」被拒；之后没有再提交 | [crazygames-retro.md](crazygames-retro.md)。1.0.0 包已打好、本地标签 `cg-v1.0.0`，未上传 |
| Yandex Games | **未上传**：仓库、CHANGELOG 和负责人的回复里都没有上传记录（截至 2026-12-11） | 1.0.0 包 `potion-siege-yandex.zip` 已打好、本地标签 `yandex-v1.0.0`；负责人步骤见 [release.md](release.md) 第 3 节 |
| iOS | TestFlight 1.0 (18)，来自 828c7ed（2026-10-22），AdMob `live` 关；**没有提交 App Review**，App Store 上没有 | [ios.md](ios.md) Release 一节。1.0.0 的网页层本次打好、本地标签 `ios-v1.0.0`（**不能推**：推送 `ios-v*` 会开 TestFlight 构建）；真机还没核对测试广告、同意弹窗、沙盒购买和恢复 |
| Android 原生 | 只有调试包（S15，本地 main 5824d47，未推）；**没有 Play 账号**，没上传过 | [android.md](android.md)；1.0.0 网页层本次打好（`versionName` 1.0.0、`versionCode` 1，不打标签：S02 的标签只给四个上传平台）；上架步骤 [release.md](release.md) 第 6 节 |
| itch.io / Newgrounds | 打包脚本有；仓库里没有上传记录 | — |

## 2. 系统

「Playgama」一列：该系统的代码在不在 da29a68 里（`git cat-file -e da29a68:<文件>`）。「已做」一列写合并进本地
`main` 的提交；da29a68 之前的系统写「是」（早已推送）。

| 系统 | 已做 | Playgama | 主要文件 | 备注 |
|---|---|---|---|---|
| 合成、召唤、守墙 | 是 | 在 | `src/sim/battle.ts`、`mergeKind.ts` | — |
| 加速 ×1/×2/×3、自动合成、三星扫荡 | S10 d9d636d + aaf4894、扫荡 8492bd0；未推 | 不在 | `src/sim/battleSpeed.ts`、`autoMerge.ts`、`sweep.ts` | 扫荡每天 3 次免费 + 3 次广告，付一场胜利的一半水晶 |
| 关卡长度（第 1～4 关 6/7/8/9 波） | 是 | 在 | `src/sim/waves.ts` | 判据见 live-data-2026-11 §五，真人样本不够 |
| 药水：最早 9 瓶 | 是 | 在 | `src/sim/balance.json`、`heroUnlock.ts` | — |
| 药水：tide、stone、umbra | S18 第一批 c7b64f2，美术 8a616a1；未推 | 不在 | `src/sim/kinds2/` | 毒、藤重调（`REPLAY_VERSION` 11） |
| 药水：amber、comet、charm | S18 第二批 bdb52f0；未推 | 不在 | `src/sim/kinds2/` | 塔 40/50/70 层或商店 2600～3000 解锁 |
| 指挥官法术（炸弹、冰霜、酸） | 是 | 在 | `src/sim/commander.ts` | 技能卡图标 S08 b4ce50d，未推 |
| 敌人（步兵、快兵、重兵、飞行、发条 + 精英） | 是 | 在 | `src/sim/enemies.ts` | — |
| 新敌人（鼹鼠、盾龟、高跷炮、铜蛋）+ 守住/护送/信标目标关 | S16 5f0276d；未推 | 不在 | `src/sim/army/`、`src/sim/goals/` | 护送比相邻关容易（已记在设计稿） |
| 第 2～4 关新敌人登场（debuts） | 是（fdce435，12-04，已推） | 不在 | `src/sim/debuts.ts` | 上线后按 live-data-2026-11 §九 判 |
| 首领（钟、三脚架、铁砧、齿轮） | 是 | 在 | `src/sim/bosses.ts` | — |
| 反应 + 配方图鉴 | 是 | 在 | `src/sim/reactions.ts`、`src/view/codex/` | 星级形态、图鉴性格 S08 b4ce50d，未推 |
| 技能三选一 | 是 | 在 | `src/game/skillOffer.ts` | — |
| 章节（5 章 × 10 关） | 是 | 在 | `src/sim/chapters.ts` | — |
| 星级 + 困难模式 | 是 | 在 | `src/sim/stars.ts` | — |
| 每日挑战 | 是 | 在 | `src/sim/challenge.ts`、`daily.ts` | 符文掉落 S19 |
| 炼金塔（无尽）+ 催化剂 | 是 | 在 | `src/sim/endless.ts`、`tower.ts` | 符文掉落 S19 |
| 周突变赛 + 周任务 | 是 | 在 | `src/sim/week.ts`、`weekTower.ts` | Playgama 上没有周榜（平台榜不能按周重置） |
| 药水天赋、实验室、酿造架、重酿 | 是 | 在 | `src/sim/talents.ts`、`rack.ts`、`rebrew.ts` | — |
| 卡和宝箱（收集层） | S17 f755b7c；未推 | 不在 | `src/sim/cards.ts`、`chests.ts`、`src/game/chestFlow.ts` | 存档 2 → 3 |
| 符文 | S19 013d55f；未推 | 不在 | `src/sim/runeSave.ts`、`runeRoll.ts`、`runeMods.ts` | — |
| 限时活动 + 赛季通行证 | S20 9072686；未推 | 不在 | `src/sim/live/` | 存档 3 → 4；活动要等远程表的公钥 |
| 网页内购和商店 | S21 eb8faf8；未推 | 不在 | `src/shop/`、`server/iap*.mjs` | 存档 4 → 5；平台后台的商品还没建 |
| 社交（分享图、好友码、对决） | S22 24933ac + 868d50a；未推 | 不在 | `src/social/`、`server/friends.mjs`、`duels.mjs` | Yandex 只开分享图；Playgama 上隐藏（规则 1.2.5，2026-12-12） |
| 连败补偿 | 是 | 在 | `src/sim/lossStreak.ts` | — |
| 买东西的节奏（前三局每局两次） | 是（4782aec，12-04，已推） | 不在 | `src/sim/buyPace.ts` | — |
| 成就 | 是 | 在 | `src/sim/achievements.ts` | — |
| 新手引导 | 是 | 在（12-05～07 的打磨不在） | `src/game/tutorialFlow.ts`、`homeGuide.ts` | 气泡停靠 S01 50cdc5c + 2096f40，未推 |
| 回访提醒、主页「下一件事」 | 是 | 在 | `src/game/returnHooks.ts`、`src/view/home/nextCard.ts` | — |
| 存档 + 服务器副本 | 是 | 在（12-04 的设备绑定 f97b427 不在） | `src/save/`、`server/` | Playgama 上只存 Bridge（规则 3.2.1，4d8e5e9，本地 main ca319e3，未推） |
| 排行榜 + 回放证明 | 榜：是；证明 S13 27b0350 + d9a87e2，未推 | 榜在；证明不在 | `src/board/`、`server/proofDesk.mjs` | 证明要服务器装上 `/p` |
| 服务器备份、恢复、部署核对 | S03 d92f5cd + c69f3ef；未推 | 服务器上没装 | `server/backup.mjs`、`restore.mjs`、`ci-deploy.sh` | 等 R2 桶 |
| 远程配置和分组 | S12 f24e837 + d942144；未推 | 不在 | `server/remoteConfig.mjs`、`src/remote/` | 公钥没设（`REMOTE_PUBLIC_KEY = null`），游戏不拉表 |
| 包内远程表（Playgama、Yandex 不请求 `/c`，读包里签名的表） | T08 e2e235b；未推 | 不在 | `src/remote/bundled.json`、`remoteStart.ts` | 现在是 `null`；改表要重新出包，步骤见 server/README.md「The table inside the package」 |
| 广告 | 是 | 在 | `src/platform/adPacing.ts` | — |
| 15 种语言 | 是 | 在 | `src/i18n/` | 术语表 [i18n.md](i18n.md)；Playgama 上只取 Bridge 语言，兜底英文（规则 3.4.2） |
| 隐私页第 6 节（网页内购）、服务条款、经营者信息页 | T08 ac790ab；未推 | 不在 | `public/privacy.html`、`terms.html`、`imprint.html`、`src/view/home/legalLinks.ts` | **未完成**：三页里 22 处 `[FILL: …]`／`［待填：…］` 发布前必须填完（`grep -n "FILL:\|待填" public/*.html`）；`server/iap.mjs` 不删任何购买记录，要按第 6 节填的保存期加清理；没有律师看过；条款和经营者信息页没有德文版 |
| 隐私同意 | 是 | 在 | `src/view/home/consentPanel.ts` | Yandex 上不显示（bbb4a87，已推，不在 da29a68） |
| 遥测 | 是 | 在 | `src/analytics/`、`server/collector.mjs` | 字典 [events.md](events.md)；Playgama 上只走 Bridge 统计，我们的收集器只收上传（规则 1.2.4，2026-12-12） |
| 美术：切图骨骼、药水性格、视觉打磨 | 是 | 在（12-05～07 的对比度和德语排版不在） | `src/view/` | 战场可读性 S09 a09545e，未推 |
| 宽屏横置战场 | 是 | 在 | `src/game/battleLayout.ts` | — |
| 音频：合成音 + 反应音效 | 是 | 在 | `src/audio/` | 七首曲、换场淡变、音量滑块 S06 0677d07 + 5d317f5，未推；Playgama 文件音频路径 84eee63（本地 main ca319e3，未推） |
| 奖励演出 | S07 79b8e38 + dc33e20；未推 | 不在 | `src/view/reward/`、`src/game/rewardFlow.ts` | — |
| 故事（墨里克开场白、章节卡、首领台词） | S11 7d43ccc；未推 | 不在 | `src/game/storyBeats.ts`、`src/i18n/story/` | [world.md](world.md) |
| 屏幕状态机 | S14 7f2f289；未推 | 不在 | `src/game/screen.ts` | — |
| 键位、无障碍 | S10 d9d636d；未推 | 部分（`src/game/keys.ts` 旧版在） | `src/game/keys.ts`、`src/view/access.ts`、`kindMarks.ts` | 「游玩与辅助」面板；Esc 各平台都不响应（规则 1.5.2）；Playgama 上按 Bridge `device.type` 决定显不显示按键表 |
| 安卓壳 | S15 5824d47 + 1c1cdb0；未推 | — | `android/`、`src/platform/android/` | 调试包 |

## 3. 工程

| 项 | 状态 |
|---|---|
| `npm run check`：类型、lint、文件 ≤ 500 行、行宽 ≤ 160、单元测试、文档生成核对、五个平台构建 | S00 起在 `main`；2026-12-11 S23 全量跑过，结果见 [CHANGELOG.md](../CHANGELOG.md) 1.0.0 一节 |
| 主包预算 | gzip 318 KB（`scripts/bundleBudget.mjs`），各构建的实际大小见 CHANGELOG 1.0.0 |
| 覆盖率 | 有下限和夜间任务；数字看 `npm run coverage` |
| 冒烟、画面回归 | `npm run smoke`（网页、CrazyGames、iOS、Playgama、Yandex 五个包，平台 SDK 用假实现）在 CI 每次推送跑；`npm run visual` 20 张基准图（`visual/win32/`，2026-12-11 为 S20 的通行证按钮重做了主页 11 张）。`nightly-browser.yml` 还没在 GitHub 的机器上跑过 |
| 发布标识 | 1.0.0；每个平台包一个本地标签 `<平台>-v<版本>`，不推送（S02） |
| 变异测试 | 手动，`npm run mutate`，约 1.5 小时；S23（2026-12-11）机器忙、约 5 小时没跑完，没有新分数；上一次 src/sim 约 89.8% |

## 4. 怎么更新这张表

- 合并一个会话后：在第 2 节写上合并提交号。推送后把「未推」去掉。
- 发一个平台后：改第 1 节，写上构建的提交号和日期，改 CHANGELOG「Live now」；「Playgama」一列按新构建重新核对：

```powershell
git cat-file -e <构建提交>:src/sim/debuts.ts
```

- 查不实的，写清楚缺的是哪条证据，不猜。
