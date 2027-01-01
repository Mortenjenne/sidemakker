#!/usr/bin/env bash
# Measures every page on the server itself, three rounds of 150 answers with 30 at once, and writes
# the numbers as JSON. It runs beside the app, in the same image and on the same closed network, so
# neither the internet nor the web server in front is part of the time.
#
# Only the numbers are passed on. What went wrong is kept in a log on the server, because GitHub
# shows its logs to everyone.
source "$(dirname "$0")/lib.sh"

mkdir -p "$LOG_FOLDER"
# One at a time, or they would slow each other down, and the students too.
exec 9>"$LOG_FOLDER/.measure-lock"
flock -n 9 || exit 3

# Only about the last time, so it doesn't grow.
exec 2>"$LOG_FOLDER/measure.log"
say "Measuring" >&2
: "${MEASURE_PLAN:?is missing in the settings}"

image=$(docker container inspect --format '{{.Config.Image}}' "$NAME")
# "--init" lets it be stopped when the time is up.
timeout 240 docker run --rm --init --network "$NETWORK" --env "PLAN_PATH=$MEASURE_PLAN" \
  --read-only --cap-drop ALL --security-opt no-new-privileges --memory 256m --pids-limit 100 \
  "$image" node scripts/measure.mjs "http://$ADDRESS:3000" --rounds
