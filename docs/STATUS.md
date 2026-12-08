# 现状表

**常青，每次合并或上线后更新。** 最后核对：2026-12-08，本地 `main` 上 S00 之后（origin/main = d0710e9）。

这张表取代散落在各份报告里的「还没做」「未合并」清单。规则：

- **已做** = 代码在 `main` 上。
- **已上线**只写能从仓库、`ref/design/` 报告或 git 历史查实的。查不实的写「未知」，不猜。
- **未做**指向 [plan-2026-12.md](plan-2026-12.md) 里的会话编号（S01～S23）。

## 1. 平台

| 平台 | 状态 | 证据 |
|---|---|---|
| Playgama 目录 | **在线**，构建 da29a68（2026-11-30 的提交），2026-12-03 起 | [store-listing.md](store-listing.md) 的 Playgama 一节。da29a68 之后 `main` 上还有 97 个提交没上去，包括 12-04 以后的全部改动（见第 2 节「Playgama」一列） |
| 网页 p.gamestao.com | 未知 | `ci.yml` 在推送 `main` 且 `WEB_DEPLOY_ENABLED=true` 时部署；变量开没开、最近一次部署成没成功，仓库里查不到 |
| 遥测和存档服务器 ps.gamestao.com | 2026-11-27 时在收数据；之后未知 | live-data-2026-11 读的是它的数据。12-04 的加固（f97b427、434f149 等）是否装上：未知 |
| CrazyGames | **未上线**：2026-11-04 提交 Basic Launch，11-05 被拒 | [crazygames-retro.md](crazygames-retro.md) |
| Yandex Games | 构建已做（`npm run build:yandex`，2026-12-04）；提交和上线：未知 | 仓库里没有提交记录；负责人的步骤在 `ref/design/platforms-2026-12.md` |
| iOS | TestFlight 1.0 (18)，来自 828c7ed（2026-10-22），`live` 关；App Store：未知 | [ios.md](ios.md) Release 一节。测试广告、同意弹窗、沙盒购买和恢复还没核对；第 3 步写着「In review」，没有结果记录 |
| itch.io / Newgrounds | 打包脚本有；上线：未知 | — |
| Android 原生 | 调试包（S15，2026-12-08）：AdMob 演示单元、UMP、提醒、存档镜像、震动；没有 Play 账号、正式签名、Play Games、商店、热更新 | [android.md](android.md)；上架步骤 [release.md](release.md) 第 6 节 |

## 2. 系统

「Playgama」一列：该系统的代码在不在 da29a68 里（`git cat-file -e da29a68:<文件>`）。

