# 声音清单：要换成文件的每首曲子、每个音效（2026-12-11）

给店主挑 CC0 素材或找人制作用。背景：Playgama 规则 3.3.2 不收代码合成的声音（`playgama-rules-audit.md` 二），
店主选了 A：所有平台都换成同一套录制/制作的 mp3 文件。

代码已备好（`src/audio/audioFiles.ts`）：文件按名字放进 `public/`，在清单里登记一行就生效；
没登记或没加载到的声音仍用合成音顶上。全部到齐后，Playgama 上自动关掉合成（`synthOn`），
别的平台也不会再渲染有文件的声音。

## 怎么放进来

1. 选好素材（CC0 或买断授权，**留好出处和授权链接**，记到本文末尾“来源”表）。
2. 用 `tools/audio_files.sh` 转码，它会统一电平、转 mp3、给循环加首尾垫：
   - 音效：`bash tools/audio_files.sh sfx <id> 原文件 [起 止]` → `public/sfx/<id>.mp3`
   - 音乐：`bash tools/audio_files.sh loop <id> 原文件 [起 止]` → `public/music/<id>.mp3`，打印循环长度
3. 在 `src/audio/audioFiles.ts` 登记：音效 id 加进 `SFX_FILES`，音乐写 `<id>: 长度` 进 `MUSIC_FILES`。
4. `npm run test -- src/audio` 会检查登记的文件都在盘上。

规格（脚本自动做）：单声道 44.1 kHz，峰值 −3 dB；音效 MP3 64 kbps，音乐 48 kbps。
音乐素材的“起–止”那段必须**首尾能无缝接上**（循环点在小节线上）；脚本只负责防止解码器在接缝处出声。
实际大小：音乐 7 首共 3.5 MB（48 kbps），音效 30 个共约 0.2 MB。

## 音乐（7 首，都是循环）

| id | 在哪里放 | 现长度 | 心情 / 现在的写法 | 找素材时的参考 |
|---|---|---|---|---|
| `workshop` | 主页、标题（奇数次进入时） | 48 s | 80 bpm，C 大调；八音盒配竖琴，底下钟表滴答，后半段加大提琴。安静、手工作坊 | 炼金铺 / 玩具店氛围，八音盒、竖琴，不抢耳 |
| `workshop2` | 主页（另一半次数） | 46 s | 长笛在摇摆的竖琴上，同一间作坊的另一首 | 与 workshop 同一风格的第二首；没有也行，可让它借 workshop |
| `battle` | 战斗（奇数关） | 33 s | 116 bpm，A 小调进行曲；铜管主旋律、鲁特琴、鼓、发条感的踩镲 | 轻奇幻行军曲，铜管 + 军鼓，有推进感但不压过音效 |
| `battle2` | 战斗（偶数关） | 32 s | 120 bpm，D 小调快马步；圆号和钟 | 同上风格的第二首，节奏更急 |
| `boss` | Boss 出场起到战斗结束 | 29 s | 132 bpm，E 弗里几亚；低音铜管固定音型、铁砧、齿轮咔嗒、合唱、远钟 | 机械/发条大反派，沉重、紧张 |
| `victory` | 胜利结算页 | 19 s | 100 bpm，C 大调号角循环；竖琴、行进军鼓、钟 | 短号角 + 轻松循环（结算页会停留几秒到几十秒） |
| `defeat` | 失败结算页 | 27 s | 70 bpm，安静的 A 小调；大提琴、慢竖琴、钢片琴、远钟 | 遗憾但不沮丧，邀请再来一次 |

Playgama 的声音指南最低要求：一首菜单曲、一首战斗曲。如果只找得到部分曲子，`workshop2`/`battle2`
可以借用 `workshop`/`battle`，`victory`/`defeat` 也可以做成短的一次性号角——告诉我，我改映射。

## 音效（30 个，都是一次性）

**2026-12-15 已全部做成文件**（`public/sfx/<id>.mp3`，共 ≈ 200 KB，`SFX_FILES` 已登记），出处见文末“来源”。
下面的表是当初的要求，换素材时照它挑。

长度是现在合成音的长度，素材可以短一点或长一点（±30% 没问题），开头要干净、没有空白。

### 界面与奖励

| id | 在哪里响 | 现长度 | 听感 |
|---|---|---|---|
| `tap` | 所有按钮、升级按钮 | 0.09 s | 很短的木/铜质点击 |
| `levelup` | 选技能、重酿、新反应解锁 | 0.9 s | 上行的魔法闪光 |
| `crystal` | 领水晶、开新格子、奖励数到账 | 0.8 s | 水晶叮当 |
| `chest` | 商店免费宝箱 | 1.3 s | 箱子打开 + 闪光 |
| `chestOpen` | 卡牌宝箱开启（S07） | 1.9 s | 搭扣、掀盖、亮光三段 |
| `upgrade` | 购买升级 | 1.1 s | 两下铁砧敲击 + 上行音阶 |
| `unlock` | 解锁新药水/新内容 | 1.5 s | 钥匙一转，和弦打开 |
| `star` | 结算的 1–3 星（按星级升调播放） | 0.9 s | 上行的一步一亮 |

