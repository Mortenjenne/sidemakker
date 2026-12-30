#!/usr/bin/env bash
# Opens a backup and writes it to the screen, for pg_restore. Without a name it takes the newest.
#   ./open-backup.sh | docker exec -i sidemakker-db pg_restore -U postgres --no-owner -d an_empty_database
source "$(dirname "$0")/lib.sh"

file=${1:-$(find "$BACKUP_FOLDER" -name '*.dump.gpg' | sort | tail -n 1)}
[ -n "$file" ] || { echo "There is no backup in $BACKUP_FOLDER" >&2; exit 1; }
exec gpg --batch --quiet --pinentry-mode loopback --passphrase-file "$BACKUP_KEY" --decrypt "$file"
