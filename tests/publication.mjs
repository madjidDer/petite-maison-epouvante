import assert from "node:assert/strict";

export async function verifierPublication(page) {
  const bouton = (name) => page.getByRole("button", { name, exact: true });
  const nouvelle = bouton("Nouvelle annonce");
  const titre = page.getByLabel("Titre de l’annonce", { exact: true });
  const description = page.getByLabel("Description", { exact: true });
  const publier = bouton("Publier l’annonce");
  await nouvelle.click({ timeout: 5000 });
  await bouton("Annuler").click();
  for (const type of ["Troc", "Don"]) {
    await nouvelle.click();
    const nom = "DVD Alien – " + type;
    await titre.fill(nom);
    await publier.click();
    await page.getByText("Renseignez la description.").waitFor();
    await page.getByText("Choisissez Troc ou Don.").waitFor();
    assert.equal(await titre.inputValue(), nom);
    await description.fill("DVD en bon état");
    await page.getByRole("radio", { name: new RegExp("^" + type) }).check();
    const reponse = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/annonces") && r.request().method() === "POST",
    );
    await publier.click();
    const resultat = await reponse;
    assert.equal(resultat.status(), 201);
    assert.deepEqual(resultat.request().postDataJSON(), {
      titre: nom,
      description: "DVD en bon état",
      type,
    });
    await page.getByRole("heading", { name: "Annonce publiée" }).waitFor();
    await page.getByText(nom, { exact: true }).waitFor();
    await page.getByText(type, { exact: true }).waitFor();
    await bouton("Retour à l’espace membre").click();
  }
}
