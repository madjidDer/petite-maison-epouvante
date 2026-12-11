# Cycle DevSecOps et pipeline CI/CD

Le processus s’applique aux services de l’[architecture microservices](05-architecture-technique.md). Les schémas indiquent les outils proposés pour réaliser les contrôles, produire les livrables et déployer. **GitHub Actions** orchestre la chaîne. Un **manifeste de livraison** associe chaque service à l’empreinte de son image pour utiliser les mêmes versions en recette et en production. Les cas de test et les cibles figurent dans la [stratégie qualité](03-qualite-et-strategie-de-tests.md).

## Cycle DevSecOps

![Cycle DevSecOps de la plateforme en six étapes de gauche à droite, du cadrage à l’exploitation. Une flèche relie les incidents d’exploitation au backlog.](images/cycle-devsecops.jpeg)

[Ouvrir le cycle en pleine résolution](images/cycle-devsecops.jpeg)

Le cycle commence par les besoins et les risques. Il produit successivement les contrats, une demande de fusion, les rapports de contrôle et une version déployée. Une erreur récurrente après livraison, par exemple un droit de lecture non accordé après paiement, revient au backlog avec un test à ajouter.

| Étape | Outils et supports | Contrôle et résultat |
| --- | --- | --- |
| **Cadrer** | Backlog et registre des risques | Le Product Owner valide les critères métier. L’équipe prévoit les refus d’accès et les cas d’échec des parcours critiques. |
| **Concevoir** | OpenAPI pour les API, JSON Schema pour les événements | Définir les échanges, la propriété des données et les droits. Examiner les frontières réseau et les dépendances externes. |
| **Développer** | React, NestJS et demandes de fusion GitHub | Relire les changements, notamment l’authentification, les dépendances et les workflows. Écrire les tests des règles modifiées. |
| **Vérifier** | Jest, Pact et analyses de sécurité, dont Trivy | Vérifier les règles métier, les intégrations et les contrats entre services. Produire les rapports et traiter les résultats bloquants. |
| **Livrer** | GitHub Actions, GHCR, Kubernetes, Playwright et JMeter | Vérifier les images et leur provenance, puis tester en recette. Après accord, promouvoir les mêmes images et vérifier les fonctions essentielles. |
| **Exploiter** | Journaux, métriques, alertes et RabbitMQ | Suivre la disponibilité, le taux d’erreur, le temps de réponse p95 et les files d’attente RabbitMQ. Inscrire les incidents et les régressions dans le backlog avec un responsable. |

## Pipeline CI/CD

![Pipeline GitHub Actions en quatre phases, de la demande de fusion au suivi en production. Les losanges marquent les validations et les flèches rouges les retours en cas d’échec.](images/pipeline-ci-cd.jpeg)

[Ouvrir le pipeline en pleine résolution](images/pipeline-ci-cd.jpeg)

Le schéma se lit de gauche à droite. Les **losanges** marquent les validations avant fusion, après vérification de l’image et avant production. Les **flèches rouges** indiquent le blocage ou le retour arrière. Une demande de fusion déclenche les contrôles des services modifiés et de leurs consommateurs si un contrat change. Par exemple, une évolution de `CommandePayee` concerne **Commerce, Fanzine et Engagement**. Si les dépendances concernées ne sont pas identifiées, la suite complète est rejouée.

