import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";
import { appendFileSync } from "node:fs";

async function grafana(path) {
  const res = await fetch("http://127.0.0.1:3001/api/" + path, {
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(res.status, 200, path + " HTTP " + res.status);
  return res.json();
}

async function lire(expr) {
  const prefix = "datasources/proxy/uid/pme-prom/api/v1/query?query=";
  const resultat = await grafana(prefix + encodeURIComponent(expr));
  assert.equal(resultat.status, "success");
  return resultat.data.result;
}

async function verifier() {
  const { dashboard } = await grafana("dashboards/uid/pme-annonces");
  assert.equal(dashboard.panels.length, 5);
  for (const panel of dashboard.panels) await lire(panel.targets[0].expr);
  assert.equal((await lire('up{job="annonces"}'))[0]?.value[1], "1");
  const codes = Object.fromEntries(
    (await lire("pme_publications_total")).map((s) => [
      s.metric.code,
      Number(s.value[1]),
    ]),
  );
  assert.deepEqual(codes, { 201: 3, 400: 1, 401: 1, 403: 1 });
  assert.equal((await lire("pme_publication_seconds_count"))[0]?.value[1], "3");
}

// La collecte est asynchrone et intervient toutes les cinq secondes.
for (let essai = 1; ; essai++) {
  try {
    await verifier();
    break;
  } catch (erreur) {
    if (essai >= 12) throw erreur;
    await pause(2500);
  }
}
const bilan =
  "Supervision vérifiée via Grafana et Prometheus. Trois publications HTTP 201 chronométrées et un refus de chaque type (400, 401, 403).";
console.log(bilan);
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, "\n" + bilan + "\n");
