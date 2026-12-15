# Store listing — Potion Siege (药水围城)

Texts, tags, controls, covers and the trailer plan for the CrazyGames submission. The listing text in all
15 languages, for the App Store and CrazyGames, one file per field, is in `store/` (see `store/README.md`).
Requirements checked against docs.crazygames.com (game covers, preview video) on 2026-10-16.

## Name

- en: **Potion Siege**
- zh: **药水围城**

## Short description

**en** (one line):
> Brew, merge and defend: living potion bottles hold the castle wall against a clockwork army.

**zh**:
> 召唤、合成、守城：一群活泼的药水瓶，帮老法师挡住发条军团的进攻。

## Long description

**en**

> The clockwork army is marching on the alchemist's castle — and his potions have come to life to stop it.
>
> Summon potion heroes onto the wall, then drag two matching potions together to brew a stronger one.
> Fire tonics blast crowds, frost tonics slow them, storm tonics chain lightning, arcane tonics never miss —
> and later the corrosion and gale tonics join the fight. Every upgrade offers three skills: build your
> run around one potion or mix them all.
>
> Hold the wall for 10 waves against tin soldiers, clock mice, boiler golems, ornithopters, winder spiders
> and the steam tank boss. Each enemy fears different potions — read the wave forecast and plan your brew.
>
> Between battles, level up your potions, upgrade the workshop, push through five chapters — from the
> outskirts to the clock tower, each with its own boss — and take on the daily challenge with its own twists.
>
> - Merge-and-defend battles that last a few minutes
> - 9 potion heroes, 30+ skills, ultimate potions with bonus skills
> - 5 clockwork enemies with their own weaknesses and 5 bosses, 50 stages in 5 chapters
> - Endless mode: how many waves can your wall hold?
> - Daily challenge, daily tasks and rewards
> - Available in 15 languages

**zh**

> 发条军团正向炼金师的城堡进发——他的药水们活了过来，要守住城墙！
>
> 在城墙上召唤药水英雄，把两瓶相同的药水拖到一起，就能合成一瓶更强的。火焰药剂炸散敌群，冰霜药剂减速，
> 雷电药剂连锁弹射，奥术药剂百发百中，之后还有腐蚀和疾风药剂加入战斗。每次强化都有三个技能可选：
> 专精一种药水，或者混搭全部。
>
> 守住 10 波进攻：锡兵、发条鼠、锅炉魔像、扑翼机、上弦蜘蛛，还有蒸汽坦克首领。每种敌人怕的药水不同——
> 看看波次预告，提前布阵。
>
> 战斗之外，升级药水、强化工坊、从城郊一路打到钟楼，闯过各有首领的五个章节，再挑战每天规则不同的每日挑战。
>
> - 几分钟一局的合成守城
> - 9 种药水英雄，30 多个技能，终极药水附赠技能
> - 5 种发条敌人各有弱点，外加 5 个首领，5 章共 50 关
> - 无尽模式：看你的城墙能守多少波
> - 每日挑战、每日任务与奖励
> - 支持 15 种语言

## Category and tags

