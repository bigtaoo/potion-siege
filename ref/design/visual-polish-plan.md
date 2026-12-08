# 质感提升：完整方案和并行分工（2026-12-03）

目标：每个画面都显得用心、统一、有层次。所有改动都对着同一份风格规范（第 1 节）做；工作分成 5 条线（第 2 节），每条线只改自己名下的文件，所以能同时开工。

起点：`main` da29a68，和 origin/main 一致。截图和现状问题在 `ref/store/playgama_assets/01_battle_1920x1080.png`、`02_home_1920x1080.png`，以及 `ref/store/crazygames/preview_*.mp4`。

## 0. 现在的问题

1. **画风有三套**。
   - 药水瓶：平涂、细描边。
   - 小兵：粗黑描边。
   - 坦克 boss：厚涂，细节很多。
   - 法师：一圈白色贴纸边。
2. **UI 材质很杂**。木头底栏、石墙、深蓝黑胶囊（`hudPlates.ts` 的 `PLATE` 0x0a1320 不在主题色里）、米灰按钮、浅木板首页混在一起。Upgrade 和 Summon 看起来像禁用的。
3. **画面平，没有光影**。
   - 草地和路是平涂的，没有暗角，影子也不统一。
   - 横屏时左边一大块浅色地板上只有法师。
   - 竖屏时路面大部分是空的。
4. **有像调试信息的东西**。
   - 竖排的 `1000 / 1000`。
   - 每个敌人头上都有一根小红条。
   - 连击 `⚙×N` 是灰色的。
5. **反馈的力度不分轻重**。击杀、合成、施法、boss 死亡，分量都差不多。

## 1. 风格规范（所有会话都必须遵守）

### 1.1 光和影
- **光从左上方来**，方向约 (−0.6, −0.8)。角色的高光、UI 的高光、投影方向都照这个来。
- **接地影**：在脚下画实心椭圆。
  - 宽 = 0.70 × 单位显示宽度，高 = 0.22 × 椭圆宽。
  - 中心往右下偏 0.06 × 单位宽。
  - 颜色 0x1a120c：在场地上 alpha 0.28，在墙顶石板上 alpha 0.22。
  - 飞行单位的影子跟着离地高度缩小、变淡，最低 alpha 0.12。
  - 影子用烘好的圆盘贴图拉伸成椭圆（参照 `battleView/enemyMarks.ts` 现在的做法），不要每帧重建 Graphics。
- **不用混合模式**，因为 `SpriteLayer.put` 不会重置 blendMode。发光用浅色加 alpha 叠上去。

### 1.2 角色
- **描边按显示尺寸统一**：在 1080 宽的设计坐标里约 **3.0～3.5 单位**，颜色 `P.line` 0x24140a，不用纯黑。
  - 现在源图的规则是「描边 = 源图高的约 1.55%」（瓶身 256/4，终极 400/6，法师 320/5），但各角色显示大小不同，所以看上去粗细不一。
  - 改的时候先测每种角色显示出来的描边宽度，再按目标反算 flatten 的参数。
- **明暗两层**：底色一层，暗面一层（暗面 = 底色 ×0.72，往暖紫偏一点）。只有玻璃和金属多加**一道左上方的弧形高光**。
- **不要**白色贴纸边、渐变、地面上的紫色影子（这些都是 AI 图里自带的）。
- 颜色数仍按 flatten.py 的约 24 色。

### 1.3 UI 材质（只有这三种，加上一种读数牌）
| 材质 | 用在哪 | 颜色 |
|---|---|---|
| 深胡桃木 | 底栏、侧板、按钮的底座 | `P.woodDark` / `P.wood` / `P.woodLight`，木纹用同色系 ±6% 的细条 |
| 黄铜 | 所有边框、圆章、进度条框 | `P.brass` 当面色，上沿 1 单位 `P.brassLight`，下沿 `P.brassDark` |
| 羊皮纸 | 面板、卡片、说明 | `P.paper` / `P.paperDark`，字用 `P.ink` |
| 读数牌（替换深蓝黑胶囊） | 战斗中压在场地上的数字 | 深胡桃木，alpha 0.82，加 2 单位黄铜细边 |

