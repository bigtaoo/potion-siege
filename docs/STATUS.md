# 现状表

**常青，每次合并或上线后更新。** 最后核对：2026-12-15（Playgama 目录更新到 c3a1e96 之后），S00～S23、Playgama 规则修改和
[plan-2026-12b.md](plan-2026-12b.md) 的 T01～T10 都已合并并推送：`origin/main` = 757bb1a（2026-12-15：七首曲子、法律页；之前 667dc7a 是 30 个音效文件、购买记录清理、远程表公钥；之前 e1e41ce 是 nightly 覆盖率修复、Dependabot 升级），
CI 部署了服务器和网页；Playgama 目录 2026-12-15 12:20 UTC 更新到 1.0.1+c3a1e96（首屏音乐推迟加载、新封面和横版截图；已推送）；之后又传了 7 张横版截图（各章 Boss、第 5 章战斗、齿轮王图鉴、每日挑战）和 51 秒玩法视频（video 类型，不进目录），截图随 16:19 UTC 的目录更新（同一个包）上了目录，其余平台的包还是旧的；发布顺序见 [release.md](release.md) 第 10 节。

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
| Playgama 目录 | **在线**，构建 c3a1e96（1.0.1+c3a1e96），2026-12-15 12:20 UTC 起（之前 757bb1a，同日 09:05 起；再之前 da29a68，2026-12-03 起） | Playgama 控制台 `get_publications`：存档 `potion-siege-1.0.1-c3a1e96` 的发布 PUBLISHED；本地标签 `playgama-v1.0.1` 在 c3a1e96；[CHANGELOG.md](../CHANGELOG.md)「Live now」。新包不再发收集器事件，数据看控制台遥测 |
| Playgama 沙盒 | c5f65df，2026-10-28 起 | 控制台 `get_publications` |
| 网页 p.gamestao.com | **在线**，1.0.1+757bb1a，2026-12-15 起 | 线上 JS 里的构建号；CI 运行 49500671852 的 deploy-web（之前 667dc7a 由 49496001858 部署） |
| 遥测和存档服务器 ps.gamestao.com | **在线**，机器上的文件 = `origin/main` 667dc7a（2026-12-15） | 三个手装文件 2026-12-13 手装（旧的备份在机器的 `/root/ps-prev-20261213`），2026-12-15 推送前核对哈希和仓库一致；模块由 CI 部署（最近一次 CI 运行 49496001858），容器里每个 `server/*.mjs` 的哈希都和仓库一致。`/c` 204（还没有签名表），`POST /p /f /d /iap` 400（路由在）。`ps-backup` 的异地一步是关的（R2 桶没配） |
| CrazyGames | **未上线**：2026-11-04 提交 Basic Launch，11-05 以「quality」被拒；之后没有再提交 | [crazygames-retro.md](crazygames-retro.md)。1.0.1 包已打好、本地标签 `cg-v1.0.1`，未上传 |
| Yandex Games | **未上传**：仓库、CHANGELOG 和负责人的回复里都没有上传记录（截至 2026-12-11） | 1.0.1 包 `potion-siege-yandex.zip` 已打好（主检出 `ref/release/1.0.1/`）、本地标签 `yandex-v1.0.1`；负责人步骤见 [release.md](release.md) 第 3 节 |
| iOS | TestFlight 1.0 (18)，来自 828c7ed（2026-10-22），AdMob `live` 关；**没有提交 App Review**，App Store 上没有 | [ios.md](ios.md) Release 一节。1.0.1 的网页层 T10 打好、本地标签 `ios-v1.0.1`（**不能推**：推送 `ios-v*` 会开 TestFlight 构建）；真机还没核对测试广告、同意弹窗、沙盒购买和恢复 |
| Android 原生 | 只有调试包（S15，本地 main 5824d47，已推）；**没有 Play 账号**，没上传过 | [android.md](android.md)；1.0.1 网页层 T10 打好（`versionName` 1.0.1、`versionCode` 2，不打标签：S02 的标签只给四个上传平台）；上架步骤 [release.md](release.md) 第 6 节 |
| itch.io / Newgrounds | 打包脚本有；仓库里没有上传记录 | — |

