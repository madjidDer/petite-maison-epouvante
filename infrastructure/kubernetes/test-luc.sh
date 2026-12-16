#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
k() { kubectl -n epouvante "$@"; }
ip=$(k get svc caddy -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
[[ "$ip" == 192.168.241.138 ]] || { echo "Adresse de la VM inattendue"; exit 1; }
ca=$(mktemp)
trap 'rm -f -- "$ca"' EXIT
k exec deploy/caddy -- cat /data/caddy/pki/authorities/local/root.crt > "$ca"
chmod 644 "$ca"
for host in epouvante.test auth.epouvante.test; do
  curl --noproxy '*' -sS --max-time 10 --cacert "$ca" --resolve "$host:443:$ip" "https://$host/" -o /dev/null
done
docker build -q -t pme-test-luc:local -f infrastructure/kubernetes/test-luc.Dockerfile .
teste="test-luc-$(openssl rand -hex 12)"
compter() {
  k exec deploy/postgres -- psql -U postgres -d communaute -XAt -v ON_ERROR_STOP=1 \
    -c "SELECT count(*) FROM annonces WHERE titre = '$teste';"
}
avant=$(compter)
[[ "$avant" == 0 ]] || exit 1
statut=0
k get secret keycloak -o jsonpath='{.data.LUC_PASSWORD}' | base64 -d |
  docker run --rm -i --init --shm-size=256m \
    --add-host "epouvante.test:$ip" --add-host "auth.epouvante.test:$ip" \
    -v "$ca:/tmp/caddy.crt:ro" -v "$PWD/tests/refus-luc.mjs:/test/refus-luc.mjs:ro" \
    pme-test-luc:local sh -ec '
      # La confiance reste dans le profil NSS de ce conteneur temporaire.
      for db in "$HOME/.pki/nssdb" "$HOME/.local/share/pki/nssdb"; do
        mkdir -p "$db"
        certutil -N --empty-password -d "sql:$db" </dev/null
        certutil -A -d "sql:$db" -n Caddy -t "C,," -i /tmp/caddy.crt </dev/null
      done
      exec node refus-luc.mjs "$1"
    ' test "$teste" || statut=$?
apres=$(compter)
echo "Annonces avec le titre $teste : avant=$avant après=$apres"
[[ "$apres" == 0 ]] || { echo "Échec : insertion inattendue"; exit 1; }
(( statut == 0 )) || exit "$statut"
echo "OK : 401, 403 et aucune annonce de test enregistrée"
