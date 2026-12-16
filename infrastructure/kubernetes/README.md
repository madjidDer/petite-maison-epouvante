# Déployer le prototype sur la VM K3s

Ce déploiement cible le nœud local `mad-vmware-virtual-platform` avec K3s sans Traefik, ServiceLB, les politiques réseau et le stockage `local-path`. Les commandes se lancent depuis la racine du dépôt dans une session SSH de mad. Les ports 80 et 443 doivent être libres. Garder la VM sur un réseau de confiance.

## 1. Installer les services

Sur le nœud Ubuntu, charger le profil AppArmor avant le premier déploiement et après chaque modification du profil. Le fichier installé dans /etc/apparmor.d permet son chargement au redémarrage. Sans ce profil, Kubernetes refuse de démarrer PostgreSQL.

```bash
sudo apparmor_parser -Q -T infrastructure/kubernetes/pme-postgres &&
sudo install -m 0644 infrastructure/kubernetes/pme-postgres /etc/apparmor.d/pme-postgres &&
sudo apparmor_parser -r -T /etc/apparmor.d/pme-postgres
```

Le profil autorise les signaux entre processus PostgreSQL même lorsque le noyau ajoute le suffixe `//&unconfined` au nom du profil. Voir [l’incident containerd 14485](https://github.com/containerd/containerd/issues/14485). Conserver le volume existant en cas de récupération après un arrêt interrompu.

```bash
kubectl get nodes -o wide
sudo ss -ltnp '( sport = :80 or sport = :443 )'
bash infrastructure/kubernetes/deployer.sh
```

Le script crée le namespace `epouvante`, simule l’application des manifestes côté serveur, puis génère cinq secrets au premier lancement. Il applique les ressources et attend les sept déploiements. On peut le relancer après une modification. Si un secret manque alors que des volumes existent, le script s’arrête pour préserver les accès.

Les images API et frontend sont celles du commit `9f27750`. K3s les télécharge directement depuis GHCR. Pour changer de version, mettre à jour les deux empreintes dans api.yaml (migration et serveur) et celle de frontend.yaml.

PostgreSQL crée les bases et les rôles au premier démarrage sur un volume vide. L’API exécute la migration avant de démarrer avec son compte limité. Keycloak importe le realm pme uniquement s’il n’existe pas encore. Modifier les fichiers d’initialisation ne modifie donc pas les données existantes.

## 2. Contrôler le déploiement

```bash
kubectl -n epouvante get deploy,pods,pvc,svc
kubectl -n epouvante get events --field-selector reason=Pulled
bash infrastructure/kubernetes/verifier.sh 192.168.241.138
```

Chercher sept déploiements disponibles, quatre volumes Bound et l’IP de la VM sur le service caddy. Le script teste les trois domaines avec la racine publique de Caddy et contrôle le refus d’accès anonyme à l’API utilisateur Grafana. Si l’adresse de la VM change, adapter la commande et le fichier hosts Windows.

Si un pod reste bloqué, consulter les événements et les journaux du composant concerné.

```bash
kubectl -n epouvante get events --sort-by=.metadata.creationTimestamp | tail -25
kubectl -n epouvante logs deploy/api -c migration
kubectl -n epouvante logs deploy/keycloak --tail=40
```

Ne pas supprimer le namespace ou ses volumes pour redémarrer. Cela peut effacer les annonces, les comptes, l’autorité locale et l’historique des mesures.

## 3. Ouvrir les sites depuis Windows

Le fichier hosts Windows associe epouvante.test, auth.epouvante.test et grafana.epouvante.test à 192.168.241.138. Dans PowerShell, récupérer uniquement le certificat public.

```powershell
scp -i "$HOME\.ssh\id_ed25519_epouvante" mad@192.168.241.138:epouvante-root.crt "$HOME\epouvante-root.crt"
Get-FileHash "$HOME\epouvante-root.crt" -Algorithm SHA256
curl.exe --cacert "$HOME\epouvante-root.crt" https://epouvante.test/api/health
```

Comparer le hash du fichier avec la ligne sha256sum affichée sur la VM. Pour les essais navigateur, utiliser de préférence un profil de test Firefox et y importer cette racine vérifiée dans les autorités. Cette confiance s’étend aux sites signés par cette autorité. La retirer après la démonstration.

Pour consulter un mot de passe dans le terminal privé de la VM, choisir uniquement la ligne utile. Garder ces valeurs hors des captures et du dépôt.

```bash
kubectl -n epouvante get secret keycloak -o jsonpath='{.data.ALICE_PASSWORD}' | base64 -d; echo
kubectl -n epouvante get secret keycloak -o jsonpath='{.data.LUC_PASSWORD}' | base64 -d; echo
kubectl -n epouvante get secret grafana -o jsonpath='{.data.GF_SECURITY_ADMIN_PASSWORD}' | base64 -d; echo
```

- [ ] Sur https://epouvante.test, publier une annonce avec alice puis vérifier le refus avec luc.
- [ ] Sur https://grafana.epouvante.test, se connecter avec admin et retrouver les mesures des annonces.
- [ ] Conserver les preuves sans mots de passe, cookies ni jetons.

Caddy termine HTTPS. Les échanges internes restent en clair. Les volumes locaux persistent après remplacement des pods mais une panne de la VM peut les perdre. La sauvegarde externe, le chiffrement interne et le contrôle Trivy des images tierces restent dans le suivi d’architecture.
