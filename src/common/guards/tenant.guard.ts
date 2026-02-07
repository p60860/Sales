import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';

/**
 * S'assure que companyId est présent sur la requête (injecté par JWT ou API key).
 * À utiliser après JwtAuthGuard ou ApiKeyGuard.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const req = request as Request & { companyId?: string; user?: { companyId?: string } };
    const companyId = req.companyId ?? req.user?.companyId;
    if (!companyId) {
      throw new ForbiddenException('Company context required');
    }
    req.companyId = companyId;
    return true;
  }
}
