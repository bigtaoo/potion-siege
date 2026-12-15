# Telemetry collector (ps.gamestao.com)

`server/collector.mjs` in a container on the box daydayup owns (Hetzner `blightbloom`,
62.238.1.182; ssh alias `blightbloom`). It shares nothing with daydayup, Holy Kicker or fight but
the machine: its own compose project in `/home/deploy/potion-siege` (this folder), its own
network. Three containers: `ps-collector` (128 MB, no published port), `ps-tunnel`
(cloudflared) and `ps-backup` (the nightly backup, "Backups" below). The box's ports 80/443 are daydayup's Caddy, so the way in is a Cloudflare
Tunnel: `ps-tunnel` dials out to Cloudflare, which serves https://ps.gamestao.com and passes the
requests down to `http://collector:8787`.

Events land in `/home/deploy/potion-siege/data/events-YYYY-MM-DD.ndjson` (UTC days). The
collector deletes the day files older than 14 months itself (`KEEP_MONTHS`, the period the
privacy policy §8 states), so the box needs no cron for it. To look at them:

```bash
ssh blightbloom 'cat /home/deploy/potion-siege/data/events-*.ndjson' > telemetry/events.ndjson
npm run report -- telemetry/events.ndjson
```

## Battle replays

While a player shares statistics the game also posts each battle's replay to `POST /r`
(`src/analytics/replayUpload.ts`): at its end, when it is left, and when the page goes to the
background mid-battle. The collector keeps one gzipped `<uid>-<run>.json.gz` per install and
battle in `data/replays` (`server/replayShelf.mjs`), a later upload of the same battle over the
earlier, and deletes each 15 days after it came (`KEEP_DAYS`, privacy policy §8), or the oldest
first once the shelf passes 1 GiB (`COLLECTOR_REPLAY_BYTES` in the compose file's environment
changes that). To play them again and see where the wall falls, what bites it, the merges, the
skill picks and the commander's casts:

```bash
rsync -a blightbloom:/home/deploy/potion-siege/data/replays/ telemetry/replays/
npm run replays
```

`REPLAYS=<dir>` reads another folder, `DAYS=7` only the last week's uploads, `BUILD=<prefix>`
only those builds. Replays from before a change to the battle (`REPLAY_VERSION`) are counted
apart and left out; one that does not play back to its hash is a desync, worth a look.

A deletion request (privacy policy §9) covers the replays too:

```bash
ssh blightbloom 'rm -f /home/deploy/potion-siege/data/replays/<id>-*.json.gz'
```

## Limits and health

`server/collectorLimits.mjs` charges each address from the request's headers, before a byte of
the body is read: 240 event requests and 1 MB a minute, 20 replays and 4 MB a minute; bytes past
the declared `Content-Length` are charged as they come. Bodies over 64 KB (events) or 256 KB (a
replay) get 413, at most 32 replay bodies are read at once (503 with `Retry-After` past that), and
a body not done in 20 s gets 408. The leaderboards (`/l`) have their own budget of 30 requests
and 32 KB a minute, with bodies of 1 KB at most. Once a minute the log says how many addresses went over a byte
budget.

Nothing grows without end: a day's events file stops at 512 MB and all of them together at 8 GiB
(`COLLECTOR_EVENT_BYTES`; events past it are dropped, said once in the log), the save copies stop
at 1 GiB together (`COLLECTOR_SAVE_BYTES`; past it a new or bigger copy gets 507) and the replays
at 1 GiB. A request whose handling throws, such as a write that fails, gets 503 and a
`collector: a request failed` line, and the collector goes on; an error outside a request is
logged as `collector: uncaught` and does not stop it either.

`GET /health` answers 200 `ok` while the data folder takes writes and the disk has 256 MB free,
503 `unhealthy` otherwise; it is never rate limited. Point an uptime monitor at
https://ps.gamestao.com/health (e.g. UptimeRobot, every 5 minutes, alert on anything but 200).

## Backups

`ps-backup` runs `server/backup.mjs` from the collector's own image (the same modules: a deploy
that changes them recreates it). Every night at 03:00 UTC, and once at start when last night's
pass is missing, it writes into `/home/deploy/potion-siege/backups`:

- `events-YYYY-MM-DD.ndjson.gz`, each finished day's events, gzipped;
- `state-YYYY-MM-DD.ndjson.gz`, a snapshot of every save copy (`data/saves`), leaderboard
  (`data/boards`) and purchase record (`data/iap`, since S21): one line `{"path":"saves/<f>.json","mtime":<ms>,"body":"…"}` a file and a last
  line `{"end":true,"files":<n>}`, so a snapshot cut short is told from a whole one;
- `status.json`, how the last pass went.

Then it sends every backup file the bucket lacks (or holds at another size), and that day's
snapshot always (a second pass the same day rewrites it), to the Cloudflare R2
bucket `PS_R2_*` in `.env` names, under `potion-siege/`, and deletes what is older than
`PS_BACKUP_DAYS` (30 unless set in `.env`) both here and there. The bucket is what survives the box
(`server/s3.mjs` signs the requests; no SDK). Replays are not backed up. The container reads
`./data` only. Its healthcheck turns `unhealthy` when the last pass is over 26 hours old, failed in
any step or did not reach the bucket; `ci-deploy.sh` prints that state with each deploy (it does
not fail the deploy).