- Category: **Strategy** (fallback: Casual)
- Tags (pick from the portal's list): Merge, Tower Defense, Defense, Strategy, Magic, Wizard, Robot,
  Casual, Mouse, Touch, 2D, Cute, Upgrade, Singleplayer

## Controls

| Action | Mouse | Touch |
|---|---|---|
| Summon a potion | Click **Summon** | Tap **Summon** |
| Merge two potions | Drag one onto a matching one | Drag one onto a matching one |
| Upgrade (pick a skill) | Click **Upgrade**, then a skill card | Tap **Upgrade**, then a card |
| Cast a spell (alchemist fully charged) | Drag from the alchemist onto the enemies, or click him to throw at the thickest crowd | Drag, or tap him |
| Menus | Click the tabs and buttons | Tap |

Portal text: *"Click Summon to brew a potion. Drag two matching potions together to merge them into a
stronger one. Click Upgrade to pick a skill."*
No keyboard is needed. The game works in landscape embeds (the field turns on its side, with dark side boards for the waves and skills) and on phones in portrait.

## Covers

CrazyGames needs three covers with the same look. Rules: no borders, the title is the only text (no
"New" or "Play now"), no icons or store logos, nothing blurry.

| Cover | Size | Candidate |
|---|---|---|
| Landscape | 1920x1080 (16:9) | `ref/store/cover_landscape_1920x1080_{en,zh}.png` |
| Portrait | 800x1200 (2:3) | `ref/store/cover_portrait_800x1200_{en,zh}.png` |
| Square | 800x800 (1:1) | `ref/store/cover_square_800x800_{en,zh}.png` |
| Portrait 9:16 (Playgama) | 1080x1920 | `ref/store/cover_portrait_1080x1920_en.png`: the 800x1200 cover scaled to 1080x1620 over a blurred, darkened fill |

How the candidates were made: composed with PIL from the game's own art (the PNG/JPEG sources, now in `art/web/`; `public/art/` ships WebP made from them):
- the field and the wall from the battle background
- the four starting potions in their ultimate forms
- the alchemist in the middle
- the clockwork army coming down the road behind them
- the title in gold with a dark outline

They live in `ref/` (gitignored). Those 2026-10-29 covers still show the crowned fire cauldron against the steam tank, from
before the heroes became living bottles.

### Covers from the current art (2026-12-15)

`python -I tools/store_cover.py [out dir]` (default `ref/store/covers/`) writes `cover_landscape_1920x1080.png`,
`cover_portrait_1080x1920.png` and `cover_square_800x800.png`:
- the potion heroes in their ultimate forms (fire, lightning, ice, vine) on the left or at the bottom, cut from the full-size
  generations in `art/style/` with `tools/cutout.py`, so nothing is upscaled;
- the Gear King (`art/shots/bosses/gear_b.png`) with a grunt, a runner and a flyer on the right or at the top;
- a light burst between them where the two sides clash;
- the foundry chapter art (`art/shots/chapters/foundry_b.png`), blurred and tinted warm on the heroes' side and violet on the army's;
- "POTION SIEGE" in Segoe UI Black with a gold gradient and a dark outline, and the line "Merge potions. Hold the wall."
  under it on the two large covers (`--title` and `--tag` change them). The square cover carries the title only.

The positions are fractions of the cover in `LAYOUTS`, one entry per size.

## Trailer storyboard (15–20 s)

Requirements: 15–20 s (cut at 20), at most 50 MB, both **landscape 1080p 16:9** and **portrait 1080p 2:3**.
- Content: no sound, no fast-forward, open on the static cover.
- Avoid: black screens, logo transitions, black bars, the mouse cursor, promo text and icons.

| Time | Shot | Notes |
|---|---|---|
| 0.0–1.5 s | The landscape (or portrait) cover, held | The required opening frame |
| 1.5–4.0 s | A battle starts: wave 1 banner, tin soldiers walk down the road, three summons pop onto the wall | Real play, normal speed |
| 4.0–7.0 s | **Merge**: drag a fire tonic onto another, they fuse into a 2-star one; then two 2-stars into a 3-star | The core hook; a touch pointer, not a mouse cursor |
| 7.0–9.5 s | Upgrade, the three skill cards slide in, one is picked (Wildfire), and the next fire blast is visibly wider | Shows the run-building |
| 9.5–13.0 s | A busy mid wave: frost slowing, storm chaining, ornithopters overhead, gold popping | Many potions on the wall |
| 13.0–17.0 s | **BOSS WAVE!**: the steam tank arrives, the wall HP drops, an ultimate potion is brewed and the tank goes down | The climax |
| 17.0–19.5 s | The victory screen with the crystals, then a quick cut to the home screen lineup | The ending |

The current videos (remade 2026-12-03 from da29a68, after the cutout rigs, temperaments and tank effects) are
`ref/store/crazygames/preview_landscape_1920x1080.mp4` and `preview_portrait_1080x1620.mp4`. The 2026-11-04 ones sent to
CrazyGames are in `ref/store/crazygames/old_2026-11-04/`. They run 19.2 s (landscape) and 19.5 s (portrait) at 30 fps, H.264 `yuv420p` (TV range) with no
audio, about 8.3 MB:
- 0–1.5 s: the cover, held.
- 1.5–6 s: wave 1 of stage 10.
- 6–12 s: an upgrade with the three skill cards and one picked.
- 12 s to the end: the steam tank with the whole army (wave 10 in landscape, the wave 5 tank in portrait).

The landscape one is also the Playgama trailer. The same day's Playgama screenshots are in `ref/store/playgama_assets/`
(battle and home, 1920×1080 and 1080×1920).

They skip the hand-made merge shot from the storyboard.

How they were recorded (frame by frame from the dev server, not a screen recording, so there is no cursor and no dropped frames):
- Open `?lang=en` on the dev server and load a save (in `mb.save`) with stage 10 open and every hero at level 10.
  - Set `g.store = g.leave = () => {}` first, or the page writes its own save over it on reload.
  - `g.privacy.asking = () => false` keeps the consent panel away.
- Stop the Pixi ticker and drive it by hand: `app.ticker.update(t)` with `t += 1000/30` per frame.
  - Size the renderer with `app.renderer.resize(1920, 1080)` (it lays the field on its side) or `resize(1080, 1620)`, at resolution 1.
  - `g.hud.hint = false` hides the opening hint banner.
- Play with `botAct(b)` from `src/sim/bot.ts` every 10–12 frames.
  - Skill cards stay up about 40 frames, then `pickSkill(g, b.choices[0])` from `src/game/skillOffer.ts` picks one.
  - `b.upgrade()` opens an offer on cue.
- After each update:
  - `app.render()`, then `canvas.toDataURL('image/jpeg', 0.93)`, synchronously.
  - Collect 30–45 frames and POST them as one JSON batch to a small local sink; unpack them into numbered JPEGs.
    Awaiting a fetch per frame crawls when the browser pane is hidden (timers are throttled).
  - Turn hints off (`save.sound.hints`, `hud.hints` for the idle hand and `hud.hint` for the opening hint banner), and drop the first boss frames if the "Drag to cast" hand shows.
  - Each win moves the save on a stage, so set `save.stage = 10` before every new battle.
  - Fast-forward between segments without capturing.
- Put them together with ffmpeg:
  - `concat` the cover (`-loop 1 -t 1.5`, scaled to the frame size) with the segments.
  - Encode two-pass x264 at 3.5 Mbit/s, `-pix_fmt yuv420p -color_range tv -an -movflags +faststart`
    (JPEG input otherwise comes out full-range `yuvj420p`).
  - The bitrate keeps each file under 10 MB, the browser extension's upload limit; the portal itself takes up to 50 MB.

### The scripted trailer (2026-12-15)

`npm run trailer [-- --end cover.png] [-- --lang xx]` films a landscape 1920x1080 trailer of about 30 s without a hand or a
screen recorder: `scripts/trailer.mjs` drives a DEV build in headless Chrome like the store screenshots (still clock, seeded
dice, the chapter-3 save with all fifteen potions), and `scripts/trailerPage.mjs` fast-forwards each battle to its shot,
then takes each frame from the canvas after the game's own tick and render. Out: `ref/store/trailer/` (frames/ and
`trailer_1920x1080_<lang>.mp4`, x264 CRF 19, TV range, no sound, faststart).

