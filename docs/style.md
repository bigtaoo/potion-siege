# 美术和 UI 规范

常青文档。所有画面、角色、UI 改动都对照本页。来源：`ref/design/visual-polish-plan.md` 第 1 节（2026-12-03，五条质感线都照它做，已合进 main）和 `ref/design/ui-palette-audit.md`（2026-10-22 起的配色和对比度审查）。那两份是带日期的报告，本页是它们定下来的、现在仍然有效的规则；规则变了改本页，报告不改。

第 8 节色板由 `npm run gdd` 从 `src/view/kit/palette.ts` 生成。

## 1 不能动的设计

- **英雄是活的药水瓶，合成就是混合药水**；敌人是发条机械军团。每种敌人的身体轮廓要一眼能分开。
- **城墙从上往下看**，格子只让那一列变厚，不在墙上挖洞（`stone.ts`）。城墙血量看药剂管的液面，不显示 `1000 / 1000` 这样的数字。
- 角色用 cutout rig 做动画（`src/view/rig/`）。受击闪白、残骸这些整图跟着根骨骼走（`Rig.ride`）。部件框旁边多出来的小条（肩膀、裙摆、扳手）不单独拆成部件，在 `art/rigs/<名>.json` 里用 `also` 挂到所属部件上，`tools/rig_parts.py` 切成同一个异形精灵。
- 不用别的游戏或角色的外形。

## 2 光和影

- **光从左上方来**，方向约 (−0.6, −0.8)。角色高光、UI 高光、投影方向都照这个。
- **接地影**是脚下的实心椭圆：宽 = 0.70 × 单位显示宽，高 = 0.22 × 椭圆宽，中心往右下偏 0.06 × 单位宽；颜色 `P.shade`，场地上 alpha 0.28，墙顶石板上 0.22。飞行单位的影子随离地高度缩小变淡，最低 alpha 0.12。影子用烘好的圆盘贴图拉伸（参照 `battleView/enemyMarks.ts`），不每帧重建 Graphics。
- **不用混合模式**：`SpriteLayer.put` 不会重置 blendMode。发光用浅色加 alpha 叠。

## 3 角色

- **描边按显示尺寸统一**：1080 宽的设计坐标里约 3.0–3.5 单位，颜色 `P.line`，不用纯黑。源图的描边约为源图高的 1.55%，各角色显示大小不同，所以要先量显示出来的宽度，再反算 flatten 参数。
- **明暗两层**：底色一层，暗面一层（底色 ×0.72，稍偏暖紫）。只有玻璃和金属多加一道左上方的弧形高光。
- **不要**白色贴纸边、渐变、地面上的紫色影子（AI 生成图自带的这些都要去掉）。
- 颜色数按 `flatten.py` 的约 24 色。

## 4 UI 材质

只有三种材质，加一种读数牌：

| 材质 | 用在哪 | 颜色 |
| --- | --- | --- |
| 深胡桃木 | 底栏、侧板、按钮底座 | `P.woodDark` / `P.wood` / `P.woodLight`，木纹是 ±6% 的细条 `P.grainLight` / `P.grainDark` |
| 黄铜 | 所有边框、圆章、进度条框 | `P.brass` 面，上沿 1 单位 `P.brassLight`，下沿 `P.brassDark` |
| 羊皮纸 | 面板、卡片、说明 | `P.paper` / `P.paperDark`，字用 `P.ink` |
| 读数牌 | 战斗中压在场地上的数字、提示牌 | 深胡桃木 alpha 0.82，加 2 单位黄铜细边 |

**按钮的状态：**

- **可用**：面色饱和，顶部 35% 高光带（`P.gloss`），底部 8 单位的唇，下面有投影。
- **钱不够**：面色压到 55%，去掉高光，价格用 `P.red`。
- **冷却中或锁定**：`P.locked`，加进度或锁的图标。
- **完全不能用**：`P.off` / `P.offDark`，白字对比 4.8:1。只给真正禁用的按钮。

**新颜色一律先加进 `P`（`src/view/kit/palette.ts`）**，代码里不写裸的十六进制颜色。

**HTML 面板**（通行证、活动、好友、对战、结算条，`src/live/passPanel.ts`、`src/social/sheet.ts`、`endStrip.ts`）用同样的三种材质：羊皮纸底、胡桃木框、黄铜边，按钮分木色、绿、红，输入框奶油色，滚动条是自画的黄铜条。样式都在 `src/social/sheetStyle.ts`，颜色从 `P` 转成 CSS，字体串从 `ui.ts` 的 `FONT` 复制一份（改字体时两处都改）。

## 5 字和对比度

- 字体现在是系统粗体（`src/view/ui.ts` 的 `FONT`），部分语言用本地字体（`LOCAL_FONT`）。展示字体 Lilita One 评估过、**没上**：只影响拉丁文字，代价是首屏多加载一个字体。要上的话：只换拉丁文字和数字，woff2 子集不超过 40 KB、第一帧之后加载，`layout/measure.ts` 的布局检查必须仍然通过。
- 所有数字描边 `P.line`，加 2 单位下投影。
- 最小字号 28–34 设计单位（约手机上 10–12 pt）。正文提到 48 的提议没采纳（要重排工坊、商店、药剂详情）。
- 浅色板上的文字至少 4.5:1：红字用 `P.redInk`，绿字用 `P.greenInk`，次要文字和锁定文字用 `P.inkSoft`。
- 主页红点最多 2 个，前 5 局只 1 个（`homeDots.ts`）。
- 墙血管分三档颜色（绿 / 琥珀 / 红，`kit/hpBand.ts`），不脉动。

## 6 动效节奏

