import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Pool } from "pg";
import { HealthController } from "./health";
import { AnnoncesController } from "./annonces/annonces.controller";
import { GardeMembre } from "./auth";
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
  const issuer =
    process.env.KEYCLOAK_ISSUER ?? "http://127.0.0.1:8080/realms/pme";
  const keys = createRemoteJWKSet(
    new URL(issuer + "/protocol/openid-connect/certs"),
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
  await app.listen(3000, "127.0.0.1");
}
void start();
