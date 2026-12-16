# La Petite Maison de l’Épouvante

La Petite Maison de l’Épouvante vend des produits liés aux univers de l’horreur et du fantastique, édite un fanzine et organise un festival. L’entreprise souhaite faire évoluer son site vitrine vers une plateforme de vente en ligne et d’échange entre passionnés.

## Périmètre de la plateforme

La plateforme cible réunit la boutique en ligne, la liseuse et les abonnements au fanzine, les actualités, l’espace membre et une communauté de troc et de don. Elle comprend aussi la messagerie, la modération, les notifications et les recommandations.

## Périmètre du POC

Le développement du POC se concentre sur la **publication d’une annonce de troc ou de don**. Depuis son espace connecté, un membre peut proposer un objet en renseignant un titre, une description et le type d’annonce. Une confirmation lui indique que son annonce a été publiée.

## Documentation

- [Besoins et backlog](docs/01-besoins-et-backlog.md)
- [Maquette de la plateforme et du POC](docs/02-maquette.pdf)
- [Qualité et stratégie de tests](docs/03-qualite-et-strategie-de-tests.md)
- [Cycle DevSecOps et pipeline CI/CD](docs/04-devsecops-et-cicd.md)
- [Architecture technique de la plateforme](docs/05-architecture-technique.md)
- [Compétences de l’équipe et plan de formation](docs/06-competences-et-formation.md)
- [Registre des risques de livraison](docs/07-risques-projet.xlsx)
- [Expérimentation GitHub Actions, Jest et Trivy](docs/08-experimentation.md)
- [Tests d’acceptation de la publication](docs/acceptation-US-01.md)

## Démarrer le prototype en local

Utiliser Node.js 24 avec npm et Docker Compose. Depuis la racine du dépôt, copier `.env.example` dans `.env` lors de la première installation. Les valeurs proposées sont réservées au développement local.

```sh
npm ci
docker compose up -d --wait postgres keycloak
npm run migrate -w backend
npm run build
npm start -w backend
```

