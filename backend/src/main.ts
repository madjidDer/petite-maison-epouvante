import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Pool } from "pg";
import { HealthController } from "./health";
import { AnnoncesController } from "./annonces/annonces.controller";
import { GardeMembre } from "./auth";
import { createServer } from "node:http";
import { Metriques } from "./metriques";
import { createRemoteJWKSet, jwtVerify } from "jose";
@Module({
  controllers: [HealthController, AnnoncesController],
  providers: [
    {
      provide: Pool,
      useFactory: () =>
        new Pool({ connectionTimeoutMillis: 3000, query_timeout: 3000 }),
    },
  ],
})
class AppModule {}
async function start() {
  const app = await NestFactory.create(AppModule);
  const mesures = new Metriques();
  app.use(mesures.observer.bind(mesures));
  const issuer =
    process.env.KEYCLOAK_ISSUER ?? "http://127.0.0.1:8080/realms/pme";
  const keys = createRemoteJWKSet(
    new URL(
      process.env.KEYCLOAK_JWKS_URL ??
        issuer + "/protocol/openid-connect/certs",
    ),
  );
  const garde = new GardeMembre(async (token) => {
    const { payload } = await jwtVerify(token, keys, {
      issuer,
      audience: "annonces-api",
      algorithms: ["RS256"],
      requiredClaims: ["exp", "sub"],
    });
    if (payload.azp !== "pme-web" || payload.typ !== "Bearer")
      throw new Error();
    return payload;
  });
  app.useGlobalGuards({
    canActivate: (ctx) =>
      ctx.getClass() === HealthController || garde.canActivate(ctx),
  });
  const hote = process.env.LISTEN_HOST ?? "127.0.0.1";
  await app.listen(3000, hote);
  createServer(async (req, res) => {
    if (req.method !== "GET" || req.url !== "/metrics") {
      res.writeHead(404).end();
      return;
    }
    try {
      const texte = await mesures.registre.metrics();
      res
        .writeHead(200, { "Content-Type": mesures.registre.contentType })
        .end(texte);
    } catch {
      res.writeHead(500).end();
    }
  }).listen(9464, hote);
}
void start();
