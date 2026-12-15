# 发布清单

**常青。** 每个平台一份。细节（表单字段、密钥、MCP 工具名）在各自的长文里，这里只列顺序和不能漏的项。
发完一个平台，回 [STATUS.md](STATUS.md) 第 1 节写上构建的提交号和日期。

## 0. 每个平台都要先做的

- [ ] 从干净的工作树出包：`git status` 为空，在 `main` 上
- [ ] `npm run check` 绿（类型、lint、文件长度、行宽、单元测试、文档生成核对）
- [ ] 新事件、新存储键、新 SDK 已写进 [events.md](events.md)（`EVENT_NOTES`）和隐私政策 `public/privacy.html`
- [ ] 改了 `server/` 的 Dockerfile、docker-compose.yml 或 ci-deploy.sh：先按 `server/README.md`「Installing the hand files」手装到服务器并核对哈希，再推送。CI 部署会核对每个发出文件的哈希，不符就失败（CI 只在变量打开时部署）
- [ ] 商店文字（`store/<lang>/`）和游戏里的实际玩法一致：法术、药水数、关卡数
- [ ] 记下这次的构建提交号；构建号是 `<版本>+<提交>`（`scripts/buildId.mjs`），包里带 `-dirty` 的不上传
- [ ] 出包的提交上打本地附注标签 `<平台>-v<版本>`（`playgama-v`、`cg-v`、`yandex-v`、`ios-v`，见 [CHANGELOG.md](../CHANGELOG.md)「How a release is named」）。标签不推；`ios-v*` 推上去就开 TestFlight 构建

## 1. Playgama

来源：[store-listing.md](store-listing.md) 的 Playgama 一节。

- [ ] `npm run build:playgama`（它用 `scripts/pack_playgama.py` 打 zip；别用 PowerShell 打，过不了 Bridge 检查）
- [ ] 不用 localStorage、sessionStorage、IndexedDB、cookie（要求 3.2.1）；新的存储键要加进 `PlaygamaPlatform.ts` 的 `KEYS`
- [ ] 通过 Playgama MCP 上传：`start_archive_upload`（准确的 zip 大小，名字带版本）→ `curl -T` 到签名地址 → `confirm_archive_upload` → 等 `get_archive_status` 为 PASSED
- [ ] 沙盒：`publish_for_qualification`（构建变了要英文更新说明，**要负责人点头**），跟 `get_publications` 到 PUBLISHED
- [ ] QA 工具跑一遍、提交审核：只能负责人在控制台里做
- [ ] 目录：`get_submission_state`（reviewType AUTO）→ `send_playgama_catalog_update`（**每次都要负责人点头**，它跳过审核）；更新说明存到 `ref/store/playgama_update_note_<sha>.txt`
- [ ] 换了画面就重做宣传图和视频（`ref/store/playgama_assets/`）
- [ ] 改 [store-listing.md](store-listing.md) 里「目录跑的是哪个构建」那句和 [STATUS.md](STATUS.md)
- [x] 内购（S21，2026-12-15 已建）：控制台建 6 个商品，ID 和包里 `playgama-bridge-config.json` 的 `payments`（`vite.playgama.config.js` 的 `BRIDGE_CONFIG`）一致：`noads`、`starter`、`gems_s`、`gems_m`、`gems_l`、`pass`；价格在控制台定（美元参考价见 `ref/design/s21-web-iap.md` 第零节、第三节）。没建的商品游戏里不显示
- [ ] 规则审计 [`ref/design/playgama-rules-audit.md`](../ref/design/playgama-rules-audit.md)：第八节的跟进（1.2.4 收集器、1.2.5 外部请求、1.2.6 外链、3.4.2 语言、1.5.2 Esc、1.4.7 按键表）已在本地 `main`（23f2d7f，2026-12-12，第 8 节）；还差 3.3.2 的七首曲子（30 个音效 2026-12-15 已是文件，`tools/game_sfx.sh`），到位之前不传新包

## 2. CrazyGames

来源：[store-listing.md](store-listing.md) 的「Before uploading」，复盘见 [crazygames-retro.md](crazygames-retro.md)。