Dans un second terminal, lancer `npm run dev -w frontend` puis ouvrir [l’espace membre](http://127.0.0.1:5173/). L’adresse exacte est enregistrée dans Keycloak. Au premier démarrage, attendre que [le domaine pme](http://127.0.0.1:8080/realms/pme/.well-known/openid-configuration) réponde avant de se connecter. La route publique `/api/health` vérifie la connexion à PostgreSQL.

## Suivre les publications dans Grafana

Pour la démonstration, utiliser le profil Docker Compose `supervision` après la migration PostgreSQL. Il lance l’API à la place de `npm start -w backend`. Arrêter le serveur NestJS local s’il occupe déjà le port 3000.

```sh
docker compose --profile supervision up -d --build
npm run dev -w frontend
```

Ouvrir [Troc et don dans Grafana](http://127.0.0.1:3001/d/pme-annonces) puis publier une annonce avec Alice. [Prometheus](http://127.0.0.1:9090/targets) interroge le port interne 9464 de l’API toutes les cinq secondes. Grafana est en lecture seule anonyme sur la boucle locale pour cette démonstration. Arrêter les services avec `docker compose --profile supervision down`.

Le tableau affiche l’état de la collecte, les publications réussies, les erreurs serveur, le débit par code HTTP et le p95 des publications réussies. Les compteurs repartent de zéro au redémarrage de l’API. Les courbes utilisent une fenêtre d’une minute et nécessitent plusieurs collectes. Sans nouvelle publication réussie, le p95 peut être absent.

Le p95 est une estimation issue de l’histogramme côté serveur. Les refus 400, 401 et 403 sont distingués des erreurs 5xx. Les objectifs de 800 ms et de 1 % d’échecs concernent les tentatives valides mesurées côté client pendant le test de charge JMeter. Les [contrôles de supervision](tests/supervision.mjs) vérifient les compteurs d’une exécution isolée du parcours en CI.

## Images du prototype

Pour tester les images sur une machine de développement avec Docker Compose, créer `.env` depuis `.env.example` et arrêter les serveurs locaux qui utilisent les ports 3000 et 5173. Depuis la racine du dépôt, lancer les commandes suivantes.

```sh
docker compose --profile supervision --profile images up -d --build --wait
docker compose --profile supervision exec -T api node backend/migrations/migrate.cjs
```

Le [frontend local](http://127.0.0.1:5173/) est servi par Caddy. Il relaie les appels `/api/*` vers `API_UPSTREAM` (par défaut `api:3000`). Le navigateur lit l’adresse publique de Keycloak dans `/config.json`. Compose fournit `KEYCLOAK_URL=http://127.0.0.1:8080`. L’image utilise `https://auth.epouvante.test` par défaut. La terminaison TLS relève de l’entrée du cluster. Pour arrêter la démonstration, lancer `docker compose --profile supervision --profile images down`.

La CI teste les images et dépose les rapports dans `trivy-images`. Une vulnérabilité élevée ou critique bloque la publication. Sur `main`, après réussite des contrôles, GitHub Actions transfère les deux images testées au job de publication sans les reconstruire. Le nom de version correspond au SHA complet du commit.

- `ghcr.io/madjidder/petite-maison-epouvante-api`
- `ghcr.io/madjidder/petite-maison-epouvante-frontend`

Le résumé du job de publication donne les empreintes des images pour le déploiement. L’accès à un paquet privé depuis K3s demande une autorisation de lecture du registre.

## Connexion et comptes de démonstration

Keycloak importe le [domaine de démonstration](infrastructure/keycloak/pme-realm.json) à la création du conteneur. Le compte `alice` possède le rôle `membre` et peut publier. Le compte `luc` possède le rôle `lecteur` et peut uniquement consulter. Les deux utilisent la valeur de `PME_TEST_PASSWORD` dans le fichier `.env`. Pour une installation existante, reprendre les deux lignes Keycloak de `.env.example`.

Le navigateur utilise le flux OpenID Connect par code avec PKCE et conserve les jetons en mémoire. L’API vérifie la signature, l’émetteur, l’audience, le client, le type et l’expiration du jeton avant de contrôler le rôle. Le serveur de développement HTTP et les comptes de test sont réservés à la machine locale.

Pour arrêter les serveurs, utiliser Ctrl+C dans chaque terminal puis `docker compose down`. Le volume PostgreSQL conserve les données.

## Publication d’une annonce

La route `POST /api/annonces` accepte un titre, une description et un type parmi `Troc` et `Don`. L’API utilise le champ `sub` du jeton vérifié comme auteur. Elle répond HTTP 201 avec l’identifiant créé ou HTTP 400 avec les erreurs par champ. Sans identité vérifiée, elle répond HTTP 401. Un compte sans rôle `membre` reçoit HTTP 403.

Après la compilation et la migration, lancer `npm run test:integration -w backend`. Le test démarre un serveur NestJS sur un port local temporaire et simule le membre uniquement dans ce serveur. Il vérifie les réponses HTTP et le contenu d’une table PostgreSQL temporaire créée à partir du schéma des annonces.

## Contrôles du prototype

Pour essayer le formulaire, se connecter avec `alice` et choisir **Nouvelle annonce**. Saisir un titre et une description, puis sélectionner **Troc** ou **Don**. La confirmation affiche l’objet et le type après enregistrement. Le compte `luc` accède uniquement à la consultation.

Pour reproduire le test sur une base de démonstration, démarrer les deux serveurs, puis lancer `npx playwright install chromium --only-shell` et `node --env-file=.env tests/auth.mjs` depuis la racine. Le test vérifie les deux sessions et crée trois annonces avec Alice, une par appel direct à l’API puis deux depuis le formulaire. Chaque champ obligatoire est omis à tour de rôle pour vérifier que le navigateur bloque l’envoi et conserve la saisie. La CI utilise une base éphémère.

Lancer `npm run lint`, `npm run build` et `npm test`. La [CI du prototype](.github/workflows/poc.yml) vérifie aussi la connexion à une base PostgreSQL isolée et analyse les dépendances avec Trivy. Jest mesure la couverture des sources du backend hors démarrage du serveur, avec un seuil de 80 % des branches.
