# 测试设备矩阵

常青文档。哪些设备和环境实际测过、在哪测、测出了什么；空白就是没测过。新测了一台设备，在表里加一行，写上日期和出处。

## 1 实机

| 设备 | 系统 / 浏览器 | 测了什么 | 结论 | 日期和出处 |
| --- | --- | --- | --- | --- |
| 开发机（22 核、32 GB） | Windows，Chrome | 日常开发、`npm run framecost`、截图 | 基准机器 | 持续；`ref/design/live-data-2026-11.md` |
| Galaxy A16（Mali-G57 MC2） | Android，Chrome | 整局战斗帧率 | 2x 分辨率全程 60 fps，所以 G57 不在弱 GPU 名单里 | 2026-11-02；`src/view/quality.ts` 的 `WEAK_GPU` 注释 |
| iPhone（型号未记） | iOS，TestFlight 1.0 (4) | 安装、开局、能玩 | 能玩 | `docs/ios.md` 第 2 步 |
| iPhone（型号未记） | iOS，TestFlight 1.0 (18)（828c7ed） | 测试广告、同意表单、沙盒购买和恢复 | **未测**（`docs/ios.md` 写着还要查） | 2026-10-22 起 |
| 安卓低端机（≤3 GB、≤4 核、Mali-G31/G51/G52、老 Adreno） | — | — | **未测**，只靠 `startLevel` 的启发式降档 | — |
| 平板 | — | — | **未测** | — |

借鉴来的结论（在 standing 项目的设备上测的，不是本游戏）：3x 分辨率的包在 iPhone 15 上起不来，所以 iOS 画布上限是 2x（`IOS_RESOLUTION`）；saver 档 30 fps 在 iPhone 13 上越跑越卡（`ref/design/crazygames-launch-check.md`）。

## 2 模拟环境

| 环境 | 用在哪 | 出处 |
| --- | --- | --- |
| Chrome 仿真 390×844 @3x，CPU 降速 4 倍 | 帧耗时 `npm run framecost`；首屏时间（另加 Fast 3G） | `docs/perf.md` |
| Playwright 405×720 @1x，en-US | 冒烟 `npm run smoke`：开局、点击、战斗跑起来 | `scripts/smoke.mjs` |
| CrazyGames QA 工具 800×450 和全屏 | 广告、存档、横竖屏 | `docs/store-listing.md`「Before uploading」 |
| Playgama QA 工具 | 上传前检查 Bridge | `docs/store-listing.md`「Playgama」 |
| Yandex 假 `/sdk.js` + 开发版 | 语言自动切换、`ready → start`、存档、暂停 | `ref/design/platforms-2026-12.md` |
| 桌面宽屏（横放战场） | 宽屏时战场横过来 | 开发机 |
| `?native=1` 假桥 | 不用 Mac 试 iOS 外壳的广告、购买、通知 | `docs/ios.md`「Trying it without a Mac」 |

## 3 画质档位怎么选

`src/view/quality.ts`：桌面从 high 起（软件渲染从低一档起）；手机按内存 ≤3 GB、非苹果且 ≤4 核、弱 GPU 或软件渲染三条，每中一条降一档。之后按实测帧率自动升降，但不会高于起始档。战斗分辨率最高 2，非战斗画面用屏幕的满密度（网页最高 3x，iOS 最高 2x）。
