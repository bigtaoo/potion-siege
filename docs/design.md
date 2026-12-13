# 游戏设计总表

常青文档。说清 Potion Siege 现在是什么样：每个系统一段话说规则，后面跟它的全部数字。

- 文字是手写的，改规则时一起改。
- `<!-- gdd:begin … -->` 和 `<!-- gdd:end … -->` 之间的表由 `npm run gdd` 从 `src/sim/balance.json` 和 sim 自己的表（`RESIST`、`reactionOf`、`TALENTS`、`STARS`）生成，**不要手改**。
- `npm run check:gdd`（在 `npm run check` 里）在数值变了而这里没重新生成时失败。改完 `balance.json` 跑一次 `npm run gdd` 再提交。
- 表里用的是代码 id（`fire`、`grunt`、`clock`）。玩家看到的名字在 `src/i18n/en.ts`，中文在 `src/i18n/zh*`。
- 系统做到哪一步、上线没有，看 [STATUS.md](STATUS.md)；为什么这样定，看文末「来历」里的报告。

## 1. 核心循环

一局 = 一个关卡（stage）。炼金术士守城墙，发条军团沿路走向城墙。玩家用金币**召唤**药水瓶站进城墙格子，把两个同种同星的拖到一起**合成**更高星，**升级**时三选一拿技能卡。炼金术士本人不攻击：击杀给他充能，充满后玩家拖（或点）一个**法术**出去。城墙血量归零即败，撑过最后一波即胜。

局外：胜负都给**晶石**和宝箱；晶石加卡买药水等级（到 Lv 40）、工坊升级、商店解锁新药水；符文、通行证、限时活动、好友对决见第 15 节。之后依次打开每日挑战（第 3 关后）、无尽模式（第 10 关后）、星级和困难模式、酿造架、每周塔、重酿（第 50 关后）。

## 2. 战斗基础

起始金币、召唤费用曲线、城墙血量、星级上限、场地和格子、局内升级费用：

<!-- gdd:begin battle -->
| 键 | 值 |
| --- | --- |
| `startGold` | 50 |
| `summonCostBase` | 10 |
| `summonCostStep` | 10 |
| `summonCostSquare` | 0.4 |
| `wallHp` | 1000 |
| `maxStar` | 4 |
| `field.top` | 200 |
| `field.left` | 60 |
| `field.right` | 1020 |
| `field.parapet` | 30 |
| `grid.cols` | 7 |
| `grid.rows` | 3 |
| `grid.x0` | 50 |
| `grid.y0` | 1190 |
| `grid.cellW` | 140 |
| `grid.cellH` | 140 |
| `upgrade.costs` | 100 / 200 / 400 / 600 / 1000 / 1500 |
| `upgrade.costStep` | 500 |
<!-- gdd:end battle -->

格子：城墙起初一行，每召唤 `commander.summonsPerCell` 次加一格，最多加 `commander.extraCells` 格。

## 3. 药水

十五种。首发四种在阵容里；八种按关卡解锁（S18 加了 tide 15、stone 25、umbra 35），amber、comet、charm 按炼金塔层数解锁（`unlockFloor` 40 / 50 / 70）；都能提前在商店花晶石买。升级除了晶石还要这瓶自己的卡（第 15 节）。每种有自己的目标偏好（`src/sim/targetPick.ts`，见 `ref/design/targeting-prefs.md`）、技能线和克制关系。

<!-- gdd:begin potions -->
| 药水 | 首发 | 解锁关 | 商店价（晶石） | 伤害 | 间隔 s | 其他参数 |
| --- | --- | --- | --- | --- | --- | --- |
| `arcane` | 是 | — | — | 12 | 0.5 |  |
| `fire` | 是 | — | — | 8.8 | 1.2 | splash 110 |
| `ice` | 是 | — | — | 11.9 | 1 | slow 0.4, slowTime 1.5 |
| `lightning` | 是 | — | — | 11.05 | 1.1 | chains 2, chainRange 260, chainFalloff 0.8 |
| `poison` |  | 5 | 800 | 3.75 | 0.9 | poisonDps 8.25, poisonTime 3, rustStep 0.1, rustMax 1, rustTime 4 |
| `wind` |  | 10 | 1200 | 8.5 | 0.7 | push 45, pushStar 1 / 1.3 / 1.6 / 2, pushTime 1.5, weight {grunt 0.75, runner 1, brute 0.4, boss 0, flyer 1.5, winder 1, clock 0, tripod 0, anvil 0, gear 0, mole 0.75, shield 0.6, mortar 1, egg 0.5, mite 1.5, beacon 0}, bossSlow 0.3, bossSlowTime 0.5 |
| `light` |  | 20 | 1600 | 10 | 1 | pierce 0.6, beamWidth 36, beamReach 500 |
| `metal` |  | 30 | 2000 | 24 | 1.6 |  |
| `vine` |  | 40 | 2400 | 10 | 0.9 | rootTime 0.7, bossSlow 0.5, tangleTime 4 |
| `tide` |  | 15 | 1400 | 5.5 | 1 | radius 120, splash 0.6, soakTime 3, soakSlow 0.15, bossSoakSlow 0.08 |
| `stone` |  | 25 | 1800 | 14 | 1.8 | radius 90, stun 0.35, eliteStun 0.15, earthTime 2, popStun 0.8 |
| `umbra` |  | 35 | 2200 | 14 | 1.2 | hex 0.12, hexMax 0.3, hexTime 3, execute 0.1 |
| `amber` |  | — | 2600 | 12 | 1 | unlockFloor 40, aura 0.12 / 0.16 / 0.2 / 0.24, auraLevel 0.002, resinTime 3 |
| `comet` |  | — | 2800 | 20 | 2.2 | unlockFloor 50, radius 100, flight 1, dustTime 3 |
| `charm` |  | — | 3000 | 9 | 1.1 | unlockFloor 70, charmTime 2, back 0.6, eliteStop 0.4, max 3, bump 3, look 6 |

