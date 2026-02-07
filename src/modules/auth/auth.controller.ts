import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService, LoginDto, TokenResponse } from './auth.service';
import { ApiKeysService } from './api-keys.service';
import { SetupService, SetupBody, SetupResult } from './setup.service';
import { Public } from '../../common/decorators/public.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

class LoginBodyDto {
  email!: string;
  password!: string;
}

class CreateApiKeyBodyDto {
  name!: string;
}

class SetupBodyDto {
  companyName!: string;
  email!: string;
  password!: string;
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private apiKeysService: ApiKeysService,
    private setupService: SetupService,
  ) {}

  @Public()
  @Post('setup')
  @ApiOperation({
    summary: 'Premier démarrage : crée la 1ère company, un admin et une API key (une seule fois)',
  })
  async setup(@Body() body: SetupBodyDto): Promise<SetupResult> {
    return this.setupService.setup({
      companyName: body.companyName,
      email: body.email,
      password: body.password,
    });
  }

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Login (email + password), returns JWT' })
  async login(@Body() body: LoginBodyDto): Promise<TokenResponse> {
    return this.authService.login({
      email: body.email,
      password: body.password,
    });
  }

  @Post('me')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiOperation({ summary: 'Current user + company context (requires JWT)' })
  async me(@CurrentUser() user: User & { companyId: string }) {
    return {
      id: user.id,
      email: user.email,
      companyId: user.companyId,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }

  @Post('api-keys')
  @UseGuards(JwtAuthGuard, TenantGuard)
  @ApiOperation({ summary: 'Create API key for n8n (JWT required). Secret returned once.' })
  async createApiKey(
    @CurrentUser() user: User & { companyId: string },
    @Body() body: CreateApiKeyBodyDto,
  ) {
    const { secret } = await this.apiKeysService.create(user.companyId, body.name);
    return { name: body.name, secret };
  }
}
