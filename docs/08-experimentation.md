# Expérimentation — Contrôler une modification avant de la fusionner

Est-ce qu’une modification peut passer les tests tout en laissant une partie des règles métier sans vérification ? Pour le savoir, j’ai repris une petite partie du [backlog](01-besoins-et-backlog.md). Une annonce doit avoir un titre, une description et un type valide, Troc ou Don.

Le [bac à sable](../experimentation/) est indépendant du prototype. Jest vérifie les règles et mesure la couverture des branches. Trivy recherche les vulnérabilités connues dans les dépendances, y compris les outils de développement. GitHub Actions doit lancer ces contrôles à chaque modification du bac à sable.

## Résultats locaux

| Essai | Tests réussis | Branches couvertes | Résultat observé |
|---|---:|---:|---|
| [Normal](preuves-experimentation/normal.txt) | 5 sur 5 | 100 % | Succès, code 0 |
| [Attente volontairement fausse](preuves-experimentation/echec.txt) | 5 sur 6 | 100 % | Échec, code 1 |
| [Un seul test conservé](preuves-experimentation/couverture.txt) | 1 sur 1 | 50 % | Échec, code 1 |

Le deuxième essai demande volontairement à l’application d’accepter une vente. Jest signale l’erreur même avec 100 % de couverture. Dans le troisième essai, le test du troc réussit mais plusieurs cas de refus ne sont plus vérifiés. Le seuil de 80 % fixé dans la [stratégie qualité](03-qualite-et-strategie-de-tests.md) détecte ce manque.

Le [rapport Trivy](preuves-experimentation/trivy.txt) ne signale aucune vulnérabilité élevée ou critique dans le fichier package-lock.json au moment du scan. Les alertes de dépréciation émises par npm pour glob et inflight restent à surveiller. Ce scan ne vérifie ni les droits d’accès ni la sécurité de l’application déployée.

## Reproduire les essais

Environnement local utilisé sous Windows avec PowerShell, Node.js 24.24.0, npm 11.6.2, TypeScript 5.9.3, Jest 30.2.0 et Trivy 0.77.0. Prévoir Node.js, npm et Trivy dans le chemin de recherche des commandes.

Depuis la racine du projet, exécuter chaque commande séparément. Les deux derniers essais Jest doivent échouer.

```powershell
cd experimentation
npm ci --ignore-scripts
$env:SCENARIO = "normal"
npm test
$env:SCENARIO = "echec"
npm test
$env:SCENARIO = "couverture"
npm test
Remove-Item Env:SCENARIO
trivy fs --scanners vuln --include-dev-deps --severity HIGH,CRITICAL --exit-code 1 --skip-dirs node_modules --output trivy.txt .
```

Au premier essai, npm était absent du chemin de recherche. La commande de test appelle désormais directement le compilateur TypeScript installé dans le projet. Le premier scan Trivy demande aussi un accès réseau pour télécharger la base de vulnérabilités.

## Fonctionnement du workflow GitHub Actions

Le [workflow « Expérimentation qualité »](../.github/workflows/experimentation.yml) utilise le scénario `normal` pour les envois de code et les demandes de fusion qui modifient le bac à sable ou le workflow lui-même. Le lancement manuel permet aussi de choisir `echec` ou `couverture` pour reproduire les deux échecs volontaires.

Si Jest échoue, le workflow poursuit l’analyse avec Trivy et conserve les rapports disponibles. On peut ainsi consulter les résultats des deux contrôles dans une même exécution. Une règle de branche peut ensuite rendre leur réussite obligatoire avant la fusion.

## Résultats sur GitHub Actions

Lors de [l’exécution du workflow](https://github.com/madjidDer/petite-maison-epouvante/actions/runs/49256877421), les trois scénarios ont tourné en parallèle sur Ubuntu avec Node.js 24. Les journaux montrent les mêmes résultats qu’en local.

| Journal GitHub | Résultat de Jest | Analyse Trivy |
|---|---|---|
| [Normal](https://github.com/madjidDer/petite-maison-epouvante/actions/runs/49256877421/job/151540679924) | 5 tests réussis, couverture de 100 % | Aucun signalement élevé ou critique |
| [Erreur volontaire](https://github.com/madjidDer/petite-maison-epouvante/actions/runs/49256877421/job/151540679628) | 1 échec sur 6 tests, couverture de 100 % | Aucun signalement élevé ou critique |
| [Couverture insuffisante](https://github.com/madjidDer/petite-maison-epouvante/actions/runs/49256877421/job/151540679019) | 1 test réussi, refus au seuil de 80 % avec 50 % de couverture | Aucun signalement élevé ou critique |

**Pourquoi les trois tâches sont-elles vertes ?** La mention `[essais-ci]` dans le message du commit déclenche les trois scénarios. Pour les deux erreurs volontaires, le workflow vérifie que Jest renvoie un code d’échec et que le journal indique la cause attendue. Si Jest accepte l’un de ces cas, l’expérience échoue. En lancement manuel individuel, GitHub affiche directement l’échec de Jest pour ces deux scénarios.

Trivy s’est exécuté dans les trois cas. Chaque tâche a produit une archive contenant le journal de Jest, le détail de la couverture et le rapport de sécurité. L’expérience démontre la détection des erreurs. Le blocage effectif d’une fusion dépend des règles de branche du dépôt.

## Choix pour le prototype

Je retiens Jest avec un seuil de 80 % de couverture des branches. Les essais locaux montrent que les deux contrôles se complètent. Un test peut réussir alors que plusieurs règles métier ne sont jamais testées. À l’inverse, une couverture de 100 % ne garantit pas que le résultat est correct.

Je conserve Trivy pour surveiller les dépendances. Le workflow prévoit un échec en cas de vulnérabilité élevée ou critique. Le scan local n’a rencontré aucun cas de ce type.
