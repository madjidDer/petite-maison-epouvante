import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { Pool } from "pg";
@Controller("api")
export class HealthController {
  constructor(private readonly pool: Pool) {}
  @Get("health")
  async check() {
    try {
      await this.pool.query("SELECT 1");
      return { status: "ok" };
    } catch {
      throw new ServiceUnavailableException("Base indisponible");
    }
  }
}