- **按钮分三种状态**。
  - **可用**：面色饱和，顶部 35% 是高光带，底部有 8 单位的唇，下面有投影。
  - **钱不够**：面色压暗到 55%，去掉高光，价格用 `P.red`。
  - **冷却中或锁定**：用 `P.locked`，加进度或锁的图标。
  - 现在的米灰 `off` 只给真正禁用的按钮用。
- 新的颜色一律先加到 `P` 里，不在代码里写裸的十六进制颜色。

### 1.4 字体
- 标题和数字用一种展示字体：首选 Lilita One，A 线来评估。
- 限制条件：
  - 15 种语言里，中日韩、俄文等不在 Lilita One 的覆盖范围，这些语言继续用现在的系统粗体，**只换拉丁文字和数字**。
  - woff2 子集不超过 40 KB，在第一帧之后再加载。
  - `layout/measure.ts` 按字体测量宽度，换字体后布局检查必须仍然通过。
- 所有数字统一用描边 `P.line` 加 2 单位下投影。

### 1.5 动效节奏
- 面板出现 180 ms，用 ease-out-back；关闭 120 ms。
- 数字变化：放大到 1.15 倍再回弹，共 120 ms。
- **命中停顿**：只改表现层，30 Hz 的逻辑帧不动。只在 boss 受致命一击、终极合成、炸弹落地时用，40～70 ms。
- **震屏**：最多 6 个设计单位、200 ms，只给 boss、炸弹和城墙重击；设置里加一个「减少晃动」开关。

### 1.6 性能和加载（硬限制）
- 每条线 `npm run framecost` 的 horde 数据，增加不超过 **0.3 ms/帧**。
- 计时噪声很大（同一个构建在 21～32 ms 之间摆动），所以还要**数屏幕上可见的显示对象**：对象数比计时稳，涨了就要找出是谁加的。
- 小装饰（血条的黄铜边框、红条高光这类）只在画质 high 档画，用 `impactTier.trims()` 判断。
- 新贴图走 `art/web` → `python tools/to_webp.py`，并在**第一帧之后**加载。首屏时间是 4.83 s，不能变慢。
- 粒子、暗角、云影这些装饰按 `quality.ts` 的档位降级，最低一档全部关掉。
- 不对整个舞台加 Pixi 滤镜。
- `src/`、`scripts/`、`server/` 里每个文件不超过 500 行，测试文件也算。新功能写成新模块。

### 1.7 不能动的设计
- 城墙从上往下看，**格子只让那一列变厚**，不在墙上挖洞（`stone.ts`）。
- 英雄是活的药水瓶，敌人是发条机械军团。
- 角色用 cutout rig 做动画（`src/view/rig/`）。受击闪白、残骸这些整图跟着根骨骼走（`Rig.ride`）。
- 一个部件的框旁边多出来的小条（肩膀、裙摆、扳手），不要单独拆成部件：在 `art/rigs/<名>.json` 里用 `also` 把它们挂到所属部件上，`tools/rig_parts.py` 会把它们切成同一个异形精灵。苦力因此是 9 个部件，壮汉是 7 个。
- 不要用别的游戏或角色的外形。

## 2. 五条并行线

每条线各开一个会话，在自己的 worktree 和分支上做，只改自己名下的文件。
- 共用文件（`BattleView.ts`、`art.ts`、`ui.ts`）只允许加几行挂接代码，改了什么写进报告，合并时在这边统一处理冲突。
- 每个会话的 dev 端口和取图 sink 端口各不相同，见各线说明。

### A. UI 体系：组件库、战斗 HUD、首页、菜单
**文件**：
- `src/view/kit/*`、`Hud.ts`、`hudPlates.ts`、`hudLand.ts`、`hudMods.ts`
- `SideInfo.ts`、`sideLook.ts`、`sideSkills.ts`、`sideWaves.ts`、`speedButton.ts`、`buttonFill.ts`、`summonPrice.ts`
- `home/*`、`Home.ts`、`homeDots.ts`、`codex/*`、`pausePanel.ts`、`soundSwitches.ts`、`updatePrompt.ts`
- `ui.ts` 里的字体部分

