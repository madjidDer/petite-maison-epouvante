# Compétences de l’équipe et plan de formation

L’équipe se compose d’un architecte logiciel, ancien lead developer, et de deux développeurs juniors qui ont chacun cinq ans d’expérience en alternance. Leur premier objectif est de permettre à un membre de [publier une annonce de troc ou de don](01-besoins-et-backlog.md).

## 1. Comment répartir le travail ?

L’architecte joue le rôle de lead developer. Il fait les choix techniques, accompagne les deux juniors et relit avec eux les parties sensibles du code, notamment celles qui concernent les droits d’accès.

Pour le prototype, je propose de confier l’interface au premier développeur et l’API au second. Au démarrage, le lead adapte cette répartition selon les outils que chacun maîtrise déjà.

| Domaine | Qui s’en charge ? | Compétences à renforcer |
|---|---|---|
| Architecture | Le lead définit les échanges entre l’interface, l’API et la base de données. | Les deux juniors apprennent à suivre le parcours d’une annonce, du formulaire à son enregistrement. |
| Interface | Le premier développeur crée le formulaire avec React et TypeScript. | Vérifier la navigation au clavier et rendre les messages d’erreur faciles à comprendre. |
| API et données | Le second développeur vérifie les champs avec NestJS et enregistre les annonces dans PostgreSQL. | S’assurer qu’une demande refusée ne crée aucune annonce en base. |
| Sécurité | Les deux développeurs intègrent la connexion avec Keycloak, avec l’aide du lead. | Vérifier les droits du membre et rattacher chaque annonce au bon compte. |
| Tests | Le premier développeur teste le parcours avec Playwright. Le second teste les règles métier avec Jest. | Relier les résultats aux six critères d’acceptation du prototype. |
| Livraison | Le lead prépare le pipeline GitHub Actions avec le second développeur. | Savoir repérer la cause d’un échec et relancer les contrôles après correction. |
| Déploiement et suivi | Le lead supervise le déploiement sur Kubernetes. Le second développeur réalise les tests de charge avec JMeter. | Savoir rétablir une version qui fonctionne et utiliser les métriques pour expliquer un ralentissement. |

### Faut-il renforcer l’équipe ?

Pour le prototype, je privilégie une aide ponctuelle. Je vérifierais d’abord avec le technicien de l’entreprise s’il a le temps et l’expérience nécessaires pour accompagner le premier déploiement sur Kubernetes.

Si besoin, un spécialiste externe pourrait intervenir une journée et demie. Il aiderait l’équipe à configurer le déploiement et HTTPS, puis laisserait le lead refaire seul les opérations essentielles, comme revenir à la version précédente et consulter les journaux.

## 2. Formation proposée — Sécuriser la publication d’une annonce

Comment s’assurer qu’une annonce est bien publiée au nom du membre connecté ? C’est la question que les deux développeurs vont traiter pendant un **atelier de 3 h 30 animé par le lead**.

L’objectif est que chacun sache vérifier l’identité du membre et ses droits côté API. Pour déterminer l’auteur de l’annonce, l’API doit utiliser l’identité vérifiée du membre connecté. Une simple valeur envoyée par le formulaire ne suffit pas.

### Déroulement de l’atelier

Les développeurs travaillent sur une application d’exercice avec Keycloak, une API NestJS et une base PostgreSQL de test.

| Durée | Activité |
|---|---|
| 20 min | Suivre ensemble ce qui se passe entre la connexion du membre et la publication de son annonce. |
| 40 min | Comparer deux situations. Dans la première, le visiteur n’est pas connecté. Dans la seconde, il est connecté mais n’a pas le droit de publier. |
| 1 h 15 | Travailler en binôme sur les contrôles d’accès et l’enregistrement de l’auteur. À mi-parcours, les développeurs échangent leurs rôles. |
| 45 min | Écrire et lancer individuellement les quatre tests ci-dessous. |
| 30 min | Revoir les résultats avec le lead et reprendre les points qui posent encore problème. |

### Comment vérifier les acquis ?

| Cas testé | Résultat attendu |
|---|---|
| Le membre A publie un troc. | Le troc est enregistré au nom de A. |
| Le membre B publie un don. | Le don est enregistré au nom de B. |
| Un visiteur essaie de publier sans se connecter. | L’API refuse la demande (HTTP 401). Aucune annonce n’est créée. |
| Un membre connecté sans droit de publication essaie de publier. | L’API refuse la demande (HTTP 403). Aucune annonce n’est créée. |

Le dernier cas est un exercice supplémentaire pour apprendre à distinguer la connexion d’un membre de ses droits.

Chaque développeur valide l’atelier si ses quatre tests réussissent et s’il sait expliquer, sans aide, comment l’API identifie l’auteur. En cas de difficulté, il reprend le point concerné avec le lead, puis refait l’exercice seul.

Lors de la première revue de code du prototype, le lead vérifie avec les deux développeurs qu’ils ont su appliquer ces contrôles au parcours de publication.