It opens on the fight, not on a cover: Playgama has no rule for the first frame, and the first seconds decide the click.
CrazyGames still wants the cover first; for it, put the cover in front with ffmpeg.

| Shot | Battle | On screen |
|---|---|---|
| boss | stage 30, first boss wave, 6 s in | a boss in the potions' fire, the commander's cast at frame 20 |
| merge | stage 24, wave 2 | the bot summoning and merging every 4 frames |
| cards | the same battle | an upgrade bought, three skill cards held 50 frames, one picked |
| new | stage 28 with light, tide, amber and vine, wave 6 | the newer potions on a busy wave, a cast |
| win | stage 20, second boss wave, boss at 35% | the boss falls, the win, 75 frames on |
| end | `--end` picture | held 2.5 s (the landscape cover) |

- The wall is held up while fast-forwarding (`keepWall`), so a shot never starts on a lost battle; the win shot plays
  without it.
- Skill offers the bot's upgrades open are taken before they are drawn; only the cards shot holds its first one.
- 30 frames are stepped after each battle starts, past the battle screen's slide in.

`npm run trailer -- --gameplay` films a plain play video instead (frames in `frames_gameplay/`, out
`gameplay_1920x1080_<lang>.mp4`, about 51 s, no cover and no cuts inside a take): an opening on stage 24 that fills the
wall (600 frames, bot every 10), a boss take on stage 30 with a cast and an upgrade whose skill cards hold 45 frames, and
the stage-20 boss falling into the win. It is for stores that show a gameplay video (CrazyGames, YouTube); Playgama's
`video` media kind never reaches its catalog.

## Before uploading

Submitted to Basic Launch on 2026-11-04 (game `f79f883c-10b0-451d-905f-c715a2751dc9`, build 15e58005 through the QA tool).
Rejected in human review on 2026-11-05 with the generic "quality" line; see `ref/design/platforms-2026-12.md` for the
resubmission rules. The list stays for the next upload.