- 面板出现 180 ms，ease-out-back；关闭 120 ms。
- 数字变化：放大到 1.15 倍再回弹，共 120 ms。
- **命中停顿**只改表现层，30 Hz 逻辑帧不动；只用于 boss 致命一击、终极合成、炸弹落地，40–70 ms。
- **震屏**最多 6 个设计单位、200 ms，只给 boss、炸弹和城墙重击；设置里有开关（`save.sound.shake`）。
- 反馈分轻重：击杀 < 合成 < 施法 < boss 死亡。

## 7 性能和加载（硬限制）

- 任何画面改动，`npm run framecost` 的 horde 数据增加不超过 0.3 ms/帧。计时噪声大（同一构建 21–32 ms 摆动），所以还要数屏幕上可见的显示对象，对象数涨了要找出是谁加的。
- 小装饰（血条的黄铜边框、红条高光）只在画质 high 档画，用 `impactTier.trims()` 判断；粒子、暗角、云影按 `quality.ts` 的档位降级，最低一档全关。
- 新贴图走 `art/web` → `python tools/to_webp.py`，第一帧之后加载。首屏 4.83 s 不能变慢。
- 不对整个舞台加 Pixi 滤镜。

## 8 色板

`P` 是全游戏的主题色，`LIGHT` 是首页和面板的浅色表面。用途一栏取自源码注释，空的看第 4 节。

<!-- gdd:begin palette -->
| 代号 | 色值 | 源码注释（用途） |
| --- | --- | --- |
| `P.line` | `#24140a` | — |
| `P.wood` | `#5b3a22` | — |
| `P.woodDark` | `#3d2615` | — |
| `P.woodLight` | `#7a5233` | — |
| `P.brass` | `#d9a441` | — |
| `P.brassLight` | `#f7d77e` | — |
| `P.brassDark` | `#8f5c1d` | — |
| `P.paper` | `#f3e2bd` | — |
| `P.paperDark` | `#dcc08a` | — |
| `P.medalFace` | `#e9d3a4` | The face of a home button's medal (the top bar, the tabs): parchment, so the brown and brass icons in their black line stand out on it at about 4:1 where wood gave them 1.3:1. |
| `P.ink` | `#4a2c16` | — |
| `P.inkSoft` | `#765637` | — |
| `P.cream` | `#fff1d6` | — |
| `P.soft` | `#f0dcc0` | — |
| `P.red` | `#e5484d` | — |
| `P.redInk` | `#b23a2a` | Red words on the light board (a weakness, a warning): darker than `red` to read at 5:1. |
| `P.green` | `#4cc35a` | The one success green: a tick, a filled bar, a green button's face. |
| `P.greenDark` | `#2b7c36` | Its shade: a green button's lip, a stem. |
| `P.greenOn` | `#3c9a4a` | A switch or medal that is on. |
| `P.greenInk` | `#2b6a33` | Green words on the light board (the next level, owned): 5.8:1 on the face. |
| `P.locked` | `#8a7d6a` | Locked or not yet seen: the grey-brown of a closed card or padlock. |
| `P.umber` | `#3e3128` | The dark umber the battle's labels and the commander's badge are outlined in. |
| `P.grainLight` | `#613e25` | The walnut's grain: thin strips 6% lighter and darker than `wood`. |
| `P.grainDark` | `#56371f` | — |
| `P.shade` | `#1a120c` | Every cast shadow: under a unit on the field, under a button or a plate. |
| `P.gold` | `#ffcf3f` | The gold of coins and the numbers that count them; its glint. |
| `P.goldLight` | `#fff3b0` | — |
| `P.gloss` | `#ffffff` | The highlight band along the top of a lit button. |
| `P.violet` | `#8f5ce0` | The upgrade button's violet and its lip; a red button's lip. |
| `P.violetDark` | `#5a35a0` | — |
| `P.redDark` | `#9a2a2e` | — |
| `P.off` | `#80705a` | A button that cannot be used at all (not just short of gold): the taupe and its lip, dark enough that the white words on it read (4.8:1). |
| `P.offDark` | `#5a4e3f` | — |
| `P.sunlight` | `#ffe3a8` | The workshop's window light: the shaft across the room and the pool it leaves on the floor. |
| `P.pane` | `#bfdbe0` | The sky in the workshop's window panes. |
| `P.glassBlue` | `#3f8fd0` | The blue of a potion on the workshop's shelves (the others are violet, green, red and gold). |
| `P.greenLight` | `#a6ee8c` | The wall's health tube in its three bands (kit/hpBand.ts): the full green's shine, the amber of a wall half down and its shine, the red's shine. |
| `P.amber` | `#f0a531` | — |
| `P.amberLight` | `#ffd68a` | — |
| `P.redLight` | `#ff9a8a` | — |
| `LIGHT.face` | `#f8f0de` | — |
| `LIGHT.seam` | `#ebdfc6` | — |
| `LIGHT.inset` | `#e6dac2` | — |
| `LIGHT.insetEdge` | `#cbb994` | — |
| `LIGHT.tile` | `#eee3cc` | — |
| `LIGHT.tileLip` | `#d5c4a3` | — |
| `LIGHT.card` | `#f6eedb` | — |
| `LIGHT.cardLip` | `#e0d2b4` | — |
| `LIGHT.wall` | `#d8c6a2` | — |
| `LIGHT.wallAlt` | `#decdab` | — |
| `LIGHT.wallSeam` | `#c2ab82` | — |
| `LIGHT.bar` | `#eadcbf` | — |
| `LIGHT.edge` | `#6e4c2f` | Outlines on the light surfaces: brown, softer than the black line. |
| `LIGHT.crystal` | `#1767ad` | — |
<!-- gdd:end palette -->
