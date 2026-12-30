#!/usr/bin/env bash
# Makes the closed network. Run it once as an administrator, and again when the server has restarted.
source "$(dirname "$0")/lib.sh"

# Linux allows 15 letters.
bridge=br-${NAME:0:12}
if ! docker network inspect "$NETWORK" >/dev/null 2>&1; then
  # "internal" means that nothing on it can get out to the internet or to other containers.
  docker network create --internal --subnet "${SUBNET:?}" \
    -o "com.docker.network.bridge.name=$bridge" "$NETWORK" >/dev/null
  say "Made the network $NETWORK"
fi

# The server itself still has an address on the network. It may ask the app, but not the other way.
rule=(INPUT -i "$bridge" -m conntrack --ctstate NEW -j DROP)
iptables -C "${rule[@]}" 2>/dev/null || iptables -I "${rule[@]}"
say "The app can't start a conversation with the server"
