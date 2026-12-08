# iOS release

Potion Siege on the App Store: the web game in a Capacitor shell, built the way D:\standing
(Holy Kicker, `docs/ios.md` there) ships; Game Center here only owns the save backups (no leaderboards). Owner checklist and ids:
`D:\cloud\ios\apps\potionsiege.md`.

| | |
|---|---|
| Bundle id | `com.gamestao.potionsiege` (permanent once live) |
| Store name | `Potion Siege` (fallback `Potion Siege: Merge TD`); zh-Hans `药水围城` |
| Devices | iPhone only, portrait, iOS 15+ |
| In-app purchase | the ad-free card `com.gamestao.potionsiege.adfree`, non-consumable, US$3.99 |
| Ads | AdMob rewarded + interstitial, Google's UMP consent, non-personalised, no ATT |
| Hot updates | `@capgo/capacitor-updater` 8.52.1 against our own manifest at `ps-ota.gamestao.com` |
| Telemetry | host `ios` (the beacon and the collector both count `capacitor://localhost`) |

## Architecture

- `ios/` is the Xcode project (CocoaPods, `ios/App/Podfile` pointing at `../../node_modules`).
  `capacitor.config.ts` sets `webDir: 'dist-ios'`, `contentInset: 'never'`, the status bar
  hidden (`SystemBars`) and the updater driven by hand (`autoUpdate: false`, `statsUrl: ''`).
- `npm run build:ios` (`vite.ios.config.js`) builds `dist-ios` from `src/main.ios.ts`, with the
  open beacon tagged `h=ios` and `__PS_BUNDLE__` from `PS_BUNDLE_VERSION` (`0.0.0` outside the
  iOS workflows, which never hot-updates). `npm run check` builds it too.
- `src/platform/ios/IosPlatform.ts` is the browser host plus the shell's bridge:
  - storage: `MirrorStore`, localStorage mirrored into `UserDefaults` (`ps.kv`), since iOS may
    clear a web view's storage;
  - `mount`: a `#game` box inset by `env(safe-area-inset-*)`; the canvas fills it, so nothing
    sits under the notch or the home indicator;
  - the phone's languages (WKWebView's own `navigator.languages` only lists the app's);
  - ads through `admob.ts`, the card through `storeKit.ts`, `adPrivacy` for the settings button;
  - `openUrl` through the bridge, so the settings link to the privacy policy opens in Safari;
  - audio session `ambient`: the silent switch mutes the game and the player's music keeps playing.
  - the buzz through `@capacitor/haptics` (`src/platform/nativeHaptics.ts`, light and medium);
    a shell built before the plugin (1.0 (18) and older) has none, so the vibration switch stays
    hidden there. The plugin is a native change: the next shell needs a new `MARKETING_VERSION`.
- Without the bridge (the page opened in Safari) it behaves like the web host, reporting as ios.
- Sharpness: WebKit says "Apple GPU", hides the memory and admits to only a few cores, so the
  quality levels (`src/view/quality.ts`) ignore the cores on an Apple GPU, and a 3x iPhone
  starts on `max` (render resolution 3, its own pixels). Before that it started on `low` (1.5)
  and the 1080-wide board was drawn on ~590 of its ~1180 pixels. The governor still steps it
  down when frames slow. JS only: a hot update carries it.

### The bridge (`window.PSNative`, injected at document start)

`PSBridgeViewController.swift` posts to the `ps` message handler and pushes state back by
calling `window.PSNative._<name>(json)`. Every member is feature-detected on the page side
(`bridge.ts`), so an older shell under a newer hot update just lacks the feature.

| Member | |
|---|---|
| `v`, `saved`, `save(k, v)` | bridge version (3 since Game Center); the mirrored key store |
| `openUrl(url)`, `languages`, `device` | links in Safari; the phone's languages; model + iOS version |
| `adState()`, `onAdState`, `onAdEvent`, `showAd(kind)`, `adPrivacy()` | AdMob (below) |
| `store()`, `onStore`, `onStoreResult`, `buy(id)`, `restore()` | StoreKit (below) |
| `notify()`, `onNotify`, `notifyAsk()`, `notifySchedule(id, at, title, body)`, `notifyCancel(id)` | local reminders (v2, below) |
| `gameCenter()`, `onGameCenter`, `gameCenterSignIn()` | Game Center player for the save backups (v3, below) |

