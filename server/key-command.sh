#!/usr/bin/env bash
# The only thing that GitHub's key can start. In ~/.ssh/authorized_keys on the server:
#   command="/opt/sidemakker/server/key-command.sh",restrict ssh-ed25519 AAAA... github
# Whatever is asked for, it is read as text and never run.
set -euo pipefail

asked=${SSH_ORIGINAL_COMMAND:-}
if [[ $asked =~ ^deploy\ ([0-9a-f]{40})$ ]]; then
  exec "$(dirname "$0")/deploy.sh" "${BASH_REMATCH[1]}"
fi
echo "This key can only put a version live" >&2
exit 2
