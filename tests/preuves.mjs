import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { Pool } from "pg";
import assert from "node:assert/strict";

const db = new Pool();
const criteres = new Map([
  ["CA-01", "Titre, description et deux types visibles"],
  ["CA-02", "Troc confirmé et enregistré au nom du membre"],
  ["CA-03", "Don confirmé et enregistré au nom du membre"],
  ["CA-04", "Trois omissions signalées sans envoi ni écriture"],
  ["CA-05", "Type Vente refusé par l’API sans écriture"],
  ["CA-06", "Formulaire inaccessible et publication anonyme refusée"],
]);
const succes = new Set();
const dossier = "preuves/acceptation";
mkdirSync(dossier, { recursive: true });

export async function valider(code, page) {
  if (page)
    await page.screenshot({
      path: dossier + "/" + code + ".png",
      fullPage: true,
    });
  succes.add(code);
  console.log(code, "OK", criteres.get(code));
}

export async function total() {
  return (await db.query("SELECT count(*)::integer AS total FROM annonces"))
    .rows[0].total;
}

export async function verifierLigne(id, annonce, auteur) {
  const { rows } = await db.query(
    "SELECT titre, description, type, auteur FROM annonces WHERE id=$1",
    [id],
  );
  // Ne pas afficher les identifiants dans les journaux de la CI.
  assert.equal(rows.length, 1);
  assert.ok(rows[0].auteur === auteur, "Auteur différent du membre connecté");
  const { titre, description, type } = rows[0];
  assert.deepEqual({ titre, description, type }, annonce);
}

export async function rapport(termine) {
  await db.end();
  const lignes = Array.from(
    criteres,
    ([code, libelle]) =>
      `| ${code} | ${libelle} | ${succes.has(code) ? "Réussi" : "Non démontré"} |`,
  );
  const texte = [
    `## US-01 — ${succes.size}/${criteres.size} critères démontrés`,
    "",
    `Version ${process.env.GITHUB_SHA ?? "locale"} · ${new Date().toISOString()}`,
    "",
    "| Critère | Vérification | Résultat |",
    "|---|---|---|",
    ...lignes,
    "",
  ].join("\n");
  writeFileSync(dossier + "/rapport.md", texte);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, texte);
  if (termine) assert.equal(succes.size, criteres.size, "Parcours incomplet");
}