| Étape | Contrôles | Preuve et décision |
| --- | --- | --- |
| **1. CI avant fusion** | **Jest** pour les tests unitaires et leur couverture, **PostgreSQL isolé** pour l’intégration, **Pact** pour les contrats. **Semgrep** analyse le code, **Gitleaks** recherche les secrets et **Trivy** vérifie les dépendances et les configurations modifiées. | **Rapports CI** reliés à la demande. Les contrôles requis et la revue doivent réussir avant la fusion sur `main`. [Tests de contrat Pact](https://docs.pact.io/) |
| **2. CI après fusion** | Rejouer les contrôles sur le commit fusionné. Construire avec **BuildKit** une image OCI par service modifié à partir de dépendances verrouillées. **Trivy** scanne l’image et génère le SBOM, l’inventaire des composants au format **CycloneDX**. Publier sur **GHCR**, puis générer l’attestation GitHub signée de provenance. | **Manifeste** des images par empreinte SHA-256, avec les versions conservées des services inchangés. Relier les images au commit, au SBOM et à l’attestation. En cas d’échec, refuser la version candidate. [BuildKit](https://docs.docker.com/build/buildkit/) · [SBOM avec Trivy](https://trivy.dev/docs/latest/supply-chain/sbom/) · [Attestations GitHub](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations) |
| **3. CD en recette** | Vérifier la provenance et les empreintes avant de déployer le manifeste sur **Kubernetes**. Contrôler les migrations, HTTPS et les droits. Rejouer les parcours métier avec **Playwright** et les tests de charge avec **JMeter**. Exécuter séparément l’analyse dynamique passive sur l’instance de recette. | **Rapport de recette** associé aux empreintes. La promotion exige **100 % des critères engagés validés**, les cibles de p95 et de taux d’échec atteintes par parcours, ainsi que l’absence d’écart de sécurité bloquant. [Apache JMeter](https://jmeter.apache.org/) |
| **4. CD en production** | Après approbation métier et opérationnelle, promouvoir progressivement le **même manifeste** sur **Kubernetes**. Vérifier à nouveau la provenance et surveiller les parcours essentiels, les erreurs, le temps de réponse p95 et les files d’attente. | **Journal de livraison** avec décision, empreintes et résultat. En cas de dégradation, arrêter le déploiement, revenir aux images précédentes si les données sont compatibles et vérifier le rétablissement. Si nécessaire, appliquer la procédure de restauration validée. |

Le manifeste identifie les versions, tandis que les secrets et la configuration restent propres à chaque environnement. Une migration qui supprime un champ ou rend l’ancienne image incompatible est dissociée de la mise en service. L’équipe déploie d’abord une migration compatible, puis retire l’ancien schéma après la période de retour arrière.

**Seuils de passage.** Un secret confirmé, une vulnérabilité critique applicable ou l’échec d’un contrôle obligatoire bloque l’étape. Une vulnérabilité élevée applicable bloque la promotion, sauf dérogation temporaire documentée et approuvée. Le seuil initial de couverture des branches métier est **80 %**.

## Règles communes

- **Accès au pipeline.** Utiliser des runners isolés, donner au `GITHUB_TOKEN` les droits minimaux par tâche et fixer les actions tierces à un SHA de commit complet. Les tâches déclenchées par une demande de fusion exécutent la vérification avec un compte en lecture, sans secrets de production. Les tâches de publication et de déploiement utilisent des identités distinctes. Préférer des identifiants courts via OIDC si l’hébergeur le permet.
- **Contrôles continus.** Revoir périodiquement les images déjà déployées à partir des nouveaux avis de sécurité. En cas de secret exposé, révoquer l’identifiant concerné et analyser l’exposition avant de relancer les contrôles.
- **Traçabilité.** Conserver les rapports avec le manifeste et les empreintes évaluées. Les rapports et les journaux excluent les mots de passe, les jetons et les données personnelles inutiles au diagnostic.

## Références

- Intégration de la sécurité dans le cycle de développement. [NIST SP 800-218, Secure Software Development Framework](https://csrc.nist.gov/pubs/sp/800/218/final)
- Traçabilité des versions et sécurité de la chaîne de livraison. [NIST SP 800-204D, Software Supply Chain Security in DevSecOps CI/CD Pipelines](https://csrc.nist.gov/pubs/sp/800/204/d/final)
- Contrôles de sécurité dans les pipelines et lors du déploiement. [OWASP DevSecOps Guideline](https://owasp.org/projects/devsecops-guideline/)
- Permissions, secrets et utilisation des actions tierces. [GitHub Actions, Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use)
