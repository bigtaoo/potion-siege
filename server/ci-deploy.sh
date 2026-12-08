#!/bin/sh
# The only command CI's deploy key may run on blightbloom: it reads a tar.gz of server/ from stdin,
# takes the collector's modules out of it (plain `<name>.mjs` files at its root, nothing else),
# puts them in /home/deploy/potion-siege and rebuilds the collector alone. The new modules and a
# copy of the ones they replace (.prev) are both made aside before any live file is touched, so a
# deploy that fails there leaves the collector and the last good copy as they were; when the new
# collector does not come up healthy, or its image does not hold the modules sent, the ones before
# go back and it is rebuilt from them. `.github/workflows/ci.yml`'s deploy-server job sends it;
# server/README.md "Deploy from CI" says how it is installed.
#
# The key is registered in /home/deploy/.ssh/authorized_keys as
#   command="/home/deploy/potion-siege-ci-deploy.sh",restrict ssh-ed25519 AAAA... potion-siege-ci
# so sshd runs this script whatever the key's holder asks for, as `deploy` (never root), with
# no pty and no forwarding. The live copy sits outside the deploy target, so a deploy can never
# replace it; editing this file changes nothing on the box until it is installed again.
# `.env` is never read or written, but for checking that the tunnel's token is there.
#
# The Dockerfile and docker-compose.yml decide what runs and with which mounts, so they never
# come from CI: they are installed by hand, root-owned. CI sends them along with this script
# only so they can be checked: when any of the three differs from the installed copy, nothing is
# touched and the deploy fails naming them, to be installed by hand (the outages of 2026-10-31 and
# 2026-12-04 were a push that needed a Dockerfile the box did not have yet). At the end every file
# sent is hashed again on the box, and in ps-collector's image, and listed as
# `box-sha256 <sha256> <name>`; CI fails unless each matches its own copy.
set -eu

TARGET="$HOME/potion-siege"
SELF="$HOME/potion-siege-ci-deploy.sh"
# a module's name: letters and digits, .mjs, at the archive's root (the Dockerfile copies *.mjs)
NAME='^[A-Za-z][A-Za-z0-9]*\.mjs$'
# the files installed by hand that the payload must match
HAND='Dockerfile docker-compose.yml ci-deploy.sh'
MAX_FILES=32
# the collector is ~100 KB; anything near this is not it
MAX_PAYLOAD=1048576
PREV="$TARGET/.prev"
NEXT="$TARGET/.next"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE" "$NEXT" "$PREV.new"' EXIT

abort() { echo "$1, aborting" >&2; exit 1; }

mkdir "$STAGE/in"
head -c "$MAX_PAYLOAD" > "$STAGE/payload.tgz"
LIST="$(tar tzf "$STAGE/payload.tgz")" || abort "payload is not a tar.gz"
# one name a line; NAME lets through no space and no glob character, so $FILES splits safely
FILES="$(printf '%s\n' "$LIST" | grep -E "$NAME" | sort -u || true)"
n="$(printf '%s\n' "$FILES" | grep -c . || true)"
[ "$n" -le "$MAX_FILES" ] || abort "payload holds $n modules, more than $MAX_FILES"
printf '%s\n' "$FILES" | grep -qx 'collector\.mjs' || abort "payload has no collector.mjs"
for h in $HAND; do
  printf '%s\n' "$LIST" | grep -Fqx "$h" || abort "payload has no $h to check against the installed one"
done
# shellcheck disable=SC2086 # FILES and HAND split into their names on purpose
tar xzf "$STAGE/payload.tgz" -C "$STAGE/in" --no-same-owner --no-same-permissions $FILES $HAND ||
  abort "payload's files would not extract"
for f in $FILES $HAND; do
  [ -f "$STAGE/in/$f" ] && [ ! -L "$STAGE/in/$f" ] || abort "payload's $f is not a plain file"
done

# where a file of the payload lives on the box
installed() { if [ "$1" = ci-deploy.sh ]; then echo "$SELF"; else echo "$TARGET/$1"; fi; }
sum() { sha256sum 2>/dev/null < "$1" | cut -d' ' -f1; }

differ=""
for h in $HAND; do
  cmp -s "$STAGE/in/$h" "$(installed "$h")" && continue
  differ="$differ $h"
  echo "$h: installed $(sum "$(installed "$h")" || true), this commit's $(sum "$STAGE/in/$h")" >&2
done
[ -z "$differ" ] ||
  abort "install by hand first, then rerun the job (server/README.md \"Deploy from CI\"):$differ"
grep -q "^PS_TUNNEL_TOKEN=..*" "$TARGET/.env" 2>/dev/null ||
  abort "PS_TUNNEL_TOKEN is missing or empty in $TARGET/.env (server/README.md)"
