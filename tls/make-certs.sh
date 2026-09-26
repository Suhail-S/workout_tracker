#!/bin/sh
# Issues the gym's HTTPS certificate for GYM_HOST (+ LAN IP), signed by the home CA that lives in the
# medicine stack (CA_DIR, default ../medicine_inventory/tls/ca). One CA for the house: phones that
# already trust it for meds.home trust gym.home too. No CA is created here — run the medicine
# stack's tls/make-certs.sh first if ca/ca.crt does not exist yet.
#   sh tls/make-certs.sh            # create what is missing (or renew a leaf that expires within 30 days)
#   sh tls/make-certs.sh --renew    # force a new certificate
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$DIR")"
[ -f "$ROOT/.env" ] && { set -a; . "$ROOT/.env"; set +a; }
GYM_HOST="${GYM_HOST:-gym.local}"
CA_DIR="${CA_DIR:-$ROOT/../medicine_inventory/tls/ca}"
CA_DIR="$(cd "$CA_DIR" 2>/dev/null && pwd)" || { echo "tls: CA not found — run the medicine stack's tls/make-certs.sh first"; exit 1; }
LEAF_DAYS="${LEAF_DAYS:-820}"   # Apple rejects leaf certificates valid for more than 825 days
FORCE=0; [ "$1" = "--renew" ] && FORCE=1

if [ -z "$LAN_IP" ]; then
  LAN_IP="$(ip route get 1.1.1.1 2>/dev/null | awk '/src/ {for (i=1;i<=NF;i++) if ($i=="src") print $(i+1); exit}')"
fi
[ -n "$LAN_IP" ] || { echo "Could not detect the LAN IP: set LAN_IP in .env" >&2; exit 1; }

# GYM_HOST may hold several names and the IP: names become DNS SANs, the first name is the CN
SAN="IP:${LAN_IP}"; PRIMARY_HOST=""
for h in $GYM_HOST; do
  case "$h" in
    *[!0-9.]*) SAN="DNS:${h},${SAN}"; [ -n "$PRIMARY_HOST" ] || PRIMARY_HOST="$h" ;;
    "$LAN_IP") ;;
    *) SAN="$SAN,IP:${h}" ;;
  esac
done
[ -n "$PRIMARY_HOST" ] || PRIMARY_HOST=gym.local

if [ "${USE_HOST_OPENSSL:-0}" = "1" ]; then
  ossl() { (cd "$DIR" && openssl "$@"); }
else
  CA_HOST="$CA_DIR"
  ossl() { docker run --rm --user "$(id -u):$(id -g)" -v "$DIR:/certs" -v "$CA_HOST:/ca" -w /certs --entrypoint openssl alpine/openssl "$@"; }
  CA_DIR=/ca
fi

NEED=$FORCE
[ -f "$DIR/server.crt" ] && [ -f "$DIR/server.key" ] || NEED=1
if [ "$NEED" = 0 ]; then
  ossl x509 -in server.crt -noout -checkend 2592000 >/dev/null 2>&1 || { echo "tls: certificate expires soon"; NEED=1; }
  [ "$(grep '^subjectAltName=' "$DIR/server.ext" 2>/dev/null | cut -d= -f2-)" = "$SAN" ] || { echo "tls: names changed"; NEED=1; }
fi

if [ "$NEED" = 1 ]; then
  echo "tls: issuing certificate for ${SAN} (valid ${LEAF_DAYS} days)"
  cat > "$DIR/server.ext" <<EXT
basicConstraints=CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid,issuer
subjectAltName=${SAN}
EXT
  ossl req -new -nodes -newkey rsa:2048 -keyout server.key -out server.csr -subj "/CN=${PRIMARY_HOST}"
  ossl x509 -req -in server.csr -CA "$CA_DIR/ca.crt" -CAkey "$CA_DIR/ca.key" -CAcreateserial -days "$LEAF_DAYS" -sha256 \
    -extfile server.ext -out server.crt
  rm -f "$DIR/server.csr"
fi

# the CA certificate is served at /ca.crt so a phone can fetch it from the gym too
ossl x509 -in "$CA_DIR/ca.crt" -out ca.crt
chmod 600 "$DIR/server.key" 2>/dev/null || true
ossl x509 -in server.crt -noout -subject -enddate -ext subjectAltName
echo "tls: done. If the proxy is running: docker compose restart proxy"
