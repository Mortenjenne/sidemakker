#!/usr/bin/env bash
# Plays through everything that happens on the server, in containers on this machine, also what
# must go wrong. Needs a finished build (pnpm build), Docker and an administrator's rights.
#   server/rehearsal.sh                 all of it
#   server/rehearsal.sh going-live      the first half, and that a good version goes live after it
#   server/rehearsal.sh staying-live    the rest, on a server of its own
# The gate runs the two halves at the same time, on two machines.
set -euo pipefail
part=${1:-all}
[[ $part =~ ^(all|going-live|staying-live)$ ]] || { echo "There is no part called that" >&2; exit 2; }
cd "$(dirname "$0")/.."

export NAME=sidemakker-rehearsal
work=$(mktemp -d)
export SIDEMAKKER_SETTINGS=$work/settings
RANGE=172.30.78
OUTSIDE=1.1.1
A=$(printf 'a%.0s' {1..40})
B=$(printf 'b%.0s' {1..40})
BROKEN=$(printf 'c%.0s' {1..40})
BAD_CHANGE=$(printf 'd%.0s' {1..40})

program=
clean_up() {
  [ -z "$program" ] || kill "$program" 2>/dev/null || true
  docker rm --force "$NAME" "$NAME-previous" "$NAME-db" "$NAME-other" >/dev/null 2>&1 || true
  iptables -D INPUT -i "br-${NAME:0:12}" -m conntrack --ctstate NEW -j DROP 2>/dev/null || true
  docker network rm "$NAME" >/dev/null 2>&1 || true
  for version in $A $B $BROKEN $BAD_CHANGE; do docker image rm --force "$NAME:$version" >/dev/null 2>&1 || true; done
  rm -rf "$work"
}
trap clean_up EXIT
clean_up
mkdir -p "$work"

