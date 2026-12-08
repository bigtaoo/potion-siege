# 发布清单

**常青。** 四个平台各一份。细节（表单字段、密钥、MCP 工具名）在各自的长文里，这里只列顺序和不能漏的项。
发完一个平台，回 [STATUS.md](STATUS.md) 第 1 节写上构建的提交号和日期。

## 0. 每个平台都要先做的

- [ ] 从干净的工作树出包：`git status` 为空，在 `main` 上
- [ ] `npm run check` 绿（类型、lint、文件长度、行宽、单元测试、文档生成核对）
- [ ] 新事件、新存储键、新 SDK 已写进 [events.md](events.md)（`EVENT_NOTES`）和隐私政策 `public/privacy.html`
- [ ] 改了 `server/` 的 Dockerfile、docker-compose.yml 或 ci-deploy.sh：先按 `server/README.md`「Installing the hand files」手装到服务器并核对哈希，再推送。CI 部署会核对每个发出文件的哈希，不符就失败（CI 只在变量打开时部署）
- [ ] 商店文字（`store/<lang>/`）和游戏里的实际玩法一致：法术、药水数、关卡数
- [ ] 记下这次的构建提交号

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

来源：`ref/design/platforms-2026-12.md` (a)。到 2026-12-08 仓库里没有提交记录。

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
