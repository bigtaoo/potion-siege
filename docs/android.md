# Android 壳

**常青。** Capacitor 的 Android 壳：怎么出调试包、桥怎么接、广告和提醒怎么走、还缺什么。上架步骤在 [release.md](release.md) 第 6 节。
iOS 壳的同名机制在 [ios.md](ios.md)，这里只写 Android 不一样的地方。

截至 2026-12-08（S15）：只有**调试包**，没有 Play 账号、没有正式签名、没有 Play Games。

## 1. 出调试包

本机一次性准备（不在仓库里，也不设全局环境变量）：

- JDK 21：`~/Android/jdk-21*`（Temurin）
- Android SDK：`~/Android/sdk`，装 `platform-tools`、`platforms;android-36`、`build-tools;36.*`
- `android/local.properties` 写 `sdk.dir=...`（被 `.gitignore` 忽略）

然后：

```powershell
npm run android:debug
```

`scripts/androidDebug.mjs` 依次：`npm run build:android`（写 `dist-android/`）→ `npx cap sync android` → `gradlew assembleDebug`，
`JAVA_HOME`、`ANDROID_HOME` 从环境变量取，没有就在 `~/Android/` 下找。参数：

| 参数 | 作用 |
|---|---|
| `--skip-web` | 不重新打网页层，只同步和编译 |
| `--install` | 编完 `adb install -r` 装到连着的设备并启动 |

包在 `android/app/build/outputs/apk/debug/app-debug.apk`。调试包里 `chrome://inspect` 能连到页面（Capacitor 的默认；正式包连不上）。
浏览器里开发用 `npm run dev:android`（端口 5183，`?native=1` 换上 iOS 的假桥 `fakeNative.ts`）。

**每条 `cap` 命令都要写平台名**：`capacitor.config.ts` 按命令行里有没有 `android` 选网页目录和页面来源，裸的 `npx cap sync` 会把 iOS 的包塞给 Android。

## 2. 结构

| 层 | 文件 | 作用 |
|---|---|---|
| 入口 | `src/main.android.ts` → `src/shellMain.ts` | 和 iOS 共用启动：启动记录、热更新回报、错误兜底 |
| 平台 | `src/platform/android/AndroidPlatform.ts` | 继承 `IosPlatform`，名字 `android`，热更新清单换成 Android 的 |
| 桥（页面侧） | `src/platform/android/androidBridge.ts` | 把 `window.PSAndroid` 转成 iOS 的 `PSNative` 形状，于是存档镜像、AdMob、提醒都直接用 iOS 的模块 |
| 桥（原生侧） | `android/app/src/main/java/com/gamestao/potionsiege/` | 见下表 |
| 震动 | `src/platform/nativeHaptics.ts` | `@capacitor/haptics`，两个壳一样 |
| 构建 | `vite.android.config.js`、`scripts/androidDebug.mjs` | 网页层写 `dist-android/`，信标 `h=android` |

原生侧：

| 类 | 作用 |
|---|---|
| `MainActivity` | 在 `super.onCreate` 之前注册 `PSShell`，所以桥在页面加载前就在 |
| `PSShell`（本地 Capacitor 插件） | `load()` 里 `addJavascriptInterface(PSBridge, "PSAndroid")`；回到前台时第一次启动 AdMob、刷新提醒状态；用 `window.__psAndroid(name, json)` 推送 |
| `PSBridge` | 页面能调的方法，`@JavascriptInterface`，在后台线程上跑，要动界面的切回主线程 |
| `KeyStore` | 存档镜像：SharedPreferences `ps.kv` |
| `AdMob` | 照着 `AdMob.swift` 写：UMP 同意 → 初始化 → 预载激励和插屏，失败退避重试（15 s 起翻倍，最多 300 s） |
| `Notifications`、`ReminderReceiver` | 本地提醒，见第 4 节 |

### 桥（`window.PSAndroid`，版本 2）

`addJavascriptInterface` 只传字符串和数字，所以状态以 JSON 文本返回。`shell.test.ts` 把两边的方法名、推送名、JSON 键按文本钉在一起。