# created here, as deploy, so the bind mounts are not created root-owned by docker
mkdir -p "$TARGET/data" "$TARGET/backups"

healthy() { [ "$(docker inspect -f '{{.State.Health.Status}}' ps-collector 2>/dev/null)" = healthy ]; }
running() { [ "$(docker inspect -f '{{.State.Status}}' "$1" 2>/dev/null)" = running ]; }
up() { healthy && running ps-tunnel && running ps-backup; }

# the modules on the box now, one name a line
live() { for f in "$TARGET"/*.mjs; do [ -f "$f" ] && basename "$f"; done; return 0; }

# the image ps-collector runs holds exactly the modules sent, byte for byte
# shellcheck disable=SC2086
in_image() {
  [ "$(docker exec ps-collector sh -c 'cd /app && sha256sum *.mjs' 2>/dev/null | sort -k2)" = "$(cd "$STAGE/in" && sha256sum $FILES | sort -k2)" ]
}

same() {
  [ "$(live | sort)" = "$FILES" ] || return 1
  for f in $FILES; do cmp -s "$STAGE/in/$f" "$TARGET/$f" || return 1; done
  in_image
}

# The collector alone is rebuilt; then the tunnel and the backup start when they are not running,
# and the backup is recreated when the image it shares with the collector changed.
rebuild() {
  (cd "$TARGET" && docker compose up -d --build --no-deps collector) || return 1
  for _ in $(seq 1 30); do
    healthy && { (cd "$TARGET" && docker compose up -d --no-deps tunnel backup) && return 0; return 1; }
    sleep 2
  done
  return 1
}

# Every file sent, hashed again where it now lives, for CI to compare; and the backup's last pass,
# which only informs (it is off until the bucket is set up).
report() {
  bad=""
  for f in $FILES $HAND; do
    s="$(sum "$(installed "$f")" || true)"
    [ "$s" = "$(sum "$STAGE/in/$f")" ] || bad="$bad $f"
    echo "box-sha256 $s $f"
  done
  in_image || bad="$bad (ps-collector's image)"
  echo "ps-backup $(docker inspect -f '{{.State.Health.Status}}' ps-backup 2>/dev/null || echo missing);" \
    "last pass $(head -c 300 "$TARGET/backups/status.json" 2>/dev/null || echo none)"
  [ -z "$bad" ] || abort "the box does not hold what was sent:$bad"
}

# Every push to main runs this job; a push that does not change the collector restarts nothing.
if same && up; then
  echo "unchanged, ps-collector healthy, ps-tunnel and ps-backup running"
  report
  exit 0
fi

# The new modules and a copy of what runs now are made aside first (on the target's disk, so the
# swap below only renames): should that fail (a full disk), set -e stops here with the live modules
# and the .prev of before untouched.
rm -rf "$NEXT" "$PREV.new"
mkdir "$NEXT" "$PREV.new"
for f in $FILES; do
  cp "$STAGE/in/$f" "$NEXT/$f"
  chmod 644 "$NEXT/$f"
done
for f in $(live); do cp -p "$TARGET/$f" "$PREV.new/$f"; done
rm -rf "$PREV"
mv "$PREV.new" "$PREV"

# set -e does not reach into a function called in a condition, so these say every failure themselves
# the new modules in place of the live ones (a module no longer sent goes)
swap_in() {
  for f in $(live); do rm -f "$TARGET/$f" || return 1; done
  for f in $FILES; do mv "$NEXT/$f" "$TARGET/$f" || return 1; done
}
# the modules of before in place of whatever is live now
put_back() {
  for f in $(live); do rm -f "$TARGET/$f" || return 1; done
  for f in "$PREV"/*.mjs; do
    [ -f "$f" ] || continue
    cp -p "$f" "$TARGET/" || return 1
  done
}

if ! swap_in; then
  put_back || echo "the modules before did not all go back either; $PREV holds them" >&2
  abort "the new modules would not go in"
fi

if rebuild && up && in_image; then
  echo "ps-collector healthy, ps-tunnel and ps-backup running"
  report
  exit 0
fi
docker logs --tail 30 ps-collector || true
docker logs --tail 15 ps-tunnel || true
docker logs --tail 15 ps-backup || true
echo "the new collector did not come up (or its image lacks the modules sent); putting back the one before" >&2
if [ -z "$(ls "$PREV"/*.mjs 2>/dev/null)" ]; then
  echo "there was no collector before to put back" >&2
elif ! put_back; then
  echo "the modules before did not all go back; $PREV holds them" >&2
elif rebuild && up; then
  echo "the collector before is back, healthy" >&2
else
  echo "the collector before did not come up either" >&2
fi
exit 1