| 星级 | ★1 | ★2 | ★3 | ★4 |
| --- | --- | --- | --- | --- |
| 伤害倍数 `starDamage` | 1 | 2.4 | 5.5 | 12 |
| 攻速倍数 `starSpeed` | 1 | 1.1 | 1.2 | 1.35 |
<!-- gdd:end potions -->

美术：药水是活的药瓶，合成 = 混合（[art-plan.md](art-plan.md)）。最早九瓶的性格见 `src/view/` 的表情部件，图鉴的药水页每瓶一行性格文字（`src/i18n/temper/`）。一到三星每格一瓶，星越高瓶越大、冠越高、光越亮（`src/view/starForm.ts` 的 `STAR_FORMS`），四星是终极药水的单独立绘；不另出图。

药水多了不缩小（2026-12-10）：图鉴药水页每行高 150～250（按屏高），放不下的行在星标下面滚动（`src/view/codex/potions.ts`）；药水标签页的卡按九瓶时的大小定比例（竖屏至少 0.8，宽屏至少 0.67，名字不低于 28 的小字下限），竖屏每行三张、宽屏按能放下的张数均分各行，放不下的行滚动，滚动条用浅色（`src/view/home/potionsTab.ts`，`scrollList` 的 `light`）；打开时提示的那瓶在视野里。最多 18 瓶也照此排。

## 4. 技能卡

局内每次升级三选一，一次重抽用广告换。终极药水（最高星）额外给一张。卡的效果参数：

<!-- gdd:begin skills -->
| 键 | 值 | 键 | 值 | 键 | 值 |
| --- | --- | --- | --- | --- | --- |
| `allDamage` | 0.15 | `allSpeed` | 0.12 | `crit` | 0.1 |
| `gold` | 2 | `wallRepair` | 0.3 | `wallMax` | 0.2 |
| `classDamage` | 0.4 | `fireRadius` | 0.35 | `iceFreezeChance` | 0.25 |
| `iceFreezeTime` | 1.5 | `lightningChains` | 2 | `fireBurn` | 0.15 |
| `fireBurnPlus` | 0.6 | `burnTime` | 3 | `fireChain` | 0.5 |
| `fireChainRadius` | 0.8 | `burstBolt` | 1.2 | `burstBoltRadius` | 80 |
| `arcaneMark` | 0.15 | `arcaneMarkPlus` | 0.5 | `markTime` | 3 |
| `multiBolt` | 0.5 | `splitBolt` | 0.6 | `splitBolts` | 2 |
| `splitRange` | 400 | `frostBoltSlow` | 0.3 | `frostBoltTime` | 1.5 |
| `frostBoltBrittle` | 0.15 | `frostbiteStacks` | 3 | `frostbiteFreeze` | 2 |
| `frostbiteTime` | 3 | `iceFreezePlus` | 0.5 | `shatter` | 0.4 |
| `shatterChill` | 0.14 | `brittle` | 0.4 | `shatterRadius` | 120 |
| `bossFreezeSlow` | 0.7 | `bossShatter` | 3 | `superconduct` | 1.5 |
| `lightningStatic` | 0.4 | `lightningStaticPlus` | 0.5 | `staticTime` | 3 |
| `thunderEvery` | 4 | `thunderstrike` | 1.5 | `thunderRadius` | 120 |
| `plasmaBurn` | 0.5 | `rustExtra` | 2 | `rustPlus` | 0.5 |
| `electrolysisRust` | 1 | `acidRadius` | 90 | `meltRadius` | 120 |
| `windPush` | 0.35 | `windHaste` | 0.2 | `windPushPlus` | 0.5 |
| `gustEvery` | 4 | `gust` | 0.55 | `gustDepth` | 160 |
| `vortexTime` | 2 | `vortexRadius` | 160 | `vortexPull` | 90 |
| `windFire` | 0.3 | `windFireRadius` | 110 | `lightWide` | 0.4 |
| `lightGlareSlow` | 0.2 | `lightGlareTime` | 1 | `lightGlarePlus` | 0.5 |
| `metalShrapnel` | 0.3 | `metalShrapnelRadius` | 70 | `metalCrush` | 0.15 |
| `metalCrushTime` | 0.6 | `metalCrushPlus` | 0.5 | `metalBreakTime` | 1.5 |
| `metalFire` | 0.6 | `vineRoot` | 0.3 | `vineThorns` | 0.4 |
| `vineThornsPlus` | 0.5 | `vineSpreadRange` | 220 |  |  |
<!-- gdd:end skills -->

## 5. 指挥官法术

炸弹、冰霜、酸池轮流来；拖到路上落点，点一下扔向最密的人群，充满 `autoCast` 秒不动就自己扔。详细规则和手势见 [spells.md](spells.md)。

<!-- gdd:begin commander -->
| 键 | 值 | 键 | 值 | 键 | 值 |
| --- | --- | --- | --- | --- | --- |
| `summonsPerCell` | 5 | `extraCells` | 6 | `charge` | 50 |
| `bossCharge` | 20 | `autoCast` | 15 | `flight` | 0.45 |
| `bomb.radius` | 190 | `bomb.seconds` | 1.5 | `bomb.min` | 40 |
| `bomb.push` | 70 | `frost.radius` | 240 | `frost.time` | 4 |
| `frost.bossSlow` | 0.5 | `acid.radius` | 160 | `acid.time` | 5 |
| `acid.share` | 0.25 | `acid.slow` | 0.3 | `x` | 540 |
| `y` | 1890 |  |  |  |  |
<!-- gdd:end commander -->

