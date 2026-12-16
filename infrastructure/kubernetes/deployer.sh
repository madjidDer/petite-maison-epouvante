#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
k() { kubectl -n epouvante "$@"; }
mot_de_passe() { openssl rand -hex 24; }
secret() {
  local nom=$1
  shift
  printf '%s\n' "$@" | k create secret generic "$nom" --from-env-file=/dev/stdin
}

serveur=$(kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}')
if [[ "$serveur" != https://127.0.0.1:6443 ]]; then
  echo "Serveur inattendu ($serveur). Lance le script depuis la VM K3s." >&2
  exit 1
fi
kubectl get node mad-vmware-virtual-platform
kubectl get storageclass local-path
kubectl apply -f infrastructure/kubernetes/namespace.yaml
kubectl apply --dry-run=server -k infrastructure
existants=$(k get secret postgres api migration keycloak grafana --ignore-not-found -o name)
volumes=$(k get pvc -o name)
if [[ -z "$existants" && -z "$volumes" ]]; then
  pg=$(mot_de_passe)
  api=$(mot_de_passe)
  migration=$(mot_de_passe)
  kc=$(mot_de_passe)
  alice=$(mot_de_passe)
  luc=$(mot_de_passe)
  grafana=$(mot_de_passe)
  secret postgres "POSTGRES_PASSWORD=$pg" "API_PASSWORD=$api" \
    "MIGRATION_PASSWORD=$migration" "KEYCLOAK_PASSWORD=$kc"
  secret api PGHOST=postgres PGDATABASE=communaute PGUSER=api "PGPASSWORD=$api"
  secret migration PGHOST=postgres PGDATABASE=communaute PGUSER=migration "PGPASSWORD=$migration"
  secret keycloak "KC_DB_PASSWORD=$kc" "ALICE_PASSWORD=$alice" "LUC_PASSWORD=$luc"
  secret grafana "GF_SECURITY_ADMIN_PASSWORD=$grafana"
  unset pg api migration kc alice luc grafana
else
  k get secret postgres api migration keycloak grafana -o name || {
    echo "Secrets incomplets. Vérifie les volumes et restaure les secrets d'origine." >&2
    exit 1
  }
fi
kubectl apply -k infrastructure
for composant in postgres keycloak api frontend prometheus grafana caddy; do
  k rollout status "deployment/$composant" --timeout=6m
done
k get pods,svc,pvc