- [ ] 先过 [crazygames-retro.md](crazygames-retro.md) §6 的条件：有一句话能说清的「明显改进」
- [ ] 对照 `ref/design/crazygames-launch-check.md` 自查一遍；录头 3 分钟自己看
- [ ] `npm run build:crazygames`，把 `dist-crazygames/` 的**内容**打 zip（index.html 在 zip 根）；CI 也留了一份 zip 作为构件
- [ ] 不出现别的门户的品牌，不链外部（设置里没有隐私政策链接，这是对的）
- [ ] 选好三张封面（2026-11-23 起看点击率，要进前 20%），两种比例的预告片
- [ ] 提交表单里打开「Progress Save」，否则存档只在浏览器本地
- [ ] QA 工具：800×450、全屏、复活 / ×2 / 重抽广告、第二局的中插广告、刷新后进度还在、页面不滚动
- [ ] Basic Launch 里门户不放广告，游戏会不看广告直接给奖励，这是设计如此
- [ ] 提交说明里写清改了什么；结果记到 [crazygames-retro.md](crazygames-retro.md) 末尾

## 3. Yandex Games

来源：`ref/design/platforms-2026-12.md` (a)。到 2026-12-11 仓库里没有提交记录。

- [ ] 负责人：签合同、开收款（外国个人要先注册 Yandex 广告网络，满 18 岁）
- [ ] 负责人：Games Console 新建草稿（新账号同时只能有一个申请）
- [ ] 建排行榜，名字和代码一致：`endless`、`stars`、`dailychallenge`
- [ ] 勾选「游戏使用云存档」
- [ ] `npm run build:yandex` → 上传 `potion-siege-yandex.zip`（`<script src="/sdk.js">` 是相对路径，打包脚本会查）
- [ ] 文字从 `store/ru/yandex/`、`store/en/yandex/` 粘贴；分类 ≤ 2，标签 ≤ 20
- [ ] 图标 512×512、封面 800×470、横版视频 16:9 ≤ 28 s、电脑和手机截图各 ≥ 2（素材在主检出 `ref/store/yandex/`，不在 git 里）
- [ ] 年龄分级；打开变现（必填）
- [ ] 自测：预览链接加 `?debug-mode=16`；或 `npm run dev:yandex` 套 Yandex 的开发代理
- [ ] 遥测在 Yandex 上是关的（`COLLECTOR_ON_YANDEX = false`），同意面板也不显示（bbb4a87）。要打开遥测：先在草稿的 CSP 页申请 `ps.gamestao.com`
- [ ] **被拒一次，下次的等待翻倍**（24 小时 → 2 天 → 4 天 …）：第一次就要过
- [ ] 内购（S21）：Games Console 的商品页建 6 个商品，ID 和游戏一致：`noads`、`starter`、`gems_s`、`gems_m`、`gems_l`、`pass`（建议价见 `ref/design/s21-web-iap.md` 第三节）；打开消耗功能；把商品页的密钥放进服务器 `.env` 的 `PS_YANDEX_IAP_KEY`（第 7 节）
- [ ] 审核一般 3～5 个工作日

## 4. iOS

来源：[ios.md](ios.md) 的 Release、Hot updates 和 Order of work。

商店版本（要过 App Review）：

- [ ] 改了原生壳（`ios/`）才需要新的商店版本；只改网页层用热更新（下面）
- [ ] 送审的构建把 AdMob 的 `live` 打开；平时 `live` 关，用演示广告单元。**不要自己点真广告**
- [ ] TestFlight：`ios-v*` 标签或手动跑 `release-ios.yml`（`-f destination=testflight`）；构建号 = 运行号
- [ ] 真机核对：测试广告、UMP 同意弹窗、沙盒购买和恢复去广告卡（截至 2026-12-08 还没核对，见 [ios.md](ios.md) 第 2 步）
- [ ] 商店页：隐私政策 https://p.gamestao.com/privacy、隐私标签、截图（`ref/store-shots/<lang>/`）、分级、审核备注里写明购买入口在哪
- [ ] `PrivacyInfo.xcprivacy` 和新的存储键、SDK 一致

热更新（不过 App Review）：

