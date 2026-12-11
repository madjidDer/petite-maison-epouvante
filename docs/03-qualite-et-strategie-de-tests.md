# Qualité et stratégie de tests de la plateforme

La stratégie couvre les [six domaines de la plateforme](01-besoins-et-backlog.md). L’équipe applique les mêmes indicateurs à chaque livraison, avec des scénarios et des cibles adaptés aux parcours concernés. Le POC sert de première application de cette stratégie.

## Indicateurs communs

| Indicateur | Mesure et suivi | Effet sur la dette technique |
| --- | --- | --- |
| **1. Critères d’acceptation validés** | Avant livraison, rapporter les critères dont tous les scénarios réussissent au total des critères du lot. La cible est **100 % des critères engagés**. | Repère les règles métier cassées et les parcours sans test. |
| **2. Couverture des branches métier** | À chaque demande de fusion, relever la couverture des tests unitaires sur les modules métier critiques du lot. **Cible initiale d’au moins 80 %**, avec un périmètre stable par module. | Rend visibles les branches non exercées avant que d’autres changements s’appuient dessus. |
| **3. Temps de réponse (p95)** | En recette, relever le délai côté client sous lequel se situent 95 % des réponses réussies d’un parcours, par exemple la commande ou l’ouverture de la liseuse. Fixer la cible et le profil de charge par parcours avant la recette. | Détecte les ralentissements et permet de les rattacher à un changement précis. |
| **4. Taux d’échec technique** | Sur le même essai, diviser les erreurs, réponses inattendues et délais dépassés par le total des tentatives valides. Fixer la cible par parcours avant la recette. | Fait ressortir les erreurs récurrentes avant que l’équipe accumule les contournements. |

## Tests par domaine

| Domaine | Exemple de test unitaire | Exemple de test d’intégration ou d’acceptation |
| --- | --- | --- |
| `DOM-01` Boutique et commandes | Calcul du total et refus d’une quantité supérieure au stock. | Vérifier qu’une commande payée en environnement de test apparaît une seule fois dans l’historique, avec son statut. Rejouer le refus de paiement. |
| `DOM-02` Fanzine et abonnements | Calcul du droit de lecture selon l’achat ou l’abonnement. | Ouvrir un numéro depuis le compte éligible. Vérifier le refus depuis un compte sans droit et le renouvellement de l’abonnement. |
| `DOM-03` Communauté et modération | Validation du type d’annonce et des règles de modération. | Publier et consulter une annonce, échanger un message et vérifier qu’une action de modération exige le rôle prévu. |
| `DOM-04` Notifications et recommandations | Correspondance entre une annonce, les intérêts et les préférences du membre. | Publier une annonce correspondante et vérifier que l’alerte est envoyée au membre qui l’a activée. Vérifier qu’une préférence désactivée est respectée et que les recommandations n’exposent aucune donnée privée. |
| `DOM-05` Actualités et articles | Règles de passage de brouillon à publié. | Publier un article depuis un compte habilité et vérifier sa visibilité côté visiteur. Vérifier qu’un brouillon reste privé. |
| `DOM-06` Comptes et accès | Vérification des décisions d’accès par rôle et par propriétaire. | Vérifier la connexion, la fin de session et le refus d’accès aux commandes, messages ou préférences d’un autre compte. |

**Régression.** À chaque demande de fusion, rejouer les suites unitaires et d’intégration et contrôler les indicateurs **1 et 2**. À chaque version candidate, rejouer les parcours critiques des domaines livrés, y compris les fonctions communes déjà en service. En recette, vérifier au clavier les parcours concernés et la lisibilité des erreurs, puis rejouer les profils de charge prévus pour les indicateurs **3 et 4**. Pour chaque anomalie corrigée, ajouter un cas de test qui reproduit le défaut.

**Contrats entre microservices.** Vérifier les réponses d’API et les événements attendus par les consommateurs. Par exemple, vérifier que Fanzine traite une confirmation `CommandePayee` et qu’un rejeu de ce message ne donne pas deux fois le même droit de lecture. Exécuter ces tests quand le producteur ou un consommateur change. [Architecture et échanges](05-architecture-technique.md)

## Application au POC de publication

Le [backlog du POC](01-besoins-et-backlog.md) précise les critères `CA-01` à `CA-06`. Les cibles ci-dessous seront validées lors des premiers essais.