| 系统 | 已做 | Playgama | 主要文件 | 未做 / 下一步 |
|---|---|---|---|---|
| 合成、召唤、守墙 | 是 | 在 | `src/sim/battle.ts`、`mergeKind.ts` | 加速 ×1/×2/×3、通关第 5 关后的自动合成：S10，本地 `main`，未推（`src/sim/battleSpeed.ts`、`autoMerge.ts`）；三星关扫荡（每天 3 次免费 + 3 次广告，付一场胜利的一半水晶，`src/sim/sweep.ts`）同属 S10 |
| 关卡长度（第 1～4 关 6/7/8/9 波） | 是 | 在 | `src/sim/waves.ts` | 判据见 live-data-2026-11 §五，真人样本未够 |
| 9 瓶药水（奥术、火、冰、雷、毒、风、光、金属、藤蔓） | 是 | 在 | `src/sim/balance.json`、`heroUnlock.ts` | 新单位：S18；中期养成：S19 |
| 指挥官法术（炸弹、冰霜、酸，拖或点） | 是 | 在 | `src/sim/commander.ts` | 图标：S08 |
| 敌人（步兵、快兵、重兵、飞行、发条 + 精英） | 是 | 在 | `src/sim/enemies.ts` | 敌人和关卡变化：S16 |
| 第 2～4 关新敌人登场（debuts） | 是 | **不在**（fdce435，12-04） | `src/sim/debuts.ts` | 上线后按 live-data-2026-11 §九 判 |
| 首领（钟、三脚架、铁砧、齿轮） | 是 | 在 | `src/sim/bosses.ts` | — |
| 反应 + 配方图鉴 | 是 | 在 | `src/sim/reactions.ts`、`src/view/codex/` | 星级形态 + 九种性格：S08 已做（本地 main） |
| 技能三选一 | 是 | 在 | `src/game/skillOffer.ts` | 51 张卡都有图标：S08 已做（本地 main） |
| 章节（5 章 × 10 关）和章节场地 | 是 | 在 | `src/sim/chapters.ts` | — |
| 星级 + 困难模式 | 是 | 在 | `src/sim/stars.ts` | — |
| 每日挑战 | 是 | 在 | `src/sim/challenge.ts`、`daily.ts` | — |
| 炼金塔（无尽）+ 催化剂 | 是 | 在 | `src/sim/endless.ts`、`tower.ts` | — |
| 周突变赛 + 周任务 | 是 | 在 | `src/sim/week.ts`、`weekTower.ts` | Playgama 上没有周榜（`src/board/bridgeBoard.ts` 跳过 weekly） |
| 药水天赋、实验室、酿造架、重酿 | 是 | 在 | `src/sim/talents.ts`、`rack.ts`、`rebrew.ts`、`economy.ts` | 收集层：S17 |
| 连败补偿 | 是 | 在 | `src/sim/lossStreak.ts` | — |
| 买东西的节奏（前三局每局两次） | 是 | **不在**（4782aec，12-04） | `src/sim/buyPace.ts` | 同上，§九 |
| 成就 | 是 | 在 | `src/sim/achievements.ts` | — |
| 新手引导（手势、提示、引导步骤） | 是 | 在（12-05 ～ 07 的打磨不在） | `src/game/tutorialFlow.ts`、`homeGuide.ts` | 气泡遮挡已修（S01，本地 `main`，未推） |
| 回访提醒、主页「下一件事」 | 是 | 在 | `src/game/returnHooks.ts`、`src/view/home/nextCard.ts` | 限时活动、通行证：S20 |
| 存档 + 服务器副本 | 是 | 在（12-04 的设备绑定 f97b427 不在） | `src/save/`、`server/` | 存档版本 2 → 3：S17 |
| 排行榜（平台榜 + 自己的 /l） | 是 | 在 | `src/board/`、`server/leaderboard.mjs` | 防伪（S13，本地 `main`，未推，服务器未部署）：无尽和周榜前 50 名要回放证明（`POST /p`、`server/proofDesk.mjs`、`src/board/proofSend.ts`），星星榜跳变扣住；旧版本客户端不发证明，新的无尽和周榜成绩不再进 `/l`。见 `server/README.md`「Proofs」 |
| 服务器备份、恢复、部署核对 | 是（S03，本地 `main`，未推） | 不在（服务器端） | `server/backup.mjs`、`restore.mjs`、`ci-deploy.sh` | 负责人：建 R2 桶（欧盟）和密钥、手装三个文件后再推、用 R2 跑一次恢复演练；隐私政策改动待审。见 `server/README.md` |
| 广告（看广告换水晶、复活、插屏） | 是 | 在 | `src/platform/adPacing.ts` | — |
| 内购 | 只有 iOS | — | `src/platform/ios/` | 网页内购和商店：S21 |
| 15 种语言 | 是 | 在 | `src/i18n/` | 术语表：[i18n.md](i18n.md) |
| 隐私同意 | 是 | 在 | `src/view/home/consentPanel.ts` | Yandex 上不显示（bbb4a87，不在 da29a68） |
| 遥测 | 是 | 在（`session_end` 带界面 e2518f7 不在） | `src/analytics/`、`server/collector.mjs` | 字典：[events.md](events.md) |
| 美术：切图骨骼、药水性格、视觉打磨 A～E | 是 | 在 | `src/view/` | 12-05 ～ 07 的对比度和德语排版不在；战场可读性（普通敌人描边、地面细节烘焙、粒子贴图集、暴击和高额伤害金色弹跳数字）：S09，本地 `main`，未推 |
| 宽屏横置战场 | 是 | 在 | `src/game/battleLayout.ts` | — |
| 音频（合成音 + 反应音效） | 是（本地 `main`，未推） | 在 | `src/audio/` | 线上只有工坊、战斗两首和旧音效；七首曲、换场淡变、新音效、音量滑块、压低音乐在 S06。见 [audio.md](audio.md) |
| 奖励演出 | 是（本地 `main`，未推） | 不在 | `src/view/reward/`、`src/game/rewardFlow.ts` | 开箱、解锁、星星用 S06 的提示音；晃动和滚动无声 |
| 故事和角色（墨里克开场白、章节卡、首领台词） | 是 | **不在** | `src/game/storyBeats.ts`、`src/i18n/story/` | S11，本地 `main`，未推。见 [world.md](world.md) |
| 远程配置和分组实验 | 是 | **不在** | `server/remoteConfig.mjs`、`server/remoteKeys.mjs`、`src/remote/`、`src/sim/remote.ts` | S12，本地 `main`，未推。公钥未设（`REMOTE_PUBLIC_KEY = null`）前游戏不拉表；负责人步骤见 `server/README.md`「Remote config」 |
| 屏幕状态机 | 未做（现在靠 `src/game` 里的流程函数） | — | — | S14 |
| 社交 | 未做 | — | — | S22 |
| 键位、无障碍 | 是（本地 `main`，未推） | 不在 | `src/game/keys.ts`、`src/view/access.ts`、`kindMarks.ts`、`src/view/home/comfortPanel.ts` | 设置里的「游玩与辅助」面板：自动合成、色盲形状标记、大字号、桌面键位表 |

## 3. 工程

| 项 | 状态 |
|---|---|
| `npm run check`：类型、lint、文件 ≤ 500 行、行宽 ≤ 160、单元测试、文档生成核对 | 在 `main` 上，CI 每次推送都跑 |
| 覆盖率 | 有下限和夜间任务（bf2c391）；数字看 `npm run coverage` |
| 冒烟测试、画面回归 | 冒烟（`npm run smoke`）在 CI 每次推送跑：网页、CrazyGames、iOS、Playgama、Yandex 五个包，平台 SDK 用假实现；画面回归 `npm run visual` 20 张基准图（`visual/win32/`），连同 contextloss、memruns、framecost、firstframe 在 `nightly-browser.yml` 每晚跑。每晚任务还没在 GitHub 的机器上跑过：第一次若因字体或 Chrome 版本整片变红，手动跑一次勾 `update`，下载产物提交 |
| 发布标识、包体预算 | S02（进行中） |
| 变异测试 | 手动，`npm run mutate`，约 1.5 小时 |

## 4. 怎么更新这张表

- 合并一个会话后：把它那行从「未做」改成「已做」，写上提交号。
- 发一个平台后：改第 1 节，写上构建的提交号和日期；「Playgama」一列按新构建重新核对：

```powershell
git cat-file -e <构建提交>:src/sim/debuts.ts
```

- 查不实的就写「未知」。