- [ ] 只在 `main` 上、这次提交的 CI 推送运行是绿的
- [ ] Actions → `ota-ios` → Run workflow；它算版本、打包、写带 sha256 的清单，部署到 `potion-siege-ota`
- [ ] 签名：`capacitor.config.ts` 的 `OTA_PUBLIC_KEY` 有值时，包用 `OTA_PRIVATE_KEY` 密封（8f8b599）；还空着时包不加密，只按 sha256 核对。一次性的密钥设置见 [ios.md](ios.md)
- [ ] 发完看 `anomaly` 事件里的 `boot_fail`、`ota_fail`（`scripts/perfSummary.mjs` 按类数）

## 5. 网页（p.gamestao.com）和服务器

不是商店，但每次推送 `main` 都可能上线：

- [ ] `ci.yml`：`npm run check` 绿后，`SERVER_DEPLOY_ENABLED=true` 时部署收集器，`WEB_DEPLOY_ENABLED=true` 时部署网页
- [ ] 只改文档、笔记、商店文字的推送不部署（`scripts/deployNeeded.mjs`）
- [ ] 服务器部署会保留被替换的模块，新收集器不健康时放回去；推送前仍要核对服务器文件
- [ ] itch.io / Newgrounds：`npm run build:itch`、`npm run build:newgrounds` 出 zip，手动上传

## 6. Android（Google Play）

来源：[android.md](android.md)。截至 2026-12-08 只有调试包（S15），下面除第一组外都是负责人的步骤，按顺序做。

每次出包：

- [ ] `npm run android:debug -- --install` 出调试包并装到 A16；核对第一场战斗、一条测试广告、杀进程后重开存档还在
- [ ] `cap` 命令都写平台名（`npx cap sync android`），否则 Android 拿到 iOS 的网页层

账号和后台（负责人）：

- [ ] 开 Google Play 开发者账号（一次性 25 美元，个人账号要身份验证；2023 年后新的个人账号要先找 12 个测试者封闭测试 14 天才能上正式版，以 Play 当时的规定为准）
- [ ] AdMob 里建 Android 应用和激励、插屏两个单元；填进 `AndroidManifest.xml` 的 `APPLICATION_ID` 和 `AdMob.java` 的 `LIVE_*`，把 `LIVE` 改成 `true`。AdMob「隐私和消息」里给欧盟配 GDPR 同意表单。**不要自己点真广告**
- [x] 服务器装上 `HOSTS` 含 `android` 的 `server/collector.mjs`（2026-12-13 随 1a348f7 部署）（代码已改），否则线上仍丢掉 Android 的开页信标；事件和排行榜已经收 `android`
- [ ] 隐私政策 `public/privacy.html` 加上 Android：AdMob/UMP、SharedPreferences 里的存档镜像、本地提醒

正式包（负责人）：

- [ ] 生成上传密钥（`keytool -genkeypair ... -keystore upload.jks`），**放在仓库外**，不进 git；开 Play 应用签名
- [ ] `android/app/build.gradle` 的 `versionCode` 每次加一，`versionName` 跟 `CHANGELOG.md`；签名配置从环境变量或仓库外的 `keystore.properties` 读，不写密码
- [ ] `gradlew bundleRelease` 出 AAB（目标 API 每年 8 月前要跟上 Play 的要求，现在 36）
- [ ] Play 管理中心：商店信息（`store/<lang>/` 的文字、截图、512 图标、1024×500 宣传图）、内容分级问卷、目标受众、**数据安全表单**（AdMob 收设备标识和诊断数据；我们的统计收什么见 [events.md](events.md)）、广告声明「含广告」
- [ ] 先发内部测试轨道，核对真广告的同意弹窗、提醒权限、存档

以后（要新壳）：

- [ ] Play Games 登录当存档主人（像 Game Center，桥版本 3）
- [ ] Play Billing 去广告卡（S21）
- [ ] 热更新：`ota-android` 工作流把网页层发到 `https://ps-ota.gamestao.com/android/manifest.json`，规则照 iOS。T09（2026-12-13）定了先不写：要等第一个 Play 内部测试包和 `release-android` 工作流，原因和到时的步骤见 [android.md](android.md) 第 5 节

## 7. 服务器手装（1.0.1，2026-12-13 T10 按本地 `main` 重算）