**做什么**：
1. 在 kit 里实现 1.3 的三种材质、读数牌和按钮的三种状态。`PillButton` 和所有圆章都按新规范重画。
2. **战斗 HUD**：
   - 去掉竖排的 `1000 / 1000`。城墙血量只看药剂管的液面；掉血时在管子旁边短暂冒出减少的数字。
   - Upgrade 和 Summon 做成真正的按钮，钱够时要明显「能点」。
   - 金币、波数、关卡数放在读数牌上。
   - 连击 `⚙×N` 改成金色并弹跳。
   - 技能卡的字放大。
3. **首页**：
   - 背景（kit 里画的浅木板墙）换成工坊室内：深木墙、窗户斜射进来的光、两边的架子上摆着瓶子。用代码画，或者用一张 WebP。
   - 法师站的地方加一束聚光，地上加接地影。
   - 左侧导航统一成同一种圆章图标，当前页高亮，其余压暗。
   - 「下一关」箭头分清可点和不可点。
   - Fight 按钮保持绿色，外面加黄铜框。
4. 菜单面板、图鉴、设置、暂停都换成新材质。设置里加「减少晃动」开关，E 线会读它，开关的名字和 E 线约定为 `save.sound.calm`，或者用现有设置结构里的同类字段。
5. 字体按 1.4 评估，过了就换。
6. 顺带定下 `ui-palette-audit.md` 的 6 个待定项：正文字号、血条分色、红点只放可领取的东西、Lilita One、提示牌对比度、禁用按钮的灰。每项都写明选了什么、为什么。

**端口**：dev 5191，sink 5291。

### B. 场景与光影：战场、城墙、横屏侧边、章节色调
**文件**：
- `battleView/field.ts`、`battleView/wall.ts`、`stone.ts`、`landBand.ts`、`landView.ts`、`wideLayout.ts`
- `public/art/bg_*.webp` 和它们的源图，`tools/grade_field.py`、`tools/make_field_bg.py`
- 新建 `battleView/ambient*.ts`、`battleView/lighting*.ts`

**做什么**：
1. **暗角**：一张烘好的半透明黑色径向贴图，盖在场地之上、单位之下或之上（取效果好的一种），四角压暗约 25%。
2. **场地重新调色**。五张 bg 用 grade_field.py 统一成左上方来光的冷暖关系，路面稍微提亮，让单位和特效更清楚。每章一套色调：
   - 工厂外围：暖黄昏
   - 雪地：冷蓝
   - 铁路：灰褐
   - 铸造厂：橙红余烬
   - 钟楼：青铜夜
3. **环境层**。按画质档位降级。
   - 云影缓慢飘过。
   - 每章一种环境粒子：浮尘或落叶，雪地是雪，铸造厂是火星，钟楼是萤火。
   - 远处的烟囱冒蒸汽。
4. **城墙**：石材加左上方来光的明暗，城齿在路上投影子，内墙面的药剂管加玻璃高光和液面反光。规则不变：格子只让那一列变厚。
5. **横屏左侧那一大块浅色地板**改成炼金工坊地面：
   - 深色木地板，召唤圈发微光。
   - 侧边放架子、冒泡的坩埚、蜡烛，烛光微微闪烁。
   - 法师可以和 A、D 线协调放大，但 B 只负责场景。
6. **竖屏空路**：路面加贴花（车辙、齿轮、裂缝、小道具），密度适中，不能干扰读图。

**端口**：dev 5192，sink 5292。

### C. 药水瓶质感：玻璃、描边、影子、终极形态
**文件**：
- `potion.ts`、`potionFrames.ts`、`potionMarks.ts`、`potionKit.ts`、`temper.ts`、`face.ts`、`rig/bottle.ts`、`rig/shaped.ts`
- `battleView/heroCells.ts`、`battleView/figures.ts`、`battleView/merges.ts`
- `public/art/potion_*.webp` 和 `art/cut`、`art/web` 里对应的源图
- `art.ts` 里的 `POTIONS` 部分

**做什么**：
1. **用代码画玻璃**，叠在 rig 上：
   - 液体内部有微弱的亮光，液面有一条亮线，随动作晃动。
   - 瓶身左上方一道弧形高光，右下方一条暗的反光。
   - 终极形态也加，尺度更大。
   - 优先用 `potionFrames.ts` 那种预先存好的帧，不每帧重建。
