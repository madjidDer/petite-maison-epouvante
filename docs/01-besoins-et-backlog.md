# Besoins de la plateforme et backlog du POC

La Petite Maison de l’Épouvante souhaite faire évoluer son site vitrine pour vendre ses produits en ligne, donner accès à son fanzine et permettre à sa communauté d’échanger des objets entre particuliers.

## Besoins de la plateforme cible

| Réf. | Domaine | Besoins |
| --- | --- | --- |
| `DOM-01` | Boutique et commandes | Parcourir le catalogue, commander des produits ou des exclusivités, suivre la livraison et retrouver l’historique des achats. |
| `DOM-02` | Fanzine et abonnements | Acheter des numéros numériques et les lire dans l’espace membre. Souscrire ou renouveler un abonnement papier ou numérique. |
| `DOM-03` | Communauté et modération | Publier et consulter des annonces de troc ou de don, indiquer les objets recherchés et échanger par messagerie. Donner à l’équipe les moyens de modérer l’espace. |
| `DOM-04` | Notifications et recommandations | Recevoir des alertes sur les annonces liées à ses centres d’intérêt, découvrir des produits liés à ses recherches ou à ses achats et gérer ses préférences. |
| `DOM-05` | Actualités et articles | Consulter les actualités et les articles de fond. Publier ces contenus depuis un espace réservé aux personnes habilitées. |
| `DOM-06` | Comptes et accès | Permettre l’accès à l’espace membre et vérifier les droits sur les achats, les annonces et les fonctions de modération ou de publication éditoriale. |

L’interface doit être fluide, ergonomique et respecter le RGAA. L’entreprise souhaite un hébergement en Europe et accorde une importance particulière à la sécurité de la plateforme.

Les échanges passent par HTTPS. L’application contrôle côté serveur l’accès aux données privées et les actions réservées à chaque rôle. Les parcours critiques doivent rester utilisables lors des périodes d’activité élevée, notamment autour du festival.

Le contexte envisage aussi les enchères et la diffusion des productions Evil Ed en V2, puis une diffusion de films du festival à capacité et horaires limités dans une version ultérieure. Ces pistes restent à cadrer avant leur intégration au backlog de livraison.

## Fonctionnalité retenue pour le prototype

**Publier une annonce de troc ou de don depuis un compte connecté.** Cette fonctionnalité répond à un besoin propre à l’espace communautaire et permet de démontrer un parcours complet, de la saisie à la confirmation de publication.

Le membre se connecte, ouvre le formulaire, renseigne le titre et la description de l’objet et choisit entre **Troc** et **Don**. L’application valide et enregistre l’annonce, puis confirme sa publication. Le titre, la description et le type sont obligatoires. La publication est réservée aux membres authentifiés.

Le parcours se termine à la publication. La prise de contact, la conclusion d’un échange et les outils de modération relèvent du développement ultérieur de l’espace communautaire.

## Backlog du POC

### US-01 — Publier une annonce de troc ou de don

**En tant que** membre connecté, **je veux** publier une annonce de troc ou de don **afin de** proposer un objet aux autres membres de la communauté.

### Critères d’acceptation

| Réf. | Étant donné | Quand | Alors |
| --- | --- | --- | --- |
| `CA-01` | Un membre est connecté. | Il ouvre le formulaire de publication depuis son espace. | Le formulaire affiche un champ titre, un champ description et un choix entre **Troc** et **Don**. |
| `CA-02` | Un membre connecté a renseigné un titre et une description. | Il choisit **Troc** et soumet le formulaire. | L’annonce est enregistrée avec le titre et la description saisis, le type **Troc** et le compte du membre comme auteur. Une confirmation de publication s’affiche. |
| `CA-03` | Un membre connecté a renseigné un titre et une description. | Il choisit **Don** et soumet le formulaire. | L’annonce est enregistrée avec le titre et la description saisis, le type **Don** et le compte du membre comme auteur. Une confirmation de publication s’affiche. |
| `CA-04` | Un membre connecté laisse le titre ou la description vide, ou ne sélectionne aucun type. | Il soumet le formulaire. | Le formulaire indique les champs à compléter et aucune annonce n’est enregistrée. |
| `CA-05` | Un membre connecté soumet un titre et une description avec un type autre que **Troc** ou **Don**. | L’application valide la demande. | La demande est refusée et aucune annonce n’est enregistrée. |
| `CA-06` | Un visiteur n’est pas connecté. | Il tente d’accéder au formulaire ou d’envoyer une demande de publication. | L’application exige une authentification et aucune annonce n’est enregistrée. |