```bash
ssh blightbloom 'docker inspect -f "{{.State.Health.Status}}" ps-backup; cat /home/deploy/potion-siege/backups/status.json; docker logs --tail 5 ps-backup'
```

### Setting up the bucket (once)

1. Cloudflare dashboard → R2 → Create bucket: e.g. `potion-siege-backup`, jurisdiction **EU**
   (the privacy policy, §7 and §8, says the copies stay in the EU), no public access, no custom
   domain.
2. R2 → Manage API tokens → Create API token: permission **Object Read & Write**, applied to
   that bucket only. Keep the Access Key ID, the Secret Access Key and the account ID it shows
   (the secret is shown once).
3. Add them to the box's `.env` (never to the repo), then recreate the backup alone:

```bash
ssh blightbloom 'umask 077; cat >> /home/deploy/potion-siege/.env'
# paste five lines and press Ctrl-D:
#   PS_R2_ACCOUNT_ID=<account id>
#   PS_R2_ACCESS_KEY_ID=<access key id>
#   PS_R2_SECRET_ACCESS_KEY=<secret access key>
#   PS_R2_BUCKET=potion-siege-backup
#   PS_R2_ENDPOINT=https://<account id>.eu.r2.cloudflarestorage.com
ssh blightbloom 'cd /home/deploy/potion-siege && docker compose up -d --no-deps backup && sleep 20 && docker logs --tail 5 ps-backup'
```

The log's first line names the bucket (`off-site <account>.r2.cloudflarestorage.com/<bucket>`, or
`off-site off` when a key is missing); `docker exec ps-backup node backup.mjs --once` runs a pass
at once. `PS_R2_ENDPOINT` (any S3 endpoint; an EU bucket needs the `.eu.` one above) and
`PS_R2_REGION` (default `auto`) are optional.

### Restoring, and the drill

`server/restore.mjs` takes a snapshot (the latest, or `--day YYYY-MM-DD`) from the bucket, or from
a folder of backups with `--from`, into an **empty** folder, opens it the way the collector does
and says what it holds: the save copies, how many accounts hand back a playable save (with one as
an example), each board's entries and a top row. It fails, saying why, when the snapshot is missing,
cut short, names a path outside `saves/` and `boards/`, holds no playable save or only empty boards.
It refuses the live data folder and anything inside it.

