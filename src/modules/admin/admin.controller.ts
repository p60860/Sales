import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiSecurity } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Company } from '../companies/entities/company.entity';
import { User } from '../users/entities/user.entity';
import { ApiKey } from '../auth/entities/api-key.entity';
import { Deal } from '../workflows/entities/deal.entity';
import { WorkflowExecutionLog } from '../execution-logs/entities/workflow-execution-log.entity';
import { AiRecommendation } from '../ai/entities/ai-recommendation.entity';
import { SponsorAnalysis } from '../ai/entities/sponsor-analysis.entity';
import { CompaniesService } from '../companies/companies.service';
import { UsersService } from '../users/users.service';
import { ApiKeysService } from '../auth/api-keys.service';

class CreateCompanyBodyDto {
  @IsString()
  companyName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

class ResetDbBodyDto {
  @IsString()
  confirm!: string;
}

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard)
@ApiSecurity('Bearer')
export class AdminController {
  constructor(
    @InjectRepository(Company)
    private companyRepo: Repository<Company>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(ApiKey)
    private apiKeyRepo: Repository<ApiKey>,
    @InjectRepository(Deal)
    private dealRepo: Repository<Deal>,
    @InjectRepository(WorkflowExecutionLog)
    private logRepo: Repository<WorkflowExecutionLog>,
    @InjectRepository(AiRecommendation)
    private aiRecRepo: Repository<AiRecommendation>,
    @InjectRepository(SponsorAnalysis)
    private sponsorRepo: Repository<SponsorAnalysis>,
    private companiesService: CompaniesService,
    private usersService: UsersService,
    private apiKeysService: ApiKeysService,
  ) {}

  @Get('db-info')
  @ApiOperation({ summary: 'Admin overview of database contents' })
  async dbInfo() {
    const [companies, users, apiKeys, deals, logs, aiRecs, sponsors] =
      await Promise.all([
        this.companyRepo.count(),
        this.userRepo.count(),
        this.apiKeyRepo.count(),
        this.dealRepo.count(),
        this.logRepo.count(),
        this.aiRecRepo.count(),
        this.sponsorRepo.count(),
      ]);

    const recentCompanies = await this.companyRepo.find({
      select: ['id', 'name', 'slug', 'active', 'createdAt'],
      order: { createdAt: 'DESC' },
      take: 20,
    });

    const recentUsers = await this.userRepo.find({
      select: ['id', 'email', 'companyId', 'active', 'createdAt'],
      order: { createdAt: 'DESC' },
      take: 20,
    });

    return {
      counts: {
        companies,
        users,
        apiKeys,
        deals,
        executionLogs: logs,
        aiRecommendations: aiRecs,
        sponsorAnalyses: sponsors,
      },
      recentCompanies,
      recentUsers,
    };
  }

  @Post('companies')
  @ApiOperation({ summary: 'Create a new company + admin user + API key' })
  async createCompany(@Body() body: CreateCompanyBodyDto) {
    const slugBase = body.companyName.toLowerCase().replace(/\s+/g, '-').slice(0, 50);
    const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
    const company = await this.companiesService.create({
      name: body.companyName,
      slug,
    });

    const user = await this.usersService.create({
      companyId: company.id,
      email: body.email,
      password: body.password,
      firstName: 'Admin',
      lastName: 'User',
    });

    const { secret } = await this.apiKeysService.create(company.id, 'n8n default');

    return {
      companyId: company.id,
      email: user.email,
      apiKey: secret,
    };
  }

  @Post('db-reset')
  @ApiOperation({ summary: 'Reset database (dev only, requires confirm=RESET)' })
  async resetDb(@Body() body: ResetDbBodyDto) {
    const allowed =
      process.env.ALLOW_DB_RESET === 'true' || process.env.NODE_ENV !== 'production';
    if (!allowed) {
      throw new ForbiddenException('DB reset is disabled in this environment.');
    }
    if (!body.confirm || body.confirm !== 'RESET') {
      throw new BadRequestException('confirm=RESET is required.');
    }

    await this.aiRecRepo.clear();
    await this.sponsorRepo.clear();
    await this.logRepo.clear();
    await this.dealRepo.clear();
    await this.apiKeyRepo.clear();
    await this.userRepo.clear();
    await this.companyRepo.clear();

    return { message: 'Database reset done.' };
  }
}
