#!/usr/bin/env bash
# Puts one version live, named after its commit. If it doesn't answer as it should, or anything
# stops halfway, the version before it comes back by itself, and this script fails, so GitHub tells us.
#
# The work goes on by itself on the server, so a lost connection can't stop it in the middle. What
# the programs say is kept in a log on the server, because it can hold names and addresses, and
# GitHub shows its logs to everyone. Only the fixed sentences from "tell" are passed on.
source "$(dirname "$0")/lib.sh"

version=${1:-}
[[ $version =~ ^[0-9a-f]{40}$ ]] || { echo "A version is a commit with 40 letters and digits" >&2; exit 2; }

if [ "${2:-}" != "--work" ]; then
  mkdir -p "$LOG_FOLDER"
  name=$LOG_FOLDER/$(date -u +%Y%m%dT%H%M%S%N)
  touch "$name.told"
  TOLD=$name.told setsid "$HERE/deploy.sh" "$version" --work </dev/null >"$name.log" 2>&1 &
  work=$!
  tail --pid="$work" --lines=+1 --follow "$name.told" 2>/dev/null || true
  code=0
  wait "$work" || code=$?
  [ "$code" = 0 ] || echo "It failed. The reason is in the newest log on the server"
  find "$LOG_FOLDER" -type f \( -name '*.log' -o -name '*.told' \) -mtime +30 -delete
  exit "$code"
fi

tell() { say "$*"; echo "$(date -u +%H:%M:%S) $*" >>"$TOLD"; }

image=$IMAGE:$version
exec 9>"$HERE/.deploy-lock"
flock -n 9 || { tell "Another version is on its way"; exit 3; }

exists() { docker container inspect "$1" >/dev/null 2>&1; }
image_of() { docker container inspect --format '{{.Config.Image}}' "$1" 2>/dev/null || true; }
is_running() { [ "$(docker container inspect --format '{{.State.Running}}' "$1" 2>/dev/null)" = true ]; }

# Which image passed the check last. Written in one go, so it can't be half of a name.
passed=$LOG_FOLDER/passed
remember() { echo "$1" >"$passed.new" && mv "$passed.new" "$passed"; }

is_known_bad() { [ -s "$passed" ] && [ "$(cat "$passed")" != "$(image_of "$NAME")" ]; }

# Was the last time cut off? Then nothing good is running: either nothing at all, or an image that
# we know isn't the one that passed. Without a note about it, what is running is left alone.
was_cut_off() {
  if ! exists "$NAME"; then exists "$NAME-previous"; return; fi
  is_running "$NAME" || return 0
  exists "$NAME-previous" && is_known_bad
}

# Locked down: nothing can be written, no special rights, and only its own closed network.
is_ours=no
run_app() {
  is_ours=yes
  docker run --detach --name "$NAME" --restart unless-stopped \
    --network "$NETWORK" --ip "$ADDRESS" --env-file "$APP_SETTINGS" \
    --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges \
    --memory 512m --pids-limit 200 --log-opt max-size=10m --log-opt max-file=3 "$image" >/dev/null
}

# Every step may already have been done, or not, so a failure here must not stop the next one.
bring_back() {
  if exists "$NAME-previous" && { [ "$is_ours" = yes ] || ! exists "$NAME" || is_known_bad; }; then
    docker rm --force "$NAME" >/dev/null 2>&1 || true
    docker rename "$NAME-previous" "$NAME" || true
  elif [ "$is_ours" = yes ]; then
    # Only what this run started. The same version may have been live already.
    docker rm --force "$NAME" >/dev/null 2>&1 || true
  fi
  if ! exists "$NAME"; then
    tell "There is no version before it to go back to"
    return 1
  fi
  docker network connect --ip "$ADDRESS" "$NETWORK" "$NAME" 2>/dev/null || true
  docker start "$NAME" >/dev/null || true
  if "$HERE/check.sh" 9>&-; then
    remember "$(image_of "$NAME")"
    tell "The version before it is back"
  else
    tell "THE VERSION BEFORE IT DOES NOT ANSWER EITHER"
    return 1
  fi
}

is_switching=no
finish() {
  code=$?
  trap - EXIT
  trap '' HUP INT TERM PIPE
  if [ "$is_switching" = yes ]; then
    set +e
    code=1
    tell "Version $version did not pass"
    docker logs --tail 50 "$NAME" 2>&1
    bring_back
  fi
  exit "$code"
}
trap finish EXIT
trap 'exit 1' HUP INT TERM
trap '' PIPE

# By a power failure, for example.
if was_cut_off; then
  tell "The last time was cut off. Going back first"
  bring_back || true
fi

if [ "${PULL:-yes}" = yes ]; then docker pull --quiet "$image" >/dev/null; fi
docker image inspect "$image" >/dev/null

tell "Making a backup"
"$HERE/backup.sh"

tell "Bringing the database up to date"
docker run --rm --network "$NETWORK" --env-file "$MIGRATE_SETTINGS" --read-only --cap-drop ALL \
  --security-opt no-new-privileges "$image" node scripts/migrate.mjs

docker rm --force "$NAME-previous" >/dev/null 2>&1 || true
is_switching=yes
if exists "$NAME"; then
  docker stop --time 10 "$NAME" >/dev/null
  docker rename "$NAME" "$NAME-previous"
  # A stopped container still holds on to its address. If this fails, the new one can't get it.
  docker network disconnect "$NETWORK" "$NAME-previous" || true
fi

tell "Starting version $version"
run_app
# Without the lock, so that a check that is left behind can't hold up the next version.
"$HERE/check.sh" "$version" 9>&-
remember "$image"
is_switching=no

tell "Version $version is live"
docker image prune --all --force --filter "label=app=sidemakker" --filter until=720h >/dev/null 2>&1 || true
