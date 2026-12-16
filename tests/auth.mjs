import { chromium } from "playwright";
import assert from "node:assert/strict";
import { verifierPublication } from "./publication.mjs";
import { rapport, total, valider } from "./preuves.mjs";

async function publier(token, type = "Don") {
  const response = await fetch("http://127.0.0.1:3000/api/annonces", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify({ titre: "DVD", description: "Test CI", type }),
  });
  return response.status;
}

let termine = false;
const browser = await chromium.launch();
try {
  for (const [login, status] of [
    ["luc", 403],
    ["alice", 201],
  ]) {
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:5173/");
    await page.getByRole("button", { name: "Se connecter" }).waitFor();
    if (login === "luc") {
      const avant = await total();
      assert.equal(await page.locator("form").count(), 0);
      assert.equal(
        await page.getByRole("button", { name: "Nouvelle annonce" }).count(),
        0,
      );
      assert.equal(await publier(), 401);
      assert.equal(await total(), avant);
      await valider("CA-06", page);
    }
    await page.getByRole("button", { name: "Se connecter" }).click();
    await page.locator("#username").fill(login);
    await page.locator("#password").fill(process.env.PME_TEST_PASSWORD);
    const exchange = page.waitForResponse(
      (r) =>
        r.request().method() === "POST" &&
        r.url().endsWith("/protocol/openid-connect/token"),
    );
    await page.locator("#kc-login").click();
    const tokens = await (await exchange).json();
    await page.getByText("Bienvenue, " + login).waitFor();
    assert.equal(await publier(tokens.access_token), status);
    if (login === "alice") {
      const avant = await total();
      assert.equal(await publier(tokens.access_token, "Vente"), 400);
      assert.equal(await total(), avant);
      await valider("CA-05");
      const sujet = JSON.parse(
        Buffer.from(tokens.access_token.split(".")[1], "base64url").toString(),
      ).sub;
      assert.ok(sujet);
      await verifierPublication(page, sujet);
    } else
      assert.equal(
        await page.getByRole("button", { name: "Nouvelle annonce" }).count(),
        0,
      );
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await page.getByRole("button", { name: "Se connecter" }).waitFor();
    console.log(login, status, "déconnexion réussie");
    await page.close();
  }
  termine = true;
} finally {
  await browser.close();
  await rapport(termine);
}
