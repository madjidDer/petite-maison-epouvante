import assert from "node:assert/strict";

export async function verifierPublication(page) {
  const bouton = (name) => page.getByRole("button", { name, exact: true });
  const nouvelle = bouton("Nouvelle annonce");
  const titre = page.getByLabel("Titre de l’annonce", { exact: true });
  const description = page.getByLabel("Description", { exact: true });
  const publier = bouton("Publier l’annonce");
  let envois = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/annonces") && r.method() === "POST") envois++;
  });
  await nouvelle.click();
  await description.fill("Bon état");
  await page.getByRole("radio", { name: /^Don/ }).check();
  await publier.click();
  await page.getByText("Renseignez le titre.").waitFor();
  assert.equal(await description.inputValue(), "Bon état");
  await bouton("Annuler").click();
  for (const type of ["Troc", "Don"]) {
    await nouvelle.click();
    const nom = "DVD Alien – " + type;
    await titre.fill(nom);
    const choix = page.getByRole("radio", { name: new RegExp("^" + type) });
    if (type === "Troc") {
      await choix.check();
      await publier.click();
      await page.getByText("Renseignez la description.").waitFor();
    } else {
      await description.fill("DVD en bon état");
      await publier.click();
      await page.getByText("Choisissez Troc ou Don.").waitFor();
    }
    assert.equal(await titre.inputValue(), nom);
    await description.fill("DVD en bon état");
    await choix.check();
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
  assert.equal(envois, 2);
}
