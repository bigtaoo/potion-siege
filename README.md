# Potion Siege (药水围城)

A merge tower-defense game for web portals and iOS. A wizard alchemist holds a castle wall against a
clockwork army. The heroes are living potion bottles standing in the wall's cells: summon them,
drag two matching ones together to brew a stronger one, and pick a skill each time you upgrade.
The alchemist has no attack of his own; kills charge him and you drag (or tap) a spell from him.
PixiJS 8 + TypeScript + Vite, in 15 languages, portrait board on phones, the same battle turned on its side on wide screens.

## The game

- **Battle**: a stage is 10 waves, with boss waves at 5 and 10; stages 1-4 are shorter, 6/7/8/9 waves
  (`waves.ramp`), their boss waves half way and last. A chapter's finale also has one on wave 8. Enemies walk down the road to the wall,
  and the road is never left empty: once two or fewer are left, the wave's next ones (and then the next
  wave) come in at once instead of on their timer; a boss holds the next wave until it falls. Gold
  from kills pays for summons and upgrades. Every upgrade offers three skill cards; one reroll
  is paid with an ad. The ultimate potion grants a bonus skill. The wall starts with a row of cells, and
  the alchemist builds six more as you summon (one every 5 summons).
- **Commander spells**: the alchemist has no plain attack. Every kill charges him (a boss kill charges
  him more; full at 50). Once he is full, drag the spell from his badge onto the road, or tap the badge
  to throw it at the thickest crowd. The spells come in turn: bomb, frost, acid (`docs/spells.md`).
  - Bomb: 1.5 s of the board's damage (at least 40) to all in reach, knocked back; bosses are not pushed.
  - Frost: frozen for 4 s; a boss or a flyer only slowed by half.
  - Acid: a pool for 5 s that eats a quarter of the board's damage a second and slows by 30%.
  - If he stays full for 15 seconds he casts by himself at the thickest crowd.
- **Potions**: 15. Arcane, Fire, Frost and Storm Tonics from the start; Corrosion opens at stage 5 and
  Gale at stage 10; the Radiant, Quicksilver and Bramble Tonics at stages 20, 30 and 40; Tide, Stone and
  Umbra at stages 15, 25 and 35; Amber, Comet and Charm on reaching tower floors 40, 50 and 70. Any of
  them opens earlier for crystals in the shop (800 to 3000). The last six are a lazy chunk
  (`src/sim/kinds2/`). Each has its own skills, its own targets and its own strong matchups, and two
  potions' elements on one enemy react on their own (`src/sim/reactions.ts`). Potions level up with
  crystals and their own cards to Lv40, with a pick of talents at Lv 10, 20 and 30.
- **Cards and chests**: a level costs that potion's cards besides crystals (`src/sim/cards.ts`). Each
  potion has a rarity, common to legendary; cards come in chests (pouch, wood, silver, gold, chapter)
  that open on the home screen once it is quiet, with pity on epic and legendary (`chests.ts`).
- **Runes**: 6 kinds in 4 tiers, worn in 3 slots; they drop in the daily challenge and endless, and
  shards refine them (`src/sim/runeCodes.ts`, `runeSave.ts`).
- **Clockwork army**: 10 kinds. Tin Soldier, Clock Mouse, Boiler Golem, Ornithopter (flies) and Winder
  Spider (rewinds its neighbours) from chapter 1; then the Drill Mole (digs under), Shield Tortoise,
  Stilt Mortar (shells the wall from afar) and the Brass Egg, which cracks into Gear Mites, one new kind
  in each of chapters 2-5 (`src/sim/army/`, a lazy chunk). Each one fears some potions more than others.
- **Goal stages**: the fifth and ninth stage of chapters 2-5 have a goal besides the waves: hold out
  for a time, escort a supply cart to the wall, or break the clockwork beacon (`src/sim/goals/`).
- **Bosses**: one per chapter, each with its own trick.
  - Steam Tank (chapter 1)
  - Clocktower Strider (chapter 2): breeds clock mice from its pendulum door
  - Bell Jar Tripod (chapter 3): a bell jar takes the hits first, then regrows
  - Anvil Hopper (chapter 4): leaps forward, slams the wall and stuns potions
  - Gear King (chapter 5): two phases; at half health the rim shatters and the weaknesses flip
