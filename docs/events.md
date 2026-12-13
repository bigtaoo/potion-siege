# 事件字典

常青文档。玩家遥测的唯一说明：发什么、存什么、指标怎么算、哪些行算爬虫。指标口径和爬虫规则只写在这里，别的文档引用本页。

表格由 `npm run gdd` 从 `server/collector.mjs` 的白名单（`EVENTS`、`BEACONS`、`HOSTS`）生成，不要手改；`npm run check` 里的 `check:gdd` 在白名单变了而本页没重生成时失败。白名单加了事件，要先在 `scripts/gdd/events.ts` 的 `EVENT_NOTES` 里写一句说明，否则生成会报错。

## 1 一条事件长什么样

游戏端（`src/analytics/analytics.ts` 的 `TrackedEvent`）每条事件都带这些字段，收集器只留这些，类型不对或多出来的键都丢掉：

| 字段 | 含义 |
| --- | --- |
| `name` | 事件名，必须在下表白名单里 |
| `uid` | 匿名玩家 id，同一设备或账号跨会话不变 |
| `sid` | 会话 id，每次加载页面新起一个 |
| `ts` | 设备时钟毫秒。按天统计都用它，不用收集器的接收时间（一批事件共用一个接收时间） |
| `day` | 距这个玩家第一次会话的自然日数，0 = 安装当天。D1/D7 由它算 |
| `session` | 第几次会话，1 = 第一次 |
| `build` | 构建号 |
| `platform` | 宿主平台 |
| `src` | 玩家最初从哪来（`src/analytics/source.ts`）：`?src=` 标签、来源站点、`direct`，或记录来源之前的老玩家 `unknown` |
| `bucket` | 远程配置分组，0～9，第一次启动时定下并存在本机（`mb.player`）：那时已有 `uid` 就用它的哈希（`server/remoteKeys.mjs` 的 `bucketOf`），否则随机抽一个，所以还没回答隐私问题的玩家从第一次启动就在自己的分组里；还没有 `uid` 的事件不带，同意后补上 |
| `cfg` | 这次启动生效的远程配置：表的 `id`，命中分组覆盖时是 `id:分组段`（如 `ramp5:0-4`）；没有表时不带。`npm run report -- --buckets` 按它和 `bucket` 出对比表（`scripts/bucketReport.mjs`） |
| `props` | 各事件自己的参数，见下表 |

收集器还会给每行补上国家（Cloudflare 的 `CF-IPCountry`，两位字母），从不存 IP 地址。字符串去掉控制字符、最长 200 字，单条超过 4 KB 丢弃。玩家在隐私询问里说「不」之后，什么都不发（隐私政策 `public/privacy.html` §2）。

## 2 事件白名单

