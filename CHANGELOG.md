# Changelog

What each platform runs, and what changed between the builds players got. Newest first.

## How a release is named

- **Version.** `package.json`'s version is the release's name, starting at 1.0.0 (2026-12-08). Everything
  before that shipped as 0.0.1, so a 0.0.1 build is told apart only by its commit. Bump it before a platform
  upload: MINOR when the upload brings something new to play or see, PATCH for fixes only, MAJOR when a save
  can no longer go back to an older build. Several platforms can share one version.
- **Build id.** Every build bakes in `<version>+<commit>` (`-dirty` with uncommitted tracked changes,
  scripts/buildId.mjs). Every telemetry event carries it as `build`, and the web page beacons it as `b=`.
  Upload only clean builds.
- **Tags.** Each platform upload gets an annotated tag on the commit it was built from:
  `playgama-v<version>`, `cg-v<version>`, `yandex-v<version>`, and for iOS `ios-v<version>`. Pushing an
  `ios-v*` tag *starts* a TestFlight build (release-ios.yml), so an iOS tag is pushed only when that build
  is wanted. The web needs no tag: CI deploys every push to main (ci.yml) and the page names its build.
  The 0.0.1 tags below are named `<platform>-v0.0.1+<commit>`. They were made locally on 2026-12-08 and
  are not pushed. No `ios-v` tag was made for the old TestFlight builds, because pushing one would start
  a new build of that commit.
- **Source maps.** Every build writes hidden maps (no `sourceMappingURL` in the chunks) and moves them out
  of the dist into `maps/<build id>/<target>/` (scripts/sourceMaps.mjs), so no upload carries them.
  `maps/` is not in git: **keep the folder of every build that went to a portal** (it was built on this
  machine). CI keeps its own builds' maps as artifacts `maps-<build id>` (the `check` builds),
  `maps-<build id>-web` (the Cloudflare deploy) and `maps-<build id>-ios-<bundle version>` (each TestFlight
  build and hot update; its target folder is `ios-<bundle version>`), for 90 days.
  An `anomaly` event's `build` and `src` go back to a source line with
  `node scripts/symbolicate.mjs <build> <src>`, which fetches CI's targets when `maps/<build id>/` is missing
  or has no map for that chunk, for example
  `node scripts/symbolicate.mjs 1.0.0+abc1234 index-DxEFrbT0.js:412:10422`.
- **Main chunk budget.** Every build fails when the entry chunk is over 318 KB gzipped
  (scripts/bundleBudget.mjs). S02 set it at 310 KB; the owner raised it to 316 KB on 2026-12-08 (43c851b: S09's particle
  atlas and ground detail, S11's story) and to 318 KB the same day (9570b77: S13's proof hooks on top of S10 and S15).
  docs/perf.md says what the bytes bought. Raise it only on purpose, with a line there. The 1.0.0 sizes are in the 1.0.0 section below,
the sizes after round two (T02 took about 10.4 KB off every build) under 1.0.1.

## Live now (2026-12-15)

| Platform | Live commit | Build | Since | Source |
| --- | --- | --- | --- | --- |
| Web, p.gamestao.com | 757bb1a | 1.0.1+757bb1a | 2026-12-15 | the build id in the live JS; CI run 49500671852 deploy-web |
| Server, ps.gamestao.com | 757bb1a | — | 2026-12-15 | hand files installed by hand (2026-12-13, unchanged since), modules by CI run 49500671852; the hand files' hashes on the box checked against the repo before the push |
| Playgama catalog | c3a1e96 | 1.0.1+c3a1e96 | 2026-12-15 12:20 UTC | Playgama console (`get_publications`), release of archive `potion-siege-1.0.1-c3a1e96`; before that 757bb1a from 09:05 UTC |
| Playgama sandbox | c5f65df | 0.0.1+c5f65df | 2026-10-28 | Playgama console (`get_publications`) |
| CrazyGames | none: the Basic Launch was rejected on 2026-11-05. Which build was in review, e5dd0e2 or b2c38b7, was not written down at the time | — | — | ref/store/crazygames/SUBMIT.md, telemetry |
| Yandex Games | none: no upload on record up to 2026-12-11 | — | — | ref/design/platforms-2026-12.md lists the upload as the owner's step |
| iOS | not on the App Store; TestFlight 1.0 (18) | 0.0.1+828c7ed | 2026-10-22 | docs/ios.md |
| Android | none: debug builds only, no Play account | — | — | docs/android.md |