The drill, run on the box inside the backup container (it has the bucket's keys), then cleaned:

```bash
ssh blightbloom 'docker exec ps-backup node restore.mjs /tmp/drill; docker exec ps-backup rm -rf /tmp/drill'
```

Run it after the bucket is set up and after any change to the backup, and note the date and result
under "Drills" below. From a machine with the four `PS_R2_*` set in the shell,
`node server/restore.mjs <empty dir>` does the same against the bucket.

Putting a restored file live is a step by hand. A save copy is read from disk on each request, so
copying `saves/<id>.json` and its `saves/acct-<…>.json` back is enough; the boards are read when
the collector starts, so stop it around them:

```bash
ssh blightbloom 'cd /home/deploy/potion-siege && docker exec ps-backup node restore.mjs /tmp/r && docker compose stop collector \
  && docker cp ps-backup:/tmp/r/boards/. data/boards/ && sudo chown -R deploy:deploy data/boards && docker compose start collector'
```

### Drills

- 2026-12-08, before the push, on the box in a throwaway container (`docker run --rm`, the
  modules of this change sent on stdin, `./data` mounted read-only, no network, so the local leg
  only): `backup.mjs --once` wrote 2 event days and a snapshot of 20 save and board files into the
  container's `/tmp`, and `restore.mjs /tmp/drill --from` it brought back 12 save copies and 4
  accounts, all 4 serving a playable save, and the boards (endless 1, stars 11, daily 2, weekly 1
  entries), exit 0. The leg through the R2 bucket is not drilled yet: it waits for the bucket.

### Deletion requests

A deletion request (privacy policy §9) must clean the event backups too, or wait out the 30 days
(privacy policy §8). The command rewrites the local copies; the next pass sends each changed file
to the bucket again (its size differs; the bucket's copies compare by size alone, so to be sure,
delete the bucket's copy of each rewritten file too), so the bucket follows within a night:

```bash
ssh blightbloom 'cd /home/deploy/potion-siege/backups && for f in events-*.ndjson.gz; do gzip -dc "$f" | grep -v "\"<id>\"" | gzip > "$f.new" && mv "$f.new" "$f"; done'
```

A save copy deleted from `data/saves` is in no snapshot from the next night on; the older
snapshots holding it go within 30 days, here and in the bucket.

A copy's purchase record (`data/iap/<id>.json`, and its orders in `data/iap/orders.json`) is a
record of a sale (S21). Whether a deletion request removes it, and what the privacy policy says
about it, is the owner's to settle; until then it stays.

## Save copies

The game also keeps a copy of each player's save here, whatever their statistics choice
(`src/save/`, privacy policy §2): `POST /s` replaces the copy a device made under its random id
when it brings the same secret (`server/saveVault.mjs`). A signed-in account (`pg-`, `cg-`, `gc-`
and the 16 hex digits the game hashes from the portal's user id) is bound to the device that first
wrote a copy for it: only that device's copies become the account's, and `POST /s/get` with
`{acct, id, token}` hands the account's copy back only to that device (any device gets its own
copy back; 204 otherwise). A CrazyGames player may also bring the portal's signed user token
(`cg`, `server/cgToken.mjs`): a valid token of that account reads it from any device and, on
`POST /s`, binds the account to the device that sent it. Tokens are taken only once
`CG_GAME_ID` in `server/cgToken.mjs` holds the game's CrazyGames id (or the compose file sets
`COLLECTOR_CG_GAME_ID`). Accounts named before the binding (`acct-<hash>.json`, no host) stay with
the device whose copy they name; `GET /s?acct=` of the old games now answers 204. One
`<id>.json` per device and owner and one `acct-<host>-<hash>.json` per account in `data/saves`,
each deleted 14 months after its last change (`KEEP_MONTHS`). The nightly backup keeps them 30 days.

## Leaderboards

The web, CrazyGames and iOS builds rank players here (`server/leaderboard.mjs`, `src/board/`;
Playgama ranks through Bridge when its SaaS leaderboards are set up): `POST /l` with a save copy's
id and secret puts the scores of the copy the server already holds on the `endless` (best wave)
and `stars` (total stars) boards, never a number from the request, and refuses (422) a save no one
could have played. `GET /l?board=endless&n=10&me=<id>` hands back the top rows, each a short tag
hashed from the id and the score, and the asking player's own row. One `<board>.json` per board in
`data/boards`; an entry not posted for 14 months goes. The nightly backup keeps them 30 days.

### Proofs (since S13, 2026-12-08)

A save copy can be edited by hand, so the copy alone no longer ranks the top of `endless` and
`weekly` (`server/boardTrust.mjs`, `server/proofDesk.mjs`). A score enters the top 50 of a board's
day and platform only up to what a replay proved; an unproven one is capped just under the 50th
row (0 while a board has fewer than 50 others), so on today's boards it does not show at all. The
game sends a proof after every record run (a new endless best, or the week's best floor;
`src/board/proofSend.ts`): `POST /p` with the copy's id and secret, the week, the save after the
run and the run's replay. The collector queues it (`data/proofs`, three per copy, ten per
subscriber address (an IPv6 /64, kept in memory only, never on disk), 200 in all, 2 days at most)
and plays it again in a worker (`server/proofCheck.mjs`, 10 s and 48 MB each since T01: the
longest legal run measured, about 55,000 ticks to wave 75, plays in under 0.6 s and 48 MB) with
the game's own sim, `server/runCheck.mjs`, built from `src/sim/runProof.ts` by
`npm run build:runcheck` (CI builds it before each deploy; it is not in git). The replay must be
set up as that save sets up a tower run under the week's rule and play back to its hash, and its
remote overrides must be none or what this server hands out on `GET /c` (the table served now or
the one before it, for any bucket; else `remote`); the wave
it ends on is the proven score, kept per copy in `data/boards/proofs.json`, and the copy's scores
are posted again; the verdict is written before the proof leaves `data/proofs`, so a crash keeps
the proof rather than losing it. A proof that fails changes nothing and is logged (`collector: proof … rejected
(<why>)` and `data/proofs/rejected.ndjson`). Answers: 202 taken, 400 malformed, 404 no such copy,
429 three already wait for the copy or ten from the address, 503 busy or no sim bundle (the game
keeps the proof and sends it later). With no sim bundle the checks stop; since T01 the hourly
chores try them again once an hour (`collector: trying the proofs again`) instead of waiting for a
restart. Entries on the boards when `proofs.json` first appears count as proven. The daily
challenge board has no proofs: its setup is fixed by the day, so the server could play one, but the
game sends none for it (that is client code in the main chunk).

The hourly chores (`server/hourly.mjs`, since T01) run on a timer, one per turn of the event loop,
no longer in the first request of each hour: pruning replays, save copies, purchase records, board entries,
proofs and social records, writing the boards whose rows did not change but whose last post time did (a
post that changes no row writes nothing at once; a restart loses at most an hour of such times),
trying held proofs again, then the duels' tick.

T01 (2026-12-12) changes no hand-installed file (`Dockerfile`, `docker-compose.yml` and
`ci-deploy.sh` are as before, and the Dockerfile copies every `*.mjs`, the new `hourly.mjs` too):
CI deploys the modules on the next green push to `main` and builds `runCheck.mjs` as before. To
check the box after that deploy, compare its `box-sha256` lines with these (LF line ends,
`tr -d '\r' < f | sha256sum`):

```
f04988ccbbaaf7d7267ccab199010baabc618dce58b8ad8e5f1bcdc8973119df  hourly.mjs  (new)
c013c413dc8cf5acabfc0e9bb7c91ebfe83a60a52e44cf1675640c88d8c25739  collector.mjs  (final: T01 plus T04's chest_open, local main 2026-12-13)
b9ccbab86530abc37bbe321e9a0bb861d05c3e0ab9e3d005bc0d977d0cb97c9b  duels.mjs
3c0877b514db38f7aaed062593839c996392752cdd36f3ff81aff3808418ed21  iap.mjs
d2f03c357482d71e67f314ad01ba2d06c3b3884af87b6150cc3ea4fa7e7f69ec  leaderboard.mjs
3f3266a5cedb71df374d66f498cb3c810311ed0b86e6ab605b457fff8b0bc0c6  proofCheck.mjs
55e7098047d29442be80dc1d524b66a480129d1b67bd5abe7c2d6e96a9535c02  proofDesk.mjs
8b5dead1e12e67bb79df9c48bb81b35ecf063e349e7c79236ed90f3d22a8f461  proofWorker.mjs
67be293767cd621c2a3b844db73940e123738328b9b7bfdfa76903e8e753416b  remoteConfig.mjs
```

