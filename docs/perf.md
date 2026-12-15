# Load and frame cost: before / after 4c3fb03

Measured 2026-10-22 on one Windows laptop (Intel Arc, headless Chrome). Before is main at d0fc2e0;
after is 4c3fb03 (WebP art, CrazyGames boot in parallel, pooled enemy shadows and bars, antialias
off at resolution 2 and up). Every other setting was the same for both builds.

## CrazyGames boot

`CG_SDK_MS=<ms> npm run firstframe -- <cg dist> 7` on a `vite build --config
vite.crazygames.config.js` build. The portal is blocked and a fake SDK stands in for it, its
init settling after 300 or 1000 ms. Fast 3G, 4x CPU, 390x844@3, median of 7 runs.

| SDK init | before (PNG, serial boot) | WebP, serial boot | after (WebP, parallel boot) |
|---|---|---|---|
| 300 ms | 6.78 s, 764 kB | 5.18 s, 402 kB | 5.25 s, 402–456 kB |
| 1000 ms | 7.46 s, 764 kB | 5.82 s, 402 kB | 5.51 s, 402–659 kB |

The middle column is the after tree with the old serial `main.crazygames.ts`. It shows each change
on its own:

- **WebP** saves about 1.6 s at either SDK delay.
- **The parallel boot** saves 0.31 s at 1000 ms. At 300 ms it saves nothing: +0.07 s, within
  noise.

The parallel boot has a cost. While the SDK is still starting, the first battle's art finishes and
the later art starts loading, so it takes bandwidth from the boot. Some runs had 20–33 requests
and up to 659 kB in flight before the first frame; one cold run took 8.91 s.

## Rest of the art after the first frame (84aaaf8)

Measured 2026-10-31 with `npm run firstframe -- dist 5` on a web build
(`VITE_ANALYTICS_URL= npx vite build`), with Fast 3G, 4x CPU and the median of 5 runs. Two changes
went in together:

- `loadArt()` waits for the FIRST tier only. `restOfArt()` loads SOON, then LATER, from the
  first frame on, and `game.artIn()` rebuilds the screens once they are in.
- scripts/pixiPreload.mjs adds modulepreload links for the renderer chunks that Pixi otherwise
  imports only during `Application.init`, which costs one more round trip. Every build gets
  these links.

| | first frame |
|---|---|
| before (7f19edb) | 5.09 s |
| after | 4.83 s |

About 420 kB still crosses the wire before the first frame, so what is left is bandwidth. Two
other approaches were tried and dropped:

- **Splitting the main chunk.** It is all code the first frame runs: about 357 kB of game and
  290 kB of Pixi, before gzip. A Pixi vendor chunk fails because the app imports Pixi through
  `pixi.js` barrels: the chunk either pulls in every renderer or comes out empty. The build's
  size warning is raised to `CHUNK_WARN_KB` instead.
- **Preload links for images.** Pixi fetches textures in a worker, so it cannot reuse the
  page's preloaded images.

**Budget.** Every `vite*.config.js` build fails when the main chunk is over 318 KB gzipped
(level 9, KB of 1000 bytes; `MAIN_GZIP_BUDGET_KB` in scripts/bundleBudget.mjs, 305.4 KB on the
iOS build on 2026-12-08). `PS_GZIP_BUDGET_KB` lowers it for one build (a larger value is ignored). A
`--minify false` build (the dev build `npm run framecost` measures, about 467 KB) only gets a
warning. Raise the budget in that file, in a commit that says why.