### 战场：召唤、合成、施法

| id | 在哪里响 | 现长度 | 听感 |
|---|---|---|---|
| `summon` | 召唤一瓶药水 | 0.5 s | 玻璃瓶落位 + 小泡 |
| `merge` | 两瓶合成（星级越高音越高）；施法时降速复用 | 0.75 s | 冒泡混合 |
| `blast` | 炸弹/投掷瓶爆开 | 0.9 s | 闷响 + 火 + 碎玻璃 |
| `kill` | 敌人被打碎（Boss 被打碎时降速） | 0.45 s | 发条零件散落 |
| `wallHit` | 敌人打到城墙 | 0.3 s | 石头闷响 |

### 战场：各药水命中（一场里最频繁，要短、不刺耳）

| id | 谁的命中 | 现长度 | 听感 |
|---|---|---|---|
| `hitArcane` | 奥术、暗影（umbra） | 0.16 s | 电光“滋” |
| `hitFire` | 火 | 0.3 s | 呼的一下 |
| `hitIce` | 冰 | 0.3 s | 冰裂 |
| `hitLightning` | 闪电 | 0.22 s | 噼啪 |
| `hitPoison` | 毒、潮汐（tide） | 0.35 s | 嘶嘶冒泡 |
| `hitWind` | 风 | 0.45 s | 一阵风 |
| `hitLight` | 光 | 0.32 s | 清脆的叮 + 微光 |
| `hitMetal` | 金属、石（stone） | 0.34 s | 沉重的液态金属滴落 |
| `hitVine` | 藤 | 0.28 s | 抽鞭 + 刺 |
| `hitResin` | 琥珀（amber） | 0.3 s | 玻璃轻敲 + 黏糊的啵 |
| `hitComet` | 彗星（comet） | 0.5 s | 下落的哨声 + 落地闷响 |
| `hitKiss` | 魅惑（charm） | 0.32 s | 上扬的啾 + 竖琴 |

### 波次与结局

| id | 在哪里响 | 现长度 | 听感 |
|---|---|---|---|
| `wave` | 新一波 | 1.1 s | 铜管 + 钟 |
| `horde` | 大群来袭的一波 | 2.0 s | 战鼓 + 两声低号 |
| `boss` | Boss 现身（这是音效，和同名曲子是两个文件） | 2.2 s | 低号角、锣、齿轮 |
| `win` | 胜利 | 2.3 s | 号角齐鸣 |
| `lose` | 失败 | 2.0 s | 下行小调短句 |

### 已经是文件、不用换的

反应音效 `rx_*`（16 个，`public/sfx/rx_*.mp3`）是 2026 年用 Kenney 的 CC0 素材剪的（`tools/reaction_sfx.sh`），
已经合规。新代码让它们也等到 `game_ready` 之后才下载。

## 来源

30 个音效（2026-12-15）都由 `tools/game_sfx.sh` 从 Kenney 的 CC0 包混出来，每个包里都附有 License.txt（CC0 1.0，
可商用、不必署名）。重做：把这些包解压到一个文件夹，`bash tools/game_sfx.sh <文件夹> [id...]`。
试听：用浏览器打开 `ref/design/sfx-listen.html`。