## Unreleased

Nothing for players. Behind the scenes, CI on the GitHub runner (T09, branch `claude/t09-ci-runner-bc87c3`):

- `nightly-browser.yml` runs on the runner. The runner compares against its own 20 baselines in `visual/win32-ci/`
  (17 match the owner's `visual/win32/` exactly; the three Thai scenes differ only in anti-aliasing). It can be
  run by hand on any branch, with `-f update=true` to take new baselines (84364b3, 5d971dc).
- The measuring scripts wait for Chrome's own "DevTools listening" line instead of a 10 s poll. A cold runner had
  outlasted the poll (c4b5d0b).
- `check` stops after 30 minutes. `deployScript.test.ts` runs in a `deploy-script` job of its own, which does not
  hold up a deploy. The deploy jobs still need `check` and `smoke` as before (20385c3).
- `npm run smoke` plays the Android build too, with a fake bridge whose save mirror must hold what the page
  stored. CI builds `dist-android` for it (3652ce5, 20385c3).
- Two tests that timed out under load now wait on the work itself: `collectorSocial` waits on the proof desk
  going idle, `settingsPanel` on the language pick's promise (d7d6e12).
- No `ota-android` workflow yet. docs/android.md section 5 says why and what it needs first (c59f660).

After T09, 2026-12-14:

- The nightly coverage run is green again: `restore.mjs` closes a snapshot it refused, so no stray zlib error
  fails vitest (077373a, 47c29e8).
- Dependabot bumps merged: the GitHub actions (including setup-node 7.2.0) and the dev-dependency group
  (vitest and coverage-v8 4.1.12, playwright-core 1.66.0, typescript-eslint 8.75.0). Major versions we do not
  take (typescript 7 and others) were closed with "ignore this major version".
- `src/sim/metaSchema.ts` is on no import cycle any more (`climb.ts`, `baseSetup.ts`). Vitest's module runner
  handed a module on a cycle half built to a second import chain, so `meta.ts` could throw "Cannot access
  'SAVE_VERSION' before initialization" at random. `src/sim/saveCycle.test.ts` holds it (e1e41ce).

Release prerequisites, 2026-12-15:

- All 30 sound effects are files now, cut from Kenney's CC0 packs by `tools/game_sfx.sh` (sources and clip list in
  `ref/design/sound-list.md`, a listening page in `ref/design/sfx-listen.html`).
- The seven music loops are files too: CC0 tracks from OpenGameArt (MintoDog, Cleyton Kauffman, Emma_MA, Bobjt),
  48 kbps, 3.4 MB in all (`public/music/`, sources in `ref/design/sound-list.md`). Every sound now has a file, so
  on Playgama nothing is synthesized any more (rule 3.3.2).
- Terms and imprint are filled: address, phone, the platform as seller on Playgama and Yandex, in force from
  15 December 2026. No business name, VAT ID or trade register, so those lines are gone. No `[FILL: …]` is left.
- The remote-table public key is set (`src/remote/publicKey.ts`); the private key is kept outside the repo.
- A purchase record goes with its save copy: the hourly `purchases` chore deletes it once the copy is pruned
  (14 months after its last change). Privacy policy §6 says so.
- The six Playgama in-app products exist in the console, at the S21 dollar prices.

## 1.0.1 — packaged 2026-12-13; Playgama catalog 2026-12-15