## 2. 系统

「Playgama」一列：该系统的代码在不在线上的 757bb1a 里（`git cat-file -e 757bb1a:<文件>`）；在包里但 Playgama 上关着的，写在括号里。
「已做」一列写合并进本地 `main` 的提交；da29a68 之前的系统写「是」（早已推送）。

| 系统 | 已做 | Playgama | 主要文件 | 备注 |
|---|---|---|---|---|
| 合成、召唤、守墙 | 是 | 在 | `src/sim/battle.ts`、`mergeKind.ts` | — |
| 加速 ×1/×2/×3、自动合成、三星扫荡 | S10 d9d636d + aaf4894、扫荡 8492bd0；已推 | 在 | `src/sim/battleSpeed.ts`、`autoMerge.ts`、`sweep.ts` | 扫荡每天 3 次免费 + 3 次广告，付一场胜利的一半晶石 |
| 关卡长度（第 1～4 关 6/7/8/9 波） | 是 | 在 | `src/sim/waves.ts` | 判据见 live-data-2026-11 §五，真人样本不够 |
| 药水：最早 9 瓶（S18 后共 15 瓶，`HERO_KINDS`；S18 第三批没做，见 plan-2026-12 S18） | 是 | 在 | `src/sim/balance.json`、`heroUnlock.ts` | — |
| 药水：tide、stone、umbra | S18 第一批 c7b64f2，美术 8a616a1；已推 | 在 | `src/sim/kinds2/` | 毒、藤重调（`REPLAY_VERSION` 11） |
| 药水：amber、comet、charm | S18 第二批 bdb52f0；已推 | 在 | `src/sim/kinds2/` | 塔 40/50/70 层或商店 2600～3000 解锁 |
| 指挥官法术（炸弹、冰霜、酸） | 是 | 在 | `src/sim/commander.ts` | 技能卡图标 S08 b4ce50d，已推 |
| 敌人（步兵、快兵、重兵、飞行、发条 + 精英） | 是 | 在 | `src/sim/enemies.ts` | 第 4 章的铁换成炮铜色（T03 a4d7634，`src/view/enemyBake.ts` 的 `METALS[3]`，已推） |
| 新敌人（鼹鼠、盾龟、高跷炮、铜蛋和它孵出的齿轮螨）+ 守住/护送/信标目标关 | S16 5f0276d；已推 | 在 | `src/sim/army/`、`src/sim/goals/` | 护送比相邻关容易（已记在设计稿） |
| 第 2～4 关新敌人登场（debuts） | 是（fdce435，12-04，已推） | 在 | `src/sim/debuts.ts` | 上线后按 live-data-2026-11 §九 判 |
| 首领（钟、三脚架、铁砧、齿轮） | 是 | 在 | `src/sim/bosses.ts` | — |
| 反应 + 配方图鉴 | 是 | 在 | `src/sim/reactions.ts`、`src/view/codex/` | 星级形态、图鉴性格 S08 b4ce50d，已推 |
| 技能三选一 | 是 | 在 | `src/game/skillOffer.ts` | — |
| 章节（5 章 × 10 关） | 是 | 在 | `src/sim/chapters.ts` | — |
| 星级 + 困难模式 | 是 | 在 | `src/sim/stars.ts` | — |
| 每日挑战 | 是 | 在 | `src/sim/challenge.ts`、`daily.ts` | 符文掉落 S19 |
| 炼金塔（无尽）+ 催化剂 | 是 | 在 | `src/sim/endless.ts`、`tower.ts` | 符文掉落 S19 |
| 周突变赛 + 周任务 | 是 | 在 | `src/sim/week.ts`、`weekTower.ts` | Playgama 上没有周榜（平台榜不能按周重置） |
| 药水天赋、实验室、酿造架、重酿 | 是 | 在 | `src/sim/talents.ts`、`rack.ts`、`rebrew.ts` | — |
| 卡和宝箱（收集层） | S17 f755b7c；卡片按存档版本迁移 T05 571ec6c；已推 | 在 | `src/sim/cards.ts`、`cardSave.ts`、`chests.ts`、`src/game/chestFlow.ts` | 存档 2 → 3；`CARDS_VERSION` 3，`parseCards` 按存档版本读 |
| 符文 | S19 013d55f；已推 | 在 | `src/sim/runeSave.ts`、`runeRoll.ts`、`runeMods.ts` | — |
| 限时活动 + 赛季通行证 | S20 9072686；已推 | 在 | `src/sim/live/` | 存档 3 → 4；活动要等远程表的公钥 |
| 网页内购和商店 | S21 eb8faf8；宝箱概率表 T03 a4d7634；已推 | 在 | `src/shop/`、`src/view/home/shopOdds.ts`、`server/iap*.mjs` | 存档 4 → 5；平台后台的商品还没建；Playgama 的订单号取校验回复里的，没有就用收据的 sha256（T01，真校验回不回 `orderId` 没核对过） |
| 社交（分享图、好友码、对决） | S22 24933ac + 868d50a；面板样式和好友名 T03 a4d7634；已推 | 在（Playgama 上隐藏：规则 1.2.5） | `src/social/`、`sheetStyle.ts`、`server/friends.mjs`、`duels.mjs` | Yandex 只开分享图；Playgama 上隐藏（规则 1.2.5，2026-12-12）；HTML 面板按游戏的样式画，好友名 13 种语言 |
| 连败补偿 | 是 | 在 | `src/sim/lossStreak.ts` | — |
| 买东西的节奏（前三局每局两次） | 是（4782aec，12-04，已推） | 在 | `src/sim/buyPace.ts` | — |
| 成就 | 是 | 在 | `src/sim/achievements.ts` | — |
| 新手引导 | 是 | 在 | `src/game/tutorialFlow.ts`、`homeGuide.ts` | 气泡停靠 S01 50cdc5c + 2096f40，已推 |
| 回访提醒、主页「下一件事」 | 是 | 在 | `src/game/returnHooks.ts`、`src/view/home/nextCard.ts` | — |
| 存档 + 服务器副本 | 是 | 在 | `src/save/`、`server/` | Playgama 上只存 Bridge（规则 3.2.1，4d8e5e9，本地 main ca319e3，已推） |
| 排行榜 + 回放证明 | 榜：是；证明 S13 27b0350 + d9a87e2，加固 T01 351558b；已推 | 在 | `src/board/`、`server/proofDesk.mjs`、`proofCheck.mjs` | 证明要服务器装上 `/p`；只认服务器发过的远程表；每个来源地址最多排 10 条，每条查 10 s / 48 MB；每日挑战还没证明 |
| 服务器备份、恢复、部署核对、每小时任务 | S03 d92f5cd + c69f3ef；每小时任务 T01 351558b；已推 | 服务器上已装（2026-12-13，CI 部署） | `server/backup.mjs`、`restore.mjs`、`hourly.mjs`、`ci-deploy.sh` | 等 R2 桶；每小时重试搁下的证明、清理、写榜单 |
| 远程配置和分组 | S12 f24e837 + d942144；已推 | 在 | `server/remoteConfig.mjs`、`src/remote/` | 公钥 2026-12-15 已设，已上线；网页版启动时请求 `GET /c`，服务器还没有表，回 204 |
| 解锁节奏（第 3～8 关每关一样新东西） | T07 0e6e584；已推 | 在 | `balance.json` 的 `alchemy.rack.from`、`autoMerge.ts`、`src/live/lazy.ts`、`pass.json`、`src/shop/catalog.ts` | 酿造架 4、自动合成 6、通行证和活动 7、新手包 8（原来 3/5/5/5），挑战 3、毒 5 不变；时间表在 [design.md](design.md) 第 17 节，`npm run gdd` 生成 |
| 包内远程表（Playgama、Yandex 不请求 `/c`，读包里签名的表） | T08 e2e235b；已推 | 在 | `src/remote/bundled.json`、`remoteStart.ts` | 现在是 `null`；改表要重新出包，步骤见 server/README.md「The table inside the package」 |
| 广告 | 是 | 在 | `src/platform/adPacing.ts` | — |
| 15 种语言 | 是 | 在 | `src/i18n/` | 术语表 [i18n.md](i18n.md)；Playgama 上只取 Bridge 语言，兜底英文（规则 3.4.2）；游戏、文档和法律页的中文都用「晶石」（T03 游戏内，T10 文档和生成块） |
| 隐私页第 6 节（网页内购）、服务条款、经营者信息页 | T08 ac790ab；已推 | 在 | `public/privacy.html`、`terms.html`、`imprint.html`、`src/view/home/legalLinks.ts` | 三页都已填完（2026-12-15：地址、电话、卖方 A＝平台，条款 2026-12-15 生效，无商号/税号/商业登记）；购买记录随存档副本删（14 个月，`iap.prune()`，2026-12-15 上线）；没有律师看过；条款和经营者信息页没有德文版 |
| 活动、内购、社交的总开关（kill switch） | T10 1ff9629；已推 | 在 | `src/sim/killSwitch.ts`、`server/remoteKeys.mjs` 的 `FLAG_DEFAULTS`、`scripts/buildId.mjs` 的 `PS_OFF` | 签名远程表 `flags.events/iap/social` 或构建时 `PS_OFF` 各自单独关；怎么关见 [release.md](release.md) 第 9 节。远程这条要等公钥设好；iOS 的 StoreKit 去广告卡不归 `iap` 管 |
| 隐私同意 | 是 | 在 | `src/view/home/consentPanel.ts` | Yandex 上不显示（bbb4a87，已推，不在 da29a68） |
| 遥测 | 是 | 在 | `src/analytics/`、`server/collector.mjs` | 字典 [events.md](events.md)；Playgama 上只走 Bridge 统计，我们的收集器只收上传（规则 1.2.4，2026-12-12）；`chest_open` 和 `npm run report` 的「System reach」表 T04 5f8282a，已推，Bridge 上没有这些事件（[events.md](events.md) 6.4） |
| 美术：切图骨骼、药水性格、视觉打磨 | 是 | 在 | `src/view/` | 战场可读性 S09 a09545e，已推 |
| 宽屏横置战场 | 是 | 在 | `src/game/battleLayout.ts` | — |
| 音频：合成音 + 反应音效 | 是 | 在 | `src/audio/` | 七首曲、换场淡变、音量滑块 S06 0677d07 + 5d317f5，已推；Playgama 文件音频路径 84eee63（本地 main ca319e3，已推）；30 个音效 2026-12-15 换成 Kenney CC0 文件（`tools/game_sfx.sh`，已上线网页），七首曲子 2026-12-15 也换成 OpenGameArt CC0 文件（`public/music/`，来源见 `ref/design/sound-list.md`），Playgama 上不再合成 |
| 奖励演出 | S07 79b8e38 + dc33e20；已推 | 在 | `src/view/reward/`、`src/game/rewardFlow.ts` | — |
| 故事（墨里克开场白、章节卡、首领台词） | S11 7d43ccc；已推 | 在 | `src/game/storyBeats.ts`、`src/i18n/story/` | [world.md](world.md) |
| 屏幕状态机 | S14 7f2f289；已推 | 在 | `src/game/screen.ts` | — |
| 懒加载失败提示、结算界面懒加载 | T02 7a6a5d6；已推 | 在 | `src/core/lazyChunk.ts`、`src/view/netNote.ts`、`src/view/overlay/endBoard.ts`、`bareEnd.ts` | 懒块加载失败按 2/4/8/16/30 s 重试，并用 15 种语言提示；结算界面的块没到时先显示简版 |
| 键位、无障碍 | S10 d9d636d；已推 | 在 | `src/game/keys.ts`、`src/view/access.ts`、`kindMarks.ts` | 「游玩与辅助」面板；Esc 各平台都不响应（规则 1.5.2）；Playgama 上按 Bridge `device.type` 决定显不显示按键表 |
| 安卓壳 | S15 5824d47 + 1c1cdb0；已推 | — | `android/`、`src/platform/android/` | 调试包 |