机器上的文件 = `origin/main` d0710e9（T10 2026-12-13 只读核对过三个手装文件：`599646e8…`、`8822f604…`、`94b3c09e…`，都是 d0710e9 的，新的还没装）。本地 `main` 推送之前，负责人按 `server/README.md`「Installing the hand files」先装三个手装文件并核对哈希，
再推送；15 个新模块和 7 个从 `scripts/` 搬进 `server/` 的模块由 CI 部署（`Dockerfile` 复制 `*.mjs`），推送后核对 `box-sha256` 行。
哈希按 LF 行尾算：`tr -d '\r' < server/<f> | sha256sum`。

手装文件（3 个）：

```
80c128aa30552037709dae87a67646f98d8e9149a7cd1fa8b85761237e20775b  Dockerfile
234a546c1b4fd3c3fa007eb91ed289eb368c3bc75b2a014722a1f81cc8bb9479  docker-compose.yml
de89250e0cb73a2da33f9c32936d2742b067e0943e8ff70578a74b09c927597b  ci-deploy.sh
```

新模块（15 个，CI 部署）：

```
4bca20ba88ed9c3b6b007e080d4858bbc64c1e03f338b62ce8d3dc0ae6a09007  backup.mjs        S03 每晚备份
b88354476fcec0abbbb08c0a98fdd657cb8d9cc95e808c7b3f5480159a33ab40  boardTrust.mjs    S13 / S21 不可信名单
b9ccbab86530abc37bbe321e9a0bb861d05c3e0ab9e3d005bc0d977d0cb97c9b  duels.mjs         S22 /d（T01：发起方按榜单规则查）
7563023892d1d63109439147641df6e9ca196a630786a62a990ca18ad82f4fdd  eventKeys.mjs     S18 事件字段
c30ac0d3df0ea2614c5778df613fbe1808f0d6691cd1fcf0afb35f42ad45b483  friends.mjs       S22 /f
f04988ccbbaaf7d7267ccab199010baabc618dce58b8ad8e5f1bcdc8973119df  hourly.mjs        T01 每小时的清理和证明重试
2962e48a6b2d128487f91507b396debaed391479701cea89b74f9da5304ad80d  iap.mjs           S21 /iap（T01：Playgama 订单号取校验回复；2026-12-15 加 prune，存档副本没了就删它的记录）
3f3266a5cedb71df374d66f498cb3c810311ed0b86e6ab605b457fff8b0bc0c6  proofCheck.mjs    S13 回放证明（T01：10 s / 48 MB）
55e7098047d29442be80dc1d524b66a480129d1b67bd5abe7c2d6e96a9535c02  proofDesk.mjs     S13 /p（T01：先落盘再出队、每地址 10 条）
8b5dead1e12e67bb79df9c48bb81b35ecf063e349e7c79236ed90f3d22a8f461  proofWorker.mjs   S13
67be293767cd621c2a3b844db73940e123738328b9b7bfdfa76903e8e753416b  remoteConfig.mjs  S12 /c（T01：servedSets）
328d7d6d90aaa06754280e3ec0007264e1f5878dd42535e1535a96ab3f5329db  remoteKeys.mjs    S12（T10：kill switch 三个 flag）
ab0f2c8cad45f8d4f9a13050d64eb6f620a2092cd4464bbb50a661d6e91ffd5a  restore.mjs       S03 恢复（47c29e8 拒收的快照也关掉）
cd31e728e5c5531bff766016fede9ff1da7291b0e0c6e539ff26acc605d86e53  s3.mjs            S03 R2 签名
c53381b55c37f05c2855f8edd4e93dae166071ece6e9a88fa26cc763a06ae48e  socialStore.mjs   S22
```

搬家并改过的模块（7 个，原在 `scripts/`）：

```
916f68487bc0909fffa6096188bef20bcbd2754d9926119b22ea138ae64d8971  cgToken.mjs
e4dd5bda06cddc8b8e37fbe4dadc5b007ba418030d8acb65d468ea1e7a211983  collector.mjs        T01 的 HOSTS 加 yandex + T04 的 chest_open + T09 导出 `desk` + 2026-12-15 每小时 `purchases` 清理
2e651ede8d215626414e6083ff7106d99d184b11a5ea981bd594d20eb4ce8a9d  collectorLimits.mjs
511cdde02a35086a6647fe733578b1beeb7b11874fdd0163ca7ad5a409b7c8d1  eventFiles.mjs
d2f03c357482d71e67f314ad01ba2d06c3b3884af87b6150cc3ea4fa7e7f69ec  leaderboard.mjs      T01：没改行的提交每小时 flush
ebec715a09cdeb6261c72916fec19a0035e7912ac2cbf6a0a83cdaa7ac5dfd0d  replayShelf.mjs
f4edf1315bf8df301bf3de2a605ebb71c3fbd91b9ea0db30885d1c16f2339db0  saveVault.mjs
```

