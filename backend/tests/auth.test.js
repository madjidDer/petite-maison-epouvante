const { GardeMembre } = require("../dist/auth");

const verifier = jest.fn();
const garde = new GardeMembre(verifier);
function contexte(authorization) {
  const req = { headers: { authorization } };
  return { req, switchToHttp: () => ({ getRequest: () => req }) };
}
beforeEach(() => verifier.mockReset());

test("refuse une requête sans jeton", async () => {
  await expect(garde.canActivate(contexte())).rejects.toMatchObject({
    status: 401,
  });
  expect(verifier).not.toHaveBeenCalled();
});
test("refuse un jeton non valide", async () => {
  verifier.mockRejectedValue(new Error());
  await expect(
    garde.canActivate(contexte("Bearer invalide")),
  ).rejects.toMatchObject({ status: 401 });
});
test("un lecteur ne peut pas publier", async () => {
  verifier.mockResolvedValue({
    sub: "lecteur",
    realm_access: { roles: ["lecteur"] },
  });
  await expect(
    garde.canActivate(contexte("Bearer lecture")),
  ).rejects.toMatchObject({ status: 403 });
});
test("utilise le sujet vérifié du membre", async () => {
  verifier.mockResolvedValue({
    sub: "alice",
    realm_access: { roles: ["membre"] },
  });
  const ctx = contexte("Bearer valide");
  await expect(garde.canActivate(ctx)).resolves.toBe(true);
  expect(ctx.req.user).toEqual({ sub: "alice" });
});
