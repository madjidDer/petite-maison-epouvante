const { EventEmitter } = require("node:events");
const { Metriques } = require("../dist/metriques");

test("distingue les publications, les refus et les erreurs sans divulguer la saisie", async () => {
  const mesures = new Metriques();
  for (const statusCode of [201, 400, 401, 403, 500]) {
    const res = Object.assign(new EventEmitter(), { statusCode });
    const suite = jest.fn();
    mesures.observer(
      { method: "POST", url: "/api/annonces?nom=confidentiel" },
      res,
      suite,
    );
    expect(suite).toHaveBeenCalledTimes(1);
    res.emit("finish");
    res.emit("close");
  }
  const texte = await mesures.registre.metrics();
  for (const code of [201, 400, 401, 403, 500]) {
    expect(texte).toContain('pme_publications_total{code="' + code + '"} 1');
  }
  expect(texte).toContain("pme_publication_seconds_count 1");
  expect(texte).not.toContain("confidentiel");
});

test("ignore la santé et ne compte qu’une fois une connexion interrompue", async () => {
  const mesures = new Metriques();
  const res = new EventEmitter();
  const suite = jest.fn();
  mesures.observer({ method: "GET", url: "/api/health" }, res, suite);
  mesures.observer({ method: "POST", url: "/api/annonces" }, res, suite);
  res.emit("close");
  res.emit("finish");
  expect(suite).toHaveBeenCalledTimes(2);
  expect(await mesures.registre.metrics()).toContain(
    'pme_publications_total{code="interrompu"} 1',
  );
});