## 6. 敌人

发条军团。每种轮廓不同，各怕不同的药水。抗性 < 1 表示这种药水打它打折，> 1 表示加伤。

<!-- gdd:begin enemies -->
| 敌人 | 血量倍数 | 速度 | 半径 | 撞墙 /s | 金币 | 最早关 | 抗性（<1 抗，>1 怕） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `grunt` | 1 | 80 | 36 | 12 | 6 | 1 | lightning ×1.25 |
| `runner` | 0.6 | 140 | 30 | 8 | 6 | 1 | ice ×1.25, wind ×1.25, metal ×0.75, vine ×1.25 |
| `brute` | 3.5 | 50 | 50 | 30 | 15 | 1 | fire ×0.5, ice ×1.25, poison ×0.5, wind ×0.75, metal ×1.5 |
| `boss` | 36 | 32 | 90 | 150 | 150 | 1 | fire ×0.75, lightning ×0.75, arcane ×1.25, wind ×0.75, metal ×1.25, vine ×0.75 |
| `flyer` | 0.7 | 110 | 34 | 8 | 8 | 2 | fire ×1.25, lightning ×1.25, ice ×0.75, wind ×1.5, light ×1.25, metal ×0.75, vine ×0.5 |
| `winder` | 2 | 60 | 42 | 10 | 12 | 3 | poison ×1.5, arcane ×1.25, ice ×0.5, wind ×1.5 |
| `clock` | 49 | 30 | 90 | 140 | 150 | 11 | fire ×1.25, lightning ×1.25, arcane ×0.75, poison ×0.75, light ×1.25 |
| `tripod` | 28 | 30 | 90 | 150 | 150 | 21 | poison ×1.5, ice ×1.25, fire ×0.75, light ×1.25 |
| `anvil` | 34 | 22 | 90 | 130 | 150 | 31 | ice ×1.25, wind ×1.25, lightning ×0.5, arcane ×0.75, metal ×1.25 |
| `gear` | 51 | 26 | 90 | 160 | 200 | 41 | fire ×0.5, lightning ×0.5, arcane ×0.75, poison ×1.5, metal ×1.25 |
| `mole` | 0.8 | 90 | 36 | 14 | 10 | 12 | ice ×1.25, lightning ×0.75 |
| `shield` | 1 | 60 | 44 | 16 | 12 | 22 | poison ×1.25, fire ×0.75 |
| `mortar` | 0.5 | 55 | 40 | 0 | 14 | 32 | wind ×1.25, light ×1.25, ice ×0.75 |
| `egg` | 0.5 | 55 | 46 | 14 | 6 | 42 | lightning ×1.25, poison ×0.75 |
| `mite` | 0.25 | 130 | 20 | 5 | 2 | 42 | fire ×1.25 |

精英：hp 2.5, gold 2.5, radius 1.15。
<!-- gdd:end enemies -->

## 7. 首领

每章一个，各有机制。无尽模式里每 5 波一个，按顺序轮换（`endlessBoss`，`src/sim/waves.ts`）。机制代码在 `src/sim/bosses.ts`。

<!-- gdd:begin bosses -->
| 首领 | 章节关卡 | 机制参数 |
| --- | --- | --- |
| `boss` | 1–10 | — |
| `clock` | 11–20 | every 4, first 3, mice 2, hp 0.5, gold 0.5, spread 60 |
| `tripod` | 21–30 | shield 0.25, ice 3, other 0.7, regrow 12 |
| `anvil` | 31–40 | every 8, leap 120, leapTime 0.7, slamFirst 1, slamEvery 6, slam 1, stun 2, reach 90 |
| `gear` | 41–50 | at 0.5, guard 0.5, speed 1.7 |
<!-- gdd:end bosses -->

## 8. 波次

一关 `waves.count` 波，第 1–4 关按 `waves.ramp` 缩短；首领波见 `bossWaves`。场上剩 `callAt` 个或更少时下一批立刻来，路上不空（`ref/design/` 和 README「The game」）。第 1 关第 1 波是三拨轻步兵（`horde`）。

<!-- gdd:begin waves -->
| 键 | 值 | 键 | 值 | 键 | 值 |
| --- | --- | --- | --- | --- | --- |
| `count` | 10 | `ramp` | 6 / 7 / 8 / 9 | `rampCurve` | 0.75 |
| `spawnWindow` | 20 | `gap` | 4 | `callAt` | 2 |
| `baseCount` | 14 | `earlyCrowd` | 4 / 1.6 / 1.5 / 1.3 / 1.15 | `firstCrowd` | 2 |
| `firstHp` | 0.9 | `horde.rushes` | 0 / 6 / 12 | `horde.cols` | 7 |
| `horde.rowGap` | 80 | `horde.size` | 0.8 | `horde.charge` | 1.8 |
| `horde.hp` | 0.7 | `earlyHp` | 1 / 1.5 / 1.9 / 1.5 / 0.9 | `earlyHpGold` | 0.25 |
| `earlyHpTo` | 10 | `countStep` | 3 | `baseHp` | 40 |
| `hpGrowth` | 1.185 | `waveBonusGold` | 30 | `mix.runner` | 0.25 |
| `mix.brute` | 0.15 | `bossWaves` | 5 / 10 |  |  |

登场 `debuts`：flyer {stage 2, wave 1, rush 1}, winder {stage 3, wave 2}, elite {stage 4, wave 2, every 8}

飞行兵 `flyer`：stage 3, wave 3, share 0.1, shareStep 0.015, maxShare 0.2, weave 110, weaveRate 1.8, splash 0.5