`src/platform/ios/shell.test.ts` pins both sides of this contract as text, since nothing on
Windows compiles the Swift.

## Ads: AdMob

- The shell (`AdMob.swift`) asks for consent once the view is up (UMP shows its form only in the
  EEA/UK, as set under AdMob → Privacy & messaging), starts the SDK only when `canRequestAds`,
  and keeps one rewarded and one interstitial loaded, retrying a failed load with a backoff.
  Every request is non-personalised (`npa=1`); no tracking prompt.
- The game asks `rewardedAvailable()` synchronously while it draws an offer, so on iOS an offer
  shows once a rewarded ad is loaded. `main.ios.ts` redraws the home screen when that changes
  (`AdMob.onChange`). `rewarded` resolves true only when the reward was earned, after the ad has
  closed; `midgame` plays the interstitial if one is loaded, never waits for one. The `started`
  callback mutes the game as on CrazyGames. An ad not on screen 10 s after the ask is given up.
  AdMob has no cooldown of its own: the game's pacing (`src/platform/adPacing.ts`, every host)
  allows one interstitial per 3 minutes of battle play at most.
- **Ids.** Our app id is in `Info.plist` and our two units in `AdMob.swift` (created
  2026-10-19), as Google advises for testing: the real app id, its demo units. `live = false`
  serves the demo units, since ours have no fill before the app is on the store; going live is
  flipping `live` for the build sent to review. `shell.test.ts` holds all three ids to one
  publisher. Never tap a live ad yourself.
- Settings gains an "Ad privacy choices" button where Google says the options are required.

## The ad-free card (StoreKit 2)

- `Store.swift` reads `Transaction.currentEntitlements` (verified, not revoked) at every launch
  and listens to `Transaction.updates` from launch (Ask to Buy approved later, refunds, purchases
  on another device). `storeKit.ts` keeps the last answer in `ps.adFree`, so an offline launch
  is right from the first frame.
- With the card, every rewarded offer is there and pays at once with no ad, and no interstitial
  plays. The daily caps stay as they are, so balance never has to price in a paying player.
- UI: a strip at the top of the Shop tab, iOS only (`Platform.store` is absent elsewhere:
  CrazyGames forbids IAP, and App Review 3.1.1 forbids pointing anywhere else to pay). The price
  is StoreKit's `displayPrice` ("…" until it loads), **Restore purchase** sits under the name,
  and "Owned" replaces both once bought. The Shop tab is open from the first home screen.
- Analytics: `iap` `{op: buy|restore, outcome, run}`. An owner's rewarded offers still log
  `ad_result ok: true` without an ad; leave out players with an owned `iap` when reading ad
  numbers.

## Reminders (local notifications)

`Notifications.swift` wraps `UNUserNotificationCenter`; nothing is pushed from a server. Off until
the player says yes: on the card offered once after a battle from run 3 (never at launch), or on
the switch in the settings. Only then does the system's permission sheet show. `sim/reminders.ts`
picks at most one reminder: the next welcome gift while that week runs, else today's challenge
if it is still open, at 19:00 local time, at least 6 h after the game was last open, never in
the quiet hours 22:00-08:00 (`balance.json` `reminders`). `game/reminderBook.ts` books it when
the home screen opens and when the page is hidden. Refused in the phone's settings, the switch
turns into a note. Bridge v2, so it needs a new native build (and `MARKETING_VERSION`) before an
OTA update can use it; older shells just lack the switch. `?notify=fake` (development builds)
fakes the host on the web.

To check on a device:

- [ ] The project builds with `Notifications.swift` (added to the App target in the pbxproj by hand).
- [ ] The card shows after a battle on run 3+, not at launch; Yes brings up the permission sheet,
      No never asks again; the settings switch does the same.
- [ ] Allowed: a reminder arrives at about 19:00 the next day (gift) or the same evening (challenge);
      none between 22:00 and 08:00; opening the game moves it.
- [ ] Denied in the sheet or later in iOS Settings: the row shows the note; turning it back on in
      iOS Settings and returning to the game (didBecomeActive) shows the switch again.