```
ssh blightbloom 'docker exec ps-collector sh -c "cd /app && sha256sum hourly.mjs collector.mjs duels.mjs iap.mjs leaderboard.mjs proof*.mjs remoteConfig.mjs"'
```

`stars` has no replay; a post is held instead, the entry left as it was, when the copy's runs fell,
when it gained more than 3 stars per run since its last post, or more runs than one per 20 s since
then (`collector: stars post of … held (<why>)`, the latest 1000 in `data/boards/held.json`).

## Friends and duels (S22, 2026-12-09)

`POST /f` keeps friend codes and friend lists (`server/friends.mjs`), `POST /d` friend duels
(`server/duels.mjs`); both name the save copy by id and secret, as `POST /l` does, and answer 400
malformed, 404 no such copy, 409 refused (`{why}`), 429 over a budget. The records live in
`data/social` (one file per copy that asked for a code, `server/socialStore.mjs`): the code, the
generated name, the friends, the blocked and the duels. A record goes 14 months after it was last
touched, and with its save copy (a deletion request). A duel's file is `data/social/duels/<cid>.json`
and goes 30 days after the duel closed; its runs wait in the proof queue (kind `duel`,
`server/proofDesk.mjs`) or, while the server's sim cannot play them, in `data/social/held/` for up to
2 days, and are deleted once checked. Codes are guessed against 20 adds a day per copy and 50 misses a
day per subscriber address.

S22 changes no hand-installed file: CI deploys the modules on the next green push to `main`, and
builds `runCheck.mjs` (not in git) as before. To check the box after that deploy, compare its
`box-sha256` lines with these (LF line ends, `tr -d '\r' < f | sha256sum`):

```
c53381b55c37f05c2855f8edd4e93dae166071ece6e9a88fa26cc763a06ae48e  socialStore.mjs  (new)
c30ac0d3df0ea2614c5778df613fbe1808f0d6691cd1fcf0afb35f42ad45b483  friends.mjs  (new)
f56b98ee6d023a884518d2947edfcddb4c65e187226f7f6514ed397c507c1034  duels.mjs  (new)
e508378a8b0aca5dacdec524b2875185dcb8f5fa9f1acf5d2725893c5d9ffdae  collector.mjs  (4 event names)
2bc2f76d3612ed7a9de6ba5b74d60c2fcc9fd132b99559e12089be399c13f496  collectorLimits.mjs
15c692e9988b380a306538b7c46fce1cb3eabe6ee8f4d5b62fb4ec1a42bcf6ba  proofDesk.mjs
c368b1f39897d4670742cf637f3e235f19b0af59de974a91cf4b66e2269b7467  proofCheck.mjs
768086df299b035fd28da11c71a496ab90c4d3c6fee630b870e7ab30a09480ba  proofWorker.mjs
f4edf1315bf8df301bf3de2a605ebb71c3fbd91b9ea0db30885d1c16f2339db0  saveVault.mjs
```

S19 (runes) adds two event names to `collector.mjs`: `rune` (a drop rolled into the bag) and `rune_op`
(fitted, taken off, refined, dismantled). Nothing else on the box changes; after the deploy, the box's
`collector.mjs` reads

```
aa7512fd0a18ed1238bd440848b0d755ce82cdd04f50216af0342e683ec12121  collector.mjs  (2 event names, S19)
```

## Purchases (S21, 2026-12-11)

`POST /iap` (`server/iap.mjs`) keeps a web purchase the game has already handed out, with its
host's proof: `{id, token, platform, product, order, data}`, the save copy's id and secret as
`POST /l` takes them. The game grants first and sends after (it keeps the order in `iap.unsent`
until the server answers 200, 400 or 422), so a check that fails takes nothing back: the server
logs `iap: copy <id> marked: …` and that copy's scores stay off the leaderboards (`POST /l`
answers 422). The checks:

- `playgama`: the purchase as Bridge handed it back, sent to Playgama's
  `https://playgama.com/api/bridge/v1/verify`; no answer or 5xx answers 503 and the game sends
  again later. Since T01 the order is the one the check names (its `orderId`), else the checked
  purchase's own `orderId`, else `sha256:` of the purchase (keys sorted), never the post's `order`:
  one purchase sent again under made-up order ids is still the one order.
- `yandex`: the signed purchase (`signature.base64(JSON)`) checked with HMAC-SHA256 under
  `YANDEX_IAP_KEY`, the key from the game's purchases page in the Yandex Games console. Put it in
  `.env` on the box as `PS_YANDEX_IAP_KEY=<key>` (`docker-compose.yml` hands it to the collector);
  without it Yandex purchases are kept unchecked.
- `ios`: kept unchecked (the App Store checks its own receipts).

An order counts once: the same copy sending it again hears 200, another copy hears 422 and is
marked. Records are in `data/iap`: `<copy id>.json` (its orders, at most 500, and the mark) and
`orders.json` (host:order to copy). They are in the nightly snapshot (`backup.mjs` `STATE_DIRS`).
A copy's record goes with its save copy (privacy policy §6): the hourly `purchases` chore
(`iap.prune()`) deletes it, and its lines in `orders.json`, once the vault no longer holds the copy
(14 months after its last change, or on a deletion request). There is no `GET /iap`: a player's purchases come back from the host
(`getPurchases`) and from the save copy, never by an id anyone could send. Budget: 10 requests
and 256 KB a minute per address; a body is at most 64 KB, a proof 16 KB.