<!-- gdd:begin events -->
| 事件 | 何时发、带什么 |
| --- | --- |
| `ad_challenge` | 看广告换挑战次数：`ok` |
| `ad_midgame` | 两局之间插屏广告播了 |
| `ad_offer` | 战中广告按钮出现：`placement`（revive/reroll/double）、`run`、`wave` |
| `ad_paced` | 插屏因间隔未到被跳过：`secs` |
| `ad_result` | 激励广告结果：`placement`（战中 revive/reroll/double，主页扫荡 sweep）、`ok` |
| `ad_shop` | 商店看广告领水晶：`ok` |
| `alive` | 心跳，页面可见时每隔一段发一次：`vis` 与所在界面 |
| `anomaly` | 帧率或内存异常时的快照 |
| `battle_start_tap` | 点开战：`stage`、`from`、`run` |
| `cast` | 指挥官法术施放：`skill`（bomb/frost/acid）、`how`（拖/点/自动）、命中数 `hits` |
| `challenge_end` | 每日挑战结束：`day`、`wave`、`tier`、`gain`、`attempt` |
| `challenge_start` | 每日挑战开始：`day`、`stage`、`mods`、`ad`、`streak` |
| `chest_open` | 开一个宝箱（S17，每箱一条，开箱演出那一刻）：`id`（starter/wood/…）、`cards`（含转碎片的）、`shards`、`pity`、`run` |
| `crystals` | 一局结算拿到水晶：`gain`、`total`、`stage`、`first`、`share`；×2 广告时 `double` |
| `daily_claim` | 领每日登录、任务、欢迎礼或扫荡（item 为 sweep / sweep_ad）：`item`、`crystals`、`total` |
| `dialog` | 弹窗：`id`（login/welcome/remind…）、`action`（open/claim/yes/no）、`auto` |
| `duel_answer` | 应战对决打完：`wave`、`secs`、`whole`（打到结束而不是中途离开） |
| `duel_send` | 无尽结果发对决给好友（S22）：`to`（人数）、`wave` |
| `endless_end` | 无尽结束：`wave`、`best`、`record`、`gain`、`milestones`、`revived` |
| `endless_start` | 无尽开始：`best`、`runs` |
| `event_buy` | 活动商店买一件（S20）：`ev`、`item`（商品种类，如 crystals）、`n`（一份给多少）、`price`（活动币） |
| `event_end` | 活动结束，回主页时记一次（S20）：`ev`、`coins`（剩下的币）、`crystals`（按 2 币 = 1 水晶换成的） |
| `event_open` | 活动面板打开（S20），面板里每个活动一行：`ev`（活动 id） |
| `event_run` | 一场活动战斗结算（S20）：`ev`、`won`、`coins`（这场给的活动币，过了当天给币场次为 0） |
| `feedback` | 评分提交：`rating`、`text` |
| `feedback_shown` | 网页版第 3 局后的一次性评分问题出现 |
| `feedback_skip` | 评分被关掉：`how` |
| `first_input` | 每个存档第一次点按或按键：`t`（会话秒）。机器人过滤的另一半依据 |
| `first_merge` | 第一次合成：`t`、`wave` |
| `first_star<n>` | 第一次合出 n 星（n ≥ 3）药水：`t`、`run` |
| `first_summon` | 每个存档第一次召唤：`t` |
| `first_ultimate` | 第一次出现终极卡（offer 的 reason=ultimate）：`t`、`wave` |
| `first_upgrade` | 第一次出现升级卡（战中 offer 的 reason=upgrade）：`t`、`wave` |
| `first_win` | 第一次胜利：`run` |
| `friend_add` | 加好友（S22）：`how`（code 输入好友码 / invite 邀请链接）、`friends`（加后人数） |
| `guide_step` | 主页引导手每一步：`id`、`chapter`、`waitS`、`result`、`run` |
| `hint_upgrade_button` | 第一次在药水页看到升级提示 |
| `hint_upgrade_done` | 按提示升级了：`bought` |
| `hint_upgrade_tab` | 第一次在别的页看到指向药水页的升级提示 |
| `home_view` | 进主页或切页：`tab`、`from`（enter/tab） |
| `iap` | 内购：iOS 去广告卡 `op`（buy/restore）、`outcome`；网页商店（S21）另有 `product`、`host`（playgama/yandex），`op` 为 buy/settle/restore，buy 的 `outcome` 为 granted/cancelled/failed…，settle/restore 每发一件记一条 granted |
| `idle_hint` | 闲置提示：`where`（home/battle）、`target`、`result`（shown/followed…） |
| `language` | 玩家换语言：`lang`、`from` |
| `lineup` | 换上阵药水：`out`、`in` |
| `meta_buy` | 工坊或药水升级花水晶：`item`、`level`、`crystals` |
| `pass_claim` | 领一级通行证奖励（S20）：`lv`（1–30）、`season`（赛季号） |
| `perf` | 帧率采样，离开、结束、退出战斗时：帧时长分位、长任务等 |
| `privacy` | 同意面板或设置里切换数据收集：`on`、`from`（ask/settings） |
| `rebrew` | 重酿：`essence`、`peak`、`count` |
| `result_action` | 结算页上的选择：`action`、`tab`、停留 `secs` |
| `result_shown` | 结算页出现：`stage`、`won`、`next`、`challenge` |
| `run_end` | 战斗结束（胜或负）：整局摘要（stage、wave、result、wall、kills、秒数等） |
| `run_hidden` | 战斗中页面被隐藏：整局摘要，`result: hidden` |
| `run_quit` | 战斗中途离开：整局摘要加 `giveUp` |
| `run_start` | 开战：`run`、`cause`、`stage`、`seed`、`lineup`、`levels` |
| `rune` | 回主页时一个符文掉落掷出（S19）：`rune`（编码 = 种类 × 4 + 档）、`row`（掉率行：挑战档或无尽）、`gone`（背包满时分解掉的那个，没有为 -1）、`run` |
| `rune_op` | 符文面板里一次操作（S19）：`op`（fit / off / refine / dismantle）、`kind`（药水）、`rune`、`shards`（操作后碎片）、`run` |
| `session_end` | 页面隐藏或关闭：`secs`、可见秒数 `vis`、`runs`、`best`、当时所在界面 `screen` |
| `session_start` | 页面启动：`loadMs`、`lang`、视口 `w`/`h`、`touch`、`device`（desktop/touch）、`gpu`（`software` 为机器人过滤依据）、平台附加字段 |
| `share` | 结果条分享图（S22）：`how`（shared / cancelled / shown 长按图）、`tower`、`wave`、`stage` |
| `skill_pick` | 战中选技能卡：`id`、`offered`、`reason`、`upgrades`、`wave` |
| `stars` | 关卡星级结算：`stage`、`hard`、`stars`、`before` |
| `stuck_exit` | 卡关出口被点：`kind`、`stage`、`run` |
| `talent` | 选天赋：`kind`、`tier`、`pick` |
| `tutorial_assist` | 只有 2026-10-25 之前的版本发（教学还不暂停战斗时）；留着让缓存的旧页面还能落库 |
| `tutorial_end` | 教学结束：`step`（跳过时停在哪步，否则 done）、`skipped` |
| `tutorial_step` | 教学每一步完成：`step`、出现时刻 `shownT`、完成时刻 `doneT`、等了多久 `waitS` |
| `viewport` | 启动时视口为 0（门户 iframe 还没尺寸），等到有尺寸后补报 `w`/`h`/`t` |
| `wave_start` | 每波开始：`run`、`wave`、`boss`、城墙余量 `wall` |
<!-- gdd:end events -->