- 2026-12-08, 316 → 318 KB (owner's call): S10's sweep hooks and S15's Android fixes put the
  Android chunk at 315.9 KB; S13's leaderboard proofs, with all their logic in the lazy `proofSend`
  chunk, left about 190 B of hooks in main (the proof call at the end of a run, board forwarding,
  the startup send of proofs a closed tab left), which made it 316.1 KB.
- 2026-12-08, 310 → 316 KB (owner's call): S09's `ParticleContainer` with the particle atlas and
  ground detail took about 7.4 KB, S11's story about 1.5 KB, S06/S07's audio and reward shows the
  rest, which put the iOS chunk at 313.5 KB. S06 then moved the song and sfx recipes out (back to
  305.4 KB); 316 keeps room for S08's card icons.

On 2026-12-12 T02 took about 10.4 KB off the main chunk of every build without touching the budget
(Android 317.9 → 307.4 KB). The result screen (`src/view/overlay/endBoard.ts`, about 9.5 KB) and the reward
shows (`src/view/reward/claimShows.ts`, about 2.1 KB) load as their own chunks, and the guide drawing moved
into the home chunk. `src/game/prefetch.ts` fetches them after the first battle frame. Until they arrive,
`src/view/overlay/bareEnd.ts` shows a plain result board. `src/core/lazyChunk.ts` retries a failed chunk
after 2/4/8/16/30 s. The first frame did not change, within the noise.

## Battle frame cost

`npm run framecost -- <dev dist> horde|endless 10` on a dev build of each commit. Autoplay
battle at `?quality=high` (resolution held at 3), 4x CPU, 390x844@3, Math.random seeded alike,
10 s window. Median shown.

- "Rebuild" is the inclusive time of Pixi's `updateGpuContext`, as a share of busy script time.
- "Shapes rebuilt" counts the instructions of the Graphics contexts that were dirty when the
  renderer rebuilt them.

### Horde opener (stage 1, wave 1), 3 runs each

| | before | after |
|---|---|---|
| enemies on the road (mean / max) | 14 / 26 | 14 / 26 |
| script ms per frame | 7.76 | 6.24 (−20%) |
| Graphics rebuild share | 41.7% | 35.8% |
| Graphics rebuild ms per frame | 3.24 | 2.25 (−31%) |
| buildLine share | 15.0% | 11.0% |
| contexts rebuilt per frame | 12.6 | 12.6 |
| shapes rebuilt per frame | 155 | 118 (−24%) |
| frame interval median / p95 | 16.7 / 16.8 ms | 16.7 / 16.8 ms |

### Endless wave 20

To get here, the wall is kept full from the page in both builds, because autoplay on a fresh save
falls around wave 4. The run is fast-forwarded at speed 25 and drops to 1x on the first frame of
wave 20.

That fast-forward is not fully repeatable. Across the runs, 122, 188 or 265 enemies were on the
road, so only runs that matched are compared below: 122 enemies in both builds, 3 runs before and
2 after.

| | before | after |
|---|---|---|
| enemies on the road (mean / max) | 122 / 123–126 | 122 / 125 |
| script ms per frame | 25.3 (24.0–27.8) | 22.4–23.2 (−10%) |
| Graphics rebuild share | 46% | 40% |
| Graphics rebuild ms per frame | 11.7 | 8.9–9.3 (−22%) |
| shapes rebuilt per frame | 743–772 | 376 (−50%) |
| frame interval median / p95 | 33.3 / 33–50 ms (30 fps) | 16.7 / 33.4 ms (60 fps) |

The after build with 265 enemies still came in under the before build with 122: 19.8–23.5 ms
script per frame, 6.8–7.7 ms rebuild and 330 shapes.

Late waves are still over the 16.7 ms budget at 4x CPU. The rest of the rebuild comes from the
Graphics redrawn every frame:
- `fx.mid`: hit flashes and the circles of effects.
- `world`: elite rings, beams and boss parts.
- `grid`.
- the potion figures.
- `heroOver`.

During the horde these account for 32, 18, 15, about 10 each, and 7 shapes per frame. The wall and
the field ground are drawn once.

### Kill coins and streak counter (73e79f2)

`view/battleView/killFx.ts` redraws the coins in flight (48 at most) and the ⚙×N streak gear every
frame. Horde, 10 s, 3 runs each, builds alternated, 86bf404 vs d3bbaa5:

| horde | before | after |
|---|---|---|
| script per frame (median of 3) | 8.44 ms (7.84–10.63) | 9.54 ms (8.68–10.21) |
| contexts / shapes rebuilt per frame | 12.8 / 130 | 14.6 / 140 |
| interval median / p95 | 16.7 / 16.8 ms | 16.7 / 16.8 ms |

So about 1 ms of script and 10 shapes a frame, with no frames lost. Chapter 1's waves 2–10 now send
twice the crowd at half the hit points each (`waves.firstCrowd`). `horde` and `endless` (wave 20)
don't cover those waves, so they are not measured here.

## GPU texture memory: texture GC, TexturePool and context loss

Three fixes from another Pixi 8 game (standing 00b54ee, 64ac1bc, df4e646), checked against this
one. Measured with `npm run memruns` (430×932 at 2x, headless Chrome), which now also prints GPU
texture MB by kind (`artMB` loaded art, `textMB` live text, `scratchMB` sources with nothing behind
them: text textures given back to Pixi's TexturePool) and `reup`, how many art uploads were
repeats. `PORT` and `CDP_PORT` move memruns, framecost and contextloss off their default ports.

**1. Texture GC off on loaded art: applies, ported.** Pixi's GC unloads an image source that no
frame drew for 60 s; the next frame that draws it uploads it again, mid-battle. `art.ts` now sets
`autoGarbageCollect = false` on every texture it loads (first, soon, later art and fields). All of
it is held for the session already and nothing in the game frees art by hand, so there was nothing
to free instead.

| memruns | before | after |
|---|---|---|
| 12 runs at speed 8: art re-uploads | 3 (enemy_flyer, enemy_winder ×2) | 0 |
| 5 runs at speed 2 (≈130 s each): art re-uploads | 4 / 10 / 12 / 16 / 22 after runs 1–5 | 0 |
| what went up again at speed 2 | potion arcane, lightning, fire, ice_ult ×4, poison, wind_ult ×3 | – |

`artMB` stays at 13.5–14.5 MB in both.

**2. TexturePool cleared at battle start: applies, through Text, not filters.** The game uses no
filters or render targets, but every Pixi Text texture comes from the same TexturePool, and a text
destroyed with its screen gives its texture back to the pool, which keeps it on the GPU for good.
`newBattle` now clears the pool once the menu or result screen is torn down.

| | before | after |
|---|---|---|
| 12 runs at speed 8: GPU textures after a run | 48 at start → 118–143 | 39 → 61–65 (stage), 87–89 (endless) |
| scratchMB after a run | 15.5–19 (stage), 10.5–11 (endless) | 0–0.5 |
| 5 runs at speed 2: GPU textures / scratchMB | 93–125 / 15–19.5 | 45–46 (72 endless) / 0–0.5 |
| mid-battle at speed 1, 25 s in (2 runs): GPU textures / scratchMB | 92, 98 / 15.5, 17 | 39, 40 / 0, 2 |

JS heap after a run (14.4–22.7 MB before, 15.3–22 after) and allocation in a battle (135.6 vs
131.9 MB/s at speed 8; 104.7 vs 147.2 at speed 2, which is noise between runs) do not move.

**3. Redraw baked render textures on context restore: does not apply.** The game bakes nothing
into render textures (no `generateTexture`, no `RenderTexture`), Pixi 8.22 regenerates Text after a
context comes back, and the one canvas texture (the enemy mark disc) uploads again from its canvas.
`npm run contextloss` checks it: it freezes the game's tick, takes two screenshots (noise), loses
the context with `WEBGL_lose_context`, restores it and compares; same for the home screen.

| contextloss | battle | home |
|---|---|---|
| noise between two frames | 0% | 0% |
| while lost (shows the test can tell) | 97.9% off, mean 161.8 | 97.7% off |
| after restore | 0%, mean 0 | 0% |

Same result before and after fixes 1 and 2.

**Frame cost.** `npm run framecost` on the horde (10 s, wave 1, 4x CPU), builds alternated: before
11.42 / 11.55 ms script per frame (a first, cold run at 16.47 left out), after 10.85 / 9.68 (one
run did not start);
interval median 17.4 vs 17.3–17.5 ms, p95 18.1 vs 18.0–18.1. The fixes are about memory and
hitches after a minute, which a 10 s bench does not reach, so this only shows no cost.

## Load and runtime pass (2026-12-04, branch claude/perf-load-runtime-2ae6fc)

Before is 8db3f93; after is the branch head. Same laptop, headless Chrome, other sessions' builds
sometimes running alongside, so every timing below is noisy; counts (bytes, shapes, textures) are
not.

### Boot bytes

`vite build`, the JS that index.html loads (entry + modulepreload links), KB:

| | raw | gzip | brotli |
|---|---|---|---|
| before | 1033.9 | 339.7 | 286.4 |
| after | 993.6 | 326.1 | 276.7 |
| main chunk alone | 840.2 → 799.9 | 286.7 → 273.2 | 239.2 → 229.5 |

- **Home in its own chunk** (6e2e464): `homeBuild` (47.7 KB raw, 17.7 gz) is fetched after the
  first frame, or before it for a returning player whose game opens on home. −15.3 KB gz.
- **Later rig cuts in their own chunk** (21992f3): `laterData` (23.1 raw, 6.1 gz) is fetched at the
  start of `restOfArt`, before the SOON art, so no texture arrives before its cut. −5.0 KB gz.
- **Bitmap numbers** (efa3186) import BitmapFont statically: +6.6 KB gz back on the main chunk.
  Loading it lazily was not worth the extra round trip in a battle's first second.
- **`manageImports: false`, tried and dropped**: boot only −0.4 KB gz, the main chunk grew and
  `browserAll` stayed preloaded (dropping it means editing scripts/pixiPreload.mjs).
- **Portal SDK tags async** (3591bdc): Bridge and the CrazyGames SDK no longer block the entry
  module, so the first battle's art and code download alongside them. The wrappers poll for their
  global for up to SDK_ARRIVAL_MS / BRIDGE_ARRIVAL_MS (10 s), then give init its own SDK_WAIT_MS /
  BRIDGE_WAIT_MS, so a slow download does not eat into init's time; each tag's `onerror` sets
  `window.__sdkFailed`, so a blocked script is given up at once.

`npm run firstframe -- dist 3` on a web build (Fast 3G, 4x CPU), builds alternated: before 5.19 /
5.23 s, after 5.23 / 5.24 s, 477 → 463 kB over the wire by then. No change: 14 kB less is under
the noise on Fast 3G. The async SDK tags are not measured here: firstframe blocks the portals,
so a blocked tag fails at once in both builds; their gain is the SDK download time on a real portal page.

### Memory: looks, fields and fonts

- **Endless band looks were leaked** (55d0c7c): `keepOnly()` dropped a band's metal-tinted looks
  from its map but never destroyed their canvases or the rigs cut from them. They are now destroyed
  3 s after they are let go (past every wreck and pooled sprite). During a band's last wave,
  `bakeAhead()` bakes the next band's looks one per idle slot (requestIdleCallback, 2 s timeout),
  so the band change no longer bakes them all in one frame; that work moves into wave 20 itself,
  which shows up as a little more script time there in framecost.
- **Chapter fields freed** (1d06fa4): every field a player reached stayed on the GPU for the
  session (all five after an endless run). A field on no sprite is now unloaded through
  `Assets.unload`, keeping the first chapter's and the one asked for last. Trade-off: going back to
  a chapter decodes its field again (from the HTTP cache).
- **Bitmap font pages** (71dc375): `BitmapFont.install` puts every font on Pixi's 512 page, a
  1024² canvas at resolution 2, about 4 MB each for 13 glyphs. Each font now gets the smallest page
  that holds its glyphs (256 for the 40 px numbers, 512 for the 72 px streak count), and the pages
  are held from texture GC, which had dropped one unseen for a minute and uploaded it again
  mid-battle. Canvas textures in a horde: 32.5 → 19.2 MB.

`node scripts/memRuns.mjs 12 8` (430×932 at 2x), after a run:

| | before | after |
|---|---|---|
| heap MB (stage / endless) | 46–62 / 46–49 | 53–61 / 52–59 |
| GPU textures (stage / endless) | 73–96 / 117–134 | 80–102 / 112–139 |
| textMB (stage / endless) | 11–21 / 26–30 | 21–28.5 / 33–39 |
| art re-uploads after texture GC | none | none |

textMB now includes the four font pages (about 7 MB, fixed for the session) in place of one canvas
Text per number. The heap and the Sprite count are a little higher from the pooled effect sprites.
Allocation in 10 s at speed 1 swings 35–84 MB/s between runs of the same build (51 before), all
of it led by Pixi's Graphics rebuild (`buildSimpleUvs`, `buildLine`), so it is not compared.

Endless band change on a dev build (`?autoplay`, speed 25, wall held full): 4.5 s after the
second change the GPU holds the first chapter's field and the current one (bg_snow is gone), no
errors or warnings, and the home screen comes up after.

### Battle frame cost

`npm run framecost -- <dev dist> horde|endless 10`, builds alternated, 4x CPU, 390×844@3.

| horde (wave 1) | before | after |
|---|---|---|
| contexts / shapes rebuilt per frame | 16.8–17.1 / 136–146 | 13.6–14.0 / 87–96 (−35%) |
| Graphics rebuild ms per frame (quiet runs) | 3.56, 4.47 | 2.57, 3.70 |
| script ms per frame (quiet runs) | 14.0, 18.2 | 11.4, 18.0 |
| interval p95 (quiet runs) | 33.3, 50 ms | 16.8, 33.4 ms |

| endless wave 20 | before | after |
|---|---|---|
| shapes rebuilt per frame | 405–462 | 251–342 (−30%) |
| Graphics rebuild share of script | 19–25% | 17–20% |

Endless script ms is not compared: the fast-forward lands on 84–134 enemies from run to run, and
script per frame follows the count (37–113 ms in both builds).

The battle items behind these numbers:

- **Layer groups** (c48ea0c): the 31 layers sit in four named containers (ground, foes, heroes,
  overlay), in the same order.
- **Pointer out of the drawn layers** (87390d9): `interactiveChildren` off on the view and
  `eventMode 'none'` on the groups; Pixi no longer hit-tests every shape on each pointer move.
- **Still shapes redrawn only on change** (2cd2dd4): the wall's health tube, the commander's circle
  and marks, the cells' level badges, the streak gear.
- **Effect discs and squares as pooled sprites** (f14bf98, bbf0ebe): one white disc texture,
  tinted; Graphics circles where no 2D canvas can bake it.
- **Bitmap numbers** (efa3186, a3840ac, 71dc375): coin, hit, streak and wall-loss numbers lay out
  pre-drawn glyphs instead of drawing and uploading a canvas per change. Words, and CJK/Thai, stay
  canvas Text.
- **No per-frame allocation** in the cells, figures, commander and merges (cbe17ba).

Visual trade-offs: sprite discs have smooth filtered edges in place of tessellated ones; bitmap
number ink is within about 0.5 px of the canvas Text (wall loss about 1 px); kerning may differ
slightly. `numerals.ts` reads two Pixi internals (the `<name>-bitmap` cache key and the chars'
offsets) and sets `DynamicBitmapFont.defaultOptions.textureSize` around the install: recheck them
on a Pixi upgrade.

### contextloss

`npm run contextloss` after: battle noise 0%, while lost 98.4% off, after restore 0%; home noise
0%, while lost 97.4% off, after restore 0%. Same as before.

### Telemetry

`session_end` gets a `screen` prop (e2518f7): `home:<panel or tab>` while home is up, else the
heartbeat's `place` (run, results, title).

## Polish round (2026-12-04, 73c34ba..d3f4212)

Graphics that redrew the same thing every frame now keep what they last drew. In Pixi v8, `clear()`
marks a context to be built again even when it stays empty.

- **HUD on an upright board** (73c34ba): "Wave 21" stepped into "Endless Mode" on narrow phones.
  The wave now moves left out of the stage label's way, and the label narrows (to half at the
  least) when the gold leaves no room. A layout fix, not a cost.
- **Potion lids** (1a8f407): left as last drawn while the marks are the same.
- **Boss bar** (81a97ca): drawn afresh only when its boss is hit, its trail moves, or a plate or
  the alarm shows with it.
- **Kill coins** (fe73bad): their Graphics is left alone while no coin flies.
- **Enemy metal bake** (d3f4212): the colour stops are looked up without building arrays per
  pixel. The bytes are the same, 17.2 → 5.0 ms per 512×512. It matters when an endless band
  change bakes the chapter metal into the looks during battle.

`npm run framecost`, 390×844 at 3x, quality high, the two builds alternated (13b8a7c before,
d3f4212 after):

| horde opener, 3 runs | before | after |
|---|---|---|
| script ms per frame | 9.98 / 10.24 / 9.69 | 9.32 / 9.71 / 8.48 |
| Graphics rebuild ms per frame | 2.51 / 2.54 / 2.36 | 2.33 / 2.40 / 2.16 |
| contexts rebuilt per frame | 13.9–14.0 | 13.4–13.5 |
| interval median | 16.7–16.8 ms | 16.7–16.8 ms |

| endless wave 20, 2 runs | before | after |
|---|---|---|
| enemies at the time | 84 / 100 | 101 / 99 |
| contexts rebuilt per frame | 40.8 / 36.5 | 33.0 / 32.4 |
| shapes rebuilt per frame | 343 / 278 | 257 / 269 |
| Graphics rebuild ms per frame | 7.53 / 5.74 | 5.75 / 5.59 |

What was looked at and left:

- **Whole instruction rebuild each frame.** Any changed Graphics that batches makes Pixi rebuild
  its render group's instruction set (`GraphicsPipe.validateRenderable`). The world redraws every
  frame, so that happens every frame (0.5–0.8 ms in the horde). Moving the ground and the overlay
  into their own render groups measured no gain, so it was not kept.
- **Culling**: every enemy of an endless wave 20 is on screen; nothing to cull.
- **Allocations**: a sampling heap profile puts nearly all of them in Pixi's tessellation
  (`buildLine`, `triangulate`, shape-path data). App code allocates little.
- **Potion arms** redraw while wind or recoil moves them (about 69 shapes per frame in endless).
  Kept frames would mean stepping the wind and recoil, a visual trade-off, so they stay as they are.

## Field readability and particles (S09, 2026-12-08)

- **Enemy outline**: normal enemies carry a dark outline in their baked looks, so they read on
  grey stone. It is part of the bake, not a filter, so it costs nothing per frame. Elites stay brighter.
- **Ground detail**: pebbles, worn stones, scuffs and a touch per chapter (tufts, snow,
  splinters, soot, brass shavings) are baked with the road wear into the one ground texture per
  chapter (`groundDetail.ts`, `groundBake.ts`). No per-frame cost and no extra display objects.
- **Particle atlas** (`particleAtlas.ts`, `fxParticles.ts`, `fxBits.ts`): one canvas atlas of ten
  bits (spark, glint, smoke, debris: gear, brass, screw, spring, shard, ember, chip) feeds a single
  pooled `ParticleContainer` (at most 400 motes).
  Hit sparks, kill smoke and parts, embers, ice and glass shards come from it rather than from
  Graphics redrawn every frame. Without a canvas (tests) the effects fall back to the old shapes.
- **Damage numbers**: a crit shot, or a bomb hit at least 1.5 times the middle of its hits, shows
  a bigger gold number that bounces in (`floaterPop.ts`). Same BitmapText, so no new objects.

`npm run framecost`, 390×844 at 3x, quality high, the two builds alternated (main before S09,
then S09). The machine was heavily loaded that day, so the absolute numbers sit above the
2026-12-04 entry. The comparison is between the two builds run the same hour.

| horde opener, 2 runs | before | after |
|---|---|---|
| script ms per frame | 28.59 / 27.47 | 18.04 / 24.16 |
| Graphics rebuild ms per frame | 5.77 / 5.63 | 2.65 / 3.53 |
| shapes rebuilt per frame | 104–105 | 58–59 |
| contexts rebuilt per frame | 15 | 14 |
| visible objects, mean / max | 272 / 330, 271 / 329 | 271 / 335, 271 / 326 |

| endless wave 20 | before | after |
|---|---|---|
| enemies at the time | 75 / 76 / 75 / 115 | 75 / 150 / 148 |
| script ms per frame | 84.29 / 66.28 / 95.79 / 91.77 | 93.95 / 87.68 / 121.84 |
| visible objects mean (at 75 enemies) | 1059 / 1068 / 1073 | 1055 |

The autoplay pace depends on the frame rate, so the endless enemy count at wave 20 swings from
75 to 150. At the same count (75) the two builds are level within the noise. The horde is clearly
cheaper (fewer shapes rebuilt, since sparks and smoke are no longer Graphics), and the
display-object count did not rise.
## S08 star forms and card icons (2026-12-08, 79b8e38 before, S08 branch after)

What changed on the field: a 1-3★ cell draws one potion (bigger, crowned, glowing) instead of
one to three copies, plus a crown sprite and a glow ring. Skill-card icons only draw in the pick
overlay.

`npm run framecost -- <dev dist> horde|endless 10`, builds alternated. The machine was busy with
two other sessions building and testing, so the milliseconds swung by more than half between runs
of the same build (horde before: 17.9 to 50.3 ms of script per frame). They cannot settle a 10%
question. The rebuilt context and shape counts do not depend on load. Repeat the milliseconds on
a quiet machine before release.

| horde (wave 2, 23 enemies), 3 runs | before | after |
|---|---|---|
| contexts rebuilt per frame | 14.3 / 14.0 / 14.0 | 13.9 / 14.5 / 13.8 |
| shapes rebuilt per frame | 102 / 107 / 94 | 90 / 105 / 91 |
| script ms per frame (load) | 50.3 / 17.9 / 43.5 | 49.1 / 51.9 / 41.4 |
| rebuild share of script | 18.0 / 20.0 / 19.4 % | 18.4 / 18.5 / 19.6 % |

| endless wave 20, 4 + 2 runs | before | after |
|---|---|---|
| mean enemies | 102 / 101 / 99 / 139 | 100 / 73 |
| contexts rebuilt per frame | 36.0 / 36.2 / 38.5 / 28.9 | 32.3 / 28.5 |
| shapes rebuilt per frame | 328 / 346 / 337 / 277 | 322 / 254 |
| script ms per frame (load) | 125 / 163 / 119 / 112 | 156 / 138 |
| rebuild share of script | 18.0 / 16.9 / 18.4 / 13.9 % | 18.9 / 17.6 % |

Main chunk, gzip KB, measured on main 7d43ccc and on S08 merged with it:

| build | main | S08 | added |
|---|---|---|---|
| crazygames | 306.9 | 307.8 | +0.9 |
| playgama | 308.5 | 309.4 | +0.9 |
| yandex | 307.7 | 308.7 | +1.0 |
| ios | 313.5 | 314.4 | +0.9 |

The icon art and the other languages' temper lines are already in lazy chunks; the ~0.9 KB is the star-form and codex code plus the English lines. Under the 316 KB budget.

After S06 took the audio recipes out of the main chunk (main 5d317f5), S08 merged measures 299.6 / 301.3 / 300.4 / 306.3 KB (crazygames / playgama / yandex / ios): under the 310 KB budget without raising it.

## Speed, keys and access (S10, 2026-12-08)

The battle HUD gains the ×1/×2/×3 speed button; each hero cell gains a kind mark (a shape in a
dark disc) only while the colourblind switch is on, so the default battle draws one more button.
The cell badges redraw on the same key as before, now carrying the kind and the switch.

`npm run framecost`, horde opener, 390×844, dev builds of a09545e (before) and S10, alternated:

| horde opener, 2 runs | before | after |
|---|---|---|
| script ms per frame | 22.59 / 19.33 | 12.90 / 12.03 |
| Graphics rebuild ms per frame | 3.07 / 2.59 | 1.83 / 1.67 |
| shapes rebuilt per frame | 55.2 / 54.8 | 57.8 / 58.3 |
| contexts rebuilt per frame | 13.6 / 13.6 | 13.9 / 13.9 |
| visible objects, mean / max | 272 / 327, 269 / 337 | 273 / 331, 271 / 330 |

Three more shapes rebuilt a frame (the speed button), objects level; the time per frame is lower,
mostly the machine's load between runs, and in any case not worse than the 10% the plan allows.

## New potions, batch 1 (S18, 2026-12-09)

Tide, stone and umbra ride the army's lazy chunk; the main chunk only gains hooks and lookups
with a fallback (`Partial<Record<HeroKind, …>>`), which run on every hero cell and shot.

`npm run framecost`, horde opener, 10 s, 390×844, dev builds of b7d9043 (before) and S18, alternated:

| horde opener, 2 runs | before | after |
|---|---|---|
| script ms per frame | 8.70 / 8.67 | 8.62 / 8.54 |
| Graphics rebuild ms per frame | 1.16 / 1.14 | 1.17 / 1.11 |
| shapes rebuilt per frame | 46.9 / 46.9 | 47.0 / 46.9 |
| contexts rebuilt per frame | 12.5 / 12.5 | 12.5 / 12.5 |
| visible objects, mean / max | 271 / 325, 272 / 327 | 270 / 330, 272 / 328 |

Level. The horde opener fields the starting four, so this measures what the lookups cost the
battles every player sees, not a battle with the new potions in it (frameCost.mjs has no lineup
switch). The S10 entry's 12–13 ms came from a busier machine; against it this is lower, not worse.

## 1.0.1 on a quiet machine (T10, 2026-12-13, 3e51846)

The numbers S08 and S18 left open. S08's milliseconds were taken while two other sessions built and
tested, and S18 batch 2 could not measure endless under that load. This run was on a quiet machine
(CPU about 10% before it started). It used a dev build of local main with T01 to T10 merged.
`npm run framecost -- <dev dist> horde|endless 10`, 4x CPU, 390×844. There is one build and no
before/after: the point is the level on a quiet machine.

| horde opener (wave 2, 23 enemies), 3 runs | |
|---|---|
| script ms per frame | 8.83 / 11.28 / 18.66 |
| Graphics rebuild ms per frame | 1.10 / 1.55 / 2.13 |
| rebuild share of script | 12.5 / 13.7 / 11.4 % |
| shapes rebuilt per frame | 46.9 / 47.2 / 48.0 |
| contexts rebuilt per frame | 12.5 / 12.5 / 12.5 |
| visible objects, mean / max | 272 / 333, 271 / 328, 272 / 329 |
| frame interval median / p95 | 16.7 / 16.8, 16.7 / 33.3, 16.7 / 50 ms |

| endless wave 20 (about 103 enemies), 2 runs | |
|---|---|
| script ms per frame | 30.4 / 28.7 |
| Graphics rebuild ms per frame | 6.35 / 6.02 |
| rebuild share of script | 20.9 / 21.0 % |
| shapes rebuilt per frame | 281 / 281 |
| contexts rebuilt per frame | 29.2 / 29.0 |
| visible objects, mean / max | 1176 / 1302, 1167 / 1305 |
| frame interval median / p95 | 33.3 / 50.1, 33.3 / 50 ms |

**Horde.** The quiet run (8.83 ms) matches S18's 8.54–8.70 ms on b7d9043. The two slower runs are load,
not code: the counts are the same in all three, and only the milliseconds and the p95 interval move.
After S18, S19, S20, S22 and T01–T10, the horde opener costs what it did before batch 1. That is the
number S08 wanted repeated on a quiet machine: its 17.9–51.9 ms were load. Its shape and context
counts, 90–107 and 14, were from before later work cut them; they now sit at 47 and 12.5.

**Endless wave 20.** This is the measurement S18 batch 2 did not get. With about 103 enemies on the
field, a frame costs about 29–30 ms of script under 4x CPU slowdown, so roughly 7–8 ms on the real
CPU. Rendering holds 30 fps (median interval 33.3 ms). Graphics rebuilds take 21% of the script,
against 14–18% in S08's endless runs. There are about 1170 visible objects; S08's tables had no object count to set against them. S08's endless milliseconds (112–163) were all load and cannot be compared.
There is no older quiet-machine endless number, so this one is the baseline for the 10% rule from
here on.

## Sound files at boot (2026-12-15)

Playgama's archive check measured the 1.0.1+757bb1a build at 1.4 MB loaded at start and 5.2 s, against
316 KB and 2.5 s for da29a68. The difference was the sound files: at game_ready the files' chunk
fetched the 30 effects, the loop wanted (battle, 381 KB) and the one after it (boss, 372 KB), all
before the first tap. No sound can play before that tap, and the loops shared the line with the art
the first battle draws.

fileAudio.ts now holds the loops until the audio context exists (the first tap), and fetches the one
after only once the wanted one is in. The effects still come at game_ready, so the first taps have
their sound. Measured on `playgama-dist` (resource timing on the page, 8 s after load, no tap):

| | before | after |
|---|---|---|
| bytes fetched by the page, no tap | 1401 KB | 648 KB |
| of that, music | 753 KB | 0 |
| of that, effects (the clips wait for the tap in both) | 198 KB | 198 KB |

After the first tap, battle.mp3 starts at once and boss.mp3 about 0.1 s later (once battle decoded).
The art Pixi fetches in its worker is not in these numbers.
