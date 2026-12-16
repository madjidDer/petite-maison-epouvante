const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Module } = require("@nestjs/common");
const { NestFactory } = require("@nestjs/core");
const { Client, Pool } = require("pg");
const { AnnoncesController } = require("../dist/annonces/annonces.controller");

test("POST /api/annonces avec PostgreSQL", async (t) => {
  const db = new Client();
  await db.connect();
  t.after(async () => {
    try {
      await db.query("ROLLBACK");
    } finally {
      await db.end();
    }
  });
  await db.query("BEGIN");
  await db.query(
    "CREATE TEMP TABLE annonces (LIKE public.annonces INCLUDING ALL) ON COMMIT DROP",
  );

  class ModuleTest {}
  Module({
    controllers: [AnnoncesController],
    providers: [{ provide: Pool, useValue: db }],
  })(ModuleTest);
  const app = await NestFactory.create(ModuleTest, { logger: false });
  t.after(() => app.close());
  // L'identité simulée existe uniquement dans ce serveur de test.
  let membre;
  app.use((req, res, next) => {
    req.user = membre;
    next();
  });
  await app.listen(0, "127.0.0.1");
  const url = (await app.getUrl()) + "/api/annonces";
  const publier = (body) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const saisie = {
    titre: "L'Exorciste",
    description: "DVD en bon état",
    type: "Don",
  };
  assert.equal((await publier(saisie)).status, 401);
  membre = { sub: "membre-test" };
  for (const champ of ["titre", "description", "type"]) {
    const response = await publier({ ...saisie, [champ]: " " });
    assert.equal(response.status, 400);
    assert.ok((await response.json()).erreurs[champ]);
  }
  assert.equal((await publier({ ...saisie, type: "Vente" })).status, 400);
  assert.equal((await db.query("SELECT id FROM annonces")).rowCount, 0);

  for (const type of ["Troc", "Don"]) {
    const response = await publier({ ...saisie, type, auteur: "autre" });
    assert.equal(response.status, 201);
    const { id } = await response.json();
    const { rows } = await db.query(
      "SELECT titre, description, type, auteur FROM annonces WHERE id=$1",
      [id],
    );
    assert.deepEqual(rows, [{ ...saisie, type, auteur: membre.sub }]);
  }
  assert.equal((await db.query("SELECT id FROM annonces")).rowCount, 2);
});