2. **描边**按 1.2 统一到显示 3.0～3.5 单位。可以从 `art/cut` 重跑 flatten（不用调图像 API），或者在代码里加一圈外描边，选效果好、帧耗低的那种。
3. 每瓶加 1.1 的接地影；墙顶石板上的影子淡一些。
4. 1-3 级每格里的几瓶站位有前后层次：后面的稍小一点、暗一点。
5. 合成时倒药水的液体要有光泽；合成出终极形态时，金光环加一圈光芒。可调的动效细节由 E 线做，C 只管瓶子本身。
6. 9 种瓶子全部过一遍，对照 `bottle-temperaments` 各自的性格，玻璃效果不能把表情盖掉。

**端口**：dev 5193，sink 5293。

### D. 敌人、boss、法师：画风统一
**文件**：
- `public/art/enemy_*.webp`、`commander.webp` 和它们的源图
- `enemyBake.ts`、`enemyLooks.ts`、`enemyPose.ts`、`enemyGait.ts`
- `rig/*`，`rig/bottle.ts` 和 `rig/shaped.ts` 除外
- `battleView/enemies.ts`、`battleView/enemyTracks.ts`、`battleView/commander.ts`
- `art.ts` 里敌人和指挥官的部分

**做什么**：
1. 小兵（grunt、runner、brute、flyer、winder）的描边从粗黑改成 1.2 的规范：颜色 `P.line`，显示粗细 3.0～3.5。暗面统一成两层。
2. boss（tank、clock、tripod、anvil、gear）是厚涂的，用同样的颜色数和描边重新压平，让它和小兵、药水瓶看起来是同一套画。rig 的切块要跟着重切（`tools/rig_parts.py`）。
3. 接地影统一到 1.1（`enemyMarks.ts` 的影子部分归 D，血条部分归 E）。
4. **法师**：
   - 去掉白色贴纸边。
   - 先试只用本地工具重新压平；不行再用 Mistral 文生图重画，按 `art/prompts/commander_alchemist_gen.txt`。key 只剩 H、J、K 可能有额度。
   - 法师是游戏的门面，**必须先给店主看样张，得到同意后再替换**。
5. **样张关卡**：先做 grunt 和 tank 的改前/改后对比，交给店主看，**等店主点头后再改其余的**。这是店主的老规矩：新敌人的样子要先看一个。

**端口**：dev 5194，sink 5294。

### E. 打击感与演出
**文件**：
- `effects.ts`、`feedback.ts`、`feedbackDom.ts`、`fly.ts`、`hordeFx.ts`
- `battleView/killFx.ts`、`castFx.ts`、`reactionFx.ts`、`shots.ts`、`wrecks.ts`、`wallBlows.ts`、`fxLayer.ts`、`floaters.ts`、`castAim.ts`、`spellLook.ts`
- `battleView/enemyMarks.ts` 的血条部分
- `overlay/*`、`Overlay.ts`
- 新建 `battleView/impact*.ts`、`battleView/banner*.ts`

**做什么**：
1. **敌人血条**只在受伤后出现，1.5 s 不再受伤就淡出。血条细一些，有深色底和黄铜色边。精英和 boss 的血条加粗；boss 的血条挂在屏幕上方。
2. **按事件分轻重**：
   - 普通命中：小火花。
   - 击杀：齿轮和螺丝迸出，加一道短闪光。
   - 精英击杀：再加一圈冲击环。
   - boss 死亡：停顿、震屏、慢镜 0.4 s（只改表现）、大爆炸，零件撒满一地。
3. 金币从击杀点沿弧线飞向金币计数，到了让计数跳一下（计数的位置找 A 线的 HUD 要，接口用 `Hud` 已有的坐标）。
4. **战斗痕迹**：炸弹的焦痕、冰霜、酸液在路上留 5～7 s 再淡掉，数量设上限。2026-12-05 起调淡（原先 8～12 s、焦痕近黑，像地上的洞，盖住站在上面的黄铜敌人）：痕迹最深不超过敌人脚下的影子，只是印子；响的是命中那一下的爆炸特效（`battleView/impactScars.ts`）。
5. 弹道加短拖尾，按药水的颜色走；各元素的命中特效风格统一（平涂加 `P.line` 描边，见 `effects.ts` 现在的贴纸风格）。
6. 震屏和命中停顿按 1.5 的规定做，读「减少晃动」开关。
7. **演出**：
   - 每波开始有横幅，boss 波用红色横幅加警报。
   - 胜利页：星星逐颗落下，撒彩纸，瓶子们跳起来欢呼。
   - 失败页：城墙碎裂、画面变暗，然后给出建议。
   - 首页和战斗之间加转场（羊皮纸卷起或者光圈收拢）。
   - 结算页的皮肤用 A 线的 kit（`PillButton` 等会自动换），E 只管动效和编排。

