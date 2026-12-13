# 文档索引

**常青。** 加、删、改名一份文档时同步改这里。最后核对：2026-12-13（第二轮 T01～T05 合并之后）。

## 1. 阅读顺序

新人按这个顺序读，读完前四份就能说清游戏现状：

1. **本页**：有哪些文档，哪些还算数。
2. **[README.md](../README.md)**：游戏是什么、在哪些平台、怎么跑、命令表、代码目录。
3. **[design.md](design.md)**：游戏设计总表，规则和全部数字（数字由脚本生成）。
4. **[STATUS.md](STATUS.md)**：每个系统做没做、上没上线、还缺什么。

然后按要做的事读：

| 要做的事 | 读 |
|---|---|
| 改故事、台词 | [world.md](world.md)、[i18n.md](i18n.md) |
| 改玩法、数值 | [design.md](design.md)、[onboarding-plan.md](onboarding-plan.md)、[spells.md](spells.md)，再看 `ref/design/` 里对应的平衡报告 |
| 改画面 | [style.md](style.md)、[art-plan.md](art-plan.md)、[devices.md](devices.md) |
| 改声音 | [audio.md](audio.md) |
| 加文字、翻译 | [i18n.md](i18n.md) |
| 加事件、读数据 | [events.md](events.md)，然后 data-check 技能 |
| 发版本 | [release.md](release.md)、[store-listing.md](store-listing.md)、[store/README.md](../store/README.md)、[ios.md](ios.md)、[android.md](android.md)、[CHANGELOG.md](../CHANGELOG.md) |
| 接下来做什么 | [plan-2026-12b.md](plan-2026-12b.md)、[STATUS.md](STATUS.md) |
| 为什么现在是这样 | `ref/design/` 里按日期的报告和 S16～S22 的设计稿（第 3 节）、[plan-2026-12.md](plan-2026-12.md) 和 [plan-2026-12b.md](plan-2026-12b.md) 各节的「结果」 |

## 2. `docs/` 和 `ref/design/` 的分工

| | `docs/` | `ref/design/` |
|---|---|---|
| 放什么 | 现在为真的规范：规则、数字、清单、现状 | 按日期的报告：数据分析、平衡复查、审查、调研、方案 |
| 什么时候改 | 改代码时同步改；过时了就改正文 | 写完正文不再改。过时了在顶部加一行「快照」或「已被取代」说明，正文里只加「（日期 补：…）」 |
| 文件名 | 按主题：`events.md`、`style.md` | 主题加年月：`live-data-2026-11.md` |
| 结论去哪 | — | 报告的结论成了规则，就写进 `docs/` 的对应文档，报告里留链接 |

另外：

- `<!-- gdd:begin 名字 -->` 和 `<!-- gdd:end 名字 -->` 之间是生成的内容，别手改。改了源头（`balance.json`、收集器白名单、调色板、语言表）后跑 `npm run gdd`；`npm run check` 里的 `check:gdd` 会在没重新生成时失败。生成脚本在 `scripts/gdd/`。
- `ref/` 被 `.gitignore` 忽略，`ref/design/` 里的 Markdown 要 `git add -f` 才进版本库。`ref/store/` 等素材只在主检出里，不进 git。
- 新文档用中文写；英文的老文档（ios、perf、spells、store-listing、README）保持英文。

## 3. 全部文档

**常青** = 现在为真，跟着代码改。**快照** = 写于某一天的报告，正文反映当时；结论里还算数的已搬进常青文档。**已被取代** = 只留作历史，按指向的文档为准。

### `docs/`

