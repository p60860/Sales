import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '../../modules/users/entities/user.entity';

export interface JwtPayload {
  sub: string;
  email: string;
  companyId: string;
}

type RequestUser = User & { companyId?: string } & Partial<JwtPayload>;

export const CurrentUser = createParamDecorator(
  (data: keyof RequestUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as RequestUser;
    if (data && user) return (user as unknown as Record<string, unknown>)[data as string];
    return user;
  },
);