- [ ] Layout: the card and the settings row on a small phone, the welcome button in the top bar.

## Game Center (save owner)

`GameCenter.swift` signs the local player in at launch (`authenticateHandler`) and pushes
`_gameCenter({alias, player, canSignIn})`, `player` being `teamPlayerID`. GameKit's sign-in sheet
is kept and only presented by `gameCenterSignIn()`, i.e. from a tap; there is no button for it yet.
`src/platform/ios/gameCenter.ts` waits at most `GAME_CENTER_WAIT_MS` (2 s) for the first answer,
then `IosPlatform.keepCopies()` keeps the saves under owner `gc:<hash of teamPlayerID>` (guest when
signed out), the same three copies as the web (`src/save/saveCopies.ts`). Nothing about the player
leaves the phone except that hash, with the backup. Bridge v3, so a new native build; older shells
keep saves as a guest's.

Setup, before the next release build:

- [ ] App ID `com.gamestao.potionsiege`: Game Center capability on (developer portal).
- [ ] Regenerate the `Potion Siege App Store` profile so it carries Game Center, and update the
      `BUILD_PROVISION_PROFILE_BASE64` secret; `App/App.entitlements`
      (`com.apple.developer.game-center`) does not sign against the old one.
- [ ] App Store Connect: Game Center on for the app version.
- [ ] On a phone: signed in, a battle's progress comes back after deleting and reinstalling the
      app; signed out, the game starts as before with no sheet.

## Hot updates

The web layer (`dist-ios`) can change without App Review:

