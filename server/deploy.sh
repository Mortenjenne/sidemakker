#!/usr/bin/env bash
# Puts one version live, named after its commit. If it doesn't answer as it should, the version
# before it comes back by itself, and this script fails, so GitHub tells us.
source "$(dirname "$0")/lib.sh"

version=${1:-}
[[ $version =~ ^[0-9a-f]{40}$ ]] || { echo "A version is a commit with 40 letters and digits" >&2; exit 2; }
image=$IMAGE:$version

exec 9>"$HERE/.deploy-lock"
flock -n 9 || { echo "Another version is on its way" >&2; exit 3; }

if [ "${PULL:-yes}" = yes ]; then docker pull --quiet "$image" >/dev/null; fi
docker image inspect "$image" >/dev/null

# Locked down: nothing can be written, no special rights, and only its own closed network.
run_app() {
  docker run --detach --name "$NAME" --restart unless-stopped \
    --network "$NETWORK" --ip "$ADDRESS" --env-file "$APP_SETTINGS" \
    --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges \
    --memory 512m --pids-limit 200 --log-opt max-size=10m --log-opt max-file=3 "$image" >/dev/null
}

"$HERE/backup.sh"

say "Bringing the database up to date"
docker run --rm --network "$NETWORK" --env-file "$MIGRATE_SETTINGS" --read-only --cap-drop ALL \
  --security-opt no-new-privileges "$image" node scripts/migrate.mjs

has_previous=no
if docker container inspect "$NAME" >/dev/null 2>&1; then
  docker rm --force "$NAME-previous" >/dev/null 2>&1 || true
  docker stop --time 10 "$NAME" >/dev/null
  docker rename "$NAME" "$NAME-previous"
  # A stopped container still holds on to its address.
  docker network disconnect "$NETWORK" "$NAME-previous"
  has_previous=yes
fi

go_back() {
  say "Version $version did not pass. Its last words:"
  docker logs --tail 20 "$NAME" 2>&1 || true
  docker rm --force "$NAME" >/dev/null 2>&1 || true
  if [ "$has_previous" = yes ]; then
    docker network connect --ip "$ADDRESS" "$NETWORK" "$NAME-previous"
    docker rename "$NAME-previous" "$NAME"
    docker start "$NAME" >/dev/null
    if "$HERE/check.sh"; then say "The version before it is back"; else say "THE VERSION BEFORE IT DOES NOT ANSWER EITHER"; fi
  else
    say "There was no version before it to go back to"
  fi
  exit 1
}

say "Starting version $version"
run_app || go_back
"$HERE/check.sh" "$version" || go_back

say "Version $version is live"
docker image prune --all --force --filter "label=app=sidemakker" --filter until=720h >/dev/null 2>&1 || true
