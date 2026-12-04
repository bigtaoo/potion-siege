# Telemetry collector (ps.gamestao.com)

`scripts/collector.mjs` in a container on the box daydayup owns (Hetzner `blightbloom`,
62.238.1.182; ssh alias `blightbloom`). It shares nothing with daydayup, Holy Kicker or fight but
the machine: its own compose project in `/home/deploy/potion-siege` (this folder), its own
network. Two containers: `ps-collector` (128 MB, no published port) and `ps-tunnel`
(cloudflared). The box's ports 80/443 are daydayup's Caddy, so the way in is a Cloudflare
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
battle in `data/replays` (`scripts/replayShelf.mjs`), a later upload of the same battle over the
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

`scripts/collectorLimits.mjs` charges each address from the request's headers, before a byte of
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

The `ps-backup` container gzips each finished day's `events-YYYY-MM-DD.ndjson` into
`/home/deploy/potion-siege/backups` at 03:00 UTC and deletes the copies older than
`PS_BACKUP_DAYS` (30 unless set in `.env`). They sit on the same disk: they guard against a
file deleted or broken by mistake, not against losing the box; copy them off now and then if that
matters. Replays are not backed up. A deletion request must clean the backups too, or wait out
the 30 days (privacy policy §8):

```bash
ssh blightbloom 'cd /home/deploy/potion-siege/backups && for f in events-*.ndjson.gz; do gzip -dc "$f" | grep -v "\"<id>\"" | gzip > "$f.new" && mv "$f.new" "$f"; done'
```

## Save copies

The game also keeps a copy of each player's save here, whatever their statistics choice
(`src/save/`, privacy policy §2): `POST /s` replaces the copy a device made under its random id
when it brings the same secret (`scripts/saveVault.mjs`). A signed-in account (`pg-`, `cg-`, `gc-`
and the 16 hex digits the game hashes from the portal's user id) is bound to the device that first
wrote a copy for it: only that device's copies become the account's, and `POST /s/get` with
`{acct, id, token}` hands the account's copy back only to that device (any device gets its own
copy back; 204 otherwise). A CrazyGames player may also bring the portal's signed user token
(`cg`, `scripts/cgToken.mjs`): a valid token of that account reads it from any device and, on
`POST /s`, binds the account to the device that sent it. Tokens are taken only once
`CG_GAME_ID` in `scripts/cgToken.mjs` holds the game's CrazyGames id (or the compose file sets
`COLLECTOR_CG_GAME_ID`). Accounts named before the binding (`acct-<hash>.json`, no host) stay with
the device whose copy they name; `GET /s?acct=` of the old games now answers 204. One
`<id>.json` per device and owner and one `acct-<host>-<hash>.json` per account in `data/saves`,
each deleted 14 months after its last change (`KEEP_MONTHS`). The nightly backup does not copy them.

## Leaderboards

The web, CrazyGames and iOS builds rank players here (`scripts/leaderboard.mjs`, `src/board/`;
Playgama ranks through Bridge when its SaaS leaderboards are set up): `POST /l` with a save copy's
id and secret puts the scores of the copy the server already holds on the `endless` (best wave)
and `stars` (total stars) boards, never a number from the request, and refuses (422) a save no one
could have played. `GET /l?board=endless&n=10&me=<id>` hands back the top rows, each a short tag
hashed from the id and the score, and the asking player's own row. One `<board>.json` per board in
`data/boards`; an entry not posted for 14 months goes. The nightly backup does not copy them.

## Deploy from CI