这些哈希是 T10 分支（1.0.1，T07、T08 已合）的，2026-12-13 重算：和第 7 节上一版比只有 `remoteKeys.mjs` 变了（kill switch 的 `events`、`iap`、`social` 三个 flag），手装的三个文件从 12-11 起没变。T09 之后 `collector.mjs` 是 `bfcf8584…`（测试要等 `desk.idle`，所以导出 `desk`）。2026-12-13 已装：手装文件手装、模块由推送 1a348f7 的 CI 部署，机器上的全部哈希和仓库一致。推送前用上面的命令按要推的提交再算一遍，不要照抄。

## 8. 1.0.0 负责人要做的事（2026-12-11）

1.0.0 的四个包在 S23 打好、打了本地标签（见 [CHANGELOG.md](../CHANGELOG.md) 1.0.0 一节），**都没上传**。下面是代码做不了、只能负责人做的，按平台分。

**服务器（所有平台共用，先做）**

- [ ] 按第 7 节装三个手装文件、核对哈希，然后推送本地 `main`（推送才会部署 22 个模块和网页）
- [ ] R2：按 `server/README.md`「Setting up the bucket (once)」建 EU 桶和只限该桶的令牌，把五行 `PS_R2_*` 写进机器上的 `.env`；然后做一次恢复演练（「Restoring, and the drill」，本地那一半 S03 做过）
- [ ] 远程配置签名密钥（S12）：`node scripts/remoteConfig.mjs keygen <仓库外的文件夹>`，私钥放进密码管理器，公钥贴进 `src/remote/publicKey.ts` 的 `REMOTE_PUBLIC_KEY` 再出包。不设这一步，游戏不拉远程表，S20 的限时活动也不会开
- [ ] 第一张活动表（S20）：密钥设好之后按 `server/README.md`「Limited-time events」签名并放到机器上

**Playgama**

- [ ] 控制台建 6 个商品并定价：`noads`、`starter`、`gems_s`、`gems_m`、`gems_l`、`pass`（`replace_in_app_products` 会替换整张表，要负责人点头）；确认内购分成合同
- [ ] 规则 3.3.2：按 `ref/design/sound-list.md` 找 7 首曲子和 30 个音效（CC0 或付费工具），记下出处和授权，交给代码登记
- [ ] 把 `ref/design/playgama-rules-audit.md` 第七节的问题发给 Playgama（审核联系渠道）
- [ ] 规则审计第八节的改动（1.2.4 收集器、1.2.5 外部请求、1.2.6 外链、3.4.2 语言、1.5.2 Esc、1.4.7 按键表）已在本地 `main`（2026-12-12），四个 1.0.0 标签已按负责人的话挪到 23f2d7f 并在那里重新打包（2026-12-12，构建 1.0.0+23f2d7f）；声音文件到位之后再上传，上传、沙盒、目录更新都要负责人点头
- [ ] 新包上线后，Playgama 的数据只在控制台遥测（`get_game_telemetry_*`）里，`npm run report` 不再有 Playgama 的事件和回放

**Yandex Games**

- [ ] 签合同、开收款，新建草稿；建排行榜 `endless`、`stars`、`dailychallenge`，勾选云存档
- [ ] 合同 Active 后建 6 个商品（扬价见 `ref/design/s21-web-iap.md` 第三节），打开消耗功能，加测试购买账号
- [ ] 购买页的密钥写进机器 `.env` 的 `PS_YANDEX_IAP_KEY`
- [ ] 在草稿的 CSP 页申请 `ps.gamestao.com`（批下来之前订单留在本机，遥测也是关的）
- [ ] 上传 `potion-siege-yandex.zip`（标签 `yandex-v1.0.0`）、填商店页、提交审核（第 3 节）

**CrazyGames**