## 3. 工程

| 项 | 状态 |
|---|---|
| `npm run check`：类型、lint、文件 ≤ 500 行、行宽 ≤ 160、单元测试、文档生成核对、五个平台构建 | S00 起在 `main`；T09 起 CI 的 `check` 30 分钟超时（runner 上约 6 分钟），`deployScript.test.ts` 在单独的 `deploy-script` 任务里跑（不挡部署），本地 `npm run check` 照旧全跑；2026-12-13 T10 在 1.0.1（T01～T08 和总开关合并后）全量跑过：467 个文件 4099 条测试全过，没有超时，结果见 [CHANGELOG.md](../CHANGELOG.md)「1.0.1」 |
| 主包预算 | gzip 318 KB（`scripts/bundleBudget.mjs`）。T02 把各平台主包减了约 10.4 KB，Android 317.9 → 307.4；各构建的实际大小见 CHANGELOG「1.0.1」 |
| 覆盖率 | 有下限和夜间任务；数字看 `npm run coverage` |
| 冒烟、画面回归 | `npm run smoke`（网页、CrazyGames、iOS、Playgama、Yandex、Android 六个包，平台 SDK 和 Android 壳的桥用假实现；Android 是 T09 加的）在 CI 每次推送跑；`npm run visual` 20 张基准图（`visual/win32/`，负责人机器上的，2026-12-11 为 S20 的通行证按钮重做了主页 11 张）；T10 在 1.0.1（0fcc5cc）上画面 20/20 和基准一样，没重做；冒烟 5/5，每个包单独跑。`nightly-browser.yml` T09（2026-12-13）起在 GitHub 的机器上跑：runner 用自己的一套基准图 `visual/win32-ci/`（`VISUAL_OS=win32-ci`，20 张里 17 张和 `visual/win32` 一模一样，三张泰文只差字的抗锯齿），可以在任何分支上手动跑，更新方法在工作流文件头 |
| 发布标识 | 1.0.1（T10）；每个平台包一个本地标签 `<平台>-v<版本>`，不推送（S02）；1.0.0 和 1.0.1 的标签都在本地 |
| 回放版本 | `REPLAY_VERSION` 12（`src/sim/replay.ts`）：11 来自毒、藤重调 589cd5b，12 来自 S19 符文 18e6de9；版本不同的回放放不了，服务器的证明也认不了（`runProof.ts`） |
| 存档版本和迁移链 | `SAVE_VERSION` 5（`src/sim/metaSchema.ts`），旧档一路迁上来：1（没有版本号的老档）→ 2（da29a68 和更早的线上包就是 2）→ 3 S17 卡和宝箱 24e3c38 → 4 S20 活动和通行证 c1474ab → 5 S21 内购 e1a1a51。S19 符文没有升版本。`src/sim/saveChain.test.ts` 用线上真实形状的 1 号（bb62eb5）和 2 号（da29a68）存档样本（`src/sim/saveFixtures/`）一路迁到 5（T05） |
| 大文件 | 每个文件 ≤ 500 行；T05 把 `src/sim/battle.ts`（500 → 428，拆出 `battleCommands.ts`）和 `BattleView.ts`（499 → 326，拆出 `battleView/battleEvents.ts`）从上限拉了回来 |
| 服务器手装哈希 | [release.md](release.md) 第 7 节，2026-12-13 按 1a348f7 重算（`collector.mjs` 因 T09 导出 `desk` 变成 bfcf8584…，`remoteKeys.mjs` 328d7d6d…），`restore.mjs` 2026-12-14 按 47c29e8 改成 ab0f2c8c…；`iap.mjs` 2962e48a…、`collector.mjs` e4dd5bda…（2026-12-15）；机器上的三个手装文件和模块都和 667dc7a 一致（2026-12-15 核对） |
| 变异测试 | 手动，`npm run mutate`，约 1.5 小时；S23（2026-12-11）机器忙、约 5 小时没跑完，没有新分数；上一次 src/sim 约 89.8% |

## 4. 怎么更新这张表

- 合并一个会话后：在第 2 节写上合并提交号。推送后把「未推」去掉。
- 发一个平台后：改第 1 节，写上构建的提交号和日期，改 CHANGELOG「Live now」；「Playgama」一列按新构建重新核对：

```powershell
git cat-file -e <构建提交>:src/sim/debuts.ts
```

- 查不实的，写清楚缺的是哪条证据，不猜。