### 1. Critères d’acceptation validés

Avant la livraison, le testeur compte les critères dont tous les scénarios réussissent. **Cible de 6 sur 6.** Par exemple, pour `CA-04`, il vérifie séparément l’absence du titre, de la description et du type.

Ce suivi repère une règle métier cassée avant la livraison.

### 2. Couverture des branches du code métier

À chaque demande de fusion, le développeur lit la couverture des branches dans le rapport de tests unitaires. Une branche est un chemin que peut prendre le code, par exemple accepter ou refuser un type d’annonce. **Cible d’au moins 80 % des branches** du code de publication, en gardant le même périmètre entre versions.

Ce suivi montre où ajouter des tests pour faciliter les prochaines modifications.

### 3. Temps de réponse de publication (p95)

Pendant le test de charge, le testeur mesure le délai de réponse côté client pour chaque publication réussie. **Cible de 800 ms ou moins pour au moins 95 % des publications réussies.** S’il n’y a aucun succès, seul le taux d’échec est disponible.

Ce suivi repère les ralentissements, par exemple après une modification de la base de données.

### 4. Taux d’échec des publications valides

Pendant le même test, le testeur divise le nombre d’échecs par le nombre de tentatives valides faites depuis un compte connecté. Une erreur, une réponse inattendue ou un délai dépassé compte comme un échec. **Cible d’au plus 1 %.**

Ce suivi permet de repérer les erreurs récurrentes et de corriger leur cause avant qu’elles s’accumulent.

### Cas à tester pour le POC

- **Tests unitaires.** Vérifier les règles de publication dans le code métier, sans démarrer l’application ni la base de données. Le rapport alimente l’indicateur 2 (couverture des branches).
- **Tests d’intégration.** Tester le formulaire ou le service de publication avec l’authentification et une base de test. Vérifier la réponse et, selon le cas, la présence ou l’absence de l’annonce en base. Les résultats alimentent l’indicateur 1 (critères d’acceptation validés).
- **Tests de régression.** Relancer les suites unitaires et d’intégration dans le pipeline à chaque demande de fusion. Lorsqu’un défaut est corrigé, ajouter un cas qui reproduit le problème à la suite concernée. Avant la livraison, vérifier les **6 critères sur 6** et rejouer le test de charge en recette pour comparer le **p95** et le **taux d’échec** (indicateurs 3 et 4).

| Critère | Test unitaire | Test d’intégration attendu |
| --- | --- | --- |
| `CA-01` Accès au formulaire | — | Se connecter, ouvrir le formulaire depuis l’espace membre et vérifier les champs titre, description et type, avec les choix **Troc** et **Don**. |
| `CA-02` Publication d’un troc | Vérifier que le type **Troc** est accepté. | Publier un troc. Vérifier la confirmation et l’annonce enregistrée avec les bonnes données et le compte connecté comme auteur. |
| `CA-03` Publication d’un don | Vérifier que le type **Don** est accepté. | Publier un don. Vérifier la confirmation et l’annonce enregistrée avec les bonnes données et le compte connecté comme auteur. |
| `CA-04` Champ obligatoire manquant | Refuser séparément l’absence du titre, de la description et du type. | Soumettre le formulaire avec chacun de ces champs manquants à tour de rôle. Vérifier que le champ est signalé et qu’aucune annonce n’est créée. |
| `CA-05` Type invalide | Refuser une valeur autre que **Troc** ou **Don**. | Appeler le service avec un type invalide. Vérifier le refus et l’absence de création en base. |
| `CA-06` Visiteur non connecté | — | Tenter d’ouvrir le formulaire puis d’envoyer directement une demande sans session. Vérifier que l’application exige la connexion et qu’aucune annonce n’est créée. |

Le test de charge rejoue les publications valides de `CA-02` et `CA-03`. Il mesure la performance et la fiabilité du parcours sur un volume de demandes plus élevé.

### Test de charge de référence du POC

En recette, après la montée en charge, envoyer **5 tentatives par seconde pendant 3 minutes**, moitié **Troc**, moitié **Don**, avec des comptes de test connectés. Pour comparer deux versions, garder le même profil et noter le nombre de tentatives réellement envoyées. En cas d’écart, consigner le problème dans le backlog et rejouer le test après correction.
