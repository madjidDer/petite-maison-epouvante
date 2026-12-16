import { chromium } from "playwright";
import assert from "node:assert/strict";
import { verifierPublication } from "./publication.mjs";

async function publier(token) {
  const response = await fetch("http://127.0.0.1:3000/api/annonces", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify({ titre: "DVD", description: "Test CI", type: "Don" }),
  });
  return response.status;
}

assert.equal(await publier(), 401);
const browser = await chromium.launch();
try {
  for (const [login, status] of [
    ["luc", 403],
    ["alice", 201],
  ]) {
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:5173/");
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
    if (login === "alice") await verifierPublication(page);
    else
      assert.equal(
        await page.getByRole("button", { name: "Nouvelle annonce" }).count(),
        0,
      );
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await page.getByRole("button", { name: "Se connecter" }).waitFor();
    console.log(login, status, "déconnexion réussie");
    await page.close();
  }
} finally {
  await browser.close();
}
