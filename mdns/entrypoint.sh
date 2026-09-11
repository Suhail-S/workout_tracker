#!/bin/sh
# Announces every name in MDNS_HOSTS (space separated, e.g. "gym.local mywebsite.local") on the LAN.
# The first name becomes the Avahi host name; the others are published as address aliases.
set -e

clean() { printf '%s' "$1" | sed 's/\.local$//' | tr -c 'A-Za-z0-9-' '-' | sed 's/^-*//;s/-*$//'; }

# Keep only .local names — anything else (gym.home, gym.lan…) is served by nginx but must be
# resolved by the router's DNS, not by mDNS.
LOCALS=""
for h in ${MDNS_HOSTS:-gym.local}; do
  case "$h" in *.local) LOCALS="$LOCALS $h" ;; *) echo "mdns: skipping ${h} (not .local — add a router DNS record for it)" ;; esac
done
set -- $LOCALS
PRIMARY="$(clean "${1:-gym}")"; [ -n "$PRIMARY" ] || PRIMARY=gym
shift || true
sed -i "s/^host-name=.*/host-name=${PRIMARY}/" /etc/avahi/avahi-daemon.conf

# At boot this container can start before the host has its network. Wait (up to 2 min) for a default
# route so we bind to the LAN interface rather than "all interfaces".
IFACE="${MDNS_IFACE:-}"
if [ -z "$IFACE" ]; then
  i=0
  while [ $i -lt 60 ]; do
    IFACE="$(ip route show default 2>/dev/null | awk '/default/ {print $5; exit}')"
    [ -n "$IFACE" ] && break
    [ $i -eq 0 ] && echo "mdns: waiting for the network…"
    i=$((i + 1)); sleep 2
  done
fi
if [ -n "$IFACE" ]; then
  grep -q '^allow-interfaces=' /etc/avahi/avahi-daemon.conf \
    && sed -i "s/^allow-interfaces=.*/allow-interfaces=${IFACE}/" /etc/avahi/avahi-daemon.conf \
    || sed -i "s/^\[server\]/[server]\nallow-interfaces=${IFACE}/" /etc/avahi/avahi-daemon.conf
fi
IP="$(ip -4 addr show "$IFACE" 2>/dev/null | awk '/inet /{print $2; exit}' | cut -d/ -f1)"

# Stale PID files survive a container restart (the filesystem is kept) and, because PIDs are reused,
# make avahi think it is "already running". Always start clean.
rm -rf /run/avahi-daemon /run/dbus
mkdir -p /run/dbus /run/avahi-daemon

# avahi-publish talks to the daemon over D-Bus, so run a system bus in the container.
dbus-daemon --system --nofork --nopidfile &
sleep 0.5
avahi-daemon --no-drop-root --no-chroot --no-rlimits &
AVAHI_PID=$!
sleep 1.5

echo "mdns: ${PRIMARY}.local -> ${IP:-?} on ${IFACE:-all interfaces}"
for extra in "$@"; do
  name="$(clean "$extra")"
  [ -n "$name" ] && [ "$name" != "$PRIMARY" ] || continue
  if [ -z "$IP" ]; then echo "mdns: cannot alias ${name}.local — no IPv4 on ${IFACE}"; continue; fi
  echo "mdns: alias ${name}.local -> ${IP}"
  avahi-publish -a -R "${name}.local" "$IP" &
done

# Supervise: if avahi stops for any reason, exit so Docker restarts the container cleanly.
while kill -0 "$AVAHI_PID" 2>/dev/null; do
  sleep 5
done
echo "mdns: avahi-daemon exited — restarting container"
exit 1