- [ ] 决定是否再提交：先过 [crazygames-retro.md](crazygames-retro.md) §6 的条件；1.0.0 包（`cg-v1.0.0`）没有付费商店（S21 只做 Playgama 和 Yandex）
- [ ] 要提交的话按第 2 节：封面、预告片、打开 Progress Save、QA 工具

**iOS**

- [ ] 1.0.0 改了原生壳（Podfile 加了 CapacitorHaptics），所以要新的商店构建，不能只走热更新：推送 `ios-v1.0.0` 标签或手动跑 `release-ios.yml`，构建号 = 那次运行号（上一个是 18）
- [ ] 真机核对测试广告、UMP 同意弹窗、沙盒购买和恢复免广告卡
- [ ] 新壳装到真机上摸一下触感反馈（合成、城墙挨打、首领登场和倒下、城墙被破）：S15 只在 Android 真机上试过，iOS 的 `CapacitorHaptics` 没在 iPhone 上跑过
- [ ] 送审构建打开 AdMob `live`；商店页、隐私标签、截图；提交 App Review
- [ ] 以后要在 iOS 卖晶石、新手包、付费轨，先在 App Store Connect 建商品

**Android**

- [ ] 第 6 节「账号和后台」「正式包」全部：Play 开发者账号、AdMob 应用和单元、上传密钥（仓库外）、隐私政策加 Android、数据安全表单、内部测试轨道
- [ ] Android 的热更新：壳会读 `ps-ota.gamestao.com/android/manifest.json`，但清单、托管和 `ota-android` 工作流都没有，现在 Android 收不到热更新。T09 写明了先不做、等 `release-android` 之后再做（[android.md](android.md) 第 5 节）；上架前这条要么做掉，要么接受 Android 只能靠商店更新

**所有平台（发版前，代码做不了的确认）**

- [ ] 隐私政策 `public/privacy.html`：网页内购（Playgama、Yandex、`/iap` 的订单字段、退款）、社交（好友码、对决）、Android 几段要负责人过目，必要时加服务条款和经营者信息；第二轮 T08 起草，负责人看过再合，开内购之前要上线
- [ ] 翻译没人校过：15 种语言的游戏文字、商店文案（`store/`）、S11 故事和 S22 社交的文字都是写代码的会话出的，至少找人看一遍 de、fr、es、ja、ko、ru、zh（[i18n.md](i18n.md)）
- [x] 夜间画面回归 `nightly-browser.yml` 在 GitHub 上跑通（T09，2026-12-13，分支上手动跑）：runner 比对自己的基准图 `visual/win32-ci/`，`visual/win32` 是负责人机器的，不动。推到 `main` 之后每晚自动跑；画面改了要两套都重做：本机 `npm run visual -- --update`，runner 用 `gh workflow run nightly-browser.yml --ref <分支> -f update=true`，下载 `visual-baselines` 看过再提交（步骤在工作流文件头）
- [ ] `npm run mutate`（约 5 小时，2456 个变异体）和 `npm run late` 在 S23 都没跑完：找一台空闲机器通宵各跑一次，把分数和结果记进 [CHANGELOG.md](../CHANGELOG.md)

## 9. Kill switches（T10，2026-12-13）

限时活动、网页内购、社交（好友、对决、分享图）三样各自能单独关掉，不用动别的。代码在 `src/sim/killSwitch.ts` 的 `isOn()`：
构建关掉了，或者远程表关掉了，任何一边关就是关。两边都没写就是开。

| 开关 | 关掉后玩家看到什么 | 不受影响的 |
|---|---|---|
| `events` | 不出现任何限时活动（live 块拿不到表里的活动，`src/live/gameHost.ts`） | 手里的活动币在活动结束时照常结算成奖励；通行证（它有自己的 `flags.pass`） |
| `iap` | 商店页没有付费卡，通行证面板没有付费轨（`src/shop/entry.ts`、`src/live/gameOpen.ts`） | 已付款没发货的订单照常在启动时补发；已买的去广告照常生效；iOS 的 StoreKit 去广告卡不归它管 |
| `social` | 首页没有好友按钮，结算页没有分享/对决条，邀请链接不再弹询问（`src/social/`、`src/game/homeScreen.ts`） | 排行榜；好友数据留在服务器上，打开开关后原样回来 |

**怎么关，两种办法：**