发条兵 `winder`：stage 7, wave 2, at 0.4 / 0.75 / 0.55 / 0.9, bossAt 2 / 8 / 5 / 11, twoFrom 13, gap 150, every 3, range 200, heal 0.08
<!-- gdd:end waves -->

## 9. 章节

50 关，5 章各 10 关。每章自己的场地、敌人配比和速度，部分关卡再叠一个变化；每章第 10 关多一个首领波。打完一章领一次晶石箱（`meta.chapterChest`）。

<!-- gdd:begin chapters -->
| 章 | id | 关卡 | 背景 | 主题 | 首领 | 变化（关: 变化） |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `outskirts` | 1–10 | bg_field | — | `boss` | 10: finale |
| 2 | `snowfield` | 11–20 | bg_snow | speed 0.92, mix {runner 0.2, brute 0.22} | `clock` | 3: runners; 5: skies; 7: elite; 10: finale |
| 3 | `railyard` | 21–30 | bg_rail | speed 1.06, mix {runner 0.4, brute 0.12} | `tripod` | 2: armoured; 4: skies; 6: winders; 8: elite; 10: finale |
| 4 | `foundry` | 31–40 | bg_foundry | winders 1, mix {runner 0.22, brute 0.26} | `anvil` | 3: swift; 5: skies; 7: elite; 9: runners; 10: finale |
| 5 | `clocktower` | 41–50 | bg_clock | flyers 0.08, elite 0.05 | `gear` | 2: winders; 4: swift; 6: elite; 8: armoured; 10: finale+elite |

| 变化 | 参数 |
| --- | --- |
| `runners` | mix {runner 0.55, brute 0.1} |
| `armoured` | mix {runner 0.15, brute 0.35} |
| `swift` | speed 1.15 |
| `skies` | flyers 0.15 |
| `winders` | winders 1 |
| `elite` | elite 0.12 |
| `finale` | bossWaves 5 / 8 / 10 |
<!-- gdd:end chapters -->

每关敌人血量的关卡系数（`meta.stageHpScale`，关卡: 系数）：

<!-- gdd:begin stageScale -->
3: 1.03 / 4: 1.11 / 5: 1.06 / 6: 1.1 / 7: 1.09 / 8: 1.09 / 9: 1.04 / 10: 1.17 / 11: 1.01 / 12: 0.99 / 13: 1.18 / 14: 0.93 / 15: 1.05 / 16: 0.98 / 17: 0.94 / 18: 0.99 / 19: 1.03 / 20: 1.17 / 21: 0.91 / 22: 0.75 / 23: 0.92 / 24: 0.97 / 25: 0.92 / 26: 0.93 / 27: 0.94 / 28: 0.92 / 29: 0.96 / 30: 1.04 / 31: 0.82 / 32: 0.83 / 33: 0.78 / 34: 0.84 / 35: 0.91 / 36: 0.85 / 37: 0.82 / 38: 0.86 / 39: 1.08 / 40: 0.98 / 41: 0.93 / 42: 0.93 / 43: 0.95 / 44: 0.91 / 45: 0.95 / 46: 0.93 / 47: 0.96 / 48: 0.83 / 49: 0.96 / 50: 1.07
<!-- gdd:end stageScale -->

## 10. 反应

一个敌人身上已有一种元素，另一种药水打中它就触发反应（`src/sim/reactions.ts`）。同一敌人有冷却。奥术打任何带元素的敌人都触发共鸣。反应图鉴：第一次触发某反应给晶石（`findReward`）。

<!-- gdd:begin reactions -->
| 相遇的两种药水 | 反应 | 参数 |
| --- | --- | --- |
| fire + ice | `steam` | damage 0.35, radius 90, slow 0.35, slowTime 2 |
| fire + lightning | `overload` | damage 0.4, radius 80 |
| fire + poison | `combustion` | damage 1.2, radius 80 |
| fire + wind | `firestorm` | burn 0.3, radius 90 |
| fire + light | `flare` | damage 0.6, radius 90, slow 0.5, slowTime 1 |
| fire + metal | `molten` | burn 0.6, time 3 |
| ice + lightning | `superconduct` | damage 0.4, radius 70 |
| ice + wind | `blizzard` | slow 0.4, slowTime 2, radius 100 |
| ice + light | `prism` | damage 0.5, bolts 3, range 220 |
| ice + vine | `bramble` | damage 0.3, radius 90, root 1.2 |
| lightning + poison | `electrolysis` | radius 90, rust 1 |
| lightning + metal | `magnetize` | damage 0.4, radius 150, pull 60 |
| poison + vine | `spores` | radius 100 |
| tide + ice | `flashFreeze` | time 1.2, bossSlow 0.5 |
| tide + lightning | `conduct` | damage 0.5, radius 160, max 8, stormMax 12 |
| tide + vine | `overgrow` | hold 1.5, radius 90, max 4 |
| tide + stone | `mud` | radius 90, time 3, slow 0.4 |
| stone + fire | `magma` | radius 80, time 2, burn 0.3 |
| stone + wind | `sandstorm` | radius 110, blind 1 |
| umbra + poison | `blight` | radius 90 |
| umbra + light | `eclipse` | radius 100, blind 1, bossBlind 0.3, damage 0.4, twilightStop 1 |
| umbra + charm | `heartbreak` | damage 1, radius 80, splash 0.5 |
| amber + lightning | `static` | jumps 2, damage 0.8 |
| amber + light | `gild` | time 3, gold 2 |
| comet + fire | `meteor` | damage 0.4, radius 70, spread 120 |
| comet + light | `constellation` | radius 300, damage 0.5, max 5 |
| charm + wind | `waltz` | radius 100, push 30 |
| arcane + 任一元素 | `resonance` | damage 0.3 |