step() { printf '\n== %s\n' "$*"; }
# Everything here is made up, so the logs may be shown.
fail() { tail -n 40 "$work"/logs/*.log >&2 || true; printf 'REHEARSAL FAILED: %s\n' "$*" >&2; exit 1; }
must_fail() { if "$@"; then fail "this should have failed: $*"; fi; }
running() { curl --silent --max-time 3 "http://$RANGE.10:3000/health"; }
# A version whose change to the database fails.
build_bad_change() {
  printf 'FROM %s\nUSER root\nRUN echo "select * from missing;" > db/migrations/999-bad.sql\nUSER node\n' "$NAME:$B" |
    docker build --quiet --tag "$NAME:$BAD_CHANGE" - >/dev/null
}
# Makes the teacher's account, or gives it a new password.
set_password() { docker exec -i "$NAME" node scripts/teacher.mjs; }
email=laerer@example.com
# A made-up key. The phone is connected anew with each password, so the same code can be used again.
phone=MADEUPMADEUPMADEUPMADEUPMADEUPMA
in_db() { docker exec -i "$NAME-db" psql -U postgres -v ON_ERROR_STOP=1 -qtA "$@"; }

step "A server with a database, another app and another program"
password=$(head -c 24 /dev/urandom | base64 | tr -d '/+=')
head -c 48 /dev/urandom | base64 >"$work/backup-key"
db=$NAME-db:5432/sidemakker
cat >"$work/app" <<APP
DATABASE_URL=postgres://owner:${password}@${db}
STUDENT_DATABASE_URL=postgres://sidemakker_student:${password}@${db}
ALLOW_HTTP=yes
APP_ADDRESS=http://$RANGE.10:3000
PHONE_PASSWORD=$(head -c 32 /dev/urandom | base64 | tr -d '/+=')
APP
echo "DATABASE_URL=postgres://owner:${password}@${db}" >"$work/migrate"
cat >"$SIDEMAKKER_SETTINGS" <<SETTINGS
NAME=$NAME
IMAGE=$NAME
PULL=no
NETWORK=$NAME
SUBNET=$RANGE.0/24
ADDRESS=$RANGE.10
APP_SETTINGS=$work/app
MIGRATE_SETTINGS=$work/migrate
BACKUP_FOLDER=$work/backups
BACKUP_KEY=$work/backup-key
BACKUPS_TO_KEEP=3
PATIENCE=12
LOG_FOLDER=$work/logs
MEASURE_PLAN=/plan/wrong
DUMP="docker exec $NAME-db pg_dump -U postgres -Fc sidemakker"
UNREACHABLE="$RANGE.1:5998 $RANGE.1:5999 $OUTSIDE.1:443"
SETTINGS
server/network.sh
docker run --detach --name "$NAME-db" --network "$NAME" -e "POSTGRES_PASSWORD=$password" postgres:17 >/dev/null
for _ in $(seq 60); do in_db -h 127.0.0.1 -c 'select 1' >/dev/null 2>&1 && break; sleep 0.5; done
# The app's own user may not make users, so an administrator makes them first.
in_db <<SQL
create role owner login password '$password';
create role sidemakker_student login password '$password';
alter role sidemakker_student set default_transaction_read_only = on;
alter role sidemakker_student set statement_timeout = '3s';
create database sidemakker owner owner;
SQL
docker build --quiet --build-arg "APP_VERSION=$A" --tag "$NAME:$A" . >/dev/null
docker build --quiet --build-arg "APP_VERSION=$B" --tag "$NAME:$B" . >/dev/null
docker run --detach --name "$NAME-other" --publish 5999:5999 "$NAME:$A" \
  node -e 'require("node:http").createServer((_, r) => r.end("secret")).listen(5999)' >/dev/null
# And an ordinary program on the server itself. Docker doesn't shut the app out from those.
node -e 'require("node:http").createServer((_, r) => r.end("secret")).listen(5998, "0.0.0.0")' &
program=$!

sleep 1
for port in 5998 5999; do
  [ "$(curl --silent --max-time 3 "http://127.0.0.1:$port")" = secret ] || fail "nothing to keep the app away from on port $port"
done

# In both halves, because the gate saves the image for going live in one of them.
step "The image holds no settings, and the app isn't an administrator"
[ "$(docker run --rm "$NAME:$A" sh -c 'find / -name ".env*" -not -path "/proc/*" 2>/dev/null; id -u')" = 1000 ] || fail "settings or an administrator in the image"

if [ "$part" != staying-live ]; then
  step "A broken first version leaves nothing behind"
  printf 'FROM %s\nENV APP_VERSION=%s\nCMD ["node", "-e", "setInterval(() => {}, 1000)"]\n' "$NAME:$A" "$BROKEN" |
    docker build --quiet --tag "$NAME:$BROKEN" - >/dev/null
  must_fail server/deploy.sh "$BROKEN"
  must_fail docker container inspect "$NAME" >/dev/null 2>&1

  step "The first good version goes live, and GitHub's key can do nothing else"
  for asked in "" "deploy" "deploy $A; id" "deploy ../../$A" "sh" "deploy $A$A" "measure; id" "measure $A" " measure"; do
    must_fail env SSH_ORIGINAL_COMMAND="$asked" server/key-command.sh 2>/dev/null
  done
  SSH_ORIGINAL_COMMAND="deploy $A" server/key-command.sh
  [[ $(running) == *"$A"* ]] || fail "version A isn't live"

  step "The teacher gets an account from the command, a new device needs a code, and a new password logs it out"
  send() {
    curl --silent --output /dev/null --max-time 10 --cookie "$work/cookies" --cookie-jar "$work/cookies" \
      --header "Origin: http://$RANGE.10:3000" "${@:2}" "http://$RANGE.10:3000/teacher/$1"
  }
  log_in() { send login/check --data-urlencode "email=$email" --data-urlencode "password=$1"; }
  confirm() {
    send login/code --data "code=$(docker exec "$NAME" node -e \
      'import("otpauth").then(({ TOTP }) => console.log(TOTP.generate({ secret: process.argv[1] })))' "$phone")"
  }
  # The page sends a teacher with classes on to one of them, so this follows along to the class itself.
  teacher() { curl --silent --location --output /dev/null --max-time 5 --cookie "$work/cookies" --write-out '%{http_code}' "http://$RANGE.10:3000/teacher"; }
  must_fail set_password <<<"$email"$'\n'"for kort"
  set_password <<<"$email"$'\n'"den første made-up sætning"$'\n'"$phone"
  log_in "den første made-up sætning"
  [ "$(teacher)" = 401 ] || fail "a new device doesn't need a code"
  confirm
  [ "$(teacher)" = 200 ] || fail "the teacher can't log in"
  send logout --data ""
  [ "$(teacher)" = 401 ] || fail "the teacher can't log out"
  log_in "den første made-up sætning"
  [ "$(teacher)" = 200 ] || fail "a known device needs more than the password"
  set_password <<<"$email"$'\n'"den anden made-up sætning"$'\n'"$phone"
  [ "$(teacher)" = 401 ] || fail "an old device is still logged in"
  log_in "den første made-up sætning"
  confirm
  [ "$(teacher)" = 401 ] || fail "the old password still works"
  log_in "den anden made-up sætning"
  confirm
  [ "$(teacher)" = 200 ] || fail "the new password doesn't work"

  step "A version that doesn't answer is replaced by the one before"
  must_fail server/deploy.sh "$BROKEN"
  [[ $(running) == *"$A"* ]] || fail "version A didn't come back"

  # Starts the broken version, and waits until it has taken the place of the good one.
  start_broken() {
    setsid server/deploy.sh "$BROKEN" >"$work/seen" 2>&1 &
    caller=$!
    for _ in $(seq 100); do
      [ "$(docker inspect --format '{{.Config.Image}}' "$NAME" 2>/dev/null)" = "$NAME:$BROKEN" ] && return
      sleep 0.2
    done
    fail "the broken version never started"
  }

  step "A lost connection in the middle doesn't stop the way back"
  start_broken
  kill -KILL -- "-$caller"
  wait "$caller" 2>/dev/null || true
  for _ in $(seq 60); do [[ $(running) == *"$A"* ]] && break; sleep 0.5; done
  [[ $(running) == *"$A"* ]] || fail "version A didn't come back after a lost connection"
  flock -w 30 server/.deploy-lock true

  step "A server that was cut off in the middle finds the good version again the next time"
  start_broken
  pkill -KILL -f "deploy.sh $BROKEN --work"
  wait "$caller" 2>/dev/null || true
  [[ $(running) != *"$A"* ]] || fail "nothing was cut off"
  must_fail server/deploy.sh "$BROKEN"
  [[ $(running) == *"$A"* ]] || fail "version A was lost"

  step "GitHub is told what happened, but never what the programs said"
  printf 'FROM %s\nUSER root\nRUN echo "do \\$\\$ begin raise exception \x27Alma lives here\x27; end \\$\\$;" > db/migrations/999-bad.sql\nUSER node\n' "$NAME:$B" |
    docker build --quiet --tag "$NAME:$BAD_CHANGE" - >/dev/null
  told=$(server/deploy.sh "$BAD_CHANGE" 2>&1) && fail "this should have failed"
  grep -q "Alma lives here" "$work"/logs/*.log || fail "the reason isn't in the log on the server"
  [[ $told != *Alma* && $told != *"$RANGE"* ]] || fail "GitHub was told too much"

  step "A change to the database that fails stops everything, and the running version isn't touched"
  started=$(docker inspect --format '{{.State.StartedAt}}' "$NAME")
  build_bad_change
  must_fail server/deploy.sh "$BAD_CHANGE"
  [ "$(docker inspect --format '{{.State.StartedAt}}' "$NAME")" = "$started" ] || fail "the running version was restarted"
else
  step "Version A is live already, with a teacher, so that the backup below has an account in it"
  server/deploy.sh "$A"
  set_password <<<"$email"$'\n'"den første made-up sætning"$'\n'"$phone"
  build_bad_change
fi

# In both halves: after everything that went wrong in the first, and before the second.
step "The next good version goes live"
server/deploy.sh "$B"
[[ $(running) == *"$B"* ]] || fail "version B isn't live"
node scripts/measure.mjs "http://$RANGE.10:3000"

if [ "$part" = going-live ]; then
  printf '\nThe first half of the rehearsal went well.\n'
  exit 0
fi

step "The server measures itself, and GitHub gets the numbers and nothing else"
measure() { SSH_ORIGINAL_COMMAND=measure server/key-command.sh; }
# A plan that isn't there is a failure, never fast enough. The numbers may be seen, but not the reason.
if measure >"$work/wrong.json" 2>"$work/seen"; then fail "a wrong page was measured as if it was right"; fi
grep -q "Some answers were wrong" "$work/logs/measure.log" || fail "the reason isn't in the log on the server"
[ ! -s "$work/seen" ] || fail "GitHub was told why it failed"
if grep -qE "$RANGE|/plan/" "$work/wrong.json"; then fail "GitHub was told too much"; fi
sed -i 's|^MEASURE_PLAN=.*|MEASURE_PLAN=/plan/ABCD2345|' "$SIDEMAKKER_SETTINGS"
in_db -d sidemakker <<'SQL'
insert into published (class_id, code, plan)
select (select min(id) from classes), 'ABCD2345', jsonb_build_object(
  'room', jsonb_build_object('width', 900, 'depth', 700),
  'tables', (select jsonb_agg(jsonb_build_object('x', 120 + 200 * (i % 4), 'y', 150 + 200 * (i / 4),
    'names', jsonb_build_array('Alma', 'Bo'))) from generate_series(0, 11) i));
SQL
# It writes nothing but the numbers, also to where the messages go.
measure >"$work/first.json" 2>"$work/seen" || fail "it can't be measured"
[ ! -s "$work/seen" ] || fail "GitHub was told more than the numbers"
jq -e 'length == 4 and all(.[]; length == 3 and all(.[]; .errors == 0))' "$work/first.json" >/dev/null || fail "numbers are missing"
if grep -qE "$RANGE|ABCD2345|Alma" "$work/first.json"; then fail "GitHub was told too much"; fi
exec 8>"$work/logs/.measure-lock"
flock 8
must_fail measure
exec 8>&-

step "A version that was stopped halfway is started again, however long ago it passed"
docker stop "$NAME" >/dev/null
touch -d "40 days ago" "$work"/logs/*
must_fail server/deploy.sh "$BAD_CHANGE"
[[ $(running) == *"$B"* ]] || fail "version B wasn't started again"
[ "$(cat "$work/logs/passed")" = "$NAME:$B" ] || fail "nobody remembers which version was good"

step "The same version can be sent out twice, also if the second time fails"
sed -i "s/^ADDRESS=/WAS=/; \$ a ADDRESS=$OUTSIDE.1\nPATIENCE=2" "$SIDEMAKKER_SETTINGS"
must_fail server/deploy.sh "$B"
sed -i '/^ADDRESS=/d; /^PATIENCE=2$/d; s/^WAS=/ADDRESS=/' "$SIDEMAKKER_SETTINGS"
server/deploy.sh "$B"
[[ $(running) == *"$B"* ]] || fail "version B was lost"

step "A version whose QR codes would lead somewhere else doesn't stay, and no address is no reason to stop"
sed -i "s|^APP_ADDRESS=.*|APP_ADDRESS=http://127.0.0.1:5999|" "$work/app"
must_fail server/deploy.sh "$A"
[[ $(running) == *"$B"* ]] || fail "version B didn't come back"
sed -i '/^APP_ADDRESS=/d' "$work/app"
server/deploy.sh "$A"
echo "APP_ADDRESS=http://$RANGE.10:3000" >>"$work/app"
server/deploy.sh "$B"
[[ $(running) == *"$B"* ]] || fail "version B isn't live again"

step "The check notices if the app can reach something else"
docker network connect bridge "$NAME"
must_fail server/check.sh "$B"
docker network disconnect bridge "$NAME"
closed=(INPUT -i "br-${NAME:0:12}" -m conntrack --ctstate NEW -j DROP)
iptables -D "${closed[@]}"
must_fail server/check.sh "$B"
server/network.sh
server/check.sh "$B"

step "The app comes back when it has crashed"
# The command can be cut off together with the app. What counts is checked below.
docker exec "$NAME" node -e "process.kill(1)" || true
sleep 1
[ "$(docker inspect --format '{{.RestartCount}}' "$NAME")" -ge 1 ] || fail "it never crashed"
server/check.sh "$B"

step "The newest backup can be opened again, and is unreadable without the key"
count() { in_db -d "$1" -c 'select (select count(*) from students), (select count(*) from rules), (select count(*) from teacher), (select count(*) from migrations)'; }
[ "$(in_db -d sidemakker -c 'select count(*) from teacher')" = 1 ] || fail "there is no account to restore"
server/backup.sh
in_db -c 'create database restored' >/dev/null
server/open-backup.sh | docker exec -i "$NAME-db" pg_restore -U postgres -d restored
[ "$(count restored)" = "$(count sidemakker)" ] || fail "the backup isn't the same as the database"
[ "$(find "$work/backups" -name '*.gpg' | wc -l)" = 3 ] || fail "old backups aren't removed"
if grep -rqa Alma "$work/backups"; then fail "a name can be read in a backup"; fi

step "A backup that can't be made stops the new version"
sed -i 's/pg_dump/false/' "$SIDEMAKKER_SETTINGS"
must_fail server/deploy.sh "$A"
[[ $(running) == *"$B"* ]] || fail "version B isn't running any more"

printf '\nThe rehearsal went well.\n'