1. **远程表（推荐，不用出包）：** 在表的 `set` 里写 `"flags.events": false`（`iap`、`social` 同理），按 `server/README.md`「Changing a number」签名、
   `scp` 到机器，下一次启动生效。打开就是删掉这一行或写 `true`。
   前提：`REMOTE_PUBLIC_KEY` 已设（第 10 节负责人项）。没设时游戏不拉表，这条路不通。
   Playgama、Yandex 读包里的 `src/remote/bundled.json`（T08），要在这两个平台上关，就得把签好的表放进包里重新出包。
2. **构建时常量（表到不了，或者这个包绝对不能有它）：** 出包时设 `PS_OFF`，例如
   `PS_OFF=iap,social npm run build:playgama`（PowerShell：`$env:PS_OFF='iap,social'; npm run build:playgama`）。
   构建日志会打一行 `PS_OFF: iap,social off in this build (src/sim/killSwitch.ts)`。名字拼错的会被丢掉，开关保持开着，所以要看这行日志。
   这样出的包里，不管远程表怎么写都是关的。

服务器的 `remoteKeys.mjs` 认识这三个 flag（T10）。旧服务器不认识，会拒掉整张表并回 204，游戏收到 204 会丢掉存着的表。
所以带 `flags.events/iap/social` 的表要等 T10 的 `remoteKeys.mjs` 上了机器（第 7 节哈希 `328d7d6d…`）再放。

## 10. 1.0.1 发布顺序（负责人清单，T10 2026-12-13）

1.0.1 = 本地 `main` 上 T01～T10 的全部（[CHANGELOG.md](../CHANGELOG.md) 1.0.1 一节）。按下面的顺序做，前一步没过不做下一步。
每一步后面的「彩排」是 T10 在推送之前实际做过的；推送、改服务器、平台控制台都没碰。

**发版前，负责人先做（代码做不了）**

- [x] 法律页的空（2026-12-15）：地址、电话、卖方 A（Playgama 和 Yandex 都由平台以自己名义卖），条款 2026-12-15 生效；没有商号、
  增值税号、商业登记，这几行删了。`grep -n "FILL:\|待填" public/*.html` 一处不剩
- [x] `server/iap.mjs` 的保存期（2026-12-15，负责人选推荐）：购买记录跟着它的存档副本走，副本在最后一次变化 14 个月后删掉，记录在下一次每小时清理（`purchases`）里一起删；隐私页第 6 节已写
- [x] 远程表密钥（2026-12-15）：公钥在 `src/remote/publicKey.ts`；私钥 `remote-private.jwk` 负责人已从 `D:\ps-keys` 移走，放在仓库外负责人自己的云盘目录里（签表时 `sign` 要它；建议再收进密码管理器）
- [ ] R2：建 EU 桶和只限该桶的令牌，五行 `PS_R2_*` 写进机器 `.env`，做一次恢复演练（`server/README.md`「Setting up the bucket (once)」「Restoring, and the drill」）
- [x] Playgama 控制台建 6 个商品（2026-12-15，MCP，美元价同 `ref/design/s21-web-iap.md` 第三节）：`noads`、`starter`、`gems_s`、`gems_m`、`gems_l`、`pass`
- [ ] 第 8 节里还没勾的照旧要做，例如 Yandex 的 `PS_YANDEX_IAP_KEY`、（Playgama 规则 3.3.2 已满足：30 个音效和七首曲子 2026-12-15 都是文件）、Android 的账号；它们挡的是各自的平台，不挡第 1～3 步

**1. 手装服务器文件，在机器上核对哈希**

- [x] 按 `server/README.md`「Installing the hand files」装 `Dockerfile`、`docker-compose.yml`、`ci-deploy.sh`（2026-12-13）
- [x] 按同一节的两条命令核对：机器上的三个哈希和第 7 节一模一样，才往下走
- 彩排：本地按 LF 重算了全部 25 个文件（第 7 节）；只读 ssh 看了机器上的三个手装文件，还是 d0710e9 的（`599646e8…`、`8822f604…`、`94b3c09e…`），也就是新的没装

**2. 推送，等 CI，确认新路由上线**

