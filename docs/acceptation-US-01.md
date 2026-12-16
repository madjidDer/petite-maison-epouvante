# US-01 — Publier une annonce de troc ou de don

Le test suit le [parcours du membre](01-besoins-et-backlog.md) dans Chromium. Alice peut publier. Luc, qui dispose seulement du droit de consultation, reçoit une réponse HTTP 403. Un visiteur sans session reçoit une réponse HTTP 401.

## Lire le résultat

Dans [GitHub Actions](https://github.com/madjidDer/petite-maison-epouvante/actions/workflows/poc.yml), ouvrir l’exécution du commit présenté. Le résumé affiche le nombre de critères démontrés sur six. La cible est **6/6**. L’archive **acceptation-US-01** contient le rapport daté avec le numéro de commit et les captures du parcours. Un scénario interrompu ne compte pas comme une réussite.

| Critère | Ce que le test vérifie | Preuve |
|---|---|---|
| CA-01 | Depuis l’espace d’Alice, le formulaire présente le titre, la description et les choix Troc et Don. | CA-01.png |
| CA-02 | Le troc reçoit une réponse 201. Le titre, la description, le type et l’auteur de la ligne PostgreSQL correspondent à la saisie et au compte connecté. | CA-02.png et contrôle SQL |
| CA-03 | Le même parcours enregistre un don et affiche sa confirmation. | CA-03.png et contrôle SQL |
| CA-04 | Le test omet successivement le titre, la description et le type. Il contrôle les messages, la saisie conservée et l’absence d’envois supplémentaires. | CA-04.png montre le dernier cas. Le test vérifie les trois. |
| CA-05 | Une requête authentifiée envoie le type « Vente », impossible à choisir dans le formulaire. L’API répond 400 et le nombre d’annonces reste inchangé. | Journal CA-05 et contrôle SQL |
| CA-06 | Le visiteur voit le bouton de connexion. Il ne voit ni formulaire ni bouton de publication. Sa demande directe reçoit une réponse 401 sans création en base. | CA-06.png et contrôle SQL |

## Reproduire le parcours

Suivre le [démarrage local](../README.md) sur une base de démonstration isolée. Aucun autre utilisateur ne doit y publier pendant le test, car certains contrôles comparent le nombre d’annonces avant et après une action.

```sh
npx playwright install chromium --only-shell
node --env-file=.env tests/auth.mjs
```

Le test crée trois annonces de démonstration, dont une par appel direct à l’API. Il laisse les données dans la base locale. La CI utilise une base éphémère. Le rapport local se trouve dans `preuves/acceptation/rapport.md`.

Le [test des accès](../tests/auth.mjs) ouvre les sessions Keycloak. Le [test du formulaire](../tests/publication.mjs) vérifie les écrans et les requêtes. Les [contrôles PostgreSQL](../tests/preuves.mjs) relisent chaque annonce par l’identifiant retourné par l’API. Les captures complètent ces vérifications. Elles ne suffisent pas à établir la persistance des données.
