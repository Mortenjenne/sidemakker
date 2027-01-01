#!/usr/bin/env bash
# Asks the running app if it is well. With a version, it must also be that one.
source "$(dirname "$0")/lib.sh"

version=${1:-}
url=http://$ADDRESS:3000
bad() { say "Check failed: $*"; exit 1; }
status() { curl --silent --output /dev/null --max-time 5 --write-out '%{http_code}' "${@:2}" "$url$1" || true; }

for _ in $(seq "${PATIENCE:-40}"); do
  health=$(curl --silent --max-time 3 "$url/health" || true)
  [[ $health == *'"database":"ok"'* ]] && break
  sleep 0.5
done
[[ $health == *'"database":"ok"'* ]] || bad "it doesn't answer, or can't reach the database"
[ -z "$version" ] || [[ $health == *"\"version\":\"$version\""* ]] || bad "another version is running"

start=$(curl --silent --max-time 5 "$url/" || true)
[[ $start == *'name="code"'* ]] || bad "the start page has no box for a code"
[ "$(status /plan/AAAAAAAA)" = 404 ] || bad "a wrong code doesn't give the page for a wrong code"
[ "$(status /laerer)" = 401 ] || bad "the teacher's page doesn't ask for a login"
login=$(curl --silent --max-time 5 "$url/laerer" || true)
[[ $login == *'name="password"'* ]] || bad "the login page has no box for a password"
made_up=$(printf 'A%.0s' {1..43})
[ "$(status /laerer --cookie "sidemakker=$made_up; __Host-sidemakker=$made_up")" = 401 ] || bad "a made-up key opens the teacher's page"

# Where the QR codes lead. It must be this very app, or a whole class would end up somewhere else.
shared=$(docker exec "$NAME" node -p 'process.env.APP_ADDRESS ?? ""')
if [ -z "$shared" ]; then
  say "APP_ADDRESS is missing from the app's settings, so there are no QR codes"
elif [ "$(curl --silent --max-time 5 "${shared%/}/health" || true)" != "$health" ]; then
  bad "APP_ADDRESS doesn't lead to this version of the app"
fi

# From inside the container, to be sure that a break-in there leads nowhere.
for target in $UNREACHABLE; do
  answer=$(docker exec "$NAME" node -e '
    const [host, port] = process.argv[1].split(":");
    const socket = require("node:net").connect({ host, port: Number(port) });
    const tell = (answer) => { console.log(answer); process.exit(); };
    socket.on("connect", () => tell("open"));
    socket.on("error", ({ code }) => tell(code));
    setTimeout(() => tell("silence"), 1500);
  ' "$target")
  case $answer in
    silence | ENETUNREACH | EHOSTUNREACH) ;;
    *) bad "the app can reach $target ($answer)" ;;
  esac
done
say "It answers as it should"