- **Chapters**: 50 stages in 5 chapters of 10. Each chapter has its own field and enemy mix, and
  some stages carry a twist on top (faster, armoured, more flyers or winders, elites). The finale
  (stage 10 of a chapter) has an extra boss wave. A chapter you finish gives a one-time crystal chest.

  | Chapter | Field | Stages |
  |---|---|---|
  | 1 | Factory Outskirts | 1-10 |
  | 2 | Snowfield | 11-20 |
  | 3 | Rail Yard | 21-30 |
  | 4 | Foundry | 31-40 |
  | 5 | Clock Tower | 41-50 |

- **Endless mode**: opens once stage 10 is cleared. One battlefield whose waves never run out, until the wall
  falls. Every 10 waves it moves to the next chapter's field, enemy mix and speed (outskirts, snowfield,
  rail yard, foundry, clock tower, then round again). A boss comes every 5 waves: the Steam Tank on 5 and 10,
  then the Strider, Tripod, Hopper and Gear King in turn, and round again. It pays a little crystal per wave
  (capped per run) and more the first time you reach each milestone wave.
- **Stars and hard mode**: a win earns one to three stars by the wall left; enough stars on a chapter
  open its hard mode, the same stages with tougher, faster enemies (`src/sim/stars.ts`).
- **Later game**: endless mode is also the alchemy tower, with a pick of catalysts after each boss
  floor and a weekly rule and board (`tower.ts`, `week.ts`); a brewing rack fills with crystals while
  the game is closed (`rack.ts`); once stage 50 is cleared the campaign can be rebrewed for lasting
  perks (`rebrew.ts`). Scores also go to the platform's leaderboards and our own (`server/`); the top 50
  of endless and the weekly board must send their run's replay, which the server plays again
  (`POST /p`, `server/proofCheck.mjs`).
- **Pass and events**: once 5 stages are cleared, a 28-day pass of 30 levels with a free and a paid
  track (`src/sim/live/pass.ts`), and limited-time events with their own coins and shop, read from the
  signed remote table (`src/sim/live/events.ts`; both in the lazy `src/live/` chunk).
- **Comfort**: ×1, ×2 and ×3 battle speed from the second battle on (`src/sim/battleSpeed.ts`); an
  auto-merge switch once stage 5 is cleared (`autoMerge.ts`); sweeping a three-star stage for its
  crystals without playing it, 3 free sweeps a day and 3 more for ads, at half a win's pay
  (`sweep.ts`). On a desktop: Space summons, U upgrades, 1/2/3 cast at the thickest crowd, the crowd
  nearest the wall or the toughest enemy (or pick a skill card), S steps the speed, P pauses
  (`src/game/keys.ts`); no Esc on any host. The play and access panel also holds colourblind kind
  marks and large text (`src/view/home/comfortPanel.ts`).
- **Social** (Yandex has the share image only; Playgama none, its rule 1.2.5): a share image of a
  result, friend codes, and async duels (a tower run
  sent to up to 5 friends, who play the same seed), kept by our server (`src/social/`, a lazy chunk; `POST /f`, `/d`).
- **Shop**: on Playgama and Yandex, six in-app products: no ads, a starter pack, three gem packs and the
  paid pass (`src/shop/catalog.ts`); every purchase is booked on our server per save copy (`POST /iap`).
  iOS sells the ad-free card through StoreKit (`docs/ios.md`).
- **Story**: the alchemist Merrick against the Gear King (`docs/world.md`): his lines on the first
  battle's result, a chapter card at a chapter's first battle (from the second battle on), and the
  bosses' taunts, in all 15 languages (`src/i18n/story/`, `src/game/storyBeats.ts`).
- **Between battles**: potion levels and workshop upgrades are bought with crystals. The menus also hold
  the codex, the shop (a free chest and ad rewards), the daily reward, daily tasks, and a daily
  challenge with modifiers and a streak. In the welcome gifts and the daily login, a claimed day is a
  sunk green tile with a big tick and "Claimed" in place of its amount (`claimedTile`/`markClaimed` in
  `src/view/home/shared.ts`).
