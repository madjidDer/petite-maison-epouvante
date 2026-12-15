const { HealthController } = require("./dist/health");
test("confirme que PostgreSQL répond", async () => {
  const query = jest.fn().mockResolvedValue({});
  await expect(new HealthController({ query }).check()).resolves.toEqual({
    status: "ok",
  });
  expect(query).toHaveBeenCalledWith("SELECT 1");
});
test("retourne 503 sans exposer les détails de connexion", async () => {
  const query = jest.fn().mockRejectedValue(new Error("détail interne"));
  await expect(new HealthController({ query }).check()).rejects.toMatchObject({
    status: 503,
    message: "Base indisponible",
  });
});