| 方法 | 返回 / 作用 | 对应 iOS |
|---|---|---|
| `version()` | `2` | `PSNative.v` |
| `saved()` / `save(k, v)` | 镜像的键值（JSON） / 写一条 | 同 |
| `openUrl(url)` | 只开 http/https，系统浏览器 | 同 |
| `languages()` | `LocaleList` 的语言标签（JSON 数组） | 同 |
| `device()` | `samsung SM-A165F Android 16` | 同 |
| `adState()` / `showAd(kind)` / `adPrivacy()` | AdMob 状态 / 放一条 / 隐私选项表单 | 同 |
| `notifyState()` / `notifyAsk()` / `notifySchedule(id, at, title, body)` / `notifyCancel(id)` | 提醒 | `notify()` 等；Java 里不能叫 `notify()`（`Object` 上是 final） |

推送：`adState`、`adEvent`（`started`、`done`）、`notify`。

版本 2 意味着：**没有商店**（去广告卡等 Play Billing，S21），**没有 Game Center**，存档主人是访客（`gameCenter.player()` 为 null）。

## 3. 页面来源（永久）

Android 的页面来自 `https://android.gamestao.com`（`capacitor.config.ts` 的 `ANDROID_HOSTNAME`），不是 Capacitor 默认的 `https://localhost`：

- 游戏把 localhost 当本地预览，不发统计、不存存档副本（`src/game/startup.ts`、`src/save/saveKeeper.ts`）。换个主机名就不用碰这些文件。
- 存档在这个来源的 localStorage 里，**上架后不能再改**，改了玩家的存档就留在旧来源里。
- 这个域名不需要真的存在：Capacitor 在本地拦截它。
- 收集器的 `HOSTS`（`server/collector.mjs`，管开页信标 `open_*`、`loaded_*`）在本地 main 里已经有 `android`；服务器装上这一版之前，线上仍会丢掉 Android 的这两种信标。
  普通事件和排行榜不按平台名过滤，照常收。

## 4. 广告、同意、提醒

**AdMob**（`AdMob.java`）：

- 应用 ID 和广告单元现在都是 Google 的演示值（`AndroidManifest.xml` 的 `APPLICATION_ID`、`AdMob.java` 的 `TEST_*`），`LIVE = false`。演示单元只出测试广告。
- 上架前：在 AdMob 建 Android 应用和两个单元，填进 `LIVE_REWARDED`、`LIVE_INTERSTITIAL` 和清单的 `APPLICATION_ID`，把 `LIVE` 改成 `true`。**不要自己点真广告。**
- 和 iOS 一样只要非个性化广告（`npa=1`），先过 Google 的 UMP 同意表单，`canRequestAds()` 为真才加载。
- 玩家在隐私选项里撤回同意：已加载的两条丢掉，撤回时还在加载的那条回来后也不留。再次同意时马上重新加载，不用重开应用。
- 启动时没网（问不到 Google）：每次回到前台再问，另外 AdMob 自己按 15 s 起、翻倍到 5 分钟的间隔重试，玩家一直留在游戏里也能等到广告。
- 欧盟的同意表单要在 AdMob 后台配好「隐私和消息」才会出现；没配时测试设备上不弹，属正常。

**提醒**（`Notifications.java`、`ReminderReceiver.java`）：

- `AlarmManager.setAndAllowWhileIdle`：不精确（系统可能晚几分钟），不需要 `SCHEDULE_EXACT_ALARM` 权限。
- Android 13 起要 `POST_NOTIFICATIONS`：只在玩家点了「提醒我」（`notifyAsk`）时弹系统询问，启动时不弹。拒绝过一次后状态为 `off`，游戏不再问。
- 订好的提醒存在 SharedPreferences `ps.reminders`，重启手机或更新应用后由 `ReminderReceiver` 重新订上；每次启动 `Notifications` 也重订一遍（从备份恢复到新手机时闹钟不会跟着恢复）。
- 通知渠道用应用名命名，所以没有新的要翻译的文字；标题和正文由页面传进来，已经是玩家的语言。

