# 音频设计

常青文档。现在的声音是什么样、在哪改。要做的改动在 `docs/plan-2026-12.md` 的 S06。

## 1 原则

- **几乎全部用代码合成**：音乐和大部分音效在 Web Worker 里按配方渲染成单声道缓冲（`src/audio/render.worker.ts`），不增加包体，也不卡主线程。同一个种子渲出来的声音每次都一样（`dsp.ts` 的 mulberry32）。
- **只有反应音是录音**：`public/sfx/rx_*.mp3` 共 14 段，单声道 MP3，由 `tools/reaction_sfx.sh` 从 Kenney 的 CC0 素材包（Impact Sounds、Sci-Fi Sounds）剪切、调平。上下文建好后才下载解码，没到的跳过不放（`samples.ts`）。
- **第一次点击或按键之前不出任何声音**（浏览器自动播放限制）。
- 广告、平台静音、切到后台标签页、玩家的开关，任何一个都让游戏静音（`engine.ts`、`mix.ts`）。

## 2 现在有什么

| 类别 | 内容 | 文件 |
| --- | --- | --- |
| 音乐 | 两首循环：工坊（`workshop`）、战斗（`battle`），4/4 整小节，首尾无缝（混响在循环上跑两遍）。换曲时交叉淡入淡出 | `music.ts` |
| 合成音效 | `tap`、`summon`、`merge`、`levelup`，六种药水各一个命中音 `hit*`，`kill`、`blast`、`boss`、`wallHit`、`wave`、`horde`、`win`、`lose`、`crystal`、`chest` | `sfx.ts`（`SFX_IDS`） |
| 反应录音 | 14 种反应各一段 | `samples.ts`、`public/sfx/` |
| 事件到声音 | 战斗事件对应哪个声音 | `cues.ts` |

每个音效有自己的音量、同时最多几份（`limit`）、两次起播的最短间隔（`gap`）和随机音高幅度（`vary`）；`mix.ts` 按这些丢掉多余的，大群敌人时不会糊成一片。

## 3 设置

存档的 `save.sound` 里：`music`、`sfx` 两个开关（默认开），另有 `shake`（震屏，`null` 跟随系统的减少动态效果）、`haptics`（震动）、`hints`。现在只有开关，没有音量滑块。

## 4 已知缺口

- 后加的光芒、水银、荆棘三种药水没有自己的命中音，退回用奥术的（`cues.ts`）。
- 没有首领曲、胜利曲、失败曲，战斗中不随局势换曲。
- 反应音和施法音响起时不压低音乐。

## 5 试听

开发服务器下打开 `sound-test.html`（`audition.ts`）：每个音效和两首音乐，走的是游戏同一套引擎，限流和交叉淡入都和玩家听到的一样。