通用：cooldown 1.2, hpScale 1.08, frostTime 2.5, shockTime 2, glareTime 2.5, magnetTime 2.5, masteryStep 0.05, legendPower 1.5, legendReach 1.3, findReward 100。留下元素的药水：fire, ice, lightning, poison, light, metal, vine。
<!-- gdd:end reactions -->

## 11. 天赋

药水到 Lv 10、20、30 各二选一，随时免费换回（`src/sim/talents.ts`）。天赋改的是药水做什么，不是打多疼：开局就带上一张技能卡的效果。

<!-- gdd:begin talents -->
| 药水 | Lv 10 甲 | Lv 10 乙 | Lv 20 甲 | Lv 20 乙 |
| --- | --- | --- | --- | --- |
| `arcane` | arcaneMark ×1 | arcaneMulti ×1 | arcaneSplit ×1 | fireArcane ×1 |
| `fire` | fireBurn ×1 | fireRadius ×2 | fireChain ×1 | fireBurn ×2 |
| `ice` | iceFrostbite ×1 | iceFreeze ×2 | iceShatter ×1 | iceFreeze ×3 |
| `lightning` | lightningStatic ×1 | lightningChain ×2 | lightningStrike ×1 | poisonLightning ×1 |
| `poison` | poisonSplash ×1 | poisonRust ×1 | poisonMelt ×1 | poisonRust ×2 |
| `wind` | windGust ×1 | windHaste ×2 | windVortex ×1 | windPush ×3 |
| `light` | lightGlare ×1 | lightWide ×2 | lightFocus ×1 | lightFire ×1 |
| `metal` | metalCrush ×1 | metalShrapnel ×2 | metalBreak ×1 | metalCrush ×2 |
| `vine` | vineThorns ×1 | vineRoot ×2 | vineSpread ×1 | vinePoison ×1 |
| `tide` | farWave 0.25 | longSoak 2 | ebbHeal 0.003, ebbMin 5 | undertow 20 |
| `stone` | aftershock 0.5, aftershockPower 0.4 | fault 0.2 | guardHeal 0.002 | boulderEvery 5, boulderLane 45 |
| `umbra` | reap 0.04 | longHex 3 | nightCharge 1 | splitEvery 6, splitTargets 3 |
| `amber` | diagonals | thickAura 0.05 | tune 0.25 | sealEvery 6, sealTime 1 |
| `comet` | farFall 0.25 | longDust 3 | twinStarEvery 4 | fallKills 3, fallCharge 2 |
| `charm` | longCharm 1 | eliteCharm 1 | fondBump 2 | passOn |

Lv 30 取 Lv 10 的两个或 Lv 20 的两个。
<!-- gdd:end talents -->

## 12. 星级和困难模式

赢一关按剩余城墙给 1–3 星（复活赢只给 1 星）；一章普通关拿够星、且全通，开放该章困难模式：同样的关，敌人血量按后移若干关算，更快（`src/sim/stars.ts`，`ref/design/stars-hard-modes.md`）。

<!-- gdd:begin stars -->
| 键 | 值 |
| --- | --- |
| `two` | 0.5 |
| `three` | 0.8 |
| `unlock` | 24 |
| `hard.shift` | 6 |
| `hard.speed` | 1.1 |
| `hard.firstClear` | 0.5 |
<!-- gdd:end stars -->

## 13. 模式

### 每日挑战

第 `minStage` 关后开放。每天一关，带两个修饰，按到达的波数分档给晶石，连胜加成（`src/sim/challenge.ts`）。

<!-- gdd:begin challenge -->
| 键 | 值 | 键 | 值 | 键 | 值 |
| --- | --- | --- | --- | --- | --- |
| `minStage` | 3 | `stageAhead` | 2 | `modifiers` | 2 |
| `attempts` | 1 | `adAttempts` | 1 | `tiers` | wave 3, reward 40 / wave 6, reward 80 / wave 10, reward 150 |
| `streakStep` | 10 | `streakCap` | 7 | `mods.swift.speed` | 1.3 |
| `mods.swift.hp` | 0.8 | `mods.ironWall.wall` | 1.5 | `mods.cheap.summon` | 0.7 |
| `mods.cheap.waveGold` | 0.5 | `mods.twinBoss.waves` | 3 / 8 | `mods.critDay.crit` | 0.2 |
| `mods.critDay.hp` | 1.2 | `mods.solo.kinds` | 3 | `mods.goldRain.killGold` | 1.5 |
| `mods.goldRain.startGold` | 10 |  |  |  |  |
<!-- gdd:end challenge -->

### 无尽模式（炼金塔）

通第 10 关后开放。一个场地波次不停，每 10 波换下一章的场地和配比，每 5 波一个首领；每个首领层后选催化剂（`tower.ts`）。每波给一点晶石（每局有上限），第一次到达里程碑波次多给。每周规则和每周榜在 `week.ts`。

<!-- gdd:begin endless -->
| 键 | 值 | 键 | 值 | 键 | 值 |
| --- | --- | --- | --- | --- | --- |
| `unlock` | 10 | `stage` | 10 | `hpGrowth` | 1.03 |
| `maxCount` | 60 | `bruteStep` | 5 | `bruteMax` | 350 |
| `flyerStep` | 0.005 | `flyerMax` | 0.35 | `winderEvery` | 10 |
| `winderMax` | 4 | `bossEvery` | 5 | `chapterEvery` | 10 |
| `catalyst.every` | 5 | `catalyst.max` | 2 | `catalyst.volatile` | 0.25 |
| `catalyst.wide` | 0.15 | `catalyst.potent` | 0.1 | `catalyst.quick` | 0.08 |
| `catalyst.bulwark` | 0.2 | `catalyst.bounty` | 1 | `hpScale` | 0.856 |
| `perWave` | 10 | `runCap` | 300 | `milestones` | wave 10, reward 100 / wave 15, reward 150 / wave 20, reward 250 / wave 25, reward 350 / wave 30, reward 500 / wave 40, reward 800 / wave 50, reward 1200 |
| `achievement` | goal 15, reward 100 / goal 25, reward 200 / goal 40, reward 300 |  |  |  |  |
<!-- gdd:end endless -->