**Install order.** `docker-compose.yml` changed (the collector's `environment`), and it is one of
the three hand-installed files, so:

1. Install the hand files as under "Installing the hand files" and check their hashes. A compose
   file that names `PS_YANDEX_IAP_KEY` runs the old collector unchanged.
2. Add `PS_YANDEX_IAP_KEY=<key>` to `/home/deploy/potion-siege/.env` (optional; leave it out
   until Yandex purchases are switched on).
3. Push: the deploy takes the modules (`iap.mjs` is new; the `Dockerfile` copies `*.mjs`) and
   recreates the collector with the new environment. Check the box's `box-sha256` lines and the
   running image against these (LF line ends, `tr -d '\r' < server/<f> | sha256sum`):

   ```
   4489f3932c99b1c58a791eb30a4cd152b4a1875e420b903d655ffb39c48d3c53  iap.mjs  (new)
   b37dd05a329b147ed260c1a87b9179c8f03a413c7619c615d120f1c05851a61c  collector.mjs  (POST /iap, marked copies off the boards)
   2e651ede8d215626414e6083ff7106d99d184b11a5ea981bd594d20eb4ce8a9d  collectorLimits.mjs  (iap budget)
   4bca20ba88ed9c3b6b007e080d4858bbc64c1e03f338b62ce8d3dc0ae6a09007  backup.mjs  (iap/ in the snapshot)
   29a918e7929babfe838be9018452a90be62bdefbed374f16ad0ead529a4d62cf  restore.mjs  (comment only)
   234a546c1b4fd3c3fa007eb91ed289eb368c3bc75b2a014722a1f81cc8bb9479  docker-compose.yml  (hand file: YANDEX_IAP_KEY)
   ```

   ```bash
   ssh blightbloom 'docker exec ps-collector sh -c "cd /app && sha256sum iap.mjs collector.mjs collectorLimits.mjs backup.mjs restore.mjs"'
   curl -s -o /dev/null -w '%{http_code}\n' -X POST -d '{}' https://ps.gamestao.com/iap   # 400: the route is there
   ```

The web builds with a shop send to `/iap` only beside a server leaderboard; before this server is
up they keep their orders in `iap.unsent` and send them later, so the order of install and release
does not lose a purchase.

## Remote config

`GET /c` hands out a signed table of overrides (`server/remoteConfig.mjs`; the rules in
`server/remoteKeys.mjs`, shared with the game): `data/remote.json`, as `scripts/remoteConfig.mjs
sign` wrote it, or 204 while there is none. The server only checks the table against the rules
and logs a refused one; the game checks the signature against the public key built into it
(`src/remote/publicKey.ts`), so a table only the owner's private key signed ever applies, and a
changed file is served within a few seconds with no restart (cached 5 minutes on the way). The
game asks at boot with no ID (not on Yandex, nor where it sends no statistics), keeps the table
for later launches, and applies the freshest one in hand before the first battle, for the whole
launch; offline it runs on the kept table or its built-in numbers (`src/remote/remoteBoot.ts`).
Each battle's setup and replay carry the table in effect, so a replay re-runs with its own values.

Only these keys can change; anything else refuses the whole table:

- `waves.ramp`: waves per stage for stages 1-4 and on (`[6,7,8,9]` built in), 1-10 whole numbers 5-12, laid over the built-in ones index by index (`[5]` changes stage 1 only); under 5 the first battle is lost
- `meta.stageHpScale.<stage>`: that stage's enemy HP scale, 0.25-4; `endless.hpScale` likewise
- `meta.reward.perWave` / `perKills` / `winBonus` / `firstClear` / `stageStep`: crystal rewards
- `flags.chapterCards`, `flags.storyIntro`, `flags.pass`: feature flags (on when not set)
- `flags.events`, `flags.iap`, `flags.social`: the kill switches (on when not set; `docs/release.md` section 9)

A table is `{"id": "<label>", "set": {…}, "buckets": {"0-4": {…}}}`: `set` for everyone, and a
bucket range's set over it for the players whose install-ID hash (0-9, `bucketOf`) falls in it.
Events carry `bucket` and `cfg` (`id`, or `id:<range>` for a bucket arm); `npm run report --
--buckets` puts new players' conversion, play, run 2, first win and D1 side by side per arm.

### The owner's key (once)

The repo holds no key: `REMOTE_PUBLIC_KEY` is `null`, and the game asks for no table until it
is set. The tests make a throwaway key each run.

1. `node scripts/remoteConfig.mjs keygen <folder outside the repo>`: writes
   `remote-private.jwk` (keep it in the password manager, never in the repo; the script refuses a
   folder inside it) and `remote-public.jwk`, and prints the public key.
2. Paste the printed key into `src/remote/publicKey.ts` as `REMOTE_PUBLIC_KEY`, commit, and ship
   the builds once. From then on tables change without a build.

### Changing a number

```sh
# e.g. table.json: {"id":"ramp5","set":{"waves.ramp":[5,7,8,9]}}
node scripts/remoteConfig.mjs sign table.json <folder>/remote-private.jwk remote.json
node scripts/remoteConfig.mjs verify remote.json        # against the key built into the game
scp remote.json blightbloom:/home/deploy/potion-siege/data/remote.json
curl -s https://ps.gamestao.com/c | head -c 200          # served within 5 minutes
```

New launches take it (a player already in the game keeps their numbers until the next launch).
To go back, put a table with the old values, or remove the file (`ssh blightbloom 'rm
/home/deploy/potion-siege/data/remote.json'`): the server then answers 204 and the games drop
their kept table at their next launch. `remote.json` is not in the nightly backup; keep
`table.json` with the private key.

### The table inside the package (Playgama, Yandex; T08, 2026-12-13)

Playgama's site (no statistics to our collector, rule 1.2.5) and Yandex (its CSP admits no
request to our server) never ask `GET /c`. Their builds carry the signed table in the package
instead: `src/remote/bundled.json`, the envelope exactly as `sign` wrote it, or `null` for none.
It is read from a chunk of its own (not the main chunk) at boot and checked against the public
key just as a fetched table is; a table that does not verify, or a chunk that does not load
within the fetch timeout, leaves the game on its built-in numbers. It is not kept in storage,
does not count as fresh (an event missing from it is not taken as ended), and there is no
server time there, so events run on the device's clock. Every other build ignores the file and
keeps asking `GET /c`.