**端口**：dev 5195，sink 5295。

## 3. 每个会话怎么做

1. 先通读本文件，再读 `docs/art-plan.md`，以及自己名下的文件。
2. **先做一张样张**：选这条线最显眼的一项，做改前/改后对比，放到 `D:\fang\ref\ui\polish\<线>\`（例如 `A_hud_before_after.png`），在会话里汇报。D 线要等店主回复；其余线不用等，接着做完。
3. **取图**：
   - 在自己的 worktree 里起 `npx vite --port <dev 端口> --strictPort`。
   - 用 Python 小 sink（参照 `D:\fang\ref\sink.py`，改成自己的端口）接收画布截图，`window.__game` 的辅助函数见附录。
   - 截图固定这几张：竖屏 1080×1920、横屏 1920×1080 的首页、战斗中盘（第 10 关第 5 波）、boss 出场、结算页。
4. **完成标准**：
   - `npm run check` 全部通过，测试覆盖率不能降。
   - `npm run framecost` 的 horde 数据和改前比，增加不超过 0.3 ms。
   - 每一项都有对比图。
   - 只在自己的分支上提交（commit message 用英文，说清楚改了什么效果）。**不合并，不推送**。
   - 最后给一份汇报：改了什么、对比图在哪、碰了哪些共用文件、还有什么没做或者没验证。
5. **遇到要店主决定的事**（改设计、要花 API 额度、要改别的线的文件），停下来在会话里问，不要自己定。

## 4. 合并顺序（在主会话里做）

A（kit 先进）→ B → C → D → E。每合一条就跑一次 `npm run check`，全部合完后再出一套完整的对比截图。合并和推送都要店主同意。

**结果（2026-12-03）**：五条线已按顺序合进本地 main（9686483）。合完后显示对象涨了 45～54%，超出了 1.6 的预算，主要来源：
- D 线苦力的部件从 9 个变成 14 个。
- B 线的场景装饰。
- E 线的血条，每条 5 个精灵。

随后在 main 上做了修复：
- 用 `also` 合并 rig 部件。
- 血条的边框和高光只在 high 档画。

horde 场景的可见对象从 348 降到 280（打磨前是 216）。剩下的增量主要是 B 线的环境粒子，已经随画质档位减量。

## 附录：取图辅助函数

```js
const g = window.__game; const app = g.app;
window.__cap = async (name, w = 1080, h = 1920) => {
  app.ticker.stop(); app.renderer.resolution = 1; app.renderer.resize(w, h);
  app.ticker.update(); app.ticker.update(); app.render();
  const blob = await new Promise(r => app.canvas.toBlob(r, 'image/png'));
  await fetch('http://127.0.0.1:<sink 端口>/' + name, { method: 'POST', body: blob });
  return blob.size;
};
```
- **首页**：先设好存档（runs、heroes.fire=12、crystals、cleared、stage、`g.loginShown=today`），然后执行 `g.tab=...; g.home(null)`。
- **战斗**：
  1. `g.newBattle('again'); g.menu.visible=false; g.root.visible=true; g.overlay.hide();`
  2. 英雄只放进空的墙格：`b.freeSlots().forEach(s => b.slots[s]={id,kind,star,slot:s,cooldown:1})`。
  3. `b.gold=1e5`。
  4. 关掉提示：`save.sound.hints`、`hud.hints`。
  5. 每开一局前先把 `save.stage` 设成 10。
- **面板隐藏时 ticker 不跑**：用一个只增不减的假时钟手动推进，每次 `__t += 33; app.ticker.update(__t)`。
- 用完 `app.ticker.start()`。
