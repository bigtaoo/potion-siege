# 音频设计

常青文档。现在的声音是什么样、在哪改。S06（2026-12）补上了首领、胜负曲、换场淡变、新音效、音量滑块和压低音乐。

## 1 原则

- **几乎全部用代码合成**：音乐和大部分音效在 Web Worker 里按配方渲染成单声道缓冲（`src/audio/render.worker.ts`），不增加包体，也不卡主线程。同一个种子渲出来的声音每次都一样（`dsp.ts` 的 mulberry32）。
- **只有反应音是录音**：`public/sfx/rx_*.mp3` 共 14 段，单声道 MP3，由 `tools/reaction_sfx.sh` 从 Kenney 的 CC0 素材包（Impact Sounds、Sci-Fi Sounds）剪切、调平。上下文建好后才下载解码，没到的跳过不放（`samples.ts`）。
- **第一次点击或按键之前不出任何声音**（浏览器自动播放限制）。
- 广告、平台静音、切到后台标签页、玩家的开关，任何一个都让游戏静音（`engine.ts`、`mix.ts`）。

## 2 现在有什么

| 类别 | 内容 | 文件 |
| --- | --- | --- |
| 音乐 | 七首循环，4/4 整小节、首尾无缝（混响在循环上跑两遍）：工坊 `workshop`/`workshop2`、战斗 `battle`/`battle2`、首领 `boss`、胜利 `victory`、失败 `defeat`。配方在 `songs/`，共用的乐器在 `songKit.ts` | `music.ts`、`songs/*.ts` |
| 合成音效 | `tap`、`summon`、`merge`、`levelup`，九种药水各一个命中音 `hit*`（含光芒 `hitLight`、水银 `hitMetal`、荆棘 `hitVine`），`kill`、`blast`、`boss`、`wallHit`、`wave`、`horde`、`win`、`lose`、`crystal`、`chest`；奖励用 `chestOpen`、`upgrade`、`unlock`、`star` | `sfx.ts`、`sfxMore.ts`（`SFX_IDS`） |
| 反应录音 | 14 种反应各一段 | `samples.ts`、`public/sfx/` |
| 事件到声音 | 战斗事件对应哪个声音；屏幕用的具名提示音 `CHEST_OPEN`、`UPGRADE`（买强化）、`UNLOCK`、`starCue(n)`（第 n 颗星高一级），用 `g.audio.cue(c)` 播 | `cues.ts` |

每个音效有自己的音量、同时最多几份（`limit`）、两次起播的最短间隔（`gap`）和随机音高幅度（`vary`）；`mix.ts` 按这些丢掉多余的，大群敌人时不会糊成一片。

### 什么场景放什么曲

`game/musicScene.ts` 的 `sceneTrack`：主页和标题放工坊（按已打局数单双在两首间换），战斗按关卡单双放 `battle`/`battle2`，首领一出场就换首领曲，直到这局结束都不换回去；结算画面放胜利或失败曲。场景中途不会换变奏。

### 换曲

`audio/musicPlan.ts` 的 `handover` 决定新旧两首怎么交接，`musicDeck.ts` 执行：

- 普通换曲：交叉淡变 1.6 秒（`FADE`）；会话里第一首 0.8 秒淡入。
- 进首领：旧曲 0.8 秒退出，首领曲 0.6 秒进来。
- 进胜利/失败：旧曲 0.5 秒退出，等 1.7 秒让胜负音效单独响完，再 1 秒淡入。

所有增益都在音频时钟上斜坡变化，不会爆音（在浏览器里量过：战斗 → 首领 → 胜利，相邻采样最大跳变 ≤ 0.094，换曲处无尖峰）。

页面首包里只有曲名和音效的名字、混音参数（`tracks.ts`、`sfxMeta.ts`），配方只进 Worker；没有 Worker 时第一次在主线程渲染才按需加载配方块（`renderQueue.ts`）。

音乐在 Worker 里按需渲染，一次一首：先渲音效，再渲当前要的曲，然后按 `FOLLOWS` 渲接下来可能用到的。内存里最多留 5 首（`KEEP_MAX`），多出的丢掉以后用到再渲。

### 压低音乐（ducking）

标了 `duck: true` 的提示音（反应、施法、合并加成）一响，音乐在 0.06 秒内降到 45%，保持到这个声音结束（最多 1.6 秒），再用 0.45 秒回升（`musicDeck.ts` 的 `DUCK`、`dip`）。连着响只是从当前值重新计时，不会叠着压得更低。

## 3 设置

存档的 `save.sound`（`sim/soundSave.ts`）：`music`、`sfx` 两个开关（默认开），`musicVol`、`sfxVol` 两个音量（0..1，默认 1），另有 `shake`（震屏，`null` 跟随系统的减少动态效果）、`haptics`（震动）、`hints`。旧存档没有音量字段，读出来是 1，开关照旧；坏值按宽松解析落回默认。

设置面板和暂停面板里，音乐、音效各一行：点行还是一键静音，行上的滑块调音量。静音不改音量；从静音往上拖就把声音打开；拖到 0 开关仍是开的。拖动时实时生效，松手才存档和重画；音效滑块松手时放一声 `tap` 让玩家听到大小。音量按平方映射到增益（`volumeGain`），低处调得更细。滑块在 `view/volumeRow.ts`，动作在 `game/volumeActions.ts`，S10 在这上面扩设置。

## 4 已知缺口

- 宝箱晃动和奖励数字滚动没有自己的声音（`game/rewardFlow.ts` 的 `REWARD_SOUNDS` 里是 null），由开箱和水晶飞入的声音带过去。

## 5 试听

开发服务器下打开 `sound-test.html`（`audition.ts`），走的是游戏同一套引擎，限流、交叉淡变、压低和音量都和玩家听到的一样：

- 按组列出每个音效（界面、奖励、命中、战斗），反应录音单独一组；
- 每首音乐一个按钮，注明 BPM 和长度；「整场」按钮依次放战斗 → 8 秒后首领 → 16 秒后胜利，用来听换曲；
- 压低试听：在音乐上放一个施法或反应音；
- 音乐和音效两个音量滑块。
