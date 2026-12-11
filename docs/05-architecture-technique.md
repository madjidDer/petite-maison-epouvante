# Architecture microservices de La Petite Maison de l’Épouvante

L’architecture cible répartit les [six domaines de la plateforme](01-besoins-et-backlog.md) entre **cinq microservices métier et un service d’identité**. Chaque microservice métier a sa propre API, ses données et sa version déployable. Cette séparation permet, par exemple, de faire évoluer la boutique sans redéployer le fanzine. En échange, les équipes doivent tester les contrats entre services et suivre les échanges asynchrones.

## 1. Vue de contexte

[![Le visiteur consulte les contenus publics. Le membre accède aux achats, au fanzine et aux échanges communautaires. L’équipe interne gère les contenus, la boutique et la modération. La plateforme échange avec le prestataire de paiement, le transporteur et le prestataire e-mail.](images/architecture-contexte.jpeg)](images/architecture-contexte.jpeg)

Le visiteur consulte les contenus publics. Le membre accède aux achats, au fanzine et aux échanges communautaires. L’équipe interne gère les contenus, la boutique et la modération. La plateforme échange avec le prestataire de paiement, le transporteur et le prestataire e-mail.

## 2. Vue des conteneurs

[![Caddy route les requêtes vers React, Keycloak et les cinq microservices métier. PostgreSQL stocke les données et RabbitMQ transporte les événements.](images/architecture-conteneurs.jpeg)](images/architecture-conteneurs.jpeg)

Caddy route les requêtes vers React, Keycloak et les cinq microservices métier. PostgreSQL stocke les données et RabbitMQ transporte les événements.

### Services et responsabilités

| Service | Responsabilité | Données dont il est responsable |
| --- | --- | --- |
| **Identité · Keycloak** (`DOM-06`) | Connexion OpenID Connect (OIDC), sessions et rôles. | Comptes, sessions et rôles dans une base propre à Keycloak. |
| **Commerce** (`DOM-01`) | Catalogue, disponibilités, panier, commandes, paiement et suivi de livraison. | Produits, stocks de vente, commandes, références de paiement et de livraison. |
| **Fanzine** (`DOM-02`) | Numéros, abonnements et contrôle du droit de lecture. | Métadonnées de numéros, abonnements et droits de lecture. Les fichiers restent dans le stockage S3 privé. |
| **Communauté** (`DOM-03`) | Annonces Troc/Don, recherches des membres, messagerie et modération. | Annonces, recherches, conversations et signalements. |
| **Engagement** (`DOM-04`) | Préférences, recommandations et envoi de notifications. | Préférences, historique d’envoi et données nécessaires aux recommandations. |
| **Éditorial** (`DOM-05`) | Actualités, brouillons et publication par les comptes habilités. | Articles, états de publication et références des médias. |

