import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Req,
  UnauthorizedException,
} from "@nestjs/common";
import { Pool } from "pg";
import { validerAnnonce } from "./validation-annonce";

@Controller("api/annonces")
export class AnnoncesController {
  constructor(private readonly pool: Pool) {}

  @Post()
  async publier(
    @Req() requete: { user?: { sub?: string } },
    @Body() corps: unknown,
  ) {
    const auteur = requete.user?.sub;
    if (!auteur?.trim()) throw new UnauthorizedException();

    const resultat = validerAnnonce(
      typeof corps === "object" && corps !== null ? corps : {},
    );
    if (!resultat.valide) {
      throw new BadRequestException({ erreurs: resultat.erreurs });
    }
    const { titre, description, type } = resultat.annonce;
    const { rows } = await this.pool.query<{ id: number }>(
      "INSERT INTO annonces (titre, description, type, auteur) VALUES ($1, $2, $3, $4) RETURNING id",
      [titre, description, type, auteur],
    );
    return rows[0];
  }
}