- **Crystals**: a result screen offers an ad to double the crystals, up to 3 times a day. After a loss
  it first offers a revive, once per battle.
- **First minute**: a new player lands straight in a live first battle, with no title tap. The tutorial
  (summon, merge, upgrade, skill pick) never plays for you: while a step points, the battle runs on at
  full speed but stands still once the crowd is a cell short of the wall, so waiting cannot lose it,
  and 召唤 pulses while the hand points at it (`src/sim/tutorial.ts`, `docs/onboarding-plan.md`). Until the first win, stage 1 plays on a fixed seed, so every new player sees the same opening.
- **Sound**: effects and seven music loops (two workshop, two battle, boss, victory, defeat) synthesized
  in code (`src/audio/`, `TRACK_IDS` in `tracks.ts`), fading between scenes and ducking under reward
  cues. They stay silent during ads and while the tab is hidden; settings has a switch and a volume
  slider each for music and sound.
- **Wide screens**: a landscape embed turns the battlefield on its side ("land", `src/view/landView.ts`):
  the wall stands on the left, enemies walk in from the right in profile (`enemy_<look>_side` art,
  picked by `enemyTexture` only in land; the boss tank and the gear king keep their own art), and the
  buttons sit on a walnut shelf under the field. Only the view turns: the sim, seeds and replays are
  the same. `?wide=off` keeps the upright board with side boards (this run's skills with each potion's
  damage share, the next waves with a boss countdown); in land the left board is hidden for now.
  In land the commander stands mid-strip behind the wall's bar, the wall's numbers over its head (the
  bar is too thin for them), the cast call across its feet; offsets around a figure go through
  `aside`, so potions sit centred on their cells. Merge arcs, brew bubbles and stun stars still use
  upright offsets.
  The battle's small text grows on small embeds (`textBoost` in `src/view/viewport.ts`), so 800x450 stays legible.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Web build at http://localhost:5180 |
