import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { ApiKeysService } from '../api-keys.service';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';

/**
 * Accepte soit un JWT (Bearer), soit une API key (X-API-Key).
 * Utilisé pour les endpoints appelés par n8n ou par l’UI.
 */
@Injectable()
export class JwtOrApiKeyGuard extends AuthGuard('jwt') {
  constructor(
    private reflector: Reflector,
    private apiKeysService: ApiKeysService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const apiKey = request.headers['x-api-key'];
    if (typeof apiKey === 'string' && apiKey.length > 0) {
      const keyEntity = await this.apiKeysService.validateKey(apiKey);
      if (keyEntity) {
        (request as Request & { companyId: string }).companyId =
          keyEntity.companyId;
        (request as Request & { user: unknown }).user = {
          type: 'api_key',
          companyId: keyEntity.companyId,
        };
        return true;
      }
    }

    return super.canActivate(context) as Promise<boolean>;
  }

  handleRequest<TUser>(err: Error | null, user: TUser | false): TUser {
    if (err || !user) {
      throw err ?? new UnauthorizedException('Invalid or missing token or API key');
    }
    return user;
  }
}