To change it, sign once and ship the same envelope both ways, then rebuild those two:

```sh
node scripts/remoteConfig.mjs sign table.json <folder>/remote-private.jwk remote.json
node scripts/remoteConfig.mjs verify remote.json
cp remote.json src/remote/bundled.json          # commit it: a signed table is no secret
scp remote.json blightbloom:/home/deploy/potion-siege/data/remote.json
npm run build:playgama && npm run build:yandex   # then upload both packages
```

Only the private key stays out of the repo; `src/remote/shippedTable.test.ts` fails the check when
the committed file is not an envelope the rules allow or, once `REMOTE_PUBLIC_KEY` is set, one
that key did not sign. A board run's overrides must be one of the two tables this server
served last (above), so a package whose table the server has moved past twice gets its
endless and weekly top-50 runs refused (`remote`) until the new package is live: put the same
table on the server, and upload the packages before changing it again.

### Limited-time events (S20, 2026-12-10)

A table may also carry `"events": [...]`, up to 4 limited-time events (`server/eventKeys.mjs`,
design in `ref/design/s20-events-pass.md`): an id (`[a-z0-9]{3,16}`), a kind (`lineup`, `tower`
or `rush`) with one of its three names, `from` and `to` as UTC times (`2027-01-11T00:00Z`, 1 to 14
days apart), the kind's battle `params` and coin `earn`, and a `shop` of 1-8 lines from the
catalog (crystals, shards, pouch, wood, silver, gold, badge; never coins), worth at most 1500
crystals bought out. Write `minCleared` 7 or more: the server takes 5 and 6, but the game loads
its events only after stage 7 (`LIVE_FROM`, T07), so a 5 or 6 shows from stage 7 all the same and
the table would say something the game does not do. Each event shows a day before `from`, and its shop stays open `claimHours`
(72) after `to`; no more than 2 events may be shown at once. The server and the signing script
refuse a table whose events break any of this; the game's main chunk only lets the list through.

**Install order.** A server from before S20 refuses any table with `events` (unknown field) and
answers 204, and a 204 makes every game drop its kept table. So:

1. Put the S20 server on the box first: four modules, `eventKeys.mjs` (new), `remoteKeys.mjs`,
   `remoteConfig.mjs` and `collector.mjs` (S19's two rune names plus S20's five: `event_open`,
   `event_run`, `event_buy`, `event_end`, `pass_claim`). The deploy on the push to `main` takes
   them ("Deploy from CI"; the `Dockerfile` copies `*.mjs`, so the new module needs no hand step),
   or copy them by hand and restart the collector. S20 changes none of the three hand files
   (`Dockerfile`, `docker-compose.yml`, `ci-deploy.sh`).
2. Check the box's hashes, both the files and the running image (LF line ends, as
   `tr -d '\r' < server/<f> | sha256sum` gives them here; the deploy's `box-sha256` lines must show
   the same). The list below is S20's, kept for the record: later work changed these files, and the
   current hashes are in docs/release.md section 7:

   ```
   7563023892d1d63109439147641df6e9ca196a630786a62a990ca18ad82f4fdd  eventKeys.mjs  (new; EVENT_HEROES has amber, comet, charm)
   02ceb16672fa3e1a37e85e309e4ea1a917b6c202607d9feb5eb957392125b308  remoteKeys.mjs  (events field)
   1d77273b75e34188e4ca54703cccd6910387ab293a1885fa85d37f595086cdaf  remoteConfig.mjs  (checks events, exposes Date)
   ae582d7525f65b4cf87698a82d80b3e05952082518c7eb2aef2ecf4ba5d27ef3  collector.mjs  (S19's 2 + S20's 5 event names)
   ```

   ```bash
   ssh blightbloom 'cd /home/deploy/potion-siege && sha256sum eventKeys.mjs remoteKeys.mjs remoteConfig.mjs collector.mjs'
   ssh blightbloom 'docker exec ps-collector sh -c "cd /app && sha256sum eventKeys.mjs remoteKeys.mjs remoteConfig.mjs collector.mjs"'
   curl -s -o /dev/null -D - https://ps.gamestao.com/c | grep -i expose   # Date, Age: the S20 remoteConfig.mjs runs
   ```

