#!/usr/bin/env bash
set -euo pipefail
ip=${1:-192.168.241.138}
ca="$HOME/epouvante-root.crt"
kubectl -n epouvante exec deploy/caddy -- cat /data/caddy/pki/authorities/local/root.crt > "$ca"
openssl x509 -in "$ca" -noout -subject -fingerprint -sha256
sha256sum "$ca"
tester() {
  curl --noproxy '*' --cacert "$ca" --resolve "$1:443:$ip" -fsS --max-time 15 "https://$1$2"
}
tester epouvante.test /config.json | grep -F 'https://auth.epouvante.test'
tester epouvante.test /api/health | grep -F '"ok"'
tester auth.epouvante.test /realms/pme/.well-known/openid-configuration |
  python3 -c 'import json,sys; assert json.load(sys.stdin)["issuer"] == "https://auth.epouvante.test/realms/pme"'
tester grafana.epouvante.test /login > /dev/null
code=$(curl --noproxy '*' --cacert "$ca" --resolve "grafana.epouvante.test:443:$ip" \
  -sS --max-time 15 -o /dev/null -w '%{http_code}' https://grafana.epouvante.test/api/user)
[[ "$code" == 401 ]] || { echo "Grafana /api/user renvoie $code au lieu de 401"; exit 1; }
echo "HTTPS, API, émetteur Keycloak et accès protégé Grafana OK"