**Playgama, 2026-12-15.** Rebuilt on 757bb1a after the sound files, the music and the legal pages (build
`1.0.1+757bb1a`, local tag `playgama-v1.0.1` moved there, maps under `maps/1.0.1+757bb1a/`). Uploaded as
`potion-siege-1.0.1-757bb1a` (build check PASSED, Bridge 2.5.3) and sent to the catalog the same day without
waiting the week of release.md step 3 (owner's call). Note to players: real music and new sound effects, the story
of Merrick and the Gear King, six new potions, new clockwork enemies, runes, chests of potion cards, speed up to x3,
progress carries over. The Yandex, CrazyGames and iOS packages are still the 0fcc5cc ones below.

**Playgama, 2026-12-15, second update.** Rebuilt on c3a1e96 (build `1.0.1+c3a1e96`, local tag `playgama-v1.0.1`
moved there, maps under `maps/1.0.1+c3a1e96/`) for d56c0e0: the music loops wait for the first tap, 1401 KB to 648 KB
before it. Uploaded as `potion-siege-1.0.1-c3a1e96` (build check PASSED, Bridge 2.5.3) and sent to the catalog at
12:20 UTC with the new covers and landscape screenshots. Note to players: faster start, the music loads after the
first tap; new covers and screenshots. The new trailer waits for a console submit by the owner.

Round two (docs/plan-2026-12b.md): T01 to T06, then T08 (legal pages, packaged remote table), T07 (unlock
pacing) and T10 (kill switches, release rehearsal), all on local main after the 1.0.0 tags at 23f2d7f.
Packaged by T10 from a clean tree; local tags `playgama-v1.0.1`, `cg-v1.0.1`, `yandex-v1.0.1`, `ios-v1.0.1`
(not pushed: pushing `ios-v*` starts a TestFlight build), all on 0fcc5cc, build `1.0.1+0fcc5cc`. The zips are
kept in the main checkout under `ref/release/1.0.1/` (not in git), the hidden source maps under `maps/1.0.1+0fcc5cc/`. Nothing pushed or uploaded; the release order is
docs/release.md section 10. Android's `versionName` is 1.0.1, `versionCode` 2; iOS's native
`MARKETING_VERSION` stays 1.0 until it is set in Xcode.

- A lazy chunk that fails to load is tried again after 2, 4, 8, 16 and 30 s, and the player sees a note in
  their language while it is missing (T02, 7a6a5d6).
- The result screen and the reward shows load as their own chunks, with a plain result board while the
  full one is on its way. The main chunk is about 10.4 KB smaller on every build (T02).
- The share, friends and duel panels look like the game's own panels; friends' names are written in 13
  languages; the Chinese texts say 晶石 for crystals everywhere (T03, a4d7634).
- The shop shows the odds of each chest (T03).
- Chapter 4's black iron is a lighter gunmetal, so its enemies no longer read as black shapes on the stone road (T03).
- Behind the scenes:
  - Proofs only count with a remote table the server itself served.
  - At most 10 proofs wait per source address, and each check gets 10 s and 48 MB.
  - An hourly timer on the server retries held proofs and does the prunes.
  - Playgama purchases take their order id from the check reply.
  - Telemetry accepts `yandex` (T01, 351558b).
- `battle.ts` and `BattleView.ts` are split well under 500 lines; card data is migrated by save version; real
  version 1 and 2 saves are kept as test fixtures and run through the whole migration chain (T05, 571ec6c).
- A `chest_open` event and a "System reach" table in `npm run report`: how many players past stage 5 used
  each new system (T04, 5f8282a; docs/events.md 6.4).
- Docs aligned with the code: README, STATUS, INDEX, the event routes as a generated table, the glossary,
  the server's hand-install hashes in docs/release.md section 7 (T06).
- The privacy page's section 6 covers the web purchases on Playgama and Yandex (what the server keeps of an
  order, refunds); new terms and imprint pages are linked from it and from the settings panel, as a link where
  the host allows one and as the address in text where it does not (T08, ac790ab).
- Playgama and Yandex read the signed remote table from the package instead of asking `/c`
  (`src/remote/bundled.json`, `null` for now; rebuild steps in server/README.md) (T08, e2e235b).