3. Only then sign and copy the first table with `events`, as under "Changing a number", and check
   `curl -s https://ps.gamestao.com/c` shows it (a 204 there means the box refused it: take the file
   away at once, the games drop their kept table on a 204).
   Give each event of the first season `"paidRuns": 1` in its `earn` (owner, 2026-12-10: one paying
   run a day, so a casual player's day still reaches the frontier; retuned from the `event_run`
   events after the first season). Left out, it is 3.

`GET /c` now also sends `Access-Control-Expose-Headers: Date, Age`, so a web build can read the
server's clock (`Date` plus `Age`: a cached answer is that much older) where its platform gives none.

**Event ids.** An id names one event for good: a player's coins and buys are kept under it. `sign`
keeps `eventIds.txt` beside the private key (one `id from` line per event it signed) and refuses
an id signed before with another `from`; the same event, same `from`, can be signed again, so a
running event rides along into the next table. Keep `eventIds.txt` with the key. `verify` prints
each event's preview, play and shop-close times in UTC and Beijing time; check them before the
`scp`. To end an event early, sign a table without it (or remove `remote.json`): a game that no
longer finds it ends it at once, turns the coins left into crystals (2 coins = 1) and keeps what
was bought.

## Deploy from CI

Every green push to `main` that touches more than docs deploys it (`.github/workflows/ci.yml`,
job `deploy-server`, before the web build goes out); a push that leaves the server unchanged
restarts nothing. CI sends the whole of `server/` the box runs: every `*.mjs` at its root and the
three files installed by hand, `Dockerfile`, `docker-compose.yml` and `ci-deploy.sh`.

The three hand-installed files are only **checked**, never copied: they say what runs and what is
mounted, so a leaked key that could change them could take the box. Root owns the `Dockerfile` and
`docker-compose.yml` in `/home/deploy/potion-siege`; the live script is
`/home/deploy/potion-siege-ci-deploy.sh`, outside the deploy target. Before it touches anything,
the script compares each with the one sent and, when one differs, stops with both hashes:

```
Dockerfile: installed 3f2a…, this commit's 9c41…
install by hand first, then rerun the job (server/README.md "Deploy from CI"): Dockerfile
```

So install them (below) before a push that changes them reaches `main`, or rerun the job
(`gh run rerun --failed`) once they are in.

The modules are the only thing CI changes. The script takes from the archive only plain
`<name>.mjs` files at its root (letters and digits, 32 at most, `collector.mjs` among them), and
the `Dockerfile` copies `*.mjs`, so a new module needs no hand install. A deploy first lays the new
modules out in `/home/deploy/potion-siege/.next` and copies the ones they replace to `.prev`; a
failure there (a full disk) stops it with the live modules untouched. Then it moves the new ones
into place (a module no longer sent goes), rebuilds the collector alone (`docker compose up -d
--build --no-deps collector`) and, once it is healthy, brings up the tunnel and the backup (which
is recreated, as it runs the same image). When the new collector is not healthy within a minute,
or its image does not hold exactly the modules sent (the 2026-12-04 outage), the old modules go
back, the collector is rebuilt from them and the job fails.

After every run, deploy or not, the script hashes each file sent where it now lives (the modules in
the target, the three in their installed places) and prints `box-sha256 <sha256> <name>` for each;
it fails itself when one differs or the running image's `/app/*.mjs` are not the modules. CI then
looks for each file's line with **its own commit's** hash and fails the job, naming the file, when
one is missing: a green deploy means the box holds this commit's `server/`, byte for byte.
`server/test/deploy.test.ts` keeps the CI step, the compose file and the imports in line;
`server/test/deployScript.test.ts` runs the script against a stand-in `docker`.

CI holds an ssh key (`D:\cloud\potion_siege_ci_ed25519`, the only readable copy; the private
half is the repo Secret `SERVER_DEPLOY_KEY`) that can do one thing on the box: it is registered
in `/home/deploy/.ssh/authorized_keys` as
`command="/home/deploy/potion-siege-ci-deploy.sh",restrict ssh-ed25519 AAAA... potion-siege-ci`,
so whatever it asks for, sshd runs `ci-deploy.sh` as `deploy`, with no pty and no forwarding
(checked 2026-10-16: `cat /etc/shadow; id` runs the script instead, which rejects the empty
stdin, and `ssh -tt` gets `PTY allocation request failed`). Repo Variables:
`SERVER_DEPLOY_ENABLED=true`, `SERVER_SSH_KNOWN_HOSTS` (the box's ed25519 host key line, checked
against `/etc/ssh/ssh_host_ed25519_key.pub`).

### Installing the hand files

