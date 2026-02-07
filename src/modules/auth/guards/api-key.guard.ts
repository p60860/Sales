import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ApiKeysService } from '../api-keys.service';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly apiKeysService: ApiKeysService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const apiKey = this.extractKey(request);
    if (!apiKey) return false;

    const keyEntity = await this.apiKeysService.validateKey(apiKey);
    if (!keyEntity) {
      throw new UnauthorizedException('Invalid or inactive API key');
    }
    (request as Request & { companyId: string }).companyId =
      keyEntity.companyId;
    (request as Request & { user: unknown }).user = {
      type: 'api_key',
      companyId: keyEntity.companyId,
    };
    return true;
  }

  private extractKey(request: Request): string | null {
    const header = request.headers['x-api-key'];
    if (typeof header === 'string') return header;
    return null;
  }
}