| 文档 | 状态 | 内容 |
|---|---|---|
| [INDEX.md](INDEX.md) | 常青 | 本页 |
| [STATUS.md](STATUS.md) | 常青 | 平台和系统的「已做 / 已上线 / 未做」 |
| [design.md](design.md) | 常青（数字生成） | 药水、敌人、首领、反应、天赋、模式、经济 |
| [events.md](events.md) | 常青（事件表生成） | 事件字典、信标、收集器接口、爬虫规则、指标定义 |
| [release.md](release.md) | 常青 | 各平台的发布清单（含 Android），外加网页和压缩包；第 7 节服务器手装哈希，第 9 节总开关（活动、内购、社交），第 10 节 1.0.1 发布顺序 |
| [style.md](style.md) | 常青（色板生成） | 美术和 UI 规范：光影、角色、材质、字和对比度、动效、性能、色板 |
| [i18n.md](i18n.md) | 常青（术语表生成） | 15 种语言、写新文字的规则、术语表 |
| [audio.md](audio.md) | 常青 | 现有的声音、设置、缺口 |
| [devices.md](devices.md) | 常青 | 测过的真机和模拟环境 |
| [art-plan.md](art-plan.md) | 常青（v3）；「v1」一节是旧稿 | 活药水、发条军团、出图和抠图流程 |
| [onboarding-plan.md](onboarding-plan.md) | 常青（2026-12-07 对过代码） | 前三关、引导手势 |
| [spells.md](spells.md) | 常青 | 指挥官法术 |
| [world.md](world.md) | 常青 | 世界观、墨里克、开场白、章节卡、首领台词、敌人特性 |
| [store-listing.md](store-listing.md) | 常青 | 商店文字、封面、视频；Playgama 上传步骤和当前构建 |
| [ios.md](ios.md) | 常青 | iOS 壳、广告、内购、热更新、上架步骤 |
| [android.md](android.md) | 常青 | Android 壳：调试包、桥、广告和同意、提醒、页面来源 |
| [plan-2026-12b.md](plan-2026-12b.md) | 常青，直到这一轮做完 | 2026-12-12 核对后的第二轮：11 个会话分三波，和「这一轮不做的」 |
| [plan-2026-12.md](plan-2026-12.md) | 快照（2026-12-07 写，S23 做完于 2026-12-11） | 第一轮的 24 个会话 S00～S23，每节末尾的「结果」记做了什么、和计划哪里不同 |
| [perf.md](perf.md) | 快照（2026-10-22 起的几轮测量） | 加载和每帧开销的前后对比；测法仍可用 |
| [crazygames-retro.md](crazygames-retro.md) | 快照（2026-12-08） | CrazyGames 被拒复盘；重新提交后在末尾补结果 |
| [retention-teardown.md](retention-teardown.md) | 快照（2026-10-13） | 另一款游戏的留存和商业化拆解 |

### `ref/design/`