### 每日登录和任务

<!-- gdd:begin daily -->
| 键 | 值 | 键 | 值 | 键 | 值 |
| --- | --- | --- | --- | --- | --- |
| `login` | 80 / 130 / 180 / 230 / 290 / 360 / 780 | `taskCount` | 3 | `allDone` | 130 |
| `tasks.play.n` | 3 | `tasks.play.reward` | 100 | `tasks.win.n` | 1 |
| `tasks.win.reward` | 130 | `tasks.kill.n` | 300 | `tasks.kill.reward` | 100 |
| `tasks.summon.n` | 40 | `tasks.summon.reward` | 80 | `tasks.merge.n` | 25 |
| `tasks.merge.reward` | 100 | `tasks.ultimate.n` | 1 | `tasks.ultimate.reward` | 130 |
| `tasks.skill.n` | 6 | `tasks.skill.reward` | 80 | `tasks.boss.n` | 2 |
| `tasks.boss.reward` | 130 | `tasks.challenge.n` | 1 | `tasks.challenge.reward` | 100 |
| `tasks.endless.n` | 1 | `tasks.endless.reward` | 100 | `tasks.react.n` | 40 |
| `tasks.react.reward` | 100 |  |  |  |  |
<!-- gdd:end daily -->

### 炼金：酿造架、重玩、卡关、重酿、每周

酿造架在游戏关着时攒晶石（`rack.ts`）；连败和卡关有出口（`stuck.ts`、`lossStreak.ts`）；通第 50 关后可以重酿整个战役换永久加成（`rebrew.ts`）；每周规则和任务（`week.ts`）。

<!-- gdd:begin alchemy -->
| 键 | 值 | 键 | 值 | 键 | 值 |
| --- | --- | --- | --- | --- | --- |
| `rack.from` | 4 | `rack.base` | 6 | `rack.perStage` | 1.5 |
| `rack.capHours` | 8 | `replay.free` | 3 | `replay.factor` | 0.5 |
| `stuck.assistAfter` | 2 | `stuck.exitsAfter` | 3 | `rebrew.from` | 50 |
| `rebrew.perStage` | 0.4 | `rebrew.perStar` | 0.1 | `rebrew.keepLab` | 0.5 |
| `rebrew.perks.reaction.max` | 5 | `rebrew.perks.reaction.step` | 0.1 | `rebrew.perks.reaction.cost` | 6 |
| `rebrew.perks.wall.max` | 5 | `rebrew.perks.wall.step` | 0.08 | `rebrew.perks.wall.cost` | 5 |
| `rebrew.perks.gold.max` | 5 | `rebrew.perks.gold.step` | 25 | `rebrew.perks.gold.cost` | 4 |
| `rebrew.perks.crystals.max` | 5 | `rebrew.perks.crystals.step` | 0.1 | `rebrew.perks.crystals.cost` | 8 |
| `week.rules.surge.power` | 2 | `week.rules.surge.hp` | 1.3 | `week.rules.focus.power` | 4 |
| `week.rules.glass.power` | 2.5 | `week.rules.glass.damage` | 0.8 | `week.rules.brittle.power` | 1.8 |
| `week.rules.brittle.wall` | 0.75 | `week.tasks.kinds.n` | 4 | `week.tasks.kinds.reward` | 150 |
| `week.tasks.react.n` | 400 | `week.tasks.react.reward` | 150 | `week.tasks.tower.n` | 15 |
| `week.tasks.tower.reward` | 200 | `week.tasks.challenge.n` | 4 | `week.tasks.challenge.reward` | 150 |
<!-- gdd:end alchemy -->

## 14. 经济

晶石从哪来、花到哪去。药水升级、工坊、每关奖励、关卡血量增长：

<!-- gdd:begin meta -->
| 键 | 值 | 键 | 值 | 键 | 值 |
| --- | --- | --- | --- | --- | --- |
| `stageHpGrowth` | 1.12 | `stageHpLate.from` | 14 | `stageHpLate.growth` | 1.06 |
| `stageHpEnd.from` | 20 | `stageHpEnd.growth` | 1.018 | `stageCount` | 50 |
| `chapterChest` | 300 | `reward.perWave` | 5 | `reward.perKills` | 10 |
| `reward.winBonus` | 55 | `reward.firstClear` | 30 | `reward.stageStep` | 0.1 |
| `heroMax` | 40 | `heroDamage` | 0.15 | `heroCost.base` | 60 |
| `heroCost.growth` | 1.15 | `pace.battles` | 3 | `pace.perBattle` | 2 |
| `workshop.wall.max` | 10 | `workshop.wall.step` | 0.1 | `workshop.wall.base` | 60 |
| `workshop.wall.growth` | 1.5 | `workshop.startGold.max` | 10 | `workshop.startGold.step` | 15 |
| `workshop.startGold.base` | 50 | `workshop.startGold.growth` | 1.5 | `workshop.crystals.max` | 10 |
| `workshop.crystals.step` | 0.05 | `workshop.crystals.base` | 80 | `workshop.crystals.growth` | 1.55 |
| `workshop.lab.max` | 20 | `workshop.lab.step` | 0.03 | `workshop.lab.base` | 400 |
| `workshop.lab.growth` | 1.3 | `workshop.lab.from` | 50 |  |  |
<!-- gdd:end meta -->