## 3 加载信标

信标是匿名的加载检查点，没有玩家 id：`open_*` 由页面内联脚本在任何资源下载之前发（`scripts/openBeacon.mjs`），`loaded_*` 在第一帧战斗画面出来时发（`app.ts`）。请求是 `GET /b?h=<宿主>&s=<步骤>&b=<构建>[&ms=<毫秒>][&n=0|1][&r=<来源>]`，`n` 表示是否新玩家，`r` 是来源标签或来源站点。落盘成 `{name: 'beacon', step, host, build, ms, new, src, country}`。

<!-- gdd:begin beacons -->
信标步骤：`open_desktop`、`open_touch`、`loaded_desktop`、`loaded_touch`；宿主：`crazygames`、`web`、`ios`、`android`、`playgama`、`yandex`。
<!-- gdd:end beacons -->

## 4 收集器的路由

收集器是 `server/collector.mjs`，无依赖，在 VPS 上的容器里跑，经 Cloudflare Tunnel 挂在 `https://ps.gamestao.com`。限流和路由分类在 `server/collectorLimits.mjs` 的 `rateOf` 和 `RATES`；下表由 `npm run gdd` 从那里生成（`scripts/gdd/routes.ts`），每分钟每个客户端地址（Cloudflare 给的 `CF-Connecting-IP`）各算各的，超了回 429。没列的路由回 404，`OPTIONS` 回 204。

<!-- gdd:begin routes -->
| 路由 | 限额组 | 每分钟每地址 | 做什么 |
| --- | --- | --- | --- |
| `POST /e` | `events` | 240 次 · 1 MB | 一批玩家事件，按第 2 节的白名单清洗后追加 |
| `GET /b?…` | `events` | 240 次 · 1 MB | 加载信标，见第 3 节 |
| `POST /r` | `replays` | 20 次 · 4 MB | 一局的回放（`server/replayShelf.mjs`），过期按天删 |
| `POST /s` | `saves` | 60 次 · 1 MB | 存一份存档副本（`server/saveVault.mjs`） |
| `POST /s/get` | `saves` | 60 次 · 1 MB | 取回存档副本（凭副本 id 和密钥） |
| `GET /s?…` | `saves` | 60 次 · 1 MB | 旧的按账号取存档，只回 204，不再给出任何存档 |
| `POST /l` | `boards` | 30 次 · 32 KB | 提交分数到我们自己的排行榜（`server/leaderboard.mjs`），每个分数都带平台；内购核对不过的副本回 422 |
| `GET /l?…` | `boards` | 30 次 · 32 KB | 读一张榜（`?board=…`） |
| `GET /c` | `config` | 30 次 · 无请求体 | 远程配置：负责人签过名的表（`server/remoteConfig.mjs`，`remote.json`），没有或被拒时 204；暴露 `Date` 和 `Age` 给游戏当服务器时间 |
| `GET /c?…` | `config` | 30 次 · 无请求体 | 同上，带查询串时 |
| `POST /p` | `proofs` | 20 次 · 4 MB | 无尽和周榜前 50 的回放证明：塔的回放 + 存档 + 周，排队在 `proofs/`，在工作线程里用游戏的模拟重放（`server/proofDesk.mjs`） |
| `POST /f` | `friends` | 30 次 · 32 KB | 好友码和好友列表（`server/friends.mjs`）：`me`、`list`、`add`、`remove`、`block`、`reset`、`rename` |
| `POST /d` | `duels` | 20 次 · 4 MB | 好友对决（`server/duels.mjs`）：`send`、`inbox`、`answer`；每局先进证明队列重放 |
| `POST /iap` | `iap` | 10 次 · 256 KB | 网页内购的订单和平台凭证（`server/iap.mjs`）：Playgama 转其核对接口，Yandex 用 HMAC，iOS 不核对；同一订单只认一次 |
| `GET /health` | — | — | 目录可写且磁盘剩余足够时 200，否则 503，给容器健康检查用；不计入任何限额 |
<!-- gdd:end routes -->

