#!/usr/bin/env bash
# Writes a locked copy of the database, checks that it can be opened, and removes the oldest ones.
source "$(dirname "$0")/lib.sh"

mkdir -p "$BACKUP_FOLDER"
file=$BACKUP_FOLDER/$(date -u +%Y%m%dT%H%M%S%N).dump.gpg
trap 'rm -f "$file.part"' EXIT

lock() { gpg --batch --quiet --yes --pinentry-mode loopback --passphrase-file "$BACKUP_KEY" "$@"; }

# DUMP is a command with its words, written by the server's owner in the settings.
# shellcheck disable=SC2086
$DUMP | lock --symmetric --cipher-algo AES256 --output "$file.part"
# Every dump in this format starts with these five letters. An empty or broken one doesn't.
[ "$(lock --decrypt "$file.part" | head -c 5)" = PGDMP ] || { say "The backup can't be read"; exit 1; }
mv "$file.part" "$file"
say "Backup made: $(basename "$file")"

find "$BACKUP_FOLDER" -name '*.dump.gpg' | sort -r | tail -n "+$((${BACKUPS_TO_KEEP:-30} + 1))" | xargs -r rm --
