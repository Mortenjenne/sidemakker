#!/usr/bin/env bash
# The only thing that GitHub's key can start. In ~/.ssh/authorized_keys on the server:
#   command="/opt/sidemakker/server/key-command.sh",restrict ssh-ed25519 AAAA... github
# Whatever is asked for, it is read as text and never run.
set -euo pipefail

asked=${SSH_ORIGINAL_COMMAND:-}
if [[ $asked =~ ^deploy\ ([0-9a-f]{40})$ ]]; then
  exec "$(dirname "$0")/deploy.sh" "${BASH_REMATCH[1]}"
fi
# Exactly this word. What is measured is decided by the settings on the server.
if [ "$asked" = measure ]; then
  exec "$(dirname "$0")/measure.sh"
fi
echo "This key can only put a version live and measure it" >&2
exit 2