- [x] `git push origin main`（2026-12-15 推到 757bb1a，推之前三个手装文件的哈希和仓库一致；只推分支，**不推标签**：`ios-v*` 推上去会开 TestFlight 构建）
- [x] 等 `ci.yml` 全绿（757bb1a：CI 运行 49500671852 全绿）：`check`、`smoke`、`deploy-server`（每个文件的 `box-sha256` 行要和提交一致）、`deploy-web`；`deploy-script`（T09 起 `deployScript.test.ts` 单独跑）不挡部署，红了也要看
- [x] 确认五个新路由上线（2026-12-15：health 200，`GET /c` 204）。新服务器上，`GET /c` 是 200（有表）或 204（没表），四个 POST 对一个字节的乱码回 400 或 4xx，**不能是 404**：

  ```bash
  B=https://ps.gamestao.com; curl -s -o /dev/null -w "health %{http_code}\n" $B/health; curl -s -o /dev/null -w "GET /c %{http_code}\n" $B/c
  for r in p f d iap; do curl -s -o /dev/null -w "POST /$r %{http_code}\n" -X POST -H 'Content-Type: text/plain' --data-binary x $B/$r; done
  ```

- 彩排：本地 `npm run check`、`npm run smoke`（CI 的两步）都绿，见 CHANGELOG 1.0.1。上面那段命令对现在的线上跑过：health 200，其余五个都是 404，
  因为机器上还是 d0710e9。推送之后这五个都应该变掉
- [ ] 带 `events` 的第一张活动表等这一步之后再放（`server/README.md`「Limited-time events」）；`minCleared` 写 7 以上

**3. 网页先跑一周，看异常**

- [ ] 推送后 p.gamestao.com 就是 1.0.1（1.0.1+757bb1a，2026-12-15）。负责人 2026-12-15 决定不等一周，同一天就更新了 Playgama 目录；一周的异常照看还是要做，现在网页和 Playgama 一起看（Playgama 的错误在控制台 `get_game_errors`）。一周内每天 `npm run report`，看 `anomaly` 事件里的 `boot_fail`、`error`、`rejection`、`webgl_lost`、`stall`（报告的 anomaly 计数一节，`scripts/perfSummary.mjs`；iOS 另有 `ota_fail`）
- [ ] 一周里出了问题：先用第 9 节的开关关掉出事的那一块，不要急着回滚
- 彩排：没法彩排（要线上数据）；`perfSummary` 的计数由 `npm run check` 里的单元测试覆盖

**4. 平台，一个一个来**

- 1.0.1 的 zip 在主检出的 `ref/release/1.0.1/`（不进 git）。Playgama 的包 2026-12-15 先在 757bb1a、再在 c3a1e96 重打（构建 `1.0.1+c3a1e96`，本地标签 `playgama-v1.0.1` 挪到那里，源码映射 `maps/1.0.1+c3a1e96/`；zip 另存 `potion-siege-playgama-c3a1e96.zip`）；Yandex 和 CrazyGames 的还是 `1.0.1+0fcc5cc`，上传前要在当时的 `main` 上重打
- [x] Playgama（2026-12-15，负责人点头）：上传 `potion-siege-1.0.1-757bb1a`（存档 `cmxoh4wgl0rc0hh0hwggekjcf`，构建检查 PASSED，Bridge 2.5.3）→ 目录更新（`send_playgama_catalog_update`，发布 `cmxoh7d3h1bxyjt0heqf7vxgf`，09:05 UTC PUBLISHED）。上传前按 `get_game_checklist` 核对：12-11 审计之后新增的只有 1.6.8（1:1 窗口），本地 700×700 铺满、没有裁切。沙盒没动，还是 c5f65df
- [ ] Yandex：合同、草稿、CSP、排行榜、商品都齐了以后，上传 `yandex-v1.0.1` 的 zip（第 3 节）
- [ ] iOS TestFlight：推 `ios-v1.0.1` 标签（这一下就开构建），或手动跑 `release-ios.yml`；真机核对（第 4 节）。原生 `MARKETING_VERSION` 还是 1.0，商店版本号要在 Xcode 里改
- [ ] CrazyGames：先过 [crazygames-retro.md](crazygames-retro.md) §6，再决定交不交 `cg-v1.0.1`
- 彩排：T10 从干净的树重新打了五个包并打了本地标签（见 CHANGELOG 1.0.1）；Playgama、Yandex 的打包脚本自带检查通过了。没有上传，没碰控制台
