import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Récupère le companyId du contexte (JWT ou API key).
 * Utilisé pour l'isolation tenant sur toutes les requêtes.
 */
export const CompanyId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    return request.companyId as string;
  },
);