- Open before release (T08): the 22 `[FILL: …]` blanks in the three pages, and `server/iap.mjs` keeps every
  order record until it prunes by the retention period filled in the privacy page's section 6. Main chunk
  +398 to +531 B gzip over 571ec6c (measured on T08's own base).
- New things no longer pile up after stage 5: the brewing rack opens after stage 4 (was 3), the auto-merge
  switch after 6 (was 5), the season pass and timed events after 7 (was 5), the starter pack after 8 (was 5).
  The daily challenge stays at 3, poison at 5. The schedule is a generated table in docs/design.md section 17
  (T07, 0e6e584). The economy model moves casual stage 50 from day 24 to day 25, the other profiles not at
  all; the main chunk is the same to 0.1 KB.
- Kill switches: timed events, web purchases and the social features (friends, duels, share strip) can each
  be turned off on their own, by the signed remote table (`flags.events`, `flags.iap`, `flags.social` set to
  false) or for good in one build (`PS_OFF=events,iap,social`). Events still pay out what a player holds at
  their close; paid orders still settle at launch; iOS's StoreKit ad-free card is not under `iap`
  (`src/sim/killSwitch.ts`, docs/release.md section 9; T10, 1ff9629). The server's `remoteKeys.mjs` learns
  the three flags, so its hand-install hash changes (docs/release.md section 7).
- Docs: 晶石 for the currency in the docs, legal pages and generated blocks; event tables are written with
  `minCleared` 7 or more since timed events open after stage 7 (T10, 109fa1b).
- docs/perf.md: framecost on a quiet machine, the numbers S08 and S18 left open (T10).

Checked on 2026-12-13 (T10, on the 1.0.1 commit):

| Check | Result |
| --- | --- |
| `npm run check` | typecheck, lint, file length, line width, gdd, the quick guard and all five builds pass; 4099 of 4099 unit tests in 467 files, no time-outs |
| Main chunk, gzip (budget 318 KB) | CrazyGames 296.8 · Yandex 297.7 · Playgama 298.6 · iOS 304.2 · Android 308.0 KB. The kill switches add 35 to 65 bytes per build over f7550dd (CrazyGames 297393 → 297428 B, Playgama 299106 → 299142, Yandex 298260 → 298317, iOS 304644 → 304691, Android 308374 → 308439). 1.0.0 at 23f2d7f: 306.6 · 307.5 · 308.4 · 314.0 · 317.9 |
| `npm run visual` | 20 of 20 scenes as the baselines, on 0fcc5cc; none re-made |
| `npm run smoke` | 5 of 5 (web, CrazyGames, iOS, Playgama, Yandex), each run alone on the packages built from 0fcc5cc; every one fighting from 0.7 s at the latest, about 30 s each |
| `npm run framecost` | horde opener 8.8 ms script per frame on a quiet run; endless wave 20, 29 to 30 ms (docs/perf.md, "1.0.1 on a quiet machine") |

## 1.0.0 — packaged 2026-12-11, not uploaded yet

The version the next platform upload carries. Packages built and tagged locally (not pushed) in S23:
`playgama-v1.0.0`, `cg-v1.0.0`, `yandex-v1.0.0`, `ios-v1.0.0`; build `1.0.0+<commit>` as the tags name it.
On 2026-12-12 the owner had the tags moved from 1a6e91a to 23f2d7f (after the Playgama rule changes, which
change every build: Esc on all of them). All four packages were built again there: build 1.0.0+23f2d7f, clean,
zips `potion-siege-playgama.zip`, `potion-siege-yandex.zip`, `potion-siege-crazygames.zip` (main chunk gzip as
vite prints it: Playgama 309.5, CrazyGames 307.6, Yandex 308.6, iOS 315.0 kB).
Since da29a68, the Playgama build (all of it reached the catalog with 1.0.1+757bb1a):

- Visual polish: rigs and bar trims cost fewer sprites on a crowded field, fainter road marks, slower neck
  marks.
- Screens: the potions tab shows only the next milestone, locked slots are dark, contrast is raised on
  every screen, and German texts fit their panels.
- The recommended (推荐) tag and the guide hands pick the same potion, and the commander hint sits on the
  walnut plate.
- Store texts describe the casts as they are, in 15 languages.
- The guide bubble docks beside the nav instead of covering cards or the wizard; the leaderboard says why
  when offline and has a retry button; a failed boot shows a localized screen with retry; the workshop
  shows the lab as a locked card until stage 50.
- Releases: hidden source maps kept per build, `scripts/symbolicate.mjs`, the main chunk's gzip budget,
  Dependabot, and `npm audit` in CI. Most of this is already on the web as 0.0.1+89daf9f.
- Sound: seven music loops that fade between scenes, sounds for the new potions and for rewards, and
  separate music and effects volumes. On Playgama the sound files load after `game_ready`.
- Rewards are shown: chests open, gains count up, and a new potion gets its own reveal.
- The field reads better: enemies have an outline, the ground has detail, and critical hits show gold numbers.
- Every hero card has a painted icon, and every star level has its own crowned bottle.
- Story: the alchemist Merrick opens after the first battle, each chapter gets a title card, and bosses
  taunt.
- Speed ×1/×2/×3, auto-merge after stage 5, three-star sweeps, desktop keys, colourblind marks and large
  text, all in a "Play and access" panel.
- Six new potions: tide, stone and umbra by stage; amber, comet and charm by tower floor or in the shop.
- New enemies (mole, shield, mortar, egg and mites) and stages with goals: hold, escort or break the beacon.
- Potion cards and chests: a level needs crystals and that potion's cards. Runes in three slots, from
  challenges and the tower.
- A 28-day season pass with limited-time events, and a paid shop on Playgama and Yandex (no ads, a
  starter pack, three crystal packs, the paid track). The Playgama Bridge config lists the six products.
- A share picture, friend codes and duels against a friend's replay.
- On Playgama, saves stay in Bridge only (rule 3.2.1).
- Playgama rules, 2026-12-12 (after the tags, see below): play statistics go to Bridge only, while save
  copies, scores, proofs and purchases still go to our server; the weekly board and friends and duels are
  hidden; the language comes from Bridge alone, English when it gives none; links to other sites show only
  when Bridge allows them; the key list shows when Bridge says desktop. On every platform Esc does nothing
  now: P closes the pause, Space skips a reward show.
- Behind the scenes: one screen state machine, endless and weekly scores in the top 50 need a replay
  proof, a remote table can tune numbers once its key is set, nightly backups to R2, and an Android shell
  (debug builds). The save format is now version 5; an older build cannot read it.

Checked on 2026-12-11 (S23), on a machine busy with other projects:

| Check | Result |
| --- | --- |
| `npm run check` | typecheck, lint, file length, line width, gdd, the quick guard and all five builds pass; 3995 of 3998 unit tests pass in the full run, the other 3 (`battleTips`, `collectorSocial`) time out under load and pass when run alone |
| Main chunk, gzip (budget 318 KB) | web 304.4 · CrazyGames 306.4 · Yandex 307.3 · Playgama 308.2 · iOS 313.8 · Android 317.7 KB |
| Guards and number suites | `check:balance`, `check:balance:slow`, lazy, early, bosses, stars, endless, chapters, goals, sweep, targeting, spells, gaps, onboard, combos, runes, economy and balance pass; `replays` needs `telemetry/replays`, which exists only in the main checkout; `late` was stopped after 90 minutes without output |
| `npm run visual` | 20/20 scenes as the baselines |
| `npm run smoke` | web, CrazyGames, Playgama, Yandex and iOS each fight cleanly when run alone; five at once stalled the canvas on the busy machine |
| `npm run mutate` | not run to the end: about 5 hours of 2456 mutants on the busy machine; the last full run scored about 89.8% on `src/sim` |

After the Playgama rule changes (2026-12-12): typecheck, lint, file length, line width and gdd pass; 4006 of
4006 unit tests; main chunk web 304.6 · CrazyGames 306.6 · Yandex 307.5 · Playgama 308.4 · iOS 314.0 ·
Android 317.9 KB; `npm run visual` 20/20 as the baselines; `npm run smoke` clean on each of the five builds, run
one at a time.

## 0.0.1 builds that went out

Commits are short hashes. "Playgama" means the catalog (playgama.com/game/potion-siege) unless the line
says sandbox. Catalog builds are confirmed by our collector, which only the catalog build sends to (the
sandbox's is off), and the dates are the first `playgama` event of each build.

### da29a68 — Playgama, 2026-12-03 · tag `playgama-v0.0.1+da29a68`

- The first four stages are 6 to 9 waves long, so the first boss comes sooner (stage 1: 233 s → 152 s).
- Every potion bottle and every clockwork enemy moves as a cutout rig. The nine bottles each have a
  temperament: they sway, hop and pull faces. The steam tank's wheels turn, its stacks puff steam and each
  shot kicks the turret back.

### a1e03c9 — Playgama, 2026-11-05 · tag `playgama-v0.0.1+a1e03c9`

- Codex potions in two columns on a wide page, a hammer for the workshop, settings last in the top bar.

### 31dc963 — Playgama, 2026-11-05 · tag `playgama-v0.0.1+31dc963`

- Potion reactions: two potions on one enemy set each other off.
- The long-term layer: lab, rack, rebrew, talents, tower catalysts and the weekly tower.
- New potions by chapter: light at stage 20, quicksilver at 30, vine at 40. An older save gets the potions
  it has already earned, at first-clear level.

### e5dd0e2 — CrazyGames Basic Launch submission, 2026-11-04 · tag `cg-v0.0.1+e5dd0e2`

- The zip in ref/store/crazygames/ (its page names 0.0.1+e5dd0e2). Rejected on 2026-11-05 for "quality".
  b2c38b7 (the privacy policy names its address where the host allows no link out) also ran on CrazyGames
  from 2026-11-04 08:40 to 2026-11-05 10:30 UTC. 未知 (unknown) whether that was a second upload or a local
  `dev:crazygames` run, so it has no tag.

### fc26014 — Playgama, 2026-11-03 · tag `playgama-v0.0.1+fc26014`

- The commander's spells are aimed by hand: drag or tap where they land (bomb, frost, acid).
- An onboarding guide through the first battles, and a hand that follows today's challenge into its panel.
- Leaderboards, on the platform's boards and on our own.
- The rest of the art loads after the first frame, so the game starts faster.

### 3cfcacd — Playgama, 2026-10-31 · tag `playgama-v0.0.1+3cfcacd`

- Save copies live in Bridge's store, not localStorage. An empty save, for example after signing in or out,
  comes back from the furthest copy found for the account.

### 851e0fd — Playgama, 2026-10-31 · tag `playgama-v0.0.1+851e0fd`

- New players: idle hands show the next move (fuse, else Upgrade, else Summon) and point at the recommended
  skill card.
- First battle: the tutorial no longer covers the potions just summoned, and two free Summons come between
  the first fusion and the first Upgrade.
- Wide screens: large gold amounts fit beside Upgrade. Switching to another tab no longer counts as leaving
  the battle.

### ca9483f — Playgama, 2026-10-29 · tag `playgama-v0.0.1+ca9483f`

- New covers. A 1.5× speed button on stages already won.
- Wide screens: a boss on the top lane keeps its HP bar on screen.
- No more start-up failure in browsers that block storage or BroadcastChannel.

### c5f65df — Playgama catalog from 2026-10-28 (and the sandbox since) · tag `playgama-v0.0.1+c5f65df`

- The platform's pause stops a battle under the game's own pause panel.
- The Playgama port itself (Bridge init, saves, ads, pause and mute, Bridge telemetry) and wide screens
  turned on their side (land battle, enemies in profile).

### Earlier sandbox and TestFlight builds (no tag)

- Playgama sandbox: 183a0a1 on 2026-10-26 (first upload: phones portrait only, wide screens upright) and
  6ef34d7 on 2026-10-27.
- iOS TestFlight: 1.0 (18) from 828c7ed on 2026-10-22 (WebP art, CG boot in parallel, pooled enemy
  marks). Before it, 1.0 (13) from 9cd15d9 on 2026-10-19 (own AdMob id, ads off).