| `npm run dev:crazygames` | Same game with the CrazyGames SDK, port 5181 (local test ads); `dev:playgama`, `dev:yandex` and `dev:ios` likewise |
| `npm test` | Unit tests (sim, meta, audio, viewport, analytics) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check` | Typecheck, lint, the file length and line width checks, the generated docs check (`check:gdd`), tests, the quick half of the balance guard and the CrazyGames, Playgama, Yandex and iOS builds |
| `npm run gdd` | Writes the generated parts of `docs/design.md`, `docs/events.md`, `docs/style.md` and `docs/i18n.md` from `balance.json`, the collector's whitelist and routes, the palette and the locale tables, the six later potions' included (`scripts/gdd/`). `npm run check:gdd` fails when they are stale |
| `npm run check:filelength` | Fails on any file under `src/`, `scripts/` or `server/` over 500 lines, tests included (`scripts/checkFileLength.mjs`) |
| `npm run lint` | ESLint with correctness rules only (`eslint.config.js`): floating and misused promises, switches that miss a case without a `default`, unused names. No style rules, no formatter |
| `npm run check:linewidth` | Fails on a line over 160 characters under `src/`, `scripts/` or `server/`, except the older ones `scripts/lineWidthBaseline.json` holds per file; a file's count only goes down (`-- --lower` writes it down after breaking some) |
| `npm run check:balance` | The balance guard (`scripts/guard/`): the main curves of the balance tools below on fewer seeds, each pinned to a band; about 30 s. `:quick` (idle wall, endless; in `check`) and `:slow` (early, chapter and boss curves; a CI step of its own) run its halves |
| `npm run mutate` | Mutation testing (StrykerJS) of the 14 central `src/sim` files against the sim's own tests; about 1.5 h, so not in `check` or CI. One file: `npx stryker run --mutate src/sim/hits.ts` (2-10 min). Scores and what is left: `ref/mutation-sim.md` |
| `npm run build` | Typecheck, then the web build in `dist/` |
| `npm run build:crazygames` | Typecheck, then the CrazyGames build in `dist-crazygames/` (relative paths); `build:playgama` and `build:yandex` also pack their zips, `build:ios` is the app's web bundle (`docs/ios.md`) |
| `npm run smoke` | Plays each built dist (web, CrazyGames, iOS, Playgama, Yandex, Android; the portals' SDKs and the Android bridge faked) for 30 s in headless Chrome: a page or console error, a failed request or no fight fails it (`scripts/smoke.mjs`, a CI job) |
| `npm run visual` | Screenshot regression: 20 scenes of the dev server (home tabs, battle, skill pick, win, loss; en/de/th; portrait and landscape) with a fixed seed and clock against the baselines in `visual/<platform>/` (`VISUAL_OS` picks another set: the GitHub runner keeps its own in `visual/win32-ci/`); failures leave picture and diff in `reports/visual/`. `-- --update` writes the baselines, `-- --keep` keeps every picture, names filter the scenes. Nightly in `.github/workflows/nightly-browser.yml` with contextloss, memruns, framecost and firstframe |
| `npm run preview:crazygames` | Serves the built `dist-crazygames/` on port 4174 |
| `npm run collector` | The local telemetry collector on port 8787 (see Telemetry) |
| `npm run report` | Retention and funnel report from collector events (see Telemetry) |

Balance tools. They play seeded bot battles and print a report; most also write it under `ref/balance/`.
Run `balance` after editing `src/sim/balance.json`. Env vars such as `SEEDS`, `STAGES` and `BAL='{...}'`
(a balance override without editing the file) are described at the top of each script.
CI fails when `check:balance` finds a curve outside its pin: run it after a balance change, and if the
move was meant, copy the numbers it prints over the pins in `scripts/guard/*.test.ts` in the same commit.

| Command | What it does |
|---|---|
| `npm run balance` | Bot games over the stages and meta levels: win rate, waves reached, each potion's damage share, skills taken |
| `npm run early` | The early-game curve: win rate on stages 1-8 for saves with a given crystal budget, and a day-by-day campaign for new players |
| `npm run late` | Stages 10-20 for a player whose save is what the early curve predicts, with potion swaps, carries and skill cards |
| `npm run chapters` | First-try win rate of every stage of the five chapters for the median player's save, with each stage's twists |
| `npm run bosses` | Each chapter boss against the Steam Tank on the same stages and seeds: win rate, wall lost, how long the boss lived |
| `npm run endless` | How far endless runs get at three points of the campaign (stage 10 cleared, mid-game, maxed), and what a run pays |
| `npm run gaps` | How long the field stands empty in a battle (stages 1-10 and the new player's first one): empty seconds, longest stretch, battle length |
| `npm run lazy` | The idle player's curve: bot wins on early stages with little or no upgrading |
| `npm run spells` | What one good cast of each spell saves of the wall, stage by stage (`docs/spells.md`) |
| `npm run targeting` | What each potion's pick of target comes to: win rate, damage shares and damage wasted per lineup and stage |
| `npm run stars` | How bot wins spread over one, two and three stars, on normal and hard stages |
| `npm run onboard` | The first three battles as a new player who only does what the game points at |
| `npm run economy` | Simulates casual, regular and heavy players day by day, with and without ads, and reports how fast crystals are earned and spent |

## URL switches (dev builds only)

A release build (web, CrazyGames, iOS) reads only `?lang`; the rest are dropped (`src/core/switches.ts`). `?autoplay` never writes the save.

| Switch | What it does |
|---|---|
| `?lang=zh`, `?lang=de`, … | Language, one of the 15 in `src/i18n/index.ts`. By default the portal's or browser's language. |
| `?autoplay` | The bot plays. |
| `?speed=N` | Runs the game N times faster. |
| `?ads=fake` | Web build only: one-second pretend ads, so revive, ×2 and reroll can be tried. |
| `?notify=fake` | Dev build only: the iOS reminders in a browser. The card after the third battle and the settings switch work; the permission sheet says yes after 0.4 s and bookings go to the console. |
| `?track` | Logs the analytics events to the console. |
| `?ota=fake` or `?ota=fail` | A pretend hot update on the home screen, whose download finishes (and reloads) or fails at 60% (docs/ios.md "Hot updates"). |

Where it runs (details and evidence in `docs/STATUS.md`):

- **Live**: the Playgama catalog (build da29a68 since 2026-12-03).
- **Built, not confirmed live**: the web build at https://p.gamestao.com (CI deploys it when enabled), Yandex Games (`npm run build:yandex`), iOS (TestFlight 1.0 (18); not submitted to App Review), itch.io and Newgrounds zips. Android has a debug build only, no Play account yet.
- **Rejected**: CrazyGames, first Basic Launch submission on 2026-11-04 (`docs/crazygames-retro.md`).

New here? Read `docs/INDEX.md` first: it lists every doc, says which are current, and gives a reading order.

In dev, `window.__game` exposes the running game.

## Telemetry (retention tuning)

`src/analytics/` tracks anonymous events. The player id is random and kept in game storage; no personal data is collected.

- **Events**: the dictionary (every whitelisted event, what it carries, the beacons, the collector's routes), the bot filter and the metric definitions are in `docs/events.md`, generated from `server/collector.mjs`. Add a new event there and to the whitelist together.
- **Playgama**: on the portal, `src/platform/playgama/bridgeSink.ts` also sends Bridge's own telemetry, before the privacy answer too: the tutorial steps, `first_input`, and runs as `progression_started` / `_completed` / `_failed`. A run left mid-way is one `progression_failed` with `reason: 'left'` and `wall_sec` (real seconds since the run started) beside `battle_sec`; the held tutorial battle stays near 2 battle seconds. On a desktop only the pagehide `run_quit` (`via: 'pagehide'`) counts, so a tab switch counts for nothing. On a phone or tablet, whose browsers often skip pagehide, whichever of `run_hidden` (`via: 'hidden'`) or pagehide came first counts; a player who only switched away still ends that run later, and that end carries `returned: true`. `tutorial_step` and `first_input` carry `wall_sec` too, `first_input` also `load_sec`.
- **Build stamp**: `scripts/buildId.mjs` builds the id, `version+commit` (for example `0.0.1+61b33eb`, with `-dirty` when tracked files had uncommitted changes). Vite injects it as `__PS_BUILD__`; every event and beacon carries it, so the report can tell releases apart.
- **Collect**: production builds (web and CrazyGames) send to `https://ps.gamestao.com/e` (`.env.production`), the collector on the VPS (`server/README.md`). Locally, run `npm run collector` (port 8787; it writes `telemetry/events.ndjson`) and build with `VITE_ANALYTICS_URL=http://localhost:8787/e` in `.env.production.local`. Dev and `?autoplay` send nothing.
- **Report**: `npm run report -- telemetry/events.ndjson` prints:
  - retention: D1, D2, D3, D7, D14 and D30
  - the first-session funnel, the first three battles and session length
  - the wave where runs end
  - skill pick rates and ad opt-in
  - client performance
  - with `--buckets`: new players by remote config table and bucket (players, converted, play minutes, run 2, first win, D1)
- **Remote config**: a signed table of allowed number overrides and feature flags, fetched at boot from `/c` beside `/e` (`src/remote/`, rules in `server/remoteKeys.mjs`); every event carries the player's `bucket` (0-9) and the table in effect as `cfg`. Keys and signing steps: `server/README.md`, "Remote config".

## Layout

- `src/sim/`: the pure, seeded simulation: `Battle` (`battle.ts`, with its waves, spawning, enemy ticks, bosses, shots, hits, damage, kills, the commander and targeting in their own modules), skills, the opening horde (`horde.ts`), the bot, the tutorial, chapters (`chapters.ts`), endless mode (`endless.ts`), and `meta.ts` (save, crystals, levels, stages, shop; the save's shape and migrations in `metaSchema.ts`), plus the daily challenge, daily tasks, cards and chests, runes, sweeps and the replay (`replay.ts`). All the numbers live in `balance.json`. Lazy parts: `army/` (the chapter 2-5 army) with `goals/`, `kinds2/` (the six later potions) and `live/` (pass and events).
- `src/view/`: the Pixi drawing.
  - `BattleView`: drag and merge; its layers (field, wall, enemies, shots, effects, figures, the commander) are in `battleView/`, the horde's banner and dust in `hordeFx.ts`
  - `Hud`
  - `Overlay`: skill cards and the result screen, with their parts in `overlay/`
  - `Home`: the tabs, with each tab, panel, the top bar and the nav in `home/`
  - `codex/`: the potions, enemies and achievements pages
  - `reward/`: the chest, gain, unlock, card and rune shows
  - `rig/`: the cut-out rigs of the bottles and the enemies; `army/`, `kinds2/` and `runes/` draw the lazy parts
  - `kit/`: the palette, text fitting, panels, buttons and icons every screen uses
  - `SideInfo`: the side boards
  - `Tutorial`
  - `viewport.ts`: fitting the board and the menus to the screen
- `src/game/`: what `app.ts` drives: boot, the tutorial flow, a battle's end, the result and home screens and their taps, the modes, the keys, the story beats.
- `src/audio/`: the synthesized sound effects and music (`songs/`).
- `src/analytics/`: the events, the run tracker, and the perf meter.
- `src/remote/`: fetching, checking and keeping the signed remote config table at boot; the overrides themselves go on in `src/sim/remote.ts`.
- `src/live/`, `src/shop/`, `src/social/`: the lazy pass and events screens, the web shop and its hosts, and the share image, friends and duels, each with its own words in `lang/`.
- `src/board/`, `src/save/`: the leaderboards (the platform's and ours, with the replay proof) and the save copies kept on the host and our server.
- `src/platform/`: `WebPlatform`, the Playgama (Bridge), Yandex, iOS and Android platforms, and `CrazyGamesPlatform`, which uses SDK v3 for:
  - loading and gameplay events
  - the data store
  - rewarded revive, ×2 and reroll
  - midgame ads from the second run
  - happytime on wins
- `src/i18n/`: `en.ts` is the source of truth; every other language matches its shape and loads on demand (`more.ts`). Later words live in their own folders (`potions/`, `alchemy/`, `modes/`, `cards/`, `runes/`, `story/`, `kinds2/`, `army/`, …), one file per language each; `docs/i18n.md` lists them.
- `scripts/`: the balance tools, the generated docs (`gdd/`), the guards and the release scripts.
- `server/`: the collector on the VPS and its container: events (`collector.mjs`, limits in `collectorLimits.mjs`), save copies, leaderboards and replay proofs, remote config and events tables, friends and duels, IAP, nightly backups to R2 and the restore drill (`server/README.md`).
- `android/`, `ios/`: the Capacitor shells of the app (`docs/android.md`, `docs/ios.md`).
- `store/`: the store texts in 15 languages (`store/README.md`).
- `public/`: the game's images. `art/` holds their sources and prompts, and `tools/` the Python scripts that cut and flatten them.

## Design docs

The notes are in Chinese. `docs/INDEX.md` lists them all, marks each as evergreen, a dated snapshot or superseded, and gives the reading order: `docs/INDEX.md` → this README → `docs/design.md` → `docs/STATUS.md`.

- `docs/`: the evergreen specs: the game design (`design.md`, numbers generated), what is done and live (`STATUS.md`), events and metrics (`events.md`), release checklists (`release.md`), art and UI (`style.md`, `art-plan.md`), onboarding, spells, audio, devices, languages, store texts, iOS, performance. The plan for the open work is `plan-2026-12b.md`; `plan-2026-12.md` is the first round's record.
- `ref/design/`: dated reports (live data, balance passes, audits, platform research). Read them for why something is the way it is; what holds now is in `docs/`.
- `ref/mutation-sim.md`: the mutation-testing trial of `src/sim` (in English).

## Deploying

`.github/workflows/ci.yml` runs `npm run check` on every push and pull request. A green push to `main` then deploys the telemetry collector to the VPS, https://ps.gamestao.com (`server/README.md`), and after it the web build to https://p.gamestao.com (Cloudflare, `wrangler/web.jsonc`). A push that leaves the collector unchanged restarts nothing. Each deploy runs only when its repo Variable (`SERVER_DEPLOY_ENABLED`, `WEB_DEPLOY_ENABLED`) is `true`; the secrets it needs are listed at the top of `ci.yml`. CI also keeps the CrazyGames zip as a run artifact.

## Releasing

One checklist per platform (Playgama, CrazyGames, Yandex, iOS, plus the web and the zips) is in `docs/release.md`. CI keeps the CrazyGames zip as a run artifact.