商店、欢迎礼、提醒：

<!-- gdd:begin shop -->
| 键 | 值 |
| --- | --- |
| `shop.chest` | 150 |
| `shop.ad` | 60 |
| `shop.adsPerDay` | 3 |
| `shop.doublesPerDay` | 3 |
| `shop.sweeps` | 3 |
| `shop.sweepAds` | 3 |
| `shop.sweepShare` | 0.5 |
| `shop.unlock.poison` | 800 |
| `shop.unlock.wind` | 1200 |
| `shop.unlock.light` | 1600 |
| `shop.unlock.metal` | 2000 |
| `shop.unlock.vine` | 2400 |
| `shop.unlock.tide` | 1400 |
| `shop.unlock.stone` | 1800 |
| `shop.unlock.umbra` | 2200 |
| `shop.unlock.amber` | 2600 |
| `shop.unlock.comet` | 2800 |
| `shop.unlock.charm` | 3000 |
| `welcome.gifts` | 200 / 300 / 300 / 400 / 400 / 500 / 600 |
| `welcome.potion` | poison |
| `reminders.dailyHour` | 19 |
| `reminders.gapHours` | 6 |
| `reminders.quietFrom` | 22 |
| `reminders.quietTo` | 8 |
| `reminders.askAfterRuns` | 3 |
<!-- gdd:end shop -->

各类玩家多快攒够：`npm run economy`（报告在 `ref/balance/economy/`），设计思路见 `ref/design/crystal-economy.md`。

## 15. 收集、符文、活动、内购、社交（S16～S22）

规则在这里一段话说清，数字的来源是括号里的文件；设计稿和第二阶段的偏离写在第 16 节的报告里。

**新敌人和关卡目标（S16）。** 第 2～5 章各来一种普通敌人：钻地鼹鼠 `mole`（第 2 章）、铆盾龟 `shield`（第 3 章）、高跷炮 `mortar`（第 4 章，站在路上远程打墙）、铜蛋 `egg`（第 5 章，碎了出两只 `mite`）；数字在第 6 节的表，出场份额和机制在 `src/sim/army/army.json`。每章第 5、9 关换成一个目标（`GOAL_STAGES`，`src/sim/armyHooks.ts`）：守住（`hold`，撑到计时结束）、护送（`escort`，补给车走到墙前）、击破信标（`beacon`，路顶的发条信标，血量是本关最后一个首领的若干倍）。第 1 章一个骰子都不变。这部分代码在懒加载的 army 块里，`npm run goals` 量各目标关的难度。

**卡和宝箱（S17）。** 药水升一级要这瓶自己的 N 张卡加原来的晶石价。四档稀有度（普通 / 稀有 / 史诗 / 传说），档越高每级要的卡越少（÷1 / 2 / 4 / 8）。卡只从宝箱来：战利品袋、木箱、银箱、金箱、章节宝箱（`cards.chests` 的张数和概率在 `balance.json`），来源是胜利、首通、星箱、每日免费箱、每日任务全完成和广告箱。保底：10 个箱子必出史诗，30 个必出传说。一瓶药水的卡够升两级以后，多来的卡化成通用碎片，碎片按档换任意已解锁药水的卡。**宝箱永远不卖钱**；主页安静时才开箱（`src/sim/chests.ts`、`cardSave.ts`）。

**符文（S19）。** 6 种（`swift` 射速、`keen` 暴击、`sweep` 打杂兵、`hunter` 打首领和精英、`bulwark` 守墙边、`resonance` 反应）× 4 档，每瓶药水 3 个槽，同种只能装一个（`src/sim/runeCodes.ts`、`runeMods.ts`；数值是设计稿的 ×0.7）。来源只有无尽塔（每 10 层一个，每天最多 4 个）和每日挑战（当天第一次到第 1～3 档各一个）。碎片精炼升一档 30 / 90 / 270，分解给 5 / 15 / 45 / 135（`runeRoll.ts`）。战斗只认 `BattleSetup.runes`，回放照旧确定。

**限时活动和赛季通行证（S20）。** 通行证跟写死的日历走：每季 28 天，从固定的周一 UTC 0 点开始，30 级、每级 120 经验，打通第 7 关后出现（T07 从第 5 关挪来，见第 17 节）；经验只从存档里已有计数器的增量来（每日、每周、赛季任务、活动场次），拨钟拿不到（`src/sim/live/pass.json`、`season.ts`）。付费轨在 S21 接上，里面不放宝箱。限时活动只来自签名的远程表（S12 的 `/c`，表里的 `events`），没有表就没有活动；三种模板（固定阵容、特殊规则塔、首领连战）都用现有的 `BattleSetup` 字段拼。活动币每天前 3 场给，结束后 72 小时领取期，剩下的币 2 换 1 晶石。领取按 id 记账，不按日期。代码在懒加载的 live 块。

**网页内购（S21）。** Playgama（Bridge `payments`）和 Yandex（`getPayments({ signed: true })`）上卖：免广告、新手包（只能买一次）、三档晶石、本季付费轨；iOS 的免广告卡并进同一张商品表。不加付费货币，价格只显示平台目录返回的。先发货写进存档，再把订单交给服务器 `POST /iap` 核对；没消耗的订单每次启动和打开商店时补发。CrazyGames、Android 不卖。代码在懒加载的 `src/shop/`，存档字段 `iap`（`SAVE_VERSION` 5）。

