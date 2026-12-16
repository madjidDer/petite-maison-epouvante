const { AnnoncesController } = require("../dist/annonces/annonces.controller");

const membre = { user: { sub: "membre-1" } };
const annonce = { titre: "DVD", description: "Bon état", type: "Don" };
const query = jest.fn();
const api = new AnnoncesController({ query });

beforeEach(() => query.mockReset());

test("refuse une publication sans identité vérifiée", async () => {
  await expect(
    api.publier({}, { ...annonce, auteur: "faux" }),
  ).rejects.toMatchObject({ status: 401 });
  expect(query).not.toHaveBeenCalled();
});

test.each([null, {}, { ...annonce, type: "Vente" }])(
  "refuse %j sans écrire en base",
  async (corps) => {
    await expect(api.publier(membre, corps)).rejects.toMatchObject({
      status: 400,
      response: { erreurs: { type: expect.any(String) } },
    });
    expect(query).not.toHaveBeenCalled();
  },
);

test.each(["Troc", "Don"])("associe le %s au membre connecté", async (type) => {
  query.mockResolvedValue({ rows: [{ id: 1 }] });
  await expect(
    api.publier(membre, { ...annonce, type, auteur: "autre" }),
  ).resolves.toEqual({ id: 1 });
  expect(query).toHaveBeenCalledWith(
    expect.stringContaining("INSERT INTO annonces"),
    ["DVD", "Bon état", type, "membre-1"],
  );
});