- **When**: once the game is up, `readyOta` calls `notifyAppReady` (a bundle that does not get
  there within 30 s is rolled back). The manifest
  `https://ps-ota.gamestao.com/manifest.json` is read only on the home screen with nothing over
  it (no battle, panel, pointing hand or stale-tab notice): once per launch and once per return
  from the background (`game/updateFlow.ts`, drawn by `view/updatePrompt.ts`, wired in
  `game/handle.ts`). `findOta` applies the gates below; a newer bundle the device wants shows
  "Update available" with Update and Later. A failed or offline read shows nothing. Later shows
  nothing more until the next check. Update runs `installOta`: the download with a progress bar
  (Capgo's `download` events), then `set()`, which restarts the game into it. A failed download
  (or one silent for 45 s) says so with Retry and Close, and the game stays playable. A bundle
  downloaded but not switched to (the older web layer downloaded silently) is still switched to
  by `applyDownloaded` at the next launch, before anything boots. It never arms one with
  `next()`, which would swap it in whenever the app goes to the background and throw away a
  battle in progress. Shells in the field run a web layer that still downloads silently, so the
  prompt reaches them only after one more update lands that way. In development `?ota=fake` (or
  `?ota=fail`) fakes the offer and its download, in the browser too (`npm run dev:ios`,
  `?native=1&ota=fake`).
- **Launch reports** (`platform/ios/bootTrail.ts`, `main.ios.ts`): each launch writes how far it
  got to `localStorage` as it goes (`script`, `platform`, `boot`, `up`) with the first errors
  caught, and clears it once `readyOta` has run (or `applyDownloaded` reloads into a new bundle).
  A launch that finds an uncleared record (a throw, the web view killed for memory, a rollback)
  sends it as a `boot_fail` anomaly (stage, ms, bundle, build, msg, errors); bundles the updater
  holds with status `error` go out once each as `ota_fail` (bundle, msg `running <bundle>`).
  Both wait in `ps.boot.pending` until a launch gets the game up. Read them from the events
  (`anomaly`, `p.kind`; `scripts/perfSummary.mjs` counts them by kind).
- Versions: a shell's own bundle is `<MARKETING_VERSION>.<release run number>` (`1.0.12`); its
  hot updates are `1.0.12.1`, `1.0.12.2`, … so an update outranks its shell and the next shell
  outranks every update for the one before (`resetWhenUpdate` drops them after an App Store
  update).
- Publish: Actions → `ota-ios` → Run workflow, on main, on a commit whose ci push run on main is
  green. It works out the version, builds, zips, writes the manifest with the zip's sha256 and
  deploys `dist-ota` to the `potion-siege-ota` worker (`wrangler/ota.jsonc`, the web deploy's
  Cloudflare secrets). Only the newest update is served, and the app downloads it only from
  `https://ps-ota.gamestao.com/` (`BUNDLE_ORIGIN` in `ota.ts`).
- Sealed: once a shell carries our public key (`OTA_PUBLIC_KEY` in `capacitor.config.ts`, which
  turns on the updater's `publicKey`), it takes only a bundle encrypted and signed with the private
  half: `ota-ios` seals the zip with the `OTA_PRIVATE_KEY` secret (`scripts/otaSign.mjs`, Capgo's
  encryption v2: AES-128-CBC zip, RSA-sealed session key and sha256) and the manifest carries the
  `sessionKey`; its last step opens the published zip the way the shell will. Whoever gets at
  the OTA host cannot make a bundle the shell runs. A shell without the key still takes a plain
  zip by its sha256; `minNativeVersion` keeps sealed bundles away from it. One-time setup: make
  an RSA-2048 pair (`node -e "const {publicKey,privateKey}=require('crypto').generateKeyPairSync('rsa',{modulusLength:2048,publicKeyEncoding:{type:'pkcs1',format:'pem'},privateKeyEncoding:{type:'pkcs1',format:'pem'}});require('fs').writeFileSync('ota_private.pem',privateKey);console.log(publicKey)"`,
  outside the repo), `gh secret set OTA_PRIVATE_KEY < ota_private.pem`, paste the printed public
  key into `OTA_PUBLIC_KEY`, raise `MARKETING_VERSION` and release a new shell. Keep the private
  key offline too: lose it and the next update needs a new shell with a new key.
- Only JS, art and sound travel this way. A new bridge call or native setting needs a new shell,
  and the workflows hold to that: `ota-ios` refuses when anything native moved since the newest
  shell's commit (`ios/`, `capacitor.config.ts`, `bridge.ts`, the `@capacitor`/`@capgo` packages:
  `scripts/nativeDiff.mjs`), and `release` refuses a shell with native changes at the same
  `MARKETING_VERSION` as the one before. So **a native change needs a new MARKETING_VERSION**
  (`ios/App/App.xcodeproj/project.pbxproj`), and `minNativeVersion` is simply the current one:
  every shell at that version runs the update.
  Never use it to add a way to pay outside StoreKit (guideline 3.3.1).

## Release

`.github/workflows/release-ios.yml`, on GitHub's macOS runner (the only place Swift compiles):

- **compile**: every push to main or pull request that touches the shell; an unsigned simulator build.
- **release**: a tag `ios-v*` or a manual run: archive, sign (manual, `Apple Distribution`),
  export and upload to TestFlight. The build number is the run number; destination `none` stops
  at the IPA. A manual run can build any branch
  (`gh workflow run release-ios.yml --ref <branch> -f destination=testflight`), so a change can be
  tried on a phone before its PR is merged (the icon went out that way as 1.0 (4)).

Secrets (Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `BUILD_CERTIFICATE_BASE64` | `D:\cloud\ios\material\apple-dist.p12`, base64 |
| `P12_PASSWORD` | its export password, typed by the owner (`gh secret set P12_PASSWORD -R bigtaoo/potion-siege`) |
| `KEYCHAIN_PASSWORD` | random |
| `BUILD_PROVISION_PROFILE_BASE64` | `material/potionsiege.mobileprovision`, base64 |
| `PROVISIONING_PROFILE_NAME` | `Potion Siege App Store` |
| `APPLE_TEAM_ID` | `C677KJH544` |
| `ASC_API_KEY_ID`, `ASC_API_ISSUER_ID`, `ASC_API_KEY_CONTENT_BASE64` | key `deutsch-ci` (`K4Q4TH8MV2`), shared for now |

## Trying it without a Mac

`npm run dev:ios` (preview config `ios`, port 5182), then open `/?native=1`: a fake bridge
(`fakeNative.ts`, development builds only) whose ads load after a second, whose store sells the
card at once and which offers the privacy button. `?native=owned` starts with the card owned.

## Privacy and the listing

- `PrivacyInfo.xcprivacy`: `UserDefaults` (`CA92.1`), and the updater's file timestamps and disk
  space (`C617.1`, `E174.1`); no tracking.
- Privacy policy: **https://p.gamestao.com/privacy** (`public/privacy.html`, part of the web build;
  English, then Simplified Chinese at `#zh`). It covers our play telemetry (install id, events to
  ps.gamestao.com, the id-less load counts), AdMob (non-personalised, UMP in the EEA/UK/CH, the
  "Ad privacy choices" button, Google's vendor-scoped device id), the ad-free card through Apple
  (ownership only) and CrazyGames. It goes in the listing's Privacy Policy URL. Keep it in step
  with any new event, storage key or SDK.
- Settings links to it ("Privacy policy", the `#zh` half in Chinese) on every host that has
  `Platform.openUrl`: the web and iOS. CrazyGames has none, since the portal allows no links out
  and its own policy covers its players.
- Play statistics ask first in the EEA/UK/CH (src/analytics/privacy.ts, the rules Holy Kicker
  uses): the home screen after run 1 opens the question once a session, and until "Allow" events
  wait in memory and no install id is stored. Everyone has the "Share stats" switch and the Player
  ID with Copy in Settings, which §9 points to. UMP covers only Google's ads, so the app runs both.
- Retention: the collector deletes day files older than 14 months itself (`KEEP_MONTHS`), the
  period §8 states.
- Privacy label (published 2026-10-19): coarse location (Google, from the IP), device ID (install
  id; AdMob's vendor id), purchase history (the ad-free buy event), product interaction,
  advertising data, crash, performance and other diagnostics. Purposes: analytics, plus
  third-party advertising for what Google's SDK takes. None linked to the user (the owner's call:
  the install id is random and we have no way to tie it to a person) and none used for
  tracking. Update it with any new event, SDK or identifier. Game Center (2026-10-31): a hash of
  the player id goes with the save backup; it may need "User ID" (app functionality) added.
- `app-ads.txt` is already at `https://gamestao.com/app-ads.txt` (one line for the AdMob account).
- Listing (filled 2026-10-19 through the API from `store/<lang>/app-store/*.txt`, 15 locales):
  Games / Strategy + Casual; age rating cartoon violence (frequent) and ads; free in 174
  territories, not mainland China (games there need a licence); 6.9" shots 1290×2796 from
  `ref/store-shots/<lang>/`, five per locale; review contact and notes on the version.
- Icon: `art/store/ios/app_icon_1024.png`, the same file as the asset catalog's
  `AppIcon-512@2x.png` (1024², RGB, no alpha). It is the fire potion bottle on purple, draft A of
  three in `art/icon/` (prompts `art/prompts/icon_*_gen.txt`), cropped 640 px around the bottle so it
  fills the rounded square: one big character on a flat, saturated ground is what still reads at
  60 pt. The first icon, the crowned cauldron over the blurred battlefield, was small and muddy
  there.

## Review risks

| Guideline | Risk | Answer |
|---|---|---|
| 3.1.1 | A way to pay outside IAP | None; `Platform.store` absent on other hosts |
| 3.1.1 | Non-consumable without Restore | Restore on the strip, beside the price |
| 2.1 | Reviewer cannot find the purchase | Shop tab open from the first home screen; the review notes name it |
| 4.2 | "Just a website" | A full offline game, no web navigation |
| 5.1.1 | Privacy policy missing | The page above, linked in the listing |
| 5.1.1 | Policy not reachable inside the app | "Privacy policy" in settings, opened in Safari |

## Order of work

| Step | What | Done when |
|---|---|---|
| 0 | Owner setup (`D:\cloud\ios\apps\potionsiege.md`) | App ID, ASC record, profile, secrets |
| 1 | Shell, ads, card, hot updates, workflows | Done: merged 4bbf338, simulator build green |
| 2 | First TestFlight build | 1.0 (3), then 1.0 (4) with the new icon, plays on a phone; 1.0 (13) from 9cd15d9 carries our AdMob app id (UMP consent form can show) with `live` still off; 1.0 (18) from 828c7ed (2026-10-22: WebP art, stars + hard modes), `live` off; test ads, consent and sandbox purchase + restore still to check |
| 3 | Listing: our AdMob ids (`live`), privacy policy, label, screenshots, rating; submit | In review |
