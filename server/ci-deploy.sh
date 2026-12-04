#!/bin/sh
# The only command CI's deploy key may run on blightbloom: it reads a tar.gz from stdin, takes
# the collector's modules out of it (plain `<name>.mjs` files at its root, nothing else,
# whatever else the archive holds), puts them in /home/deploy/potion-siege and rebuilds the
# collector alone. The files it replaces are kept in .prev first: when the new collector does not
# come up healthy they go back and it is rebuilt from them. `.github/workflows/ci.yml`'s
# deploy-server job sends it; server/README.md says how it is installed.
#
# The key is registered in /home/deploy/.ssh/authorized_keys as
#   command="/home/deploy/potion-siege-ci-deploy.sh",restrict ssh-ed25519 AAAA... potion-siege-ci
# so sshd runs this script whatever the key's holder asks for, as `deploy` (never root), with
# no pty and no forwarding. The live copy sits outside the deploy target, so a deploy can never
# replace it; editing this file changes nothing on the box until it is installed again.
# `.env` is never read or written.
#
# The Dockerfile and docker-compose.yml decide what runs and with which mounts, so they never
# come from CI: they are installed by hand (server/README.md) and must hash to the values below,
# which src/analytics/deploy.test.ts keeps equal to server/'s copies. Changing either file means
# installing it and this script again, by hand.
set -eu

TARGET="$HOME/potion-siege"
DOCKERFILE_SHA256=599646e8e8d4bc076454877d98bf326b311392140106bac6d33aa27fc323de72
COMPOSE_SHA256=8822f604a44e35b948f6fea22a0e886dc2697634a519b2d69b042d007c1567db
# a module's name: letters and digits, .mjs, at the archive's root (the Dockerfile copies *.mjs)
NAME='^[A-Za-z][A-Za-z0-9]*\.mjs$'
MAX_FILES=32
# the collector is ~50 KB; anything near this is not it
MAX_PAYLOAD=1048576
PREV="$TARGET/.prev"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

abort() { echo "$1, aborting" >&2; exit 1; }

mkdir "$STAGE/in"
head -c "$MAX_PAYLOAD" > "$STAGE/payload.tgz"
LIST="$(tar tzf "$STAGE/payload.tgz")" || abort "payload is not a tar.gz"
# one name a line; NAME lets through no space and no glob character, so $FILES splits safely
FILES="$(printf '%s\n' "$LIST" | grep -E "$NAME" | sort -u || true)"
n="$(printf '%s\n' "$FILES" | grep -c . || true)"
[ "$n" -le "$MAX_FILES" ] || abort "payload holds $n modules, more than $MAX_FILES"
printf '%s\n' "$FILES" | grep -qx 'collector\.mjs' || abort "payload has no collector.mjs"
# shellcheck disable=SC2086 # FILES splits into its names on purpose
tar xzf "$STAGE/payload.tgz" -C "$STAGE/in" --no-same-owner --no-same-permissions $FILES ||
  abort "payload's modules would not extract"
for f in $FILES; do
  [ -f "$STAGE/in/$f" ] && [ ! -L "$STAGE/in/$f" ] || abort "payload's $f is not a plain file"
done

hash_ok() {
  [ "$(sha256sum "$TARGET/$1" 2>/dev/null | cut -d' ' -f1)" = "$2" ] ||
    abort "$TARGET/$1 is not the one installed by hand (sha256 $2)"
}
hash_ok Dockerfile "$DOCKERFILE_SHA256"
hash_ok docker-compose.yml "$COMPOSE_SHA256"
grep -q "^PS_TUNNEL_TOKEN=..*" "$TARGET/.env" 2>/dev/null ||
  abort "PS_TUNNEL_TOKEN is missing or empty in $TARGET/.env (server/README.md)"
# created here, as deploy, so the bind mounts are not created root-owned by docker
mkdir -p "$TARGET/data" "$TARGET/backups"

healthy() { [ "$(docker inspect -f '{{.State.Health.Status}}' ps-collector 2>/dev/null)" = healthy ]; }
running() { [ "$(docker inspect -f '{{.State.Status}}' "$1" 2>/dev/null)" = running ]; }
up() { healthy && running ps-tunnel && running ps-backup; }

# the modules on the box now, one name a line
live() { for f in "$TARGET"/*.mjs; do [ -f "$f" ] && basename "$f"; done; return 0; }

same() {
  [ "$(live | sort)" = "$FILES" ] || return 1
  for f in $FILES; do cmp -s "$STAGE/in/$f" "$TARGET/$f" || return 1; done
}

# the collector alone is rebuilt; the tunnel and the backup keep running (or start when they are not)
rebuild() {
  (cd "$TARGET" && docker compose up -d --build --no-deps collector) || return 1
  for _ in $(seq 1 30); do
    healthy && { (cd "$TARGET" && docker compose up -d --no-recreate tunnel backup) && return 0; return 1; }
    sleep 2
  done
  return 1
}

# Every push to main runs this job; a push that does not change the collector restarts nothing.
if same && up; then
  echo "unchanged, ps-collector healthy, ps-tunnel and ps-backup running"
  exit 0
fi

# keep what runs now, then put the new modules in its place (a module no longer sent goes)
rm -rf "$PREV"
mkdir "$PREV"
for f in $(live); do cp -p "$TARGET/$f" "$PREV/$f"; done
for f in $(live); do rm -f "$TARGET/$f"; done
for f in $FILES; do
  cp "$STAGE/in/$f" "$TARGET/$f"
  chmod 644 "$TARGET/$f"
done

if rebuild && up; then
  echo "ps-collector healthy, ps-tunnel and ps-backup running"
  exit 0
fi
docker logs --tail 30 ps-collector || true
docker logs --tail 15 ps-tunnel || true
docker logs --tail 15 ps-backup || true
echo "the new collector did not come up; putting back the one before" >&2
if [ -n "$(ls "$PREV"/*.mjs 2>/dev/null)" ]; then
  for f in $(live); do rm -f "$TARGET/$f"; done
  cp -p "$PREV"/*.mjs "$TARGET/"
  if rebuild && up; then echo "the collector before is back, healthy" >&2
  else echo "the collector before did not come up either" >&2; fi
fi
exit 1