Every green push to `main` deploys it (`.github/workflows/ci.yml`, job `deploy-server`, before
the web build goes out); a push that leaves the collector unchanged restarts nothing. CI sends
the collector's modules (`collector.mjs` and every `scripts/*.mjs` it imports; the tar line in
`ci.yml`, which `src/analytics/deploy.test.ts` keeps equal to that set) and nothing else: the
`Dockerfile` and `docker-compose.yml` say what runs and what is mounted, so a leaked key that
could send them could take the box. They are installed by hand, and `ci-deploy.sh` refuses to
build unless both hash to the values written in it (`src/analytics/deploy.test.ts` keeps those
equal to this folder's copies). The script takes from the archive only plain `<name>.mjs` files
at its root (letters and digits, 32 at most, `collector.mjs` among them) and the `Dockerfile`
copies `*.mjs`, so a new module needs no hand install.

A deploy first lays the new modules out in `/home/deploy/potion-siege/.next` and copies the ones
they replace to `.prev`; a failure there (a full disk) stops it with the live modules and the
`.prev` of before untouched. Then it moves the new ones into place (a module no longer sent goes),
and rebuilds the collector alone
(`docker compose up -d --build --no-deps collector`; the tunnel and the backup keep running, or
start when they were not). When the new collector is not healthy within a minute, the old
modules go back, the collector is rebuilt from them and the job fails
(`src/analytics/deployScript.test.ts` runs the script against a stand-in `docker`).

CI holds an ssh key (`D:\cloud\potion_siege_ci_ed25519`, the only readable copy; the private
half is the repo Secret `SERVER_DEPLOY_KEY`) that can do one thing on the box: it is registered
in `/home/deploy/.ssh/authorized_keys` as
`command="/home/deploy/potion-siege-ci-deploy.sh",restrict ssh-ed25519 AAAA... potion-siege-ci`,
so whatever it asks for, sshd runs `ci-deploy.sh` as `deploy`, with no pty and no forwarding
(checked 2026-10-16: `cat /etc/shadow; id` runs the script instead, which rejects the empty
stdin, and `ssh -tt` gets `PTY allocation request failed`). Repo Variables:
`SERVER_DEPLOY_ENABLED=true`, `SERVER_SSH_KNOWN_HOSTS` (the box's ed25519 host key line, checked
against `/etc/ssh/ssh_host_ed25519_key.pub`).

The live script sits outside the deploy target so a deploy cannot replace it; after editing
`ci-deploy.sh`, install it again. The file goes through a temp file first: on the box `sudo`
gets no stdin, so `sudo install … /dev/stdin` fails with `No such file or directory`.

```bash
tr -d '\r' < server/ci-deploy.sh | ssh blightbloom 't=$(mktemp) && cat > $t && sudo install -o deploy -g deploy -m 700 $t /home/deploy/potion-siege-ci-deploy.sh; rm -f $t'
```

After editing the `Dockerfile` or `docker-compose.yml` (and so the hashes in `ci-deploy.sh`),
install all three by hand before the push reaches `main`; root owns the two, so nothing running
as `deploy` can change them. Installing them changes nothing that runs: the next deploy builds
with them. An old script with the new `Dockerfile` refuses to deploy (hash), so install the
script and the `Dockerfile` together. Then create the backup folder once:
`ssh blightbloom 'sudo install -d -o deploy -g deploy /home/deploy/potion-siege/backups'`
(`ci-deploy.sh` also makes it; `ps-backup` writes there as uid 1000, so not root-owned).

```bash
for f in Dockerfile docker-compose.yml; do
  tr -d '\r' < server/$f | ssh blightbloom "t=\$(mktemp) && cat > \$t && sudo install -o root -g root -m 644 \$t /home/deploy/potion-siege/$f; rm -f \$t"
done
ssh blightbloom 'cd /home/deploy/potion-siege && sha256sum Dockerfile docker-compose.yml'
```

## The tunnel

Remotely managed (Cloudflare Zero Trust → Networks → Tunnels): its one public hostname is
`ps.gamestao.com` → `http://collector:8787`, and Cloudflare keeps the proxied (orange) DNS
record for it. The box keeps the connector token in `/home/deploy/potion-siege/.env`, which the
deploy never touches and refuses to run without:

```bash
ssh blightbloom 'umask 077; cat > /home/deploy/potion-siege/.env; chown deploy:deploy /home/deploy/potion-siege/.env'
# then paste one line, PS_TUNNEL_TOKEN=<the connector token>, and press Ctrl-D
```