Les choix techniques proposés sont **React et TypeScript** pour l’interface, **NestJS** pour les cinq API métier, **PostgreSQL** pour les données, **RabbitMQ** pour les événements et un stockage objet privé compatible **S3**. Chaque service dispose d’une base logique et d’un compte SQL propres, y compris si plusieurs bases sont hébergées sur la même instance PostgreSQL. Un service obtient les données d’un autre via l’API ou les événements de ce dernier. [Modules NestJS](https://docs.nestjs.com/modules) · [Transactions PostgreSQL](https://www.postgresql.org/docs/current/tutorial-transactions.html)

## 3. Vue de déploiement et de sécurité réseau

[![Caddy constitue l’entrée HTTPS. Les services tournent sur Kubernetes en Europe. Le pipeline CI/CD publie les images dans GHCR et les déploiements les référencent par leur empreinte SHA-256.](images/architecture-deploiement-securite.jpeg)](images/architecture-deploiement-securite.jpeg)

Caddy constitue l’entrée HTTPS. Les services tournent sur Kubernetes en Europe. Le pipeline CI/CD publie les images dans GHCR et les déploiements les référencent par leur empreinte SHA-256.

| Zone | Architecture cible et mesures de sécurité |
| --- | --- |
| **Entrée publique** | Nom de domaine et point d’entrée HTTPS. Le proxy filtre le routage, limite la taille des requêtes et le débit des routes sensibles. Les interfaces d’administration utilisent un accès séparé. |
| **Services privés** | **Kubernetes managé en région européenne** proposé pour la cible. Un déploiement par service, conteneurs sans privilèges, identités de service distinctes et trafic interne bloqué par défaut avec les seules ouvertures nécessaires. Les accès d’exploitation passent par des comptes nominatifs avec MFA. [Politiques réseau Kubernetes](https://kubernetes.io/docs/concepts/services-networking/network-policies/) |
| **Données et intégrations** | PostgreSQL, RabbitMQ et les accès aux métriques restent privés. Le point d’accès HTTPS de S3 est joignable par la liseuse et les objets restent privés. Recette et production disposent de ressources et de secrets séparés. Les secrets proviennent de l’environnement d’exécution. Les sauvegardes sont chiffrées et testées en restauration. |
| **Exploitation** | Vérifier le démarrage et la disponibilité par service. Surveiller le p95, les erreurs, les changements de droits et les messages en attente. Dimensionner les réplicas à partir des profils de charge, garder l’état dans les services de données et tracer les versions avec le [pipeline CI/CD](04-devsecops-et-cicd.md). |

## 4. Vue des données

[![Chaque service écrit dans sa propre base logique. Les services échangent via leurs API ou RabbitMQ. Fanzine vérifie le droit de lecture et renvoie à la liseuse une URL signée temporaire pour récupérer le fichier depuis S3.](images/architecture-donnees.jpeg)](images/architecture-donnees.jpeg)

Chaque service écrit dans sa propre base logique. Les services échangent via leurs API ou RabbitMQ. Fanzine vérifie le droit de lecture et renvoie à la liseuse une URL signée temporaire pour récupérer le fichier depuis S3.

### Échanges principaux

| Flux | Protocole | Données et contrôles |
| --- | --- | --- |
| **Navigateur → Caddy / Ingress → interface et API** | HTTPS, REST/JSON | Le point d’entrée distribue les requêtes par route, par exemple `/api/annonces` vers Communauté. Les liaisons vers les services cibles sont chiffrées. Chaque API valide les entrées et décide des autorisations. |
| **Interface ↔ Keycloak, API → clés publiques Keycloak** | OIDC sur HTTPS | L’interface utilise le flux par code d’autorisation avec PKCE. Elle conserve ses jetons en mémoire. Chaque API vérifie la signature, l’émetteur, l’audience et l’expiration du jeton, puis les droits sur la ressource demandée. [Adaptateur JavaScript Keycloak](https://www.keycloak.org/securing-apps/javascript-adapter) · [Autorisations OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) |
| **Chaque service → sa base PostgreSQL** | SQL sur TLS | Accès privé avec un compte aux droits limités à sa base. Un compte distinct applique les migrations. |
| **Commerce → RabbitMQ → Fanzine et Engagement** | AMQPS | Une confirmation de paiement validée produit `CommandePayee`. Pour les numéros concernés, Fanzine accorde le droit de lecture. Engagement traite les données d’achat nécessaires selon les préférences du membre. |
| **Communauté → RabbitMQ → Engagement** | AMQPS | `AnnoncePubliee` déclenche le calcul des alertes correspondant aux préférences. L’événement véhicule l’identifiant de l’annonce et les informations de classement nécessaires. |
| **Fanzine et Éditorial → stockage privé** | API objet sur HTTPS | Fanzine contrôle le droit de lecture, puis délivre un lien HTTPS signé et temporaire. Éditorial gère les médias des articles, dont la publication est réservée aux comptes habilités. |
| **Liseuse → stockage S3** | HTTPS | Le navigateur utilise le lien signé temporaire renvoyé par Fanzine pour récupérer le fichier directement depuis S3. |
| **Commerce et Engagement ↔ prestataires** | HTTPS | Commerce initie le paiement et suit les livraisons. Les notifications entrantes du prestataire passent par une route dédiée de Caddy. Commerce vérifie leur signature, rapproche le paiement de la commande et déduplique les confirmations. Les données de carte restent chez le prestataire. Engagement utilise le service d’e-mail. |
| **Services → observabilité** | Export privé de télémétrie | Journaux structurés, identifiant de corrélation, délais et erreurs par service. Les jetons, secrets et contenus privés sont exclus des traces. |

Pour les échanges asynchrones, le service enregistre l’événement avec la transaction métier avant de l’envoyer. RabbitMQ accuse réception au producteur. Le consommateur traite l’identifiant d’événement une seule fois et accuse réception après enregistrement. Les messages qui échouent à plusieurs reprises vont dans une file d’erreur pour investigation et rejeu. [Guide de fiabilité RabbitMQ](https://www.rabbitmq.com/docs/reliability)

Les enchères et la diffusion de vidéos restent des évolutions à concevoir lors de leur cadrage.