| 文档 | 状态 | 内容 / 现在看哪里 |
|---|---|---|
| [playgama-rules-audit.md](../ref/design/playgama-rules-audit.md) | 快照（2026-12-11） | Playgama 规则 3.3.2（代码合成声音）、3.2.1（只用 Bridge 存档）和相邻规则的审计；店主决定、文件音频通路（懒加载块）、3.2.1 已做的改法和 `/s` 只关读回的偏离、给 Playgama 的问题 |
| [s16-enemies-goals.md](../ref/design/s16-enemies-goals.md) | 快照（2026-12-08 设计，第八节 12-09 实现结果） | 四种新敌人、三种目标关的设计和标定；现行数字看 [design.md](design.md) 和 `src/sim/army/army.json` |
| [s17-collection.md](../ref/design/s17-collection.md) | 快照（2026-12-08 设计，第十三节实现结果） | 药水卡、稀有度、宝箱、保底、碎片、存档 2→3 迁移、经济模拟 |
| [s18-units-batch1.md](../ref/design/s18-units-batch1.md) | 快照（2026-12-09，第十一节实现结果） | 潮、岩、影：数值、反应、天赋、技能卡、组合强度、主包计划 |
| [s18-units-batch2.md](../ref/design/s18-units-batch2.md) | 快照（2026-12-10，第十二节实现记录） | 琥珀、彗、魅：塔层解锁、反应、组合强度、主包计划 |
| [s19-runes.md](../ref/design/s19-runes.md) | 快照（2026-12-10，第十三节实现结果） | 6 种符文 × 4 档、3 个槽、掉率、精炼、强度上限、存档 |
| [s20-events-pass.md](../ref/design/s20-events-pass.md) | 快照（2026-12-10，第十三节实现结果） | 限时活动框架（签名表）、赛季通行证、时钟安全、存档字段 |
| [s21-web-iap.md](../ref/design/s21-web-iap.md) | 快照（2026-12-11，第十五节实现结果） | 网页内购：各平台接口和规则、6 个商品、掉单恢复、服务器账本；第十三节是负责人的步骤 |
| [s22-social.md](../ref/design/s22-social.md) | 快照（2026-12-09，第十一节实现做法） | 分享图、好友码、异步对决、隐私、主包成本、服务器接口 |
| [sound-list.md](../ref/design/sound-list.md) | 常青（2026-12-11） | 要换成文件的 7 首曲子、30 个音效：用处、长度、听感；怎么放进来 |
| [long-term-plan.md](../ref/design/long-term-plan.md) | 快照（2026-11-05） | 反应、图鉴、天赋、实验室、酿造架、炼金塔、重酿、周突变赛的方案；都已做完，现行规则看 [design.md](design.md) |
| [visual-polish-plan.md](../ref/design/visual-polish-plan.md) | 快照（2026-12-03） | 质感五条线；第 1 节已升格为 [style.md](style.md) |
| [live-data-2026-11.md](../ref/design/live-data-2026-11.md) | 快照（2026-11-27 数据，12-04 补第九节） | 20 个真人的漏斗、第一关砍短、第 2 关新东西的判据 |
| [platforms-2026-12.md](../ref/design/platforms-2026-12.md) | 快照（2026-12-04） | Yandex 上架步骤、CrazyGames 重新提交规则、Poki；清单已搬进 [release.md](release.md) |
| [live-data-2026-10.md](../ref/design/live-data-2026-10.md) | 快照（2026-10-17） | 第一批线上数据和后期平衡 |
| [balance-review-2026-10.md](../ref/design/balance-review-2026-10.md) | 快照（2026-10-22） | 平衡复查 |
| [crystal-economy.md](../ref/design/crystal-economy.md) | 快照（2026-10-17） | 晶石经济和 `npm run economy`；现行数字看 [design.md](design.md) |
| [stars-hard-modes.md](../ref/design/stars-hard-modes.md) | 快照（2026-10-22） | 星级和困难模式 |
| [targeting-prefs.md](../ref/design/targeting-prefs.md) | 快照（2026-10-22） | 每瓶药水挑哪个敌人 |
| [ui-palette-audit.md](../ref/design/ui-palette-audit.md) | 快照（2026-10-22） | UI 和配色审查；色板和对比度规则已进 [style.md](style.md) |
| [onboarding-check.md](../ref/design/onboarding-check.md) | 快照（2026-10-22 ～ 27） | 新手流程几轮检查；现行规则看 [onboarding-plan.md](onboarding-plan.md) |
| [mode-sweep-2026-10.md](../ref/design/mode-sweep-2026-10.md) | 快照（2026-10） | 全模式扫测 |
| [memory-audit.md](../ref/design/memory-audit.md) | 快照（2026-10-22） | 内存和每帧开销检查 |
| [crazygames-launch-check.md](../ref/design/crazygames-launch-check.md) | 快照（2026-10-17） | 对照 CG 文档的上架检查；重新提交前再过一遍，见 [release.md](release.md) |
| [playtest-plan.md](../ref/design/playtest-plan.md) | 快照（2026-10） | 上 CG 之前的小规模试玩方案；指标口径已进 [events.md](events.md) |
| [next-content.md](../ref/design/next-content.md) | **已被取代**（2026-10-16） | 三个内容候选，后来都做了；看 [design.md](design.md) |

### 其他

| 文档 | 状态 | 内容 |
|---|---|---|
| [README.md](../README.md) | 常青 | 入口：平台、命令、目录、遥测的接线、部署 |
| [CLAUDE.md](../CLAUDE.md) | 常青 | 文件长度、lint、行宽规则 |
| [server/README.md](../server/README.md) | 常青 | 收集器的容器和部署 |
| [ref/mutation-sim.md](../ref/mutation-sim.md) | 快照（2026-10-28） | `src/sim` 的变异测试 |
| [CHANGELOG.md](../CHANGELOG.md) | 常青 | 每个版本改了什么、各平台线上是哪个提交（S02 建立） |
| [store/README.md](../store/README.md) | 常青 | 商店文字的目录（15 种语言，每个字段一个文件）和字数上限 |
