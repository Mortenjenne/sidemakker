# Shared by the scripts here. Read with "source", never run by itself.
set -euo pipefail
umask 077

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
SETTINGS=${SIDEMAKKER_SETTINGS:-$HERE/settings}
# shellcheck disable=SC1090
source "$SETTINGS"

: "${NAME:?}" "${IMAGE:?}" "${NETWORK:?}" "${ADDRESS:?}" "${APP_SETTINGS:?}" "${MIGRATE_SETTINGS:?}"
: "${BACKUP_FOLDER:?}" "${BACKUP_KEY:?}" "${DUMP:?}" "${UNREACHABLE:?}" "${LOG_FOLDER:?}"

say() { echo "$(date -u +%H:%M:%S) $*"; }