| id | 素材名 / 作者 | 链接 | 授权 |
|---|---|---|---|
| `tap` | Kenney — UI Audio: click1 | https://kenney.nl/assets/ui-audio | CC0 1.0 |
| `levelup` | Kenney — Music Jingles: jingles_PIZZI04；Interface Sounds: glass_004 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `crystal` | Kenney — Interface Sounds: glass_004；Impact Sounds: impactGlass_light_002 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/impact-sounds | CC0 1.0 |
| `chest` | Kenney — RPG Audio: metalLatch, creak3；Music Jingles: jingles_PIZZI16；Interface Sounds: glass_004 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/rpg-audio https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `chestOpen` | Kenney — RPG Audio: metalLatch, creak2；Music Jingles: jingles_PIZZI02；Interface Sounds: glass_004 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/rpg-audio https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `upgrade` | Kenney — Impact Sounds: impactMetal_heavy_001, impactMetal_heavy_003；Music Jingles: jingles_PIZZI10 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `unlock` | Kenney — RPG Audio: metalClick, metalLatch；Music Jingles: jingles_PIZZI10；Interface Sounds: glass_004 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/rpg-audio https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `star` | Kenney — Music Jingles: jingles_PIZZI16；Impact Sounds: impactGlass_light_000；Interface Sounds: glass_004 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `summon` | Kenney — Impact Sounds: impactGlass_light_001；Sci-fi Sounds: slime_000 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 |
| `merge` | Kenney — Sci-fi Sounds: slime_001；Interface Sounds: drop_002 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 |
| `blast` | Kenney — Sci-fi Sounds: explosionCrunch_000, lowFrequency_explosion_001；Impact Sounds: impactGlass_heavy_001 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 |
| `kill` | Kenney — Impact Sounds: impactMetal_light_003, impactTin_medium_000；Casino Audio: chips-collide-2 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/casino-audio | CC0 1.0 |
| `wallHit` | Kenney — Impact Sounds: impactSoft_heavy_000, impactMining_001 | https://kenney.nl/assets/impact-sounds | CC0 1.0 |
| `hitArcane` | Kenney — Sci-fi Sounds: laserSmall_001 | https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 |
| `hitFire` | Kenney — Sci-fi Sounds: thrusterFire_001 | https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 |
| `hitIce` | Kenney — Impact Sounds: impactGlass_heavy_000, impactGlass_light_004 | https://kenney.nl/assets/impact-sounds | CC0 1.0 |
| `hitLightning` | Kenney — Sci-fi Sounds: laserRetro_003；Interface Sounds: glitch_002 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 |
| `hitPoison` | Kenney — Sci-fi Sounds: slime_000, thrusterFire_000 | https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 |
| `hitWind` | Kenney — RPG Audio: cloth2；Sci-fi Sounds: thrusterFire_003 | https://kenney.nl/assets/rpg-audio https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 |
| `hitLight` | Kenney — Interface Sounds: glass_001；Sci-fi Sounds: laserSmall_002 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 |
| `hitMetal` | Kenney — Impact Sounds: impactMetal_heavy_001；Sci-fi Sounds: slime_000 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 |
| `hitVine` | Kenney — RPG Audio: drawKnife1；Impact Sounds: impactWood_light_000 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/rpg-audio | CC0 1.0 |
| `hitResin` | Kenney — Impact Sounds: impactGlass_light_003；Interface Sounds: drop_003 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/impact-sounds | CC0 1.0 |
| `hitComet` | Kenney — Digital Audio: phaserDown2；Impact Sounds: impactPunch_heavy_002 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/digital-audio | CC0 1.0 |
| `hitKiss` | Kenney — Music Jingles: jingles_PIZZI16；Interface Sounds: pluck_002 | https://kenney.nl/assets/interface-sounds https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `wave` | Kenney — Music Jingles: jingles_HIT03；Impact Sounds: impactBell_heavy_002 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `horde` | Kenney — Impact Sounds: impactPunch_heavy_000；Music Jingles: jingles_HIT11 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `boss` | Kenney — Music Jingles: jingles_HIT04；Impact Sounds: impactBell_heavy_001；RPG Audio: metalClick | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/rpg-audio https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `win` | Kenney — Music Jingles: jingles_HIT15；Impact Sounds: impactBell_heavy_000 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `lose` | Kenney — Music Jingles: jingles_PIZZI01；Impact Sounds: impactBell_heavy_003 | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/music-jingles | CC0 1.0 |
| `rx_*`（16 个） | Kenney — Impact Sounds、Sci-fi Sounds、RPG Audio（`tools/reaction_sfx.sh`） | https://kenney.nl/assets/impact-sounds https://kenney.nl/assets/sci-fi-sounds https://kenney.nl/assets/rpg-audio | CC0 1.0 |
| 音乐 `workshop` | MintoDog — Magic Puzzle Title（magic_puzzle_title_bpm100_0.ogg，整首 96 s 为循环） | https://opengameart.org/content/magic-puzzle-title | CC0 1.0 |
| 音乐 `workshop2` | MintoDog — Magic Puzzle In-Game 1（magic_puzzle_in-game_1_bpm110_0.ogg，122.18 s） | https://opengameart.org/content/magic-puzzle-in-game-1 | CC0 1.0 |
| 音乐 `battle` | Cleyton Kauffman — Children's March Theme（包里的 wav，64 s；mp3 在接缝处有空隙） | https://opengameart.org/content/childrens-march-theme | CC0 1.0 |
| 音乐 `battle2` | Emma_MA — Determined Pursuit（determined_pursuit_loop.wav，108 s） | https://opengameart.org/content/determined-pursuit-epic-orchestra-loop | CC0 1.0 |
| 音乐 `boss` | Bobjt — Raiders March（raiders_march_-_loop.ogg，62.44 s） | https://opengameart.org/content/raiders-march | CC0 1.0 |
| 音乐 `victory` | MintoDog — Cozy Puzzle Jingle & Result：Clear (Loop) BPM85（67.76 s；Jingle 没用） | https://opengameart.org/content/cozy-puzzle-jingle-result | CC0 1.0 |
| 音乐 `defeat` | MintoDog — Cozy Puzzle Jingle & Result：Failure (Loop) BPM80（60 s；Jingle 没用） | https://opengameart.org/content/cozy-puzzle-jingle-result | CC0 1.0 |

七首曲子（2026-12-15，负责人按推荐选）：每个文件整首就是循环（时长都是整小节），所以 `tools/audio_files.sh loop <id> <文件>`
不带起止。CC0 不要求署名；Children's March 的 readme 希望署名 Cleyton Kauffman，制作名单里可以写上。
响度：battle、boss 约 −22 LUFS，其他五首约 −17.5 LUFS（脚本按峰值定音量），战斗曲比主页曲轻约 4 dB。
