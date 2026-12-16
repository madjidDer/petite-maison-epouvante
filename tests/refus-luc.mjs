import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const local = process.argv[2] === "--compose";
const site = local ? "http://127.0.0.1:5173" : "https://epouvante.test";
const auth = local ? "http://127.0.0.1:8080" : "https://auth.epouvante.test";
const titre = local ? "Test refus CI" : process.argv[2];
const password = local
  ? process.env.PME_TEST_PASSWORD
  : readFileSync(0, "utf8");
if (!titre || !password) throw Error("Identifiants ou titre absents");

const browser = await chromium.launch();
let etape = "ouverture du site";
try {
  const page = await browser.newPage();
  await page.goto(site);
  const publier = (token) =>
    page.evaluate(
      async ({ token, titre }) => {
        const res = await fetch("/api/annonces", {
          method: "POST",
          credentials: "omit",
          redirect: "error",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {}),
          },
          body: JSON.stringify({
            titre,
            description: "Test de droits",
            type: "Don",
          }),
        });
        return res.status;
      },
      { token, titre },
    );

  const connexion = page.getByRole("button", { name: "Se connecter" });
  await connexion.waitFor();
  etape = "publication anonyme";
  assert.equal(await publier(), 401);
  console.log("Visiteur : HTTP 401");
  etape = "connexion de Luc à Keycloak";
  await connexion.click();
  await page.locator("#username").waitFor();
  if (new URL(page.url()).origin !== auth) throw Error("Origine inattendue");
  await page.locator("#username").fill("luc");
  await page.locator("#password").fill(password);
  const [exchange] = await Promise.all([
    page.waitForResponse(
      (r) =>
        r.request().method() === "POST" &&
        r.url() === auth + "/realms/pme/protocol/openid-connect/token",
    ),
    page.locator("#kc-login").click(),
  ]);
  assert.equal(exchange.status(), 200);
  const { access_token } = await exchange.json();
  assert.ok(access_token);
  await page.getByText("Bienvenue, luc", { exact: true }).waitFor();
  etape = "contrôle de l’interface lecteur";
  await page
    .getByText("Votre compte permet uniquement la consultation.")
    .waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Nouvelle annonce" }).count(),
    0,
  );
  console.log("Luc connecté en consultation seule");
  etape = "publication de Luc";
  assert.equal(await publier(access_token), 403);
  console.log("Luc : HTTP 403");
  etape = "déconnexion";
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await connexion.waitFor();
} catch (error) {
  // Ne jamais afficher les paramètres de connexion, les jetons ou les URL de retour.
  const detail = Number.isInteger(error.actual)
    ? " (valeur reçue " + error.actual + ")"
    : "";
  console.error("Échec pendant " + etape + detail + " — " + error.name);
  process.exitCode = 1;
} finally {
  await browser.close();
}