设了 `COLLECTOR_DIR`（容器里设了）时每个 UTC 日一个文件 `events-YYYY-MM-DD.ndjson`，超过 14 个月的日文件在每个 UTC 日的第一个请求时删掉，这是隐私政策 §8 承诺的保留期。单日文件和总量另有上限（`server/eventFiles.mjs`，`COLLECTOR_EVENT_BYTES`）。

本地跑：`node server/collector.mjs [端口] [文件]`（默认 8787、`telemetry/events.ndjson`），构建时设 `VITE_ANALYTICS_URL=http://host:8787/e`。

## 5 爬虫过滤

开放目录上的页面被爬虫打开的次数远多于玩家：2026-10-16 到 11-27 之间 129 个 id 里有 93 个是爬虫。它们都用软件渲染、会开一局（所以 `run_start` 不能说明有人在玩），然后一次都不碰屏幕就走。

**规则：某个 `uid` 的 `session_start` 带 `props.gpu === 'software'`，且整个数据文件里这个 id 一次 `first_input` 都没有，就算爬虫，它的所有行在计数前去掉。** 用软件渲染但点了屏幕的真人会保留。实现在 `scripts/botFilter.mjs`，所有报告默认用它；`--bots` 参数保留爬虫行。信标没有 id，不经过这条规则。

另外，读线上数据时还要手动去掉自己和测试机的 id：22 核 + 32 GB 的开发机（含 `32b1d6f0`、`2a45c7f7`）和几台测试机（如 iOS 的 `33d1d522`），2026-11 的清洗共去掉 14 个，名单和判据见 `ref/design/live-data-2026-11.md` 第一节。脚本里没有这条，报告不会替你减。样本很小时只看「几个人」，不看平均数：一个挂机玩家就能把平均时长翻几倍。

## 6 指标口径

`npm run report -- <事件文件或目录>` 打印下面这些表。日期一律按 UTC，事件按设备的 `ts` 归日，信标只有收集器时间。

### 6.1 每日记分卡（`scripts/dailyScorecard.mjs`）

按 UTC 日 × 设备（桌面 / 触屏）一行，另加最近 7 个完整日一行（CrazyGames 评 Basic Launch 用的窗口），并按 `scripts/cgBenchmarks.mjs` 换算成 CG 的 0–5 分，总分对照 9/15 的门槛。

| 列 | 口径 |
| --- | --- |
| opens | `open_*` 信标数，即启动次数，新老都算。CG 上每个信标都读作新玩家（存档在 SDK 里，内联脚本看不到） |
| new | 当天开始第一次会话的玩家 |
| conv | 当天开始的会话里战斗满 60 秒的 ÷ opens。按会话算，因为 opens 也按启动算 |
| play | 当天新玩家在安装当天（`day` 0）各会话的平均分钟数；会话分钟数是在屏时间（见 6.2 的 playtime） |
| D1 | 当天的新玩家里，在自然日第 1 天又回来的比例；等所有人都比最新数据早 2 天以上才显示，之前显示 `wait` |
| plays | 当天开始的会话，新老玩家都算 |
| build | 当天多数会话跑的构建，`+n` 表示当天还有 n 个别的构建 |

某设备某天 opens 不到 30 时标 `~`：这时转化率上下差 15 个百分点，不值得据此改东西。

### 6.2 试玩表（`scripts/playtestMetrics.mjs`）

新玩家按首个构建，再按来源 `src` 和设备分组。

| 列 | 口径 |
| --- | --- |
| conversion | 第一次会话里战斗满 60 秒的新玩家 ÷ 同构建、同来源、同设备的新玩家 `open_*` 信标数（`CONVERT_SECS = 60`） |
| playtime | 每个新玩家所有会话的平均分钟数。每个会话取页面在屏时间，和 CrazyGames 的算法一致（`src/analytics/heartbeat.ts`）：`session_end` 的 `vis` 与最后一次 `alive` 的 `vis` 取大，再加上从那次心跳到会话最后一条事件之间至多一分钟。有心跳之前的老构建：`session_end` 的 `secs` 与首末事件间隔取大 |
| D1 | 安装日比最新事件早 2 天以上的玩家里，在自然日第 1 天回来的比例 |
| tutorial | 完成第一局教学且没跳过 |
| run 1 end .. run 3 end | 第 1–3 局的漏斗 |
| stage | 开过的主线关卡中位数 / 最高 |
| quits | 战斗中途离开的局（`run_quit`，或没收到结束的局）和位置 `s<关>w<波>` |
| feedback | 第 3 局结算页一次性评分的均值（n），以及关掉或没答的人数 |