From the repo root, with the commit to be pushed checked out. `tr -d '\r'` makes the copy the same
bytes CI sends (git on Windows checks out CRLF). Each file goes through a temp file: on the box
`sudo` gets no stdin, so `sudo install … /dev/stdin` fails with `No such file or directory`.
Installing changes nothing that runs: the next deploy starts what they describe. Do not run
`docker compose up` by hand after a new compose file; let the deploy do it with the modules it
needs (the backup runs `backup.mjs` from the collector's image).

```bash
tr -d '\r' < server/ci-deploy.sh | ssh blightbloom 't=$(mktemp) && cat > $t && sudo install -o deploy -g deploy -m 700 $t /home/deploy/potion-siege-ci-deploy.sh; rm -f $t'
for f in Dockerfile docker-compose.yml; do
  tr -d '\r' < server/$f | ssh blightbloom "t=\$(mktemp) && cat > \$t && sudo install -o root -g root -m 644 \$t /home/deploy/potion-siege/$f; rm -f \$t"
done
```

Then check, every time, that the box holds them (two outages came from a push before this held):
the two lists must match line for line.

```bash
for f in Dockerfile docker-compose.yml ci-deploy.sh; do echo "$(tr -d '\r' < server/$f | sha256sum | cut -d' ' -f1) $f"; done
ssh blightbloom 'cd /home/deploy && for f in potion-siege/Dockerfile potion-siege/docker-compose.yml potion-siege-ci-deploy.sh; do echo "$(sha256sum < $f | cut -d" " -f1) $f"; done'
```

The backup folder is made by `ci-deploy.sh` (`ps-backup` writes there as uid 1000, so it must not
be root-owned): `ssh blightbloom 'sudo install -d -o deploy -g deploy /home/deploy/potion-siege/backups'`
does it by hand.

## The tunnel

Remotely managed (Cloudflare Zero Trust → Networks → Tunnels): its one public hostname is
`ps.gamestao.com` → `http://collector:8787`, and Cloudflare keeps the proxied (orange) DNS
record for it. The box keeps the connector token in `/home/deploy/potion-siege/.env`, which the
deploy never touches and refuses to run without:

```bash
ssh blightbloom 'umask 077; cat > /home/deploy/potion-siege/.env; chown deploy:deploy /home/deploy/potion-siege/.env'
# then paste one line, PS_TUNNEL_TOKEN=<the connector token>, and press Ctrl-D
```

## When it is down

https://ps.gamestao.com/health not answering 200 means the game's telemetry, save copies and
leaderboards are off; the game itself plays on (its save stays on the device).
Cloudflare answers **530** when the tunnel has no collector behind it, **502** when the collector
is up but does not answer.

1. Look, read-only:

   ```bash
   ssh blightbloom 'cd /home/deploy/potion-siege && docker compose ps && docker logs --tail 30 ps-collector && docker logs --tail 10 ps-tunnel && df -h .'
   ```

2. Find what changed. A deploy is the usual cause: the last `deploy-server` job's log (`gh run
   list --workflow ci.yml -L 3`, then `gh run view <id> --log-failed`) shows what was sent and
   each `box-sha256` line. Compare the box's hand files with `main`'s ("Installing the hand
   files": the two lists).
3. Mend by putting back what worked, not by fixing on the box: a hand file that differs is
   installed from `main`, then `gh run rerun --failed`; a module that crashes the collector is
   reverted on `main` and pushed (CI deploys the revert). Keep a copy of any file replaced on
   the box (`sudo cp -a <f> /root/ps-prev-YYYYMMDD/`).
4. Disk full: `/health` says `unhealthy` before writes fail (256 MB left). The usual growers are
   `data/replays` (1 GiB cap), the event files (8 GiB cap) and `backups` (30 days); docker's own
   (`docker system df`) is shared with daydayup's projects, so prune only `potion-siege` images.
5. Lost or broken data: restore into an empty folder first ("Backups"), check what it holds, then
   put the files back by hand.
6. Write it down below: what broke, for how long, the cause, and what now stops it happening
   again.

### 2026-10-31: the image lacked leaderboard.mjs (about 20 minutes)

A push carried the leaderboards (`leaderboard.mjs`, imported by `collector.mjs`) while the box
still held the hand-installed `Dockerfile` of before, which copied a fixed list of modules. CI's
deploy built an image without the new module; `ps-collector` crash-looped on the missing import and
ps.gamestao.com answered 530 for about 20 minutes (telemetry, save copies and boards off). Mended by
installing `Dockerfile`, `docker-compose.yml` and `ci-deploy.sh` by hand and rerunning the deploy.
Cause: the hand install was a step to remember, and nothing compared the box with the commit
before the push.

### 2026-12-04: the image lacked cgToken.mjs and eventFiles.mjs (2 minutes)

The push of 16c315b went out after "server installed", but the box still held the 2026-11-01
`Dockerfile` and deploy script. The image built from it lacked `cgToken.mjs` and `eventFiles.mjs`;
ps.gamestao.com answered 530 from 15:11 to 15:13 UTC. Mended by installing the three files by hand
(the old ones kept in `/root/ps-prev-20261204`) and `gh run rerun --failed`. Since then the
`Dockerfile` copies `*.mjs`, so a new module needs no hand install. Cause: the same as on 10-31;
the word that the install was done stood in for a check of the box.

### What stops them now (2026-12-08)

- CI sends the hand-installed files with each deploy, and `ci-deploy.sh` refuses, before touching
  anything, when the box's differ from the commit's: a push before the install fails the job and
  leaves the running collector alone, instead of building a broken image.
- The script checks that the running image holds exactly the modules sent and puts the old ones
  back when not, so a `Dockerfile` that leaves a module out cannot stay live.
- After each run CI compares the box's hash of every file with its own commit's and turns red on
  any difference.
- Before a push that changes a hand file: install, then compare the two hash lists yourself, even
  when told the install is done.