## 5. 存档、震动、清晰度、热更新

- **存档**：页面的 localStorage 为主，镜像到 SharedPreferences `ps.kv`，和 iOS 一样能在 WebView 存储被清时恢复。服务器副本（`/s`）的主人是访客 ID；Play Games 来了再像 Game Center 那样认主（要新壳，桥版本 3）。
- **震动**：`nativeHaptics.ts` 用 `@capacitor/haptics`（轻、中两档），iOS 同样换成了它。iOS 因此多了一个 pod（`CapacitorHaptics`），**要出新的 iOS 壳**：`scripts/nativeDiff.mjs` 看到 `@capacitor/*` 和 `capacitor.config.ts` 变了，会拦住 `ota-ios`，直到新的 `MARKETING_VERSION`。
- **清晰度**：`densityCap('android')` 是 3，和网页一样：主页、结算这些静止画面用满 3x；战斗按档位最多 2x（`LEVELS`）。所以 3x 的 Android 手机打仗时还是 2x。Galaxy A16（Mali-G57）在 2x 全程 60 fps（[devices.md](devices.md)）。
- **热更新**：`AndroidPlatform` 读 `https://ps-ota.gamestao.com/android/manifest.json`，规则和 iOS 一样（`src/platform/ios/ota.ts`）。网页层版本是 `0.0.0` 时（本地调试包）不查。清单、托管和发布流程还没有，所以现在 Android 收不到热更新。
  - **暂不写 `ota-android` 工作流（T09，2026-12-13 定）。** `ota-ios.yml` 的每一步都靠一个已经发出去的壳：版本号取自最近一次成功的 `release-ios` 运行，`scripts/nativeDiff.mjs` 拿这次和那个壳比原生部分，清单里的 `minNativeVersion` 也是那个壳的版本。Android 现在只有本地调试包：没有 Play 账号、没有正式签名的包、没有 `release-android` 工作流，也没有一台装着正式壳的手机。照着抄一份出来，它要么没有基准可比，要么只能拿调试包当基准，发出去的网页层没有人收得到，也没法在真机上验证回滚。所以先不做，免得留一个从来没跑过、看着能用的发布工作流。
  - **什么时候做：** 第一个 Android 正式包进了 Play 内部测试轨道、有了 `release-android` 工作流（出签名包并留下 `versionName`）之后。到时照 `ota-ios.yml` 写：取最近一次 `release-android` 的版本，`nativeDiff` 比 `android/` 和 `@capacitor/*`，`npm run build:android` 加 `PS_BUNDLE_VERSION`，`npm run smoke -- android`，`otaSign` 签名，清单和 zip 放到同一个 Worker（`wrangler/ota.jsonc`）的 `android/` 下，只用 `workflow_dispatch`。冒烟里已经有 `android` 这一项（假的 `PSAndroid` 桥）。

## 6. 在真机上测过的

2026-12-08，Galaxy A16（SM-A165F，Android 16，屏幕 1080×2340，dpr 2.81），`npm run android:debug -- --install` 装的调试包，语言跟系统走（zh-Hans）。

| 项 | 结果 |
|---|---|
| 第一场战斗打完 | 过：新手教学 1-4 步都出，6 波打完 2:31，击杀 291，3 星，+144 晶石，墨里克开场白在结算页 |
| 一条测试激励广告 | 过：联网后状态 `on`（rewarded、interstitial 都已加载，privacyOptions 为真，Google 演示 app id 没弹同意表）；`PSAndroid.showAd('rewarded')` 放出“测试广告”，推送 `started` → `done ok:true`，关掉后下一条自动加载 |
| 没网时启动 | 广告停在 `pending`，`error` 写 `consent 2: Error making request.`；之后每次回到前台（`handleOnResume`）和 AdMob 的定时重试都再问 Google，直到有回答（重试都没在真机上断网测过） |
| 杀掉进程后重开，存档还在 | 过：`am force-stop` 后重开，回到首页第 2 关，晶石 544、第 1 关 3 星都在；`mb.save` 和 `PSAndroid.saved()` 的副本一致 |
