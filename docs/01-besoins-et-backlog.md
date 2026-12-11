# Besoins et périmètre de la V1

La Petite Maison de l’Épouvante souhaite faire évoluer son site vitrine pour vendre ses produits en ligne, donner accès à son fanzine et permettre à sa communauté d’échanger des objets entre particuliers.

## Besoins de la plateforme cible

| Domaine | Besoins |
| --- | --- |
| Vente en ligne | Acheter les produits proposés en magasin et les exclusivités du site, puis suivre ses achats et retrouver leur historique dans son espace personnel. |
| Fanzine | Acheter et lire des numéros numériques depuis un espace connecté. Souscrire ou renouveler un abonnement papier ou numérique. |
| Troc et don | Proposer des objets à échanger ou à donner, indiquer les objets recherchés et discuter entre membres. Donner à l’équipe les moyens de modérer cet espace. |
| Notifications et recommandations | Recevoir des alertes sur les annonces correspondant à ses centres d’intérêt, découvrir des produits liés à ses recherches ou à ses achats et gérer ses préférences depuis son espace personnel. |
| Actualités | Consulter les nouvelles et les articles de fond du site, accessibles à tous les visiteurs. |

L’interface doit être fluide, ergonomique et respecter le RGAA. L’entreprise souhaite un hébergement en Europe et accorde une importance particulière à la sécurité de la plateforme.

## Fonctionnalité retenue pour le prototype

**Publier une annonce de troc ou de don depuis un compte connecté.** Cette fonctionnalité répond à un besoin propre à l’espace communautaire et permet de démontrer un parcours complet, de la saisie à la confirmation de publication.

Le membre se connecte, ouvre le formulaire, renseigne le titre et la description de l’objet et choisit entre **Troc** et **Don**. L’application valide et enregistre l’annonce, puis confirme sa publication. Le titre, la description et le type sont obligatoires. La publication est réservée aux membres authentifiés.

Le parcours se termine à la publication. La prise de contact, la conclusion d’un échange et les outils de modération relèvent du développement ultérieur de l’espace communautaire.

## Backlog de la V1

### US-01 — Publier une annonce de troc ou de don

**En tant que** membre connecté, **je veux** publier une annonce de troc ou de don **afin de** proposer un objet aux autres membres de la communauté.

### Critères d’acceptation

| Réf. | Étant donné | Quand | Alors |
| --- | --- | --- | --- |
| CA-01 | Un membre est connecté. | Il ouvre le formulaire de publication depuis son espace. | Le formulaire affiche un champ titre, un champ description et un choix entre **Troc** et **Don**. |
| CA-02 | Un membre connecté a renseigné un titre et une description. | Il choisit **Troc** et soumet le formulaire. | L’annonce est enregistrée avec le titre et la description saisis, le type **Troc** et le compte du membre comme auteur. Une confirmation de publication s’affiche. |
| CA-03 | Un membre connecté a renseigné un titre et une description. | Il choisit **Don** et soumet le formulaire. | L’annonce est enregistrée avec le titre et la description saisis, le type **Don** et le compte du membre comme auteur. Une confirmation de publication s’affiche. |
| CA-04 | Un membre connecté laisse le titre ou la description vide, ou ne sélectionne aucun type. | Il soumet le formulaire. | Le formulaire indique les champs à compléter et aucune annonce n’est enregistrée. |
| CA-05 | Un membre connecté soumet un titre et une description avec un type autre que **Troc** ou **Don**. | L’application valide la demande. | La demande est refusée et aucune annonce n’est enregistrée. |
| CA-06 | Un visiteur n’est pas connecté. | Il tente d’accéder au formulaire ou d’envoyer une demande de publication. | L’application exige une authentification et aucune annonce n’est enregistrée. |