CG 的参照线：桌面转化 0.63、触屏 0.2857、时长 12 分钟（`CG` 常量）。

### 6.3 留存（`scripts/report.mjs`）

D1 / D7 = 在安装后自然日第 1 / 第 7 天出现 `session_start` 的玩家比例，自然日由事件的 `day` 字段给出。

### 6.4 系统到达率（`scripts/reportReach.mjs`）

`npm run report` 在新手引导漏斗之后打印「System reach」表（2026-12-12 T04 起）。测试 `src/analytics/reportReach.test.ts` 钉住表的行，以及目标关的关号和 `src/sim/armyHooks.ts` 一致。

**分母：** 主线（`run_start` 的 `cause` 为 first / again / next / autoplay）开过第 5 关或更后面的玩家。挑战、无尽、对决、活动的局不算。

| 行 | 用过 = 这个玩家有过 |
| --- | --- |
| pass claimed | `pass_claim` |
| live event | `event_open` 或 `event_run` |
| rune fitted | `rune_op` 且 `op: fit` |
| chest opened | `chest_open`，不算 `id: starter`（第一份礼物人人都开，说明不了系统） |
| shop opened | `home_view` 且 `tab: shop` |
| shop bought | `iap` 且 `outcome: granted` |
| friend added | `friend_add` |
| duel | `duel_send` 或 `duel_answer` |
| shared | `share` |
| goal stage | 主线开过目标关（`stage` 是 `GOAL_STAGES` 里的关：15、19、25、29、35、39、45、49） |

每行给出：分母里用过的人数、占比、Wilson 95% 区间，以及全体玩家里用过的人数（有的系统第 5 关前就能用）。数据文件里一条都没有的事件标 `(no such event in this file)`：多半是发它之前的老包，不是没人用。表下一行是目标关按种类「开打 / 赢过」的人数；种类由关号推出，`run_start` 不另带字段（加字段会让主包变大）。

**每版 10～30 人时怎么读（data-check 方法）：**
- 看人数，不看百分比。20 人里 4 人的真实比例在 8%～42% 之间，表里的区间就是这个意思。
- 某一行有 3 人以上是线索，分母过半是结论。0～2 人不说明系统没人用，也不说明有人用。
- 两个版本对比，每版 20 人时要差约 40 个百分点才算不同。系统没改过的几个版本可以合起来读。
- 分母先去掉爬虫（默认）、自己和测试机（手动，见第 5 节）。只玩了一两天的玩家还没机会走到后面的系统：新版本上线头几天，目标关、通行证这类后期行偏低是正常的。
- 不能下结论的情况：分母不到 10 人；该行事件标了 `no such event`；版本中途换过（同一个人前后两个包）；样本里大半是同一来源的试玩。

**Playgama：** 规则 1.2.4 之后 Playgama 包只经 Bridge 发统计，不进我们的收集器，所以这张表在 Playgama 上读不出来。现在 `src/platform/playgama/bridgeSink.ts` 只把 `tutorial_step`、`tutorial_end`、`guide_step`、`idle_hint`、`first_input`、`run_start`、`run_end`、`run_quit`、`run_hidden` 映射给 Bridge，上表要的事件一个都没有。控制台的总览（开发者控制台 MCP `get_game_telemetry_analytics`，或控制台「Telemetry」页）按事件名给 `unique_users`，按字段取值的分布只给事件数、不给人数。所以要在 Playgama 读这张表，得在 Bridge 上每个系统各发一个只在存档到过第 5 关后、每页最多一次的事件（建议名 `reach_stage5`、`system_pass`、`system_event`、`system_rune`、`system_chest`、`system_shop`、`system_buy`、`system_friend`、`system_duel`、`system_share`、`system_goal`）。这要改 Playgama 包的主包；T02（2026-12-12）已让各平台主包少了约 10 KB，做不做由负责人定，还没做。做了以后的固定查询：对该游戏调用 `get_game_telemetry_analytics`，时间从该版上线时刻（UTC）到现在，读 `reach_stage5` 的 `unique_users` 作分母、各 `system_*` 的 `unique_users` 作分子，再按上面的读法读。