**社交（S22）。** 结算页和成就出一张 1080×1350 的分享图；8 位好友码互加，只看到对方的无尽最高层、星数、服务器给的名字和最近活跃日，没有聊天和自由文字；对决把自己这局无尽的种子和规则发给好友，对方用自己的存档打同一局，两边都要过 S13 的回放证明，比层数。对决不记无尽最高、不给晶石。服务器路由 `POST /f`、`POST /d`；Yandex 上只开分享图。代码在懒加载的 `src/social/`。

**节奏和辅助（S10、S11）。** 战斗加速 ×1 / ×2 / ×3；通关第 6 关后可开自动合成（T07 从第 5 关挪来）；三星关扫荡每天 3 次免费 + 3 次广告，付一场胜利的一半晶石（`shop.sweep*`）。故事：第一场胜利后墨里克的开场白，第 2 局起每章开头一张 3 秒的章节卡，首领台词（[world.md](world.md)）。

## 16. 来历

| 系统 | 设计报告 |
|---|---|
| 平衡总览 | `ref/design/balance-review-2026-10.md` |
| 晶石经济 | `ref/design/crystal-economy.md` |
| 星级和困难 | `ref/design/stars-hard-modes.md` |
| 目标偏好 | `ref/design/targeting-prefs.md` |
| 反应、天赋、酿造架、塔、每周、重酿 | `ref/design/long-term-plan.md` |
| 法术 | [spells.md](spells.md) |
| 新手引导 | [onboarding-plan.md](onboarding-plan.md) |
| 模式扫描 | `ref/design/mode-sweep-2026-10.md` |
| 新敌人和关卡目标 | `ref/design/s16-enemies-goals.md` |
| 卡和宝箱 | `ref/design/s17-collection.md` |
| 新药水两批 | `ref/design/s18-units-batch1.md`、`s18-units-batch2.md` |
| 符文 | `ref/design/s19-runes.md` |
| 活动和通行证 | `ref/design/s20-events-pass.md` |
| 网页内购 | `ref/design/s21-web-iap.md` |
| 社交 | `ref/design/s22-social.md` |

## 17. 解锁时间表

每个系统第一次出现在哪一关。「战斗里第一次见」是那一关的战斗里新来的东西；「打通这一关后主页出现」是第一次打通这一关回到主页时新开的系统（门槛是 `cleared` 或重酿后的 `reach` 不少于这一关）。表从各系统自己检查的常量生成（`scripts/gdd/unlocks.ts`），常量改了表跟着变。错开方案和它对进度的影响见 `docs/plan-2026-12b.md` 的 T07 一节。

<!-- gdd:begin unlocks -->
| 关 | 这一关战斗里第一次见 | 打通这一关后主页出现 | 主页新东西数 |
| --- | --- | --- | --- |
| 2 | `flyer` 登场 | — | 0 |
| 3 | `winder` 登场 | 每日挑战（`CHALLENGE_AFTER`；任务要它时 2 关起就出横幅），符文从它掉 | 1 |
| 4 | `elite` 登场（`debuts`）<br>首领波前的备战卡（`PREP_FROM`） | 酿造架（`alchemy.rack.from`） | 1 |
| 5 | — | 药水 `poison` 解锁 | 1 |
| 6 | — | 自动合成开关（`AUTO_MERGE_AFTER`） | 1 |
| 7 | — | 赛季通行证（`pass.json unlockCleared`）<br>live 块开始加载（`LIVE_FROM`）；限时活动看远程表的 `minCleared`（默认 10，最少 7） | 2 |
| 8 | — | 新手包上架（`STARTER_AFTER`，只在卖内购的平台） | 1 |
| 10 | — | 无尽塔和每周塔按钮（`endless.unlock`），每 10 层一枚符文<br>第 1 章宝箱；这一章的困难模式开关（星数够时）<br>主页「下一件事」一行（`NEXT_FROM`）<br>药水 `wind` 解锁 | 4 |
| 11 | `clock` 登场 | — | 0 |
| 12 | `mole` 登场 | — | 0 |
| 15 | 目标关 `hold` | 药水 `tide` 解锁 | 1 |
| 19 | 目标关 `escort` | — | 0 |
| 20 | — | 药水 `light` 解锁 | 1 |
| 21 | `tripod` 登场 | — | 0 |
| 22 | `shield` 登场 | — | 0 |
| 25 | `beacon` 登场<br>目标关 `beacon` | 药水 `stone` 解锁 | 1 |
| 29 | 目标关 `hold` | — | 0 |
| 30 | — | 药水 `metal` 解锁 | 1 |
| 31 | `anvil` 登场 | — | 0 |
| 32 | `mortar` 登场 | — | 0 |
| 35 | 目标关 `escort` | 药水 `umbra` 解锁 | 1 |
| 39 | 目标关 `beacon` | — | 0 |
| 40 | — | 药水 `vine` 解锁 | 1 |
| 41 | `gear` 登场 | — | 0 |
| 42 | `egg` 登场<br>`mite` 登场 | — | 0 |
| 45 | 目标关 `hold` | — | 0 |
| 49 | 目标关 `escort` | — | 0 |
| 50 | — | 工坊实验室（`workshop.lab.from`）<br>重酿（`alchemy.rebrew.from`） | 2 |

按场数：第 2 场起每日登录自己弹出；前 3 场赢了直接给「下一关」。
按场数：第 3 场回主页走引导第 3 章（codex、shop、heroes3、challenge、toBattle3），赢家那时正好打通第 3 关；速度按钮第 2 场起。
按星数：每章 10/20/30 星各一个星星宝箱；一章普通关 24 星且全通，开这一章的困难模式；三星关可以扫荡。
<!-- gdd:end unlocks -->
