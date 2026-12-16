import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Pool } from "pg";
import { HealthController } from "./health";
import { AnnoncesController } from "./annonces/annonces.controller";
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
  await app.listen(3000, "127.0.0.1");
}
void start();