- [ ] `npm run check` green; zip the contents of `dist-crazygames/` (index.html at the zip root)
- [ ] The three covers chosen (and the Chinese set, if used)
- [ ] The trailer in both aspect ratios
- [ ] "Progress Save" switched on in the submission form (otherwise the data module is off and saves stay in the browser's localStorage only)
- [ ] QA tool: 800x450, full screen, revive / ×2 / reroll ads, a midgame ad on the second run, progress after a reload
- Notes:
  - In Basic Launch the portal serves no ads. The game then grants revive, ×2 and reroll without one, which is by design.
  - The main JS chunk is 834 kB, 285 kB gzip (Pixi plus the battle; home, rigs past battle 1 and languages load later; measured 2026-12-04). It is fine for the portal's size limits.

## Playgama

The form is filled by hand at developer.playgama.com, under app `cmvpgdscx066aqz0hdg590l59`. It went into the sandbox on 2026-10-26: https://playgama.ai/play/phz4f742hcbir2. It has been in the catalog since 2026-10-28: https://playgama.com/game/potion-siege. Since 2026-12-15 12:20 UTC the catalog runs build c3a1e96 (1.0.1+c3a1e96; before that 757bb1a from 09:05 the same day, da29a68 from 2026-12-03, 3cfcacd from 2026-10-31).

- **Texts**: the description and How to play are in English and say "mouse only, tap on phones". They follow `store/en/crazygames/`. How to play ends with the orientation note: a phone is held upright, and a desktop or wide screen shows the field on its side.
- **Settings**: Desktop, iOS and Android; Portrait + Landscape, since wide screens turn the field on its side (the setting is one for all devices); no features; all 15 languages.
- **Covers**: square 800x800, portrait 9:16 1080x1920 and landscape 1920x1080.
- **Media (2026-12-15)**: the three covers from `tools/store_cover.py`, five landscape shots (battle, boss, skills, potions,
  codex from `npm run store-shots -- --landscape`) and the scripted trailer went up through the MCP (`start_cover_upload` /
  `start_media_upload`, `curl -T`, confirm). The covers replaced the old ones in their slots, and the trailer replaced the
  old trailer. The shots were added after the old ones: the owner deletes the old shots in the console. The catalog took
  the shots and covers with the c3a1e96 update the same day. The trailer reaches the catalog only after a submit by the owner in the console
  that a moderator publishes.
  Later the same day seven more landscape shots went up (the tank, clock, anvil and gear bosses on their chapter fields, a
  chapter-5 battle, the Gear King's codex page and the daily challenge panel) and reached the gallery with a catalog update
  on the same build at 16:19 UTC; the gameplay video went up as kind `video` and stays in the console only.
- **Distribution**: on everywhere since 2026-10-29: Playgama may put the game on its partner platforms, and no platform is excluded. The catalog traffic alone was too small, and the owner decided against keeping CrazyGames exclusive.
- **Upload steps**:
  1. Run `npm run build:playgama` from a clean tree. Always zip with Python, because a PowerShell zip fails the Bridge check.
  2. Upload it through the Playgama MCP (in `~/.claude.json` for `D:/fang`): `start_archive_upload` with the exact zip size and the version in the name, `curl -T` the zip to the signed URL, `confirm_archive_upload`, then wait for `get_archive_status` PASSED.
  3. `publish_for_qualification` with that archive (it needs an English update note when the build changes, and the owner's yes), and follow `get_publications` until PUBLISHED. `get_qualification_state` names the archive the public page serves. (These were `publish_sandbox` and `get_sandbox_state` before the console renamed them.)
  4. For the catalog: check `get_submission_state` with reviewType AUTO, then `send_playgama_catalog_update` with the archive and an English update note. It skips moderation, so it needs the owner's yes for each update. Follow the PLAYGAMA row in `get_publications` until PUBLISHED, which takes a few seconds. Keep the note in `ref/store/playgama_update_note_<sha>.txt`.
  5. By hand instead: Update Game, drop the zip, Save Changes; Continue, pick the build, Publish/Update in Sandbox.
- **Storage**: Playgama requirement 3.2.1 allows no localStorage, sessionStorage, IndexedDB or cookies. Everything goes through Bridge's store, the `ps.copies` save copies included: they are one more key in `KEYS` in `PlaygamaPlatform.ts`. So the copies follow the portal account, and only the server copy at `/s` crosses accounts.
- **QA and moderation**: submitting to moderation and the QA tool run stay with the owner in the console; the MCP has no tool for them.
- **Catalog review**: it opens at 100 qualifying plays (each over 30 s) with a 5:00 average.
- **Data**: our collector is off in the sandbox, so sandbox data is only in Playgama's console and in the events bridgeSink sends. The catalog game does send to our collector: real players are the lines with platform `playgama` and an sdk that is not qa_tool.
