import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { AuthService, LoginDto, TokenResponse } from './auth.service';
import { ApiKeysService } from './api-keys.service';
import { SetupService, SetupBody, SetupResult } from './setup.service';
import { Public } from '../../common/decorators/public.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { CompaniesService } from '../companies/companies.service';

class LoginBodyDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

class CreateApiKeyBodyDto {
  @IsString()
  name!: string;
}

class SetupBodyDto {
  @IsString()
  companyName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

class CreateCompanyBodyDto {
  @IsString()
  @MinLength(2)
  companyName!: string;
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private apiKeysService: ApiKeysService,
    private setupService: SetupService,
    private companiesService: CompaniesService,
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
  @Post('companies')
  @ApiOperation({
    summary: 'Create company + API key without user (POC)',
  })
  async createCompany(@Body() body: CreateCompanyBodyDto) {
    const slugBase = body.companyName.toLowerCase().replace(/\s+/g, '-').slice(0, 50);
    const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
    const company = await this.companiesService.create({
      name: body.companyName,
      slug,
    });
    const { secret } = await this.apiKeysService.create(company.id, 'n8n default');
    return {
      companyId: company.id,
      companyName: company.name,
      apiKey: secret,
    };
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
    const company = await this.companiesService.findById(user.companyId);
    return {
      id: user.id,
      email: user.email,
      companyId: user.companyId,
      companyName: company?.name ?? null,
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
