import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from "@nestjs/common";

type Identite = { sub?: string; realm_access?: { roles?: string[] } };

export class GardeMembre implements CanActivate {
  constructor(
    private readonly verifier: (jeton: string) => Promise<Identite>,
  ) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const jeton = /^Bearer (\S+)$/i.exec(req.headers.authorization)?.[1];
    if (!jeton) throw new UnauthorizedException();
    let identite: Identite;
    try {
      identite = await this.verifier(jeton);
    } catch {
      throw new UnauthorizedException();
    }
    if (!identite.sub) throw new UnauthorizedException();
    const roles = identite.realm_access?.roles;
    if (!Array.isArray(roles) || !roles.includes("membre"))
      throw new ForbiddenException();
    req.user = { sub: identite.sub };
    return true;
  }
}
